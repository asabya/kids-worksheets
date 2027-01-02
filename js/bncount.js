/*
 * গুনে লেখো (count and write): count the things and write how many in Bengali
 * digits. The pages go from ১–৩ up to ২০ in ten frames, then come trains whose
 * numbers run on, with some wagons left empty.
 *
 * The first empty box on a page has a dotted number to trace, to show what to
 * do. The digits are the same strokes as on the বাংলা সংখ্যা pages (js/glyphs.js).
 * A page is the same each time it opens, and its writing is saved by index, so
 * add new pages at the end.
 */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#1f2937';
  const ACCENT = '#0d9488';
  const TINT = '#f0fdfa';
  const LINE = '#99f6e4';
  const BN_FONT = '"Kohinoor Bangla", "Bangla Sangam MN", "Noto Sans Bengali", "Hind Siliguri", sans-serif';
  const toBn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);

  const COUNT = 'গুনে সংখ্যাটি ঘরে লেখো।';
  const TENS = 'ভরা ছকে ১০টি আছে। গুনে সংখ্যাটি লেখো।';
  const TRAIN = 'খালি বগিতে ঠিক সংখ্যাটি লেখো।';

  // look: 'rows' has one group in a row with its box beside it, 'cards' has two
  // groups in a row with the box under each, 'frames' has ten frames, 'train'
  // has the missing numbers. from, to: the numbers on the page, also shown
  // along the bottom to look at. groups: [thing, how many].
  // trains: [first number, which wagons are empty (from 0)].
  const PAGES = [
    { look: 'rows', from: 1, to: 3, groups: [['🐘', 1], ['🐟', 3], ['🦆', 2], ['🥭', 3]] },
    { look: 'rows', from: 1, to: 5, groups: [['🐄', 2], ['🎈', 5], ['🌻', 3], ['⛵', 1], ['🍌', 4]] },
    { look: 'cards', from: 1, to: 5, groups: [['🦋', 4], ['🐯', 1], ['🥥', 5], ['🛺', 2], ['🦜', 3], ['⭐', 5]] },
    { look: 'rows', from: 6, to: 10, groups: [['🌸', 6], ['🐞', 8], ['🍋', 7], ['🐠', 10], ['⚽', 9]] },
    { look: 'cards', from: 6, to: 10, groups: [['🐥', 8], ['🥕', 6], ['🍪', 10], ['🐸', 7], ['🍅', 9], ['🌙', 8]] },
    { look: 'cards', from: 1, to: 10, groups: [['🐢', 5], ['🍊', 8], ['🚌', 3], ['🐜', 10], ['🍓', 7], ['🌳', 1]] },
    { look: 'cards', from: 1, to: 10, groups: [['🐝', 9], ['🐒', 2], ['🍆', 6], ['☂️', 4], ['🌼', 10], ['🐌', 7]] },
    { look: 'frames', from: 11, to: 15, groups: [['🍎', 11], ['🐟', 13], ['🌸', 12], ['⚽', 15], ['🐥', 14]] },
    { look: 'frames', from: 16, to: 20, groups: [['🥭', 16], ['🐞', 18], ['⭐', 20], ['🐸', 17], ['🍓', 19]] },
    { look: 'train', from: 1, to: 10, wagons: 4, trains: [[1, [2]], [3, [1]], [5, [2]], [6, [3]], [7, [1]]] },
    { look: 'train', from: 1, to: 10, wagons: 5, trains: [[1, [1, 3]], [3, [2, 4]], [5, [0, 3]], [6, [1, 4]], [4, [0, 2]]] },
    { look: 'train', from: 9, to: 20, wagons: 4, trains: [[11, [2]], [9, [1, 3]], [14, [0, 2]], [16, [1, 3]], [17, [0, 3]]] },
  ];
  const range = (i) => `${toBn(PAGES[i].from)}–${toBn(PAGES[i].to)}`;

  // How 1 to 10 things stand in the lines of a card.
  const LINES = [[1], [2], [3], [2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [5, 4], [5, 5]];
  const TRAIN_COLORS = ['#f87171', '#60a5fa', '#fbbf24', '#4ade80', '#c084fc'];

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function bnText(parent, str, attrs) {
    const t = el('text', Object.assign({ 'font-family': BN_FONT, lang: 'bn' }, attrs), parent);
    t.textContent = str;
    return t;
  }

  function thing(g, ch, x, y, size) {
    const t = el('text', { x, y, 'font-size': size, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g);
    t.textContent = ch;
  }

  // ---------------------------------------------------------------------------
  // Parts of a page
  // ---------------------------------------------------------------------------

  // A number in the middle of a box: solid, or dotted to trace.
  function number(g, api, n, b, dotted) {
    const str = toBn(n);
    const w = api.textWidth(str);
    const s = Math.min(1.1, (b.h - 46) / 100, (b.w - 44) / w);
    const x = b.x + (b.w - w * s) / 2;
    const y = b.y + (b.h - 100 * s) / 2;
    const paths = api.drawText(g, str, x, y, s, dotted ? api.DOTTED : { color: INK, sw: 9 });
    if (dotted) api.startDots(g, paths);
  }

  // The empty box to write in.
  function answerBox(g, api, n, b, model) {
    el('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 18, fill: '#fff', stroke: ACCENT, 'stroke-width': 3 }, g);
    if (model) number(g, api, n, b, true);
  }

  // n things in lines, in the middle of the area a.
  function things(g, ch, n, lines, a, max) {
    const cell = Math.min(max, a.w / Math.max(...lines), a.h / lines.length);
    lines.forEach((count, r) => {
      const y = a.y + a.h / 2 + (r - (lines.length - 1) / 2) * cell;
      for (let c = 0; c < count; c++) {
        thing(g, ch, a.x + a.w / 2 + (c - (count - 1) / 2) * cell, y, cell * 0.72);
      }
    });
  }

  // Two ten frames side by side; the first one is always full.
  function tenFrames(g, ch, n, a) {
    const gap = 20;
    const cell = Math.min((a.w - gap) / 10, a.h / 2);
    const top = a.y + a.h / 2 - cell;
    for (let f = 0; f < 2; f++) {
      const x = a.x + f * (5 * cell + gap);
      el('rect', { x, y: top, width: 5 * cell, height: 2 * cell, rx: 10, fill: '#fff', stroke: '#9ca3af', 'stroke-width': 2.5 }, g);
      let d = `M${x} ${top + cell}h${5 * cell}`;
      for (let c = 1; c < 5; c++) d += `M${x + c * cell} ${top}v${2 * cell}`;
      el('path', { d, stroke: '#d1d5db', 'stroke-width': 2, fill: 'none' }, g);
      for (let k = 0; k < Math.min(10, n - f * 10); k++) {
        thing(g, ch, x + (k % 5 + 0.5) * cell, top + (Math.floor(k / 5) + 0.5) * cell, cell * 0.7);
      }
    }
  }

  function wheel(g, x, y, r) {
    el('circle', { cx: x, cy: y, r, fill: '#e5e7eb', stroke: INK, 'stroke-width': 3.5 }, g);
    el('circle', { cx: x, cy: y, r: r * 0.28, fill: INK }, g);
  }

  // An engine in a 150 x 170 box, driving to the left. The wheels stand on its
  // bottom line.
  function engine(parent, x, y, color, k) {
    const g = el('g', {
      transform: `translate(${x} ${y}) scale(${k || 1})`,
      stroke: INK, 'stroke-width': 3.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round',
    }, parent);
    el('path', { d: 'M30 62L24 28H58L52 62Z', fill: '#e5e7eb' }, g); // chimney
    el('path', { d: 'M18 150L4 150L18 122Z', fill: '#e5e7eb' }, g); // front guard
    el('path', { d: 'M90 62H36Q16 62 16 84V140H90Z', fill: color }, g);
    el('path', { d: 'M88 22H140V140H88Z', fill: color }, g);
    el('path', { d: 'M78 22H148', 'stroke-width': 9 }, g);
    el('rect', { x: 100, y: 40, width: 28, height: 34, rx: 5, fill: '#fff' }, g);
    el('circle', { cx: 34, cy: 86, r: 8, fill: '#fef08a' }, g);
    wheel(g, 40, 148, 20);
    wheel(g, 112, 142, 26);
  }

  // A wagon with its number, or empty to write in.
  function wagon(g, api, n, b, color, empty, model) {
    el('path', { d: `M${b.x - 14} ${b.y + b.h - 16}h14`, stroke: INK, 'stroke-width': 7 }, g);
    wheel(g, b.x + 36, b.y + b.h + 8, 17);
    wheel(g, b.x + b.w - 36, b.y + b.h + 8, 17);
    el('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 14, fill: color, stroke: INK, 'stroke-width': 3.5 }, g);
    el('rect', { x: b.x + 9, y: b.y + 9, width: b.w - 18, height: b.h - 18, rx: 8, fill: '#fff', 'fill-opacity': empty ? 1 : 0.72 }, g);
    if (!empty || model) number(g, api, n, b, empty);
  }

  // The page's numbers along the bottom, for a child who forgets one's shape.
  function numberStrip(svg, api, P) {
    const count = P.to - P.from + 1;
    const step = Math.min(P.from > 10 ? 124 : 92, 920 / count);
    const s = 0.34;
    for (let k = 0; k < count; k++) {
      const str = toBn(P.from + k);
      const x = api.PW / 2 + (k - (count - 1) / 2) * step - api.textWidth(str) * s / 2;
      api.drawText(svg, str, x, 1204, s, { color: ACCENT, sw: 4 });
    }
  }

  // ---------------------------------------------------------------------------
  // Pages
  // ---------------------------------------------------------------------------

  const AREA = { x: 40, y: 130, w: 920, h: 1046 };

  function countPage(svg, api, P) {
    const cols = P.look === 'cards' ? 2 : 1;
    const rows = P.groups.length / cols;
    const gap = 16;
    const w = (AREA.w - (cols - 1) * gap) / cols;
    const h = (AREA.h - (rows - 1) * gap) / rows;
    P.groups.forEach(([ch, n], k) => {
      const x = AREA.x + (k % cols) * (w + gap);
      const y = AREA.y + Math.floor(k / cols) * (h + gap);
      const g = el('g', { class: 'bncount-group', 'data-answer': n }, svg);
      el('rect', { x, y, width: w, height: h, rx: 24, fill: TINT, stroke: LINE, 'stroke-width': 2.5 }, g);
      if (P.look === 'cards') {
        things(g, ch, n, LINES[n - 1], { x: x + 14, y: y + 10, w: w - 28, h: h - 176 }, 128);
        answerBox(g, api, n, { x: x + w / 2 - 110, y: y + h - 162, w: 220, h: 148 }, k === 0);
        return;
      }
      const box = { x: x + w - 226, y: y + 16, w: 210, h: h - 32 };
      const a = { x: x + 18, y: y + 14, w: w - 262, h: h - 28 };
      answerBox(g, api, n, box, k === 0);
      if (P.look === 'frames') tenFrames(g, ch, n, a);
      else things(g, ch, n, n > 5 ? [5, n - 5] : [n], a, 150); // a full line is five
    });
    numberStrip(svg, api, P);
  }

  function trainPage(svg, api, P) {
    const h = 210;
    const ex = 150; // room for the engine
    const gap = 16;
    const w = (AREA.w - ex - P.wagons * gap) / P.wagons;
    P.trains.forEach(([first, empty], k) => {
      const y = AREA.y + 20 + k * (h + 12);
      const g = el('g', { class: 'bncount-train' }, svg);
      el('path', { d: `M${AREA.x} ${y + 169}H${AREA.x + AREA.w}`, stroke: '#9ca3af', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
      engine(g, AREA.x, y, TRAIN_COLORS[k]);
      for (let c = 0; c < P.wagons; c++) {
        const b = { x: AREA.x + ex + gap + c * (w + gap), y: y + 2, w, h: 142 };
        const blank = empty.includes(c);
        wagon(g, api, first + c, b, TRAIN_COLORS[k], blank, k === 0 && c === empty[0]);
      }
    });
  }

  function build(svg, i, api) {
    const P = PAGES[i];
    const grey = { 'font-size': 26, fill: '#9ca3af', 'font-weight': 700 };
    bnText(svg, `গুনে লেখো · ${range(i)}`, Object.assign({ x: 40, y: 40 }, grey));
    bnText(svg, 'নাম', Object.assign({ x: 620, y: 40 }, grey));
    el('line', { x1: 690, x2: 960, y1: 40, y2: 40, stroke: '#d1d5db', 'stroke-width': 2 }, svg);
    bnText(svg, P.look === 'train' ? TRAIN : P.look === 'frames' ? TENS : COUNT,
      { x: 40, y: 102, 'font-size': 38, 'font-weight': 600, fill: INK });
    if (P.look === 'train') trainPage(svg, api, P);
    else countPage(svg, api, P);
    api.pageNumber(svg, toBn(i + 1));
  }

  // Home tile: the page's first thing, or its train, over its numbers.
  function tile(i) {
    const P = PAGES[i];
    const svg = el('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' });
    if (P.look === 'train') {
      engine(svg, 4, 8, TRAIN_COLORS[i % 5], 0.64);
      const g = el('g', { transform: 'translate(112 20)' }, svg);
      el('path', { d: 'M-12 70H4', stroke: INK, 'stroke-width': 5 }, g);
      wheel(g, 20, 87, 11);
      wheel(g, 60, 87, 11);
      el('rect', { x: 0, y: 0, width: 80, height: 82, rx: 9, fill: '#fff', stroke: INK, 'stroke-width': 3.5 }, g);
      el('text', { x: 40, y: 59, 'font-size': 52, 'font-weight': 700, 'text-anchor': 'middle', fill: ACCENT }, g).textContent = '?';
    } else {
      thing(svg, P.groups[0][0], 100, 62, 100);
    }
    bnText(svg, range(i), { x: 100, y: 184, 'font-size': 56, 'font-weight': 700, 'text-anchor': 'middle', fill: 'currentColor' });
    return svg;
  }

  (window.EXTRA_SETS = window.EXTRA_SETS || []).push({
    id: 'bncount',
    title: 'গুনে লেখো',
    chip: '৫',
    accent: ACCENT,
    place: 'bangla',
    count: PAGES.length,
    label: range,
    tile,
    build,
  });
})();
