// Biologists Arena TV drawing (flat cartoon style): the 5 maps, the hill, the race track, the boss,
// the monsters, hit numbers, pop pieces, effects and the host's captions.
import { monsterSprite, SPRITE_W, LAYOUT_CENTER, SPRITE_GROUND } from './sprites.js';
import { TEAMS, HILL, BOSS, RACE, ANIMALS } from './data.js';
import { blobR } from './maps.js';

const W = 1152, H = 648;
const S = 3;           // screen pixels per arena unit
const SQUASH = 0.55;   // floor seen from above at an angle
const CX = W / 2, CY = 345;
const K = 0.58;        // screen pixels per sprite-canvas pixel (monsters are about 160 px wide)
const INK = '#1d1b26';
const BOSS_K = 1.45;   // the boss is drawn much bigger than a monster

const sx = (x) => CX + x * S;
const sy = (y) => CY + y * S * SQUASH;

// Fixed pseudo-random numbers, so decorations stay put between frames.
const rand = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

const LOOK = {
  lava:   { floor: '#7a6763', inner: '#857170', side: '#4a3a37', pebble: '#6b5a57', crack: '#5e4d4a' },
  desert: { floor: '#ecc874', inner: '#f1d48a', side: '#b5652f', pebble: '#d9ad5b', crack: '#d9ad5b' },
  arctic: { floor: '#eef4fa', inner: '#f8fbfe', side: '#8fb8dc', pebble: '#d7e6f3', crack: '#c3d8ea' },
  forest: { floor: '#7cb55a', inner: '#86bf62', side: '#4a6b34', pebble: '#6aa14b', crack: '#6aa14b' },
  island: { floor: '#f1d79b', inner: '#f5e0ad', side: '#d9b56a', pebble: '#e6c47e', crack: '#e6c47e' },
};

