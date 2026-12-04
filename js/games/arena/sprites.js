// Biologists Arena monster parts, flat cartoon style. Side view, facing RIGHT.
// Each part is a few shapes with a thick dark outline, drawn with canvas paths.
//
// "Design units": every part is drawn in one shared space where the ground is at y = 158 and
// the hips (top of the legs, bottom of the body) are at (90, 112).
// - Every HEAD is drawn so the point where it joins a body is (128, 88).
// - Every BODY says where its neck is (BODY_NECK, default (128, 88)); the head is moved there.
// - Every pair of LEGS says how tall it is (LEG_HEIGHT, default 46): hips to the ground.
//   Its feet are drawn at y = 112 + height. Short legs (Penguin) make a monster sit low,
//   Snake has almost none (the body lies on the ground), and wings hover above it.
// Higher-level parts are drawn bigger around those joints, so any head, body and legs snap together.

const INK = '#1d1b26';
const GROUND = 158, HIP = { x: 90, y: 112 }, HEAD_JOIN = { x: 128, y: 88 };
const SCALE_BY_LEVEL = [1, 1.15, 1.3];

const BODY_NECK = {
  frog: [126, 88], stag: [130, 80], spider: [132, 96], snake: [132, 94],
  penguin: [118, 62], walrus: [134, 80], dragon: [132, 82], phoenix: [128, 80],
};
const LEG_HEIGHT = { snake: 12, penguin: 24, walrus: 22, dragon: 58, phoenix: 58 };

// The sprite canvas: design space from (-PAD_X, -PAD_Y), RES canvas pixels per design unit.
// Big enough for the tallest mix (level 3 antlers on a level 3 penguin body on level 3 wings).
const PAD_X = 30, PAD_Y = 90, DESIGN_W = 284, DESIGN_H = 262, RES = 1.5;
export const SPRITE_W = Math.round(DESIGN_W * RES);
export const SPRITE_H = Math.round(DESIGN_H * RES);
export const LAYOUT_CENTER = (HIP.x + PAD_X) * RES;   // canvas x of the monster's middle
export const SPRITE_GROUND = (GROUND + PAD_Y) * RES;  // canvas y where the feet touch the floor
export const RES_PER_UNIT = RES;

// Every animal that has drawings (the game only uses the ones listed in data.js).
export const DRAWN_ANIMALS = ['shark', 'turtle', 'chicken', 'frog', 'goat', 'stag', 'spider', 'snake',
  'penguin', 'walrus', 'dragon', 'phoenix'];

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
// A thick line with an outline (necks, horns, thin legs).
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
// A reptile eye: yellow with a slit.
function slitEye(x, y, r = 6) {
  circ(x, y, r, '#ffd43b', 3);
  ell(x + 1, y, 1.6, r * 0.75, '#14121a', 0);
}

