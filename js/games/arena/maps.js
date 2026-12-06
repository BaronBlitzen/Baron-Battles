// Biologists Arena maps: builds the layout of a map for a mode (where the lava, water, rocks, trees,
// hill and race track are) and answers "what is at this spot?". No page access: battle.js uses it as
// referee and render.js draws from the same layout.
//
// World units: the floor is centred on (0,0); x goes right, y goes down (towards the TV viewer).
// Shapes: a circle { x, y, r, ry? } (ry makes it an oval), a path { pts: [[x, y], …], w } (a thick line),
// or a jagged blob { x, y, r, blob: [radius, …] } (radii at even angles round the middle; Arctic land).
// Every map feature is a shape plus a `kind`:
//   ground (one per spot, later features win): lava, water, ice, thinice, stones, bridge, floor
// All water is deep. The map edge is an oval, or a rectangle when `edge.square` (Desert, Forest).
//   on top: sinkhole, snow, log, bush, puddle (burning lava blob)
//   blockers: rock, tree, palm (Climbing goes over or up these), cactus, peak (nobody passes)
// plus `style` for drawing only.

export const BODY_R = 8; // a monster's own size when bumping into things
const GROUND = new Set(['lava', 'water', 'ice', 'thinice', 'stones', 'bridge', 'floor']);
// The whole TV screen, for maps that use the full rectangle.
const SQUARE = { rx: 184, ry: 168, square: true };
export const BLOCKERS = new Set(['rock', 'tree', 'palm', 'cactus', 'peak']);
export const CLIMBABLE = new Set(['rock', 'tree', 'palm']);
const TAU = Math.PI * 2;

// ---------- geometry ----------
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
export function pathDist(pts, x, y, closed = false) {
  let best = Infinity;
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    best = Math.min(best, segDist(x, y, a[0], a[1], b[0], b[1]));
  }
  return best;
}
// A blob's radius in direction `a` (straight-ish lines between its corner radii).
export function blobR(f, a) {
  const n = f.blob.length;
  const i = ((a / TAU) * n % n + n) % n, i0 = Math.floor(i), t = i - i0;
  return (f.blob[i0] * (1 - t) + f.blob[(i0 + 1) % n] * t) * (f.r / f.baseR);
}
export function inside(f, x, y, pad = 0) {
  if (f.pts) return pathDist(f.pts, x, y, f.closed) < f.w / 2 + pad;
  if (f.blob) return Math.hypot(x - f.x, y - f.y) < blobR(f, Math.atan2(y - f.y, x - f.x)) + pad;
  const nx = (x - f.x) / (f.r + pad), ny = (y - f.y) / ((f.ry ?? f.r) + pad);
  return nx * nx + ny * ny < 1;
}
export const edgeK = (L, x, y) => (L.edge.square
  ? Math.max(Math.abs(x) / L.edge.rx, Math.abs(y) / L.edge.ry)
  : Math.hypot(x / L.edge.rx, y / L.edge.ry));

// What is at (x, y). `pad` grows blockers by a monster's size.
export function terrain(L, x, y, pad = BODY_R) {
  const t = { ground: L.base, groundF: null, sink: null, snow: false, log: false, bush: null, puddle: false,
    block: null, wall: false, hill: false, mesa: false, tree: null };
  if (edgeK(L, x, y) > 1) {
    if (L.outside === 'wall') { t.wall = true; t.ground = 'floor'; } else t.ground = L.outside;
  }
  for (const f of L.features) {
    if (f.gone) continue;
    const k = f.kind;
    if (BLOCKERS.has(k)) {
      if (inside(f, x, y, pad)) { t.block = f; if (k === 'tree' || k === 'palm') t.tree = f; }
      continue;
    }
    if (!inside(f, x, y)) continue;
    if (GROUND.has(k)) { t.ground = k; t.groundF = f; }
    else if (k === 'sinkhole') t.sink = f;
    else if (k === 'snow') t.snow = true;
    else if (k === 'log') t.log = true;
    else if (k === 'bush') t.bush = f;
    else if (k === 'puddle') t.puddle = true;
  }
  if (L.hill && Math.hypot(x - L.hill.x, y - L.hill.y) < L.hill.r) t.hill = true;
  if (L.mesa && Math.hypot(x - L.mesa.x, y - L.mesa.y) < L.mesa.r) t.mesa = true;
  return t;
}

