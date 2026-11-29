// Small bits shared by the ARENA TV and phone screens.
import { ANIMALS, SLOTS } from './data.js';

export function loadStyles() {
  if (document.querySelector('link[data-arena]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('../../../css/arena.css', import.meta.url).href;
  link.dataset.arena = '1';
  document.head.appendChild(link);
}

export const SLOT_NAMES = { head: 'Head', body: 'Body', legs: 'Legs' };

// e.g. "Shark ★★ · Goat · Chicken" (stars mark levelled-up parts)
export const partsLine = ({ parts, levels }) =>
  SLOTS.map((s) => ANIMALS[parts[s]].name + (levels[s] > 1 ? ` ${'★'.repeat(levels[s] - 1)}` : '')).join(' · ');