// ---- heads (joined at HEAD_JOIN) ----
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
  frog() {
    circ(144, 72, 10, '#5cb85c');
    circ(166, 72, 10, '#5cb85c');
    ell(154, 88, 30, 18, '#5cb85c');
    ell(144, 80, 7, 5, '#5cb85c', 0); // blend the eye bumps into the head
    ell(166, 80, 7, 5, '#5cb85c', 0);
    ell(140, 92, 4, 3, '#3d8b3d', 0);
    ell(150, 98, 3, 2, '#3d8b3d', 0);
    line('M132 94 Q158 104 182 90', INK, 3);
    path('M181 91 q12 1 14 -6 q-7 -3 -10 2', '#ff8fa3', 3); // tongue tip, ready to yank
    ell(176, 81, 1.6, 1.2, INK, 0);
    eye(144, 70, 6);
    eye(166, 70, 6);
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
  stag() {
    thick('M120 92 L146 70', '#a0663a', 16);
    // Antlers, behind the head.
    thick('M150 60 Q148 36 132 20', '#e3cfa0', 5);
    thick('M148 42 L160 28', '#e3cfa0', 4);
    thick('M141 30 L128 34', '#e3cfa0', 4);
    thick('M156 60 Q168 38 164 16', '#e3cfa0', 5);
    thick('M165 36 L178 28', '#e3cfa0', 4);
    path('M138 62 Q156 50 172 60 L190 76 Q192 88 180 90 Q160 86 142 76 Z', '#a0663a');
    ell(181, 83, 9, 6, '#e8cfa8', 0);
    circ(189, 78, 3.5, INK, 0);
    ell(140, 66, 13, 6, '#7a4a26', 3, -0.5);
    eye(160, 66);
  },
  spider() {
    path('M146 100 Q150 114 142 118 Q145 108 140 102 Z', '#e8e0cc', 3); // fangs
    path('M160 100 Q166 114 158 118 Q160 108 155 102 Z', '#e8e0cc', 3);
    ell(150, 90, 22, 17, '#3b2f4a');
    line('M136 78 l-4 -7 M143 74 l-2 -8 M151 73 l0 -8', '#3b2f4a', 3);
    for (const [x, y, r] of [[157, 86, 4.5], [166, 88, 3.5], [161, 78, 3], [151, 80, 2.5], [169, 80, 2.5]]) {
      circ(x, y, r, '#ff4d4d', 2);
    }
  },
  snake() {
    path('M150 97 l3 9 l3 -9 Z M162 97 l3 9 l3 -9 Z', '#fff', 2.5); // fangs
    line('M184 90 l12 0 l6 -5 M196 90 l6 5', '#e03131', 3);         // forked tongue
    path('M124 84 Q146 68 170 76 Q192 86 172 98 Q146 106 124 98 Z', '#7ab648');
    ell(146, 80, 6, 3.5, '#55862f', 0);
    ell(136, 92, 5, 3, '#55862f', 0);
    line('M176 92 Q160 98 146 96', INK, 2.5);
    slitEye(164, 82, 6);
  },
  penguin() {
    ell(138, 86, 14, 16, '#23252e');
    circ(154, 72, 20, '#23252e');
    ell(138, 86, 10, 12, '#23252e', 0);
    ell(160, 73, 9, 11, '#f8f8f8', 0);
    path('M168 72 L198 80 L168 87 Z', '#ff9f1c'); // long pointy beak
    eye(161, 70, 5);
  },
  walrus() {
    ell(150, 84, 26, 22, '#a8755a');
    path('M163 96 L167 130 L173 96 Z', '#fffbe9', 3); // tusks
    path('M176 96 L181 128 L186 96 Z', '#fffbe9', 3);
    ell(166, 92, 10, 8, '#d9a98b', 3);
    ell(181, 92, 10, 8, '#d9a98b', 3);
    for (const [x, y] of [[162, 92], [167, 95], [178, 92], [184, 95], [171, 90]]) circ(x, y, 1.2, '#4a3226', 0);
    circ(174, 83, 4, '#4a3226', 0);
    eye(152, 74, 4.5);
  },
  dragon() {
    thick('M118 92 Q136 86 146 72', '#d9443a', 16);
    path('M124 86 l1 -11 l7 8 Z M133 81 l2 -11 l6 9 Z', '#9b2226', 3); // neck spikes
    path('M146 64 Q138 44 116 36 Q134 50 138 68 Z', '#f2e3c6', 3); // horns, sweeping back
    path('M156 60 Q152 40 134 26 Q148 44 148 62 Z', '#f2e3c6', 3);
    path('M138 64 Q156 50 176 58 L196 70 Q198 82 188 86 L164 90 Q146 88 138 76 Z', '#d9443a');
    path('M168 88 l3 7 l3 -7 Z M178 87 l3 7 l3 -7 Z', '#fff', 2); // teeth
    ell(190, 71, 2, 1.5, INK, 0);
    line('M164 82 Q178 84 190 80', INK, 2.5);
    slitEye(164, 66, 6);
  },
  phoenix() {
    thick('M120 92 Q136 82 146 70', '#ff8c2a', 14);
    path('M162 50 Q150 30 128 30 Q140 38 140 44 Q124 42 112 52 Q130 52 136 58 Q126 62 120 74 Q138 64 150 64 Z', '#e8461e'); // flame crest, blowing back
    path('M156 52 Q146 40 134 38 Q142 46 140 50 Q132 50 126 56 Q138 56 142 60 Z', '#ffd43b', 0);
    circ(156, 64, 17, '#ff8c2a');
    path('M170 57 Q192 60 189 75 Q183 68 170 70 Z', '#ffd43b');
    eye(160, 60, 5);
  },
};