// Is this spot somewhere a monster with these labels would never walk into on purpose?
export function danger(t, labels) {
  if (t.wall) return true;
  const fly = labels.has('flying');
  if (t.block && !(CLIMBABLE.has(t.block.kind) && labels.has('climbing'))) return true;
  if (fly) return false;
  if (t.ground === 'lava' && !labels.has('fireproof') && !(labels.has('leaping') && t.groundF?.w <= 12)) return true;
  if (t.puddle && !labels.has('fireproof')) return true;
  if (t.sink && !labels.has('leaping')) return true;
  return false;
}

// A good spot to stand on at the start or after a respawn: plain dry ground with nothing in the way.
export function safeSpot(L, x, y) {
  const t = terrain(L, x, y, BODY_R + 4);
  return !t.wall && !t.block && !t.sink && !t.puddle && ['floor', 'ice', 'stones', 'bridge'].includes(t.ground);
}

// ---------- layouts ----------
export function buildLayout({ map, mode, count, random = Math.random }) {
  const R = (a, b) => a + random() * (b - a);
  const arenaR = 100 + 6 * count;
  const L = {
    map, mode, features: [], base: 'floor', outside: 'wall', hill: null, mesa: null, track: null,
    routes: null, routeUnless: [], tide: 1,
    edge: mode === 'brawl' || mode === 'team' ? { rx: arenaR * 1.1, ry: arenaR * 0.95 } : { rx: 172, ry: 146 },
  };
  const add = (f) => { L.features.push(f); return f; };
  const circle = (kind, x, y, r, extra = {}) => add({ kind, x, y, r, ...extra });
  const path = (kind, pts, w, extra = {}) => add({ kind, pts, w, ...extra });

  // A random free spot between k0 and k1 of the way to the edge, `clear` away from everything else.
  function spot(k0, k1, clear = 18, avoidCenter = 0) {
    for (let i = 0; i < 80; i++) {
      let x, y;
      if (L.edge.square) {
        // Anywhere in the rectangle (corners too) between k0 and k1 of the way out.
        x = R(-1, 1) * L.edge.rx * k1; y = R(-1, 1) * L.edge.ry * k1;
        if (edgeK(L, x, y) < k0) continue;
      } else {
        const a = random() * TAU, k = R(k0, k1);
        x = Math.cos(a) * L.edge.rx * k; y = Math.sin(a) * L.edge.ry * k;
      }
      if (Math.hypot(x, y) < avoidCenter) continue;
      if (L.features.some((f) => !f.big && inside(f, x, y, clear))) continue;
      if (L.hill && Math.hypot(x - L.hill.x, y - L.hill.y) < L.hill.r + clear) continue;
      if (L.mesa && Math.hypot(x - L.mesa.x, y - L.mesa.y) < L.mesa.r + clear) continue;
      if (L.track && pathDist(L.track.pts, x, y, true) < L.track.width / 2 + clear) continue;
      return [x, y];
    }
    return null;
  }
  const several = (n, k0, k1, clear, make, avoidCenter = 0) => {
    for (let i = 0; i < n; i++) { const p = spot(k0, k1, clear, avoidCenter); if (p) make(p[0], p[1]); }
  };
  // A short wiggly line (lava cracks, rock walls, logs).
  function line(x, y, len, bends = 1, jitter = 0.6) {
    const pts = [[x, y]];
    let a = random() * TAU;
    const step = len / (bends + 1);
    for (let i = 0; i <= bends; i++) {
      a += R(-jitter, jitter);
      const [px, py] = pts[pts.length - 1];
      pts.push([px + Math.cos(a) * step, py + Math.sin(a) * step]);
    }
    return pts;
  }

  // Race track: a loop of 24 checkpoints starting at the bottom middle, going round clockwise on the TV.
  function track(rx, ry, wobble = () => 0, width = 44) {
    const pts = [];
    for (let i = 0; i < 24; i++) {
      const a = Math.PI / 2 + (i / 24) * TAU;
      const k = 1 + wobble(a);
      pts.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k]);
    }
    L.track = { pts, width, gates: {} };
    L.edge = {
      rx: Math.max(...pts.map((p) => Math.abs(p[0]))) + width / 2 + 10,
      ry: Math.max(...pts.map((p) => Math.abs(p[1]))) + width / 2 + 8,
    };
    return pts;
  }
  const trackPath = (kind, w, extra = {}) => path(kind, L.track.pts, w, { closed: true, ...extra });

  // Race obstacles. No shortcuts: everyone runs the same track, and each obstacle suits some legs better.
  // at(i, along, side): a spot near checkpoint i, `along` units forward, `side` -1..1 across the track.
  function at(i, along = 0, side = 0) {
    const pts = L.track.pts, n = pts.length;
    const p = pts[i], q = pts[(i + 1) % n], o = pts[(i - 1 + n) % n];
    const len = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1;
    const tx = (q[0] - o[0]) / len, ty = (q[1] - o[1]) / len;
    const half = L.track.width / 2;
    return [p[0] + tx * along - ty * side * half, p[1] + ty * along + tx * side * half];
  }
  // A band right across the track (from side `a` to side `b`), `w` thick.
  const across = (i, kind, w, extra = {}, along = 0, a = -1.6, b = 1.6) =>
    path(kind, [at(i, along, a), at(i, along, b)], w, extra);
  // The safe lane through obstacle i, at `side` (stepping stones, the gap in a wall). Racers aim for it
  // unless one of their labels in `unless` lets them go straight.
  const gate = (i, side, unless) => { L.track.gates[i] = { before: at(i, -22, side), after: at(i, 22, side), unless }; };
  const pickSide = () => (random() < 0.5 ? -1 : 1);
  // One obstacle at each of these checkpoints (not near the start line), picked from `kinds` so they vary.
  function obstacles(kinds, slots = [4, 8, 12, 16, 20]) {
    const bag = [];
    for (const i of slots) {
      if (!bag.length) bag.push(...kinds.slice().sort(() => random() - 0.5));
      kinds.length && bag.pop()(i, pickSide());
    }
  }

  // ---------- 🌋 Lava ----------
  if (map === 'lava') {
    L.outside = 'lava';
    // A round rock platform with lava all around it.
    if (mode !== 'race') L.edge = mode === 'brawl' || mode === 'team' ? { rx: arenaR, ry: arenaR } : { rx: 140, ry: 140 };
    if (mode === 'race') {
      track(150, 116);
      circle('lava', 0, 0, 400, { big: true });
      trackPath('floor', L.track.width + 22, { style: 'track' });
      circle('peak', 0, 0, 34, { style: 'volcano' });
      obstacles([
        // A narrow lava crack: Leaping hops it, Fireproof walks through, everyone else takes the stones.
        (i, s) => {
          across(i, 'lava', 10, { style: 'crack' });
          path('stones', [at(i, -12, s * 0.5), at(i, 12, s * 0.5)], 20);
          gate(i, s * 0.5, ['fireproof', 'flying', 'leaping']);
        },
        // A wide lava stream: only Fireproof (and Flying) go straight; Leaping is quick on the stones.
        (i, s) => {
          across(i, 'lava', 24);
          path('stones', [at(i, -18, s * 0.5), at(i, 18, s * 0.5)], 20);
          gate(i, s * 0.5, ['fireproof', 'flying']);
        },
        // A big obsidian boulder on one side: Climbing goes straight over, everyone else squeezes past.
        (i, s) => { circle('rock', ...at(i, 0, s * 0.6), 12, { style: 'obsidian' }); gate(i, -s * 0.62, ['climbing']); },
      ]);
      L.volcano = { x: 0, y: 0 };
    } else if (mode === 'hill') {
      circle('lava', 0, 0, 76, { style: 'lake' });
      circle('floor', 0, 0, 34, { style: 'island' });
      L.routes = [];
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
        path('stones', [[c * 26, s * 26], [c * 84, s * 84]], 16);
        L.routes.push([[c * 104, s * 104], [c * 70, s * 70], [c * 40, s * 40], [c * 12, s * 12]]);
      }
      L.routeUnless = ['fireproof', 'flying'];
      L.hill = { x: 0, y: 0, r: 27 };
      several(2, 0.7, 0.88, 20, (x, y) => circle('rock', x, y, R(10, 13), { style: 'obsidian' }));
      L.volcano = { x: 0, y: -L.edge.ry - 20 };
    } else {
      const n = mode === 'boss' ? 2 : 2 + Math.floor(random() * 2);
      several(n, 0.25, 0.65, 16, (x, y) => path('lava', line(x, y, R(40, 60), 2), 9, { style: 'crack' }));
      several(mode === 'boss' ? 1 : 2, 0.35, 0.75, 18, (x, y) => circle('rock', x, y, R(10, 13), { style: 'obsidian' }));
      L.volcano = { x: 0, y: -L.edge.ry - 20 };
    }
    L.eruptions = true;
  }

  // ---------- 🏜️ Desert ----------
  if (map === 'desert') {
    L.outside = 'wall';
    L.gusts = true;
    L.heat = true;
    // The whole screen is sand, walled in by the canyon.
    if (mode === 'race') {
      track(150, 114, (a) => 0.08 * Math.sin(2 * a));
      L.edge = { ...SQUARE };
      circle('peak', 0, 0, 44, { style: 'canyon' });
      obstacles([
        // Sinkholes in a zigzag: Leaping hops over them, everyone else weaves round.
        (i, s) => { circle('sinkhole', ...at(i, -14, s * 0.45), 14); circle('sinkhole', ...at(i, 16, -s * 0.45), 14); },
        // A rock wall most of the way across: Climbing goes over, everyone else squeezes through the gap.
        (i, s) => { across(i, 'rock', 12, { style: 'desert' }, 0, s * 1.3, s * 0.25); gate(i, -s * 0.62, ['climbing']); },
        // Cacti: nobody goes through; a slalom for everyone.
        (i, s) => { circle('cactus', ...at(i, -14, s * 0.5), 7); circle('cactus', ...at(i, 0, -s * 0.3), 7); circle('cactus', ...at(i, 16, s * 0.4), 7); },
      ]);
      several(6, 0.3, 0.97, 14, (x, y) => circle('cactus', x, y, 7));
    } else if (mode === 'hill') {
      L.edge = { ...SQUARE };
      L.mesa = { x: 0, y: 0, r: 60, ramps: [0, Math.PI] };
      L.hill = { x: 0, y: 0, r: 28 };
      L.routes = [[[112, 0], [80, 0], [40, 0], [10, 0]], [[-112, 0], [-80, 0], [-40, 0], [-10, 0]]];
      L.routeUnless = ['climbing', 'flying'];
      several(6, 0.45, 0.92, 16, (x, y) => circle('cactus', x, y, 7));
      several(3, 0.45, 0.88, 22, (x, y) => circle('sinkhole', x, y, R(15, 18)));
      several(2, 0.5, 0.88, 20, (x, y) => path('rock', line(x, y, 36), 13, { style: 'desert' }));
    } else {
      L.edge = { ...SQUARE };
      several(mode === 'boss' ? 4 : 6, 0.2, 0.92, 16, (x, y) => circle('cactus', x, y, 7));
      several(mode === 'boss' ? 2 : 3, 0.25, 0.85, 20, (x, y) => path('rock', line(x, y, R(34, 46)), 13, { style: 'desert' }));
      several(mode === 'boss' ? 4 : 3 + Math.floor(random() * 3), 0.2, 0.85, 22, (x, y) => circle('sinkhole', x, y, R(15, 19)));
    }
  }

  // ---------- ❄️ Arctic ----------
  if (map === 'arctic') {
    L.outside = 'water';
    L.cold = true;
    if (mode === 'race') {
      track(150, 114, (a) => 0.05 * Math.sin(3 * a));
      const W = L.track.width;
      circle('water', 0, 0, 400, { big: true, style: 'ocean' });
      circle('ice', 0, 0, 150 - W / 2 - 2, { ry: 114 - W / 2 - 2, big: true, style: 'lake' });
      trackPath('floor', W + 4, { style: 'track' });
      L.freezing = true;
      obstacles([
        // A snowdrift across the track: Leaping and Flying go over, everyone else ploughs through slowly.
        (i) => circle('snow', ...at(i), 30, { ry: 22 }),
        // Thin ice: heavy monsters crack through into freezing water (Swimming doesn't mind).
        (i) => circle('thinice', ...at(i), 26, { ry: 22 }),
        // A slippery ice patch: bumps send you sliding; Goat legs grip, Penguins zoom.
        (i) => circle('ice', ...at(i), 32, { ry: 24 }),
        // A crack of freezing water right across: Swimming is fine, everyone else wades and gets cold.
        (i) => across(i, 'water', 12, { style: 'crack' }),
        // An ice cliff most of the way across: Climbing goes over.
        (i, s) => { across(i, 'rock', 12, { style: 'ice' }, 0, s * 1.3, s * 0.25); gate(i, -s * 0.62, ['climbing']); },
      ]);
    } else {
      // 1–3 jagged chunks of land close together, in freezing water.
      L.base = 'water';
      L.freezing = true;
      L.edge = { rx: 184, ry: 168 };
      const brawl = mode === 'brawl' || mode === 'team';
      const mainR = mode === 'boss' ? 100 : mode === 'hill' ? 66 : Math.min(96, 56 + count * 5);
      const masses = [];
      const mass = (x, y, r) => {
        const n = 13 + Math.floor(random() * 5);
        const blob = Array.from({ length: n }, (_, i) => r * (i % 2 ? R(0.8, 0.95) : R(0.95, 1.12)));
        const f = circle('floor', x, y, r, { blob, baseR: r, style: 'floe', island: true });
        masses.push(f);
        return f;
      };
      const main = mass(R(-12, 12), R(-8, 8), mainR);
      const extra = mode === 'boss' ? Math.floor(random() * 2) : Math.floor(random() * 3);
      for (let n = 0; n < extra; n++) {
        for (let tries = 0; tries < 60; tries++) {
          const r = R(34, 50), a = random() * TAU, d = mainR + r + R(12, 26);
          const x = main.x + Math.cos(a) * d, y = main.y + Math.sin(a) * d * 0.9;
          if (Math.abs(x) + r > 178 || Math.abs(y) + r > 160) continue;
          if (masses.some((o) => Math.hypot(o.x - x, o.y - y) < o.r * 1.12 + r * 1.12 + 10)) continue;
          mass(x, y, r);
          break;
        }
      }
      L.islands = masses;
      // A random spot well inside the land, away from other features.
      const onLand = (margin, clear, avoidCenter = 0) => {
        for (let i = 0; i < 80; i++) {
          const m = masses[Math.floor(random() * masses.length)];
          const a = random() * TAU, d = Math.sqrt(random()) * Math.max(0, m.r * 0.8 - margin);
          const x = m.x + Math.cos(a) * d, y = m.y + Math.sin(a) * d;
          if (Math.hypot(x - main.x, y - main.y) < avoidCenter) continue;
          if (L.features.some((f) => !f.island && inside(f, x, y, clear))) continue;
          if (L.hill && Math.hypot(x - L.hill.x, y - L.hill.y) < L.hill.r + clear) continue;
          return [x, y];
        }
        return null;
      };
      const some = (n, margin, clear, make, avoidCenter) => {
        for (let i = 0; i < n; i++) { const p = onLand(margin, clear, avoidCenter); if (p) make(p[0], p[1]); }
      };
      if (mode === 'hill') {
        L.hill = { x: main.x, y: main.y, r: 26 };
        circle('ice', main.x, main.y, 36, { style: 'lake' });
      } else circle('ice', main.x, main.y, mainR * 0.5, { style: 'lake' });
      if (brawl) circle('thinice', main.x, main.y, mainR * 0.22);
      const avoid = mode === 'boss' ? 0 : mainR * 0.55;
      some(brawl ? 1 : 0, 14, 14, (x, y) => circle('thinice', x, y, R(14, 18)), avoid);
      some(mode === 'boss' ? 2 : 3, 12, 14, (x, y) => circle('snow', x, y, R(13, 17), { ry: R(9, 12) }), avoid);
      some(2, 16, 16, (x, y) => path('rock', line(x, y, 30), 12, { style: 'ice' }), avoid);
      if (mode !== 'boss') some(1, 18, 16, (x, y) => path('water', line(x, y, 34, 2), 7, { style: 'crack' }), avoid);
    }
  }

  // ---------- 🌲 Forest ----------
  if (map === 'forest') {
    L.outside = 'wall';
    if (mode !== 'race') L.edge = { ...SQUARE };
    // A wiggly stream right across the screen (sideways or up-down), `off` from the middle, with a bridge.
    const stream = (across, off) => {
      const { rx, ry } = L.edge;
      const pts = [];
      for (let i = 0; i <= 6; i++) {
        const t = -1.15 + (i / 6) * 2.3, w = off + R(-12, 12);
        pts.push(across ? [t * rx, w] : [w, t * ry]);
      }
      path('water', pts, 20, { style: 'stream' });
      const i = 2 + Math.floor(random() * 3), [a, b] = [pts[i], pts[i + 1]];
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
      path('bridge', [[mx - nx * 22, my - ny * 22], [mx + nx * 22, my + ny * 22]], 18);
    };
    const side = () => (random() < 0.5 ? -1 : 1);
    if (mode === 'race') {
      track(150, 112, (a) => 0.1 * Math.sin(3 * a + 0.5));
      L.edge = { ...SQUARE };
      const W = L.track.width;
      obstacles([
        // Two fallen logs: Leaping hops them, everyone else clambers over slowly.
        (i) => { across(i, 'log', 11, {}, -12); across(i, 'log', 11, {}, 14); },
        // A stream across the track: Swimming glides; the rest wade, or squeeze onto the narrow bridge.
        (i, s) => { across(i, 'water', 20, { style: 'stream' }, 0, -1.6, 1.6); path('bridge', [at(i, -16, s * 0.6), at(i, 16, s * 0.6)], 12); gate(i, s * 0.6, ['swimming', 'flying']); },
        // A tree on one side of the trail: Climbing goes up and over, everyone else goes round.
        (i, s) => { circle('tree', ...at(i, 0, s * 0.5), 11); gate(i, -s * 0.65, ['climbing']); },
      ]);
      const pond = circle('water', R(-30, 30), R(-15, 15), R(18, 24), { ry: R(13, 16), style: 'pond' });
      for (let x = -L.edge.rx; x <= L.edge.rx; x += 26) {
        for (let y = -L.edge.ry; y <= L.edge.ry; y += 24) {
          const px = x + R(-6, 6), py = y + R(-5, 5);
          if (edgeK(L, px, py) > 0.98) continue;
          if (pathDist(L.track.pts, px, py, true) < W / 2 + 14) continue;
          if (inside(pond, px, py, 12)) continue;
          if (inside({ x: 0, y: 0, r: 150 - W, ry: 112 - W }, px, py) || random() < 0.35) circle('tree', px, py, R(9, 12));
        }
      }
    } else {
      // The whole screen is woods: 1–2 streams and 1–3 ponds, kept away from the middle.
      const across = random() < 0.5;
      stream(across, side() * R(0.55, 0.72) * (across ? L.edge.ry : L.edge.rx));
      if (mode === 'brawl' || mode === 'team' ? random() < 0.6 : false) {
        stream(!across, side() * R(0.55, 0.72) * (across ? L.edge.rx : L.edge.ry));
      }
      if (mode === 'hill') {
        L.hill = { x: 0, y: -10, r: 30, style: 'stump' };
        for (let i = 0; i < 4; i++) {
          const a = Math.PI / 4 + i * Math.PI / 2;
          circle('tree', Math.cos(a) * 62, -10 + Math.sin(a) * 52, 11);
        }
      }
      several(mode === 'boss' ? 1 : 1 + Math.floor(random() * 3), 0.3, 0.85, 22,
        (x, y) => circle('water', x, y, R(14, 22), { ry: R(10, 15), style: 'pond' }), mode === 'boss' ? 60 : 0);
      several(mode === 'boss' ? 12 : mode === 'hill' ? 7 : 10, 0.35, 0.94, 16, (x, y) => circle('tree', x, y, R(10, 12)));
      several(mode === 'hill' ? 3 : 5, 0.25, 0.9, 18, (x, y) => circle('bush', x, y, R(15, 18), { ry: R(11, 13) }));
      several(mode === 'boss' ? 2 : 3, 0.25, 0.88, 16, (x, y) => path('log', line(x, y, 34, 0), 11));
    }
  }

  // ---------- 🏝️ Island ----------
  if (map === 'island') {
    L.base = 'water';
    L.outside = 'water';
    L.tides = true;
    const islands = [];
    const land = (x, y, r) => islands.push({ x, y, r });
    if (mode === 'race') {
      track(152, 116);
      // Island to island through deep water: Swimming is quick in the sea, everyone else wades.
      for (const i of [0, 5, 10, 14, 19]) land(...L.track.pts[i], R(46, 52));
    } else if (mode === 'hill') {
      land(-72, 22, 72);
      land(92, -24, 36);
      if (random() < 0.6) land(40, 98, 26);
      L.hill = { x: 92, y: -24, r: 24 };
    } else {
      // 2–5 islands of different sizes spread over the whole screen; the biggest has room for everyone.
      L.edge = { rx: 184, ry: 168 };
      const big = mode === 'boss' ? 100 : Math.min(88, 44 + count * 6);
      land(R(-40, 40), R(-25, 25), big);
      const extra = mode === 'boss' ? 1 + Math.floor(random() * 2) : 1 + Math.floor(random() * 4);
      for (let n = 0; n < extra; n++) {
        for (let tries = 0; tries < 150; tries++) {
          const r = R(22, 48) * (tries > 100 ? 0.7 : 1);
          const x = R(-1, 1) * (178 - r), y = R(-1, 1) * (158 - r);
          const gap = Math.min(...islands.map((o) => Math.hypot(o.x - x, o.y - y) - o.r - r));
          if (gap < 14 || gap > 70) continue; // not touching, but close enough to wade or swim across
          land(x, y, r);
          break;
        }
      }
    }
    // Deep water all around; the islands on top.
    for (const o of islands) circle('floor', o.x, o.y, o.r, { style: 'island', baseR: o.r, island: true });
    L.islands = L.features.filter((f) => f.island);
    // Palms and rocky points, never on the race track or the hill.
    const free = (x, y) => (!L.track || pathDist(L.track.pts, x, y, true) > L.track.width / 2 + 18)
      && (!L.hill || Math.hypot(x - L.hill.x, y - L.hill.y) > L.hill.r + 14);
    for (const o of islands) {
      if (o.r >= 30) {
        for (let tries = 0; tries < 10; tries++) {
          const a = random() * TAU, d = o.r * R(0.25, 0.6);
          const x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d;
          if (free(x, y)) { circle('palm', x, y, 7); break; }
        }
      }
      if (o.r >= 34 && random() < 0.7) {
        const a = random() * TAU;
        const x = o.x + Math.cos(a) * o.r * 0.82, y = o.y + Math.sin(a) * o.r * 0.82;
        if (free(x, y)) circle('rock', x, y, 9, { style: 'island' });
      }
    }
  }
  return L;
}

