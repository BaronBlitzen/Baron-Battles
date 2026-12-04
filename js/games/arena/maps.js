// Biologists Arena maps: builds the layout of a map for a mode (where the lava, water, rocks, trees,
// hill and race track are) and answers "what is at this spot?". No page access: battle.js uses it as
// referee and render.js draws from the same layout.
//
// World units: the floor is centred on (0,0); x goes right, y goes down (towards the TV viewer).
// Shapes: a circle { x, y, r, ry? } (ry makes it an oval) or a path { pts: [[x, y], …], w } (a thick line).
// Every map feature is a shape plus a `kind`:
//   ground (one per spot, later features win): lava, water, shallow, ice, thinice, stones, bridge, floor
//   on top: sinkhole, snow, log, bush, puddle (burning lava blob)
//   blockers: rock, tree, palm (Climbing goes over or up these), cactus, peak (nobody passes)
// plus `style` for drawing only.

export const BODY_R = 8; // a monster's own size when bumping into things
const GROUND = new Set(['lava', 'water', 'shallow', 'ice', 'thinice', 'stones', 'bridge', 'floor']);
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
export function inside(f, x, y, pad = 0) {
  if (f.pts) return pathDist(f.pts, x, y, f.closed) < f.w / 2 + pad;
  const nx = (x - f.x) / (f.r + pad), ny = (y - f.y) / ((f.ry ?? f.r) + pad);
  return nx * nx + ny * ny < 1;
}
export const edgeK = (L, x, y) => Math.hypot(x / L.edge.rx, y / L.edge.ry);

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
  return !t.wall && !t.block && !t.sink && !t.puddle && ['floor', 'ice', 'stones', 'bridge', 'shallow'].includes(t.ground);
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
      const a = random() * TAU, k = R(k0, k1);
      const x = Math.cos(a) * L.edge.rx * k, y = Math.sin(a) * L.edge.ry * k;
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
    L.track = { pts, width, shortcuts: [] };
    L.edge = {
      rx: Math.max(...pts.map((p) => Math.abs(p[0]))) + width / 2 + 10,
      ry: Math.max(...pts.map((p) => Math.abs(p[1]))) + width / 2 + 8,
    };
    return pts;
  }
  // A shortcut from checkpoint `from` to `to`, straight across. `need`: labels that may use it
  // ('light' = weight under 3). Returns the points along it.
  function shortcut(from, to, need, name) {
    const [a, b] = [L.track.pts[from], L.track.pts[to]];
    const pts = [0.2, 0.4, 0.6, 0.8].map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    L.track.shortcuts.push({ from, to, pts, need, name });
    return [a, ...pts, b];
  }
  const trim = (pts, k = 0.18) => {
    const [a, b] = [pts[0], pts[pts.length - 1]];
    return [[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], [b[0] - (b[0] - a[0]) * k, b[1] - (b[1] - a[1]) * k]];
  };
  const trackPath = (kind, w, extra = {}) => path(kind, L.track.pts, w, { closed: true, ...extra });

  // ---------- 🌋 Lava ----------
  if (map === 'lava') {
    L.outside = 'lava';
    if (mode === 'race') {
      track(150, 116);
      circle('lava', 0, 0, 400, { big: true });
      trackPath('floor', L.track.width + 4, { style: 'track' });
      circle('peak', 0, 0, 34, { style: 'volcano' });
      path('stones', trim(shortcut(9, 15, ['fireproof', 'flying', 'leaping'], 'the lava stream'), 0.05), 14);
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
    if (mode === 'race') {
      track(150, 114, (a) => 0.08 * Math.sin(2 * a));
      circle('peak', 0, 0, 44, { style: 'canyon' });
      path('rock', trim(shortcut(3, 9, ['climbing'], 'over the rock wall'), 0.25), 22, { style: 'desert' });
      const field = shortcut(15, 21, ['leaping', 'flying'], 'the sinkhole field');
      for (const [x, y] of field.slice(1, -1).filter((_, i) => i % 2 === 0)) circle('sinkhole', x, y, 13);
      several(3, 0.3, 0.95, 14, (x, y) => circle('cactus', x, y, 7));
    } else if (mode === 'hill') {
      L.mesa = { x: 0, y: 0, r: 60, ramps: [0, Math.PI] };
      L.hill = { x: 0, y: 0, r: 28 };
      L.routes = [[[112, 0], [80, 0], [40, 0], [10, 0]], [[-112, 0], [-80, 0], [-40, 0], [-10, 0]]];
      L.routeUnless = ['climbing', 'flying'];
      several(3, 0.55, 0.9, 16, (x, y) => circle('cactus', x, y, 7));
      several(2, 0.55, 0.85, 22, (x, y) => circle('sinkhole', x, y, R(15, 18)));
      several(1, 0.6, 0.85, 20, (x, y) => path('rock', line(x, y, 36), 13, { style: 'desert' }));
    } else {
      several(mode === 'boss' ? 2 : 3, 0.3, 0.85, 16, (x, y) => circle('cactus', x, y, 7));
      several(mode === 'boss' ? 1 : 2, 0.35, 0.8, 20, (x, y) => path('rock', line(x, y, R(34, 46)), 13, { style: 'desert' }));
      several(mode === 'boss' ? 3 : 2 + Math.floor(random() * 2), 0.25, 0.8, 22, (x, y) => circle('sinkhole', x, y, R(15, 19)));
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
      circle('thinice', 0, -52, 70, { ry: 24 });
      shortcut(8, 16, ['flying', 'swimming', 'light'], 'across the thin ice');
      path('rock', trim(shortcut(1, 7, ['climbing'], 'over the ice cliff'), 0.25), 18, { style: 'ice' });
    } else {
      const lake = mode === 'hill' ? 62 : mode === 'boss' ? 112 : L.edge.ry * 0.48;
      circle('ice', 0, 0, lake, { style: 'lake', big: mode === 'boss' });
      if (mode === 'hill') L.hill = { x: 0, y: 0, r: 28 };
      else if (mode !== 'boss') circle('thinice', 0, 0, lake * 0.42);
      const avoid = mode === 'boss' ? 0 : lake + 14;
      several(mode === 'boss' ? 2 : 3, 0.3, 0.88, 16, (x, y) => circle('snow', x, y, R(14, 18), { ry: R(9, 12) }), avoid);
      several(2, 0.35, 0.85, 18, (x, y) => path('rock', line(x, y, 34), 13, { style: 'ice' }), avoid);
      several(mode === 'hill' ? 2 : 1, 0.35, 0.85, 18, (x, y) => circle('water', x, y, R(11, 14), { style: 'pond' }), avoid);
      if (mode !== 'boss') several(1, 0.35, 0.8, 16, (x, y) => path('water', line(x, y, 40, 2), 7, { style: 'crack' }), avoid);
      if (mode === 'hill') several(1, 0.6, 0.85, 18, (x, y) => circle('thinice', x, y, 18));
    }
  }

  // ---------- 🌲 Forest ----------
  if (map === 'forest') {
    L.outside = 'wall';
    const stream = () => {
      const { rx, ry } = L.edge;
      const y0 = ry * 0.62;
      const pts = [[-rx * 1.2, y0], [-rx * 0.4, y0 + ry * 0.1], [rx * 0.3, y0 + ry * 0.02], [rx * 1.2, y0 + ry * 0.12]];
      path('water', pts, 20, { style: 'stream' });
      const x = R(-0.3, 0.3) * rx;
      const y = y0 + ry * 0.06;
      path('bridge', [[x, y - 22], [x, y + 22]], 18);
    };
    if (mode === 'race') {
      track(150, 112, (a) => 0.1 * Math.sin(3 * a + 0.5));
      const W = L.track.width;
      const water = shortcut(9, 15, ['swimming', 'flying'], 'down the stream');
      path('water', water, 20, { style: 'stream' });
      const logs = shortcut(1, 7, ['leaping', 'flying'], 'over the log pile');
      path('log', trim(logs, 0.2), 24);
      for (let x = -160; x <= 160; x += 26) {
        for (let y = -130; y <= 130; y += 24) {
          const px = x + R(-6, 6), py = y + R(-5, 5);
          if (edgeK(L, px, py) > 0.98) continue;
          if (pathDist(L.track.pts, px, py, true) < W / 2 + 14) continue;
          if (pathDist(water, px, py) < 24 || pathDist(logs, px, py) < 24) continue;
          if (inside({ x: 0, y: 0, r: 150 - W, ry: 112 - W }, px, py) || random() < 0.35) circle('tree', px, py, R(9, 12));
        }
      }
    } else {
      stream();
      if (mode === 'hill') {
        L.hill = { x: 0, y: -10, r: 30, style: 'stump' };
        for (let i = 0; i < 4; i++) {
          const a = Math.PI / 4 + i * Math.PI / 2;
          circle('tree', Math.cos(a) * 62, -10 + Math.sin(a) * 52, 11);
        }
      }
      several(mode === 'boss' ? 7 : mode === 'hill' ? 3 : 5, 0.4, 0.88, 16, (x, y) => circle('tree', x, y, R(10, 12)));
      several(mode === 'hill' ? 2 : 3, 0.3, 0.8, 18, (x, y) => circle('bush', x, y, R(15, 18), { ry: R(11, 13) }));
      several(mode === 'boss' ? 1 : 2, 0.3, 0.8, 16, (x, y) => path('log', line(x, y, 34, 0), 11));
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
      trackPath('shallow', L.track.width + 6);
      for (const i of [0, 5, 10, 14, 19]) land(...L.track.pts[i], R(36, 42));
      shortcut(3, 9, ['swimming', 'flying'], 'straight across the sea');
      shortcut(15, 21, ['swimming', 'flying'], 'straight across the sea');
    } else if (mode === 'hill') {
      land(-72, 22, 72);
      land(92, -24, 36);
      if (random() < 0.6) land(40, 98, 26);
      L.hill = { x: 92, y: -24, r: 24 };
    } else {
      const big = mode === 'boss' ? 118 : Math.min(118, 52 + count * 7);
      land(R(-25, 25), R(-15, 15), big);
      const extra = mode === 'boss' ? 1 + Math.floor(random() * 2) : Math.floor(random() * 5);
      for (let n = 0; n < extra; n++) {
        for (let tries = 0; tries < 40; tries++) {
          const r = R(22, 40), a = random() * TAU, k = R(0.45, 0.85);
          const x = Math.cos(a) * L.edge.rx * k, y = Math.sin(a) * L.edge.ry * k;
          if (edgeK(L, x, y) + r / L.edge.ry > 1.05) continue;
          if (islands.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + 10)) continue;
          land(x, y, r);
          break;
        }
      }
    }
    // Shallow water between islands that are close together, then the islands themselves on top.
    for (let i = 0; i < islands.length; i++) {
      for (let j = i + 1; j < islands.length; j++) {
        const a = islands[i], b = islands[j];
        if (Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r < 60) path('shallow', [[a.x, a.y], [b.x, b.y]], 28);
      }
    }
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
