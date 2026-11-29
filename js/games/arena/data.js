// ARENA numbers. Rules: docs/arena-rules.md. Tune battle balance here.
// Four of the six animals so far. Dragon parts will cost 6.

export const ANIMALS = {
  shark:   { name: 'Shark',   cost: 3, stars: { head: 5, body: 3, legs: 2 } },
  turtle:  { name: 'Turtle',  cost: 3, stars: { head: 3, body: 5, legs: 1 } },
  chicken: { name: 'Chicken', cost: 3, stars: { head: 2, body: 1, legs: 5 } },
  goat:    { name: 'Goat',    cost: 3, stars: { head: 3, body: 3, legs: 4 } },
};
export const ANIMAL_IDS = Object.keys(ANIMALS);
export const SLOTS = ['head', 'body', 'legs'];

// Head = main attack: damage per hit, seconds between hits, how far it knocks the target.
export const HEADS = {
  shark:   { dmg: 22, every: 1.5,  push: 60,  text: 'Huge chomp' },
  turtle:  { dmg: 14, every: 1.3,  push: 30,  hold: { secs: 1.3, every: 4 }, text: 'Bites and holds on' },
  chicken: { dmg: 7.4, every: 0.48, push: 6,  text: 'Very fast pecks' },
  goat:    { dmg: 8,  every: 1.25, push: 145, text: 'Headbutt knocks back' },
};

// Body = survival. `armor` cuts damage by a fraction, `soak` by a flat amount per hit.
export const BODIES = {
  shark:   { hp: 300, armor: 0.08, soak: 0, speed: 1,    text: 'Some hide' },
  turtle:  { hp: 310, armor: 0.12, soak: 0, speed: 1,    text: 'Very tough shell' },
  chicken: { hp: 210, armor: 0,    soak: 0,   speed: 1.35, haste: 1.5, dodge: 0.2, text: 'Very fragile, but quicker and hard to hit' },
  goat:    { hp: 285, armor: 0,    soak: 1.5, speed: 1,    text: 'Wool soaks up hits' },
};

// Legs = movement. `speed` is in arena pixels per second.
export const LEGS = {
  shark:   { speed: 60, flop: true, text: 'Flops on land, fast in water' },
  turtle:  { speed: 15, sturdy: true, text: "Very slow, can't be knocked over" },
  chicken: { speed: 44, dodge: 0.12, zigzag: true, text: 'Very fast, dodges' },
  goat:    { speed: 38, kick: { dmg: 6, every: 3.5, push: 100 }, text: 'Fast, extra hoof kick' },
};

export const CHEER = { secs: 4, damage: 1.5, speed: 1.5 };
export const SUDDEN_DEATH_AT = 60; // seconds

export const PRIZES = { showUp: 3, knockout: 2, place: [6, 4, 2] };

export const MAX_LEVEL = 3;
// What each level above 1 adds to a part's main job.
export const LEVEL_BONUS = { head: 0.2, body: 0.2, legs: 0.15 };

export const STORE = { startCoins: 10, shopSize: 4, normalCost: 3, rerollCost: 1, sellBack: 1 };

export const BET_LIMIT = 3;
// Total paid back per coin staked, for a pick that finishes 1st, 2nd, 3rd.
export const PAYOUTS = [
  { upTo: 5, times: [3] },
  { upTo: 7, times: [3, 2] },
  { upTo: 8, times: [3, 2, 1] },
];

export const ROUNDS = 5;
export const FINAL_MULTIPLIER = 3; // the last round triples battle money (not bets)
export const TIMES = { setup: 40, shop: 45, bet: 20, reveal: 8, results: 15 }; // seconds

export const MONSTER_NAMES = ['Sir Chompsalot', 'Nugget', 'Big Linda', 'Kevin', 'Princess Doom', 'Meatball', 'Gary',
  'Lil Stompy', 'Pickles', 'Baron Von Bitey', 'Soggy Steve', 'Duchess', 'Wobbles', 'Captain Crunch', 'Mildred', 'Beefcake'];
