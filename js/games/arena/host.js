// ARENA – TV side. The TV is the referee: it owns every monster, coin and bet,
// and runs the fights. Phones only send taps.
// Flow: setup → (shop → bet → reveal → battle → results) × 5 → over.
import { escapeHtml } from '../../supabase.js';
import { TIMES, ROUNDS, FINAL_MULTIPLIER, MONSTER_NAMES, BET_LIMIT } from './data.js';
import * as money from './economy.js';
import { createBattle } from './battle.js';
import { createRenderer } from './render.js';
import { monsterSprite } from './sprites.js';
import { loadStyles, partsLine } from './ui.js';

export function start({ container, players, setPhoneState, onExit }) {
  loadStyles();
  const spare = [...MONSTER_NAMES].sort(() => Math.random() - 0.5);
  const owners = new Map(players.map((p) => [p.id, {
    id: p.id, player: p.name, color: p.color, name: spare.pop(), online: true,
    ...money.newOwner(), ready: false, bet: null, won: 0, result: null,
  }]));
  const list = () => [...owners.values()];

  let phase = 'setup', round = 1, endsAt = 0;
  let battle = null, renderer = null, results = null, over = null;
  let frameId = 0, overDelay = null;
  const final = () => round === ROUNDS;

  container.innerHTML = `
    <div class="ar">
      <div class="ar-hud"><div class="ar-title">👹 ARENA</div><div class="ar-round"></div><div class="ar-timer"></div></div>
      <div class="ar-stage"></div>
    </div>`;
  const stage = container.querySelector('.ar-stage');
  const roundEl = container.querySelector('.ar-round');
  const timerEl = container.querySelector('.ar-timer');

  // ---------- what the phones see ----------
  function publish() {
    const fighters = battle?.state.fighters;
    setPhoneState({
      phase, round, rounds: ROUNDS, final: final(),
      left: endsAt ? Math.max(0, Math.round((endsAt - Date.now()) / 1000)) : null,
      payouts: money.payoutsFor(owners.size),
      players: Object.fromEntries(list().map((o) => {
        const fighter = fighters?.find((f) => f.id === o.id);
        return [o.id, {
          name: o.name, color: o.color, coins: o.coins, parts: o.parts, levels: o.levels,
          shop: phase === 'shop' ? o.shop : [], gift: phase === 'shop' ? o.gift : null,
          ready: o.ready, bet: o.bet, won: o.won, result: o.result, rank: o.rank ?? null,
          alive: fighter ? fighter.alive : true, cheered: fighter ? fighter.cheered : false,
        }];
      })),
    });
  }

  // ---------- TV screens ----------
  function card(o, extra = '') {
    return `<div class="ar-card ${o.online ? '' : 'off'}" style="--c:${o.color}">
      <canvas data-pic="${o.id}"></canvas>
      <b>${escapeHtml(o.name)}</b>
      <small>${escapeHtml(o.player)} · 🪙 ${o.coins}</small>
      <small>${partsLine(o)}</small>
      ${extra}
    </div>`;
  }

  function paintPictures() {
    for (const canvas of stage.querySelectorAll('[data-pic]')) {
      const o = owners.get(canvas.dataset.pic);
      const sprite = monsterSprite({ ...o.parts, levels: o.levels });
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

  function render() {
    roundEl.textContent = phase === 'setup' ? 'Meet your monsters'
      : phase === 'over' ? 'Final scores'
        : `Round ${round} of ${ROUNDS} · Lava Pit${final() ? ` · FINAL: ${FINAL_MULTIPLIER}× money` : ''}`;
    const grid = (extra) => `<div class="ar-grid">${list().map((o) => card(o, extra(o))).join('')}</div>`;

    if (phase === 'setup') {
      screen('Name your monster', 'Type a name on your phone, then tap Ready.', grid(readyTag));
    } else if (phase === 'shop') {
      screen(final() ? 'The final store!' : 'The store is open', 'Buy parts on your phone. Buying a part you already have levels it up.', grid(readyTag));
    } else if (phase === 'bet') {
      screen('Place your bets', 'Who will be the last monster standing?', grid(readyTag));
    } else if (phase === 'reveal') {
      screen('The bets are in', 'Fight starting…', grid((o) => {
        const pick = o.bet && owners.get(o.bet.on);
        return `<span class="ar-tag">${pick ? `${o.bet.stake} 🪙 on <i style="color:${pick.color}">${escapeHtml(pick.name)}</i>` : 'No bet'}</span>`;
      }));
    } else if (phase === 'results') {
      const rows = results.map((r) => {
        const o = owners.get(r.id);
        return `<tr><td>${r.place}</td><td style="color:${o.color}">${escapeHtml(o.name)}</td><td>${r.knockouts}</td>
          <td>+${r.coins}</td><td>${o.bet ? (o.won ? `+${o.won}` : 'lost') : '–'}</td><td><b>${o.coins}</b></td></tr>`;
      }).join('');
      screen(`${escapeHtml(owners.get(results[0].id).name)} wins round ${round}!`, '',
        `<table class="ar-table"><tr><th>Place</th><th>Monster</th><th>Knockouts</th><th>Battle</th><th>Bet</th><th>Total 🪙</th></tr>${rows}</table>
         <button class="big-btn" data-act="next">${final() ? 'Final scores' : 'Next round'}</button>`);
    } else if (phase === 'over') {
      const champs = over.filter((o) => o.rank === 1);
      const rows = over.map((o) => `<tr><td>${o.rank}</td><td style="color:${o.color}">${escapeHtml(o.player)}</td>
        <td>${escapeHtml(o.name)}</td><td>${o.knockouts}</td><td><b>${o.coins}</b></td></tr>`).join('');
      screen(`🏆 ${champs.map((o) => escapeHtml(o.player)).join(' & ')} ${champs.length > 1 ? 'share the win!' : 'wins ARENA!'}`, '',
        `<table class="ar-table"><tr><th>#</th><th>Player</th><th>Monster</th><th>Knockouts</th><th>Coins</th></tr>${rows}</table>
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
    if (next === 'shop') openShop();
    if (next === 'bet') for (const o of owners.values()) { o.bet = null; o.won = 0; o.result = null; }
    if (next === 'battle') startBattle();
    else render();
    tick();
  }

  function openShop() {
    // From round 2, whoever has the fewest coins is offered one free part.
    const fewest = Math.min(...list().map((o) => o.coins));
    const poor = list().filter((o) => o.coins === fewest);
    const lucky = round > 1 && poor.length < owners.size ? poor[Math.floor(Math.random() * poor.length)] : null;
    for (const o of owners.values()) {
      money.restock(o);
      o.gift = null;
      if (o !== lucky) continue;
      do o.gift = money.randomPart(); while (money.isMaxed(o, o.gift));
    }
  }

  function startBattle() {
    const monsters = list().map((o) => ({ id: o.id, name: o.name, color: o.color, ...o.parts, levels: { ...o.levels } }));
    battle = createBattle(monsters);
    stage.innerHTML = '<div class="ar-fight"><canvas></canvas></div>';
    renderer = createRenderer(stage.querySelector('canvas'));
    renderer.say(final() ? 'THE FINAL FIGHT! Triple money!' : 'FIGHT!', 1.8);
    render();
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      let events = [];
      if (!battle.state.over) {
        battle.step(dt);
        events = battle.takeEvents();
        if (events.some((e) => e.type === 'ko')) publish();
        // Let the winner celebrate before showing the table.
        if (battle.state.over) overDelay = setTimeout(finishBattle, 3500);
      }
      renderer.draw(battle.state, events, dt);
      frameId = requestAnimationFrame(loop);
    };
    frameId = requestAnimationFrame(loop);
  }

  function finishBattle() {
    cancelAnimationFrame(frameId);
    const times = final() ? FINAL_MULTIPLIER : 1;
    results = battle.results().map((r) => ({ ...r, coins: r.coins * times }));
    for (const r of results) {
      const o = owners.get(r.id);
      o.coins += r.coins;
      o.knockouts += r.knockouts;
      o.result = { place: r.place, knockouts: r.knockouts, coins: r.coins };
    }
    for (const o of owners.values()) {
      o.won = money.betWinnings(o.bet, results, owners.size);
      o.coins += o.won;
    }
    battle = null;
    enter('results');
  }

  function advance() {
    if (phase === 'setup') enter('shop');
    else if (phase === 'shop') enter('bet');
    else if (phase === 'bet') enter('reveal');
    else if (phase === 'reveal') enter('battle');
    else if (phase === 'results') {
      if (final()) {
        over = money.standings(list());
        enter('over');
      } else {
        round++;
        enter('shop');
      }
    }
  }

  // Move on early once everyone who is still connected is ready.
  function checkReady() {
    const here = list().filter((o) => o.online);
    if (['setup', 'shop', 'bet'].includes(phase) && here.length && here.every((o) => o.ready)) advance();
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
      } else if (phase === 'shop') {
        if (o.ready) return;
        if (msg.type === 'buy') money.buy(o, msg.index === 'gift' ? 'gift' : Number(msg.index));
        else if (msg.type === 'lock') money.toggleLock(o, Number(msg.index));
        else if (msg.type === 'reroll') money.reroll(o);
        else if (msg.type === 'ready') { o.ready = true; return checkReady(); }
        else return;
        render();
      } else if (phase === 'bet') {
        if (msg.type !== 'bet' || o.ready) return;
        const on = owners.has(msg.on) ? msg.on : null;
        o.bet = money.placeBet(o, on, Math.min(BET_LIMIT, msg.stake));
        o.ready = true;
        checkReady();
      } else if (phase === 'battle') {
        if (msg.type === 'cheer' && battle?.cheer(id)) publish();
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
