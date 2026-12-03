// ARENA pixel-art monster parts. Side view, facing RIGHT.
// One letter = one pixel; '.' = empty. A dark outline is added automatically.
// Each animal has a head, body and legs that snap together at the fixed spots in LAYOUT.

const PALETTE = {
  k: '#14121a', // eye / dark
  w: '#ffffff', // white
  // shark
  S: '#6f93b5', s: '#4c6c8c', L: '#dfeaf2', m: '#b8343c',
  // turtle
  G: '#6cc24a', g: '#468c31', B: '#8a6a35', b: '#5f4721', y: '#d9c27a',
  // chicken
  C: '#fff6e3', c: '#d8ccb2', R: '#e03131', O: '#ffa021', o: '#c97608',
  // goat
  T: '#cbbba0', t: '#9b8a70', F: '#eee8da', f: '#bcb4a2', H: '#7a5a34', K: '#3b3038', P: '#f2a6b4',
};

const LAYOUT = { width: 42, height: 40, center: 18 };
export const SPRITE_W = LAYOUT.width;
export const SPRITE_H = LAYOUT.height;
export const LAYOUT_CENTER = LAYOUT.center; // x of the monster's middle

const HEADS = {
  shark: [
    '...s........',
    '..ss........',
    '.sSSSSS.....',
    'sSSSSSSSS...',
    'SSSSSwkSSSS.',
    'SSSSSSSSSSSS',
    'SSSSmwmwmwmw',
    'SSSmmmmmmm..',
    'SSLLwmwmwm..',
    '.LLLLLLLL...',
    '..LLLLL.....',
  ],
  turtle: [
    '............',
    '............',
    '...GGGGG....',
    '..GGGGGGG...',
    '..GGGGwkGG..',
    '..GGGGGGGyy.',
    '.GGGGGGGyyyy',
    '.GGggggg.yy.',
    'GGGggg...y..',
    'GGgg........',
    'Ggg.........',
  ],
  chicken: [
    '....R.R.....',
    '...RRRRR....',
    '...CCCCC....',
    '..CCCCCCC...',
    '..CCCCwkC...',
    '..CCCCCCOOO.',
    '..CCCCCCOOOO',
    '..CCCCCRoo..',
    '.CCCCC.RR...',
    'CCCCc..R....',
    'CCcc........',
  ],
  goat: [
    '..HH........',
    '.HHHH.......',
    'HH..HHH.....',
    'H...TTTT....',
    '..tTTTTTT...',
    '.ttTTTwkTT..',
    '..TTTTTTTTT.',
    '..TTTTTTTPPk',
    '..TTTTTTTTT.',
    '.TTTT.FF....',
    'TTTt..F.....',
  ],
};

const BODIES = {
  shark: [
    '.....ss.........',
    '....sss.........',
    '...SSSSSSSSS....',
    '..SSSSSSSSSSSS..',
    '.SSSSSSSSSSSSSS.',
    'SSSSSsSsSSSSSSSS',
    'SSSSSsSsSSSSSSSL',
    '.SSLLLLLLLLLLLL.',
    '..LLLLLLLLLLLL..',
    '....LLLLLLLL....',
  ],
  turtle: [
    '.....BBBBBB.....',
    '...BBBbBBbBBB...',
    '..BBbbBbbBbbBB..',
    '.BBbBBBbbBBBbBB.',
    '.BbBBBBbbBBBBbB.',
    'BBbbBBbBBbBBbbBB',
    'BbBBbbBBBBbbBBbB',
    'yyyyyyyyyyyyyyyy',
    '.yyyyyyyyyyyyyy.',
    '...gGGGGGGGGg...',
  ],
  chicken: [
    'CC..............',
    'CCC.............',
    'cCCC...CCCC.....',
    '.CCCCCCCCCCCC...',
    '.cCCCCCCCCCCCC..',
    '..CCCcccccCCCCC.',
    '..CCCCcccccCCCC.',
    '...CCCCcccCCCC..',
    '....CCCCCCCCC...',
    '......CCCCC.....',
  ],
  goat: [
    '....FF..FF......',
    '..FFFFFFFFFF....',
    '.FFFFFfFFFFFFF..',
    'FFFfFFFFFfFFFFF.',
    'FFFFFFFFFFFFfFF.',
    '.FfFFFfFFFFFFFFF',
    'FFFFFFFFFFfFFFF.',
    '.FFFfFFFFFFFFFF.',
    '..FFFFFfFFFFFF..',
    '....FF..FF.FF...',
  ],
};

