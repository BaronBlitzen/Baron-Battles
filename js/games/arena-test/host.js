// Zoologists Test – TV side. A test menu for Biologists Arena with two options:
// - Free for all: pick the parts of 6 monsters right here on the laptop and watch them fight (no phones).
// - Duel: exactly 2 phones, 2 monsters each. Runs the full Biologists Arena game as if there were
//   4 players; a player's 2 monsters always share a team (for Team Battle, once it's built).
import { escapeHtml } from '../../supabase.js';
import { ANIMALS, ANIMAL_IDS, SLOTS, PARTS, MAX_LEVEL, ACHIEVEMENTS, MONSTER_NAMES, MAPS, MODES } from '../arena/data.js';
import { makeBoss } from '../arena/parts.js';
import { paintPicture } from '../arena/sprites.js';
import { createBattle } from '../arena/battle.js';
import { createRenderer } from '../arena/render.js';
import { loadStyles, SLOT_NAMES } from '../arena/ui.js';
import * as Arena from '../arena/host.js';

const COLORS = ['#ff6b6b', '#4dabf7', '#69db7c', '#ffd43b', '#da77f2', '#ff922b', '#66d9e8', '#faa2c1'];
const FFA_SIZE = 6;
const anyAnimal = () => ANIMAL_IDS[Math.floor(Math.random() * ANIMAL_IDS.length)];

