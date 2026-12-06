// Biologists Arena numbers. Rules: docs/arena-rules.md. Tune battle balance here.
// All 12 animals, 5 maps and 5 modes are built.

export const ANIMALS = {
  shark:   { name: 'Shark',   icon: '🦈' },
  turtle:  { name: 'Turtle',  icon: '🐢' },
  chicken: { name: 'Chicken', icon: '🐔' },
  frog:    { name: 'Frog',    icon: '🐸' },
  goat:    { name: 'Goat',    icon: '🐐' },
  stag:    { name: 'Stag',    icon: '🦌' },
  spider:  { name: 'Spider',  icon: '🕷️' },
  snake:   { name: 'Snake',   icon: '🐍' },
  penguin: { name: 'Penguin', icon: '🐧' },
  walrus:  { name: 'Walrus',  icon: '🦭' },
  // Mythic animals: 1/3 as likely as a common part, purple outline.
  dragon:  { name: 'Dragon',  icon: '🐉', mythic: true },
  phoenix: { name: 'Phoenix', icon: '🔥', mythic: true },
};
// Mythic animals are switched off for now (user's call, Dec 2026). Set true to bring Dragon and Phoenix back.
export const MYTHICS_ON = false;
export const ANIMAL_IDS = Object.keys(ANIMALS).filter((id) => MYTHICS_ON || !ANIMALS[id].mythic);
export const SLOTS = ['head', 'body', 'legs'];