// ---- bodies (bottom middle on the hips) ----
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
  frog() {
    ell(88, 94, 52, 26, '#5cb85c', 0);
    ell(90, 106, 40, 11, '#d8f0a0', 0);
    ell(70, 84, 8, 5, '#3d8b3d', 0);
    ell(96, 78, 6, 4, '#3d8b3d', 0);
    ell(114, 90, 5, 3.5, '#3d8b3d', 0);
    ell(52, 96, 4, 3, '#3d8b3d', 0);
    ell(88, 94, 52, 26, null);
  },
  goat() {
    const puffs = [[58, 82, 18], [78, 68, 20], [104, 68, 20], [126, 82, 18], [120, 106, 18], [92, 110, 20], [62, 106, 18], [90, 90, 26]];
    for (const [x, y, r] of puffs) circ(x, y, r + 4 / lineK, INK, 0);
    for (const [x, y, r] of puffs) circ(x, y, r, '#eee8da', 0);
    line('M76 84 q6 -6 12 0 M98 98 q6 -6 12 0 M64 98 q5 -5 10 0', '#bcb4a2', 2.5);
  },
  stag() {
    path('M44 80 L32 70 L40 88 Z', '#f8f8f8', 3); // white tail
    ell(90, 88, 52, 25, '#a0663a', 0);
    ell(92, 102, 40, 10, '#e8cfa8', 0);
    for (const [x, y] of [[66, 78], [80, 74], [96, 76], [74, 88], [110, 80]]) circ(x, y, 2.5, '#f3e3c8', 0);
    ell(90, 88, 52, 25, null);
  },
  spider() {
    ell(66, 84, 38, 32, '#3b2f4a');
    path('M58 68 L74 68 L66 84 L74 100 L58 100 L66 84 Z', '#c0392b', 0); // hourglass
    line('M34 70 l-6 -5 M40 58 l-4 -7 M54 52 l-1 -8 M30 90 l-8 0', '#3b2f4a', 3);
    ell(118, 96, 22, 17, '#3b2f4a');
  },
  snake() {
    const tube = 'M30 98 Q30 80 52 80 L122 80 Q142 80 142 98 Q142 116 122 116 L52 116 Q30 116 30 98 Z';
    path(tube, '#7ab648', 0);
    path('M40 108 L134 108 Q130 116 122 116 L52 116 Q42 116 40 108 Z', '#e9e27a', 0);
    path('M50 94 l8 -8 l8 8 l-8 8 Z M78 94 l8 -8 l8 8 l-8 8 Z M106 94 l8 -8 l8 8 l-8 8 Z', '#55862f', 0);
    path(tube, null);
  },
  penguin() {
    ell(92, 78, 36, 38, '#23252e');
    ell(100, 86, 24, 28, '#f8f8f8', 0);
    path('M80 70 Q64 94 72 112 Q88 96 90 76 Z', '#23252e', 3); // flipper
  },
  walrus() {
    path('M30 104 Q24 64 70 54 Q120 46 142 76 Q150 100 136 116 L44 116 Q32 114 30 104 Z', '#a8755a');
    line('M104 62 q7 8 0 16 M116 62 q7 8 0 16 M60 72 q-6 8 0 16', '#7d523c', 3);
  },
  dragon() {
    path('M42 92 Q16 98 6 78 Q20 88 38 82 Z', '#d9443a');      // tail
    path('M2 72 L14 76 L8 86 Z', '#9b2226', 3);                 // spade tip
    for (const x of [56, 72, 88, 104]) path(`M${x} 66 L${x + 7} 48 L${x + 14} 64 Z`, '#9b2226', 3);
    ell(88, 88, 52, 28, '#d9443a', 0);
    ell(92, 104, 40, 10, '#f4b860', 0);
    line('M70 98 l0 14 M84 98 l0 15 M98 98 l0 15 M112 98 l0 14', '#d99a3e', 2);
    line('M60 80 q6 -6 12 0 M80 76 q6 -6 12 0 M72 90 q6 -6 12 0 M100 86 q6 -6 12 0', '#9b2226', 2.5);
    ell(88, 88, 52, 28, null);
  },
  phoenix() {
    path('M50 86 Q20 70 6 82 Q22 84 26 92 Q8 96 4 112 Q24 102 48 100 Z', '#e8461e'); // flame tail
    path('M46 90 Q28 82 20 88 Q30 92 32 96 Q22 100 20 106 Q32 100 46 98 Z', '#ffd43b', 0);
    ell(92, 88, 46, 28, '#ff8c2a');
    ell(98, 102, 30, 10, '#ffd43b', 0);
    path('M66 80 Q94 66 120 82 Q100 102 70 96 Z', '#f5b700', 3);
    line('M80 86 l12 4 M90 80 l14 4', '#e8461e', 2.5);
  },
};