export function start({ container, players, setPhoneState, onExit }) {
  loadStyles();
  let mode = 'menu';
  let duel = null;        // the Biologists Arena game while a Duel runs
  let online = null;      // last online set, handed to the Duel
  let frameId = 0;        // Free for all animation loop
  let monsters = [], battle = null, renderer = null, running = false, shown = false;
  let ffaMap = 'lava', ffaMode = 'brawl';

  const shell = (body) => {
    container.innerHTML = `<div class="ar"><div class="ar-hud"><div class="ar-title">🧪 Zoologists Test</div>
      <div class="ar-round">${mode === 'ffa' ? 'Free for all' : 'Pick a test'}</div><div class="ar-timer"></div></div>
      <div class="ar-stage">${body}</div></div>`;
  };

  // ---------- menu ----------
  function showMenu() {
    stopAll();
    mode = 'menu';
    const duelOk = players.length === 2;
    shell(`<div class="ar-screen">
      <h2>Zoologists Test</h2>
      <p>Try out Biologists Arena monsters and fights.</p>
      <div class="zt-menu">
        <button class="zt-option" data-act="ffa"><span>💥</span><b>Free for all</b>
          <small>Pick the parts of ${FFA_SIZE} monsters on this laptop, then watch them fight. No phones needed.</small></button>
        <button class="zt-option" data-act="duel" ${duelOk ? '' : 'disabled'}><span>⚔️</span><b>Duel</b>
          <small>2 phones, 2 monsters each. Plays the full game like a 4-player game, and your 2 monsters are always on the same team.</small>
          <em>${duelOk ? `${escapeHtml(players[0].name)} vs ${escapeHtml(players[1].name)}` : `Needs exactly 2 phones (${players.length} joined). Press Esc, then join with 2 phones.`}</em></button>
      </div>
      <button class="big-btn ghost" data-act="menu">Game menu</button>
    </div>`);
    setPhoneState({ mode: 'menu' });
  }

  // ---------- Free for all ----------
  function randomMonster(i) {
    return { id: `m${i}`, name: MONSTER_NAMES[i], color: COLORS[i],
      head: anyAnimal(), body: anyAnimal(), legs: anyAnimal(), levels: { head: 1, body: 1, legs: 1 } };
  }

  function showFfa() {
    stopAll();
    mode = 'ffa';
    if (!monsters.length) monsters = Array.from({ length: FFA_SIZE }, (_, i) => randomMonster(i));
    const animalOptions = ANIMAL_IDS.map((id) => `<option value="${id}">${ANIMALS[id].icon} ${ANIMALS[id].name}</option>`).join('');
    const levelOptions = Array.from({ length: MAX_LEVEL }, (_, i) => `<option value="${i + 1}">${'★'.repeat(i + 1)}</option>`).join('');
    shell(`<div class="zt-ffa">
      <div class="ar-fight"><canvas></canvas></div>
      <div class="zt-bar">
        <button class="big-btn" data-act="fight">Fight!</button>
        <button class="big-btn ghost" data-act="random">🎲 Random monsters</button>
        <label>Map <select data-act="map">${Object.entries(MAPS).map(([id, m]) => `<option value="${id}" ${id === ffaMap ? 'selected' : ''}>${m.icon} ${m.name}</option>`).join('')}</select></label>
        <label>Mode <select data-act="mode">${Object.entries(MODES).map(([id, m]) => `<option value="${id}" ${id === ffaMode ? 'selected' : ''}>${m.icon} ${m.name}</option>`).join('')}</select></label>
        <label>Speed <select data-act="speed"><option value="1">Normal</option><option value="2">2×</option><option value="4">4×</option></select></label>
        <span class="zt-results"></span>
        <button class="big-btn ghost" data-act="back">Back</button>
      </div>
      <div class="zt-cards">${monsters.map((m, i) => `<div class="zt-card" style="--c:${m.color}">
        <b>${escapeHtml(m.name)}</b><canvas data-m="${i}"></canvas>
        ${SLOTS.map((s) => `<label><span>${SLOT_NAMES[s]}</span>
          <select data-m="${i}" data-slot="${s}" title="${escapeHtml(PARTS[s][m[s]].text)}">${animalOptions}</select>
          <select data-m="${i}" data-level="${s}">${levelOptions}</select></label>`).join('')}
      </div>`).join('')}</div>
    </div>`);
    container.querySelectorAll('select[data-slot]').forEach((el) => { el.value = monsters[el.dataset.m][el.dataset.slot]; });
    container.querySelectorAll('select[data-level]').forEach((el) => { el.value = monsters[el.dataset.m].levels[el.dataset.level]; });
    monsters.forEach((_, i) => paintCard(i));
    renderer = createRenderer(container.querySelector('.ar-fight canvas'));
    newBattle();
    setPhoneState({ mode: 'ffa' });

    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const speed = Number(container.querySelector('[data-act="speed"]').value) * battle.state.speed;
      const events = [];
      for (let i = 0; i < speed && running && !battle.state.over; i++) {
        battle.step(dt);
        events.push(...battle.takeEvents());
      }
      if (battle.state.over && !shown) { shown = true; showResults(); }
      renderer.draw(battle.state, events, dt * (running ? speed : 1));
      frameId = requestAnimationFrame(loop);
    };
    frameId = requestAnimationFrame(loop);
  }

  function paintCard(i) {
    const canvas = container.querySelector(`canvas[data-m="${i}"]`);
    paintPicture(canvas, monsters[i]);
  }

  // A fresh fight that hasn't started yet (it still shows the monsters standing on the platform).
  function newBattle() {
    // Team Battle: odd and even monsters make the two teams.
    const fighters = monsters.map((m, i) => ({ ...m, team: ffaMode === 'team' ? (i % 2 ? 'beaker' : 'petri') : m.id }));
    battle = createBattle(fighters, { map: ffaMap, mode: ffaMode, boss: ffaMode === 'boss' ? makeBoss() : null });
    running = false;
    shown = false;
    renderer.reset();
    container.querySelector('[data-act="fight"]').textContent = 'Fight!';
    container.querySelector('.zt-results').innerHTML = '';
  }

  function showResults() {
    const place = ['🥇', '🥈', '🥉'];
    container.querySelector('.zt-results').innerHTML = battle.results().slice(0, 3).map((r, i) => {
      const icons = Object.entries(r.achievements).map(([id, n]) => ACHIEVEMENTS[id].icon + (n > 1 ? `×${n}` : '')).join('');
      return `<span>${place[i]} <b style="color:${r.color}">${escapeHtml(r.name)}</b> ${icons}</span>`;
    }).join(' ');
  }

  function onChange(e) {
    const el = e.target;
    if (mode === 'ffa' && (el.dataset.act === 'map' || el.dataset.act === 'mode')) {
      if (el.dataset.act === 'map') ffaMap = el.value; else ffaMode = el.value;
      newBattle();
      return;
    }
    if (mode !== 'ffa' || el.dataset.m === undefined) return;
    const m = monsters[el.dataset.m];
    if (el.dataset.slot) {
      m[el.dataset.slot] = el.value;
      el.title = PARTS[el.dataset.slot][el.value].text;
    } else m.levels[el.dataset.level] = Number(el.value);
    paintCard(Number(el.dataset.m));
    newBattle();
  }

  // ---------- Duel ----------
  function startDuel() {
    stopAll();
    mode = 'duel';
    // Each player's 2nd monster gets a color nobody else is using, so all 4 look different on the TV.
    const spare = COLORS.filter((c) => !players.some((p) => p.color === c));
    const seats = players.flatMap((p, i) => [
      { id: `${p.id}:1`, playerId: p.id, player: p.name, color: p.color, team: p.id },
      { id: `${p.id}:2`, playerId: p.id, player: p.name, color: spare[i], team: p.id },
    ]);
    duel = Arena.start({
      container, players, seats, title: '🧪 Zoologists Test · Duel',
      times: { setup: 80, pick: 20, build: 60 }, // more time: each phone handles 2 monsters
      setPhoneState: (s) => setPhoneState({ mode: 'duel', arena: s }),
      onExit: (action) => (action === 'again' ? startDuel() : showMenu()),
    });
    if (online) duel.setOnline(online);
  }

  // ---------- shared ----------
  function stopAll() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    duel?.stop();
    duel = null;
  }

  function onClick(e) {
    if (mode === 'duel') return; // the Duel handles its own buttons
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'ffa') showFfa();
    else if (act === 'duel' && players.length === 2) startDuel();
    else if (act === 'menu') onExit('menu');
    else if (act === 'back') showMenu();
    else if (act === 'random') {
      monsters = Array.from({ length: FFA_SIZE }, (_, i) => randomMonster(i));
      showFfa();
    } else if (act === 'fight') {
      if (battle.state.time > 0) newBattle();
      running = true;
      e.target.closest('button').textContent = 'Restart';
      renderer.say('FIGHT!', 1.5);
    }
  }
  container.addEventListener('click', onClick);
  container.addEventListener('change', onChange);

  showMenu();

  return {
    handleInput(id, msg) {
      if (mode === 'duel') duel.handleInput(id, msg);
    },
    setOnline(ids) {
      online = ids;
      duel?.setOnline(ids);
    },
    stop() {
      stopAll();
      container.removeEventListener('click', onClick);
      container.removeEventListener('change', onChange);
    },
  };
}
