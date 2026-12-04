// Biologists Arena part rules: starting monsters, the draft, building (equip, merge, storage),
// the Lab Bonus, points and the final ranking. Plain functions with no page access; the TV calls
// these and is the only referee.
import {
  ANIMALS, ANIMAL_IDS, SLOTS, MAX_LEVEL, STORAGE_SLOTS, MYTHIC_WEIGHT, PACK_SIZE,
  PLACE_POINTS, ACHIEVEMENTS, FINAL_MULTIPLIER, TEAM_WIN_POINTS,
} from './data.js';

const any = (list, random) => list[Math.floor(random() * list.length)];
let nextUid = 1;

// One random animal. Mythic animals are rarer (`mythicBoost` 2 = twice as likely, for catch-up).
export function randomAnimal(random = Math.random, mythicBoost = 1) {
  const weights = ANIMAL_IDS.map((id) => (ANIMALS[id].mythic ? MYTHIC_WEIGHT * mythicBoost : 1));
  let roll = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ANIMAL_IDS.length; i++) if ((roll -= weights[i]) < 0) return ANIMAL_IDS[i];
  return ANIMAL_IDS[ANIMAL_IDS.length - 1];
}

// A loose part: { uid, slot, animal, level }.
export const newPart = (slot, animal, level = 1) => ({ uid: nextUid++, slot, animal, level });
export const randomPart = (random = Math.random, mythicBoost = 1) =>
  newPart(any(SLOTS, random), randomAnimal(random, mythicBoost));

// Round 1: one random head, body and legs.
export function newOwner(random = Math.random) {
  return {
    parts: Object.fromEntries(SLOTS.map((s) => [s, randomAnimal(random)])),
    levels: Object.fromEntries(SLOTS.map((s) => [s, 1])),
    storage: Array(STORAGE_SLOTS).fill(null),
    tray: [],          // new parts waiting to be placed this round
    pack: null,        // the draft pack in front of this player
    picked: false,     // has picked from the current pack
    bonus: null,       // Lab Bonus choices (catch-up)
    points: 0, knockouts: 0,
  };
}

export const equipped = (owner, slot) => ({ slot, animal: owner.parts[slot], level: owner.levels[slot] });
export const monsterOf = (owner) => ({ ...owner.parts, levels: { ...owner.levels } });

// Boss Fight: the Head Biologist's experiment, 4 random heads, bodies and legs (right, front, left, back).
export const makeBoss = (random = Math.random) => ({
  segments: [0, 1, 2, 3].map(() => Object.fromEntries(SLOTS.map((s) => [s, randomAnimal(random)]))),
});

// ---------- the draft ----------
export const newPack = (random = Math.random) => Array.from({ length: PACK_SIZE }, () => randomPart(random));

// Take one part from your pack (by uid). Returns false if it isn't there.
export function pick(owner, uid) {
  if (owner.picked || !owner.pack) return false;
  const i = owner.pack.findIndex((p) => p.uid === uid);
  if (i < 0) return false;
  owner.tray.push(...owner.pack.splice(i, 1));
  owner.picked = true;
  return true;
}

// Packs move one seat along `order` (1st → 2nd → … → last → 1st). A last single part is taken automatically.
export function passPacks(order) {
  const packs = order.map((o) => o.pack);
  order.forEach((o, i) => {
    o.pack = packs[(i - 1 + order.length) % order.length];
    o.picked = false;
  });
  for (const o of order) {
    if (o.pack?.length === 1) { o.tray.push(o.pack.pop()); o.picked = true; }
    if (o.pack && !o.pack.length) o.pack = null;
  }
}

// Who gets the Lab Bonus: the lowest 1 (1–5 players) or 2 (6–8), plus anyone tied with them.
export function catchUpPlayers(list) {
  const howMany = list.length >= 6 ? 2 : 1;
  const sorted = [...list].sort((a, b) => a.points - b.points);
  const cutoff = sorted[howMany - 1]?.points;
  return sorted.filter((o) => o.points <= cutoff);
}

export function takeBonus(owner, uid) {
  const choice = owner.bonus?.find((p) => p.uid === uid);
  if (!choice) return false;
  owner.tray.push(choice);
  owner.bonus = null;
  return true;
}