// ---- legs: feet at y = 112 + height; two walking (or flapping) frames ----
function wings(f, outer, inner, root = 'M96 92') {
  const shape = f
    ? `${root} Q60 70 18 92 Q38 92 40 104 Q56 96 62 108 Q74 98 82 106 Z`
    : `${root} Q70 30 22 16 Q38 40 32 56 Q50 52 54 66 Q66 60 74 78 Z`;
  path(shape, outer);
  if (inner) {
    const [rx, ry] = root.slice(1).split(' ').map(Number);
    ctx.save(); // a smaller copy, shrunk toward the wing's root
    ctx.translate(rx - 6, ry - 8);
    ctx.scale(0.72, 0.72);
    ctx.translate(-rx, -ry);
    path(shape, inner, 0);
    ctx.restore();
  }
}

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
  frog(f) {
    // Back leg folded (or kicked out mid-hop), small front leg.
    thick(f ? 'M70 128 L38 144 L30 150' : 'M70 128 L44 140 L56 154', '#5cb85c', 9);
    ell(f ? 26 : 56, f ? 152 : 156, 13, 4, '#3d8b3d', 3);
    ell(66, 122, 22, 15, '#5cb85c', 4, 0.35);
    thick(f ? 'M112 114 L120 148' : 'M112 114 L116 152', '#5cb85c', 7);
    ell(f ? 124 : 120, f ? 151 : 155, 10, 4, '#3d8b3d', 3);
  },
  goat(f) {
    const s = f ? 5 : 0;
    for (const [x, c] of [[70 - s, '#9b8a70'], [120 + s, '#9b8a70'], [58 + s, '#cbbba0'], [108 - s, '#cbbba0']]) {
      rrect(x, 108, 10, 42, 4, c);
      rrect(x - 1, 148, 12, 8, 2, '#3b3038', 3);
    }
  },
  stag(f) {
    const s = f ? 7 : 0;
    for (const [x, c] of [[70 - s, '#7a4a26'], [120 + s, '#7a4a26'], [58 + s, '#a0663a'], [108 - s, '#a0663a']]) {
      rrect(x, 104, 9, 46, 4, c);
      rrect(x - 1, 148, 11, 8, 2, '#2b2330', 3);
    }
  },
  spider(f) {
    const s = f ? 6 : -6;
    // Far legs (darker) first, then near legs. [hip x, foot x]
    for (const [hx, fx, c, ds] of [
      [66, 34, '#251c30', -s], [80, 58, '#251c30', s], [100, 122, '#251c30', -s], [114, 150, '#251c30', s],
      [60, 22, '#3b2f4a', s], [74, 46, '#3b2f4a', -s], [106, 134, '#3b2f4a', s], [120, 162, '#3b2f4a', -s],
    ]) {
      const foot = fx + ds;
      thick(`M${hx} 108 Q${(hx + foot) / 2} 66 ${foot} 156`, c, 5);
    }
  },
  snake(f) {
    // No legs: a long tail lying on the ground (feet line is y = 124).
    thick(f ? 'M118 112 Q94 126 70 116 Q48 106 20 118' : 'M118 112 Q90 122 66 120 Q42 118 20 110', '#7ab648', 16);
    thick(f ? 'M20 118 L6 116' : 'M20 110 L6 106', '#7ab648', 6);
  },
  penguin(f) {
    for (const [x, lift] of [[70, f ? 5 : 0], [102, f ? 0 : 5]]) {
      rrect(x, 106, 12, 24 - lift, 5, '#23252e', 3);
      path(`M${x - 4} ${136 - lift} L${x + 22} ${136 - lift} Q${x + 20} ${128 - lift} ${x + 10} ${127 - lift} L${x} ${127 - lift} Z`, '#ff9f1c', 3);
    }
  },
  walrus(f) {
    path(f ? 'M48 112 Q26 116 12 106 Q14 124 30 134 Q42 130 50 122 Z' : 'M48 112 Q26 122 10 116 Q16 130 32 134 Q42 130 50 122 Z', '#8a5a45');
    path(f ? 'M104 110 Q114 128 134 130 Q130 118 118 110 Z' : 'M104 110 Q108 130 130 134 Q128 120 118 110 Z', '#8a5a45');
  },
  dragon(f) {
    wings(f, '#7a1a1e', '#9b2226', 'M110 90'); // far wing (the near one is in WINGS_FRONT)
    thick('M76 112 L74 152', '#d9443a', 8);
    thick('M104 112 L106 152', '#d9443a', 8);
    path('M66 156 l4 -6 l4 6 l4 -6 l4 6 Z M98 156 l4 -6 l4 6 l4 -6 l4 6 Z', '#f2e3c6', 2.5);
  },
  phoenix(f) {
    wings(f, '#c2410c', '#e8461e', 'M110 90');
    thick('M80 112 L78 152', '#f5b700', 4);
    thick('M102 112 L104 152', '#f5b700', 4);
    thick('M78 152 l-7 5 M78 152 l7 5 M104 152 l-7 5 M104 152 l7 5', '#f5b700', 3);
  },
};

