// Add & Take Away: first sums with pictures to count, easy to hard. Every
// number stands under its own group of pictures, and the answer goes in the
// big box. The pages are fixed, so the child's writing is saved per page.
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#1f2937';
  const ACCENT = '#2563eb';
  const TINT = '#eff6ff';
  const LINE = '#bfdbfe';
  const CROSS = '#dc2626';

  const ADD = 'How many in all? Write the number.';
  const TAKE = 'How many are left? Write the number.';

  // Four sums on each page, each with its picture. The answer of the first one
  // is dotted, to trace. Writing is saved by page number: add new pages at the end.
  // short: the name for the toolbar, when the whole one doesn't fit there.
  const PAGES = [
    { name: 'Add 1', hint: ADD, sums: [['1+1', '🍎'], ['2+1', '🐟'], ['3+1', '🎈'], ['4+1', '🐞']] },
    { name: 'Up to 5', hint: ADD, sums: [['1+2', '🌸'], ['2+2', '🚗'], ['1+3', '🍓'], ['3+2', '🐥']] },
    { name: 'Add 0', hint: ADD, sums: [['3+0', '🐢'], ['5+0', '🍪'], ['0+2', '🦋'], ['0+4', '⚽']] },
    { name: '1 more', hint: ADD, sums: [['5+1', '🍊'], ['6+1', '🐝'], ['7+1', '⭐'], ['8+1', '🧁']] },
    { name: 'Doubles', hint: ADD, sums: [['2+2', '🐸'], ['3+3', '🌼'], ['4+4', '🐠'], ['5+5', '🍌']] },
    { name: 'Up to 8', hint: ADD, sums: [['4+2', '🐞'], ['3+4', '🍎'], ['5+3', '🐥'], ['2+6', '🎈']] },
    { name: 'Up to 10', hint: ADD, sums: [['5+4', '🍓'], ['6+2', '🐢'], ['3+7', '🌸'], ['4+5', '🚗']] },
    { name: 'Make 10', hint: ADD, sums: [['5+5', '⭐'], ['9+1', '🐟'], ['7+3', '🍪'], ['4+6', '🦋']] },
    { name: 'Take away 1', short: '− 1', hint: TAKE, sums: [['3-1', '🍌'], ['2-1', '🐸'], ['5-1', '⚽'], ['4-1', '🍊']] },
    { name: 'Take away', short: '− to 5', hint: TAKE, sums: [['4-2', '🐥'], ['5-3', '🌼'], ['3-3', '🍪'], ['5-2', '🐢']] },
    { name: 'Take away more', short: '− to 10', hint: TAKE, sums: [['6-2', '🧁'], ['8-3', '🐠'], ['7-4', '🍌'], ['10-5', '🐝']] },
    { name: 'Mix', hint: 'Look for + and −. Write the number.', sums: [['4+3', '🎈'], ['6-1', '🐸'], ['6+3', '🍎'], ['9-4', '⚽']] },
  ];

  // '3+2' -> { a: 3, b: 2, take: false, n: 5 }
  function read(sum) {
    const [, a, op, b] = /^(\d+)([+-])(\d+)$/.exec(sum);
    const take = op === '-';
    return { a: +a, b: +b, take, n: take ? a - b : +a + +b };
  }

  // Page layout (viewBox 0 0 1000 1333).
  const TOP = 172; // first card, below the instruction
  const CARD_H = 256;
  const PITCH = 272;
  const A = { x: 60, w: 270 }; // the two groups, with their numbers below
  const B = { x: 390, w: 270 };
  const SIGN_X = 360; // + or − between them
  const EQUALS_X = 694;
  const BOX = { x: 734, w: 208 }; // for the answer
  const TRAY_Y = 18; // from the top of the card
  const TRAY_H = 128;
  const NUM_Y = 164;
  const NUM_S = 0.74;

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // The stroke font has only letters and digits, so + − = are lines.
  function sign(parent, ch, x, y, r, color, sw) {
    const d = {
      '+': `M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`,
      '-': `M${x - r} ${y}H${x + r}`,
      '=': `M${x - r} ${y - r * 0.45}H${x + r}M${x - r} ${y + r * 0.45}H${x + r}`,
      x: `M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`,
    }[ch];
    return el('path', { d, fill: 'none', stroke: color, 'stroke-width': sw, 'stroke-linecap': 'round' }, parent);
  }

  function tray(svg, t, y) {
    el('rect', { x: t.x, y, width: t.w, height: TRAY_H, rx: 20, fill: TINT }, svg);
  }

  // n pictures in a tray: up to three in one row, more in two rows.
  function group(svg, api, t, y, n, pic) {
    tray(svg, t, y);
    const rows = n <= 3 ? 1 : 2;
    const per = Math.ceil(n / rows);
    const cell = Math.min(rows === 1 ? 84 : 60, (t.w - 10) / per);
    for (let k = 0; k < n; k++) {
      const r = Math.floor(k / per);
      const inRow = Math.min(per, n - r * per);
      const x = t.x + t.w / 2 + (k % per - (inRow - 1) / 2) * cell;
      api.emoji(svg, pic, x, y + TRAY_H / 2 + (r - (rows - 1) / 2) * 60, cell * 0.86);
    }
  }

  // Taking away: one wide tray with a row of pictures, the last b crossed out.
  function crossed(svg, api, y, a, b, pic) {
    const t = { x: A.x, w: B.x + B.w - A.x };
    tray(svg, t, y);
    const cell = Math.min(108, (t.w - 20) / a);
    const size = Math.min(80, cell * 0.86);
    const cy = y + TRAY_H / 2;
    for (let k = 0; k < a; k++) {
      const x = t.x + t.w / 2 + (k - (a - 1) / 2) * cell;
      const p = api.emoji(svg, pic, x, cy, size);
      if (k < a - b) continue;
      p.setAttribute('opacity', 0.6);
      sign(svg, 'x', x, cy, size * 0.42, '#fff', 10);
      sign(svg, 'x', x, cy, size * 0.42, CROSS, 6);
    }
  }

  // Writes n in the stroke font, centred on (cx, cy).
  function number(svg, api, n, cx, cy, s, look) {
    const str = String(n);
    return api.drawText(svg, str, cx - api.textWidth(str) * s / 2, cy - 50 * s, s, look);
  }

  function card(svg, api, y, sum, pic, model) {
    const { a, b, take, n } = read(sum);
    el('rect', { x: 40, y, width: 920, height: CARD_H, rx: 28, fill: '#fff', stroke: LINE, 'stroke-width': 3 }, svg);
    if (take) {
      crossed(svg, api, y + TRAY_Y, a, b, pic);
    } else {
      group(svg, api, A, y + TRAY_Y, a, pic);
      group(svg, api, B, y + TRAY_Y, b, pic);
    }

    const ny = y + NUM_Y + 50 * NUM_S;
    const look = { color: INK, sw: 9 };
    number(svg, api, a, A.x + A.w / 2, ny, NUM_S, look);
    sign(svg, take ? '-' : '+', SIGN_X, ny, 22, INK, 9);
    number(svg, api, b, B.x + B.w / 2, ny, NUM_S, look);
    sign(svg, '=', EQUALS_X, ny, 18, INK, 9);

    const h = CARD_H - 2 * TRAY_Y;
    el('rect', { x: BOX.x, y: y + TRAY_Y, width: BOX.w, height: h, rx: 20, fill: '#fff', stroke: ACCENT, 'stroke-width': 5 }, svg);
    if (model) {
      const s = Math.min(1.5, (BOX.w - 50) / api.textWidth(String(n)));
      api.startDots(svg, number(svg, api, n, BOX.x + BOX.w / 2, y + CARD_H / 2, s, Object.assign({}, api.DOTTED, { sw: 6, dotGap: 11 })));
    }
  }

  function build(svg, i, api) {
    const P = PAGES[i];
    api.header(svg, `Add & Take Away · ${P.name}`);
    api.pageNumber(svg, i + 1);

    // Instruction, after a + or − badge (both on the mixed page).
    const signs = [...new Set(P.sums.map(([s]) => (read(s).take ? '-' : '+')))];
    signs.forEach((ch, j) => {
      el('circle', { cx: 68 + j * 64, cy: 108, r: 27, fill: ACCENT }, svg);
      sign(svg, ch, 68 + j * 64, 108, 13, '#fff', 6.5);
    });
    el('text', { x: 50 + signs.length * 64, y: 121, 'font-size': 38, 'font-weight': 700, fill: INK }, svg).textContent = P.hint;

    P.sums.forEach(([sum, pic], j) => card(svg, api, TOP + j * PITCH, sum, pic, j === 0));
  }

  // Home tile: the first sum of the page, as dots to count and as numbers.
  function tile(i) {
    const svg = el('svg', { viewBox: '8 4 184 184', 'aria-hidden': 'true' });
    const C = 'currentColor';
    const { a, b, take } = read(PAGES[i].sums[0][0]);

    // Small sums fit in one row; bigger ones get a row for each number.
    const total = take ? a : a + b;
    const rows = !take && total > 5 ? 2 : 1;
    for (let k = 0; k < total; k++) {
      const second = k >= (take ? a - b : a); // the ones added or taken away
      const low = rows === 2 && second;
      const x = rows === 2 ? 32 + (low ? k - a : k) * 34 : 100 + (k - (total - 1) / 2) * 30;
      const y = rows === 2 ? (low ? 73 : 39) : 62;
      if (take && second) sign(svg, 'x', x, y, 9, C, 6);
      else el('circle', { cx: x, cy: y, r: 11, fill: second ? 'none' : C, stroke: C, 'stroke-width': 5 }, svg);
    }

    [[a, 48], [b, 152]].forEach(([n, cx]) => {
      const G = window.GLYPHS[n];
      const g = el('g', {
        transform: `translate(${cx - G.w * 0.35} 102) scale(0.7)`,
        fill: 'none', stroke: C, 'stroke-width': 16, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      }, svg);
      for (const d of G.s) el('path', { d }, g);
    });
    sign(svg, take ? '-' : '+', 100, 137, 17, C, 11);
    return svg;
  }

  (window.EXTRA_SETS = window.EXTRA_SETS || []).push({
    id: 'sums',
    title: 'Add & Take Away',
    chip: '➕',
    accent: ACCENT,
    place: 'abc',
    count: PAGES.length,
    label: (i) => PAGES[i].short || PAGES[i].name,
    tile,
    build,
  });
})();
