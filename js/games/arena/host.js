// Biologists Arena – TV side. The TV is the referee: it owns every monster, part and point,
// and runs the fights. Phones only send taps.
// Flow: setup → (vote → draft → build → reveal → battle → results) × 5 → over.
// Round 1 has no draft or build: everyone starts with a random head, body and legs.
import { escapeHtml } from '../../supabase.js';
import { TIMES, ROUNDS, MONSTER_NAMES, MAPS, MODES, FINAL_MULTIPLIER, ACHIEVEMENTS } from './data.js';
import * as P from './parts.js';
import { createBattle } from './battle.js';
import { createRenderer } from './render.js';
import { monsterSprite } from './sprites.js';
import { loadStyles, partsLine } from './ui.js';

const shuffle = (list) => [...list].sort(() => Math.random() - 0.5);

export function start({ container, players, setPhoneState, onExit }) {
  loadStyles();
  const spare = shuffle(MONSTER_NAMES);
  const owners = new Map(players.map((p) => [p.id, {
    id: p.id, player: p.name, color: p.color, name: spare.pop(), online: true,
    ...P.newOwner(), ready: false, vote: { map: null, mode: null }, result: null,
  }]));
  const list = () => [...owners.values()];

  let phase = 'setup', round = 1, endsAt = 0;
  let options = null, map = null, mode = null;
  let draftOrder = [], pickNo = 0, seatOrder = [];
  let battle = null, renderer = null, results = null, over = null;
  let frameId = 0, overDelay = null;
  const final = () => round === ROUNDS;

  container.innerHTML = `
    <div class="ar">
      <div class="ar-hud"><div class="ar-title">🧬 Biologists Arena</div><div class="ar-round"></div><div class="ar-timer"></div></div>
      <div class="ar-stage"></div>
    </div>`;
  const stage = container.querySelector('.ar-stage');
  const roundEl = container.querySelector('.ar-round');
  const timerEl = container.querySelector('.ar-timer');

  // ---------- what the phones see ----------
  function publish() {
    setPhoneState({
      phase, round, rounds: ROUNDS, final: final(), pickNo,
      left: endsAt ? Math.max(0, Math.round((endsAt - Date.now()) / 1000)) : null,
      options, map, mode,
      players: Object.fromEntries(list().map((o) => [o.id, {
        name: o.name, color: o.color, parts: o.parts, levels: o.levels, storage: o.storage,
        tray: o.tray, pack: phase === 'draft' ? o.pack : null, picked: o.picked, bonus: o.bonus,
        ready: o.ready, vote: o.vote, points: o.points, result: o.result, rank: o.rank ?? null,
      }])),
    });
  }

  // ---------- TV screens ----------
  function card(o, extra = '', { hidden = false } = {}) {
    return `<div class="ar-card ${o.online ? '' : 'off'}" style="--c:${o.color}">
      ${hidden ? '<div class="ar-secret">❔</div>' : `<canvas data-pic="${o.id}"></canvas>`}
      <b>${escapeHtml(o.name)}</b>
      <small>${escapeHtml(o.player)} · ${o.points} pts</small>
      ${hidden ? '' : `<small>${partsLine(o)}</small>`}
      ${extra}
    </div>`;
  }

  function paintPictures() {
    for (const canvas of stage.querySelectorAll('[data-pic]')) {
      const sprite = monsterSprite(P.monsterOf(owners.get(canvas.dataset.pic)));
      canvas.width = sprite.width;
      canvas.height = sprite.height;
      canvas.getContext('2d').drawImage(sprite, 0, 0);
    }
  }

  function screen(title, sub, body) {
    stage.innerHTML = `<div class="ar-screen"><h2>${title}</h2><p>${sub}</p>${body}</div>`;
    paintPictures();
  }

  const readyTag = (o) => `<span class="ar-tag ${o.ready ? 'ok' : ''}">${o.ready ? 'Ready ✓' : 'Thinking…'}</span>`;
  const where = () => (map ? `${MAPS[map].icon} ${MAPS[map].name} · ${MODES[mode].icon} ${MODES[mode].name}` : '');

  function voteColumn(kind, table) {
    return `<div class="ar-vote"><h3>${kind === 'map' ? 'Map' : 'Mode'}</h3>${options[kind].map((id) => {
      const voters = list().filter((o) => o.vote[kind] === id);
      return `<div class="ar-option"><span>${table[id].icon} ${table[id].name}</span>
        <span>${voters.map((o) => `<i class="ar-dot" style="background:${o.color}"></i>`).join('')}</span></div>`;
    }).join('')}</div>`;
  }

  function render() {
    roundEl.textContent = phase === 'setup' ? 'Meet your monsters'
      : phase === 'over' ? 'Final scores'
        : `Round ${round} of ${ROUNDS}${final() ? ` · DOUBLE POINTS` : ''}${map && phase !== 'vote' ? ` · ${where()}` : ''}`;
    const grid = (extra, opts) => `<div class="ar-grid">${list().map((o) => card(o, extra(o), opts)).join('')}</div>`;

    if (phase === 'setup') {
      screen('Name your monster', 'Everyone starts with a random head, body and legs. Type a name on your phone, then tap Ready.', grid(readyTag));
    } else if (phase === 'vote') {
      const only = options.map.length === 1 && options.mode.length === 1;
      screen('Vote!', only ? 'Only one map and mode are built so far. Tap them on your phone.' : 'Pick a map and a game mode on your phone.',
        `<div class="ar-votes">${voteColumn('map', MAPS)}${voteColumn('mode', MODES)}</div>${grid(readyTag, { hidden: true })}`);
    } else if (phase === 'draft') {
      const order = draftOrder.map((o) => `<span style="color:${o.color}">${escapeHtml(o.player)}</span>`).join(' → ');
      screen(`Part draft: pick ${pickNo + 1} of 3`, `Keep one part, pass the rest. Packs go ${order} → back to the top.`,
        grid((o) => `<span class="ar-tag ${o.picked ? 'ok' : ''}">${o.picked ? 'Picked ✓' : 'Choosing…'}</span>`, { hidden: true }));
    } else if (phase === 'build') {
      screen('Build your monster', 'Equip, merge and store parts on your phone. Monsters stay secret until the reveal!', grid(readyTag, { hidden: true }));
    } else if (phase === 'reveal') {
      screen(where(), MODES[mode].text, grid(() => ''));
    } else if (phase === 'results') {
      const rows = results.map((r) => {
        const o = owners.get(r.id);
        const icons = o.result.lines.map((l) => `<span title="${l.name}">${l.icon}</span>`).join(' ');
        return `<tr><td>${r.place}</td><td style="color:${o.color}">${escapeHtml(o.name)}</td><td class="ar-icons">${icons || '–'}</td>
          <td>+${o.result.total}</td><td><b>${o.points}</b></td></tr>`;
      }).join('');
      screen(`${escapeHtml(owners.get(results[0].id).name)} wins round ${round}!`, final() ? `Final round: points ×${FINAL_MULTIPLIER}!` : '',
        `<table class="ar-table"><tr><th>Place</th><th>Monster</th><th>Earned</th><th>Round</th><th>Total</th></tr>${rows}</table>
         <p class="ar-legend">${Object.values(ACHIEVEMENTS).map((a) => `${a.icon} ${a.name}`).join(' · ')}</p>
         <button class="big-btn" data-act="next">${final() ? 'Final scores' : 'Next round'}</button>`);
    } else if (phase === 'over') {
      const champs = over.filter((o) => o.rank === 1);
      const rows = over.map((o) => `<tr><td>${o.rank}</td><td style="color:${o.color}">${escapeHtml(o.player)}</td>
        <td>${escapeHtml(o.name)}</td><td>${o.knockouts}</td><td><b>${o.points}</b></td></tr>`).join('');
      screen(`🏆 ${champs.map((o) => escapeHtml(o.player)).join(' & ')} ${champs.length > 1 ? 'share the win!' : 'wins Biologists Arena!'}`, '',
        `<table class="ar-table"><tr><th>#</th><th>Player</th><th>Monster</th><th>Knockouts</th><th>Points</th></tr>${rows}</table>
         <div class="ar-buttons"><button class="big-btn" data-act="again">Play again</button>
         <button class="big-btn ghost" data-act="menu">Game menu</button></div>`);
    }
    publish();
  }

  // ---------- phases ----------
  function enter(next) {
    phase = next;
    for (const o of owners.values()) o.ready = false;
    endsAt = TIMES[next] ? Date.now() + TIMES[next] * 1000 : 0;
    if (next === 'vote') openVote();
    if (next === 'draft') openDraft();
    if (next === 'build') openBuild();
    if (next === 'battle') startBattle();
    else render();
    tick();
  }

  function openVote() {
    const built = (table) => shuffle(Object.keys(table).filter((id) => table[id].built)).slice(0, 2);
    options = { map: built(MAPS), mode: built(MODES) };
    map = mode = null;
    for (const o of owners.values()) o.vote = { map: null, mode: null };
  }

  function closeVote() {
    const winner = (kind) => {
      const counts = options[kind].map((id) => [id, list().filter((o) => o.vote[kind] === id).length]);
      const best = Math.max(...counts.map((c) => c[1]));
      return shuffle(counts.filter((c) => c[1] === best))[0][0];
    };
    map = winner('map');
    mode = winner('mode');
  }

  function openDraft() {
    draftOrder = P.scoreboard(list(), seatOrder);
    pickNo = 0;
    for (const o of owners.values()) { o.pack = P.newPack(); o.picked = false; o.tray = []; }
    endsAt = Date.now() + TIMES.pick * 1000;
  }

  // Everyone has picked (or time ran out): pass the packs, or move on when they're empty.
  function nextPick() {
    for (const o of owners.values()) if (!o.picked && o.pack?.length) P.pick(o, o.pack[Math.floor(Math.random() * o.pack.length)].uid);
    P.passPacks(draftOrder);
    pickNo++;
    if (list().every((o) => !o.pack)) return enter('build');
    endsAt = Date.now() + TIMES.pick * 1000;
    render();
  }

  function openBuild() {
    for (const o of P.catchUpPlayers(list())) o.bonus = [0, 1, 2].map(() => P.randomPart(Math.random, 2));
  }

  function closeBuild() {
    for (const o of owners.values()) { o.tray = []; o.bonus = null; }
  }

  function startBattle() {
    const monsters = list().map((o) => ({ id: o.id, name: o.name, color: o.color, ...P.monsterOf(o) }));
    const top = Math.max(...list().map((o) => o.points));
    const leaders = top > 0 ? list().filter((o) => o.points === top).map((o) => o.id) : [];
    battle = createBattle(monsters, { leaders });
    stage.innerHTML = '<div class="ar-fight"><canvas></canvas></div>';
    renderer = createRenderer(stage.querySelector('canvas'));
    renderer.say(final() ? 'THE FINAL FIGHT! Double points!' : 'FIGHT!', 1.8);
    render();
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const events = [];
      for (let i = 0; i < battle.state.speed && !battle.state.over; i++) {
        battle.step(dt);
        events.push(...battle.takeEvents());
        // Let the winner celebrate before showing the table.
        if (battle.state.over) overDelay = setTimeout(finishBattle, 3500);
      }
      renderer.draw(battle.state, events, dt * battle.state.speed);
      frameId = requestAnimationFrame(loop);
    };
    frameId = requestAnimationFrame(loop);
  }

  function finishBattle() {
    cancelAnimationFrame(frameId);
    results = battle.results();
    for (const r of results) {
      const o = owners.get(r.id);
      o.result = { place: r.place, ...P.scoreResult(r, final()) };
      o.points += o.result.total;
      o.knockouts += r.knockouts;
    }
    seatOrder = P.scoreboard(list(), seatOrder).map((o) => o.id);
    battle = null;
    enter('results');
  }

  function advance() {
    if (phase === 'setup') enter('vote');
    else if (phase === 'vote') { closeVote(); enter(round === 1 ? 'reveal' : 'draft'); }
    else if (phase === 'draft') nextPick();
    else if (phase === 'build') { closeBuild(); enter('reveal'); }
    else if (phase === 'reveal') enter('battle');
    else if (phase === 'results') {
      if (final()) {
        over = P.standings(list());
        enter('over');
      } else {
        round++;
        enter('vote');
      }
    }
  }

  // Move on early once everyone who is still connected is done.
  function checkReady() {
    const here = list().filter((o) => o.online);
    const done = phase === 'draft' ? (o) => o.picked || !o.pack : (o) => o.ready;
    if (['setup', 'vote', 'draft', 'build'].includes(phase) && here.length && here.every(done)) advance();
    else render();
  }

  function tick() {
    const left = endsAt ? Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)) : null;
    timerEl.textContent = left === null ? '' : left;
    timerEl.classList.toggle('urgent', left !== null && left <= 5);
  }

  let beats = 0;
  const timer = setInterval(() => {
    tick();
    if (endsAt && Date.now() >= endsAt) advance();
    else if (endsAt && ++beats % 20 === 0) publish(); // keeps phone countdowns honest
  }, 250);

  container.addEventListener('click', onClick);
  function onClick(e) {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'next' && phase === 'results') advance();
    else if (act === 'again' || act === 'menu') onExit(act);
  }

  enter('setup');

  return {
    handleInput(id, msg) {
      const o = owners.get(id);
      if (!o) return;
      if (phase === 'setup') {
        if (msg.type !== 'name' || o.ready) return;
        const name = String(msg.name || '').trim().slice(0, 16);
        if (name) o.name = name;
        o.ready = true;
        checkReady();
      } else if (phase === 'vote') {
        if (msg.type !== 'vote' || !['map', 'mode'].includes(msg.kind) || !options[msg.kind].includes(msg.id)) return;
        o.vote[msg.kind] = msg.id;
        o.ready = Boolean(o.vote.map && o.vote.mode);
        checkReady();
      } else if (phase === 'draft') {
        if (msg.type === 'pick' && P.pick(o, msg.uid)) checkReady();
      } else if (phase === 'build') {
        if (o.ready) return;
        if (msg.type === 'bonus') P.takeBonus(o, msg.uid);
        else if (msg.type === 'move') P.move(o, msg.from ?? {}, msg.to ?? {});
        else if (msg.type === 'ready') { o.ready = true; return checkReady(); }
        else return;
        render();
      }
    },
    setOnline(onlineIds) {
      for (const o of owners.values()) o.online = onlineIds.has(o.id);
      publish();
    },
    stop() {
      clearInterval(timer);
      clearTimeout(overDelay);
      cancelAnimationFrame(frameId);
      container.removeEventListener('click', onClick);
    },
  };
}