// Wings: the near wing is drawn in FRONT of the body (same place and size as the legs).
const WINGS_FRONT = {
  dragon: (f) => wings(f, '#d9443a', '#f4876e', 'M80 96'),
  phoenix: (f) => wings(f, '#e8461e', '#ffd43b', 'M80 96'),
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
  ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.scale(RES, RES);
  ctx.translate(PAD_X, PAD_Y);
  const kh = SCALE_BY_LEVEL[hl - 1], kb = SCALE_BY_LEVEL[bl - 1], kl = SCALE_BY_LEVEL[ll - 1];
  // Stack from the ground up so feet always touch the floor, whatever the part sizes.
  const legHeight = LEG_HEIGHT[legs] ?? 46;
  const hipY = GROUND - legHeight * kl;
  const [nx, ny] = BODY_NECK[body] ?? [HEAD_JOIN.x, HEAD_JOIN.y];
  const neckX = HIP.x + (nx - HIP.x) * kb, neckY = hipY + (ny - HIP.y) * kb;
  placed(LEGS[legs], kl, HIP.x, HIP.y + legHeight, HIP.x, GROUND, frame);
  placed(BODIES[body], kb, HIP.x, HIP.y, HIP.x, hipY, frame);
  if (WINGS_FRONT[legs]) placed(WINGS_FRONT[legs], kl, HIP.x, HIP.y + legHeight, HIP.x, GROUND, frame);
  if (head) placed(HEADS[head], kh, HEAD_JOIN.x, HEAD_JOIN.y, neckX, neckY, frame); // no head = a headless chicken
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // Where the drawing actually is, so name tags sit just above it and cards can crop to it.
  const pixels = ctx.getImageData(0, 0, SPRITE_W, SPRITE_H).data;
  let top = SPRITE_H, bottom = 0, left = SPRITE_W, right = 0;
  for (let y = 0; y < SPRITE_H; y++) {
    for (let x = 0; x < SPRITE_W; x++) {
      if (pixels[(y * SPRITE_W + x) * 4 + 3] > 20) {
        if (y < top) top = y;
        if (y > bottom) bottom = y;
        if (x < left) left = x;
        if (x > right) right = x;
      }
    }
  }
  ctx = null;
  canvas.topRow = top;
  canvas.box = { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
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

// Paint a monster into a page <canvas> (cards, phones), cropped to the drawing with a little margin.
export function paintPicture(canvas, monster) {
  const sprite = monsterSprite(monster);
  const { x, y, w, h } = sprite.box;
  const m = 8;
  canvas.width = w + m * 2;
  canvas.height = h + m * 2;
  canvas.getContext('2d').drawImage(sprite, x, y, w, h, m, m, w, h);
}
