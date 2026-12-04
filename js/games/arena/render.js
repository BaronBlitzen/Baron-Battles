// Biologists Arena TV drawing (flat cartoon style): the Lava Pit, the monsters, hit numbers,
// pop pieces and the host's captions.
import { monsterSprite, SPRITE_W, LAYOUT_CENTER, SPRITE_GROUND } from './sprites.js';

const W = 1152, H = 648;
const S = 3;           // screen pixels per arena unit
const SQUASH = 0.55;   // floor seen from above at an angle
const CX = W / 2, CY = 370;
const K = 0.58;        // screen pixels per sprite-canvas pixel (monsters are about 160 px wide)
const INK = '#1d1b26';

const screenX = (x) => CX + x * S;
const screenY = (y) => CY + y * S * SQUASH;

// Fixed pseudo-random numbers, so decorations stay put between frames.
const rand = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

export function createRenderer(canvas) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  let floats = [], pieces = [], caption = '', captionFor = 0, clock = 0;

  function say(text, secs = 2.6) { caption = text; captionFor = secs; }

  function float(f, text, color, size = 22) {
    floats.push({ x: screenX(f.x) + (Math.random() - 0.5) * 30, y: screenY(f.y) - 80, text, color, size, age: 0 });
  }

  // The monster bursts into rubbery chunks of itself.
  function pop(f) {
    const sprite = monsterSprite(f);
    const n = 4, pw = SPRITE_W / n, ph = SPRITE_GROUND / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        pieces.push({
          sprite, sx: i * pw, sy: j * ph, pw, ph,
          x: screenX(f.x) + (i * pw + pw / 2 - LAYOUT_CENTER) * K,
          y: screenY(f.y) - (SPRITE_GROUND - j * ph - ph / 2) * K,
          vx: (i - (n - 1) / 2) * 110 + (Math.random() - 0.5) * 120,
          vy: -260 - Math.random() * 220,
          spin: (Math.random() - 0.5) * 12, age: 0,
        });
      }
    }
  }

  function handle(events, fighters) {
    const by = (id) => fighters.find((f) => f.id === id);
    for (const e of events) {
      const f = by(e.id), other = by(e.by);
      if (e.type === 'hit') float(f, `-${e.amount}`, '#fff');
      else if (e.type === 'dodge') float(f, 'MISS', '#a5d8ff', 18);
      else if (e.type === 'hold') float(f, 'GOTCHA!', '#b2f2bb');
      else if (e.type === 'kick') float(f, 'KICK!', '#ffd43b', 18);
      else if (e.type === 'miss') float(f, 'CAN\'T SEE!', '#ffa8a8', 18);
      else if (e.type === 'poke') float(f, 'EYE POKE!', '#ffa8a8', 18);
      else if (e.type === 'ram') float(f, 'RAM!', '#ffd43b', 26);
      else if (e.type === 'slam') float(f, 'SLAM!', '#ff922b', 22);
      else if (e.type === 'frenzy' && Math.random() < 0.3) float(f, 'FRENZY!', '#ff6b6b', 18);
      else if (e.type === 'shell') { float(f, 'HIDES!', '#b2f2bb', 24); say(`${f.name} hides in its shell!`); }
      else if (e.type === 'headless') { float(f, 'HEADLESS!', '#fff3bf', 26); say(`${f.name} is running around like a headless chicken!`); }
      else if (e.type === 'fastForward') say(`${'⏩'.repeat(e.speed - 1)} FAST FORWARD ×${e.speed}`, 3);
      else if (e.type === 'lava' && other) say(`${other.name} yeets ${f.name} into the lava!`);
      else if (e.type === 'ko') {
        pop(f);
        if (other) say(e.inLava ? `${f.name} is now soup, thanks to ${other.name}.` : `${other.name} pops ${f.name}!`);
        else say(`${f.name} took a lava bath.`);
      } else if (e.type === 'win') say(`${f.name} WINS!`, 999);
    }
  }

  function ellipse(x, y, a, b, fill, line = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (line) { ctx.lineWidth = line; ctx.strokeStyle = INK; ctx.stroke(); }
  }

  function lavaAndFloor(radius) {
    ctx.fillStyle = '#d9480f';
    ctx.fillRect(0, 0, W, H);
    // Slow dark swirls drifting through the lava.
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
    // Bubbles that swell and pop.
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
    if (radius <= 0) return;
    const rx = (radius + 6) * S, ry = (radius + 6) * S * SQUASH, depth = 26;
    // Glowing lava edge, then the rock platform's cliff side, then its top.
    ellipse(CX, CY + depth / 2, rx + 14, ry + 10, '#ff922b');
    ellipse(CX, CY + depth, rx, ry, '#4a3a37', 4);
    ctx.fillStyle = '#4a3a37';
    ctx.fillRect(CX - rx, CY, rx * 2, depth);
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(CX - rx, CY); ctx.lineTo(CX - rx, CY + depth);
    ctx.moveTo(CX + rx, CY); ctx.lineTo(CX + rx, CY + depth);
    ctx.stroke();
    ellipse(CX, CY, rx, ry, '#7a6763', 4);
    ellipse(CX, CY, rx * 0.66, ry * 0.66, '#857170');
    // Pebbles and little cracks, placed as fractions of the platform so they shrink with it.
    ctx.lineJoin = 'round';
    for (let i = 0; i < 26; i++) {
      const a = rand(i + 500) * Math.PI * 2, d = 0.15 + rand(i + 600) * 0.75;
      const x = CX + Math.cos(a) * rx * d, y = CY + Math.sin(a) * ry * d;
      if (i % 4 === 0) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#5e4d4a';
        ctx.beginPath();
        ctx.moveTo(x - 16, y - 4); ctx.lineTo(x - 4, y + 3); ctx.lineTo(x + 6, y - 3); ctx.lineTo(x + 16, y + 4);
        ctx.stroke();
      } else ellipse(x, y, 5 + rand(i + 700) * 4, 3 + rand(i + 700) * 2, '#6b5a57');
    }
  }

  function monster(f) {
    const x = screenX(f.x), y = screenY(f.y);
    const frame = f.moving && Math.floor(clock * 8 + f.maxHp) % 2 ? 1 : 0;
    const bob = f.moving ? Math.abs(Math.sin(clock * 12 + f.maxHp)) * 5 : (Math.sin(clock * 3 + f.maxHp) + 1) * 1.2;
    const sink = f.inLava ? 34 : 0; // sprite-canvas pixels hidden under the lava

    // Shadow and the player's color ring.
    ellipse(x, y, 40, 14, 'rgba(20, 10, 10, 0.28)');
    ctx.strokeStyle = f.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(x, y, 42, 15, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Hiding in its shell: a green bubble.
    if (f.shellFor > 0) {
      ctx.globalAlpha = 0.3 + 0.15 * Math.sin(clock * 10);
      ellipse(x, y - 40, 62, 58, '#69db7c');
      ctx.globalAlpha = 1;
    }

    const look = f.headlessFor > 0 ? { ...f, head: null } : f;
    const squash = f.flash > 0 ? 1 + f.flash * 1.2 : 1; // when hit: squish wide and short for a moment
    const src = SPRITE_GROUND - sink;
    ctx.save();
    ctx.translate(x + f.facing * f.lunge * 90, y - bob);
    ctx.scale(f.facing * squash, 1 / squash);
    if (f.flash > 0) ctx.filter = 'brightness(1.8)';
    ctx.drawImage(monsterSprite(look, frame), 0, 0, SPRITE_W, src, -LAYOUT_CENTER * K, -src * K, SPRITE_W * K, src * K);
    ctx.restore();

    if (f.inLava) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffa62b';
      ctx.beginPath();
      ctx.ellipse(x, y, 44 + Math.sin(clock * 8) * 4, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function label(f) {
    const x = screenX(f.x), y = screenY(f.y) - (SPRITE_GROUND - monsterSprite(f).topRow) * K - 12;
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

  function outlined(text, x, y, size, color) {
    ctx.textAlign = 'center';
    ctx.font = `900 ${size}px system-ui, sans-serif`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  return {
    reset() { floats = []; pieces = []; caption = ''; captionFor = 0; },
    say,
    draw(state, events, dt) {
      clock += dt;
      handle(events, state.fighters);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      lavaAndFloor(state.radius);

      const alive = state.fighters.filter((f) => f.alive).sort((a, b) => a.y - b.y);
      alive.forEach(monster);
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

      captionFor -= dt;
      if (captionFor > 0) outlined(caption, W / 2, 52, 34, '#fff3bf');
      outlined(`${Math.floor(state.time)}s`, W - 50, H - 20, 24, '#fff');
    },
  };
}
