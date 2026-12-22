/*
 * Hidden Picture: a wobbly grid with a letter or number in every cell. The
 * child colours every cell that has the asked-for symbol, and those cells
 * make a letter, a number or a picture. Every page is new (fresh).
 *
 * The hidden things are small hand-made bitmaps ('#' is a cell to colour).
 * The grid lines are the only outlines, and neighbours share their edges, so
 * each cell is exactly one area of the coloring map. All that is printed in a
 * cell or added later has data-no-area.
 *
 * onInk() works out from all strokes which cells are coloured: a stroke
 * belongs to the cell of its first point, as in app.js. Each cell's symbol is
 * a <g data-cell data-target="1|0" data-cx data-cy>, for tests.
 */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#1f2937';
  const ACCENT = '#c026d3';
  const OOPS = '#b45309';
  const BN_FONT = '"Kohinoor Bangla", "Bangla Sangam MN", "Noto Sans Bengali", "Hind Siliguri", sans-serif';

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  const randInt = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[randInt(a.length)];
  const shuffle = (a) => {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = randInt(i + 1);
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };
  const isBn = (str) => /[\u0980-\u09ff]/.test(str);

  // ---------------------------------------------------------------------------
  // Hidden things: rows from top to bottom, separated by spaces.
  // ---------------------------------------------------------------------------

  const CAPS = {
    A: '.###. #...# #...# ##### #...# #...# #...#',
    B: '####. #...# #...# ####. #...# #...# ####.',
    C: '.#### #.... #.... #.... #.... #.... .####',
    D: '####. #...# #...# #...# #...# #...# ####.',
    E: '##### #.... #.... ####. #.... #.... #####',
    F: '##### #.... #.... ####. #.... #.... #....',
    G: '.#### #.... #.... #.### #...# #...# .####',
    H: '#...# #...# #...# ##### #...# #...# #...#',
    I: '##### ..#.. ..#.. ..#.. ..#.. ..#.. #####',
    J: '..### ....# ....# ....# #...# #...# .###.',
    K: '#...# #..#. #.#.. ##... #.#.. #..#. #...#',
    L: '#.... #.... #.... #.... #.... #.... #####',
    M: '#...# ##.## #.#.# #.#.# #...# #...# #...#',
    N: '#...# ##..# ##..# #.#.# #..## #..## #...#',
    O: '.###. #...# #...# #...# #...# #...# .###.',
    P: '####. #...# #...# ####. #.... #.... #....',
    R: '####. #...# #...# ####. #.#.. #..#. #...#',
    S: '.#### #.... #.... .###. ....# ....# ####.',
    T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
    U: '#...# #...# #...# #...# #...# #...# .###.',
    V: '#...# #...# #...# #...# #...# .#.#. ..#..',
    W: '#...# #...# #...# #.#.# #.#.# ##.## #...#',
    X: '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
    Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..',
    Z: '##### ....# ...#. ..#.. .#... #.... #####',
  };
  // Only small letters that do not look like their capitals.
  const SMALLS = {
    a: '.##.# #..## #...# #..## .##.#',
    b: '#.... #.... #.##. ##..# #...# ##..# #.##.',
    d: '....# ....# .##.# #..## #...# #..## .##.#',
    e: '.###. #...# ##### #.... .###.',
    f: '..##. .#..# .#... ####. .#... .#... .#...',
    g: '.##.# #..## #...# #..## .##.# ....# .###.',
    h: '#.... #.... #.##. ##..# #...# #...# #...#',
    j: '...#. ..... ..##. ...#. ...#. #..#. .##..',
    m: '##.#. #.#.# #.#.# #.#.# #.#.#',
    n: '#.##. ##..# #...# #...# #...#',
    p: '#.##. ##..# #...# ##..# #.##. #.... #....',
    q: '.##.# #..## #...# #..## .##.# ....# ....#',
    r: '#.##. ##..# #.... #.... #....',
    t: '.#... .#... ####. .#... .#... .#..# ..##.',
    y: '#...# #...# #...# .#### ....# ....# .###.',
  };
  const DIGITS = {
    1: '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.',
    2: '.###. #...# ....# ...#. ..#.. .#... #####',
    3: '####. ....# ....# .###. ....# ....# ####.',
    4: '#..#. #..#. #..#. ##### ...#. ...#. ...#.',
    5: '##### #.... ####. ....# ....# #...# .###.',
    6: '.###. #.... #.... ####. #...# #...# .###.',
    7: '##### ....# ....# ...#. ..#.. ..#.. ..#..',
    8: '.###. #...# #...# .###. #...# #...# .###.',
    9: '.###. #...# #...# .#### ....# ....# .###.',
  };
  const SHAPES = {
    heart: '.##...##. ####.#### ######### ######### .#######. ..#####.. ...###... ....#....',
    star: '....#.... ....#.... ...###... ######### .#######. ..#####.. ..#####.. .###.###. .#.....#.',
    house: '....#.... ...###... ..#####.. .#######. ######### .#######. .###.###. .###.###. .###.###.',
    fish: '..###...# .#####.## ##.###### ######### .#####.## ..###...#',
    arrow: '.....#... .....##.. ########. ######### ########. .....##.. .....#...',
    tree: '....#.... ...###... ..#####.. ...###... .#######. ..#####.. ######### ....#.... ....#....',
    boat: '....#.... ....##... ....###.. ....####. ....#.... ######### .#######. ..#####..',
    moon: '...###... ..###.... .###..... .###..... .###..... .####...# ..####### ...#####.',
    cup: '.######.. .######## .######.# .######.# .######## .######.. ..####...',
    umbrella: '....#.... ..#####.. .#######. ######### ....#.... ....#.... ....#.... ..#.#.... ..###....',
  };
  const BN_LETTERS = {
    'ব': '######### ......#.. ....###.. ..##..#.. .#....#.. ..##..#.. ....###.. ......#..',
    'র': '######### ......#.. ....###.. ..##..#.. .#....#.. ..##..#.. ....###.. ......#.. ..#......',
    'ক': '######### ....#.... ...###... .##.#.##. #...#...# .##.#..## ...##.##. ....#....',
    'ম': '######### .##...#.. ..#...#.. ..#...#.. #######.. #.#...#.. ###...#.. ......#..',
    'ন': '######### ......#.. ......#.. .###..#.. #..####.. #.....#.. .#....#.. ......#..',
    'ল': '######### .......#. .##.##.#. #..#..##. #..#...#. #......#. .#.....#. .......#.',
    'দ': '######### .#....... .#...#... .#..###.. .#.#..#.. .##...#.. ......#.. ......#..',
    'এ': '...####.. ..#....#. ..#....#. ...##..#. #......#. #......#. #......#. .#######.',
    'গ': '.##...### #..#..#.. #...#.#.. ##..#.#.. ....#.#.. ####..#.. ......#.. ......#..',
    'ড': '######### ....#.... .#..#.... .#..####. .#.....#. .#.....#. .#.....#. ..#####..',
  };
  const BN_DIGITS = {
    '১': '.#..... .##.... ...##.. .....#. ......# ##....# #.....# .#####.',
    '২': '.#..... .##.... ...##.. .....## .....## ######. ...##.. .....##',
    '৩': '#...### #..#..# #..#..# #...#.# #.....# #.....# .#...#. ..###..',
    '৪': '.#####. #.....# .#...#. ..###.. .#...#. #.....# #.....# .#####.',
    '৫': '...#... .##.#.. #...#.. #....## #...#.. #...#.. .#...#. ..#####',
    '৬': '..##... .#.#... ...#... #..#..# #..#..# #...### #.....# .#####.',
    '৭': '.####.. #...#.. #...#.. #...#.. .####.. ....#.. ....#.. .....##',
    '৯': '#...... .##.... ...##.. .....#. .###..# #...#.# #...#.# #..###.',
  };
  const PICTURES = { // for the look-alike page
    cat: '#.......# ##.....## ######### ######### ##.###.## ######### ####.#### .#######. ..#####..',
    butterfly: '##.....## ###.#.### ######### .#######. ..#####.. .#######. ###.#.### ##.....##',
    rocket: '....#.... ...###... ...###... ...#.#... ...###... ..#####.. .#######. ##.###.## #..###..# ...#.#...',
    mushroom: '..#####.. .#######. ##.###.## ######### ######### ...###... ...###... ..#####..',
    duck: '..###.... .#.###... ######... ..###.... ..###...# .######## .######## .#######. ..#####..',
    apple: '.....##.. ....##... .###.###. ######### ######### ######### .#######. .#######. ..##.##..',
  };
  const BIG_PICTURES = {
    rabbit: '..#....#.. ..##..##.. ..##..##.. ..##..##.. ..######.. .########. .##.##.##. .########. .###..###. ..######..',
    car: '...####... ..#.##.#.. .#..##..#. ########## ########## ########## .##....##. .##....##.',
    flower: '...####... .########. ####..#### ###....### ####..#### .########. ...####... ....##.... .##.##.##. ..######.. ....##.... ....##....',
    castle: '#.#....#.# ###....### ###....### ###.##.### ########## ########## ####..#### ####..#### ####..####',
    'ice cream': '....##.... ...####... ..######.. .########. .########. .......... ..######.. ..######.. ...####... ...####... ....##.... ....##....',
    crown: '#...##...# ##..##..## ###.##.### ########## ########## ##.#..#.## ##########',
  };

  const rowsOf = (bits) => bits.split(' ');

  // ---------------------------------------------------------------------------
  // Symbols printed in the cells. A target never comes with another symbol
  // from one of its look-alike groups, except on the two hard pages, where
  // the look-alikes are the game: [target, others].
  // ---------------------------------------------------------------------------

  const SMALL_POOL = [...'abcdefghkmnprstuwz'];
  const SMALL_ALIKE = ['bdpqghk', 'aceog', 'tfr', 'nmhru', 'uvwy', 'szc', 'kx'];
  const CAP_POOL = [...'ABCDEFGHJKLMNPRSTUXZ'];
  const CAP_ALIKE = ['OQCGD', 'IJLT', 'EFHL', 'PRB', 'MNWZH', 'UVJ', 'KXYR', 'SZ'];
  const DIGIT_POOL = [...'123456789'];
  const DIGIT_ALIKE = ['69', '17', '38', '68', '25'];
  const BN_POOL = [...'কখগচছজটতদনপবমলসহঅ'];
  const BN_ALIKE = ['বরকধঝ', 'নল', 'মসখ', 'গপ', 'চছ', 'খথঘ', 'টড'];
  const BN_DIGIT_POOL = [...'১২৩৪৫৬৭৮৯'];
  const BN_DIGIT_ALIKE = ['১৯', '৩৬', '৫৬', '২১', '৭৮'];
  const TRICKY = [['b', 'dpqh'], ['d', 'bpqa'], ['p', 'qbdg'], ['q', 'pdbg'], ['n', 'muhr'], ['u', 'nvwy']];
  const TRICKIER = [['M', 'WNV'], ['W', 'MVN'], ['E', 'FLH'], ['F', 'EPT'], ['O', 'QCG'], ['C', 'GOQ'],
    ['6', '985'], ['9', '683'], ['3', '852'], ['2', '573']];

  // [target, distractors]. `hidden` is left out, so the page does not say it.
  const fromPool = (pool, alike) => (hidden) => {
    const h = hidden.toLowerCase();
    const t = pick(pool.filter((c) => c.toLowerCase() !== h));
    const ok = pool.filter((c) => c !== t && c.toLowerCase() !== h
      && !alike.some((g) => g.includes(c) && g.includes(t)));
    return [t, shuffle(ok).slice(0, 5)];
  };
  const fromList = (list) => () => {
    const [t, others] = pick(list);
    return [t, [...others]];
  };

  // ---------------------------------------------------------------------------
  // Pages. grid: [columns, rows]; wobble: how far corners move, in cells.
  // ---------------------------------------------------------------------------

  const an = (name, vowels) => `It's ${vowels.test(name) ? 'an' : 'a'} ${name}!`;
  const sayLetter = (n) => an(n, /^[aefhilmnorsx]$/i);
  const sayThing = (n) => an(n, /^[aeiou8]/);
  const sayBn = (n) => `এটা ${n}!`;

  const PAGES = [
    { name: 'Capital letter', label: 'ABC', tile: CAPS.A, things: CAPS, grid: [7, 9], wobble: 0.14, symbols: fromPool(SMALL_POOL, SMALL_ALIKE), say: sayLetter },
    { name: 'Small letter', label: 'abc', tile: SMALLS.h, things: SMALLS, grid: [7, 9], wobble: 0.14, symbols: fromPool(CAP_POOL, CAP_ALIKE), say: sayLetter },
    { name: 'Number', label: '123', tile: DIGITS[3], things: DIGITS, grid: [7, 9], wobble: 0.14, symbols: fromPool(DIGIT_POOL, DIGIT_ALIKE), say: sayThing },
    { name: 'Shape', label: 'Shapes', tile: SHAPES.heart, things: SHAPES, grid: [9, 10], wobble: 0.11, symbols: fromPool(CAP_POOL, CAP_ALIKE), say: sayThing },
    { name: 'বাংলা বর্ণ', label: 'কখগ', tile: BN_LETTERS['ক'], things: BN_LETTERS, grid: [9, 10], wobble: 0.1, symbols: fromPool(BN_POOL, BN_ALIKE), say: sayBn },
    { name: 'বাংলা সংখ্যা', label: '১২৩', tile: BN_DIGITS['২'], things: BN_DIGITS, grid: [9, 10], wobble: 0.1, symbols: fromPool(BN_DIGIT_POOL, BN_DIGIT_ALIKE), say: sayBn },
    { name: 'Tricky letters', label: 'b or d?', tile: PICTURES.butterfly, things: PICTURES, grid: [9, 10], wobble: 0.11, symbols: fromList(TRICKY), say: sayThing },
    { name: 'Big picture', label: 'Big', tile: BIG_PICTURES.rabbit, things: BIG_PICTURES, grid: [10, 12], wobble: 0.08, symbols: fromList(TRICKIER), say: sayThing },
  ];

  const BOX = { x: 40, y: 168, w: 920, h: 1070 }; // the grid
  const LINE = 4.5;

  // A symbol centred on (cx, cy): the app's own stroke letters, or Bengali
  // text. size is about the height of a capital.
  function symbol(parent, ch, cx, cy, size, api, color) {
    const g = el('g', { 'data-no-area': '' }, parent);
    if (isBn(ch)) {
      const t = el('text', {
        x: cx, y: cy + size * 0.5, 'font-size': size * 1.45, 'font-family': BN_FONT, 'font-weight': 600,
        'text-anchor': 'middle', fill: color, lang: 'bn',
      }, g);
      t.textContent = ch;
      return g;
    }
    const small = /[a-z]/.test(ch);
    const top = !small || /[bdfhkl]/.test(ch) ? 0 : ch === 't' ? 18 : 50;
    const bottom = small && /[gpqy]/.test(ch) ? 150 : 100;
    const s = (size / 100) * (small ? 1.12 : 1);
    api.drawText(g, ch, cx - (api.textWidth(ch) * s) / 2, cy - ((top + bottom) / 2) * s, s, { color, sw: size * 0.13 });
    return g;
  }

  // The grid's corners, moved a little. Corners on the edge stay on it.
  function corners(cols, rows, wobble) {
    const w = BOX.w / cols;
    const h = BOX.h / rows;
    const off = (size) => (Math.random() * 2 - 1) * wobble * size;
    return Array.from({ length: rows + 1 }, (_, r) => Array.from({ length: cols + 1 }, (__, c) => [
      Math.round(BOX.x + c * w + (c > 0 && c < cols ? off(w) : 0)),
      Math.round(BOX.y + r * h + (r > 0 && r < rows ? off(h) : 0)),
    ]));
  }

  // Inside a cell (its corners go clockwise).
  const inside = (q, x, y) => q.every(([ax, ay], n) => {
    const [bx, by] = q[(n + 1) % 4];
    return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0;
  });

  // Points spread over a cell, used to measure how much of it is coloured.
  const STEP = 6;
  function samples(q) {
    const xs = q.map((p) => p[0]);
    const ys = q.map((p) => p[1]);
    const out = [];
    for (let y = Math.min(...ys) + STEP / 2; y < Math.max(...ys); y += STEP) {
      for (let x = Math.min(...xs) + STEP / 2; x < Math.max(...xs); x += STEP) if (inside(q, x, y)) out.push([x, y]);
    }
    return out;
  }

  let page = null; // the page on show

  function build(svg, i, api) {
    const P = PAGES[i];
    const bn = isBn(P.name);
    const hidden = pick(Object.keys(P.things));
    const bits = rowsOf(P.things[hidden]);
    const [target, others] = P.symbols(hidden);
    const [cols, rows] = P.grid;

    api.header(svg, bn ? '' : `Hidden Picture · ${P.name}`);
    if (bn) {
      el('text', { x: 40, y: 40, 'font-size': 26, fill: '#9ca3af', 'font-weight': 700, 'font-family': BN_FONT, lang: 'bn' }, svg)
        .textContent = P.name;
    }
    api.pageNumber(svg, i + 1);

    // "Color every a", with a magnifying glass.
    const ask = el('g', { 'data-no-area': '' }, svg);
    el('circle', { cx: 66, cy: 96, r: 21, fill: '#fdf4ff', stroke: ACCENT, 'stroke-width': 6 }, ask);
    el('path', { d: 'M82 112 L102 132', stroke: ACCENT, 'stroke-width': 10, 'stroke-linecap': 'round' }, ask);
    const words = { 'font-size': 44, 'font-weight': 700, fill: INK };
    const card = bn ? 134 : 388;
    if (bn) {
      Object.assign(words, { 'font-family': BN_FONT, lang: 'bn' });
      el('text', Object.assign({ x: 240, y: 118 }, words), ask).textContent = 'সবগুলো রং করো।';
    } else {
      el('text', Object.assign({ x: 370, y: 118, 'text-anchor': 'end' }, words), ask).textContent = 'Color every';
    }
    el('rect', { x: card, y: 62, width: 84, height: 84, rx: 18, fill: '#fdf4ff', stroke: ACCENT, 'stroke-width': 4 }, ask);
    symbol(ask, target, card + 42, 104, 46, api, ACCENT);

    // The lines between the cells, each drawn once.
    const pts = corners(cols, rows, P.wobble);
    const path = (line) => `M${line.map((p) => p.join(' ')).join(' L')}`;
    let d = '';
    for (let r = 1; r < rows; r++) d += path(pts[r]);
    for (let c = 1; c < cols; c++) d += path(pts.map((row) => row[c]));
    el('path', { d, fill: 'none', stroke: '#4b5563', 'stroke-width': LINE, 'stroke-linejoin': 'round' }, svg);
    el('rect', { x: BOX.x, y: BOX.y, width: BOX.w, height: BOX.h, fill: 'none', stroke: '#4b5563', 'stroke-width': LINE + 1.5, 'stroke-linejoin': 'round' }, svg);

    // The hidden thing sits in the middle of the grid.
    const c0 = Math.floor((cols - bits[0].length) / 2);
    const r0 = Math.floor((rows - bits.length) / 2);
    const size = Math.min(BOX.w / cols, BOX.h / rows) * 0.42;
    const layer = el('g', { 'data-no-area': '' }, svg);
    const cells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const q = [pts[r][c], pts[r][c + 1], pts[r + 1][c + 1], pts[r + 1][c]];
        const cx = Math.round(q.reduce((n, p) => n + p[0], 0) / 4);
        const cy = Math.round(q.reduce((n, p) => n + p[1], 0) / 4);
        const on = !!bits[r - r0] && bits[r - r0][c - c0] === '#';
        const g = symbol(layer, on ? target : pick(others), cx, cy, size, api, INK);
        g.setAttribute('data-cell', cells.length);
        g.setAttribute('data-target', on ? 1 : 0);
        g.setAttribute('data-cx', cx);
        g.setAttribute('data-cy', cy);
        cells.push({ q, cx, cy, on, spots: samples(q) });
      }
    }

    const marks = el('g', { 'data-no-area': '', 'data-marks': '' }, svg);
    page = { svg, ask, marks, cells, bn, ring: size * 0.92, answer: P.say(hidden), seen: new WeakMap(), done: false };
  }

  // ---------------------------------------------------------------------------
  // Which cells are coloured
  // ---------------------------------------------------------------------------

  const ENOUGH = 0.35; // part of a cell that crayon must cover

  function nearLine(x, y, a, b, r) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const L2 = dx * dx + dy * dy;
    const t = L2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)) : 0;
    const ex = x - a[0] - t * dx;
    const ey = y - a[1] - t * dy;
    return ex * ex + ey * ey <= r * r;
  }

  // The cell at a page point, or -1. Like areaAt in app.js: on a line it is the
  // cell of the nearest pixel that is not line, so that the cell that counts
  // is always the one that gets the colour.
  const NEAR = [];
  for (let dy = -12; dy <= 12; dy++) for (let dx = -12; dx <= 12; dx++) NEAR.push([dx, dy, dx * dx + dy * dy]);
  NEAR.sort((a, b) => a[2] - b[2]);
  function cellAt(pt) {
    for (const [dx, dy] of NEAR) {
      const x = Math.round(pt[0]) + dx + 0.5; // the pixel's middle
      const y = Math.round(pt[1]) + dy + 0.5;
      const n = page.cells.findIndex((c) => inside(c.q, x, y));
      if (n < 0) {
        const gap = Math.max(BOX.x - x, x - BOX.x - BOX.w, BOX.y - y, y - BOX.y - BOX.h);
        if (gap > (LINE + 1.5) / 2) return -1;
        continue;
      }
      const q = page.cells[n].q;
      if (!q.some((a, k) => nearLine(x, y, a, q[(k + 1) % 4], LINE / 2 + 0.15))) return n;
    }
    return -1;
  }

  // What one stroke does: { cell, all } for a fill, or { cell, hits, len } with
  // the numbers of the spots it covers. Strokes never change once drawn, so
  // this is worked out once for each.
  function measure(s) {
    const cell = cellAt(s.pts[0]);
    if (cell < 0) return { cell };
    if (s.f) return { cell, all: true };
    const P = s.pts;
    const hits = new Set();
    let len = 0;
    for (let n = P.length > 1 ? 1 : 0; n < P.length; n++) {
      const a = P[Math.max(0, n - 1)];
      const b = P[n];
      len += Math.hypot(b[0] - a[0], b[1] - a[1]);
      // As thick as app.js draws it, and a bit more for thin gaps.
      const r = (s.w * (0.45 + 1.1 * b[2])) / 2 + 3;
      page.cells[cell].spots.forEach(([x, y], j) => { if (!hits.has(j) && nearLine(x, y, a, b, r)) hits.add(j); });
    }
    return { cell, hits, len };
  }

  function colored(strokes) {
    const got = page.cells.map(() => ({ all: false, hits: new Set(), n: 0, len: 0 }));
    for (const s of strokes) {
      if (!page.seen.has(s)) page.seen.set(s, measure(s));
      const m = page.seen.get(s);
      if (m.cell < 0) continue;
      const g = got[m.cell];
      if (m.all) { g.all = true; continue; }
      m.hits.forEach((j) => g.hits.add(j));
      g.n++;
      g.len += m.len;
    }
    // One dot is never enough, however fat the crayon.
    return got.map((g, j) => g.all || ((g.n > 1 || g.len > 20) && g.hits.size >= ENOUGH * page.cells[j].spots.length));
  }

  function onInk(strokes, svg, api) {
    if (!page || page.svg !== svg || !svg.contains(page.marks)) return;
    const { cells, marks, ask, bn } = page;
    const on = colored(strokes);
    const wrong = cells.filter((c, j) => on[j] && !c.on);
    const left = cells.filter((c, j) => c.on && !on[j]).length;
    const solved = !wrong.length && !left;

    marks.innerHTML = '';
    ask.setAttribute('visibility', solved ? 'hidden' : 'visible');
    const say = (attrs, text) => {
      const t = el('text', Object.assign({ 'font-weight': 700 }, attrs), marks);
      if (bn) { t.setAttribute('font-family', BN_FONT); t.setAttribute('lang', 'bn'); }
      t.textContent = text;
    };
    if (solved) {
      el('rect', { x: 40, y: 62, width: 920, height: 86, rx: 24, fill: ACCENT, 'data-reveal': '' }, marks);
      say({ x: 500, y: 123, 'font-size': 52, 'text-anchor': 'middle', fill: '#fff' }, page.answer);
    } else if (wrong.length) {
      for (const c of wrong) {
        el('circle', { cx: c.cx, cy: c.cy, r: page.ring, fill: 'none', stroke: '#fff', 'stroke-width': 9, opacity: 0.85 }, marks);
        el('circle', { cx: c.cx, cy: c.cy, r: page.ring, fill: 'none', stroke: OOPS, 'stroke-width': 4, 'stroke-dasharray': '10 8', 'data-oops': '' }, marks);
      }
      say({ x: 960, y: 100, 'font-size': 30, 'text-anchor': 'end', fill: OOPS }, bn ? 'আবার দেখো!' : 'Look again!');
      say({ x: 960, y: 136, 'font-size': 25, 'text-anchor': 'end', fill: OOPS }, bn ? 'গোল দাগের ঘর মুছে দাও 🧽' : 'Rub out the ringed ones 🧽');
    } else if (left <= 3) { // helps to find a missed or half-coloured cell
      say({ x: 960, y: 118, 'font-size': 30, 'text-anchor': 'end', fill: ACCENT, 'data-left': left }, bn ? `আর ${api.toBn(left)}টা বাকি!` : `Only ${left} to go!`);
    }
    if (solved && !page.done) {
      page.done = true;
      api.celebrate();
    }
  }

  // Home tile: a little finished page.
  function tile(i) {
    const P = PAGES[i];
    const bits = rowsOf(P.tile);
    const n = Math.max(bits[0].length, bits.length);
    const u = 200 / n;
    const x0 = (200 - bits[0].length * u) / 2;
    const y0 = (200 - bits.length * u) / 2;
    const svg = el('svg', { viewBox: '-4 -4 208 208', 'aria-hidden': 'true' });
    bits.forEach((row, r) => [...row].forEach((b, c) => {
      el('rect', {
        x: x0 + c * u + 1.5, y: y0 + r * u + 1.5, width: u - 3, height: u - 3, rx: 4,
        fill: 'currentColor', opacity: b === '#' ? 1 : 0.13,
      }, svg);
    }));
    return svg;
  }

  (window.EXTRA_SETS = window.EXTRA_SETS || []).push({
    id: 'hidden',
    title: 'Hidden Picture',
    chip: '🔍',
    accent: ACCENT,
    place: 'puzzles',
    subtitle: 'new every time',
    fresh: true,
    coloring: true,
    count: PAGES.length,
    label: (i) => PAGES[i].label,
    tile,
    build,
    onInk,
  });
})();
