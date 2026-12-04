// Biologists Arena numbers. Rules: docs/arena-rules.md. Tune battle balance here.
// Built so far: 4 of the 12 animals, the Lava map and the Brawl mode.

export const ANIMALS = {
  shark:   { name: 'Shark',   icon: '🦈' },
  turtle:  { name: 'Turtle',  icon: '🐢' },
  chicken: { name: 'Chicken', icon: '🐔' },
  goat:    { name: 'Goat',    icon: '🐐' },
  // Mythic animals get `mythic: true` (1/3 as likely as a common part, purple outline).
};
export const ANIMAL_IDS = Object.keys(ANIMALS);
export const SLOTS = ['head', 'body', 'legs'];

// Each part changes stats by points: +1 a little better, +3 a lot better, minus = worse.
// STAT_RULES below turns the points into real numbers. Specials are read by battle.js.
export const PARTS = {
  head: {
    shark: {
      name: 'Huge Chomp', stats: { damage: 3, attackSpeed: -1, knockback: 1 }, reach: 'short',
      frenzy: { step: 0.15, max: 5 },
      text: 'Huge bite. Frenzy: attacks faster each hit in a row on the same target.',
    },
    turtle: {
      name: 'Snapping Beak', stats: { damage: 1, knockback: -1 }, reach: 'short',
      lockJaw: { secs: 1, every: 4 },
      text: 'Lock Jaw: bites and holds on, so the target can\'t move.',
    },
    chicken: {
      name: 'Pecker', stats: { damage: -1, attackSpeed: 3, knockback: -1 }, reach: 'short',
      eyePoke: 0.1, headless: 3,
      text: 'Very fast pecks. Eye Poke: may make the target miss. Runs around headless for 3 s at 0 health.',
    },
    goat: {
      name: 'Battering Horns', stats: { knockback: 3 }, reach: 'short',
      ram: { every: 4, range: 95, speed: 2.5, push: 2 },
      text: 'Huge knockback. Ram: a running headbutt with double knockback.',
    },
  },
  body: {
    shark: {
      name: 'Fish Skin', stats: { health: 2, armor: 1, weight: 2 },
      inWater: { speed: 1.15, attackSpeed: 1.1 },
      text: 'Solid all-rounder. A little faster and quicker to attack in water.',
    },
    turtle: {
      name: 'Shell', stats: { health: 2, armor: 3, weight: 3, speed: -1, dodge: -1 },
      hideInShell: { below: 0.25, secs: 3, damage: 0.1 },
      text: 'Very tough. Hides in its shell once when nearly beaten.',
    },
    chicken: {
      name: 'Feathers', stats: { health: -2, armor: -1, weight: -2, speed: 1, attackSpeed: 1, dodge: 1 },
      noFallDamage: true,
      text: 'Very fragile, but quick and hard to hit. No fall damage.',
    },
    goat: {
      name: 'Woolly Coat', stats: { health: 1, weight: 1 }, labels: ['warm'],
      wool: 1.5, flammable: true,
      text: 'Wool soaks up every hit a little. Warm.',
    },
  },
  legs: {
    shark: {
      name: 'Tail Fin', stats: { speed: -2 }, labels: ['swimming'],
      flop: true, inWater: { speed: 4, attackSpeed: 1.1 },
      text: 'Flops along on land, fast in water. Swimming.',
    },
    turtle: {
      name: 'Stumpy Feet', stats: { speed: -3, weight: 2 }, labels: ['swimming'],
      planted: 0.5,
      text: 'Very slow. Planted: takes half knockback. Swimming.',
    },
    chicken: {
      name: 'Runner Legs', stats: { speed: 3, dodge: 2, weight: -1 },
      zigzag: { dodge: 0.1 },
      text: 'Very fast. Zigzags, so it\'s harder to hit while running.',
    },
    goat: {
      name: 'Hooves', stats: { speed: 2, knockback: 1 }, labels: ['climbing'],
      hoofKick: { damage: 5, push: 90, every: 3.5 }, sureFooted: true,
      text: 'Fast. Hoof Kick: an extra kick now and then. Climbing.',
    },
  },
};

