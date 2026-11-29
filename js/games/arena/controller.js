// ARENA – phone side: name your monster, shop, bet, and cheer.
import { escapeHtml } from '../../supabase.js';
import { ANIMALS, SLOTS, HEADS, BODIES, LEGS, STORE, MAX_LEVEL, BET_LIMIT, MONSTER_NAMES } from './data.js';
import { monsterSprite } from './sprites.js';
import { loadStyles, partsLine, SLOT_NAMES } from './ui.js';

const PART_TEXT = { head: HEADS, body: BODIES, legs: LEGS };

export function mount({ container, me, sendInput }) {
  loadStyles();
  container.innerHTML = `
    <div class="arp">
      <div class="arp-head"><span class="arp-name"></span><span><span class="arp-coins"></span><span class="arp-timer"></span></span></div>
      <div class="arp-body"></div>
    </div>`;
  const body = container.querySelector('.arp-body');
  const nameEl = container.querySelector('.arp-name');
  const coinsEl = container.querySelector('.arp-coins');
  const timerEl = container.querySelector('.arp-timer');

  let state = null, mine = null, myId = me.id;
  let shownKey = '';
  let pick = null, stake = 1; // bet being made
  let endsAt = 0;

  const timer = setInterval(() => {
    timerEl.textContent = endsAt ? ` ⏱ ${Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))}` : '';
  }, 250);

  const picture = (monster) => `<canvas class="arp-pic" data-sprite='${JSON.stringify(monster)}'></canvas>`;
  function paintPictures() {
    for (const canvas of body.querySelectorAll('[data-sprite]')) {
      const sprite = monsterSprite(JSON.parse(canvas.dataset.sprite));
      canvas.width = sprite.width;
      canvas.height = sprite.height;
      canvas.getContext('2d').drawImage(sprite, 0, 0);
    }
  }
  const monsterOf = (p) => ({ ...p.parts, levels: p.levels });
  const waiting = (title, sub) => `<div class="arp-wait">${picture(monsterOf(mine))}<h2>${title}</h2><p class="muted">${sub}</p></div>`;

  function offerCard(offer, index) {
    if (!offer) return '<li class="arp-offer sold">Sold</li>';
    const { slot, animal } = offer;
    const gift = index === 'gift';
    const cost = gift ? 0 : ANIMALS[animal].cost;
    const same = mine.parts[slot] === animal;
    const maxed = same && mine.levels[slot] >= MAX_LEVEL;
    const what = maxed ? 'Already at top level'
      : same ? `Level up to ${mine.levels[slot] + 1}`
        : `Replaces ${ANIMALS[mine.parts[slot]].name}${mine.levels[slot] > 1 ? ` (level ${mine.levels[slot]})` : ''}, +${STORE.sellBack} 🪙 back`;
    return `<li class="arp-offer ${gift ? 'gift' : ''} ${offer.locked ? 'locked' : ''}">
      <div><b>${ANIMALS[animal].name} ${SLOT_NAMES[slot].toLowerCase()}</b>
        <small>${PART_TEXT[slot][animal].text}</small><small class="what">${gift ? 'FREE gift! ' : ''}${what}</small></div>
      <button type="button" class="arp-buy" data-act="buy" data-index="${index}" ${maxed || mine.coins < cost ? 'disabled' : ''}>${gift ? 'Free' : `${cost} 🪙`}</button>
      ${gift ? '' : `<button type="button" class="arp-lock" data-act="lock" data-index="${index}" aria-label="Keep for next round">${offer.locked ? '🔒' : '🔓'}</button>`}
    </li>`;
  }

  function view() {
    const { phase } = state;
    if (phase === 'setup') {
      if (mine.ready) return waiting(escapeHtml(mine.name), 'Your monster is ready. Watch the TV!');
      return `<div class="arp-wait">${picture(monsterOf(mine))}<p>${partsLine(mine)}</p>
        <form class="arp-form"><input name="monster" maxlength="16" value="${escapeHtml(mine.name)}" autocomplete="off" aria-label="Monster name">
        <button type="button" class="big-btn ghost" data-act="random">🎲 Random name</button>
        <button type="submit" class="big-btn">Ready</button></form></div>`;
    }
    if (phase === 'shop') {
      if (mine.ready) return waiting('Shopping done', 'Waiting for the others…');
      return `<div class="arp-mine">${picture(monsterOf(mine))}<ul>${SLOTS.map((s) =>
        `<li><b>${SLOT_NAMES[s]}:</b> ${ANIMALS[mine.parts[s]].name}${mine.levels[s] > 1 ? ` (level ${mine.levels[s]})` : ''}</li>`).join('')}</ul></div>
        <ul class="arp-list">${mine.gift ? offerCard(mine.gift, 'gift') : ''}${mine.shop.map(offerCard).join('')}</ul>
        <button type="button" class="big-btn ghost" data-act="reroll" ${mine.coins < STORE.rerollCost ? 'disabled' : ''}>Reroll (${STORE.rerollCost} 🪙)</button>
        <button type="button" class="big-btn" data-act="ready">Ready to fight</button>`;
    }
    if (phase === 'bet') {
      if (mine.ready) return waiting(mine.bet ? 'Bet placed' : 'No bet', 'Watch the TV!');
      const max = Math.min(BET_LIMIT, mine.coins);
      const pays = state.payouts.map((x, i) => `${['1st', '2nd', '3rd'][i]} ×${x}`).join(', ');
      return `<p class="muted">Pick a monster. Pays: ${pays}.</p>
        <ul class="arp-list">${Object.entries(state.players).map(([id, p]) => `
          <li><button type="button" class="arp-pick ${pick === id ? 'on' : ''}" data-act="pick" data-id="${id}" style="--c:${p.color}">
            ${picture(monsterOf(p))}<span><b>${escapeHtml(p.name)}${id === myId ? ' (you)' : ''}</b><small>${partsLine(p)}</small></span></button></li>`).join('')}</ul>
        <div class="arp-stakes">${[1, 2, 3].map((n) =>
          `<button type="button" class="${stake === n ? 'on' : ''}" data-act="stake" data-n="${n}" ${n > max ? 'disabled' : ''}>${n} 🪙</button>`).join('')}</div>
        <button type="button" class="big-btn" data-act="bet" ${pick && max ? '' : 'disabled'}>Place bet</button>
        <button type="button" class="big-btn ghost" data-act="nobet">No bet</button>`;
    }
    if (phase === 'reveal') return waiting('Get ready!', 'Watch the TV.');
    if (phase === 'battle') {
      const label = !mine.alive ? 'Popped! 💥' : mine.cheered ? 'Cheer used' : 'CHEER!';
      return `<div class="arp-wait">${picture(monsterOf(mine))}<h2>${escapeHtml(mine.name)}</h2>
        <button type="button" class="arp-cheer" data-act="cheer" style="--c:${mine.color}" ${!mine.alive || mine.cheered ? 'disabled' : ''}>${label}</button>
        <p class="muted">One cheer per fight: a short burst of speed and damage.</p></div>`;
    }
    if (phase === 'results' && mine.result) {
      const bet = mine.bet ? (mine.won ? `Your bet paid ${mine.won} 🪙!` : 'Your bet lost.') : '';
      return waiting(`Place ${mine.result.place}: +${mine.result.coins} 🪙`, `${mine.result.knockouts} knockout(s). ${bet}`);
    }
    return waiting(mine.rank === 1 ? '🏆 You win!' : `You finished #${mine.rank}`, `${mine.coins} coins. Look at the TV.`);
  }

  function render() {
    nameEl.textContent = mine.name;
    nameEl.style.color = mine.color;
    coinsEl.textContent = `🪙 ${mine.coins}`;
    // Only rebuild when something this phone shows has changed, so typing and scrolling aren't interrupted.
    const others = state.phase === 'bet' && !mine.ready
      ? Object.values(state.players).map((p) => [p.parts, p.levels, p.name]) : null;
    const key = JSON.stringify([state.phase, state.round, { ...mine, coins: mine.coins }, others, pick, stake]);
    if (key === shownKey) return;
    shownKey = key;
    body.innerHTML = view();
    paintPictures();
  }

  function onClick(e) {
    const button = e.target.closest('[data-act]');
    if (!button || button.disabled) return;
    const { act, index, id, n } = button.dataset;
    if (act === 'random') {
      body.querySelector('input').value = MONSTER_NAMES[Math.floor(Math.random() * MONSTER_NAMES.length)];
    } else if (act === 'buy' || act === 'lock') sendInput({ type: act, index });
    else if (act === 'reroll' || act === 'ready') sendInput({ type: act });
    else if (act === 'pick') { pick = id; render(); }
    else if (act === 'stake') { stake = Number(n); render(); }
    else if (act === 'bet') sendInput({ type: 'bet', on: pick, stake: Math.min(stake, mine.coins) });
    else if (act === 'nobet') sendInput({ type: 'bet', on: null, stake: 0 });
    else if (act === 'cheer') {
      sendInput({ type: 'cheer' });
      if (navigator.vibrate) navigator.vibrate(60);
    }
  }
  function onSubmit(e) {
    e.preventDefault();
    sendInput({ type: 'name', name: e.target.monster.value });
  }
  // Space bar cheers, handy for testing on a laptop.
  function onKey(e) {
    if (e.key === ' ' && state?.phase === 'battle') { sendInput({ type: 'cheer' }); e.preventDefault(); }
  }
  body.addEventListener('click', onClick);
  body.addEventListener('submit', onSubmit);
  window.addEventListener('keydown', onKey);

  return {
    update(next, meNow) {
      if (!next) return;
      myId = meNow.id;
      if (state && (next.phase !== state.phase || next.round !== state.round)) {
        pick = null;
        stake = 1;
        window.scrollTo(0, 0);
      }
      state = next;
      mine = state.players[myId];
      endsAt = state.left === null ? 0 : Date.now() + state.left * 1000;
      if (mine) render();
      else body.innerHTML = '<div class="arp-wait"><h2>Game in progress</h2><p class="muted">You\'ll join next game.</p></div>';
    },
    destroy() {
      clearInterval(timer);
      window.removeEventListener('keydown', onKey);
    },
  };
}
