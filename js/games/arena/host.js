// Biologists Arena – TV side. The TV is the referee: it owns every monster, part and point,
// and runs the fights. Phones only send taps.
// Flow: setup → (vote → draft → build → reveal → battle → results) × 5 → over.
// Round 1 has no draft or build: everyone starts with a random head, body and legs.
import { escapeHtml } from '../../supabase.js';
import { TIMES, ROUNDS, MONSTER_NAMES, MAPS, MODES, FINAL_MULTIPLIER, ACHIEVEMENTS, TEAMS, SLOTS } from './data.js';
import * as P from './parts.js';
import { createBattle } from './battle.js';
import { createRenderer, paintBoss } from './render.js';
import { paintPicture } from './sprites.js';
import { loadStyles, partsLine } from './ui.js';

const shuffle = (list) => [...list].sort(() => Math.random() - 0.5);

// `seats` (optional): one entry per monster, { id, playerId, player, color, team }. Without it every
// player gets one monster. Zoologists Test's Duel uses seats to give each of 2 phones 2 monsters;
// `team` keeps a player's monsters together when Team Battle is built.
export function start({ container, players, setPhoneState, onExit, seats = null, title = '🧬 Biologists Arena', times = {} }) {
  const T = { ...TIMES, ...times }; // seconds per step; Duel gives more because each phone runs 2 monsters
  loadStyles();
  const spare = shuffle(MONSTER_NAMES);
  const seatList = seats ?? players.map((p) => ({ id: p.id, playerId: p.id, player: p.name, color: p.color, team: p.id }));
  const owners = new Map(seatList.map((s) => [s.id, {
    id: s.id, playerId: s.playerId, player: s.player, color: s.color, team: s.team, name: spare.pop(), online: true,
    ...P.newOwner(), ready: false, vote: { map: null, mode: null }, result: null,
  }]));
  const list = () => [...owners.values()];

  let phase = 'setup', round = 1, endsAt = 0;
  let options = null, map = null, mode = null;
  let draftOrder = [], pickNo = 0, seatOrder = [];
  let battle = null, renderer = null, results = null, over = null;
  let boss = null, specimen = null; // Boss Fight's boss; Team Battle's Lab Specimen (odd number of monsters)
  let frameId = 0, overDelay = null;
  const final = () => round === ROUNDS;

  container.innerHTML = `
    <div class="ar">
      <div class="ar-hud"><div class="ar-title">${title}</div><div class="ar-round"></div><div class="ar-timer"></div></div>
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
        owner: o.playerId, name: o.name, color: o.color, parts: o.parts, levels: o.levels, storage: o.storage,
        tray: o.tray, pack: phase === 'draft' ? o.pack : null, picked: o.picked, bonus: o.bonus,
        ready: o.ready, vote: o.vote, points: o.points, result: o.result, rank: o.rank ?? null,
        team: mode === 'team' && ['reveal', 'battle', 'results'].includes(phase) ? o.teamNow : null,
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
      paintPicture(canvas, P.monsterOf(owners.get(canvas.dataset.pic)));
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
      screen('Vote!', 'Pick a map and a game mode on your phone.',
        `<div class="ar-votes">${voteColumn('map', MAPS)}${voteColumn('mode', MODES)}</div>${grid(readyTag, { hidden: true })}`);
    } else if (phase === 'draft') {
      const order = draftOrder.map((o) => `<span style="color:${o.color}">${escapeHtml(o.player)}</span>`).join(' → ');
      screen(`Part draft: pick ${pickNo + 1} of 3`, `Keep one part, pass the rest. Packs go ${order} → back to the top.`,
        grid((o) => `<span class="ar-tag ${o.picked ? 'ok' : ''}">${o.picked ? 'Picked ✓' : 'Choosing…'}</span>`, { hidden: true }));
    } else if (phase === 'build') {
      screen('Build your monster', 'Equip, merge and store parts on your phone. Monsters stay secret until the reveal!', grid(readyTag, { hidden: true }));
    } else if (phase === 'reveal') {
      let body = grid(() => '');
      if (mode === 'team') {
        const side = (id) => {
          const mine = list().filter((o) => o.teamNow === id);
          const extra = specimen?.team === id ? `<div class="ar-card" style="--c:${specimen.color}"><canvas data-specimen></canvas>
            <b>${specimen.name}</b><small>Fights for ${TEAMS[id].name}, scores for no one</small></div>` : '';
          return `<div class="ar-team" style="--t:${TEAMS[id].color}"><h3>${TEAMS[id].icon} ${TEAMS[id].name}</h3>
            <div class="ar-grid">${mine.map((o) => card(o)).join('')}${extra}</div></div>`;
        };
        body = `<div class="ar-teams">${side('petri')}${side('beaker')}</div>`;
      } else if (mode === 'boss') {
        body = `<div class="ar-boss"><canvas data-boss></canvas><small>The Head Biologist's latest experiment: 4 heads, 4 bodies (health bars), 4 legs.</small></div>${body}`;
      }
      screen(where(), MODES[mode].text, body);
      const bossCanvas = stage.querySelector('[data-boss]');
      if (bossCanvas) paintBoss(bossCanvas, boss.segments);
      const specCanvas = stage.querySelector('[data-specimen]');
      if (specCanvas) paintPicture(specCanvas, specimen);
    } else if (phase === 'results') {
      const rows = results.map((r) => {
        const o = owners.get(r.id);
        const icons = o.result.lines.map((l) => `<span title="${l.name}">${l.icon}</span>`).join(' ');
        const place = mode === 'team' ? (r.won ? '🏆' : '–') : r.place;
        const team = mode === 'team' ? `${TEAMS[r.team]?.icon ?? ''} ` : '';
        return `<tr><td>${place}</td><td style="color:${o.color}">${team}${escapeHtml(o.name)}</td><td>${escapeHtml(r.score ?? '')}</td>
          <td class="ar-icons">${icons || '–'}</td><td>+${o.result.total}</td><td><b>${o.points}</b></td></tr>`;
      }).join('');
      const winTeam = mode === 'team' ? results.find((r) => r.won)?.team : null;
      const headline = winTeam ? `${TEAMS[winTeam].icon} ${TEAMS[winTeam].name} wins round ${round}!`
        : `${escapeHtml(owners.get(results[0].id).name)} wins round ${round}!`;
      screen(headline, final() ? `Final round: points ×${FINAL_MULTIPLIER}!` : '',
        `<table class="ar-table"><tr><th>Place</th><th>Monster</th><th>Score</th><th>Earned</th><th>Round</th><th>Total</th></tr>${rows}</table>
         <p class="ar-legend">${MODES[mode].achievements.map((id) => `${ACHIEVEMENTS[id].icon} ${ACHIEVEMENTS[id].name}`).join(' · ')}${mode === 'team' ? ' · 🏆 Team win +3' : ''}</p>
         <button class="big-btn" data-act="next">${final() ? 'Final scores' : 'Next round'}</button>`);
    } else if (phase === 'over') {
      const champs = over.filter((o) => o.rank === 1);
      const rows = over.map((o) => `<tr><td>${o.rank}</td><td style="color:${o.color}">${escapeHtml(o.player)}</td>
        <td>${escapeHtml(o.name)}</td><td>${o.knockouts}</td><td><b>${o.points}</b></td></tr>`).join('');
      // With seats (Duel), a player's monsters add their points together and the player with more wins.
      const teams = seats ? [...new Set(seatList.map((s) => s.playerId))].map((pid) => {
        const mine = list().filter((o) => o.playerId === pid);
        return { player: mine[0].player, color: mine[0].color, points: mine.reduce((sum, o) => sum + o.points, 0) };
      }).sort((a, b) => b.points - a.points) : null;
      const headline = teams
        ? (teams[0].points === teams[1]?.points ? `🏆 It's a tie at ${teams[0].points} points!` : `🏆 ${escapeHtml(teams[0].player)} wins the duel!`)
        : `🏆 ${champs.map((o) => escapeHtml(o.player)).join(' & ')} ${champs.length > 1 ? 'share the win!' : 'wins Biologists Arena!'}`;
      const teamLine = teams ? teams.map((t) => `<span style="color:${t.color}">${escapeHtml(t.player)}: ${t.points} pts</span>`).join(' · ') : '';
      screen(headline, teamLine,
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
    endsAt = T[next] ? Date.now() + T[next] * 1000 : 0;
    if (next === 'vote') openVote();
    if (next === 'draft') openDraft();
    if (next === 'build') openBuild();
    if (next === 'reveal') prepareBattle();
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
    endsAt = Date.now() + T.pick * 1000;
  }

  // Everyone has picked (or time ran out): pass the packs, or move on when they're empty.
  function nextPick() {
    for (const o of owners.values()) if (!o.picked && o.pack?.length) P.pick(o, o.pack[Math.floor(Math.random() * o.pack.length)].uid);
    P.passPacks(draftOrder);
    pickNo++;
    if (list().every((o) => !o.pack)) return enter('build');
    endsAt = Date.now() + T.pick * 1000;
    render();
  }

  function openBuild() {
    for (const o of P.catchUpPlayers(list())) o.bonus = [0, 1, 2].map(() => P.randomPart(Math.random, 2));
  }

  function closeBuild() {
    for (const o of owners.values()) { o.tray = []; o.bonus = null; }
  }

  // Before the reveal: pick teams (and maybe a Lab Specimen) or build the boss.
  function prepareBattle() {
    boss = mode === 'boss' ? P.makeBoss() : null;
    specimen = null;
    if (mode !== 'team') return;
    const ids = Object.keys(TEAMS);
    const groups = [...new Set(list().map((o) => o.team))];
    if (seats && groups.length === 2) {
      // Zoologists Test Duel: each player's monsters are always on the same team.
      for (const o of list()) o.teamNow = ids[groups.indexOf(o.team)];
    } else {
      // Split by the scoreboard so it's fair: 1st and 4th vs 2nd and 3rd, and so on (round 1: random).
      const order = round === 1 ? shuffle(list()) : P.scoreboard(list(), seatOrder);
      order.forEach((o, i) => { o.teamNow = ids[[0, 1, 1, 0][i % 4]]; });
    }
    const count = (id) => list().filter((o) => o.teamNow === id).length;
    if (count(ids[0]) !== count(ids[1])) {
      const team = count(ids[0]) < count(ids[1]) ? ids[0] : ids[1];
      const any = () => P.randomAnimal();
      specimen = { id: 'specimen', name: 'Lab Specimen', color: '#ced4da', team, ...Object.fromEntries(SLOTS.map((s) => [s, any()])), levels: { head: 1, body: 1, legs: 1 } };
    }
  }

  function startBattle() {
    const monsters = list().map((o) => ({ id: o.id, name: o.name, color: o.color, team: mode === 'team' ? o.teamNow : o.team, ...P.monsterOf(o) }));
    if (specimen) monsters.push(specimen);
    const top = Math.max(...list().map((o) => o.points));
    const leaders = top > 0 ? list().filter((o) => o.points === top).map((o) => o.id) : [];
    battle = createBattle(monsters, { leaders, map, mode, boss });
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
    results = battle.results().filter((r) => owners.has(r.id)); // the Lab Specimen scores for no one
    for (const r of results) {
      const o = owners.get(r.id);
      o.result = { place: r.place, won: r.won, ...P.scoreResult(r, final(), mode) };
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
      // A phone with more than one monster says which one with `seat`.
      const o = owners.get(msg.seat ?? id);
      if (!o || o.playerId !== id) return;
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
      for (const o of owners.values()) o.online = onlineIds.has(o.playerId);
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
