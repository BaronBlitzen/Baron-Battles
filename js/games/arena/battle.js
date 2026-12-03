// Biologists Arena battle simulation: monsters fight by themselves. No drawing and no page access
// here, so the TV can run it as referee and balance tests can run thousands of fights.
// Built so far: the Brawl mode on the Lava map (a rock platform surrounded by lava).
// The floor is a circle around (0,0); render.js squashes it to look viewed from above.
import { FAST_FORWARD } from './data.js';
import { monsterStats } from './stats.js';

const BODY_GAP = 22;    // monsters can't stand closer than this
const LAVA_DPS = 22;
const SLAM_SPEED = 110; // knockback faster than this slams into whatever it hits
const SLAM_DAMAGE = 0.12; // damage per unit of speed above SLAM_SPEED
const KO_CREDIT_SECS = 3; // a monster that dies within this long of a hit counts as that hitter's knockout
const CLOSE_CALL = { below: 0.1, survive: 10 };

// monsters: [{ id, name, color, head, body, legs, levels? }]
// options.leaders: ids of the monsters leading the scoreboard (for Giant Slayer).
export function createBattle(monsters, { random = Math.random, leaders = [] } = {}) {
  const radius = 98 + monsters.length * 6;
  const fighters = monsters.map((m, i) => {
    const angle = (i / monsters.length) * Math.PI * 2 + random() * 0.3;
    const stats = monsterStats(m);
    return {
      ...m,
      stats,
      x: Math.cos(angle) * radius * 0.7,
      y: Math.sin(angle) * radius * 0.7,
      vx: 0, vy: 0, // knockback velocity
      hp: stats.health, maxHp: stats.health, alive: true, facing: 1, moving: false, inLava: false,
      target: null, rethink: 0,
      attackIn: 0.6 + random() * 0.6, holdIn: 1 + random(), kickIn: 1.5 + random(), ramIn: 2 + random() * 2,
      heldFor: 0, lunge: 0, flash: 0,
      streakOn: null, streak: 0,           // Shark Frenzy
      poked: false,                        // Chicken Eye Poke: next attack misses
      headlessFor: 0, headlessUsed: false, koBy: undefined, // Headless Chicken
      shellFor: 0, shellUsed: false,       // Turtle Hide in Shell
      ramming: false,                      // Goat Ram
      lastHitBy: null, lastHitAt: -99, knockouts: 0, place: null,
      lowAt: null, outAt: null, achievements: {},
    };
  });

  const state = { time: 0, radius, fighters, events: [], over: false, speed: 1, firstBlood: false };
  const living = () => fighters.filter((f) => f.alive);
  const emit = (type, data) => state.events.push({ type, ...data });
  const award = (f, id, n = 1) => { f.achievements[id] = (f.achievements[id] ?? 0) + n; };

  function hurt(victim, amount, attacker, { quiet = false } = {}) {
    if (!victim.alive || victim.headlessFor > 0) return; // a headless chicken can't be hurt any more
    if (victim.shellFor > 0) amount *= victim.stats.parts.body.hideInShell.damage;
    victim.hp -= amount;
    if (attacker) { victim.lastHitBy = attacker.id; victim.lastHitAt = state.time; }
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

  function push(victim, from, amount) {
    const dx = victim.x - from.x, dy = victim.y - from.y;
    const d = Math.hypot(dx, dy) || 1;
    const p = amount * victim.stats.knockTaken;
    victim.vx += (dx / d) * p;
    victim.vy += (dy / d) * p;
    if (p > 20) victim.heldFor = 0;
    if (p > 80) emit('bonk', { id: victim.id, by: from.id });
  }

  // One attack. dmg 0 = push only. Returns false if it missed.
  function strike(attacker, victim, dmg, knock) {
    if (attacker.poked) {
      attacker.poked = false;
      emit('miss', { id: attacker.id });
      return false;
    }
    const zig = victim.stats.parts.legs.zigzag;
    const dodge = victim.stats.dodge + (zig && victim.moving ? zig.dodge : 0);
    if (dodge && victim.heldFor <= 0 && victim.shellFor <= 0 && random() < dodge) {
      emit('dodge', { id: victim.id });
      return false;
    }
    if (dmg > 0) {
      const body = victim.stats.parts.body;
      const raw = dmg * (0.8 + random() * 0.4);
      hurt(victim, Math.max(1, raw * (1 - victim.stats.armor) - (body.wool ?? 0)), attacker);
    }
    if (knock > 0) push(victim, attacker, knock);
    return true;
  }

  function pickTarget(f) {
    const others = living().filter((o) => o !== f);
    if (!others.length) return null;
    const attacker = others.find((o) => o.id === f.lastHitBy);
    if (attacker && state.time - f.lastHitAt < 2 && random() < 0.35) return attacker;
    // Mostly the closest, with some noise so everyone doesn't pile onto the same monster.
    let best = null, bestScore = Infinity;
    for (const o of others) {
      const score = Math.hypot(o.x - f.x, o.y - f.y) * (0.7 + random() * 0.6);
      if (score < bestScore) { best = o; bestScore = score; }
    }
    return best;
  }

  function act(f, dt) {
    const { stats } = f;
    const { head, legs } = stats.parts;
    f.attackIn -= dt; f.holdIn -= dt; f.kickIn -= dt; f.ramIn -= dt; f.rethink -= dt;
    f.flash = Math.max(0, f.flash - dt);
    f.lunge = Math.max(0, f.lunge - dt);
    f.heldFor = Math.max(0, f.heldFor - dt);
    f.shellFor = Math.max(0, f.shellFor - dt);
    f.headlessFor = Math.max(0, f.headlessFor - dt);

    // Knockback slides and wears off.
    f.x += f.vx * dt; f.y += f.vy * dt;
    const drag = Math.exp(-4 * dt);
    f.vx *= drag; f.vy *= drag;
    const sliding = Math.hypot(f.vx, f.vy) > 25;

    const out = Math.hypot(f.x, f.y);
    const wasInLava = f.inLava;
    f.inLava = out > state.radius;
    if (f.inLava) {
      if (!wasInLava) emit('lava', { id: f.id, by: state.time - f.lastHitAt < KO_CREDIT_SECS ? f.lastHitBy : null });
      hurt(f, LAVA_DPS * dt, null, { quiet: true });
    }

    f.moving = false;
    if (sliding || f.shellFor > 0) { f.ramming = false; return; }

    let target = fighters.find((o) => o.id === f.target && o.alive);
    if (!target || f.rethink <= 0) {
      target = pickTarget(f);
      f.target = target?.id ?? null;
      f.rethink = 1 + random() * 1.5;
    }

    const dist = target ? Math.hypot(target.x - f.x, target.y - f.y) : Infinity;
    const headless = f.headlessFor > 0;
    if (head.ram && !headless && !f.ramming && f.ramIn <= 0 && target && dist > stats.reach && dist < head.ram.range) {
      f.ramming = true;
      emit('ramStart', { id: f.id });
    }

    let speed = stats.speed;
    if (legs.flop) speed *= Math.sin(state.time * 7 + f.maxHp) > 0 ? 1.8 : 0.2; // flop, rest, flop
    if (f.ramming) speed *= head.ram.speed;
    if (headless) speed *= 1.4; // running around like a headless chicken
    if (f.inLava) speed *= 0.7;

    let mx = 0, my = 0;
    const safeToStay = out < state.radius - 8;
    if (!safeToStay && out > 1) {
      // Get away from the lava first.
      mx = -f.x / out; my = -f.y / out;
    } else if (headless) {
      const a = state.time * 3 + f.maxHp;
      mx = Math.cos(a) * 0.7 + Math.sin(a * 2.3) * 0.5; my = Math.sin(a * 1.7) * 0.8;
    } else if (target && dist > stats.reach - 2) {
      mx = (target.x - f.x) / dist; my = (target.y - f.y) / dist;
      if (legs.zigzag) {
        const wiggle = Math.sin(state.time * 6 + f.maxHp) * 0.8;
        [mx, my] = [mx - my * wiggle, my + mx * wiggle];
      }
    }
    if (target) f.facing = target.x >= f.x ? 1 : -1;
    if ((mx || my) && f.heldFor <= 0) {
      f.x += mx * speed * dt; f.y += my * speed * dt;
      f.moving = true;
    }

    if (!target || dist > stats.reach) return;

    if (headless) {
      // The head is gone: pecks do nothing. The legs can still kick.
    } else if (head.lockJaw && f.holdIn <= 0 && target.heldFor <= 0) {
      if (strike(f, target, stats.damage, 0)) {
        target.heldFor = head.lockJaw.secs;
        emit('hold', { id: target.id, by: f.id });
      }
      f.holdIn = head.lockJaw.every;
      f.attackIn = stats.interval;
      f.lunge = 0.15;
    } else if (f.attackIn <= 0) {
      let knock = stats.knockback;
      if (f.ramming) {
        knock *= head.ram.push;
        f.ramming = false;
        f.ramIn = head.ram.every;
        emit('ram', { id: target.id, by: f.id });
      }
      const hit = strike(f, target, stats.damage, knock);
      if (hit && head.eyePoke && random() < head.eyePoke) {
        target.poked = true;
        emit('poke', { id: target.id });
      }
      let interval = stats.interval;
      if (head.frenzy) {
        f.streak = hit && f.streakOn === target.id ? Math.min(head.frenzy.max, f.streak + 1) : hit ? 0 : f.streak;
        if (hit) f.streakOn = target.id;
        interval /= 1 + f.streak * head.frenzy.step;
        if (f.streak >= 3 && hit) emit('frenzy', { id: f.id });
      }
      f.attackIn = interval;
      f.lunge = 0.15;
    }
    if (legs.hoofKick && f.kickIn <= 0) {
      strike(f, target, legs.hoofKick.damage, legs.hoofKick.push);
      f.kickIn = legs.hoofKick.every;
      emit('kick', { id: f.id });
    }
  }

  // Keeps monsters apart. Anyone flying fast from knockback slams into who they hit (only the flier is hurt).
  function separate() {
    const list = living();
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= BODY_GAP) continue;
        if (d < 0.01) { dx = 1; dy = 0; d = 1; }
        for (const f of [a, b]) {
          const speed = Math.hypot(f.vx, f.vy);
          if (speed <= SLAM_SPEED) continue;
          const hitter = fighters.find((o) => o.id === f.lastHitBy);
          hurt(f, (speed - SLAM_SPEED) * SLAM_DAMAGE, hitter && state.time - f.lastHitAt < KO_CREDIT_SECS ? hitter : null);
          f.vx *= 0.2; f.vy *= 0.2;
          emit('slam', { id: f.id });
        }
        const move = (BODY_GAP - d) / 2;
        a.x -= (dx / d) * move; a.y -= (dy / d) * move;
        b.x += (dx / d) * move; b.y += (dy / d) * move;
      }
    }
  }

  function recentHitter(f) {
    return state.time - f.lastHitAt < KO_CREDIT_SECS ? fighters.find((o) => o.id === f.lastHitBy) ?? null : null;
  }

  function settle() {
    const fallen = [];
    for (const f of living()) {
      if (f.hp > 0 || f.headlessFor > 0) continue;
      if (f.stats.parts.head.headless && !f.headlessUsed) {
        // Runs around for a few seconds first. The knockout already belongs to whoever did this.
        f.headlessUsed = true;
        f.headlessFor = f.stats.parts.head.headless;
        f.hp = 0;
        f.koBy = recentHitter(f);
        f.heldFor = 0;
        emit('headless', { id: f.id });
        continue;
      }
      fallen.push(f);
    }
    let standing = living().length;
    for (const f of fallen.sort((a, b) => a.hp - b.hp)) {
      f.alive = false;
      f.hp = 0;
      f.place = standing--;
      f.outAt = state.time;
      const killer = f.koBy !== undefined ? f.koBy : recentHitter(f);
      if (killer) {
        killer.knockouts++;
        award(killer, 'knockout');
        if (!state.firstBlood) { state.firstBlood = true; award(killer, 'firstBlood'); }
        if (leaders.includes(f.id) && !killer.achievements.giantSlayer) award(killer, 'giantSlayer');
      }
      emit('ko', { id: f.id, by: killer?.id ?? null, inLava: f.inLava });
    }
    if (standing <= 1) {
      state.over = true;
      const winner = living()[0] ?? fallen[fallen.length - 1];
      if (winner) { winner.place = 1; emit('win', { id: winner.id }); }
      for (const f of fighters) {
        if (f.place > 3) continue;
        const end = f.outAt ?? state.time;
        const lowAtEnd = f.place === 1 && f.hp < f.maxHp * CLOSE_CALL.below;
        if (lowAtEnd || (f.lowAt !== null && end - f.lowAt >= CLOSE_CALL.survive)) award(f, 'closeCall');
      }
    }
  }

  return {
    state,
    step(dt) {
      if (state.over) return;
      state.time += dt;
      // Brawl fast-forward for long fights.
      const speed = FAST_FORWARD.find((s) => state.time >= s.at)?.speed ?? 1;
      if (speed !== state.speed) { state.speed = speed; emit('fastForward', { speed }); }
      // Random order each step so nobody always attacks first.
      const order = living().map((f) => [random(), f]).sort((a, b) => a[0] - b[0]);
      for (const [, f] of order) act(f, dt);
      separate();
      settle();
    },
    takeEvents() {
      return state.events.splice(0);
    },
    // Best place first: { id, name, color, place, knockouts, achievements: { id: count } }.
    results() {
      return [...fighters]
        .sort((a, b) => (a.place ?? 0) - (b.place ?? 0))
        .map((f) => ({ id: f.id, name: f.name, color: f.color, place: f.place, knockouts: f.knockouts, achievements: { ...f.achievements } }));
    },
  };
}
