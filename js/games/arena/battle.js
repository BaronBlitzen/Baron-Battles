// ARENA battle simulation: monsters fight by themselves. No drawing and no page access here,
// so the TV can run it as referee and balance tests can run thousands of fights.
// The floor is a circle around (0,0); render.js squashes it to look viewed from above.
import { HEADS, BODIES, LEGS, CHEER, SUDDEN_DEATH_AT, PRIZES, LEVEL_BONUS } from './data.js';

const REACH = 27;      // how close a monster must be to bite
const BODY_GAP = 22;   // monsters can't stand closer than this
const LAVA_DPS = 22;

// How much a part's level multiplies its main job.
const power = (monster, slot) => 1 + ((monster.levels?.[slot] ?? 1) - 1) * LEVEL_BONUS[slot];

// monsters: [{ id, name, color, head, body, legs, levels? }]
export function createBattle(monsters, { random = Math.random } = {}) {
  const startRadius = 105 + monsters.length * 7;
  const fighters = monsters.map((m, i) => {
    const angle = (i / monsters.length) * Math.PI * 2 + random() * 0.3;
    const hp = Math.round(BODIES[m.body].hp * power(m, 'body'));
    return {
      ...m,
      x: Math.cos(angle) * startRadius * 0.7,
      y: Math.sin(angle) * startRadius * 0.7,
      vx: 0, vy: 0, // knockback velocity
      hp, maxHp: hp, alive: true, facing: 1, moving: false, inLava: false,
      target: null, rethink: 0,
      attackIn: 0.6 + random() * 0.6, holdIn: 1 + random(), kickIn: 1.5 + random(),
      heldFor: 0, cheerFor: 0, cheered: false, lunge: 0, flash: 0,
      lastHitBy: null, lastHitAt: -99, knockouts: 0, place: null,
    };
  });

  const state = { time: 0, radius: startRadius, startRadius, fighters, events: [], over: false, suddenDeath: false };
  const living = () => fighters.filter((f) => f.alive);
  const emit = (type, data) => state.events.push({ type, ...data });

  function radiusAt(t) {
    if (t <= SUDDEN_DEATH_AT) return startRadius * (1 - 0.28 * (t / SUDDEN_DEATH_AT));
    return Math.max(0, startRadius * 0.72 * (1 - (t - SUDDEN_DEATH_AT) / 22));
  }

  function hurt(victim, amount, attacker, { quiet = false } = {}) {
    if (!victim.alive) return;
    victim.hp -= amount;
    if (attacker) { victim.lastHitBy = attacker.id; victim.lastHitAt = state.time; }
    if (!quiet) { victim.flash = 0.15; emit('hit', { id: victim.id, amount: Math.round(amount) }); }
  }

  function strike(attacker, victim, dmg, push) {
    const legs = LEGS[victim.legs];
    const body = BODIES[victim.body];
    const dodge = (legs.dodge ?? 0) + (body.dodge ?? 0);
    if (dodge && victim.heldFor <= 0 && random() < dodge) {
      emit('dodge', { id: victim.id });
      return false;
    }
    const boost = attacker.cheerFor > 0 ? CHEER.damage : 1;
    const raw = dmg * power(attacker, 'head') * boost * (0.8 + random() * 0.4);
    hurt(victim, Math.max(1, raw * (1 - body.armor) - body.soak), attacker);
    if (push && !legs.sturdy) {
      const dx = victim.x - attacker.x, dy = victim.y - attacker.y;
      const d = Math.hypot(dx, dy) || 1;
      victim.vx += (dx / d) * push * boost;
      victim.vy += (dy / d) * push * boost;
      victim.heldFor = 0;
      if (push > 80) emit('bonk', { id: victim.id, by: attacker.id });
    }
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
    const head = HEADS[f.head], legs = LEGS[f.legs], body = BODIES[f.body];
    f.attackIn -= dt * (BODIES[f.body].haste ?? 1); f.holdIn -= dt; f.kickIn -= dt; f.rethink -= dt;
    f.cheerFor = Math.max(0, f.cheerFor - dt);
    f.flash = Math.max(0, f.flash - dt);
    f.lunge = Math.max(0, f.lunge - dt);
    f.heldFor = Math.max(0, f.heldFor - dt);

    // Knockback slides and wears off.
    f.x += f.vx * dt; f.y += f.vy * dt;
    const drag = Math.exp(-4 * dt);
    f.vx *= drag; f.vy *= drag;
    const sliding = Math.hypot(f.vx, f.vy) > 25;

    const out = Math.hypot(f.x, f.y);
    const wasInLava = f.inLava;
    f.inLava = out > state.radius;
    if (f.inLava) {
      if (!wasInLava) emit('lava', { id: f.id, by: state.time - f.lastHitAt < 3 ? f.lastHitBy : null });
      hurt(f, LAVA_DPS * dt, null, { quiet: true });
    }

    f.moving = false;
    if (sliding) return;

    let target = fighters.find((o) => o.id === f.target && o.alive);
    if (!target || f.rethink <= 0) {
      target = pickTarget(f);
      f.target = target?.id ?? null;
      f.rethink = 1 + random() * 1.5;
    }

    let speed = legs.speed * power(f, 'legs') * body.speed * (f.cheerFor > 0 ? CHEER.speed : 1);
    if (legs.flop) speed *= Math.sin(state.time * 7 + f.maxHp) > 0 ? 1.8 : 0.2; // flop, rest, flop
    if (f.inLava) speed *= 0.7;

    let mx = 0, my = 0;
    const dist = target ? Math.hypot(target.x - f.x, target.y - f.y) : Infinity;
    const safeToStay = out < state.radius - 8;
    if (!safeToStay && out > 1) {
      // Get away from the lava first.
      mx = -f.x / out; my = -f.y / out;
    } else if (target && dist > REACH - 2) {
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

    if (!target || dist > REACH) return;

    if (head.hold && f.holdIn <= 0 && target.heldFor <= 0) {
      if (strike(f, target, head.dmg, 0)) {
        target.heldFor = head.hold.secs;
        emit('hold', { id: target.id, by: f.id });
      }
      f.holdIn = head.hold.every;
      f.attackIn = head.every;
      f.lunge = 0.15;
    } else if (f.attackIn <= 0) {
      strike(f, target, head.dmg, head.push);
      f.attackIn = head.every;
      f.lunge = 0.15;
    }
    if (legs.kick && f.kickIn <= 0) {
      strike(f, target, legs.kick.dmg, legs.kick.push);
      f.kickIn = legs.kick.every;
      emit('kick', { id: f.id });
    }
  }

  function separate() {
    const list = living();
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= BODY_GAP) continue;
        if (d < 0.01) { dx = 1; dy = 0; d = 1; }
        const move = (BODY_GAP - d) / 2;
        a.x -= (dx / d) * move; a.y -= (dy / d) * move;
        b.x += (dx / d) * move; b.y += (dy / d) * move;
      }
    }
  }

  function settle() {
    const alive = living();
    const fallen = alive.filter((f) => f.hp <= 0).sort((a, b) => a.hp - b.hp);
    let standing = alive.length;
    for (const f of fallen) {
      f.alive = false;
      f.hp = 0;
      f.place = standing--;
      const killer = state.time - f.lastHitAt < 3 ? fighters.find((o) => o.id === f.lastHitBy) : null;
      if (killer) killer.knockouts++;
      emit('ko', { id: f.id, by: killer?.id ?? null, inLava: f.inLava });
    }
    if (standing <= 1) {
      state.over = true;
      const winner = living()[0] ?? fallen[fallen.length - 1];
      if (winner) { winner.place = 1; emit('win', { id: winner.id }); }
    }
  }

  return {
    state,
    step(dt) {
      if (state.over) return;
      state.time += dt;
      state.radius = radiusAt(state.time);
      if (!state.suddenDeath && state.time >= SUDDEN_DEATH_AT) {
        state.suddenDeath = true;
        emit('suddenDeath', {});
      }
      // Random order each step so nobody always attacks first.
      const order = living().map((f) => [random(), f]).sort((a, b) => a[0] - b[0]);
      for (const [, f] of order) if (f.hp > 0) act(f, dt);
      separate();
      settle();
    },
    // One cheer per monster per battle. Returns false if it can't be used.
    cheer(id) {
      const f = fighters.find((o) => o.id === id);
      if (!f || !f.alive || f.cheered || state.over) return false;
      f.cheered = true;
      f.cheerFor = CHEER.secs;
      emit('cheer', { id });
      return true;
    },
    takeEvents() {
      return state.events.splice(0);
    },
    // Best place first, with the coins each monster earned.
    results() {
      return [...fighters]
        .sort((a, b) => (a.place ?? 0) - (b.place ?? 0))
        .map((f) => ({
          id: f.id, name: f.name, color: f.color, place: f.place, knockouts: f.knockouts,
          coins: PRIZES.showUp + f.knockouts * PRIZES.knockout + (PRIZES.place[f.place - 1] ?? 0),
        }));
    },
  };
}
