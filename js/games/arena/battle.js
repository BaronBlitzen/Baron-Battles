// Biologists Arena battle simulation: monsters fight by themselves. No drawing and no page access
// here, so the TV can run it as referee and balance tests can run thousands of fights.
// Every mode (Brawl, King of the Hill, Race, Boss Fight, Team Battle) runs on every map; the mode
// only changes the monsters' "brain" (where to go, whom to attack) and how the fight is scored.
// The floor layout comes from maps.js; render.js squashes it to look viewed from above.
import { FAST_FORWARD, EFFECTS, HILL, RACE, BOSS, REACH, ANIMAL_IDS } from './data.js';
import { monsterStats } from './stats.js';
import { buildLayout, terrain, danger, startSpots, edgeSpot, BODY_R } from './maps.js';

const BODY_GAP = 22;      // monsters can't stand closer than this
const KO_CREDIT_SECS = 3; // a monster that dies within this long of a hit counts as that hitter's knockout
const CLOSE_CALL = { below: 0.1, survive: 10 };
const GUST = { every: [9, 12], warn: 1.5, blow: 2.5, push: 34 };
const ERUPT = { every: [13, 17], fall: 1.6, radius: 16, damage: 14, puddle: 5 };
const TIDE = { cycle: 20, in: 12, low: 0.72 };
const RESPAWNS = new Set(['hill', 'race', 'boss']);
const HEAD_ANGLES = [0, Math.PI / 2, Math.PI, -Math.PI / 2]; // boss heads: right, front, left, back
const LIMIT = { x: 188, top: -205, bottom: 172 };            // stay on the TV screen

const angleDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// monsters: [{ id, name, color, team?, head, body, legs, levels? }]
// options: map, mode, leaders (ids leading the scoreboard, for Giant Slayer),
//          boss ({ segments: [{ head, body, legs }] × 4 } for Boss Fight).
export function createBattle(monsters, { random = Math.random, leaders = [], map = 'lava', mode = 'brawl', boss: bossSpec = null } = {}) {
  const R = (a, b) => a + random() * (b - a);
  const L = buildLayout({ map, mode, count: monsters.length, random });
  const spots = startSpots(L, monsters.length, random);
  const N = L.track?.pts.length ?? 0;

  const fighters = monsters.map((m, i) => {
    const stats = monsterStats(m);
    const [x, y] = spots[i];
    return {
      ...m, stats, x, y, vx: 0, vy: 0, hp: stats.health, maxHp: stats.health, alive: true,
      facing: x > 0 ? -1 : 1, moving: false, side: random() < 0.5 ? 1 : -1, steerA: null, steerIn: 0,
      flying: stats.labels.has('flying'), ground: 'floor', inLava: false, inWater: false, wading: false, home: false, up: false, hidden: false, onHill: false,
      target: null, rethink: 0, lastGoal: null,
      attackIn: R(0.6, 1.2), holdIn: R(1, 2), kickIn: R(1.5, 2.5), ramIn: R(2, 4), yankIn: R(1.5, 3), flameIn: R(2, 4),
      webIn: R(2, 4), clawIn: R(1, 3), trailIn: 0, dropIn: 0,
      heldFor: 0, stunFor: 0, hole: null, lunge: 0, flash: 0,
      burnFor: 0, burnBy: null, poison: [], slowFor: 0, slowK: 1,
      streakOn: null, streak: 0,           // Shark Frenzy
      poked: false,                        // Chicken Eye Poke: next attack misses
      headlessFor: 0, headlessUsed: false, koBy: undefined, // Headless Chicken
      shellFor: 0, shellUsed: false,       // Turtle Hide in Shell
      webHp: 0, webMax: 0, webImmune: 0, webFree: 0, // stuck in a Spider web until it bites the web to pieces
      ramming: false,                      // Goat Ram
      reborn: false,                       // Phoenix Rebirth
      lastHitBy: null, lastHitAt: -99, knockouts: 0, kos: 0, place: null, damageDealt: 0,
      lowAt: null, outAt: null, achievements: {}, respawnIn: 0,
      hillTime: 0, stay: 0, bestStay: 0, bounced: 0, chased: 0, lastStand: false, hroute: null,
      cp: 1, lastCp: 0, done: 0, lap: 0, lapStart: 0, bestLap: null, finished: false, finishedAt: null, route: null,
      lane: R(-0.55, 0.55), laneIn: R(2, 4), lapped: {}, spotA: (i / monsters.length) * Math.PI * 2 + R(-0.2, 0.2),
    };
  });

  const state = {
    time: 0, layout: L, map, mode, fighters, boss: null, fires: [], blobs: [], gust: null,
    events: [], over: false, speed: 1, firstBlood: false, endAt: null, winnerTeam: null,
  };
  const byId = (id) => fighters.find((o) => o.id === id) ?? null;
  const living = () => fighters.filter((f) => f.alive && !f.finished);
  const emit = (type, data) => state.events.push({ type, ...data });
  const award = (f, id, n = 1) => { f.achievements[id] = (f.achievements[id] ?? 0) + n; };
  const has = (f, label) => f.stats.labels.has(label);
  const enemies = (a, b) => (a.isBoss || b.isBoss ? true : mode === 'boss' ? false : mode === 'team' ? a.team !== b.team : true);
  let gustIn = R(...GUST.every), eruptIn = R(6, 10), finishCount = 0;

  // ---------- the boss ----------
  let boss = null;
  if (mode === 'boss') {
    const segments = bossSpec?.segments ?? HEAD_ANGLES.map(() => ({
      head: ANIMAL_IDS[Math.floor(random() * ANIMAL_IDS.length)],
      body: ANIMAL_IDS[Math.floor(random() * ANIMAL_IDS.length)],
      legs: ANIMAL_IDS[Math.floor(random() * ANIMAL_IDS.length)],
    }));
    const segStats = segments.map((s) => monsterStats(s));
    const home = L.islands ? L.islands.reduce((a, b) => (b.r > a.r ? b : a)) : { x: 0, y: -10 };
    boss = state.boss = {
      id: 'boss', isBoss: true, name: 'The Experiment', x: home.x, y: home.y, segments, facing: 1, moving: false, flash: 0,
      heads: segStats.map((s, i) => ({ stats: s, part: s.parts.head, angle: HEAD_ANGLES[i], attackIn: R(1, 2), flameIn: R(2, 4), yankIn: R(2, 5), lunge: 0, poked: false })),
      bodies: segStats.map((s) => {
        const hp = Math.round(s.health * BOSS.bodyHealth * monsters.length);
        return { hp, max: hp, armor: Math.max(0, s.armor) };
      }),
      legSpeed: segStats.reduce((sum, s) => sum + s.speed, 0) / 4,
      stompIn: BOSS.stomp.every, target: null, defeated: false, extras: 0,
    };
  }
  const broken = () => boss.bodies.filter((b) => b.hp <= 0).length;

  // ---------- damage ----------
  function hurt(victim, amount, attacker, { quiet = false, pierce = false } = {}) {
    if (victim.isBoss) return;
    if (!victim.alive || victim.headlessFor > 0) return; // a headless chicken can't be hurt any more
    // Piercing heads (Tusks, Pointy Beak) crack the shell: full damage to a hiding turtle.
    if (victim.shellFor > 0 && !pierce) amount *= victim.stats.parts.body.hideInShell.damage;
    const real = Math.min(amount, Math.max(0, victim.hp));
    victim.hp -= amount;
    if (attacker && attacker !== victim) {
      if (!attacker.isBoss && enemies(attacker, victim)) attacker.damageDealt += real;
      victim.lastHitBy = attacker.id; victim.lastHitAt = state.time;
    }
    if (!quiet) { victim.flash = 0.15; emit('hit', { id: victim.id, amount: Math.max(1, Math.round(amount)) }); }
    if (victim.hp > 0 && victim.hp < victim.maxHp * CLOSE_CALL.below && victim.lowAt === null) victim.lowAt = state.time;
    const shell = victim.stats.parts.body.hideInShell;
    if (shell && !victim.shellUsed && victim.hp > 0 && victim.hp < victim.maxHp * shell.below) {
      victim.shellUsed = true;
      victim.shellFor = shell.secs;
      victim.heldFor = 0;
      emit('shell', { id: victim.id });
    }
  }

  function recentHitter(f) {
    return state.time - f.lastHitAt < KO_CREDIT_SECS ? byId(f.lastHitBy) : null;
  }
  // Hazard damage counts for whoever hit this monster last (if it was recent).
  const hazard = (f, amount) => hurt(f, amount, recentHitter(f), { quiet: true });

  function push(victim, from, amount) {
    if (victim.isBoss || victim.webHp > 0) return; // stuck in a web: it doesn't budge
    const dx = victim.x - from.x, dy = victim.y - from.y;
    const d = Math.hypot(dx, dy) || 1;
    const p = amount * victim.stats.knockTaken;
    victim.vx += (dx / d) * p;
    victim.vy += (dy / d) * p;
    if (p > 20) victim.heldFor = 0;
    if (p > 80) emit('bonk', { id: victim.id, by: from.id });
  }

  function ignite(victim, by, secs = EFFECTS.burn.secs) {
    if (victim.isBoss || has(victim, 'fireproof') || !victim.alive) return;
    const k = victim.stats.parts.body.flammable ? 2 : 1;
    if (victim.burnFor <= 0) emit('burn', { id: victim.id });
    victim.burnFor = Math.max(victim.burnFor, secs * k);
    victim.burnBy = by?.id ?? victim.burnBy;
  }
  function poison(victim, by, dps, secs, max = 1) {
    if (victim.isBoss) return;
    const mine = victim.poison.filter((p) => p.by === by.id);
    if (mine.length >= max) mine.sort((a, b) => a.left - b.left)[0].left = secs;
    else victim.poison.push({ by: by.id, dps, left: secs });
  }
  function slow(victim, k, secs) {
    if (victim.isBoss) return;
    victim.slowK = Math.min(victim.slowFor > 0 ? victim.slowK : 1, k);
    victim.slowFor = Math.max(victim.slowFor, secs);
  }

  // A player hits the boss: the body nearest the attacker takes it, with that body's armor.
  function hitBoss(attacker, dmg, pierce = false) {
    if (boss.defeated) return;
    const a = Math.atan2(attacker.y - boss.y, attacker.x - boss.x);
    const open = boss.bodies.map((b, i) => i).filter((i) => boss.bodies[i].hp > 0);
    if (!open.length) return;
    const i = open.sort((p, q) => angleDiff(a, HEAD_ANGLES[p]) - angleDiff(a, HEAD_ANGLES[q]))[0];
    const body = boss.bodies[i];
    const amount = Math.max(1, dmg * (0.8 + random() * 0.4) * (1 - (pierce ? 0 : body.armor)));
    const real = Math.min(amount, body.hp);
    body.hp -= amount;
    attacker.damageDealt += real;
    boss.flash = 0.12;
    emit('hit', { id: 'boss', amount: Math.max(1, Math.round(amount)), x: boss.x + Math.cos(HEAD_ANGLES[i]) * 22, y: boss.y + Math.sin(HEAD_ANGLES[i]) * 14 });
    if (body.hp <= 0) {
      award(attacker, 'bodyBreaker');
      emit('bodyBreak', { index: i, by: attacker.id });
      if (boss.bodies.every((b) => b.hp <= 0)) {
        boss.defeated = true;
        award(attacker, 'finalBlow');
        emit('bossDown', { by: attacker.id });
      }
    }
  }

  // What a head does to whoever it bites, on top of the damage.
  function onHit(attacker, victim, head) {
    if (head.venom) { poison(victim, attacker, head.venom.dps, head.venom.secs); slow(victim, head.venom.slow, 2); }
    if (head.poisonBite) poison(victim, attacker, head.poisonBite.dps, head.poisonBite.secs, head.poisonBite.max);
    if (head.burnOnHit) ignite(victim, attacker);
    if (head.eyePoke && !victim.isBoss && random() < head.eyePoke) { victim.poked = true; emit('poke', { id: victim.id }); }
  }

  // One attack. dmg 0 = push only. Returns false if it missed.
  function strike(attacker, victim, dmg, knock, { head = null, melee = true } = {}) {
    if (attacker.poked) {
      attacker.poked = false;
      emit('miss', { id: attacker.id });
      return false;
    }
    if (!enemies(attacker, victim)) return false; // teammates bump but never hurt each other
    if (victim.isBoss) {
      if (dmg > 0) hitBoss(attacker, dmg * dropBonus(attacker), Boolean(head?.pierce));
      return true;
    }
    const zig = victim.stats.parts.legs.zigzag;
    const dodge = victim.stats.dodge + (zig && victim.moving ? zig.dodge : 0) + (victim.home ? EFFECTS.home.dodge : 0);
    if (dodge && victim.heldFor <= 0 && victim.shellFor <= 0 && victim.stunFor <= 0 && victim.webHp <= 0 && random() < dodge) {
      emit('dodge', { id: victim.id });
      return false;
    }
    if (dmg > 0) {
      const body = victim.stats.parts.body;
      const liquid = attacker.wading ? EFFECTS.wadeDamage : attacker.home ? EFFECTS.home.damage : 1;
      const raw = dmg * (0.8 + random() * 0.4) * (attacker.isBoss ? 1 : dropBonus(attacker) * liquid);
      // Piercing heads ignore armor (a minus armor still counts).
      const pierce = Boolean(head?.pierce);
      const armor = pierce ? Math.min(0, victim.stats.armor) : victim.stats.armor;
      hurt(victim, Math.max(1, raw * (1 - armor) - (body.wool ?? 0)), attacker, { pierce });
    }
    if (knock > 0) push(victim, attacker, knock);
    if (head) onHit(attacker, victim, head);
    // Stag Antler Guard: hitting it up close hurts a little.
    const guard = victim.stats.parts.head.antlerGuard;
    if (guard && melee && victim.headlessFor <= 0) {
      if (attacker.isBoss) hitBoss(victim, guard);
      else if (attacker.alive) { hurt(attacker, guard, victim, { quiet: true }); emit('antler', { id: attacker.id }); }
    }
    return true;
  }

  // Dropping out of a tree onto someone hits harder.
  function dropBonus(f) {
    if (!f.up || f.dropIn > 0) return 1;
    f.dropIn = 4;
    emit('drop', { id: f.id });
    return 1.5;
  }

  // ---------- moving around ----------
  function blockedAt(f, x, y, walking) {
    const t = terrain(L, x, y);
    if (t.wall) return true;
    const stops = (b) => b && (b.kind === 'peak' || b.kind === 'cactus' || !has(f, 'climbing'));
    // Already stuck inside something (shoved in by a crowd)? Then it may always walk out.
    if (stops(t.block) && !stops(terrain(L, f.x, f.y).block)) return true;
    if (L.mesa && !f.flying && !has(f, 'climbing')) {
      const was = Math.hypot(f.x - L.mesa.x, f.y - L.mesa.y) < L.mesa.r;
      const will = Math.hypot(x - L.mesa.x, y - L.mesa.y) < L.mesa.r;
      if (was !== will) {
        const a = Math.atan2(y - L.mesa.y, x - L.mesa.x);
        const ramp = L.mesa.ramps.some((r) => angleDiff(a, r) < 0.42);
        if (!ramp && (walking || will)) return true; // walls are only crossed by falling off the top
      }
    }
    return false;
  }

  function placeAt(f, x, y, walking) {
    const fell = L.mesa && !walking && !f.flying && !has(f, 'climbing')
      && Math.hypot(f.x - L.mesa.x, f.y - L.mesa.y) < L.mesa.r && Math.hypot(x - L.mesa.x, y - L.mesa.y) >= L.mesa.r;
    f.x = clamp(x, -LIMIT.x, LIMIT.x);
    f.y = clamp(y, LIMIT.top, LIMIT.bottom);
    if (fell) {
      // Shoved off the mesa: tumble a little further out, then take fall damage.
      const a = Math.atan2(f.y - L.mesa.y, f.x - L.mesa.x);
      f.x = L.mesa.x + Math.cos(a) * (L.mesa.r + 14);
      f.y = L.mesa.y + Math.sin(a) * (L.mesa.r + 14);
      fall(f, null);
    }
  }

  // Returns true (moved), 'x' / 'y' (slid along a wall) or false (blocked).
  function tryMove(f, nx, ny, walking) {
    if (!blockedAt(f, nx, ny, walking)) { placeAt(f, nx, ny, walking); return true; }
    if (!blockedAt(f, nx, f.y, walking)) { placeAt(f, nx, f.y, walking); return 'x'; }
    if (!blockedAt(f, f.x, ny, walking)) { placeAt(f, f.x, ny, walking); return 'y'; }
    return false;
  }

  // Slamming into something solid: the faster it was flying, the more it hurts.
  function slamInto(f, speed, x, y) {
    const t = terrain(L, x, y);
    const solid = t.block;
    if (f.stats.parts.body.noSlamDamage) return;
    const dmg = (speed - EFFECTS.slam.speed) * EFFECTS.slam.damage * (solid?.kind === 'cactus' ? EFFECTS.slam.cactus : 1);
    hazard(f, dmg);
    f.flash = 0.15;
    emit('slam', { id: f.id, cactus: solid?.kind === 'cactus' });
    if (solid?.kind === 'palm') {
      // Slamming into a palm knocks a coconut down on anyone underneath.
      emit('coconut', { x: solid.x, y: solid.y });
      for (const o of living()) {
        if (o !== f && Math.hypot(o.x - solid.x, o.y - solid.y) < solid.r + 16) hurt(o, EFFECTS.coconut, recentHitter(f));
      }
    }
  }

  function slide(f, dt, icy) {
    const sp = Math.hypot(f.vx, f.vy);
    if (sp < 2) { f.vx = f.vy = 0; return; }
    const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt;
    const moved = tryMove(f, nx, ny, false);
    if (moved !== true) {
      if (sp > EFFECTS.slam.speed) slamInto(f, sp, nx, ny);
      if (moved === false) { f.vx *= -0.3; f.vy *= -0.3; } else if (moved === 'x') f.vy *= -0.3; else f.vx *= -0.3;
    }
    const drag = Math.exp(-(icy ? 1.3 : 4) * dt);
    f.vx *= drag; f.vy *= drag;
  }

  // Fall into a hole (or off a cliff): hurts, 1 second stunned, then climbs out.
  function fall(f, hole) {
    if (f.flying) return;
    const body = f.stats.parts.body;
    if (!body.noFallDamage) hazard(f, EFFECTS.fall.damage);
    f.stunFor = f.stats.parts.head.haulOut ? 0.25 : EFFECTS.fall.stun;
    f.hole = hole;
    f.vx = f.vy = 0;
    f.heldFor = 0;
    if (hole) { f.x = hole.x; f.y = hole.y; }
    emit('fall', { id: f.id });
  }
  function climbOut(f) {
    const hole = f.hole;
    f.hole = null;
    const goal = f.lastGoal ?? [0, 0];
    const a0 = Math.atan2(goal[1] - hole.y, goal[0] - hole.x);
    for (const o of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6, Math.PI]) {
      const x = hole.x + Math.cos(a0 + o) * (hole.r + BODY_R + 4), y = hole.y + Math.sin(a0 + o) * (hole.r + BODY_R + 4);
      const t = terrain(L, x, y);
      if (!t.sink && !blockedAt(f, x, y, true)) { f.x = x; f.y = y; return; }
    }
  }

  // Pick a direction towards (gx, gy) that doesn't walk into lava, holes or walls.
  function steer(f, gx, gy, dist) {
    const a0 = Math.atan2(gy - f.y, gx - f.x);
    const looks = [Math.min(12, dist), Math.min(26, dist)];
    const ok = (a, dry = false) => looks.every((d) => {
      const x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d;
      const t = terrain(L, x, y);
      if (dry && t.ground === 'water' && !f.flying && !has(f, 'swimming')) return false;
      return !danger(t, f.stats.labels) && !blockedAt(f, x, y, true);
    });
    // Non-swimmers on dry land step round water when a small turn does it; otherwise they wade in.
    if (!f.inWater) {
      for (const o of [0, 0.45, 0.9]) {
        if (ok(a0 + o * f.side, true)) return a0 + o * f.side;
        if (o && ok(a0 - o * f.side, true)) return a0 - o * f.side;
      }
    }
    for (const o of [0, 0.45, 0.9, 1.35, 1.8, 2.4]) {
      if (ok(a0 + o * f.side)) return a0 + o * f.side;
      if (o && ok(a0 - o * f.side)) return a0 - o * f.side;
    }
    // Stuck in the middle of something bad: head for the nearest safe ground.
    for (const d of [30, 55, 90]) {
      let best = null, bestDiff = Infinity;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d;
        if (danger(terrain(L, x, y), f.stats.labels)) continue;
        if (angleDiff(a, a0) < bestDiff) { best = a; bestDiff = angleDiff(a, a0); }
      }
      if (best !== null) return best;
    }
    return a0;
  }

  // ---------- brains: where to go and whom to hit ----------
  function canHit(f, v, d) {
    if (!v || v.isBoss) return Boolean(v);
    if (!v.alive || v.finished || !enemies(f, v)) return false;
    if (v.up && !(f.stats.reach >= REACH.long || f.flying)) return false;
    if (v.hidden && d > REACH.short + 4) return false;
    return true;
  }
  const reachDist = (f, v) => (v.isBoss ? Math.hypot(v.x - f.x, v.y - f.y) - BOSS.radius + 8 : Math.hypot(v.x - f.x, v.y - f.y));

  function pickTarget(f, pool) {
    const others = pool.filter((o) => o !== f && enemies(f, o) && !(o.up && !(f.stats.reach >= REACH.long || f.flying)));
    if (!others.length) return null;
    const attacker = others.find((o) => o.id === f.lastHitBy);
    if (attacker && state.time - f.lastHitAt < 2 && random() < 0.35) return attacker;
    // Mostly the closest, with some noise so everyone doesn't pile onto the same monster.
    let best = null, bestScore = Infinity;
    for (const o of others) {
      const score = Math.hypot(o.x - f.x, o.y - f.y) * (0.7 + random() * 0.6) * (o.hidden ? 1.8 : 1);
      if (score < bestScore) { best = o; bestScore = score; }
    }
    return best;
  }
  function keepTarget(f, pool) {
    let target = pool.find((o) => o.id === f.target);
    if (!target || f.rethink <= 0) {
      target = pickTarget(f, pool);
      f.target = target?.id ?? null;
      f.rethink = 1 + random() * 1.5;
    }
    return target;
  }
  // Swipe at whoever is in reach without chasing anyone.
  function nearestInReach(f) {
    let best = null, bestD = Infinity;
    for (const o of living()) {
      if (o === f) continue;
      const d = Math.hypot(o.x - f.x, o.y - f.y);
      if (d <= f.stats.reach + 2 && d < bestD && canHit(f, o, d)) { best = o; bestD = d; }
    }
    return best;
  }

  function brain(f) {
    if (mode === 'brawl' || mode === 'team') {
      const target = keepTarget(f, living());
      return target ? { goal: [target.x, target.y], stop: f.stats.reach - 2, target } : { goal: [0, 0], stop: 30, target: null };
    }
    if (mode === 'hill') {
      const h = L.hill;
      if (f.onHill) {
        const target = keepTarget(f, living().filter((o) => o.onHill));
        if (target) return { goal: [target.x, target.y], stop: f.stats.reach - 2, target };
        return { goal: [h.x + Math.cos(f.spotA) * h.r * 0.4, h.y + Math.sin(f.spotA) * h.r * 0.4], stop: 3, target: null };
      }
      return { goal: hillPath(f), stop: 2, target: nearestInReach(f) };
    }
    if (mode === 'race') return { goal: raceGoal(f), stop: 0, target: nearestInReach(f) };
    if (mode === 'boss') {
      const a = f.spotA + state.time * 0.05;
      const d = BOSS.radius + Math.max(10, f.stats.reach - 6);
      return { goal: [boss.x + Math.cos(a) * d, boss.y + Math.sin(a) * d * 0.9], stop: 3, target: boss.defeated ? null : boss };
    }
    return { goal: null, stop: 0, target: null };
  }

  // King of the Hill: monsters that can't cross lava or climb the mesa take the stepping stones or a ramp.
  function hillPath(f) {
    const h = L.hill;
    const center = [h.x + Math.cos(f.spotA) * h.r * 0.4, h.y + Math.sin(f.spotA) * h.r * 0.4];
    if (!L.routes || L.routeUnless.some((l) => has(f, l))) return center;
    if (!f.hroute) {
      const route = L.routes.reduce((a, b) => (Math.hypot(b[0][0] - f.x, b[0][1] - f.y) < Math.hypot(a[0][0] - f.x, a[0][1] - f.y) ? b : a));
      const closest = route.reduce((bi, p, i) => (Math.hypot(p[0] - f.x, p[1] - f.y) < Math.hypot(route[bi][0] - f.x, route[bi][1] - f.y) ? i : bi), 0);
      f.hroute = { pts: route, i: closest };
    }
    const r = f.hroute;
    // Off the mesa and not at a ramp? Go back to the bottom of the ramp first.
    if (L.mesa && r.i >= 2 && Math.hypot(f.x - L.mesa.x, f.y - L.mesa.y) >= L.mesa.r) {
      const a = Math.atan2(f.y - L.mesa.y, f.x - L.mesa.x);
      if (!L.mesa.ramps.some((ramp) => angleDiff(a, ramp) < 0.35)) r.i = 1;
    }
    while (r.i < r.pts.length && Math.hypot(r.pts[r.i][0] - f.x, r.pts[r.i][1] - f.y) < 12) r.i++;
    return r.i < r.pts.length ? r.pts[r.i] : center;
  }

  // ---------- race ----------
  // No shortcuts: everyone runs the same track, and the obstacles on it suit some legs better than others.
  function raceGoal(f) {
    const pts = L.track.pts, W = L.track.width;
    // Obstacles with a safe lane (stepping stones, a gap, a bridge): line up for it, go through, then carry on.
    const usesGate = (g) => g && !g.unless.some((l) => has(f, l));
    const next = L.track.gates[f.cp];
    if (usesGate(next)) return next.before;
    const last = L.track.gates[f.lastCp];
    if (usesGate(last) && f.gateDone !== f.done) {
      if (Math.hypot(last.after[0] - f.x, last.after[1] - f.y) < 12) f.gateDone = f.done;
      else return last.after;
    }
    const p = pts[f.cp], q = pts[(f.cp + 1) % N], o = pts[(f.cp - 1 + N) % N];
    const len = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1;
    const nx = -(q[1] - o[1]) / len, ny = (q[0] - o[0]) / len;
    return [p[0] + nx * f.lane * W / 2, p[1] + ny * f.lane * W / 2];
  }
  function raceProgress(f, dt) {
    const pts = L.track.pts, W = L.track.width;
    if ((f.laneIn -= dt) <= 0) { f.lane = R(-0.55, 0.55); f.laneIn = R(2, 4); }
    const p = pts[f.cp], q = pts[(f.cp + 1) % N];
    const d = Math.hypot(p[0] - f.x, p[1] - f.y);
    const past = (f.x - p[0]) * (q[0] - p[0]) + (f.y - p[1]) * (q[1] - p[1]) > 0 && d < W * 1.3;
    if (d >= W * 0.62 && !past) return;
    f.done++;
    f.lastCp = f.cp;
    if (f.cp === 0) {
      const lapTime = state.time - f.lapStart;
      f.prevLapStart = f.lapStart;
      f.lapStart = state.time;
      if (f.bestLap === null || lapTime < f.bestLap) f.bestLap = lapTime;
      f.lap++;
      if (f.lap >= RACE.laps) {
        f.finished = true;
        f.finishedAt = state.time;
        f.finishOrder = ++finishCount;
        f.vx = f.vy = 0;
        emit('finish', { id: f.id, order: f.finishOrder });
        // Comeback: was in last place once the race got going, and still finished in the top half.
        if (f.wasLast && f.finishOrder <= Math.ceil(fighters.length / 2)) award(f, 'comeback');
        if (state.endAt === null) state.endAt = state.time + RACE.after;
        return;
      }
      emit('lap', { id: f.id, lap: f.lap + 1 });
    }
    f.cp = (f.cp + 1) % N;
  }
  const progress = (f) => {
    if (f.finished) return 1e6 - f.finishOrder;
    const p = L.track.pts[f.cp], o = L.track.pts[(f.cp - 1 + N) % N];
    const seg = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1;
    return f.done + clamp(1 - Math.hypot(p[0] - f.x, p[1] - f.y) / seg, 0, 0.99);
  };

  // ---------- one monster, one step ----------
  function act(f, dt) {
    const { stats } = f;
    const { head, body, legs } = stats.parts;
    for (const k of ['attackIn', 'holdIn', 'kickIn', 'ramIn', 'rethink', 'yankIn', 'flameIn', 'webIn', 'clawIn', 'trailIn', 'dropIn', 'webImmune']) f[k] -= dt;
    f.flash = Math.max(0, f.flash - dt);
    f.lunge = Math.max(0, f.lunge - dt);
    f.heldFor = Math.max(0, f.heldFor - dt);
    f.shellFor = Math.max(0, f.shellFor - dt);
    f.headlessFor = Math.max(0, f.headlessFor - dt);

    // Burning and poison tick away; slows wear off.
    if (f.burnFor > 0) { f.burnFor -= dt; hurt(f, EFFECTS.burn.dps * dt, byId(f.burnBy), { quiet: true }); }
    if (f.poison.length) {
      for (const p of f.poison) { p.left -= dt; hurt(f, p.dps * dt, byId(p.by), { quiet: true }); }
      f.poison = f.poison.filter((p) => p.left > 0);
    }
    if (f.slowFor > 0) f.slowFor -= dt; else f.slowK = 1;

    // Stunned after a fall: sits in the hole, then climbs out.
    if (f.stunFor > 0) {
      f.stunFor -= dt;
      f.moving = false;
      if (f.stunFor <= 0 && f.hole) climbOut(f);
      return;
    }

    // Knockback slides and wears off (much slower on ice).
    const here = terrain(L, f.x, f.y);
    const icy = !f.flying && (here.ground === 'ice' || here.ground === 'thinice') && !legs.sureFooted;
    slide(f, dt, icy);

    // ---- what it's standing in ----
    const t = terrain(L, f.x, f.y);
    const fly = f.flying, leap = has(f, 'leaping'), swim = has(f, 'swimming');
    const wasInWater = f.inWater, wasInLava = f.inLava, wasUp = f.up;
    f.ground = t.ground;
    f.inLava = !fly && t.ground === 'lava' && !(leap && t.groundF?.w <= 12);
    f.inWater = !fly && t.ground === 'water';
    // Water and lava: wading (doesn't belong there) or at home (Swimming in water, Fireproof in lava).
    const fireproof = has(f, 'fireproof');
    f.wading = (f.inWater && !swim) || (f.inLava && !fireproof);
    f.home = (f.inWater && swim) || (f.inLava && fireproof);
    if (L.freezing && f.inWater && !swim && !has(f, 'warm')) hazard(f, EFFECTS.freezing * dt);
    const onIce = !fly && (t.ground === 'ice' || t.ground === 'thinice');
    f.hidden = Boolean(t.bush) && !fly;
    f.up = Boolean(t.tree) && has(f, 'climbing');
    f.onHill = t.hill && (!L.mesa || t.mesa || fly);
    if (f.inLava && !has(f, 'fireproof')) {
      if (!wasInLava) emit('lava', { id: f.id, by: recentHitter(f)?.id ?? null });
      hazard(f, EFFECTS.lava * dt);
      ignite(f, recentHitter(f));
    }
    if (t.puddle && !fly) ignite(f, null);
    if (t.bush?.burnUntil > state.time && !fly) ignite(f, null);
    if (t.sink && !fly && !leap) {
      const d = Math.hypot(t.sink.x - f.x, t.sink.y - f.y);
      if (d < t.sink.r * 0.4) { fall(f, t.sink); return; }
      tryMove(f, f.x + ((t.sink.x - f.x) / d) * 24 * dt, f.y + ((t.sink.y - f.y) / d) * 24 * dt, false); // sand pulls you in
    }
    if (t.ground === 'thinice' && !fly && stats.weight >= 4) {
      const ice = t.groundF;
      ice.crack = (ice.crack ?? 0) + dt;
      if (ice.crack > 0.6) { ice.kind = 'water'; ice.style = 'hole'; emit('crack', { id: f.id }); }
    }
    if (L.heat && has(f, 'warm')) hazard(f, EFFECTS.heat.dps * dt);
    if (L.cold && !has(f, 'warm')) hazard(f, EFFECTS.cold.dps * dt);
    if (!fly && !has(f, 'fireproof')) {
      for (const fire of state.fires) {
        if (fire.by !== f.id && Math.hypot(fire.x - f.x, fire.y - f.y) < 9) { hurt(f, legsFire(fire) * dt, byId(fire.by), { quiet: true }); break; }
      }
    }
    // Walrus Belly Flop: getting out of the water lands on someone.
    if (legs.bellyFlop && wasInWater && !f.inWater) {
      const near = living().filter((o) => o !== f && enemies(f, o) && Math.hypot(o.x - f.x, o.y - f.y) < legs.bellyFlop.range);
      if (near.length) { strike(f, near[0], legs.bellyFlop.damage, legs.bellyFlop.push, { melee: false }); emit('flop', { id: f.id }); }
    }
    if (wasUp && !f.up) f.dropIn = Math.min(f.dropIn, 0);

    f.moving = false;
    // Stuck in a Spider web: no moving, no attacking, just biting at the web until it breaks.
    if (f.webHp > 0) {
      f.vx = 0; f.vy = 0; f.ramming = false;
      if (f.attackIn <= 0) {
        f.webHp -= stats.damage * (0.8 + random() * 0.4);
        f.attackIn = stats.interval;
        f.lunge = 0.15;
        if (f.webHp <= 0) {
          f.webHp = 0;
          f.webImmune = f.webFree; // can't be webbed again straight away
          emit('webBreak', { id: f.id });
        }
      }
      return;
    }
    const sliding = Math.hypot(f.vx, f.vy) > 25;
    if (sliding || f.shellFor > 0) { f.ramming = false; return; }

    // ---- where to go ----
    const plan = brain(f);
    const target = plan.target;
    const headless = f.headlessFor > 0;
    const dist = target ? reachDist(f, target) : Infinity;
    if (head.ram && !headless && !f.ramming && f.ramIn <= 0 && target && !target.isBoss && dist > stats.reach && dist < head.ram.range) {
      f.ramming = true;
      emit('ramStart', { id: f.id });
    }

    let speed = onIce ? stats.iceSpeed : f.inWater && swim ? stats.waterSpeed : stats.speed;
    if (f.wading) speed *= head.haulOut && f.inWater ? 0.8 : EFFECTS.wade;
    if (!fly && !leap) {
      if (t.snow) speed *= EFFECTS.snow;
      if (t.log) speed *= EFFECTS.log;
      if (t.ground === 'stones') speed *= EFFECTS.stones;
    }
    if (leap && t.ground === 'stones') speed *= 1.2;
    if (legs.sidewinder && map === 'desert' && t.ground === 'floor') speed *= legs.sidewinder;
    if (L.heat && has(f, 'warm')) speed *= EFFECTS.heat.speed;
    if (L.cold && !has(f, 'warm')) speed *= EFFECTS.cold.speed;
    if (f.slowFor > 0) speed *= f.slowK;

    if (legs.flop && !f.inWater) speed *= Math.sin(state.time * 7 + f.maxHp) > 0 ? 1.8 : 0.2; // flop, rest, flop
    if (f.ramming) speed *= head.ram.speed;
    if (headless) speed *= 1.4; // running around like a headless chicken

    let dir = null;
    if (headless) {
      const a = state.time * 3 + f.maxHp;
      dir = Math.atan2(Math.sin(a * 1.7) * 0.8, Math.cos(a) * 0.7 + Math.sin(a * 2.3) * 0.5);
      if (mode === 'race' || mode === 'hill') dir = steer(f, ...plan.goal, 40) + Math.sin(a * 3) * 1.1; // keeps scoring
    } else if (f.wander > state.time) {
      dir = f.wanderA;
    } else if (plan.goal) {
      const [gx, gy] = plan.goal;
      f.lastGoal = plan.goal;
      const d = Math.hypot(gx - f.x, gy - f.y);
      if (d > plan.stop) {
        if ((f.steerIn -= dt) <= 0 || f.steerA === null) { f.steerA = steer(f, gx, gy, d); f.steerIn = 0.12; }
        dir = f.steerA;
      }
    }
    if (dir !== null) unstick(f, dt, speed);
    if (dir !== null && f.heldFor <= 0) {
      let mx = Math.cos(dir), my = Math.sin(dir);
      if (legs.zigzag) {
        const wiggle = Math.sin(state.time * 6 + f.maxHp) * 0.8;
        [mx, my] = [mx - my * wiggle, my + mx * wiggle];
        const k = Math.hypot(mx, my); mx /= k; my /= k;
      }
      if (tryMove(f, f.x + mx * speed * dt, f.y + my * speed * dt, true)) f.moving = true;
      if (!target) f.facing = mx >= 0 ? 1 : -1;
      if (legs.fireTrail && f.trailIn <= 0) {
        state.fires.push({ x: f.x, y: f.y, until: state.time + legs.fireTrail.secs, by: f.id, dps: legs.fireTrail.dps });
        f.trailIn = legs.fireTrail.every;
        if (t.bush) t.bush.burnUntil = state.time + 4;
      }
    }
    if (target) f.facing = target.x >= f.x ? 1 : -1;

    specials(f, dt);
    if (!target || dist > stats.reach || !canHit(f, target, dist)) return;

    // ---- attacking ----
    const waterAttack = f.inWater ? (body.inWater?.attackSpeed ?? 1) * (legs.inWater?.attackSpeed ?? 1) : 1;
    if (headless) {
      // The head is gone: pecks do nothing. The legs can still kick.
    } else if (head.lockJaw && f.holdIn <= 0 && !target.isBoss && target.heldFor <= 0) {
      if (strike(f, target, stats.damage, 0, { head })) {
        target.heldFor = head.lockJaw.secs;
        emit('hold', { id: target.id, by: f.id });
      }
      f.holdIn = head.lockJaw.every;
      f.attackIn = stats.interval / waterAttack;
      f.lunge = 0.15;
    } else if (f.attackIn <= 0) {
      let knock = stats.knockback;
      if (f.ramming) {
        knock *= head.ram.push;
        f.ramming = false;
        f.ramIn = head.ram.every;
        emit('ram', { id: target.id, by: f.id });
      }
      const hit = strike(f, target, stats.damage, knock, { head });
      let interval = stats.interval / waterAttack;
      if (head.frenzy) {
        // Frenzy: every `bitesPerStep` bites in a row on the same target adds one step (up to `max` steps).
        const per = head.frenzy.bitesPerStep ?? 1;
        f.streak = hit && f.streakOn === target.id ? Math.min(head.frenzy.max * per, f.streak + 1) : hit ? 0 : f.streak;
        const steps = Math.floor(f.streak / per);
        if (hit) f.streakOn = target.id;
        interval /= 1 + steps * head.frenzy.step;
        if (steps >= 3 && hit) emit('frenzy', { id: f.id });
      }
      f.attackIn = interval;
      f.lunge = 0.15;
    }
    if (legs.hoofKick && f.kickIn <= 0) {
      // Combo: a heavy body makes kicks push harder.
      strike(f, target, legs.hoofKick.damage, legs.hoofKick.push * (1 + Math.max(0, stats.weight) * 0.08));
      f.kickIn = legs.hoofKick.every;
      emit('kick', { id: f.id });
    }
    if (legs.clawSwipe && f.clawIn <= 0) {
      strike(f, target, legs.clawSwipe.damage, legs.clawSwipe.push);
      f.clawIn = legs.clawSwipe.every;
      emit('claw', { id: f.id });
    }
  }
  const legsFire = (fire) => fire.dps ?? 5;

  // Wedged against a wall, a tree or a crowd? Try going round the other way, then give up on the
  // route it was following, then wander off for a moment.
  function unstick(f, dt, speed) {
    f.tryT = (f.tryT ?? 0) + dt;
    if (!f.chk) f.chk = [f.x, f.y];
    if (f.tryT < 1) return;
    const moved = Math.hypot(f.x - f.chk[0], f.y - f.chk[1]);
    f.tryT = 0;
    f.chk = [f.x, f.y];
    if (moved > speed * 0.15 || speed < 6 || f.target && mode !== 'race' && mode !== 'hill') { f.stuck = 0; return; }
    f.stuck = (f.stuck ?? 0) + 1;
    f.side = -f.side;
    f.steerA = null;
    if (f.stuck >= 2) {
      if (f.hroute && L.routes.length > 1) {
        const others = L.routes.filter((r) => r !== f.hroute.pts);
        f.hroute = { pts: others[Math.floor(random() * others.length)], i: 0 };
      }
    }
    if (f.stuck >= 3) {
      // Wander off for a moment, but never straight into lava or a hole.
      for (let i = 0; i < 12; i++) {
        const a = random() * Math.PI * 2;
        const x = f.x + Math.cos(a) * 20, y = f.y + Math.sin(a) * 20;
        if (danger(terrain(L, x, y), f.stats.labels) || blockedAt(f, x, y, true)) continue;
        f.wander = state.time + 0.8; f.wanderA = a;
        break;
      }
    }
  }

  // Abilities that don't need the target in reach: Yank, Flame Breath, Web Shot.
  function specials(f) {
    const { head, body } = f.stats.parts;
    if (f.headlessFor > 0) return;
    if (head.yank && f.yankIn <= 0) {
      const far = living().filter((o) => o !== f && enemies(f, o) && !o.isBoss)
        .map((o) => [o, Math.hypot(o.x - f.x, o.y - f.y)])
        .filter(([o, d]) => d > head.yank.min && d <= REACH.long && canHit(f, o, d) && o.shellFor <= 0 && o.webHp <= 0);
      if (far.length) {
        const [o, d] = far.sort((a, b) => a[1] - b[1])[0];
        const k = (d - 22) * 4 * Math.min(1, o.stats.knockTaken * 1.3);
        o.vx += ((f.x - o.x) / d) * k; o.vy += ((f.y - o.y) / d) * k;
        o.heldFor = 0;
        emit('yank', { id: o.id, by: f.id });
        f.yankIn = head.yank.every;
      } else f.yankIn = 0.4;
    }
    if (head.flameBreath && f.flameIn <= 0) {
      const fb = head.flameBreath;
      const inCone = (x, y, extra = 0) => {
        const dx = (x - f.x) * f.facing, dy = Math.abs(y - f.y);
        return dx > 0 && dx < fb.range + extra && dy < dx * 0.75 + 10 + extra;
      };
      const victims = living().filter((o) => o !== f && enemies(f, o) && inCone(o.x, o.y) && !(o.up && !f.flying));
      const bossHit = boss && !boss.defeated && inCone(boss.x, boss.y, BOSS.radius);
      if (victims.length || bossHit) {
        for (const o of victims) { hurt(o, fb.damage * (1 - o.stats.armor), f); ignite(o, f); }
        if (bossHit) hitBoss(f, fb.damage);
        for (const b of L.features) if (b.kind === 'bush' && inCone(b.x, b.y)) b.burnUntil = state.time + 4;
        emit('flame', { id: f.id, x: f.x, y: f.y, facing: f.facing, range: fb.range });
        f.flameIn = fb.every;
      } else f.flameIn = 0.3;
    }
    if (body.webShot && f.webIn <= 0) {
      const w = body.webShot;
      // Any enemy in range, close or far. The one it's fighting comes first.
      const inRange = living().filter((o) => o !== f && enemies(f, o) && !o.hidden && !o.isBoss
        && o.webHp <= 0 && o.webImmune <= 0 && o.headlessFor <= 0 && Math.hypot(o.x - f.x, o.y - f.y) <= w.range);
      if (inRange.length) {
        const o = inRange.find((m) => m.id === f.target) ?? inRange[Math.floor(random() * inRange.length)];
        // Wrapped up on the spot: it can't move or attack until it bites the web to pieces.
        Object.assign(o, { webHp: w.hp, webMax: w.hp, webFree: w.immune, vx: 0, vy: 0, ramming: false, heldFor: 0 });
        emit('web', { id: o.id, by: f.id });
        f.webIn = w.every;
      } else f.webIn = 0.5;
    }
  }

  // ---------- the boss's turn ----------
  function bossStep(dt) {
    if (!boss || boss.defeated) return;
    boss.flash = Math.max(0, boss.flash - dt);
    const players = living();
    const down = broken();
    // Chase whoever has done the most damage (nearest at the start).
    const top = players.reduce((a, b) => (!a || b.damageDealt > a.damageDealt ? b : a), null);
    const target = top && top.damageDealt > 0 ? top
      : players.reduce((a, b) => (!a || Math.hypot(b.x - boss.x, b.y - boss.y) < Math.hypot(a.x - boss.x, a.y - boss.y) ? b : a), null);
    if (target && target.id !== boss.target) emit('chase', { id: target.id });
    boss.target = target?.id ?? null;
    boss.moving = false;
    if (target) {
      target.chased += dt;
      const dx = target.x - boss.x, dy = target.y - boss.y, d = Math.hypot(dx, dy);
      if (d > BOSS.radius + 16) {
        const sp = boss.legSpeed * BOSS.speed * (1 - 0.15 * down);
        boss.x = clamp(boss.x + (dx / d) * sp * dt, -L.edge.rx * 0.8, L.edge.rx * 0.8);
        boss.y = clamp(boss.y + (dy / d) * sp * dt, -L.edge.ry * 0.75, L.edge.ry * 0.8);
        boss.moving = true;
      }
      boss.facing = dx >= 0 ? 1 : -1;
    }
    // Forest: the boss knocks over trees it walks into.
    if (map === 'forest') {
      for (const tree of L.features) {
        if (tree.kind !== 'tree' || tree.gone || Math.hypot(tree.x - boss.x, tree.y - boss.y) > BOSS.radius + tree.r + 4) continue;
        tree.gone = true;
        const a = Math.atan2(tree.y - boss.y, tree.x - boss.x);
        const log = { kind: 'log', pts: [[tree.x, tree.y], [tree.x + Math.cos(a) * 44, tree.y + Math.sin(a) * 44]], w: 11, fallen: true };
        L.features.push(log);
        for (const o of players) {
          const t = terrain({ ...L, features: [log], hill: null, mesa: null }, o.x, o.y);
          if (t.log) hurt(o, 16, null);
        }
        emit('timber', { x: tree.x, y: tree.y });
      }
    }
    // Each head bites the nearest monster on its side. A broken body's head hangs limp.
    boss.heads.forEach((h, i) => {
      h.lunge = Math.max(0, h.lunge - dt);
      if (boss.bodies[i].hp <= 0) return;
      h.attackIn -= dt; h.flameIn -= dt; h.yankIn -= dt;
      const proxy = { id: 'boss', isBoss: true, x: boss.x, y: boss.y, poked: false };
      const side = players.filter((o) => angleDiff(Math.atan2(o.y - boss.y, o.x - boss.x), h.angle) <= Math.PI / 4 + 0.15);
      const reach = h.stats.reach + 10;
      const near = side.map((o) => [o, Math.hypot(o.x - boss.x, o.y - boss.y) - BOSS.radius]).sort((a, b) => a[1] - b[1]);
      if (h.part.flameBreath && h.flameIn <= 0 && near.length && near[0][1] < h.part.flameBreath.range) {
        for (const [o, d] of near) if (d < h.part.flameBreath.range) { hurt(o, h.part.flameBreath.damage * (1 - o.stats.armor), proxy); ignite(o, null); }
        emit('flame', { boss: true, x: boss.x, y: boss.y, angle: h.angle, range: h.part.flameBreath.range });
        h.flameIn = h.part.flameBreath.every;
      }
      if (h.part.yank && h.yankIn <= 0) {
        const far = near.find(([, d]) => d > 20 && d < REACH.long);
        if (far) {
          const [o, d] = far;
          const k = d * 4 * Math.min(1, o.stats.knockTaken * 1.3);
          const dd = Math.hypot(o.x - boss.x, o.y - boss.y) || 1;
          o.vx += ((boss.x - o.x) / dd) * k; o.vy += ((boss.y - o.y) / dd) * k;
          emit('yank', { id: o.id, by: 'boss' });
        }
        h.yankIn = h.part.yank.every;
      }
      if (h.attackIn > 0 || !near.length || near[0][1] > reach) return;
      const [victim] = near[0];
      if (h.part.lockJaw && victim.heldFor <= 0) { victim.heldFor = h.part.lockJaw.secs; emit('hold', { id: victim.id, by: 'boss' }); }
      strike(proxy, victim, h.stats.damage * BOSS.damage, h.stats.knockback * 1.2, { head: h.part });
      h.attackIn = h.stats.interval * (0.9 + random() * 0.3);
      h.lunge = 0.15;
    });
    // Stomp: knocks back everyone close by.
    if ((boss.stompIn -= dt) <= 0) {
      boss.stompIn = BOSS.stomp.every;
      const wave = map === 'island';
      const radius = BOSS.stomp.radius * (wave ? 1.5 : 1);
      for (const o of players) {
        if (Math.hypot(o.x - boss.x, o.y - boss.y) > radius + BOSS.radius) continue;
        push(o, boss, BOSS.stomp.push * (wave ? 1.3 : 1));
        hurt(o, BOSS.stomp.damage, null);
      }
      emit('stomp', { x: boss.x, y: boss.y, radius: radius + BOSS.radius, wave });
      // Lava: the floor cracks open. Arctic: the ice breaks into water holes.
      if (boss.extras < 6 && (map === 'lava' || map === 'arctic')) {
        boss.extras++;
        const a = random() * Math.PI * 2, d = R(30, 60);
        const x = boss.x + Math.cos(a) * d, y = boss.y + Math.sin(a) * d;
        if (map === 'lava') {
          const b = a + R(-1, 1);
          L.features.push({ kind: 'lava', pts: [[x, y], [x + Math.cos(b) * 18, y + Math.sin(b) * 18], [x + Math.cos(b + 0.5) * 34, y + Math.sin(b + 0.5) * 34]], w: 8, style: 'crack', fresh: state.time });
        } else L.features.push({ kind: 'water', x, y, r: 11, style: 'hole', fresh: state.time });
      }
    }
  }

  // ---------- map events: gusts, eruptions, tide, fires ----------
  function mapStep(dt) {
    if (L.gusts) {
      if (!state.gust && (gustIn -= dt) <= 0) {
        const a = random() * Math.PI * 2;
        state.gust = { dx: Math.cos(a), dy: Math.sin(a), warn: GUST.warn, blow: GUST.blow };
        emit('gustWarn', { dx: state.gust.dx, dy: state.gust.dy });
      } else if (state.gust) {
        const g = state.gust;
        if (g.warn > 0) {
          if ((g.warn -= dt) <= 0) emit('gust', {});
        } else {
          for (const f of living()) {
            if (f.stunFor > 0) continue;
            const k = GUST.push * f.stats.knockTaken * dt;
            tryMove(f, f.x + g.dx * k, f.y + g.dy * k, false);
          }
          if ((g.blow -= dt) <= 0) { state.gust = null; gustIn = R(...GUST.every); }
        }
      }
    }
    if (L.eruptions) {
      if ((eruptIn -= dt) <= 0) {
        eruptIn = R(...ERUPT.every);
        const n = 3 + (fighters.length > 5 ? 1 : 0);
        for (let i = 0; i < n; i++) {
          const near = living()[Math.floor(random() * living().length)];
          let x = near ? near.x + R(-30, 30) : R(-80, 80), y = near ? near.y + R(-25, 25) : R(-60, 60);
          if (random() < 0.35) { x = R(-L.edge.rx, L.edge.rx) * 0.7; y = R(-L.edge.ry, L.edge.ry) * 0.7; }
          state.blobs.push({ x, y, lands: state.time + ERUPT.fall, from: L.volcano ?? { x: 0, y: -200 } });
        }
        emit('eruption', {});
      }
      for (const b of state.blobs) {
        if (b.lands > state.time) continue;
        b.done = true;
        for (const o of living()) {
          if (has(o, 'fireproof') || Math.hypot(o.x - b.x, o.y - b.y) > ERUPT.radius + BODY_R) continue;
          hurt(o, ERUPT.damage, null);
          ignite(o, null);
        }
        if (boss && Math.hypot(boss.x - b.x, boss.y - b.y) < BOSS.radius) continue;
        L.features.push({ kind: 'puddle', x: b.x, y: b.y, r: 13, until: state.time + ERUPT.puddle });
        emit('splat', { x: b.x, y: b.y });
      }
      state.blobs = state.blobs.filter((b) => !b.done);
    }
    if (L.tides) {
      const c = state.time % TIDE.cycle;
      const k = c < TIDE.in ? 1 : c < TIDE.in + 2 ? 1 - (1 - TIDE.low) * ((c - TIDE.in) / 2)
        : c < TIDE.in + 5 ? TIDE.low : c < TIDE.in + 7 ? TIDE.low + (1 - TIDE.low) * ((c - TIDE.in - 5) / 2) : 1;
      if (L.tide === 1 && k < 1) emit('tideIn', {});
      L.tide = k;
      for (const isl of L.islands) isl.r = isl.baseR * k;
    }
    L.features = L.features.filter((f) => !(f.until && f.until < state.time));
    state.fires = state.fires.filter((f) => f.until > state.time);

  }

  // ---------- keeping monsters apart ----------
  // Anyone flying fast from knockback slams into who they hit (only the flier is hurt).
  function separate() {
    const list = living().filter((f) => f.stunFor <= 0);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= BODY_GAP) continue;
        if (d < 0.01) { dx = 1; dy = 0; d = 1; }
        for (const f of [a, b]) {
          const speed = Math.hypot(f.vx, f.vy);
          if (speed <= EFFECTS.slam.speed) continue;
          if (!f.stats.parts.body.noSlamDamage) hazard(f, (speed - EFFECTS.slam.speed) * EFFECTS.slam.damage);
          f.vx *= 0.2; f.vy *= 0.2;
          emit('slam', { id: f.id });
        }
        const move = (BODY_GAP - d) / 2;
        nudge(a, a.x - (dx / d) * move, a.y - (dy / d) * move);
        nudge(b, b.x + (dx / d) * move, b.y + (dy / d) * move);
      }
    }
    if (boss) {
      for (const f of list) {
        const dx = f.x - boss.x, dy = f.y - boss.y, d = Math.hypot(dx, dy) || 1;
        const min = BOSS.radius + BODY_R;
        if (d < min) nudge(f, boss.x + (dx / d) * min, boss.y + (dy / d) * min);
      }
    }
  }
  const nudge = (f, x, y) => { if (!blockedAt(f, x, y, true)) placeAt(f, x, y, true); };

  // ---------- knockouts ----------
  function creditKo(f) {
    const killer = f.koBy !== undefined ? f.koBy : recentHitter(f);
    f.koBy = undefined;
    if (!killer || killer === f || mode === 'boss') return null;
    killer.knockouts++;
    award(killer, 'knockout');
    if (mode === 'brawl') {
      if (!state.firstBlood) { state.firstBlood = true; award(killer, 'firstBlood'); }
      if (leaders.includes(f.id) && !killer.achievements.giantSlayer) award(killer, 'giantSlayer');
    }
    return killer;
  }

  function respawn(f) {
    const r = f.stats.parts.body;
    Object.assign(f, {
      alive: true, hp: f.maxHp, vx: 0, vy: 0, burnFor: 0, poison: [], slowFor: 0, slowK: 1, heldFor: 0, stunFor: 0, webHp: 0,
      hole: null, headlessFor: 0, headlessUsed: false, poked: false, streak: 0, ramming: false, route: null, hroute: null,
      lowAt: null, steerA: null, shellUsed: f.shellUsed && !r.hideInShell,
    });
    let p;
    if (mode === 'race') {
      // Back 2 checkpoints from the last one passed (undoing a lap if that goes back over the start line).
      for (let k = Math.min(RACE.setBack, f.done); k > 0; k--) {
        if (f.lastCp === 0) { f.lap--; f.lapStart = f.prevLapStart ?? f.lapStart; }
        f.lastCp = (f.lastCp - 1 + N) % N;
        f.done--;
      }
      const c = L.track.pts[f.lastCp];
      p = [c[0], c[1]];
      f.cp = (f.lastCp + 1) % N;
    } else p = edgeSpot(L, random, boss);
    f.x = p[0]; f.y = p[1];
    emit('respawn', { id: f.id });
  }

  function settle() {
    const fallen = [];
    for (const f of fighters) {
      if (!f.alive || f.hp > 0 || f.headlessFor > 0) continue;
      const { head, body } = f.stats.parts;
      if (head.headless && !f.headlessUsed) {
        // Runs around for a few seconds first. The knockout already belongs to whoever did this.
        f.headlessUsed = true;
        f.headlessFor = head.headless;
        f.hp = 0;
        f.koBy = recentHitter(f);
        f.heldFor = 0;
        emit('headless', { id: f.id });
        continue;
      }
      if (body.rebirth && !f.reborn) {
        // Phoenix: the knockout still counts, but it bursts into flames and comes back.
        const killer = creditKo(f);
        f.reborn = true;
        f.hp = Math.round(f.maxHp * body.rebirth.hp);
        f.burnFor = 0; f.poison = [];
        for (const o of living()) {
          if (o !== f && enemies(f, o) && Math.hypot(o.x - f.x, o.y - f.y) < body.rebirth.radius) { hurt(o, body.rebirth.damage, f); ignite(o, f); }
        }
        if (boss && Math.hypot(boss.x - f.x, boss.y - f.y) < body.rebirth.radius + BOSS.radius) hitBoss(f, body.rebirth.damage);
        emit('rebirth', { id: f.id, by: killer?.id ?? null });
        continue;
      }
      fallen.push(f);
    }

    if (RESPAWNS.has(mode)) {
      for (const f of fallen) {
        const killer = creditKo(f);
        f.alive = false;
        f.hp = 0;
        f.kos++;
        f.stay = 0;
        f.respawnIn = mode === 'race' ? RACE.respawn : mode === 'boss' ? BOSS.respawn : HILL.respawn;
        emit('ko', { id: f.id, by: killer?.id ?? (mode === 'boss' && state.time - f.lastHitAt < KO_CREDIT_SECS && f.lastHitBy === 'boss' ? 'boss' : null), inLava: f.inLava, inWater: f.inWater });
      }
    } else {
      let standing = living().length;
      for (const f of fallen.sort((a, b) => a.hp - b.hp)) {
        f.alive = false;
        f.hp = 0;
        f.kos++;
        f.place = standing--;
        f.outAt = state.time;
        const killer = creditKo(f);
        emit('ko', { id: f.id, by: killer?.id ?? null, inLava: f.inLava, inWater: f.inWater });
      }
      if (mode === 'team') {
        for (const team of new Set(fighters.map((f) => f.team))) {
          const all = fighters.filter((f) => f.team === team), alive = all.filter((f) => f.alive);
          if (all.length > 1 && alive.length === 1) alive[0].lastStand = true;
        }
      }
    }
    checkOver(fallen);
  }

  // ---------- the end and the ranking ----------
  function rankBy(list, key) {
    const sorted = [...list].sort((a, b) => key(b) - key(a));
    sorted.forEach((f, i) => {
      const prev = sorted[i - 1];
      f.place = prev && key(prev) === key(f) ? prev.place : i + 1;
    });
    return sorted;
  }
  const best = (list, key) => {
    const top = Math.max(...list.map(key));
    return top > 0 ? list.filter((f) => key(f) === top) : [];
  };

  function checkOver(fallen) {
    if (state.over) return;
    const t = state.time;
    if (mode === 'brawl') {
      if (living().length > 1) return;
      const winner = living()[0] ?? fallen[fallen.length - 1];
      if (winner) winner.place = 1;
      for (const f of fighters) {
        if (f.place > 3) continue;
        const end = f.outAt ?? t;
        const lowAtEnd = f.place === 1 && f.hp < f.maxHp * CLOSE_CALL.below;
        if (lowAtEnd || (f.lowAt !== null && end - f.lowAt >= CLOSE_CALL.survive)) award(f, 'closeCall');
      }
      end(winner ? [winner] : []);
    } else if (mode === 'team') {
      const teams = new Set(living().map((f) => f.team));
      if (teams.size > 1) return;
      const team = teams.size ? [...teams][0] : fallen[fallen.length - 1]?.team;
      state.winnerTeam = team;
      const winners = fighters.filter((f) => f.team === team);
      for (const f of fighters) {
        f.place = f.team === team ? 1 : 2;
        f.won = f.team === team;
      }
      for (const f of best(fighters, (o) => Math.round(o.damageDealt))) award(f, 'mvp');
      for (const f of winners) {
        if (f.lastStand && f.alive) award(f, 'lastStand');
        if (f.kos === 0) award(f, 'survivor');
      }
      end(winners, team);
    } else if (mode === 'hill') {
      if (t < HILL.secs) return;
      rankBy(fighters, (f) => Math.round(f.hillTime * 10));
      for (const f of best(fighters, (o) => Math.round(o.bestStay * 10))) award(f, 'royalGuard');
      for (const f of best(fighters, (o) => o.bounced)) award(f, 'bouncer');
      for (const f of fighters) if (f.alive && f.onHill) award(f, 'atTheBell');
      end(fighters.filter((f) => f.place === 1));
    } else if (mode === 'race') {
      const racing = fighters.filter((f) => !f.finished);
      if (!(state.endAt !== null && t >= state.endAt) && racing.length && t < RACE.maxSecs) return;
      rankBy(fighters, (f) => Math.round(progress(f) * 100));
      const laps = fighters.filter((f) => f.bestLap !== null);
      if (laps.length) {
        const fastest = Math.min(...laps.map((f) => Math.round(f.bestLap * 10)));
        for (const f of laps) if (Math.round(f.bestLap * 10) === fastest) award(f, 'fastestLap');
      }
      end(fighters.filter((f) => f.place === 1));
    } else if (mode === 'boss') {
      if (!boss.defeated && t < BOSS.secs) return;
      rankBy(fighters, (f) => Math.round(f.damageDealt));
      for (const f of fighters) if (f.kos === 0) award(f, 'ironWill');
      for (const f of best(fighters, (o) => Math.round(o.chased * 10))) award(f, 'bait');
      end(fighters.filter((f) => f.place === 1));
    }
  }

  function end(winners, team = null) {
    state.over = true;
    if (team) emit('teamWin', { team });
    else if (mode === 'boss' && !boss.defeated) emit('bossWins', { id: winners[0]?.id ?? null });
    else if (winners.length) emit('win', { id: winners[0].id, ids: winners.map((w) => w.id) });
  }

  // ---------- per-step scoring for King of the Hill and Race ----------
  function score(dt) {
    if (mode === 'hill') {
      for (const f of fighters) {
        const on = f.alive && f.onHill;
        if (on) {
          f.hillTime += dt;
          f.stay += dt;
          f.bestStay = Math.max(f.bestStay, f.stay);
        } else {
          if (f.wasOnHill && f.alive) {
            // Shoved off: whoever hit it last gets a Bouncer point.
            const by = state.time - f.lastHitAt < 1.2 ? byId(f.lastHitBy) : null;
            if (by && by.onHill) { by.bounced++; award(by, 'bouncer', 0); emit('bounce', { id: f.id, by: by.id }); }
          }
          f.stay = 0;
        }
        f.wasOnHill = on;
      }
    }
    if (mode === 'race') {
      for (const f of living()) raceProgress(f, dt);
      const running = living();
      if (state.time > 8 && running.length > 1 && fighters.length > 2) {
        running.reduce((a, b) => (progress(b) < progress(a) ? b : a)).wasLast = true;
      }
      // Lapper: a point for every monster you get a whole lap ahead of.
      for (const a of fighters) {
        for (const b of fighters) {
          if (a === b) continue;
          const laps = Math.floor((a.done - b.done) / N);
          if (laps > (a.lapped[b.id] ?? 0) && !b.finished) {
            a.lapped[b.id] = laps;
            award(a, 'lapper');
            emit('lapped', { id: b.id, by: a.id });
          }
        }
      }
    }
  }

  return {
    state,
    step(dt) {
      if (state.over) return;
      state.time += dt;
      // Fast-forward for long Brawls and Team Battles.
      if (mode === 'brawl' || mode === 'team') {
        const speed = FAST_FORWARD.find((s) => state.time >= s.at)?.speed ?? 1;
        if (speed !== state.speed) { state.speed = speed; emit('fastForward', { speed }); }
      }
      mapStep(dt);
      for (const f of fighters) {
        if (f.alive || !RESPAWNS.has(mode) || f.finished) continue;
        if ((f.respawnIn -= dt) <= 0) respawn(f);
      }
      bossStep(dt);
      // Random order each step so nobody always attacks first.
      const order = living().map((f) => [random(), f]).sort((a, b) => a[0] - b[0]);
      for (const [, f] of order) act(f, dt);
      separate();
      score(dt);
      settle();
    },
    takeEvents() {
      return state.events.splice(0);
    },
    // Best place first: { id, name, color, team, place, won, knockouts, achievements: { id: count }, score }.
    results() {
      const scoreText = (f) => (mode === 'hill' ? `${Math.round(f.hillTime)} s on the hill`
        : mode === 'race' ? (f.finished ? `Finished #${f.finishOrder}` : `Lap ${Math.min(RACE.laps, f.lap + 1)}`)
          : mode === 'boss' ? `${Math.round(f.damageDealt)} damage`
            : mode === 'team' ? (f.won ? 'Winning team' : '') : '');
      return [...fighters]
        .sort((a, b) => (a.place ?? 99) - (b.place ?? 99))
        .map((f) => ({
          id: f.id, name: f.name, color: f.color, team: f.team, place: f.place, won: Boolean(f.won),
          knockouts: f.knockouts, achievements: Object.fromEntries(Object.entries(f.achievements).filter(([, n]) => n > 0)),
          score: scoreText(f),
        }));
    },
  };
}
