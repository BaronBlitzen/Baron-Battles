// ARENA money rules: starting monsters, the store, levels and betting.
// Plain functions with no page access. The TV calls these and is the only referee.
import { ANIMALS, ANIMAL_IDS, SLOTS, STORE, PAYOUTS, BET_LIMIT, MAX_LEVEL } from './data.js';

const any = (list, random) => list[Math.floor(random() * list.length)];

export const randomPart = (random = Math.random) => ({ slot: any(SLOTS, random), animal: any(ANIMAL_IDS, random) });

// A new player: random cheap parts (expensive animals are never free).
export function newOwner(random = Math.random) {
  const cheap = ANIMAL_IDS.filter((id) => ANIMALS[id].cost <= STORE.normalCost);
  return {
    coins: STORE.startCoins,
    knockouts: 0,
    parts: Object.fromEntries(SLOTS.map((s) => [s, any(cheap, random)])),
    levels: Object.fromEntries(SLOTS.map((s) => [s, 1])),
    shop: [],
    gift: null, // a free part for last place
  };
}

// Restock the shop. Locked offers stay where they are.
export function restock(owner, random = Math.random) {
  owner.shop = Array.from({ length: STORE.shopSize }, (_, i) =>
    owner.shop[i]?.locked ? owner.shop[i] : { ...randomPart(random), locked: false });
}

export const isMaxed = (owner, { slot, animal }) => owner.parts[slot] === animal && owner.levels[slot] >= MAX_LEVEL;

// Same animal levels the part up; a different one replaces it.
function fit(owner, { slot, animal }) {
  if (owner.parts[slot] === animal) {
    owner.levels[slot]++;
    return 'level';
  }
  owner.parts[slot] = animal;
  owner.levels[slot] = 1;
  return 'swap';
}

// `index` is a shop position, or 'gift'. Returns false if it isn't allowed.
export function buy(owner, index) {
  const offer = index === 'gift' ? owner.gift : owner.shop[index];
  if (!offer || isMaxed(owner, offer)) return false;
  const cost = index === 'gift' ? 0 : ANIMALS[offer.animal].cost;
  if (owner.coins < cost) return false;
  owner.coins -= cost;
  if (fit(owner, offer) === 'swap') owner.coins += STORE.sellBack; // the old part sells itself
  if (index === 'gift') owner.gift = null;
  else owner.shop[index] = null;
  return true;
}

export function toggleLock(owner, index) {
  const offer = owner.shop[index];
  if (!offer) return false;
  offer.locked = !offer.locked;
  return true;
}

export function reroll(owner, random = Math.random) {
  if (owner.coins < STORE.rerollCost) return false;
  owner.coins -= STORE.rerollCost;
  restock(owner, random);
  return true;
}

// Multipliers for a bet whose pick finishes 1st, 2nd, 3rd.
export const payoutsFor = (playerCount) => PAYOUTS.find((p) => playerCount <= p.upTo).times;

// Takes the stake. Returns the bet, or null for no bet.
export function placeBet(owner, on, stake) {
  const amount = Math.max(0, Math.min(BET_LIMIT, Math.floor(Number(stake) || 0), owner.coins));
  if (!amount || !on) return null;
  owner.coins -= amount;
  return { on, stake: amount };
}

export function betWinnings(bet, results, playerCount) {
  if (!bet) return 0;
  const place = results.find((r) => r.id === bet.on)?.place;
  return bet.stake * (payoutsFor(playerCount)[place - 1] ?? 0);
}

// Final ranking: most coins, then most knockouts. Equal on both = shared place.
export function standings(list) {
  const sorted = [...list].sort((a, b) => b.coins - a.coins || b.knockouts - a.knockouts);
  sorted.forEach((p, i) => {
    const prev = sorted[i - 1];
    p.rank = prev && prev.coins === p.coins && prev.knockouts === p.knockouts ? prev.rank : i + 1;
  });
  return sorted;
}
