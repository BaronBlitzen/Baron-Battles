// Biologists Arena – phone side: name your monster, vote, draft parts, build, then watch.
import { escapeHtml } from '../../supabase.js';
import { ANIMALS, SLOTS, PARTS, MAPS, MODES, MONSTER_NAMES, MAX_LEVEL, LABELS, TEAMS } from './data.js';
import { paintPicture } from './sprites.js';
import { monsterStats, statBars } from './stats.js';
import { loadStyles, SLOT_NAMES } from './ui.js';

export function mount({ container, me, sendInput: send }) {
  loadStyles();
  container.innerHTML = `
    <div class="arp">
      <div class="arp-head"><span class="arp-name"></span><span><span class="arp-points"></span><span class="arp-timer"></span></span></div>
      <div class="arp-seats"></div>
      <div class="arp-body"></div>
    </div>`;
  const body = container.querySelector('.arp-body');
  const seatsEl = container.querySelector('.arp-seats');
  // Zoologists Test Duel: this phone may own 2 monsters ("seats"). Every input says which one.
  let seat = null, mySeats = [], wasDone = false;
  const sendInput = (msg) => send({ ...msg, seat });
  const done = (p) => (state.phase === 'draft' ? p.picked || !p.pack : ['setup', 'vote', 'build'].includes(state.phase) ? p.ready : true);
  const nameEl = container.querySelector('.arp-name');
  const pointsEl = container.querySelector('.arp-points');
  const timerEl = container.querySelector('.arp-timer');

  let state = null, mine = null, myId = me.id;
  let shownKey = '';
  let sel = null; // build: the part picked up, { in: 'tray' | 'storage', at }
  let endsAt = 0;

  const timer = setInterval(() => {
    timerEl.textContent = endsAt ? ` ⏱ ${Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))}` : '';
  }, 250);

  const monsterOf = (p) => ({ ...p.parts, levels: p.levels });
  const picture = (monster, cls = '') => `<canvas class="arp-pic ${cls}" data-sprite='${JSON.stringify(monster)}'></canvas>`;
  function paintPictures() {
    for (const canvas of body.querySelectorAll('[data-sprite]')) {
      paintPicture(canvas, JSON.parse(canvas.dataset.sprite));
    }
  }
  const stars = (level) => '★'.repeat(level) + '☆'.repeat(MAX_LEVEL - level);

  // One part as a card. `attrs` makes it tappable.
  function partCard(part, { attrs = '', note = '', cls = '' } = {}) {
    if (!part) return `<button type="button" class="arp-part empty ${cls}" ${attrs}><small>Empty storage</small>${note}</button>`;
    const info = PARTS[part.slot][part.animal];
    const animal = ANIMALS[part.animal];
    const labels = (info.labels ?? []).map((l) => LABELS[l]).join(' ');
    return `<button type="button" class="arp-part ${animal.mythic ? 'mythic' : ''} ${cls}" ${attrs}>
      <span class="arp-part-top"><b>${animal.icon} ${animal.name} ${SLOT_NAMES[part.slot].toLowerCase()}</b><span class="arp-stars">${stars(part.level)}</span></span>
      <small><i>${info.name}.</i> ${info.text}</small>${labels ? `<small class="arp-labels">${labels}</small>` : ''}${note}
    </button>`;
  }

  function bars(p) {
    const stats = monsterStats(monsterOf(p));
    const labels = [...stats.labels].map((l) => LABELS[l]).join(' ');
    return `<div class="arp-bars">${statBars(stats).map((b) =>
      `<span>${b.name}</span><span class="arp-bar">${'<i></i>'.repeat(b.value)}${'<i class="off"></i>'.repeat(5 - b.value)}</span>`).join('')}</div>
      ${labels ? `<p class="arp-labels">${labels}</p>` : ''}`;
  }

  const waiting = (title, sub) => `<div class="arp-wait">${picture(monsterOf(mine))}<h2>${title}</h2><p class="muted">${sub}</p></div>`;

  // ---------- building ----------
  function selectedPart() {
    if (!sel) return null;
    if (sel.in === 'tray') return mine.tray.find((p) => p.uid === sel.at) ?? null;
    return mine.storage[sel.at] ?? null;
  }

  // What dropping the selected part on a place would do, or null if it can't go there.
  function dropNote(place) {
    const part = selectedPart();
    if (!part) return null;
    const there = place.in === 'slot'
      ? { slot: place.at, animal: mine.parts[place.at], level: mine.levels[place.at] }
      : mine.storage[place.at];
    if (place.in === sel.in && place.at === sel.at) return null;
    if (place.in === 'slot' && part.slot !== place.at) return null;
    if (there && there.animal === part.animal && there.slot === part.slot) {
      return Math.max(there.level, part.level) < MAX_LEVEL ? `Level up to ${Math.min(MAX_LEVEL, there.level + part.level)}` : null;
    }
    return place.in === 'slot' ? 'Equip' : there ? 'Swap' : 'Store';
  }

  function buildView() {
    if (mine.ready) return waiting('Monster ready!', 'Waiting for the others… Watch the TV.');
    const part = selectedPart();
    const target = (place) => {
      const note = dropNote(place);
      return note ? { cls: 'target', note: `<small class="arp-do">👉 ${note}</small>`, attrs: `data-act="drop" data-in="${place.in}" data-at="${place.at}"` } : null;
    };
    const slots = SLOTS.map((s) => {
      const p = { slot: s, animal: mine.parts[s], level: mine.levels[s] };
      return partCard(p, target({ in: 'slot', at: s }) ?? { cls: 'fixed' });
    }).join('');
    const storage = mine.storage.map((p, i) => {
      const t = target({ in: 'storage', at: i });
      if (t) return partCard(p, t);
      const on = sel?.in === 'storage' && sel.at === i;
      return partCard(p, p ? { attrs: `data-act="sel" data-in="storage" data-at="${i}"`, cls: on ? 'on' : '' } : { cls: 'fixed' });
    }).join('');
    const tray = mine.tray.map((p) => partCard(p, {
      attrs: `data-act="sel" data-in="tray" data-at="${p.uid}"`, cls: sel?.in === 'tray' && sel.at === p.uid ? 'on' : '',
    })).join('');
    const bonus = mine.bonus ? `<h3>🎁 Lab Bonus: pick one (only you can see these)</h3>
      <div class="arp-parts">${mine.bonus.map((p) => partCard(p, { attrs: `data-act="bonus" data-uid="${p.uid}"` })).join('')}</div>` : '';
    const hint = part ? 'Now tap where it goes (glowing cards). Tap it again to put it back.'
      : mine.tray.length ? 'Tap a new part, then tap where it goes. Same animal and slot = level up!'
        : 'All set? Tap Ready. Unused new parts go back to the lab.';
    return `<div class="arp-mine">${picture(monsterOf(mine))}<div>${bars(mine)}</div></div>
      <p class="arp-hint">${hint}</p>
      ${bonus}
      ${mine.tray.length ? `<h3>New parts</h3><div class="arp-parts">${tray}</div>` : ''}
      <h3>Your monster</h3><div class="arp-parts">${slots}</div>
      <h3>Storage</h3><div class="arp-parts">${storage}</div>
      <div class="arp-ready"><button type="button" class="big-btn" data-act="ready">Ready ✓</button></div>`;
  }

  function view() {
    const { phase } = state;
    if (phase === 'setup') {
      if (mine.ready) return waiting(escapeHtml(mine.name), 'Your monster is ready. Watch the TV!');
      return `<div class="arp-wait">${picture(monsterOf(mine))}
        <div class="arp-parts">${SLOTS.map((s) => partCard({ slot: s, animal: mine.parts[s], level: mine.levels[s] }, { cls: 'fixed' })).join('')}</div>
        <form class="arp-form"><input name="monster" maxlength="16" value="${escapeHtml(mine.name)}" autocomplete="off" aria-label="Monster name">
        <button type="button" class="big-btn ghost" data-act="random">🎲 Random name</button>
        <button type="submit" class="big-btn">Ready</button></form></div>`;
    }
    if (phase === 'vote') {
      const group = (kind, table) => `<h3>${kind === 'map' ? 'Map' : 'Game mode'}</h3><div class="arp-choices">${state.options[kind].map((id) =>
        `<button type="button" class="${mine.vote[kind] === id ? 'on' : ''}" data-act="vote" data-kind="${kind}" data-id="${id}">${table[id].icon} ${table[id].name}</button>`).join('')}</div>`;
      return `${group('map', MAPS)}${group('mode', MODES)}
        <p class="muted">${mine.ready ? 'Vote in! You can still change it.' : 'Tap one map and one mode.'}</p>`;
    }
    if (phase === 'draft') {
      const picks = mine.tray.length ? `<h3>Your picks</h3><div class="arp-parts">${mine.tray.map((p) => partCard(p, { cls: 'fixed' })).join('')}</div>` : '';
      const top = `<div class="arp-mine">${picture(monsterOf(mine))}<div class="arp-mini">${SLOTS.map((s) =>
        `<div><b>${SLOT_NAMES[s]}:</b> ${ANIMALS[mine.parts[s]].name} ${stars(mine.levels[s])}</div>`).join('')}
        <div><b>Storage:</b> ${mine.storage.map((p) => (p ? `${ANIMALS[p.animal].name} ${p.slot}` : 'empty')).join(', ')}</div></div></div>`;
      if (mine.picked || !mine.pack) return `${top}<h2>Waiting for the others…</h2>${picks}`;
      return `${top}<h3>Pick ${state.pickNo + 1} of 3: keep one, the rest go to the next player</h3>
        <div class="arp-parts">${mine.pack.map((p) => partCard(p, { attrs: `data-act="pick" data-uid="${p.uid}"` })).join('')}</div>${picks}`;
    }
    if (phase === 'build') return buildView();
    if (phase === 'reveal' || phase === 'battle') {
      const where = state.map ? `${MAPS[state.map].icon} ${MAPS[state.map].name} · ${MODES[state.mode].icon} ${MODES[state.mode].name}` : '';
      const team = mine.team ? `<p class="arp-team" style="color:${TEAMS[mine.team].color}">You're on ${TEAMS[mine.team].icon} ${TEAMS[mine.team].name}!</p>` : '';
      return `<div class="arp-wait">${picture(monsterOf(mine))}<h2>${escapeHtml(mine.name)}</h2>${team}
        <p class="muted">${where}. ${MODES[state.mode]?.text ?? ''} Watch the TV!</p></div>${bars(mine)}`;
    }
    if (phase === 'results' && mine.result) {
      const lines = mine.result.lines.map((l) => `<li>${l.icon} ${l.name} <b>+${l.points}</b></li>`).join('');
      const title = state.mode === 'team' ? (mine.result.won ? 'Your team won!' : 'Your team lost') : `Place ${mine.result.place}`;
      return `${waiting(`${title}: +${mine.result.total} points`, `${state.final ? 'Final round: doubled! ' : ''}Total: ${mine.points}`)}
        ${lines ? `<ul class="arp-lines">${lines}</ul>` : ''}`;
    }
    return waiting(mine.rank === 1 ? '🏆 You win!' : `You finished #${mine.rank}`, `${mine.points} points. Look at the TV.`);
  }

  function render() {
    nameEl.textContent = mine.name;
    nameEl.style.color = mine.color;
    pointsEl.textContent = `${mine.points} pts`;
    // Only rebuild when something this phone shows has changed, so typing and scrolling aren't interrupted.
    const key = JSON.stringify([state.phase, state.round, state.pickNo, state.options, state.map, { ...mine }, sel]);
    if (key === shownKey) return;
    shownKey = key;
    body.innerHTML = view();
    paintPictures();
  }

  function onClick(e) {
    const button = e.target.closest('[data-act]');
    if (!button || button.disabled) return;
    const d = button.dataset;
    const at = (v) => (d.in === 'storage' ? Number(v) : d.in === 'tray' ? Number(v) : v);
    if (d.act === 'random') {
      body.querySelector('input').value = MONSTER_NAMES[Math.floor(Math.random() * MONSTER_NAMES.length)];
    } else if (d.act === 'vote') sendInput({ type: 'vote', kind: d.kind, id: d.id });
    else if (d.act === 'pick') sendInput({ type: 'pick', uid: Number(d.uid) });
    else if (d.act === 'bonus') sendInput({ type: 'bonus', uid: Number(d.uid) });
    else if (d.act === 'sel') {
      const place = { in: d.in, at: at(d.at) };
      sel = sel && sel.in === place.in && sel.at === place.at ? null : place;
      render();
    } else if (d.act === 'drop' && sel) {
      sendInput({ type: 'move', from: sel, to: { in: d.in, at: at(d.at) } });
      sel = null;
      render();
    } else if (d.act === 'ready') { sel = null; sendInput({ type: 'ready' }); }
  }
  function onSubmit(e) {
    e.preventDefault();
    sendInput({ type: 'name', name: e.target.monster.value });
  }
  body.addEventListener('click', onClick);
  body.addEventListener('submit', onSubmit);

  // Tabs to switch monsters, only when this phone has more than one.
  const status = (p) => (['setup', 'vote', 'draft', 'build'].includes(state.phase)
    ? (done(p) ? '✓ Done' : 'Your turn') : `${p.points} pts`);
  function renderSeats() {
    seatsEl.hidden = mySeats.length < 2;
    if (seatsEl.hidden) return;
    const html = mySeats.map((id, i) => {
      const p = state.players[id];
      return `<button type="button" class="${id === seat ? 'on' : ''}" data-seat="${id}" style="--c:${p.color}">
        <b>${i + 1}. ${escapeHtml(p.name)}</b><small>${status(p)}</small></button>`;
    }).join('');
    if (seatsEl.innerHTML !== html) seatsEl.innerHTML = html;
  }
  seatsEl.addEventListener('click', (e) => {
    const id = e.target.closest('[data-seat]')?.dataset.seat;
    if (!id || id === seat) return;
    seat = id;
    sel = null;
    mine = state.players[seat];
    wasDone = done(mine);
    renderSeats();
    render();
    window.scrollTo(0, 0);
  });

  return {
    update(next, meNow) {
      if (!next) return;
      myId = meNow.id;
      if (state && (next.phase !== state.phase || next.round !== state.round)) {
        sel = null;
        window.scrollTo(0, 0);
      }
      state = next;
      mySeats = Object.keys(state.players).filter((id) => (state.players[id].owner ?? id) === myId);
      if (!mySeats.includes(seat)) seat = mySeats[0] ?? null;
      // This monster JUST finished the current step and another hasn't: jump to that one once.
      // (Only on the moment it finishes, so tapping back to a finished monster isn't undone.)
      const current = seat && state.players[seat];
      const nowDone = Boolean(current && done(current));
      const waitingOne = mySeats.find((id) => !done(state.players[id]));
      if (nowDone && !wasDone && waitingOne && waitingOne !== seat) { seat = waitingOne; sel = null; window.scrollTo(0, 0); }
      wasDone = Boolean(seat && done(state.players[seat]));
      mine = seat ? state.players[seat] : null;
      renderSeats();
      endsAt = state.left === null ? 0 : Date.now() + state.left * 1000;
      if (mine) render();
      else body.innerHTML = '<div class="arp-wait"><h2>Game in progress</h2><p class="muted">You\'ll join next game.</p></div>';
    },
    destroy() {
      clearInterval(timer);
    },
  };
}