// How stat points become real numbers. value = base + points × step (kept between min and max).
// attackSpeed is special: seconds between attacks = base ÷ 1.3^points.
export const STAT_RULES = {
  damage:      { base: 10,  step: 3.5, min: 2 },
  attackSpeed: { base: 1.2, factor: 1.3 },
  knockback:   { base: 40,  step: 30, min: 5 },
  health:      { base: 250, step: 25, min: 100 },
  armor:       { base: 0,   step: 0.05, min: -0.15, max: 0.6 },
  speed:       { base: 36,  step: 6, min: 10 },
  dodge:       { base: 0,   step: 0.06, min: 0, max: 0.5 },
  weight:      { per: 0.15 }, // each weight point cuts (or adds) knockback taken by 15%
};
export const REACH = { short: 27, medium: 40, long: 80 };

// The 10 stats as phone bars (1–5). `from`/`to` are the real values that make a 1 and a 5.
export const STAT_BARS = [
  { id: 'damage', name: 'Attack Damage', from: 4, to: 24 },
  { id: 'attackSpeed', name: 'Attack Speed', from: 1.8, to: 0.4 },
  { id: 'knockback', name: 'Knockback', from: 5, to: 150 },
  { id: 'reach', name: 'Reach', from: 27, to: 80 },
  { id: 'health', name: 'Health', from: 150, to: 375 },
  { id: 'armor', name: 'Armor', from: -0.1, to: 0.25 },
  { id: 'weight', name: 'Weight', from: -3, to: 6 },
  { id: 'speed', name: 'Movement Speed', from: 12, to: 66 },
  { id: 'dodge', name: 'Dodge', from: 0, to: 0.25 },
];

export const MAX_LEVEL = 3;
// What each level above 1 adds to a part's main job.
export const LEVEL_BONUS = { head: { damage: 0.2 }, body: { health: 0.2 }, legs: { speed: 0.15 } };

export const LABELS = {
  swimming: '🌊 Swimming', flying: '🪽 Flying', leaping: '🦘 Leaping',
  fireproof: '🔥 Fireproof', warm: '🧣 Warm', climbing: '🧗 Climbing',
};

// Maps and modes. Only the built ones are offered in the vote.
export const MAPS = {
  lava: { name: 'Lava', icon: '🌋', built: true },
  desert: { name: 'Desert', icon: '🏜️' },
  arctic: { name: 'Arctic', icon: '❄️' },
  forest: { name: 'Forest', icon: '🌲' },
  island: { name: 'Island', icon: '🏝️' },
};
export const MODES = {
  brawl: { name: 'Brawl', icon: '💥', built: true, text: 'Everyone fights until one is left.' },
  hill: { name: 'King of the Hill', icon: '👑' },
  race: { name: 'Race', icon: '🏁' },
  boss: { name: 'Boss Fight', icon: '👹' },
  team: { name: 'Team Battle', icon: '🧪' },
};

export const ROUNDS = 5;
export const FINAL_MULTIPLIER = 2; // round 5 counts double
export const PLACE_POINTS = [5, 3, 1];

// Achievements per mode. Each is worth `points` (×count for ones that can happen more than once).
export const ACHIEVEMENTS = {
  knockout:   { icon: '💥', name: 'Knockout', points: 1 },
  firstBlood: { icon: '🩸', name: 'First Blood', points: 1 },
  closeCall:  { icon: '🫣', name: 'Close Call', points: 1 },
  giantSlayer: { icon: '🎯', name: 'Giant Slayer', points: 1 },
};

export const PACK_SIZE = 4;
export const STORAGE_SLOTS = 2;
export const MYTHIC_WEIGHT = 1 / 3;
export const TIMES = { setup: 40, vote: 15, pick: 10, build: 60, reveal: 7 }; // seconds (Ready ends a step early)

// Brawl fast-forward: playback speed after this many seconds.
export const FAST_FORWARD = [{ at: 150, speed: 3 }, { at: 120, speed: 2 }];

export const MONSTER_NAMES = ['Sir Chompsalot', 'Nugget', 'Big Linda', 'Kevin', 'Princess Doom', 'Meatball', 'Gary',
  'Lil Stompy', 'Pickles', 'Baron Von Bitey', 'Soggy Steve', 'Duchess', 'Wobbles', 'Captain Crunch', 'Mildred', 'Beefcake'];
