// ARENA TV drawing: the Lava Pit, the monsters, hit numbers, pop pieces and the host's captions.
import { monsterSprite, SPRITE_W, SPRITE_H, LAYOUT_CENTER } from './sprites.js';

const W = 1152, H = 648;
const S = 3;           // screen pixels per arena pixel
const SQUASH = 0.55;   // floor seen from above at an angle
const CX = W / 2, CY = 370;

const screenX = (x) => CX + x * S;
const screenY = (y) => CY + y * S * SQUASH;

export function createRenderer(canvas) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  let floats = [], pieces = [], caption = '', captionFor = 0, clock = 0;

  function say(text, secs = 2.6) { caption = text; captionFor = secs; }

  function float(f, text, color, size = 22) {
    floats.push({ x: screenX(f.x) + (Math.random() - 0.5) * 30, y: screenY(f.y) - 70, text, color, size, age: 0 });
  }

  // The monster bursts into rubbery chunks of itself.
  function pop(f) {
    const sprite = monsterSprite(f);
    const n = 4, pw = SPRITE_W / n, ph = SPRITE_H / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        pieces.push({
          sprite, sx: i * pw, sy: j * ph, pw, ph,
          x: screenX(f.x) + (i - n / 2) * pw * S, y: screenY(f.y) - (n - j) * ph * S,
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

  function lavaAndFloor(radius) {
    ctx.fillStyle = '#b8320f';
    ctx.fillRect(0, 0, W, H);
    // Bubbling blobs in fixed spots.
    for (let i = 0; i < 90; i++) {
      const x = (i * 197) % W, y = (i * 131) % H;
      const p = (Math.sin(clock * 1.5 + i) + 1) / 2;
      ctx.fillStyle = i % 3 ? '#e8590c' : '#ffa62b';
      const r = Math.round(3 + p * 7) * S;
      ctx.fillRect(x - r / 2, y - r / 4, r, r / 2);
    }
    if (radius <= 0) return;
    const rx = (radius + 6) * S, ry = (radius + 6) * S * SQUASH;
    const ellipse = (x, y, a, b, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    ellipse(CX, CY + 24, rx + 4, ry + 4, '#2b1a17');
    ellipse(CX, CY, rx, ry, '#ffd43b');
    ellipse(CX, CY, rx - 6, ry - 6, '#6b5a57');
    ellipse(CX, CY, rx * 0.72, ry * 0.72, '#75635f');
    ellipse(CX, CY, rx * 0.35, ry * 0.35, '#806d68');
  }

  function monster(f) {
    const x = screenX(f.x), y = screenY(f.y);
    const frame = f.moving && Math.floor(clock * 8 + f.maxHp) % 2 ? 1 : 0;
    const bob = f.moving ? Math.abs(Math.sin(clock * 12 + f.maxHp)) * 5 : 0;
    const sink = f.inLava ? 16 : 0;
    const w = SPRITE_W * S, h = SPRITE_H * S - sink;

    ctx.strokeStyle = f.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(x, y, 34, 13, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Hiding in its shell: a green bubble.
    if (f.shellFor > 0) {
      ctx.globalAlpha = 0.3 + 0.15 * Math.sin(clock * 10);
      ctx.fillStyle = '#69db7c';
      ctx.beginPath();
      ctx.ellipse(x, y - 34, 52, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    const look = f.headlessFor > 0 ? { ...f, head: null } : f;
    ctx.save();
    ctx.translate(x + f.facing * f.lunge * 90, y - bob);
    ctx.scale(f.facing, 1);
    if (f.flash > 0) ctx.filter = 'brightness(2.2)';
    ctx.drawImage(monsterSprite(look, frame), 0, 0, SPRITE_W, h / S, -LAYOUT_CENTER * S, -SPRITE_H * S + 10 + sink, w, h);
    ctx.restore();
  }

  function label(f) {
    const x = screenX(f.x), y = screenY(f.y) - (SPRITE_H - monsterSprite(f).topRow) * S - 4;
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#14121a';
    ctx.strokeText(f.name, x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.name, x, y);
    ctx.fillStyle = '#14121a';
    ctx.fillRect(x - 27, y + 4, 54, 9);
    const part = Math.max(0, f.hp / f.maxHp);
    ctx.fillStyle = part > 0.5 ? '#51cf66' : part > 0.25 ? '#ffd43b' : '#ff6b6b';
    ctx.fillRect(x - 25, y + 6, 50 * part, 5);
  }

  function outlined(text, x, y, size, color) {
    ctx.textAlign = 'center';
    ctx.font = `900 ${size}px system-ui, sans-serif`;
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#14121a';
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
      ctx.imageSmoothingEnabled = false;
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
        ctx.drawImage(p.sprite, p.sx, p.sy, p.pw, p.ph, -p.pw * S / 2, -p.ph * S / 2, p.pw * S, p.ph * S);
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