export function createRenderer(canvas) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  let floats = [], pieces = [], fx = [], caption = '', captionFor = 0, clock = 0;

  function say(text, secs = 2.6) { caption = text; captionFor = secs; }

  function float(x, y, text, color, size = 22) {
    floats.push({ x: x + (Math.random() - 0.5) * 30, y: y - 80, text, color, size, age: 0 });
  }
  const floatOn = (f, text, color, size) => f && float(sx(f.x), sy(f.y) - (f.up ? 40 : 0), text, color, size);

  // The monster bursts into rubbery chunks of itself.
  function pop(f) {
    const sprite = monsterSprite(f);
    const n = 4, pw = SPRITE_W / n, ph = SPRITE_GROUND / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        pieces.push({
          sprite, sx: i * pw, sy: j * ph, pw, ph,
          x: sx(f.x) + (i * pw + pw / 2 - LAYOUT_CENTER) * K,
          y: sy(f.y) - (SPRITE_GROUND - j * ph - ph / 2) * K,
          vx: (i - (n - 1) / 2) * 110 + (Math.random() - 0.5) * 120,
          vy: -260 - Math.random() * 220,
          spin: (Math.random() - 0.5) * 12, age: 0,
        });
      }
    }
  }

  function handle(events, state) {
    const by = (id) => (id === 'boss' ? state.boss : state.fighters.find((f) => f.id === id));
    for (const e of events) {
      const f = by(e.id), other = by(e.by);
      if (e.type === 'hit') {
        if (e.id === 'boss') float(sx(e.x), sy(e.y) - 40, `-${e.amount}`, '#ffd8a8');
        else floatOn(f, `-${e.amount}`, '#fff');
      } else if (e.type === 'dodge') floatOn(f, 'MISS', '#a5d8ff', 18);
      else if (e.type === 'hold') floatOn(f, 'GOTCHA!', '#b2f2bb');
      else if (e.type === 'kick') floatOn(f, 'KICK!', '#ffd43b', 18);
      else if (e.type === 'claw') floatOn(f, 'SWIPE!', '#ffd43b', 18);
      else if (e.type === 'miss') floatOn(f, 'CAN\'T SEE!', '#ffa8a8', 18);
      else if (e.type === 'poke') floatOn(f, 'EYE POKE!', '#ffa8a8', 18);
      else if (e.type === 'ram') floatOn(f, 'RAM!', '#ffd43b', 26);
      else if (e.type === 'slam') floatOn(f, e.cactus ? 'OUCH! CACTUS!' : 'SLAM!', '#ff922b', 22);
      else if (e.type === 'antler') { if (Math.random() < 0.4) floatOn(f, 'POKED!', '#e3cfa0', 16); }
      else if (e.type === 'drop') floatOn(f, 'DROP!', '#ffd43b', 24);
      else if (e.type === 'flop') floatOn(f, 'BELLY FLOP!', '#d9a98b', 24);
      else if (e.type === 'fall') floatOn(f, 'FALLS!', '#ffe066', 20);
      else if (e.type === 'crack') { floatOn(f, 'CRACK!', '#d0ebff', 24); say(`${f.name} cracks through the thin ice!`); }
      else if (e.type === 'frenzy' && Math.random() < 0.3) floatOn(f, 'FRENZY!', '#ff6b6b', 18);
      else if (e.type === 'burn' && Math.random() < 0.5) floatOn(f, 'ON FIRE!', '#ff922b', 18);
      else if (e.type === 'shell') { floatOn(f, 'HIDES!', '#b2f2bb', 24); say(`${f.name} hides in its shell!`); }
      else if (e.type === 'headless') { floatOn(f, 'HEADLESS!', '#fff3bf', 26); say(`${f.name} is running around like a headless chicken!`); }
      else if (e.type === 'rebirth') { floatOn(f, 'REBORN!', '#ffd43b', 28); say(`${f.name} rises from the ashes!`); fx.push({ kind: 'ring', x: f.x, y: f.y, r: 45, color: '#ff922b', age: 0, life: 0.6 }); }
      else if (e.type === 'yank') { floatOn(f, 'YANK!', '#ff8fa3', 20); if (other) fx.push({ kind: 'tongue', from: other, to: f, age: 0, life: 0.3 }); }
      else if (e.type === 'webBreak') floatOn(f, 'BROKE FREE!', '#f1f3f5', 18);
      else if (e.type === 'web') { floatOn(f, 'STUCK!', '#f1f3f5', 18); if (other) fx.push({ kind: 'web', from: { x: other.x, y: other.y }, to: f, age: 0, life: 0.45 }); }
      else if (e.type === 'flame') fx.push({ kind: 'flame', ...e, age: 0, life: 0.45 });
      else if (e.type === 'fastForward') say(`${'⏩'.repeat(e.speed - 1)} FAST FORWARD ×${e.speed}`, 3);
      else if (e.type === 'lava' && other && !other.isBoss) say(`${other.name} yeets ${f.name} into the lava!`);
      else if (e.type === 'gustWarn') say('💨 Wind gust incoming!', 1.6);
      else if (e.type === 'eruption') say('🌋 ERUPTION! Watch for the shadows!', 2);
      else if (e.type === 'splat') fx.push({ kind: 'ring', x: e.x, y: e.y, r: 18, color: '#ffa94d', age: 0, life: 0.4 });
      else if (e.type === 'tideIn') say('🌊 The tide is coming in!', 2);
      else if (e.type === 'coconut') { fx.push({ kind: 'coconut', x: e.x, y: e.y, age: 0, life: 0.5 }); say('🥥 BONK! A coconut falls!', 1.6); }
      else if (e.type === 'timber') { fx.push({ kind: 'ring', x: e.x, y: e.y, r: 22, color: '#a5774a', age: 0, life: 0.5 }); say('🌲 TIMBER!', 1.4); }
      else if (e.type === 'stomp') { fx.push({ kind: 'ring', x: e.x, y: e.y, r: e.radius, color: e.wave ? '#a5d8ff' : '#fff3bf', age: 0, life: 0.5 }); if (e.wave) say('🌊 The stomp makes a wave!', 1.6); }
      else if (e.type === 'chase' && f && Math.random() < 0.5) say(`The Experiment is after ${f.name}!`, 2);
      else if (e.type === 'bodyBreak') { say(`${other?.name ?? 'Someone'} breaks a body! A head goes limp!`); }
      else if (e.type === 'bossDown') say(`${other?.name ?? 'Someone'} lands the final blow! The Experiment is DOWN!`, 999);
      else if (e.type === 'bossWins') say(`Time! The Experiment survives. Most damage: ${f?.name ?? '?'}`, 999);
      else if (e.type === 'lap') { if (Math.random() < 0.5 || e.lap === RACE.laps) say(`${f.name} starts ${e.lap === RACE.laps ? 'the FINAL lap' : `lap ${e.lap}`}!`, 2); }
      else if (e.type === 'lapped') say(`${other.name} laps ${f.name}!`, 2);
      else if (e.type === 'finish') say(e.order === 1 ? `🏁 ${f.name} WINS THE RACE! 15 seconds left for everyone else!` : `🏁 ${f.name} finishes #${e.order}!`, e.order === 1 ? 3.5 : 2);
      else if (e.type === 'bounce' && Math.random() < 0.5) say(`${other.name} shoves ${f.name} off the hill!`, 2);
      else if (e.type === 'respawn') floatOn(f, 'BACK!', '#d0bfff', 18);
      else if (e.type === 'ko') {
        pop(f);
        if (other && other.isBoss) say(`The Experiment flattens ${f.name}!`);
        else if (other) say(e.inLava ? `${f.name} is now soup, thanks to ${other.name}.` : `${other.name} pops ${f.name}!`);
        else say(e.inLava ? `${f.name} took a lava bath.` : e.inWater ? `${f.name} sank like a stone.` : `${f.name} is out!`);
      } else if (e.type === 'teamWin') say(`${TEAMS[e.team]?.icon ?? ''} ${TEAMS[e.team]?.name ?? 'A team'} WINS!`, 999);
      else if (e.type === 'win' && state.mode !== 'race') say(`${f.name} WINS!`, 999);
    }
  }

  // ---------- drawing helpers ----------
  function ellipse(x, y, a, b, fill, line = 0, stroke = INK) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (line) { ctx.lineWidth = line; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  const shapeEllipse = (f, fill, line = 0, grow = 0, stroke = INK) =>
    ellipse(sx(f.x), sy(f.y), (f.r + grow) * S, ((f.ry ?? f.r) + grow) * S * SQUASH, fill, line, stroke);
  function strokePath(pts, width, color, closed = false, dy = 0) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(sx(x), sy(y) + dy) : ctx.moveTo(sx(x), sy(y) + dy)));
    if (closed) ctx.closePath();
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  // A thick line with a dark outline, drawn in world units.
  function band(pts, w, color, closed = false, outline = 4) {
    if (outline) strokePath(pts, w * S + outline * 2, INK, closed);
    strokePath(pts, w * S, color, closed);
  }
  // Outline of a jagged blob (Arctic land), `dy` screen pixels lower, scaled by `k`.
  function blobShape(f, dy = 0, k = 1) {
    ctx.beginPath();
    const n = f.blob.length;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, r = blobR(f, a) * k;
      const x = sx(f.x + Math.cos(a) * r), y = sy(f.y + Math.sin(a) * r) + dy;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.lineJoin = 'round';
  }
  function along(pts, step, fn, closed = false) {
    const n = closed ? pts.length : pts.length - 1;
    let k = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let d = 0; d < len; d += step) fn(a[0] + (b[0] - a[0]) * d / len, a[1] + (b[1] - a[1]) * d / len, k++);
    }
  }

  // ---------- backgrounds ----------
  function lavaSea() {
    ctx.fillStyle = '#d9480f';
    ctx.fillRect(0, 0, W, H);
    ctx.lineCap = 'round';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#c2410c';
    for (let i = 0; i < 14; i++) {
      const x = ((rand(i) * W + clock * 12 * (0.5 + rand(i + 50))) % (W + 200)) - 100, y = rand(i + 20) * H;
      ctx.beginPath();
      ctx.moveTo(x - 50, y);
      ctx.quadraticCurveTo(x, y - 14, x + 50, y);
      ctx.stroke();
    }
    for (let i = 0; i < 46; i++) {
      const x = rand(i + 100) * W, y = rand(i + 200) * H;
      const t = (clock * (0.4 + rand(i + 300) * 0.5) + rand(i + 400)) % 1;
      ellipse(x, y, 4 + t * 16, 2 + t * 8, i % 3 ? '#ff7a1a' : '#ffa62b');
      if (t > 0.85) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffd08a';
        ctx.beginPath();
        ctx.ellipse(x, y, 22 + (t - 0.85) * 120, 11 + (t - 0.85) * 60, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  function sea(deep, light) {
    ctx.fillStyle = deep;
    ctx.fillRect(0, 0, W, H);
    ctx.lineCap = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = light;
    for (let i = 0; i < 40; i++) {
      const x = ((rand(i) * W + clock * 18 * (0.5 + rand(i + 50))) % (W + 100)) - 50, y = rand(i + 20) * H;
      const s = Math.sin(clock * 2 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(x - 18, y + s);
      ctx.quadraticCurveTo(x - 9, y - 6 + s, x, y + s);
      ctx.quadraticCurveTo(x + 9, y - 6 + s, x + 18, y + s);
      ctx.stroke();
    }
  }
  function canyon() {
    ctx.fillStyle = '#b5652f';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 ? '#c2703d' : '#a65a28';
      ctx.fillRect(0, i * 56 + rand(i) * 20, W, 18 + rand(i + 9) * 16);
    }
  }
  function woods() {
    ctx.fillStyle = '#24402a';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      const x = rand(i + 30) * W, y = rand(i + 60) * H;
      ellipse(x, y, 34 + rand(i) * 20, 26 + rand(i) * 14, i % 3 ? '#2f5a33' : '#3d6b35', 3);
    }
  }

  // A raised round floor with a cliff side (Lava platform, Arctic ice shelf, Desert mesa).
  function platform(x, y, rx, ry, look, depth = 26, glow = null) {
    if (glow) ellipse(x, y + depth / 2, rx + 14, ry + 10, glow);
    ellipse(x, y + depth, rx, ry, look.side, 4);
    ctx.fillStyle = look.side;
    ctx.fillRect(x - rx, y, rx * 2, depth);
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(x - rx, y); ctx.lineTo(x - rx, y + depth);
    ctx.moveTo(x + rx, y); ctx.lineTo(x + rx, y + depth);
    ctx.stroke();
    ellipse(x, y, rx, ry, look.floor, 4);
    ellipse(x, y, rx * 0.66, ry * 0.66, look.inner);
  }
  function pebbles(rx, ry, look, n = 26) {
    ctx.lineJoin = 'round';
    for (let i = 0; i < n; i++) {
      const a = rand(i + 500) * Math.PI * 2, d = 0.15 + rand(i + 600) * 0.75;
      const x = CX + Math.cos(a) * rx * d, y = CY + Math.sin(a) * ry * d;
      if (i % 4 === 0) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = look.crack;
        ctx.beginPath();
        ctx.moveTo(x - 16, y - 4); ctx.lineTo(x - 4, y + 3); ctx.lineTo(x + 6, y - 3); ctx.lineTo(x + 16, y + 4);
        ctx.stroke();
      } else ellipse(x, y, 5 + rand(i + 700) * 4, 3 + rand(i + 700) * 2, look.pebble);
    }
  }

  function ground(state) {
    const L = state.layout, look = LOOK[L.map];
    const rx = L.edge.rx * S, ry = L.edge.ry * S * SQUASH;
    if (L.map === 'lava') lavaSea();
    else if (L.map === 'arctic') sea('#1c4e80', '#3d7ab8');
    else if (L.map === 'island') sea('#2b8cc4', '#5fb3e0');
    else if (L.map === 'desert') canyon();
    else woods();
    const wet = L.base === 'water';
    if (L.map === 'lava') platform(CX, CY, rx + 18, ry + 10, look, 26, '#ff922b');
    else if (L.map === 'arctic' && !wet) platform(CX, CY, rx + 12, ry + 7, look, 22);
    else if (L.edge.square) {
      // The floor fills the screen; a strip of canyon or woods shows round the edge.
      ctx.fillStyle = look.floor;
      ctx.fillRect(CX - rx - 4, CY - ry - 3, (rx + 4) * 2, (ry + 3) * 2);
      ctx.lineWidth = 5;
      ctx.strokeStyle = INK;
      ctx.strokeRect(CX - rx - 4, CY - ry - 3, (rx + 4) * 2, (ry + 3) * 2);
      ellipse(CX, CY, rx * 0.75, ry * 0.75, look.inner);
    } else if (!wet) {
      ellipse(CX, CY, rx + 4, ry + 3, look.floor, 5);
      ellipse(CX, CY, rx * 0.7, ry * 0.7, look.inner);
    }
    if (!wet) pebbles(rx, ry, look);
    for (const f of L.features) if (!f.gone) groundFeature(f, L, look);
    if (L.track) trackMarks(L);
    if (L.mesa) mesa(L, look);
    if (L.hill) hill(L.hill, L);
  }

  function groundFeature(f, L, look) {
    const k = f.kind;
    if (k === 'lava') {
      if (f.big) { lavaSea(); return; }
      if (f.pts) { band(f.pts, f.w + 3, '#ffa94d', false, 3); strokePath(f.pts, f.w * S - 6, '#e8590c'); return; }
      shapeEllipse(f, '#ff922b', 0, 4);
      shapeEllipse(f, '#e8590c', 3);
      for (let i = 0; i < 8; i++) {
        const a = rand(i + f.r) * Math.PI * 2, d = rand(i + 40) * 0.8;
        const t = (clock * 0.6 + rand(i + 9)) % 1;
        ellipse(sx(f.x + Math.cos(a) * f.r * d), sy(f.y + Math.sin(a) * f.r * d), 3 + t * 10, 2 + t * 5, '#ffa62b');
      }
    } else if (k === 'water') {
      if (f.big) { sea('#1c4e80', '#3d7ab8'); return; }
      const deep = L.map === 'arctic' ? '#1c5d99' : '#1c7ed6';
      if (f.pts) { band(f.pts, f.w, f.style === 'stream' ? '#4dabf7' : deep, false, 3); return; }
      shapeEllipse(f, deep, 4, 0, f.style === 'hole' ? '#e7f5ff' : INK);
      ellipse(sx(f.x) - 4, sy(f.y) - 2, f.r * S * 0.4, f.r * S * SQUASH * 0.25, 'rgba(255,255,255,0.25)');
    } else if (k === 'ice') {
      if (f.pts) band(f.pts, f.w, '#bfe3ff', f.closed, 3);
      else shapeEllipse(f, '#bfe3ff', 4);
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 6; i++) {
        const x = sx(f.x + (rand(i + 70) - 0.5) * (f.r ?? 40) * 1.2), y = sy(f.y + (rand(i + 80) - 0.5) * (f.ry ?? f.r ?? 40));
        ctx.beginPath(); ctx.moveTo(x - 14, y + 4); ctx.lineTo(x + 14, y - 4); ctx.stroke();
      }
    } else if (k === 'thinice') {
      shapeEllipse(f, '#dcf0ff', 3, 0, '#74a9d6');
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#74a9d6';
      for (let i = 0; i < 5; i++) {
        const a = rand(i + f.r) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(sx(f.x), sy(f.y));
        ctx.lineTo(sx(f.x + Math.cos(a) * f.r * 0.5), sy(f.y + Math.sin(a) * (f.ry ?? f.r) * 0.5) + 4);
        ctx.lineTo(sx(f.x + Math.cos(a + 0.3) * f.r * 0.9), sy(f.y + Math.sin(a + 0.3) * (f.ry ?? f.r) * 0.9));
        ctx.stroke();
      }
    } else if (k === 'stones') {
      along(f.pts, 9, (x, y, i) => ellipse(sx(x), sy(y), 13 + rand(i) * 4, 7 + rand(i) * 2, i % 2 ? '#6b5a57' : '#857170', 3), f.closed);
    } else if (k === 'bridge') {
      band(f.pts, f.w, '#a5774a', false, 4);
      along(f.pts, 5, (x, y) => { ctx.fillStyle = '#7a5230'; ctx.fillRect(sx(x) - f.w * S / 2, sy(y) - 1, f.w * S, 3); });
    } else if (k === 'floor') {
      if (f.blob) {
        // A jagged chunk of snowy land: an icy cliff side, then the snow on top.
        blobShape(f, 16); ctx.fillStyle = look.side; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
        blobShape(f, 0); ctx.fillStyle = look.floor; ctx.fill(); ctx.stroke();
        blobShape(f, 0, 0.6); ctx.fillStyle = look.inner; ctx.fill();
      } else if (f.style === 'island') {
        const sand = L.map === 'lava' ? LOOK.lava : LOOK.island;
        shapeEllipse(f, L.map === 'lava' ? '#4a3a37' : '#e8d5a3', 0, L.map === 'lava' ? 0 : 5);
        shapeEllipse(f, sand.floor, 4);
        if (f.r > 34 && L.map === 'island') shapeEllipse({ ...f, r: f.r * 0.55, ry: f.r * 0.55 }, '#8cc265', 3);
      } else if (f.pts) band(f.pts, f.w, look.floor, f.closed, 4);
      else shapeEllipse(f, look.floor, 4);
    } else if (k === 'sinkhole') {
      for (let i = 0; i < 4; i++) shapeEllipse({ ...f, r: f.r * (1 - i * 0.22) }, ['#d9ad5b', '#c99a48', '#b5853a', '#8f6527'][i], i ? 0 : 3);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#7a531f';
      ctx.beginPath();
      for (let a = 0; a < 12; a += 0.3) {
        const r = f.r * (1 - a / 13), x = sx(f.x + Math.cos(a + clock * 2) * r), y = sy(f.y + Math.sin(a + clock * 2) * r);
        a ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    } else if (k === 'snow') {
      shapeEllipse(f, '#ffffff', 3, 0, '#9cc3e4');
      ellipse(sx(f.x) + 6, sy(f.y) + 4, f.r * S * 0.6, (f.ry ?? f.r) * S * SQUASH * 0.4, '#e3eef8');
    } else if (k === 'log') {
      band(f.pts, f.w, '#8a5a35', false, 4);
      strokePath(f.pts, 3, '#6d4526');
      const [x, y] = f.pts[f.pts.length - 1];
      ellipse(sx(x), sy(y), f.w * S * 0.5, f.w * S * 0.45, '#d9a96a', 3);
    } else if (k === 'puddle') {
      ctx.globalAlpha = 0.85;
      shapeEllipse(f, '#ff922b', 0, 3);
      shapeEllipse(f, '#e8590c', 3);
      ctx.globalAlpha = 1;
    }
  }

  function mesa(L, look) {
    const m = L.mesa;
    platform(sx(m.x), sy(m.y), m.r * S, m.r * S * SQUASH, { ...look, floor: '#e3b062', inner: '#ebbd72', side: '#b5652f' }, 30);
    for (const a of m.ramps) {
      const x = sx(m.x + Math.cos(a) * (m.r + 10)), y = sy(m.y + Math.sin(a) * (m.r + 10));
      ctx.fillStyle = '#d9a456';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * 34, y - 20);
      ctx.lineTo(x + Math.cos(a) * 20, y + 18);
      ctx.lineTo(x + Math.cos(a) * 20, y + 34);
      ctx.lineTo(x - Math.cos(a) * 34, y + 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  function hill(h, L) {
    const x = sx(h.x), y = sy(h.y), rx = h.r * S, ry = h.r * S * SQUASH;
    if (h.style === 'stump') {
      platform(x, y, rx, ry, { floor: '#c08a52', inner: '#d39f66', side: '#7a5230' }, 18);
      for (let i = 1; i < 4; i++) ellipse(x, y, rx * i / 4, ry * i / 4, null, 2, '#9c6b3c');
    }
    const pulse = 0.5 + 0.5 * Math.sin(clock * 4);
    ctx.globalAlpha = 0.22 + pulse * 0.12;
    ellipse(x, y, rx, ry, '#ffe066');
    ctx.globalAlpha = 1;
    ctx.setLineDash([14, 10]);
    ctx.lineDashOffset = -clock * 30;
    ellipse(x, y, rx, ry, null, 5, '#ffd43b');
    ctx.setLineDash([]);
    ctx.font = '28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('👑', x, y - ry - 6);
  }

  function trackMarks(L) {
    const { pts, width } = L.track;
    // Dashed middle line and the chequered start line.
    ctx.setLineDash([10, 14]);
    strokePath(pts, 2, 'rgba(255,255,255,0.45)', true);
    ctx.setLineDash([]);
    const [p0, p1] = pts;
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const nx = -(p1[1] - p0[1]) / len, ny = (p1[0] - p0[0]) / len;
    for (let i = -4; i < 4; i++) {
      for (let j = 0; j < 2; j++) {
        const x = p0[0] + nx * (i + 0.5) * width / 8, y = p0[1] + ny * (i + 0.5) * width / 8;
        ctx.fillStyle = (i + j) % 2 ? '#fff' : INK;
        ctx.fillRect(sx(x) - 7 + j * 7, sy(y) - 4, 7, 8);
      }
    }
  }

  // ---------- things with height, drawn back to front with the monsters ----------
  function blocker(f, L) {
    const x = sx(f.x), y = sy(f.y);
    const k = f.kind;
    if (k === 'rock') {
      const col = { obsidian: ['#2b2133', '#4b3a5c'], desert: ['#9c5a2e', '#c97b4a'], ice: ['#8ec5ee', '#d8efff'], island: ['#6c7178', '#9aa0a6'] }[f.style] ?? ['#6c7178', '#9aa0a6'];
      if (f.pts) {
        band(f.pts, f.w, col[0], false, 4);
        strokePath(f.pts, f.w * S - 10, col[1], false, -8);
      } else {
        ellipse(x, y, f.r * S, f.r * S * SQUASH, col[0], 4);
        ellipse(x, y - 10, f.r * S * 0.8, f.r * S * SQUASH * 0.9, col[1], 3);
      }
    } else if (k === 'cactus') {
      ellipse(x, y, 16, 6, 'rgba(0,0,0,0.2)');
      ctx.fillStyle = '#40a050';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      const part = (px, py, w, h) => { ctx.beginPath(); ctx.roundRect(px, py, w, h, w / 2); ctx.fill(); ctx.stroke(); };
      part(x - 20, y - 52, 10, 26);
      part(x + 10, y - 62, 10, 28);
      part(x - 8, y - 70, 16, 70);
      ctx.strokeStyle = '#2b7a39';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y - 64); ctx.lineTo(x, y - 6); ctx.stroke();
    } else if (k === 'tree') {
      ellipse(x, y, f.r * S, f.r * S * SQUASH, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = '#7a5230';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(x - 8, y - 52, 16, 54, 4); ctx.fill(); ctx.stroke();
      const r = f.r * S * 1.25;
      ellipse(x - r * 0.45, y - 62, r * 0.7, r * 0.6, '#2f7a3b', 3);
      ellipse(x + r * 0.45, y - 66, r * 0.7, r * 0.6, '#2f7a3b', 3);
      ellipse(x, y - 86, r * 0.8, r * 0.7, '#3d9248', 3);
    } else if (k === 'palm') {
      ellipse(x, y, 18, 7, 'rgba(0,0,0,0.2)');
      ctx.lineCap = 'round';
      ctx.lineWidth = 14; ctx.strokeStyle = INK;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 4, y - 40, x + 12, y - 80); ctx.stroke();
      ctx.lineWidth = 8; ctx.strokeStyle = '#a5774a';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 4, y - 40, x + 12, y - 80); ctx.stroke();
      for (const a of [-2.6, -2, -1.2, -0.5, 0.2]) {
        ctx.fillStyle = '#3d9248';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 12, y - 80);
        ctx.quadraticCurveTo(x + 12 + Math.cos(a) * 30, y - 80 + Math.sin(a) * 30 - 12, x + 12 + Math.cos(a) * 48, y - 80 + Math.sin(a) * 20 + 14);
        ctx.quadraticCurveTo(x + 12 + Math.cos(a) * 20, y - 80 + Math.sin(a) * 10, x + 12, y - 80);
        ctx.fill(); ctx.stroke();
      }
      ellipse(x + 8, y - 76, 6, 6, '#6d4526', 2);
      ellipse(x + 17, y - 74, 6, 6, '#6d4526', 2);
    } else if (k === 'peak') {
      const r = f.r * S;
      if (f.style === 'volcano') {
        ctx.fillStyle = '#5a4542';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x - r, y + 10); ctx.lineTo(x - r * 0.3, y - 110); ctx.lineTo(x + r * 0.3, y - 110); ctx.lineTo(x + r, y + 10);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ellipse(x, y - 110, r * 0.3, 10, '#ff922b', 3);
        ctx.fillStyle = '#e8590c';
        ctx.beginPath(); ctx.moveTo(x - r * 0.2, y - 108); ctx.lineTo(x - r * 0.35, y - 60); ctx.lineTo(x - r * 0.1, y - 80); ctx.lineTo(x, y - 40); ctx.lineTo(x + 8, y - 108); ctx.fill();
        if (Math.sin(clock * 3) > 0.6) ellipse(x + Math.sin(clock * 7) * 10, y - 128 - (clock * 40) % 30, 6, 6, '#ffa94d');
      } else {
        platform(x, y - 30, r, r * SQUASH, { floor: '#c97b4a', inner: '#d18a58', side: '#9c5a2e' }, 40);
      }
    } else if (k === 'bush') {
      const burning = f.burnUntil > clockTime;
      const col = burning ? '#e8590c' : '#2f7a3b';
      for (const [dx, dy, r] of [[-0.5, 0, 0.6], [0.5, 0, 0.6], [0, -0.35, 0.7]]) {
        ellipse(x + dx * f.r * S, y + dy * f.r * S * SQUASH - 10, r * f.r * S, r * f.r * S * 0.7, col, 3);
      }
      if (burning) for (let i = 0; i < 3; i++) flame(x - 16 + i * 16, y - 26, 10);
    }
  }

  function flame(x, y, s) {
    const flick = Math.sin(clock * 20 + x) * 0.3 + 1;
    ctx.fillStyle = '#ff922b';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.6, y); ctx.quadraticCurveTo(x, y - s * 2 * flick, x + s * 0.6, y); ctx.fill();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.3, y); ctx.quadraticCurveTo(x, y - s * flick, x + s * 0.3, y); ctx.fill();
  }

  let clockTime = 0;
  function teamColor(f) { return TEAMS[f.team]?.color ?? null; }

  function monster(f, mode) {
    const x = sx(f.x), y = sy(f.y);
    // In water or lava the monster sits lower: swimmers float a bit, waders sink deeper.
    const deep = !f.flying && !f.hole && (f.inLava || f.inWater);
    const lift = f.flying ? 16 + Math.sin(clock * 5 + f.maxHp) * 4 : f.up ? 44 : 0;
    const sink = f.hole ? 70 : deep ? (f.home ? 30 : 42) : 0;
    const frame = f.moving && Math.floor(clock * 8 + f.maxHp) % 2 ? 1 : 0;
    const hop = f.stats.parts.legs.hop && f.moving && !deep ? Math.abs(Math.sin(clock * 7 + f.maxHp)) * 16 : 0;
    const bob = deep ? (Math.sin(clock * 4 + f.maxHp) + 1) * 2
      : f.moving ? Math.abs(Math.sin(clock * 12 + f.maxHp)) * 5 + hop : (Math.sin(clock * 3 + f.maxHp) + 1) * 1.2;
    if (f.finished) ctx.globalAlpha = 0.5;

    // Shadow, team ring and the player's color ring.
    ellipse(x, y, f.flying ? 30 : 40, f.flying ? 10 : 14, 'rgba(20, 10, 10, 0.28)');
    const tc = mode === 'team' ? teamColor(f) : null;
    if (tc) ellipse(x, y, 50, 19, null, 6, tc);
    ellipse(x, y, 42, 15, null, 4, f.color);

    if (f.shellFor > 0) {
      ctx.globalAlpha = 0.3 + 0.15 * Math.sin(clock * 10);
      ellipse(x, y - 40 - lift, 62, 58, '#69db7c');
      ctx.globalAlpha = f.finished ? 0.5 : 1;
    }
    if (f.hidden) ctx.globalAlpha = 0.45;

    const look = f.headlessFor > 0 ? { ...f, head: null } : f;
    const squash = f.flash > 0 ? 1 + f.flash * 1.2 : 1;
    const src = SPRITE_GROUND - sink;
    ctx.save();
    ctx.translate(x + f.facing * f.lunge * 90, y - bob - lift);
    ctx.scale(f.facing * squash, 1 / squash);
    if (f.flash > 0) ctx.filter = 'brightness(1.8)';
    ctx.drawImage(monsterSprite(look, frame), 0, 0, SPRITE_W, src, -LAYOUT_CENTER * K, -src * K, SPRITE_W * K, src * K);
    ctx.restore();
    ctx.globalAlpha = 1;

    if (deep) {
      // The surface laps over the monster's middle, with a ripple ring round it.
      const wave = Math.sin(clock * 6 + f.maxHp) * 3;
      ellipse(x, y - 2, 40 + wave, 11, f.inLava ? 'rgba(232, 89, 12, 0.7)' : 'rgba(77, 171, 247, 0.6)');
      ctx.lineWidth = 4;
      ctx.strokeStyle = f.inLava ? '#ffa62b' : '#d0ebff';
      ctx.beginPath();
      ctx.ellipse(x, y, 46 + Math.sin(clock * 8) * 4, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Status: burning, poisoned, webbed/slowed, held.
    const top = y - 70 - lift;
    if (f.burnFor > 0) for (let i = 0; i < 3; i++) flame(x - 18 + i * 18, y - 20 - lift - (i % 2) * 20, 9);
    if (f.poison.length) {
      for (let i = 0; i < f.poison.length + 1; i++) {
        const t = (clock * 0.8 + i * 0.37) % 1;
        ellipse(x - 20 + i * 12, top - t * 30, 4, 4, `rgba(105, 219, 124, ${1 - t})`);
      }
    }
    if (f.slowFor > 0) {
      ctx.strokeStyle = 'rgba(248, 249, 250, 0.8)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(x - 30, y - 10 - i * 14); ctx.lineTo(x + 30, y - 30 - i * 10); ctx.stroke();
      }
    }
    if (f.webHp > 0) cocoon(x, y - lift, (SPRITE_GROUND - monsterSprite(look, frame).topRow - sink) * K, f.webHp / f.webMax);
    if (f.finished) { ctx.font = '26px system-ui'; ctx.textAlign = 'center'; ctx.fillText('🏁', x + 30, top); }
  }

  // Stuck in a Spider web: thick white strands (with a dark edge so they show on any map) wrapped
  // over the whole monster, thinning out as it bites through, and a bar under it showing web left.
  function cocoon(x, feet, h, left) {
    const w = 50, top = feet - h - 8;
    ctx.save();
    ctx.globalAlpha = 0.3 + 0.25 * left;
    ellipse(x, feet - h / 2, w, h / 2 + 10, '#f8f9fa');
    ctx.globalAlpha = 1;
    ctx.lineCap = 'round';
    const paths = [];
    const strands = 3 + Math.ceil(left * 6);
    for (let i = 0; i < strands; i++) {
      // Criss-cross wraps going round the body, tilted each way.
      const yy = top + ((i + 0.5) / strands) * (h + 8), tilt = (i % 2 ? 1 : -1) * 16;
      paths.push([[x - w, yy - tilt], [x, yy + 10], [x + w, yy + tilt], i % 3 ? 3 : 4]);
    }
    for (const dx of [-0.55, 0, 0.55]) {
      paths.push([[x + dx * w * 0.6, top], [x + dx * w * 1.3, feet - h / 2], [x + dx * w * 0.6, feet + 4], 2.5]);
    }
    for (const pass of [0, 1]) {
      ctx.strokeStyle = pass ? '#ffffff' : 'rgba(30, 25, 40, 0.55)';
      for (const [a, c, b, lw] of paths) {
        ctx.lineWidth = pass ? lw : lw + 2.5;
        ctx.beginPath();
        ctx.moveTo(...a);
        ctx.quadraticCurveTo(...c, ...b);
        ctx.stroke();
      }
    }
    ctx.restore();
    // Web left: a white bar just under the monster's feet.
    ctx.fillStyle = INK;
    ctx.fillRect(x - 32, feet + 20, 64, 10);
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(x - 30, feet + 22, 60 * left, 6);
  }

  function label(f) {
    const lift = f.flying ? 16 : f.up ? 44 : 0;
    const x = sx(f.x), y = sy(f.y) - (SPRITE_GROUND - monsterSprite(f).topRow) * K - 12 - lift;
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.strokeText(f.name, x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.name, x, y);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(x - 28, y + 4, 56, 10, 5);
    ctx.fill();
    const part = Math.max(0, f.hp / f.maxHp);
    if (part > 0) {
      ctx.fillStyle = part > 0.5 ? '#51cf66' : part > 0.25 ? '#ffd43b' : '#ff6b6b';
      ctx.beginPath();
      ctx.roundRect(x - 26, y + 6, Math.max(6, 52 * part), 6, 3);
      ctx.fill();
    }
  }

  function boss(b) {
    const x = sx(b.x), y = sy(b.y);
    ellipse(x, y + 4, 175, 58, 'rgba(20, 10, 10, 0.3)');
    drawBoss(ctx, b.segments, b.bodies.map((o) => o.hp <= 0), x, y, {
      clock, moving: b.moving, flash: b.flash, lunges: b.heads.map((h) => h.lunge),
    });
  }

  function outlined(text, x, y, size, color, align = 'center') {
    ctx.textAlign = align;
    ctx.font = `900 ${size}px system-ui, sans-serif`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  // ---------- effects ----------
  function effects(state, dt) {
    // Eruption blobs: a growing shadow where each will land, and the blob dropping in.
    for (const b of state.blobs) {
      const left = b.lands - state.time, t = 1 - Math.max(0, left) / 1.6;
      ellipse(sx(b.x), sy(b.y), 10 + t * 38, 4 + t * 16, `rgba(20, 0, 0, ${0.2 + t * 0.35})`);
      const fx0 = sx(b.from.x), fy0 = sy(b.from.y) - 120;
      const bx = fx0 + (sx(b.x) - fx0) * t, by = fy0 + (sy(b.y) - fy0) * t - Math.sin(t * Math.PI) * 180;
      ellipse(bx, by, 12, 12, '#ff922b', 3);
    }
    for (const f of state.fires) flame(sx(f.x), sy(f.y) + 4, 8 * Math.min(1, (f.until - state.time) * 2));
    fx = fx.filter((e) => (e.age += dt) < e.life);
    for (const e of fx) {
      const t = e.age / e.life;
      if (e.kind === 'ring') {
        ctx.globalAlpha = 1 - t;
        ellipse(sx(e.x), sy(e.y), e.r * S * (0.4 + t * 0.6), e.r * S * SQUASH * (0.4 + t * 0.6), null, 6, e.color);
        ctx.globalAlpha = 1;
      } else if (e.kind === 'flame') {
        const x = sx(e.x), y = sy(e.y) - 40;
        const a = e.boss ? e.angle : e.facing > 0 ? 0 : Math.PI;
        const r = e.range * S * (0.5 + t * 0.5);
        ctx.globalAlpha = 0.8 * (1 - t);
        ctx.fillStyle = '#ff922b';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, a - 0.6, a + 0.6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffe066';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r * 0.6, a - 0.4, a + 0.4); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
      } else if (e.kind === 'tongue' || e.kind === 'web') {
        ctx.globalAlpha = 1 - t;
        ctx.lineWidth = e.kind === 'tongue' ? 7 : 2;
        ctx.strokeStyle = e.kind === 'tongue' ? '#ff8fa3' : '#f8f9fa';
        ctx.beginPath(); ctx.moveTo(sx(e.from.x), sy(e.from.y) - 50); ctx.lineTo(sx(e.to.x), sy(e.to.y) - 40); ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (e.kind === 'coconut') {
        ellipse(sx(e.x) + 10, sy(e.y) - 80 + t * 80, 7, 7, '#6d4526', 2);
      }
    }
    // Wind gust: a warning arrow, then streaks blowing across.
    const g = state.gust;
    if (g) {
      const a = Math.atan2(g.dy * SQUASH, g.dx);
      if (g.warn > 0) {
        ctx.save();
        ctx.translate(W / 2, 110);
        ctx.rotate(a);
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(clock * 12);
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-50, -12); ctx.lineTo(20, -12); ctx.lineTo(20, -28); ctx.lineTo(56, 0); ctx.lineTo(20, 28); ctx.lineTo(20, 12); ctx.lineTo(-50, 12);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
        ctx.globalAlpha = 1;
      } else {
        ctx.strokeStyle = 'rgba(255, 248, 220, 0.6)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 30; i++) {
          const along = ((rand(i) * 1400 + clock * 700) % 1400) - 700, across = (rand(i + 99) - 0.5) * 900;
          const x = W / 2 + Math.cos(a) * along - Math.sin(a) * across, y = H / 2 + Math.sin(a) * along + Math.cos(a) * across;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(a) * 60, y - Math.sin(a) * 60); ctx.stroke();
        }
      }
    }
  }

  // ---------- the scoreboard corner for each mode ----------
  function hud(state) {
    const { mode, fighters } = state;
    const box = (lines, title) => {
      ctx.fillStyle = 'rgba(20, 16, 30, 0.72)';
      ctx.beginPath();
      ctx.roundRect(12, 12, 250, 34 + lines.length * 24, 12);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.font = '800 17px system-ui, sans-serif';
      ctx.fillStyle = '#fff3bf';
      ctx.fillText(title, 24, 36);
      ctx.font = '700 16px system-ui, sans-serif';
      lines.forEach(([color, name, value], i) => {
        ctx.fillStyle = color;
        ctx.fillText(name.slice(0, 16), 24, 60 + i * 24);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'right';
        ctx.fillText(value, 250, 60 + i * 24);
        ctx.textAlign = 'left';
      });
    };
    if (mode === 'hill') {
      const list = [...fighters].sort((a, b) => b.hillTime - a.hillTime);
      box(list.map((f) => [f.color, `${f.onHill && f.alive ? '👑 ' : ''}${f.name}`, `${f.hillTime.toFixed(1)} s`]), '👑 Time on the hill');
      outlined(`${Math.max(0, Math.ceil(HILL.secs - state.time))}s`, W - 50, H - 20, 30, '#fff');
    } else if (mode === 'race') {
      const N = state.layout.track.pts.length;
      const score = (f) => (f.finished ? 1e6 - f.finishOrder : f.done);
      const list = [...fighters].sort((a, b) => score(b) - score(a));
      box(list.map((f) => [f.color, f.name, f.finished ? `🏁 #${f.finishOrder}` : `Lap ${Math.min(RACE.laps, Math.floor(f.done / N) + 1)}/${RACE.laps}`]), '🏁 Race');
      outlined(state.endAt !== null ? `${Math.max(0, Math.ceil(state.endAt - state.time))}s left` : `${Math.floor(state.time)}s`, W - 70, H - 20, 26, '#fff');
    } else if (mode === 'boss') {
      const list = [...fighters].sort((a, b) => b.damageDealt - a.damageDealt);
      box(list.map((f) => [f.color, `${state.boss?.target === f.id ? '😤 ' : ''}${f.name}`, `${Math.round(f.damageDealt)}`]), '👹 Damage to the boss');
      const b = state.boss;
      b.bodies.forEach((body, i) => {
        const x = W / 2 - 230 + i * 118, y = 16;
        ctx.fillStyle = 'rgba(20, 16, 30, 0.72)';
        ctx.beginPath(); ctx.roundRect(x, y, 110, 34, 8); ctx.fill();
        ctx.font = '18px system-ui';
        ctx.textAlign = 'left';
        ctx.fillText(ANIMALS[b.segments[i].body].icon, x + 6, y + 24);
        ctx.fillStyle = '#3b3155';
        ctx.fillRect(x + 32, y + 12, 70, 12);
        ctx.fillStyle = body.hp > 0 ? '#ff6b6b' : '#555';
        ctx.fillRect(x + 32, y + 12, 70 * Math.max(0, body.hp / body.max), 12);
      });
      outlined(`${Math.max(0, Math.ceil(BOSS.secs - state.time))}s`, W - 50, H - 20, 30, '#fff');
    } else if (mode === 'team') {
      const teams = Object.entries(TEAMS).map(([id, t]) => [t.color, `${t.icon} ${t.name}`, `${fighters.filter((f) => f.team === id && f.alive).length} left`]);
      box(teams, '🧪 Team Battle');
      outlined(`${Math.floor(state.time)}s`, W - 50, H - 20, 24, '#fff');
    } else outlined(`${Math.floor(state.time)}s`, W - 50, H - 20, 24, '#fff');
  }

  return {
    reset() { floats = []; pieces = []; fx = []; caption = ''; captionFor = 0; },
    say,
    draw(state, events, dt) {
      clock += dt;
      clockTime = state.time;
      handle(events, state);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const L = state.layout;
      ground(state);

      // Back to front: blockers, bushes, monsters and the boss sorted by how far down the screen they stand.
      const things = [];
      for (const f of L.features) {
        if (f.gone) continue;
        if (['rock', 'cactus', 'tree', 'palm', 'peak'].includes(f.kind)) {
          const y = f.pts ? Math.max(...f.pts.map((p) => p[1])) - f.w / 2 : f.y;
          things.push([y, () => blocker(f, L)]);
        } else if (f.kind === 'bush') things.push([f.y + f.r * 0.4, () => blocker(f, L)]);
      }
      const alive = state.fighters.filter((f) => f.alive);
      for (const f of alive) things.push([f.y + (f.up ? 6 : 0), () => monster(f, state.mode)]);
      if (state.boss) things.push([state.boss.y, () => boss(state.boss)]);
      things.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
      effects(state, dt);
      alive.forEach(label);

      pieces = pieces.filter((p) => (p.age += dt) < 1.4);
      for (const p of pieces) {
        p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spin * p.age);
        ctx.drawImage(p.sprite, p.sx, p.sy, p.pw, p.ph, -p.pw * K / 2, -p.ph * K / 2, p.pw * K, p.ph * K);
        ctx.restore();
      }

      floats = floats.filter((t) => (t.age += dt) < 0.9);
      for (const t of floats) outlined(t.text, t.x, t.y - t.age * 45, t.size, t.color);

      hud(state);
      captionFor -= dt;
      if (captionFor > 0) outlined(caption, W / 2, state.mode === 'boss' ? 92 : 52, 32, '#fff3bf');
    },
  };
}

