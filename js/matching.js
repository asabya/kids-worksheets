/*
 * Matching pages: two columns of cards, and the child draws a line from each
 * card on the left to its partner on the right. Every page is new each time
 * it opens (fresh), so build() picks random items and a random order.
 *
 * onInk() looks at where each stroke starts and ends: a stroke from near a
 * left card to near its right partner (either way round) ticks that pair.
 */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#1f2937';
  const ACCENT = '#8b5cf6';
  const CARD_FILL = '#f5f3ff';
  const CARD_LINE = '#c4b5fd';
  const GOOD = '#16a34a';

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  const shuffle = (a) => {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const toBn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
  const BN_FONT = '"Kohinoor Bangla", "Bangla Sangam MN", "Noto Sans Bengali", "Hind Siliguri", sans-serif';

  // ---------------------------------------------------------------------------
  // Single-stroke letters (the same glyphs and spacing as drawText in app.js),
  // kept here so the home tiles, which get no api, can use them too.
  // ---------------------------------------------------------------------------

  const isDigit = (ch) => /[0-9০-৯]/.test(ch);
  function layout(str) {
    const G = window.GLYPHS;
    const chars = [...str];
    const items = [];
    let cx = 0;
    chars.forEach((ch, i) => {
      const gl = G[ch] || G[' '];
      gl.s.forEach((d) => items.push({ d, ox: cx }));
      const next = chars[i + 1];
      if (next) cx += gl.w + (isDigit(ch) && isDigit(next) ? 30 : window.GLYPH_GAP);
      else cx += gl.w;
    });
    return { items, w: cx };
  }
  const textW = (str) => layout(str).w;
  // Top line of the glyphs at y; cap height is 100 glyph units.
  function strokeText(parent, str, x, y, s, color, sw) {
    const g = el('g', {
      transform: `translate(${x} ${y}) scale(${s})`, fill: 'none', stroke: color,
      'stroke-width': sw / s, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, parent);
    for (const it of layout(str).items) el('path', { d: it.d, transform: `translate(${it.ox} 0)` }, g);
    return g;
  }

  // ---------------------------------------------------------------------------
  // Card contents. A spec is { t: kind, v: value }; draw() centres it on
  // (cx, cy). k scales it (1 on the page, smaller in home tiles).
  // ---------------------------------------------------------------------------

  const emojiText = (g, ch, x, y, size) => {
    const t = el('text', { x, y, 'font-size': size, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g);
    t.textContent = ch;
    return t;
  };

  // bold thickens the stroke letters (home tiles are small).
  function draw(g, spec, cx, cy, k, color, bold) {
    const c = color || INK;
    const B = bold || 1;
    const v = spec.v;
    switch (spec.t) {
      case 'cap': { // capital letter or number, English or Bengali digits
        const s = 0.72 * k;
        strokeText(g, v, cx - (textW(v) * s) / 2, cy - 50 * s, s, c, 8 * k * B);
        break;
      }
      case 'small': { // small letter; all sit on the same baseline
        const s = 0.62 * k;
        strokeText(g, v, cx - (textW(v) * s) / 2, cy - 70 * s, s, c, 8 * k * B);
        break;
      }
      case 'word': {
        const s = Math.min(0.5, 220 / textW(v)) * k;
        strokeText(g, v, cx - (textW(v) * s) / 2, cy - 70 * s, s, c, 6.5 * k * B);
        break;
      }
      case 'emoji':
        emojiText(g, v, cx, cy + 4 * k, 100 * k);
        break;
      case 'pic': { // a picture with its Bengali word under it
        emojiText(g, v, cx, cy - 14 * k, 80 * k);
        const t = el('text', {
          x: cx, y: cy + 50 * k, 'font-size': 26 * k, 'font-family': BN_FONT, 'font-weight': 500,
          'text-anchor': 'middle', fill: '#6b7280',
        }, g);
        t.textContent = spec.w;
        break;
      }
      case 'shadow': { // the picture as a dark silhouette
        const t = emojiText(g, v, cx, cy + 4 * k, 100 * k);
        t.setAttribute('style', 'filter: brightness(0)');
        t.setAttribute('opacity', '0.82');
        break;
      }
      case 'bn': {
        const t = el('text', {
          x: cx, y: cy + 6 * k, 'font-size': 92 * k, 'font-family': BN_FONT, 'font-weight': 600,
          'text-anchor': 'middle', 'dominant-baseline': 'central', fill: c,
        }, g);
        t.textContent = v;
        break;
      }
      case 'count': { // v copies of the picture spec.e, in one or two rows
        const n = v;
        const rows = n <= 5 ? 1 : 2;
        const per = Math.ceil(n / rows);
        const cell = Math.min(n <= 3 ? 80 : 64, 236 / per) * k;
        const size = cell * 0.84;
        let left = n;
        for (let r = 0; r < rows; r++) {
          const inRow = r === rows - 1 ? left : per;
          left -= inRow;
          const y = cy + (rows === 1 ? 0 : (r - 0.5) * cell * 1.02);
          for (let j = 0; j < inRow; j++) {
            emojiText(g, spec.e, cx + (j - (inRow - 1) / 2) * cell, y + 2 * k, size);
          }
        }
        break;
      }
      default:
    }
  }

  // ---------------------------------------------------------------------------
  // Page kinds. make() returns N random [left, right] pairs.
  // ---------------------------------------------------------------------------

  const N = 6; // pairs per page

  // Picture words for English pages: [word, picture].
  const PIC_WORDS = [
    ['ant', '🐜'], ['apple', '🍎'], ['ball', '⚽'], ['bee', '🐝'], ['bus', '🚌'], ['cake', '🍰'],
    ['car', '🚗'], ['cat', '🐱'], ['cow', '🐄'], ['dog', '🐶'], ['duck', '🦆'], ['egg', '🥚'],
    ['fish', '🐟'], ['frog', '🐸'], ['hat', '🎩'], ['hen', '🐔'], ['juice', '🧃'], ['key', '🔑'],
    ['kite', '🪁'], ['lion', '🦁'], ['moon', '🌙'], ['nest', '🪺'], ['owl', '🦉'], ['pig', '🐷'],
    ['queen', '👸'], ['star', '⭐'], ['sun', '☀️'], ['tree', '🌳'], ['van', '🚐'], ['whale', '🐳'],
    ['zebra', '🦓'], ['bear', '🐻'], ['book', '📖'], ['milk', '🥛'], ['shoe', '👟'], ['ship', '🚢'],
  ];
  // First-letter pictures (X is left out: x-ray is no fun).
  const FIRST = {
    A: ['🍎', '🐜'], B: ['⚽', '🐝', '🚌', '🐻'], C: ['🐱', '🚗', '🐄', '🍰'], D: ['🐶', '🦆'],
    E: ['🥚'], F: ['🐟', '🐸'], G: ['🍇'], H: ['🎩', '🐔'], I: ['🍦'], J: ['🧃'], K: ['🪁', '🔑'],
    L: ['🦁', '🍋'], M: ['🌙', '🥛'], N: ['🪺'], O: ['🦉', '🐙'], P: ['🐷'], Q: ['👸'], R: ['🌈', '🚀'],
    S: ['☀️', '⭐'], T: ['🌳', '🐯'], U: ['☂️'], V: ['🚐', '🎻'], W: ['🐳'], Y: ['🪀'], Z: ['🦓'],
  };
  // Whole bodies and things with clear outlines, so the shadow still reads.
  const SHADOWS = ['🦒', '🐘', '🐢', '🦋', '🐌', '🦀', '🐇', '🦆', '🐓', '🐟', '🐬', '🦕',
    '🦖', '🐊', '🦔', '🐿️', '🦩', '🐫', '🐈', '🐕', '🐎', '🐙', '🦉', '🐞', '🦜', '🦘',
    '🐁', '🐖', '✈️', '🚲', '🎸', '☂️', '🔑', '✂️', '🍐', '🍌', '🎈', '⭐', '🌵', '🍄'];
  const SAME = ['🍎', '⭐', '🐟', '🌸', '🎈', '🐞', '🍓', '🦋', '🚗', '🐥', '🍌', '⚽', '🐢',
    '🍪', '🐸', '🍊', '🐝', '🧁', '🐠', '🐶', '🐱', '🐰', '🦁', '🐼', '🚀', '🌈', '🍉', '🍦',
    '🎁', '🪁', '🚂', '🌻', '🐧', '🦄', '🍩', '🧸'];
  const FOOD = [['🐰', '🥕'], ['🐵', '🍌'], ['🐶', '🦴'], ['🐭', '🧀'], ['🐼', '🎋'], ['🐿️', '🌰'],
    ['🐻', '🍯'], ['🐝', '🌸'], ['🐄', '🌾'], ['🐱', '🐟'], ['🐦', '🪱'], ['🐨', '🌿'], ['🐴', '🍎'],
    ['🐔', '🌽']];
  const COUNTERS = ['🍎', '⭐', '🐟', '🌸', '🎈', '🐞', '🍓', '🦋', '🚗', '🐥', '🍌', '⚽', '🐢',
    '🍪', '🌼', '🐸', '🍊', '🐝', '🧁', '🐠'];

  // Bengali letters whose picture word starts with that letter, one per picture.
  function bnLetters() {
    const B = window.BANGLA;
    const seen = new Set();
    return shuffle(B.vowels.concat(B.consonants)).filter((e) => {
      if ([...e.word][0] !== e.ch || /^img\//.test(e.emoji) || seen.has(e.emoji)) return false;
      seen.add(e.emoji);
      return true;
    });
  }

  const countPairs = (num) => {
    const es = shuffle(COUNTERS);
    return shuffle(range(1, 10)).slice(0, N)
      .map((n, j) => [{ t: 'cap', v: num(n) }, { t: 'count', v: n, e: es[j] }]);
  };

  const KINDS = [
    {
      name: 'Capital and small', label: 'A a', hint: 'Match each capital letter to its small letter.',
      tile: [{ t: 'cap', v: 'A' }, { t: 'small', v: 'a' }],
      make: () => shuffle('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')).slice(0, N)
        .map((L) => [{ t: 'cap', v: L }, { t: 'small', v: L.toLowerCase() }]),
    },
    {
      name: 'Count and match', label: '1 2 3', hint: 'Count the pictures. Match each number.',
      tile: [{ t: 'cap', v: '3' }, { t: 'count', v: 3, e: '🍓' }],
      make: () => countPairs(String),
    },
    {
      name: 'First letter', label: '🍎 A', hint: 'Say the picture. Match it to its first letter.',
      tile: [{ t: 'emoji', v: '🍎' }, { t: 'cap', v: 'A' }],
      make: () => shuffle(Object.keys(FIRST)).slice(0, N)
        .map((L) => [{ t: 'emoji', v: shuffle(FIRST[L])[0] }, { t: 'cap', v: L }]),
    },
    {
      name: 'Picture and word', label: '🐱 cat', hint: 'Read the word. Match it to its picture.',
      tile: [{ t: 'emoji', v: '🐱' }, { t: 'word', v: 'cat' }],
      make: () => shuffle(PIC_WORDS).slice(0, N).map(([w, e]) => [{ t: 'emoji', v: e }, { t: 'word', v: w }]),
    },
    {
      name: 'Same picture', label: '🐶 🐶', hint: 'Match the pictures that are the same.',
      tile: [{ t: 'emoji', v: '🐶' }, { t: 'emoji', v: '🐶' }],
      make: () => shuffle(SAME).slice(0, N).map((e) => [{ t: 'emoji', v: e }, { t: 'emoji', v: e }]),
    },
    {
      name: 'Shadows', label: 'Shadows', hint: 'Match each picture to its shadow.',
      tile: [{ t: 'emoji', v: '🦒' }, { t: 'shadow', v: '🦒' }],
      make: () => shuffle(SHADOWS).slice(0, N).map((e) => [{ t: 'emoji', v: e }, { t: 'shadow', v: e }]),
    },
    {
      name: 'Who eats what', label: '🐰 🥕', hint: 'Match each animal to its food.',
      tile: [{ t: 'emoji', v: '🐰' }, { t: 'emoji', v: '🥕' }],
      make: () => shuffle(FOOD).slice(0, N).map(([a, f]) => [{ t: 'emoji', v: a }, { t: 'emoji', v: f }]),
    },
    {
      name: 'বাংলা সংখ্যা', label: '১ ২ ৩', hint: 'গুনে দেখো, সংখ্যার সাথে মেলাও।',
      tile: [{ t: 'cap', v: '৩' }, { t: 'count', v: 3, e: '🐟' }],
      make: () => countPairs(toBn),
    },
    {
      name: 'বর্ণ আর ছবি', label: 'ক 🍌', hint: 'অক্ষরের সাথে তার ছবি মেলাও।',
      tile: [{ t: 'bn', v: 'ক' }, { t: 'emoji', v: '🍌' }],
      make: () => bnLetters().slice(0, N).map((e) => [{ t: 'bn', v: e.ch }, { t: 'pic', v: e.emoji, w: e.word }]),
    },
  ];

  // ---------------------------------------------------------------------------
  // Page layout
  // ---------------------------------------------------------------------------

  const TOP = 210; // first card row
  const BOTTOM = 1240;
  const CARD_W = 250;
  const CARD_H = 138;
  const LX = 60; // left cards
  const RX = 1000 - 60 - CARD_W; // right cards
  const L_DOT = LX + CARD_W + 28; // dot centres, past the cards' inner edges
  const R_DOT = RX - 28;
  const DOT_R = 15;
  const REACH = 60; // how near a line's end must be to a card or its dot

  const rowY = (j, n) => {
    const pitch = (BOTTOM - TOP) / n;
    return TOP + pitch * j + (pitch - CARD_H) / 2;
  };

  // A right-column order where no item sits straight across from its partner.
  function derange(n) {
    for (;;) {
      const p = shuffle(range(0, n - 1));
      if (p.every((v, j) => v !== j)) return p;
    }
  }

  function card(g, x, y, dotX, line, dot) {
    el('rect', { x, y, width: CARD_W, height: CARD_H, rx: 22, fill: line ? 'none' : CARD_FILL, stroke: line || CARD_LINE, 'stroke-width': line ? 5 : 3 }, g);
    el('circle', { cx: dotX, cy: y + CARD_H / 2, r: DOT_R, fill: dot || INK, stroke: '#fff', 'stroke-width': 4 }, g);
  }

  // Hit box: a card and its dot.
  const box = (x, y, dotX) => ({
    x0: Math.min(x, dotX - DOT_R), x1: Math.max(x + CARD_W, dotX + DOT_R), y0: y, y1: y + CARD_H,
  });
  const dist = (b, [px, py]) => Math.hypot(Math.max(b.x0 - px, 0, px - b.x1), Math.max(b.y0 - py, 0, py - b.y1));
  function nearest(boxes, p) {
    let best = -1;
    let bd = REACH;
    boxes.forEach((b, j) => { const d = dist(b, p); if (d <= bd) { bd = d; best = j; } });
    return best;
  }

  let page = null; // the page on show: { svg, marks, left, right, partner, ys, done }

  function build(svg, i, api) {
    const K = KINDS[i];
    const pairs = K.make();
    const n = pairs.length;
    api.header(svg, `Matching · ${K.name}`);
    api.pageNumber(svg, i + 1);

    // Instruction, after a little dot-to-dot line.
    const iy = 108;
    el('circle', { cx: 52, cy: iy, r: 9, fill: INK }, svg);
    el('path', { d: `M64 ${iy} C 82 ${iy - 18}, 100 ${iy + 18}, 118 ${iy}`, fill: 'none', stroke: ACCENT, 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
    el('circle', { cx: 130, cy: iy, r: 9, fill: INK }, svg);
    el('text', { x: 158, y: iy + 13, 'font-size': 38, 'font-weight': 700, fill: INK }, svg).textContent = 'Draw a line to match.';
    const hint = el('text', { x: 158, y: iy + 54, 'font-size': 26, fill: '#6b7280', 'font-weight': 500 }, svg);
    if (/[\u0980-\u09ff]/.test(K.hint)) hint.setAttribute('font-family', BN_FONT);
    hint.textContent = K.hint;

    const order = derange(n); // order[j]: the pair whose right card is in row j
    const g = el('g', {}, svg);
    const left = [];
    const right = [];
    const partner = []; // partner[left row] = right row
    const ys = [];
    for (let j = 0; j < n; j++) {
      const y = rowY(j, n);
      ys.push(y);
      card(g, LX, y, L_DOT);
      draw(g, pairs[j][0], LX + CARD_W / 2, y + CARD_H / 2, 1);
      left.push(box(LX, y, L_DOT));
      card(g, RX, y, R_DOT);
      draw(g, pairs[order[j]][1], RX + CARD_W / 2, y + CARD_H / 2, 1);
      right.push(box(RX, y, R_DOT));
      partner[order[j]] = j;
    }
    const marks = el('g', { 'pointer-events': 'none' }, svg);
    page = { svg, marks, left, right, partner, ys, done: false };
  }

  function tick(g, cx, cy) {
    el('circle', { cx, cy, r: 20, fill: GOOD, stroke: '#fff', 'stroke-width': 3 }, g);
    el('path', { d: `M${cx - 9} ${cy + 1} L${cx - 2} ${cy + 8} L${cx + 10} ${cy - 7}`, fill: 'none', stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  }

  function onInk(strokes, svg, api) {
    if (!page || page.svg !== svg || !svg.contains(page.marks)) return;
    const { marks, left, right, partner, ys } = page;
    marks.innerHTML = '';
    const matched = new Set();
    for (const s of strokes) {
      if (!s.pts || s.pts.length < 2) continue;
      const a = s.pts[0];
      const b = s.pts[s.pts.length - 1];
      for (const [p, q] of [[a, b], [b, a]]) {
        const l = nearest(left, p);
        if (l >= 0 && nearest(right, q) === partner[l]) matched.add(l);
      }
    }
    for (const l of matched) {
      const r = partner[l];
      card(marks, LX, ys[l], L_DOT, GOOD, GOOD);
      card(marks, RX, ys[r], R_DOT, GOOD, GOOD);
      tick(marks, LX + 4, ys[l] + 4);
      tick(marks, RX + CARD_W - 4, ys[r] + 4);
    }
    if (matched.size === left.length && !page.done) {
      page.done = true;
      api.celebrate();
    }
  }

  // Home tile: two items joined by a line, dot to dot.
  function tile(i) {
    const K = KINDS[i];
    const svg = el('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' });
    const C = 'currentColor';
    el('path', { d: 'M100 48 C 150 48, 50 152, 100 152', fill: 'none', stroke: C, 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0.45 }, svg);
    el('circle', { cx: 100, cy: 48, r: 11, fill: C }, svg);
    el('circle', { cx: 100, cy: 152, r: 11, fill: C }, svg);
    const [a, b] = K.tile;
    draw(svg, a, 46, 48, 0.8, C, 1.8);
    draw(svg, b, 154, 152, b.t === 'count' ? 0.44 : 0.8, C, 1.8);
    return svg;
  }

  (window.EXTRA_SETS = window.EXTRA_SETS || []).push({
    id: 'match',
    title: 'Matching',
    chip: '🔗',
    accent: ACCENT,
    place: 'puzzles',
    subtitle: 'new every time',
    fresh: true,
    count: KINDS.length,
    label: (i) => KINDS[i].label,
    tile,
    build,
    onInk,
  });
})();