// ---------- building ----------
// A place is { in: 'tray' | 'storage' | 'slot', at: index or slot name }.
function partAt(owner, place) {
  if (place.in === 'tray') return owner.tray.find((p) => p.uid === place.at) ?? null;
  if (place.in === 'storage') return owner.storage[place.at] ?? null;
  if (place.in === 'slot' && SLOTS.includes(place.at)) return equipped(owner, place.at);
  return null;
}
function removeFrom(owner, place) {
  if (place.in === 'tray') owner.tray = owner.tray.filter((p) => p.uid !== place.at);
  if (place.in === 'storage') owner.storage[place.at] = null;
}
const canMerge = (a, b) => a && b && a.slot === b.slot && a.animal === b.animal && Math.max(a.level, b.level) < MAX_LEVEL;
const merged = (a, b) => Math.min(MAX_LEVEL, a.level + b.level);

// Move a part from one place to another. Same animal and slot = merge (level up).
// Returns 'merge', 'equip', 'store', or false if it isn't allowed.
export function move(owner, from, to) {
  const part = partAt(owner, from);
  if (!part || (from.in === to.in && from.at === to.at)) return false;

  if (to.in === 'slot') {
    if (from.in === 'slot' || part.slot !== to.at) return false;
    const old = equipped(owner, to.at);
    if (old.animal === part.animal) {
      if (!canMerge(old, part)) return false;
      owner.levels[to.at] = merged(old, part);
      removeFrom(owner, from);
      return 'merge';
    }
    removeFrom(owner, from);
    owner.parts[to.at] = part.animal;
    owner.levels[to.at] = part.level;
    // The old part goes where this one came from if that was storage, else to free storage, else it's gone.
    const back = { ...newPart(old.slot, old.animal, old.level) };
    if (from.in === 'storage') owner.storage[from.at] = back;
    else {
      const free = owner.storage.indexOf(null);
      if (free >= 0) owner.storage[free] = back;
    }
    return 'equip';
  }

  if (to.in === 'storage') {
    if (from.in === 'slot' || !(to.at >= 0 && to.at < owner.storage.length)) return false;
    const there = owner.storage[to.at];
    if (there && there.animal === part.animal && there.slot === part.slot) {
      if (!canMerge(there, part)) return false;
      owner.storage[to.at] = { ...there, level: merged(there, part) };
      removeFrom(owner, from);
      return 'merge';
    }
    removeFrom(owner, from);
    owner.storage[to.at] = part;
    // Swapping: whatever was there goes back where this part came from.
    if (there) {
      if (from.in === 'storage') owner.storage[from.at] = there;
      else owner.tray.push(there);
    }
    return 'store';
  }
  return false;
}

// ---------- points ----------
// The points one battle result is worth: place points plus achievements, doubled in the final round.
// Team Battle has no places: everyone on the winning team gets TEAM_WIN_POINTS.
export function scoreResult(result, final, mode = 'brawl') {
  const lines = [];
  if (mode === 'team') {
    if (result.won) lines.push({ icon: '🏆', name: 'Team win', points: TEAM_WIN_POINTS });
  } else {
    const place = PLACE_POINTS[result.place - 1] ?? 0;
    if (place) lines.push({ icon: ['🥇', '🥈', '🥉'][result.place - 1], name: `${['1st', '2nd', '3rd'][result.place - 1]} place`, points: place });
  }
  for (const [id, count] of Object.entries(result.achievements)) {
    const a = ACHIEVEMENTS[id];
    if (a) lines.push({ icon: a.icon, name: count > 1 ? `${a.name} ×${count}` : a.name, points: a.points * count });
  }
  const total = lines.reduce((sum, l) => sum + l.points, 0) * (final ? FINAL_MULTIPLIER : 1);
  return { lines, total };
}

// Scoreboard order: most points first. Ties keep their old order (or a random one if there isn't one).
export function scoreboard(list, previous = []) {
  const seat = (o) => { const i = previous.indexOf(o.id); return i < 0 ? 999 + Math.random() : i; };
  const seats = new Map(list.map((o) => [o.id, seat(o)]));
  return [...list].sort((a, b) => b.points - a.points || seats.get(a.id) - seats.get(b.id));
}

// Final ranking: most points, then most knockouts. Equal on both = shared place.
export function standings(list) {
  const sorted = [...list].sort((a, b) => b.points - a.points || b.knockouts - a.knockouts);
  sorted.forEach((p, i) => {
    const prev = sorted[i - 1];
    p.rank = prev && prev.points === p.points && prev.knockouts === p.knockouts ? prev.rank : i + 1;
  });
  return sorted;
}
