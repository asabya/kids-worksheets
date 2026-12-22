/*
 * Letter Hunt pages: look-alike letters all over the page, and the child
 * draws a circle round every one that matches the big letter at the top.
 * Every page is new each time it opens (fresh): build() picks the letter to
 * find, how many there are and where they go. Letters are never rotated,
 * because a turned b is a q.
 *
 * onInk() works everything out again from all the strokes. A stroke is a
 * circle when it comes back near its own start (see findLoop), and it holds
 * the letters whose centres it goes round:
 *   one letter to find   -> found (circling it twice still counts once)
 *   one other letter     -> a "?" and a small hint
 *   several letters      -> a small hint
 * Wrong circles never block the end: the page is finished when every letter
 * to find has its own circle, whatever else was drawn.
 *
 * Each letter is a <g class="hunt-letter"> with data-ch, data-target (1 or
 * 0), its centre data-cx, data-cy and its size data-w, data-h in page units.
 */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#1f2937';
  const GREY = '#6b7280';
  const ACCENT = '#9f1239';
  const TINT = '#fff1f2';
  const GOOD = '#16a34a';
  const HINT = '#d97706';
  const BN_FONT = '"Kohinoor Bangla", "Bangla Sangam MN", "Noto Sans Bengali", "Hind Siliguri", sans-serif';

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // ---------------------------------------------------------------------------
  // Page kinds. Each page uses one of the groups; one letter of the group is
  // the one to find and the others are mixed in with it. The home tile shows
  // the first two letters of `tile`.
  // ---------------------------------------------------------------------------

  const KINDS = [
    { label: 'b d p q', tile: 'bd', groups: ['bdpq'] },
    { label: 'm n u h', tile: 'nu', groups: ['mnuh'] },
    { label: 'E F L T', tile: 'EF', groups: ['EFLT', 'OQCG', 'MNWV', 'PRBD'], name: 'Capitals' },
    { label: 'i l t j', tile: 'ij', groups: ['iltj'] },
    { label: '6 9 2 5', tile: '69', groups: ['6925'] },
    { label: 'a b c', tile: 'ag', mixed: 7, name: 'Small letters' },
    { label: 'ব র ক ঝ', tile: 'বর', groups: ['বরকঝ'], bn: true },
    { label: 'ড ঢ ঙ উ', tile: 'ডউ', groups: ['ডঢঙউ'], bn: true },
  ];

  // ---------------------------------------------------------------------------
  // Page
  // ---------------------------------------------------------------------------

  // The letters sit in a loose grid, one per cell, each moved a little.
  const AREA = { x: 40, y: 236, cols: 5, rows: 5, cw: 184, ch: 202 };
  const SHIFT = 22; // how far a letter may move from the middle of its cell
  const TARGETS = [5, 8]; // how many letters to find
  const EMPTY = 3; // at most this many cells stay empty
  const SCALE = 0.85;
  const BN_SCALE = 0.78; // Bengali letters are wider

  // Draws ch with the middle of its ink at (cx, cy). Returns its <g> and size.
  function letter(parent, ch, cx, cy, s, color, sw, api) {
    const g = el('g', {}, parent);
    const bn = window.BN_STROKES[ch];
    if (bn) {
      el('path', {
        d: bn.d, transform: `scale(${s})`, fill: 'none', stroke: color, 'stroke-width': sw / s,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      }, g);
    } else {
      api.drawText(g, ch, 0, 0, s, { color, sw });
    }
    const b = g.getBBox();
    g.setAttribute('transform', `translate(${cx - b.x - b.width / 2} ${cy - b.y - b.height / 2})`);
    return { g, w: b.width, h: b.height };
  }

  const lastFind = {}; // page index -> the letter it asked for last time
  let page = null; // the page on show

  function build(svg, i, api) {
    const K = KINDS[i];
    const group = K.mixed
      ? api.shuffle([...'abcdefghijklmnopqrstuvwxyz']).slice(0, K.mixed)
      : [...api.pick(K.groups)];
    const find = api.pick(group.filter((ch) => ch !== lastFind[i]));
    lastFind[i] = find;
    const others = api.shuffle(group.filter((ch) => ch !== find));

    api.header(svg, `Letter Hunt · ${K.name || K.label}`);
    api.pageNumber(svg, i + 1);

    // What to find: the big letter, the sentence, then the counter.
    el('rect', { x: 40, y: 62, width: 150, height: 150, rx: 26, fill: TINT, stroke: ACCENT, 'stroke-width': 3 }, svg);
    const one = letter(svg, find, 0, 0, 1, ACCENT, 12, api); // measure it, then fit the box
    one.g.remove();
    letter(svg, find, 115, 137, Math.min(1.05, 102 / Math.max(one.w, one.h)), ACCENT, 12, api);
    if (K.bn) {
      el('text', { x: 222, y: 124, 'font-size': 44, 'font-weight': 700, fill: INK, 'font-family': BN_FONT, lang: 'bn' }, svg)
        .textContent = `সব ${find} খুঁজে গোল দাও।`;
    } else {
      // The letter in the sentence has the taught shape too, not the font's.
      el('text', { x: 482, y: 124, 'font-size': 44, 'font-weight': 700, fill: INK, 'text-anchor': 'end' }, svg)
        .textContent = 'Circle every';
      api.drawText(svg, find, 502, 124 - 100 * 0.36, 0.36, { color: ACCENT, sw: 6 });
    }

    // Letters: the ones to find, then the others in turn, in a mixed order.
    const cells = AREA.cols * AREA.rows;
    const total = cells - api.randInt(EMPTY + 1);
    const targets = TARGETS[0] + api.randInt(TARGETS[1] - TARGETS[0] + 1);
    const chars = Array.from({ length: total }, (_, j) => (j < targets ? find : others[j % others.length]));
    while (chars.length < cells) chars.push(null);
    const back = el('g', { 'pointer-events': 'none' }, svg); // marks behind the letters
    const front = el('g', {}, svg);
    const letters = [];
    const shift = () => (Math.random() * 2 - 1) * SHIFT;
    api.shuffle(chars).forEach((ch, j) => {
      if (!ch) return;
      const x = Math.round(AREA.x + (j % AREA.cols + 0.5) * AREA.cw + shift());
      const y = Math.round(AREA.y + (Math.floor(j / AREA.cols) + 0.5) * AREA.ch + shift());
      const { g, w, h } = letter(front, ch, x, y, K.bn ? BN_SCALE : SCALE, INK, 8, api);
      const target = ch === find;
      const data = { ch, target: target ? 1 : 0, cx: x, cy: y, w: w.toFixed(1), h: h.toFixed(1) };
      g.setAttribute('class', 'hunt-letter');
      for (const k in data) g.setAttribute(`data-${k}`, data[k]);
      letters.push({ ch, target, x, y, w, h });
    });
    const marks = el('g', { 'pointer-events': 'none' }, svg);
    const counter = el('g', { class: 'hunt-counter' }, svg);
    page = { svg, bn: K.bn, find, letters, targets, back, marks, counter, hinted: new WeakSet(), done: false };
    showCount(0, api);
  }

  // One bubble for each letter to find, and "2 of 6".
  function showCount(found, api) {
    const { counter, targets, bn } = page;
    counter.innerHTML = '';
    counter.setAttribute('data-found', found);
    counter.setAttribute('data-total', targets);
    for (let j = 0; j < targets; j++) {
      const cx = 238 + j * 42;
      el('circle', { cx, cy: 176, r: 15, fill: j < found ? GOOD : '#fff', stroke: j < found ? GOOD : '#d1d5db', 'stroke-width': 3 }, counter);
      if (j < found) check(counter, cx, 176, 0.75);
    }
    const t = el('text', { x: 238 + targets * 42, y: 187, 'font-size': 32, 'font-weight': 700, fill: found === targets ? GOOD : GREY }, counter);
    if (bn) { t.setAttribute('font-family', BN_FONT); t.setAttribute('lang', 'bn'); }
    t.textContent = bn ? `${api.toBn(targets)}টির মধ্যে ${api.toBn(found)}টি` : `${found} of ${targets}`;
  }

  const check = (g, x, y, k) => el('path', {
    d: `M${x - 9 * k} ${y + k} L${x - 2 * k} ${y + 8 * k} L${x + 10 * k} ${y - 7 * k}`,
    fill: 'none', stroke: '#fff', 'stroke-width': 5 * k, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  }, g);

  // ---------------------------------------------------------------------------
  // Circles
  // ---------------------------------------------------------------------------

  const STEP = 8; // the stroke is looked at in steps this long (page units)
  const MIN_SIZE = 40; // a circle is at least this wide and this high
  const MAX_GAP = 0.6; // how open a circle may be, as a part of its width
  const COVER = 0.55; // a circle is at least this part of its letter's size

  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  // Points at even steps along the stroke.
  function evenPoints(pts) {
    const out = [[pts[0][0], pts[0][1]]];
    let need = STEP;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const len = dist(a, b);
      let at = need;
      for (; at <= len; at += STEP) out.push([a[0] + (b[0] - a[0]) * at / len, a[1] + (b[1] - a[1]) * at / len]);
      need = at - len;
    }
    const end = pts[pts.length - 1];
    if (dist(end, out[out.length - 1]) > 0.5) out.push([end[0], end[1]]);
    return out;
  }

  // The closed part of a stroke, or null when it is not a circle. The ends
  // seldom meet: they may leave a gap, cross, run on past the start or go
  // round twice. So take the two points, at least half the stroke apart along
  // the line, that come closest to each other, and drop the tails outside
  // them. A slightly longer part wins over a slightly closer pair.
  function findLoop(stroke) {
    if (!stroke.pts || stroke.pts.length < 3) return null;
    const P = evenPoints(stroke.pts);
    const n = P.length - 1;
    if (n * STEP < 3 * MIN_SIZE) return null;
    let best = Infinity;
    let from = 0;
    let to = n;
    for (let i = 0; i <= n / 2; i++) {
      for (let j = i + Math.ceil(n / 2); j <= n; j++) {
        const score = dist(P[i], P[j]) + 20 * (1 - (j - i) / n);
        if (score < best) { best = score; from = i; to = j; }
      }
    }
    const pts = P.slice(from, to + 1);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    if (Math.min(w, h) < MIN_SIZE) return null;
    if (dist(P[from], P[to]) > MAX_GAP * Math.sqrt(w * h)) return null;
    let area = 0;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      area += (p[0] * q[1] - q[0] * p[1]) / 2;
    });
    return { pts, w, h, area: Math.abs(area), len: (to - from) * STEP };
  }

  // How the loop goes round (x, y): whole turns, and how steadily it turns
  // (1 is always the same way, near 0 is back and forth like a scribble).
  function turnsAround(loop, x, y) {
    let net = 0;
    let all = 0;
    const { pts } = loop;
    let a = Math.atan2(pts[pts.length - 1][1] - y, pts[pts.length - 1][0] - x);
    for (const p of pts) {
      const b = Math.atan2(p[1] - y, p[0] - x);
      let d = b - a;
      if (d > Math.PI) d -= 2 * Math.PI;
      else if (d < -Math.PI) d += 2 * Math.PI;
      net += d;
      all += Math.abs(d);
      a = b;
    }
    return { turns: Math.round(Math.abs(net) / (2 * Math.PI)), steady: all ? Math.abs(net) / all : 0 };
  }

  // The letters a stroke circles. Empty when it is not a circle.
  function circled(stroke) {
    const loop = findLoop(stroke);
    if (!loop) return [];
    const inside = [];
    let clean = false;
    for (const L of page.letters) {
      const { turns, steady } = turnsAround(loop, L.x, L.y);
      if (!turns) continue;
      inside.push(L);
      // Round enough (1 is a perfect circle), not a scribble, not a tiny
      // ring inside the letter.
      const round = 4 * Math.PI * loop.area * turns / (loop.len * loop.len);
      if (round > 0.2 && steady > 0.6 && loop.w > COVER * L.w && loop.h > COVER * L.h) clean = true;
    }
    return clean ? inside : [];
  }

  function onInk(strokes, svg, api) {
    if (!page || page.svg !== svg || !svg.contains(page.marks)) return;
    const { bn, find, targets, back, marks, hinted } = page;
    const found = new Set();
    const wrong = new Set();
    let hint = '';
    for (const s of strokes) {
      const inside = circled(s);
      if (!inside.length) continue;
      const [L] = inside;
      if (inside.length === 1 && L.target) { found.add(L); continue; }
      if (inside.length === 1) wrong.add(L);
      if (hinted.has(s)) continue; // say it only once for each stroke
      hinted.add(s);
      if (inside.length > 1) hint = bn ? 'একটা গোলে একটাই অক্ষর!' : 'One circle for each one!';
      else hint = bn ? `এটা ${L.ch}। ${find} খোঁজো!` : `This is ${L.ch}. Look for ${find}!`;
    }

    back.innerHTML = '';
    marks.innerHTML = '';
    for (const L of found) {
      el('circle', { cx: L.x, cy: L.y, r: 68, fill: '#dcfce7' }, back);
      el('circle', { cx: L.x + 56, cy: L.y - 56, r: 18, fill: GOOD, stroke: '#fff', 'stroke-width': 3, class: 'hunt-found' }, marks);
      check(marks, L.x + 56, L.y - 56, 0.9);
    }
    for (const L of wrong) {
      el('circle', { cx: L.x + 56, cy: L.y - 56, r: 18, fill: '#fef3c7', stroke: HINT, 'stroke-width': 2.5, class: 'hunt-wrong' }, marks);
      el('text', { x: L.x + 56, y: L.y - 47, 'font-size': 26, 'font-weight': 700, 'text-anchor': 'middle', fill: HINT }, marks).textContent = '?';
    }
    showCount(found.size, api);

    if (found.size === targets && !page.done) {
      page.done = true;
      api.celebrate();
    } else if (hint) {
      api.toast(hint);
    }
  }

  // ---------------------------------------------------------------------------
  // Home tile: two look-alikes, the first one circled.
  // ---------------------------------------------------------------------------

  // Top and bottom of a letter's ink, in glyph units.
  function inkRange(ch) {
    const bn = window.BN_STROKES[ch];
    if (bn) return [bn.top, bn.bot];
    if (!/[a-z]/.test(ch)) return [0, 100];
    return [/[bdfhklt]/.test(ch) ? 0 : /[ij]/.test(ch) ? 28 : 50, /[gjpqy]/.test(ch) ? 150 : 100];
  }

  function tile(i) {
    const svg = el('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' });
    const C = 'currentColor';
    [...KINDS[i].tile].forEach((ch, j) => {
      const G = window.BN_STROKES[ch] || window.GLYPHS[ch];
      const [top, bot] = inkRange(ch);
      const s = Math.min(0.72, 64 / G.w);
      const g = el('g', {
        transform: `translate(${[56, 154][j] - G.w / 2 * s} ${[80, 128][j] - (top + bot) / 2 * s}) scale(${s})`,
        fill: 'none', stroke: C, 'stroke-width': 11 / s, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      }, svg);
      for (const d of G.s || [G.d]) el('path', { d }, g);
    });
    // A hand-drawn circle whose ends cross.
    el('path', {
      d: 'M66 18 C 24 14, 2 46, 4 84 C 6 124, 30 146, 60 144 C 94 141, 112 112, 109 76 C 106 42, 82 16, 48 24',
      fill: 'none', stroke: C, 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0.45,
    }, svg);
    return svg;
  }

  (window.EXTRA_SETS = window.EXTRA_SETS || []).push({
    id: 'hunt',
    title: 'Letter Hunt',
    chip: '🔎',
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