// Two frames each, so monsters can walk.
const LEGS = {
  shark: [[
    'S..ssSSSSSSs....',
    'SS..sSSSSSs.....',
    'SSSSSSSSSs......',
    '.SSSSSSs........',
    'SSSSSSs.........',
    'SS..............',
    'S...............',
  ], [
    '...ssSSSSSSs....',
    'S...sSSSSSs.....',
    'SS.SSSSSSs......',
    'SSSSSSSs........',
    '.SSSSSs.........',
    'SS..............',
    'SS..............',
  ]],
  turtle: [[
    '..GGG......GGG..',
    '.GGGG.....GGGG..',
    '.GGGg.....GGGg..',
    '.GGGg.....GGGg..',
    'yGGGGy...yGGGGy.',
  ], [
    '..GGG......GGG..',
    '..GGGG.....GGGG.',
    '..GGGg.....GGGg.',
    '..GGGg.....GGGg.',
    '.yGGGGy...yGGGGy',
  ]],
  chicken: [[
    '.....O....O.....',
    '.....O....O.....',
    '.....O....O.....',
    '.....O....O.....',
    '....OO....O.....',
    '.....O....O.....',
    '.....OOO..OOO...',
  ], [
    '.....O....O.....',
    '....O......O....',
    '...O........O...',
    '...O........O...',
    '..O..........O..',
    '..O..........O..',
    '.OOO.........OOO',
  ]],
  goat: [[
    '..TT.TT..TT.TT..',
    '..TT.tt..TT.tt..',
    '..TT.tt..TT.tt..',
    '..TT.tt..TT.tt..',
    '..TT.tt..TT.tt..',
    '..KK.KK..KK.KK..',
    '..KK.KK..KK.KK..',
  ], [
    '..TT.TT..TT.TT..',
    '.TT...tt.TT...tt',
    '.TT...tt.TT...tt',
    'TT....tt.TT...tt',
    'TT.....ttTT....t',
    'KK.....KKKK....K',
    'KK.....KKKK....K',
  ]],
};

// Draw a part's letter grid at (ox, oy), stretched by `k` (higher levels look bigger).
function paint(grid, rows, ox, oy, k) {
  const width = Math.max(...rows.map((r) => r.length));
  for (let y = 0; y < Math.round(rows.length * k); y++) {
    for (let x = 0; x < Math.round(width * k); x++) {
      const ch = rows[Math.floor(y / k)]?.[Math.floor(x / k)];
      if (ch && ch !== '.' && grid[oy + y] && ox + x >= 0 && ox + x < LAYOUT.width) grid[oy + y][ox + x] = ch;
    }
  }
}

const SCALE_BY_LEVEL = [1, 1.15, 1.3];

function build(head, body, legs, frame, [hl, bl, ll]) {
  const grid = Array.from({ length: LAYOUT.height }, () => Array(LAYOUT.width).fill(null));
  const kh = SCALE_BY_LEVEL[hl - 1], kb = SCALE_BY_LEVEL[bl - 1], kl = SCALE_BY_LEVEL[ll - 1];
  // Stack from the ground up so feet always touch the floor, whatever the part sizes.
  const legRows = LEGS[legs][frame];
  const legsX = LAYOUT.center - Math.round(8 * kl);
  const legsY = LAYOUT.height - 1 - Math.round(legRows.length * kl);
  const bodyX = LAYOUT.center - Math.round(8 * kb);
  const bodyY = legsY + 1 - Math.round(BODIES[body].length * kb);
  const headX = bodyX + Math.round(11 * kb) - Math.round((12 * kh - 12) / 2);
  const headY = head ? bodyY + Math.round(3 * kb) - Math.round(HEADS[head].length * kh) : 0;
  paint(grid, legRows, legsX, legsY, kl);
  paint(grid, BODIES[body], bodyX, bodyY, kb);
  if (head) paint(grid, HEADS[head], headX, headY, kh); // no head = a headless chicken running around

  const canvas = document.createElement('canvas');
  canvas.width = LAYOUT.width;
  canvas.height = LAYOUT.height;
  const ctx = canvas.getContext('2d');
  for (let y = 0; y < LAYOUT.height; y++) {
    for (let x = 0; x < LAYOUT.width; x++) {
      let color = grid[y][x] && PALETTE[grid[y][x]];
      if (!grid[y][x]) {
        const touches = grid[y][x - 1] || grid[y][x + 1] || grid[y - 1]?.[x] || grid[y + 1]?.[x];
        if (touches) color = '#14121a';
      }
      if (color) { ctx.fillStyle = color; ctx.fillRect(x, y, 1, 1); }
    }
  }
  // First row with anything in it, so name tags can sit just above the monster.
  canvas.topRow = Math.max(0, grid.findIndex((row) => row.some(Boolean)) - 1);
  return canvas;
}

const cache = new Map();

// Returns a small canvas (SPRITE_W x SPRITE_H) for a monster; draw it scaled with smoothing off.
export function monsterSprite({ head, body, legs, levels }, frame = 0) {
  const sizes = [levels?.head ?? 1, levels?.body ?? 1, levels?.legs ?? 1];
  const key = `${head}|${body}|${legs}|${frame}|${sizes.join('')}`;
  if (!cache.has(key)) cache.set(key, build(head, body, legs, frame, sizes));
  return cache.get(key);
}