// ---------- the boss: four monsters fused into a cross ----------
// segments: 4 × { head, body, legs } (right, front, left, back). broken: which bodies are broken.
// Drawn around (x, y) on a 2D context; the back segment is behind, the front one in front.
export function drawBoss(ctx, segments, broken, x, y, { clock = 0, moving = false, flash = 0, lunges = [0, 0, 0, 0], k = BOSS_K } = {}) {
  const spots = [
    { i: 3, dx: 0, dy: -40, facing: 1, scale: 0.85 },  // back
    { i: 2, dx: -82, dy: -6, facing: -1, scale: 1 },   // left
    { i: 0, dx: 82, dy: -6, facing: 1, scale: 1 },     // right
    { i: 1, dx: 0, dy: 26, facing: -1, scale: 1.05 },  // front
  ];
  // A lumpy flesh blob joins the four bodies in the middle.
  ctx.beginPath();
  ctx.ellipse(x, y - 56 * k, 92 * k, 50 * k, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#c77dba';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(i) * 40 * k, y - 52 * k + Math.sin(i * 2) * 22 * k, 6 * k, 4 * k, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#a5579a';
    ctx.fill();
  }
  for (const s of spots) {
    const seg = segments[s.i];
    const dead = broken[s.i];
    const frame = moving && Math.floor(clock * 6 + s.i) % 2 ? 1 : 0;
    const sprite = monsterSprite(dead ? { ...seg, head: null } : seg, frame);
    const kk = K * k * s.scale * 1.25;
    const bob = moving ? Math.abs(Math.sin(clock * 8 + s.i)) * 4 : 0;
    ctx.save();
    ctx.translate(x + s.dx * k + s.facing * (lunges[s.i] ?? 0) * 70, y + s.dy * k - bob);
    if (dead) ctx.rotate(s.facing * 0.12);
    ctx.scale(s.facing, 1);
    if (dead) ctx.filter = 'grayscale(1) brightness(0.8)';
    else if (flash > 0) ctx.filter = 'brightness(1.6)';
    ctx.drawImage(sprite, 0, 0, SPRITE_W, SPRITE_GROUND, -LAYOUT_CENTER * kk, -SPRITE_GROUND * kk, SPRITE_W * kk, SPRITE_GROUND * kk);
    ctx.restore();
    if (dead) {
      ctx.font = `${Math.round(26 * k)}px system-ui`;
      ctx.textAlign = 'center';
      ctx.fillText('💫', x + s.dx * k + s.facing * 40 * k, y + s.dy * k - 90 * k);
    }
  }
}

// The boss on its own canvas (reveal screen, concept page).
export function paintBoss(canvas, segments, broken = [false, false, false, false]) {
  canvas.width = 500;
  canvas.height = 280;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  drawBoss(ctx, segments, broken, 250, 245, { k: 1 });
}