// Each part changes stats by points: +1 a little better, +3 a lot better, minus = worse.
// STAT_RULES below turns the points into real numbers. Specials are read by battle.js.
// Legs: `water` / `ice` = the legs' speed points in water / on ice (instead of `stats.speed`).
export const PARTS = {
  head: {
    shark: {
      name: 'Huge Chomp', stats: { damage: 2, attackSpeed: -1, knockback: 1 }, reach: 'short',
      frenzy: { step: 0.15, max: 7 },
      text: 'Huge bite. Frenzy: attacks faster each hit in a row on the same target (up to 7 times).',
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
    frog: {
      name: 'Sticky Tongue', stats: { damage: -1, knockback: -1 }, reach: 'long',
      yank: { every: 4, min: 36 },
      text: 'Hits from far away. Yank: grabs a far-away monster and pulls it up close.',
    },
    goat: {
      name: 'Battering Horns', stats: { knockback: 3 }, reach: 'short',
      ram: { every: 4, range: 95, speed: 2.5, push: 2 },
      text: 'Huge knockback. Ram: a running headbutt with double knockback.',
    },
    stag: {
      name: 'Antlers', stats: { damage: 1, knockback: 1 }, reach: 'short',
      antlerGuard: 3,
      text: 'Antler Guard: every hit it takes pokes the attacker back a little.',
    },
    spider: {
      name: 'Fangs', stats: { damage: 1 }, reach: 'short',
      venom: { dps: 2.5, secs: 3, slow: 0.7 },
      text: 'Venom: poison that also slows the target.',
    },
    snake: {
      name: 'Fangs', stats: { damage: 1 }, reach: 'short',
      poisonBite: { dps: 3, secs: 4, max: 4 },
      text: 'Poison Bite: poison that stacks every time it bites again.',
    },
    penguin: {
      name: 'Pointy Beak', stats: {}, reach: 'medium',
      pierce: true,
      text: 'A long beak that hits from a bit farther away. Piercing: ignores armor and cracks a hiding Shell.',
    },
    walrus: {
      name: 'Tusks', stats: { damage: 4, attackSpeed: -3 }, reach: 'short',
      haulOut: true, pierce: true,
      text: 'The biggest hits in the game, but very slow. Piercing: ignores armor and cracks a hiding Shell. Haul Out: climbs out of water and holes instantly.',
    },
    dragon: {
      name: 'Dragon Maw', stats: { damage: 2, knockback: 1 }, reach: 'short',
      flameBreath: { every: 5, range: 72, damage: 7 },
      text: 'Strong bite. Flame Breath: a cone of fire that sets everything in front of it burning.',
    },
    phoenix: {
      name: 'Fire Beak', stats: { attackSpeed: 2 }, reach: 'short',
      burnOnHit: true,
      text: 'Fast pecks that set the target burning.',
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
      speedK: 0.9, // 10% slower everywhere (land, water, ice)
      text: 'Very tough, but 10% slower. Hides in its shell once when nearly beaten.',
    },
    chicken: {
      name: 'Feathers', stats: { health: -2, weight: -2, speed: 1, attackSpeed: 1, dodge: 1 },
      noFallDamage: true, featheredFlight: { speed: 1.2, dodge: 0.08 },
      text: 'Low health, but quick and hard to hit. No fall damage. With Flying: flies faster and dodges more.',
    },
    frog: {
      name: 'Rubbery Body', stats: { health: 1, weight: -1, dodge: 1 },
      noFallDamage: true, noSlamDamage: true, knockTaken: 1.5,
      text: 'Bouncy: no damage from falls or slams, but gets knocked back 50% farther.',
    },
    goat: {
      name: 'Woolly Coat', stats: { health: 1, weight: 1 }, labels: ['warm'],
      wool: 1.5, flammable: true,
      text: 'Wool soaks up every hit a little, but burns twice as long. Warm.',
    },
    stag: {
      name: 'Deer Body', stats: { health: 1, speed: 1 }, labels: ['warm'],
      text: 'A bit tougher and a bit faster. Warm.',
    },
    spider: {
      name: 'Spinnerets', stats: { health: -1, weight: -1 },
      webShot: { every: 10, range: 110, hp: 35, immune: 3 },
      text: 'Web Shot: every 10 s wraps a monster (near or far) in a web. It can\'t move or attack until it bites through the web (35 damage).',
    },
    snake: {
      name: 'Scales', stats: { armor: 2, dodge: 1 },
      text: 'Tough, slippery scales: good armor and a little dodge.',
    },
    penguin: {
      name: 'Tuxedo', stats: {}, labels: ['warm', 'swimming'],
      bellySlide: 1.3,
      text: 'Belly Slide: faster on ice. Warm and Swimming.',
    },
    walrus: {
      name: 'Blubber', stats: { health: 4, dodge: -2, weight: 3 }, labels: ['warm'],
      speedK: 0.9, // 10% slower everywhere (land, water, ice)
      text: 'The most health in the game, but 10% slower. Heavy, so it cracks thin ice. Warm.',
    },
    dragon: {
      name: 'Dragon Scales', stats: { health: 3, armor: 2, weight: 3, speed: -1 }, labels: ['fireproof'],
      text: 'Very tough heavy armor. Fireproof.',
    },
    phoenix: {
      name: 'Rebirth', stats: { health: -1 }, labels: ['fireproof'],
      rebirth: { hp: 0.5, damage: 14, radius: 45 },
      text: 'Rebirth: once per battle, when knocked out, it bursts into flames and comes back with half health. Fireproof.',
    },
  },
  legs: {
    shark: {
      name: 'Tail Fin', stats: { speed: -2 }, labels: ['swimming'], water: 4,
      flop: true, inWater: { attackSpeed: 1.1 },
      text: 'Flops along on land, very fast in water. Swimming.',
    },
    turtle: {
      name: 'Stumpy Feet', stats: { speed: -3, weight: 2 }, labels: ['swimming'], water: 0,
      planted: 0.5,
      text: 'Very slow. Planted: takes half knockback. Swimming.',
    },
    chicken: {
      name: 'Runner Legs', stats: { speed: 3, dodge: 2, weight: -1 },
      zigzag: { dodge: 0.1 },
      text: 'Very fast. Zigzags, so it\'s harder to hit while running.',
    },
    frog: {
      name: 'Springy Legs', stats: { speed: 1 }, labels: ['leaping', 'swimming'], water: 2,
      hop: true,
      text: 'Hops over gaps, hazards and logs. Leaping and Swimming.',
    },
    goat: {
      name: 'Hooves', stats: { speed: 2, knockback: 1 }, labels: ['climbing'],
      hoofKick: { damage: 5, push: 90, every: 3.5 }, sureFooted: true,
      text: 'Fast. Hoof Kick: an extra kick now and then. Doesn\'t slide on ice. Climbing.',
    },
    stag: {
      name: 'Long Hooves', stats: { speed: 3 },
      hoofKick: { damage: 5, push: 90, every: 3.5 },
      text: 'Very fast. Hoof Kick: an extra kick now and then. Can\'t climb.',
    },
    spider: {
      name: 'Eight Legs', stats: { speed: -1 }, labels: ['climbing'],
      text: 'A bit slow, but climbs trees, rocks and cliffs. Climbing.',
    },
    snake: {
      name: 'Slither', stats: {}, labels: ['swimming'], water: 1,
      slippery: 0.7, sidewinder: 1.3,
      text: 'Low and Slippery: harder to knock back. Faster on Desert sand. Swimming.',
    },
    penguin: {
      name: 'Waddle', stats: { speed: -2 }, ice: 4,
      text: 'Slow on land, very fast on ice.',
    },
    walrus: {
      name: 'Flippers', stats: { speed: -2 }, labels: ['swimming'], water: 2,
      bellyFlop: { damage: 7, push: 60, range: 45 },
      text: 'Slow on land, quick in water. Belly Flop: flops onto someone when it gets out of the water. Swimming.',
    },
    dragon: {
      name: 'Dragon Wings', stats: { speed: 2, weight: -1 }, labels: ['flying'],
      clawSwipe: { every: 3, damage: 6, push: 30 },
      text: 'Flies over hazards. Claw Swipe: an extra claw attack every few seconds. Flying.',
    },
    phoenix: {
      name: 'Fire Wings', stats: { speed: 1 }, labels: ['flying'],
      fireTrail: { every: 0.25, secs: 2, dps: 5 },
      text: 'Flies over hazards. Fire Trail: leaves a trail of fire behind it. Flying.',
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

// Effects and terrain (battle.js). Damage is per second unless it says otherwise.
export const EFFECTS = {
  burn: { dps: 4, secs: 3 },
  lava: 22,
  fall: { damage: 18, stun: 1 },
  slam: { speed: 110, damage: 0.12, cactus: 2 },
  heat: { speed: 0.85, dps: 0.8 },     // Desert, Warm monsters
  cold: { speed: 0.9, dps: 0.6 },      // Arctic, monsters that aren't Warm
  // Water and lava work the same way: a monster that doesn't belong there (no Swimming / no Fireproof)
  // wades slowly and hits softer; one that belongs there hits harder and dodges more.
  wade: 0.45,                          // speed while wading (Walrus Haul Out: 0.8 in water)
  wadeDamage: 0.7,                     // damage dealt while wading
  home: { damage: 1.15, dodge: 0.1 },  // Swimming in water, Fireproof in lava
  freezing: 5,                         // Arctic water: damage/s to non-Swimmers that aren't Warm
  snow: 0.5, log: 0.4, stones: 0.5,
  coconut: 12,
};

// Maps and modes. All are built.
export const MAPS = {
  lava: { name: 'Lava', icon: '🌋', built: true },
  desert: { name: 'Desert', icon: '🏜️', built: true },
  arctic: { name: 'Arctic', icon: '❄️', built: true },
  forest: { name: 'Forest', icon: '🌲', built: true },
  island: { name: 'Island', icon: '🏝️', built: true },
};
export const MODES = {
  brawl: { name: 'Brawl', icon: '💥', built: true, text: 'Everyone fights until one is left.',
    achievements: ['knockout', 'firstBlood', 'closeCall', 'giantSlayer'] },
  hill: { name: 'King of the Hill', icon: '👑', built: true, text: 'Stand on the glowing hill to score. 75 seconds. Knocked out? Back in 3 s.',
    achievements: ['knockout', 'royalGuard', 'bouncer', 'atTheBell'] },
  race: { name: 'Race', icon: '🏁', built: true, text: '3 laps! Swipe at anyone in reach. Knocked out? Back at your last checkpoint.',
    achievements: ['knockout', 'fastestLap', 'lapper', 'comeback'] },
  boss: { name: 'Boss Fight', icon: '👹', built: true, text: 'Everyone vs the Head Biologist\'s experiment. Most damage wins. 75 seconds.',
    achievements: ['bodyBreaker', 'finalBlow', 'ironWill', 'bait'] },
  team: { name: 'Team Battle', icon: '🧪', built: true, text: 'Team Petri vs Team Beaker. Last team standing wins: +3 each.',
    achievements: ['knockout', 'mvp', 'lastStand', 'survivor'] },
};

export const TEAMS = {
  petri: { name: 'Team Petri', icon: '🧫', color: '#f783ac' },
  beaker: { name: 'Team Beaker', icon: '🧪', color: '#4dabf7' },
};
export const TEAM_WIN_POINTS = 3;

export const HILL = { secs: 75, respawn: 3 };
export const RACE = { laps: 3, after: 15, respawn: 3, maxSecs: 210, setBack: 2 }; // setBack: checkpoints lost when knocked out
export const BOSS = {
  secs: 75, respawn: 3, radius: 34,
  bodyHealth: 0.36,     // each body's health × players (from that body's own health stat)
  damage: 1.3, speed: 0.75,
  stomp: { every: 8, radius: 72, push: 150, damage: 5 },
};

export const ROUNDS = 5;
export const FINAL_MULTIPLIER = 2; // round 5 counts double
export const PLACE_POINTS = [5, 3, 1];

// Achievements. Each is worth `points` (×count for ones that can happen more than once).
export const ACHIEVEMENTS = {
  knockout:    { icon: '💥', name: 'Knockout', points: 1 },
  firstBlood:  { icon: '🩸', name: 'First Blood', points: 1 },
  closeCall:   { icon: '🫣', name: 'Close Call', points: 1 },
  giantSlayer: { icon: '🎯', name: 'Giant Slayer', points: 1 },
  royalGuard:  { icon: '👑', name: 'Royal Guard', points: 1 },
  bouncer:     { icon: '🚪', name: 'Bouncer', points: 1 },
  atTheBell:   { icon: '🔔', name: 'At the Bell', points: 1 },
  fastestLap:  { icon: '⏱️', name: 'Fastest Lap', points: 1 },
  lapper:      { icon: '🔁', name: 'Lapper', points: 1 },
  comeback:    { icon: '🔄', name: 'Comeback', points: 1 },
  bodyBreaker: { icon: '🔨', name: 'Body Breaker', points: 1 },
  finalBlow:   { icon: '🗡️', name: 'Final Blow', points: 2 },
  ironWill:    { icon: '🛡️', name: 'Iron Will', points: 1 },
  bait:        { icon: '😤', name: 'Bait', points: 1 },
  mvp:         { icon: '⭐', name: 'MVP', points: 1 },
  lastStand:   { icon: '🧍', name: 'Last Stand', points: 1 },
  survivor:    { icon: '🛡️', name: 'Survivor', points: 1 },
};

export const PACK_SIZE = 4;
export const STORAGE_SLOTS = 2;
export const MYTHIC_WEIGHT = 1 / 3;
export const TIMES = { setup: 40, vote: 15, pick: 10, build: 30, reveal: 7 }; // seconds (Ready ends a step early)

// Brawl and Team Battle fast-forward: playback speed after this many seconds.
export const FAST_FORWARD = [{ at: 150, speed: 3 }, { at: 120, speed: 2 }];

export const MONSTER_NAMES = ['Sir Chompsalot', 'Nugget', 'Big Linda', 'Kevin', 'Princess Doom', 'Meatball', 'Gary',
  'Lil Stompy', 'Pickles', 'Baron Von Bitey', 'Soggy Steve', 'Duchess', 'Wobbles', 'Captain Crunch', 'Mildred', 'Beefcake'];
