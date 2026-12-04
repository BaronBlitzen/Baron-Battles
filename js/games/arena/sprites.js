// Biologists Arena monster parts, flat cartoon style. Side view, facing RIGHT.
// Each part is a few shapes with a thick dark outline, drawn with canvas paths.
//
// "Design units": every part is drawn in one shared space where the ground is at y = 158,
// the hips (top of the legs, bottom of the body) are at (90, 112), and the neck
// (where a head joins the body) is at (128, 88). Higher-level parts are drawn bigger
// around those joints, so any head, body and legs snap together.

const INK = '#1d1b26';
const GROUND = 158, HIP = { x: 90, y: 112 }, NECK = { x: 128, y: 88 }, LEG_HEIGHT = GROUND - HIP.y;
const SCALE_BY_LEVEL = [1, 1.15, 1.3];

// The sprite canvas: design space from (-PAD_X, -PAD_Y), RES canvas pixels per design unit.
const PAD_X = 22, PAD_Y = 24, DESIGN_W = 256, DESIGN_H = 190, RES = 1.5;
export const SPRITE_W = Math.round(DESIGN_W * RES);
export const SPRITE_H = Math.round(DESIGN_H * RES);
export const LAYOUT_CENTER = (HIP.x + PAD_X) * RES;   // canvas x of the monster's middle
export const SPRITE_GROUND = (GROUND + PAD_Y) * RES;  // canvas y where the feet touch the floor
export const RES_PER_UNIT = RES;

// ---- tiny drawing helpers (all in design units) ----
let ctx = null, lineK = 1; // lineK keeps outlines the same thickness on bigger parts

