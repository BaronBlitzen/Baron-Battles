// Turns a monster's three parts (and their levels) into real numbers for the battle,
// plus 1–5 bars for the phone. No page access, so balance tests can use it too.
import { PARTS, SLOTS, STAT_RULES, REACH, LEVEL_BONUS, STAT_BARS } from './data.js';

const clamp = (v, min = -Infinity, max = Infinity) => Math.min(max, Math.max(min, v));

// monster: { head, body, legs, levels? }
export function monsterStats(monster) {
  const parts = Object.fromEntries(SLOTS.map((s) => [s, PARTS[s][monster[s]]]));
  const points = {};
  const labels = new Set();
  for (const slot of SLOTS) {
    for (const [stat, p] of Object.entries(parts[slot].stats)) points[stat] = (points[stat] ?? 0) + p;
    for (const label of parts[slot].labels ?? []) labels.add(label);
  }
  const value = (stat, extra = 0) => {
    const r = STAT_RULES[stat];
    return clamp(r.base + ((points[stat] ?? 0) + extra) * r.step, r.min, r.max);
  };
  // Levels make each part better at its main job.
  const level = (slot, stat) => 1 + ((monster.levels?.[slot] ?? 1) - 1) * (LEVEL_BONUS[slot][stat] ?? 0);
  const { head, body, legs } = parts;

  const weight = points.weight ?? 0;
  // Heavier = pushed less; lighter = pushed more. Planted legs halve it again.
  let knockTaken = weight >= 0 ? 1 / (1 + weight * STAT_RULES.weight.per) : 1 + -weight * STAT_RULES.weight.per;
  if (legs.planted) knockTaken *= legs.planted;
  if (legs.slippery) knockTaken *= legs.slippery;
  if (body.knockTaken) knockTaken *= body.knockTaken;

  // Speed on land, in water (swimmers only) and on ice. Legs with `water`/`ice` swap their own speed points.
  const legPoints = legs.stats.speed ?? 0;
  const legLevel = level('legs', 'speed');
  const speed = value('speed') * legLevel * (body.speedK ?? 1);
  const swimming = labels.has('swimming');
  let waterSpeed = legs.water !== undefined ? value('speed', legs.water - legPoints) * legLevel * (body.speedK ?? 1) : speed * 0.85;
  let iceSpeed = legs.ice !== undefined ? value('speed', legs.ice - legPoints) * legLevel * (body.speedK ?? 1) : speed;
  if (body.bellySlide) iceSpeed *= body.bellySlide;
  if (body.inWater) waterSpeed *= body.inWater.speed;

  let dodge = value('dodge');
  let flySpeed = 1;
  if (body.featheredFlight && labels.has('flying')) { // combo: Feathers + Flying
    flySpeed = body.featheredFlight.speed;
    dodge = Math.min(STAT_RULES.dodge.max, dodge + body.featheredFlight.dodge);
  }

  return {
    parts,
    labels,
    damage: value('damage') * level('head', 'damage'),
    interval: STAT_RULES.attackSpeed.base / STAT_RULES.attackSpeed.factor ** (points.attackSpeed ?? 0),
    knockback: value('knockback'),
    reach: REACH[head.reach] ?? REACH.short,
    health: Math.round(value('health') * level('body', 'health')),
    armor: value('armor'),
    weight,
    knockTaken,
    speed: speed * flySpeed,
    waterSpeed: swimming ? waterSpeed : speed * flySpeed,
    iceSpeed: iceSpeed * flySpeed,
    dodge,
  };
}

// 1–5 for each stat, for the phone's bars.
export function statBars(stats) {
  const real = { ...stats, attackSpeed: stats.interval };
  return STAT_BARS.map((b) => {
    const t = (real[b.id] - b.from) / (b.to - b.from);
    return { ...b, value: clamp(Math.round(1 + t * 4), 1, 5) };
  });
}