// ---------- start and respawn spots ----------
// Spread out on dry ground: try points round a ring first, then anywhere.
function ringSpot(L, a, k0, random) {
  for (let k = k0; k > 0.1; k -= 0.04) {
    const x = Math.cos(a) * L.edge.rx * k, y = Math.sin(a) * L.edge.ry * k;
    if (safeSpot(L, x, y)) return [x, y];
  }
  return null;
}
function anySpot(L, random, taken = []) {
  let best = null, bestD = -1;
  for (let i = 0; i < 120; i++) {
    const a = random() * TAU, k = Math.sqrt(random()) * 0.95;
    const x = Math.cos(a) * L.edge.rx * k, y = Math.sin(a) * L.edge.ry * k;
    if (!safeSpot(L, x, y)) continue;
    const d = taken.length ? Math.min(...taken.map((p) => Math.hypot(p[0] - x, p[1] - y))) : random();
    if (d > bestD) { best = [x, y]; bestD = d; }
  }
  return best ?? [0, 0];
}

export function startSpots(L, n, random = Math.random) {
  if (L.mode === 'race') {
    const [p0, p1] = L.track.pts;
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const tx = (p1[0] - p0[0]) / len, ty = (p1[1] - p0[1]) / len;
    return Array.from({ length: n }, (_, i) => {
      const row = Math.floor(i / 3), col = (i % 3) - 1;
      return [p0[0] - tx * (6 + row * 20) - ty * col * 13, p0[1] - ty * (6 + row * 20) + tx * col * 13];
    });
  }
  const k = L.mode === 'brawl' || L.mode === 'team' ? 0.7 : 0.88;
  const spots = [];
  const turn = random() * TAU;
  for (let i = 0; i < n; i++) {
    const p = L.islands ? null : ringSpot(L, turn + (i / n) * TAU, k, random);
    spots.push(p ?? anySpot(L, random, spots));
  }
  return spots;
}

// Somewhere near the edge of the map (King of the Hill and Boss Fight respawns).
export function edgeSpot(L, random = Math.random, avoid = null) {
  for (let i = 0; i < 12; i++) {
    const p = L.islands ? anySpot(L, random) : ringSpot(L, random() * TAU, 0.9, random);
    if (p && (!avoid || Math.hypot(p[0] - avoid.x, p[1] - avoid.y) > 70)) return p;
  }
  return anySpot(L, random);
}