function finish(fill, w) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (w) { ctx.lineWidth = w / lineK; ctx.strokeStyle = INK; ctx.stroke(); }
}
function path(d, fill, w = 4) {
  const p = new Path2D(d);
  if (fill) { ctx.fillStyle = fill; ctx.fill(p); }
  if (w) { ctx.lineWidth = w / lineK; ctx.strokeStyle = INK; ctx.stroke(p); }
}
function ell(cx, cy, rx, ry, fill, w = 4, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
  finish(fill, w);
}
const circ = (cx, cy, r, fill, w = 4) => ell(cx, cy, r, r, fill, w);
function rrect(x, y, w, h, r, fill, lw = 4) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  finish(fill, lw);
}
// A thick line with an outline (necks, horns, chicken legs).
function thick(d, color, w) {
  const p = new Path2D(d);
  ctx.lineCap = 'round';
  ctx.lineWidth = (w + 8 / lineK);
  ctx.strokeStyle = INK;
  ctx.stroke(p);
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.stroke(p);
}
function line(d, color, w) {
  ctx.lineWidth = w / lineK;
  ctx.strokeStyle = color;
  ctx.stroke(new Path2D(d));
}
function eye(x, y, r = 6) {
  circ(x, y, r, '#fff', 3);
  ctx.beginPath();
  ctx.arc(x + 2, y + 1, r * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = '#14121a';
  ctx.fill();
}

// ---- heads (joined at NECK) ----
const HEADS = {
  shark() {
    path('M138 68 L150 42 L162 66 Z', '#4c6c8c');
    path('M126 70 Q162 58 190 88 Q192 102 176 106 L130 110 Q118 90 126 70 Z', '#7fa3c4');
    path('M150 106 L176 106 Q170 97 150 97 Z', '#b8343c', 0);
    line('M149 104 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6', '#fff', 2.5);
    line('M138 82 l0 12 M144 80 l0 12', '#4c6c8c', 2.5);
    eye(166, 80);
  },
  turtle() {
    thick('M118 94 Q140 92 150 76', '#6cc24a', 14);
    ell(162, 70, 21, 15, '#6cc24a');
    line('M168 80 Q178 80 182 72', INK, 3);
    ell(154, 76, 3, 3, '#468c31', 0);
    eye(166, 66);
  },
  chicken() {
    ell(140, 82, 15, 22, '#fff6e3');
    for (const [x, y] of [[148, 46], [157, 42], [166, 47]]) circ(x, y, 6, '#e03131');
    circ(156, 64, 17, '#fff6e3');
    ell(140, 82, 11, 12, '#fff6e3', 0); // hides the outline where neck meets head
    path('M171 60 L187 66 L171 72 Z', '#ffa021');
    ell(170, 79, 4, 7, '#e03131', 3);
    eye(160, 59);
  },
  goat() {
    thick('M122 92 L148 70', '#cbbba0', 16);
    thick('M150 56 Q142 32 124 38', '#7a5a34', 6);
    path('M140 60 Q160 48 176 62 L188 80 Q188 92 176 92 Q160 86 144 76 Z', '#cbbba0');
    ell(140, 68, 12, 6, '#9b8a70', 3, -25 * Math.PI / 180);
    path('M168 90 L173 106 L180 90 Z', '#eee8da', 3);
    ell(184, 82, 3, 2.5, '#f2a6b4', 0);
    eye(162, 66);
  },
};

// ---- bodies (bottom middle at HIP) ----
const BODIES = {
  shark() {
    path('M78 62 L92 38 L104 61 Z', '#4c6c8c');
    const outline = 'M38 90 Q60 58 100 60 Q138 62 142 90 Q138 118 100 118 Q60 118 38 90 Z';
    path(outline, '#7fa3c4', 0);
    path('M42 98 Q90 120 140 98 Q136 118 100 118 Q60 118 42 98 Z', '#dfeaf2', 0);
    line('M70 78 l0 14 M78 76 l0 14', '#4c6c8c', 2.5);
    path(outline, null);
  },
  turtle() {
    path('M38 100 L142 100 Q140 114 90 114 Q40 114 38 100 Z', '#e6d28a');
    path('M38 100 Q40 54 90 54 Q140 54 142 100 Z', '#6cc24a');
    line('M70 72 l10 -6 l10 6 l0 12 l-10 6 l-10 -6 Z M92 72 l10 -6 l10 6 l0 12 l-10 6 l-10 -6 Z M56 92 l10 -4 M124 92 l-10 -4', '#3f8a2c', 3);
  },
  chicken() {
    path('M48 84 L22 56 L38 90 Z', '#fff6e3');
    path('M46 94 L16 82 L42 100 Z', '#d8ccb2');
    ell(92, 90, 50, 30, '#fff6e3');
    path('M66 82 Q96 70 120 86 Q102 106 68 98 Z', '#d8ccb2', 3);
    line('M80 90 l10 4 M90 86 l12 4', '#b5a684', 2.5);
  },
  goat() {
    const puffs = [[58, 82, 18], [78, 68, 20], [104, 68, 20], [126, 82, 18], [120, 106, 18], [92, 110, 20], [62, 106, 18], [90, 90, 26]];
    for (const [x, y, r] of puffs) circ(x, y, r + 4 / lineK, INK, 0);
    for (const [x, y, r] of puffs) circ(x, y, r, '#eee8da', 0);
    line('M76 84 q6 -6 12 0 M98 98 q6 -6 12 0 M64 98 q5 -5 10 0', '#bcb4a2', 2.5);
  },
};

// ---- legs (feet on GROUND), two walking frames ----
const LEGS = {
  shark(f) {
    path(f ? 'M46 88 L18 66 Q24 96 22 128 Z' : 'M46 88 L14 60 Q24 92 14 124 Z', '#4c6c8c');
    path(f ? 'M68 110 L60 138 L90 114 Z' : 'M68 110 L54 138 L90 114 Z', '#4c6c8c');
    path(f ? 'M106 110 L112 140 L126 110 Z' : 'M106 110 L118 140 L126 110 Z', '#4c6c8c');
  },
  turtle(f) {
    for (const [x, lift] of [[56, f ? 5 : 0], [100, f ? 0 : 5]]) {
      rrect(x, 108 - lift, 24, 46, 10, '#6cc24a');
      for (const dx of [5, 12, 19]) circ(x + dx, 150 - lift, 2.5, '#d9c27a', 0);
    }
  },
  chicken(f) {
    const feet = f ? [[72, 80, 150], [106, 98, 146]] : [[72, 64, 150], [106, 114, 150]];
    for (const [hip, x, y] of feet) {
      thick(`M${hip} 112 L${x} ${y}`, '#ffa021', 5);
      thick(`M${x} ${y} l-11 6 M${x} ${y} l0 9 M${x} ${y} l11 6`, '#ffa021', 4);
    }
  },
  goat(f) {
    const s = f ? 5 : 0;
    for (const [x, c] of [[70 - s, '#9b8a70'], [120 + s, '#9b8a70'], [58 + s, '#cbbba0'], [108 - s, '#cbbba0']]) {
      rrect(x, 108, 10, 42, 4, c);
      rrect(x - 1, 148, 12, 8, 2, '#3b3038', 3);
    }
  },
};

// Draw part `fn` scaled by k around design point (ax, ay), then moved so that point lands on (tx, ty).
function placed(fn, k, ax, ay, tx, ty, frame) {
  ctx.save();
  ctx.translate(tx, ty);
  ctx.scale(k, k);
  ctx.translate(-ax, -ay);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  lineK = k;
  fn(frame);
  ctx.restore();
  lineK = 1;
}

function build(head, body, legs, frame, [hl, bl, ll]) {
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_W;
  canvas.height = SPRITE_H;
  ctx = canvas.getContext('2d');
  ctx.scale(RES, RES);
  ctx.translate(PAD_X, PAD_Y);
  const kh = SCALE_BY_LEVEL[hl - 1], kb = SCALE_BY_LEVEL[bl - 1], kl = SCALE_BY_LEVEL[ll - 1];
  // Stack from the ground up so feet always touch the floor, whatever the part sizes.
  const hipY = GROUND - LEG_HEIGHT * kl;
  const neckX = HIP.x + (NECK.x - HIP.x) * kb, neckY = hipY + (NECK.y - HIP.y) * kb;
  placed(LEGS[legs], kl, HIP.x, GROUND, HIP.x, GROUND, frame);
  placed(BODIES[body], kb, HIP.x, HIP.y, HIP.x, hipY, frame);
  if (head) placed(HEADS[head], kh, NECK.x, NECK.y, neckX, neckY, frame); // no head = a headless chicken
  ctx = null;

  // First row with anything in it, so name tags can sit just above the monster.
  const pixels = canvas.getContext('2d').getImageData(0, 0, SPRITE_W, SPRITE_H).data;
  let top = 0;
  find: for (; top < SPRITE_H; top++) {
    for (let x = 0; x < SPRITE_W; x++) if (pixels[(top * SPRITE_W + x) * 4 + 3] > 20) break find;
  }
  canvas.topRow = top;
  return canvas;
}

const cache = new Map();

// Returns a canvas (SPRITE_W x SPRITE_H) for a monster. Draw it scaled down with smoothing on.
export function monsterSprite({ head, body, legs, levels }, frame = 0) {
  const sizes = [levels?.head ?? 1, levels?.body ?? 1, levels?.legs ?? 1];
  const key = `${head}|${body}|${legs}|${frame}|${sizes.join('')}`;
  if (!cache.has(key)) cache.set(key, build(head, body, legs, frame, sizes));
  return cache.get(key);
}
