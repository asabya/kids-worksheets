/*
 * What Comes Next? pages: every row shows the start of a pattern that ends in
 * a "?" box, and the child circles the picture that comes next. Every page is
 * new each time it opens (fresh): build() makes four new patterns.
 *
 * onInk() works everything out again from all the strokes. A stroke is a
 * circle when it comes back near its own start (see findLoop, which works as
 * in js/hunt.js). The newest circle in a row is the one that counts, so a
 * child puts a mistake right by just circling another one:
 *   round the right one -> a green tick, and the "?" box shows the answer
 *   round another one   -> a "?" and a small hint
 *   round several       -> a small hint, and the row stays as it was
 *
 * For tests, a row is a <g class="next-row"> with data-seq (the items it
 * shows) and data-right (1 when it is answered), and a choice is a
 * <g class="next-choice"> with data-row, data-v (the item), data-right (1 or
 * 0), its centre data-cx, data-cy and its size data-w, data-h in page units.
 */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#1f2937';
  const ACCENT = '#4338ca';
  const TINT = '#eef2ff';
  const LINE = '#c7d2fe';
  const GOOD = '#16a34a';
  const HINT = '#d97706';

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // ---------------------------------------------------------------------------
  // Pictures, in a 0..100 box. Two pictures in one pattern never have the same
  // main colour (c), and pictures that look alike share one.
  // ---------------------------------------------------------------------------

  const RED = '#ff5d5d';
  const YELLOW = '#ffd23f';
  const GREEN = '#5fd068';
  const BLUE = '#5cc8ff';
  const PINK = '#ff8fc0';
  const ORANGE = '#ff9f45';
  const PURPLE = '#a583f7';
  const dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}" stroke="none"/>`;
  const starPath = (() => {
    const p = Array.from({ length: 10 }, (_, k) => {
      const a = (k * 36 - 90) * Math.PI / 180;
      const r = k % 2 ? 22 : 47;
      return `${(50 + r * Math.cos(a)).toFixed(1)} ${(53 + r * Math.sin(a)).toFixed(1)}`;
    });
    return `M${p.join('L')}Z`;
  })();

  const PICS = {
    apple: { c: RED, d: `<path d="M50 32Q36 20 20 30Q6 42 12 64Q20 92 38 93Q46 90 50 90Q54 90 62 93Q80 92 88 64Q94 42 80 30Q64 20 50 32Z" fill="${RED}"/><path d="M50 32Q50 18 56 8" fill="none"/><path d="M56 20Q64 6 80 10Q76 24 56 20Z" fill="${GREEN}"/>` },
    heart: { c: RED, d: `<path d="M50 90Q6 60 8 34Q11 12 30 12Q44 13 50 28Q56 13 70 12Q89 12 92 34Q94 60 50 90Z" fill="${RED}"/>` },
    mushroom: { c: RED, d: `<path d="M36 52H64L68 84Q66 93 50 93Q34 93 32 84Z" fill="#fff3dc"/><path d="M6 54Q8 10 50 8Q92 10 94 54Q72 62 50 62Q28 62 6 54Z" fill="${RED}"/><g fill="#fff" stroke="none"><circle cx="30" cy="36" r="8"/><circle cx="54" cy="24" r="7"/><circle cx="72" cy="42" r="8"/></g>` },
    star: { c: YELLOW, d: `<path d="${starPath}" fill="${YELLOW}"/>` },
    moon: { c: YELLOW, d: `<path d="M62 8A43 43 0 1 0 92 66A36 36 0 0 1 62 8Z" fill="${YELLOW}"/>` },
    leaf: { c: GREEN, d: `<path d="M18 82Q4 30 50 14Q72 7 92 8Q94 34 82 56Q62 92 18 82Z" fill="${GREEN}"/><path d="M6 95Q36 60 70 32" fill="none"/>` },
    tree: { c: GREEN, d: `<path d="M42 66H58V94H42Z" fill="#b5713a"/><path d="M50 5L80 40H67L90 74H10L33 40H20Z" fill="${GREEN}"/>` },
    fish: { c: BLUE, d: `<path d="M66 50L94 26Q88 50 94 76Z" fill="${BLUE}"/><path d="M6 50Q22 22 46 22Q66 24 76 50Q66 76 46 78Q22 78 6 50Z" fill="${BLUE}"/>${dot(27, 44, 4.5)}<path d="M46 40Q56 50 46 62" fill="none"/>` },
    umbrella: { c: BLUE, d: `<path d="M50 50V82Q50 93 60 93Q70 93 70 82" fill="none"/><path d="M50 14V6" fill="none"/><path d="M6 54Q8 16 50 14Q92 16 94 54Q83 44 72 54Q61 44 50 54Q39 44 28 54Q17 44 6 54Z" fill="${BLUE}"/>` },
    boat: { c: BLUE, d: `<path d="M50 68V6" fill="none"/><path d="M56 12Q84 30 86 60H56Z" fill="#fff"/><path d="M44 22Q24 38 20 60H44Z" fill="#fff"/><path d="M6 68H94Q88 92 72 92H28Q12 92 6 68Z" fill="${BLUE}"/>` },
    flower: { c: PINK, d: [0, 72, 144, 216, 288].map((r) => `<ellipse cx="50" cy="25" rx="17" ry="20" fill="${PINK}" transform="rotate(${r} 50 50)"/>`).join('') + `<circle cx="50" cy="50" r="14" fill="${YELLOW}"/>` },
    balloon: { c: PINK, d: `<path d="M50 72Q42 82 52 88Q58 92 52 97" fill="none"/><path d="M50 64L42 74H58Z" fill="${PINK}"/><ellipse cx="50" cy="36" rx="28" ry="32" fill="${PINK}"/><path d="M34 32Q36 18 46 14" fill="none" stroke="#fff"/>` },
    carrot: { c: ORANGE, d: `<path d="M50 30Q28 12 34 4Q46 6 50 20Q52 4 62 3Q70 12 50 30Z" fill="${GREEN}"/><path d="M24 34Q50 20 76 34Q76 56 50 96Q24 56 24 34Z" fill="${ORANGE}"/><path d="M28 48H44M58 60H70M40 74H50" fill="none"/>` },
    cat: { c: ORANGE, d: `<path d="M12 50L14 8L38 24H62L86 8L88 50Q88 90 50 90Q12 90 12 50Z" fill="${ORANGE}"/>${dot(33, 48, 5)}${dot(67, 48, 5)}<path d="M40 64Q46 72 50 64Q54 72 60 64" fill="none"/>` },
    butterfly: { c: PURPLE, d: `<path d="M50 46Q36 8 12 14Q0 30 14 50Q24 56 50 50Q20 58 20 76Q28 96 50 62Q72 96 80 76Q80 58 50 50Q76 56 86 50Q100 30 88 14Q64 8 50 46Z" fill="${PURPLE}"/><path d="M50 36V74" fill="none"/><path d="M50 36Q46 22 38 20M50 36Q54 22 62 20" fill="none"/>` },
    hat: { c: PURPLE, d: `<path d="M50 14L82 82Q50 96 18 82Z" fill="${PURPLE}"/><path d="M36 44L70 56M26 66L62 86" fill="none" stroke="#fff"/><path d="M50 14L82 82Q50 96 18 82Z" fill="none"/><circle cx="50" cy="14" r="10" fill="${YELLOW}"/>` },
  };
  const NAMES = Object.keys(PICS);

  // ---------------------------------------------------------------------------
  // Items: what a pattern is made of.
  //   { pic, size }   a picture, size 1 is the whole slot
  //   { arrow, c }    an arrow, arrow is how far it is turned (0 is up)
  //   { text }        a number or a letter
  // ---------------------------------------------------------------------------

  const SIZES = { small: 0.46, middle: 0.74, big: 1.08 };
  const nameOf = (it) => it.text || (it.pic ? it.pic + (it.size ? '-' + it.size : '') : 'arrow' + it.arrow);

  // Draws an item with its middle at (cx, cy) and returns its <g> and size. In
  // a pattern (line: true) sizes stand on one line, and so do letters.
  function drawItem(parent, it, cx, cy, box, line, api) {
    const g = el('g', {}, parent);
    if (it.text) {
      const small = /[a-z]/.test(it.text);
      const s = small ? 0.62 : /\d/.test(it.text) ? 0.66 : 0.78; // room for 2 digits and for tails
      api.drawText(g, it.text, 0, 0, s, { color: INK, sw: 8 });
      const b = g.getBBox();
      const y = line ? cy - (small ? 75 : 50) * s : cy - b.y - b.height / 2;
      g.setAttribute('transform', `translate(${cx - b.x - b.width / 2} ${y})`);
      return { w: b.width, h: b.height };
    }
    const size = box * (SIZES[it.size] || 1);
    const y = line && it.size ? cy + (box * SIZES.big - size) / 2 : cy;
    const turn = it.pic ? '' : ` rotate(${it.arrow} 50 50)`;
    g.setAttribute('transform', `translate(${cx - size / 2} ${y - size / 2}) scale(${size / 100})${turn}`);
    for (const [k, v] of Object.entries({ stroke: INK, 'stroke-width': 340 / (size + 20), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) g.setAttribute(k, v);
    if (it.pic) g.innerHTML = PICS[it.pic].d;
    else el('path', { d: 'M50 5L88 46H65V95H35V46H12Z', fill: it.c }, g);
    return { w: size, h: size };
  }

  // ---------------------------------------------------------------------------
  // Patterns. A kind makes the four rows of a page, each { seq, answer, others }:
  // the items to show, the one that comes next and the wrong choices. A
  // pattern that repeats is always shown at least twice in full.
  // ---------------------------------------------------------------------------

  const randInt = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[randInt(a.length)];
  function shuffle(a) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = randInt(i + 1);
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  }

  // The first `shown` items of a pattern that repeats `unit`, then the answer.
  const repeat = (unit, shown) => ({
    seq: Array.from({ length: shown }, (_, j) => unit[j % unit.length]),
    answer: unit[shown % unit.length],
  });

  // Four groups of three pictures: no picture twice on a page, and three
  // different colours in each group.
  function pictureGroups() {
    for (;;) {
      const names = shuffle(NAMES);
      const groups = [0, 3, 6, 9].map((j) => names.slice(j, j + 3));
      if (groups.every((g) => new Set(g.map((n) => PICS[n].c)).size === 3)) return groups;
    }
  }

  // Rows that repeat `form` ('AAB'), one for each length in `lengths`. The
  // lengths are chosen so that the answers on a page are not all the same.
  // Two-picture patterns get a third, new picture to choose in the last rows.
  function pictureRows(form, lengths) {
    const groups = pictureGroups();
    return shuffle(lengths).map((shown, r) => {
      const items = groups[r].map((pic) => ({ pic }));
      const row = repeat([...form].map((ch) => items['ABC'.indexOf(ch)]), shown);
      row.others = items.slice(0, form.includes('C') || r > 1 ? 3 : 2).filter((it) => it !== row.answer);
      return row;
    });
  }

  function sizeRows() {
    const names = shuffle(NAMES);
    const up = ['small', 'middle', 'big'];
    const down = ['big', 'middle', 'small'];
    const lengths = shuffle([6, 7, 8]);
    return [pick([['small', 'big'], ['big', 'small']]), up, down, pick([up, down])].map((sizes, r) => {
      const unit = sizes.map((size) => ({ pic: names[r], size }));
      const row = repeat(unit, r ? lengths[r - 1] : 4 + randInt(2));
      row.others = unit.filter((it) => it !== row.answer);
      return row;
    });
  }

  // Up and down, quarter turns one way, the other way, then small turns.
  function arrowRows() {
    const colors = shuffle([RED, YELLOW, GREEN, BLUE, PINK, ORANGE, PURPLE]);
    const way = pick([1, -1]);
    return [[180, 5], [90 * way, 6], [-90 * way, 6], [45 * pick([1, -1]), 6]].map(([step, most], r) => {
      const shown = most - randInt(2);
      const start = 90 * randInt(4);
      const at = (a) => ({ arrow: ((start + a) % 360 + 360) % 360, c: colors[r] });
      const end = shown * step;
      return {
        seq: Array.from({ length: shown }, (_, j) => at(j * step)),
        answer: at(end),
        // At least a quarter turn from the answer, so that it is easy to see.
        others: shuffle([90, 180, 270]).slice(0, 2).map((a) => at(end + a)),
      };
    });
  }

  // `list` is what to count through; wrong choices are `near` steps from the
  // answer's place in it.
  function orderRow(list, start, step, near) {
    const at = (k) => list[start + k * step];
    const end = start + 4 * step;
    return {
      seq: [0, 1, 2, 3].map((k) => ({ text: at(k) })),
      answer: { text: at(4) },
      others: shuffle(near.map((d) => list[end + d]).filter(Boolean)).slice(0, 2).map((text) => ({ text })),
    };
  }

  const COUNTING = [undefined, ...Array.from({ length: 24 }, (_, n) => String(n + 1))]; // there is no 0
  const numberRows = () => [
    orderRow(COUNTING, 1 + randInt(5), 1, [1, 2, -2]),
    orderRow(COUNTING, 7 + randInt(9), 1, [1, 2, -2]),
    orderRow(COUNTING, 5 + randInt(6), -1, [-1, 2, 3]), // backwards
    orderRow(COUNTING, 2 + 2 * randInt(4), 2, [1, -1, 2]), // 2, 4, 6, 8
  ];

  const CAPITALS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  const SMALLS = CAPITALS.map((ch) => ch.toLowerCase());
  const letterRows = () => [CAPITALS, SMALLS].flatMap((list) => [
    orderRow(list, randInt(4), 1, [1, 2, -2, -3]),
    orderRow(list, 5 + randInt(17), 1, [1, 2, -2, -3]),
  ]);

  // label: short, as the toolbar has little room; name is for the page itself.
  // slots: the most items in a row, with the "?" box. tile: see tile().
  const KINDS = [
    { label: 'A B', name: 'Take turns', slots: 7, hint: 'Say the pattern!', tile: 'ABAB', rows: () => pictureRows('AB', [4, 5, 5, 6]) },
    { label: 'A A B', name: 'Two, then one', slots: 9, hint: 'Say the pattern!', tile: 'AABA', rows: () => pictureRows('AAB', [6, 7, 8, 8]) },
    { label: 'A B B', name: 'One, then two', slots: 9, hint: 'Say the pattern!', tile: 'ABBA', rows: () => pictureRows('ABB', [6, 6, 7, 8]) },
    { label: 'A B C', name: 'Three in turn', slots: 9, hint: 'Say the pattern!', tile: 'ABCA', rows: () => pictureRows('ABC', [6, 7, 8, 6 + randInt(3)]) },
    { label: 'Sizes', name: 'Small and big', slots: 9, hint: 'Say the sizes!', tile: 'sizes', rows: sizeRows },
    { label: 'Arrows', name: 'Turning arrows', slots: 7, hint: 'Which way does it turn?', tile: 'arrows', rows: arrowRows },
    { label: '1 2 3', name: 'Numbers', slots: 5, hint: 'Count along!', tile: '1234', rows: numberRows },
    { label: 'Letters', slots: 5, hint: 'Say the letters!', tile: 'ABCD', text: true, rows: letterRows },
  ];

  // ---------------------------------------------------------------------------
  // Page
  // ---------------------------------------------------------------------------

  const ROW = { x: 40, y: 134, w: 920, h: 268, gap: 12 };
  const BAND = 130; // the top part of a row, with the pattern
  const CHOICE_Y = 199; // the middle of the choices, from the top of the row
  const CHOICE_GAP = 230; // room for a big circle round each one
  const CHOICE = 92; // size of a picture to choose (small, middle and big stay as in the pattern)

  let page = null; // the page on show

  function build(svg, i, api) {
    const K = KINDS[i];
    api.header(svg, `What Comes Next? · ${K.name || K.label}`);
    api.pageNumber(svg, i + 1);
    el('text', { x: 40, y: 104, 'font-size': 44, 'font-weight': 700, fill: INK }, svg).textContent = 'Circle what comes next!';

    const pitch = Math.min(150, 900 / K.slots);
    const size = Math.min(92, pitch - 18);
    const left = 500 - K.slots * pitch / 2;
    const rows = K.rows().map((R, r) => {
      const y = ROW.y + r * (ROW.h + ROW.gap);
      const g = el('g', { class: 'next-row', 'data-seq': R.seq.map(nameOf).join(' '), 'data-right': 0 }, svg);
      el('rect', { x: ROW.x, y, width: ROW.w, height: ROW.h, rx: 24, fill: '#fff' }, g);
      el('path', { d: `M${ROW.x} ${y + BAND}V${y + 24}a24 24 0 0 1 24 -24H${ROW.x + ROW.w - 24}a24 24 0 0 1 24 24V${y + BAND}Z`, fill: TINT }, g);
      el('rect', { x: ROW.x, y, width: ROW.w, height: ROW.h, rx: 24, fill: 'none', stroke: LINE, 'stroke-width': 3 }, g);

      // The pattern and the "?" box. Both are in the middle of the band.
      const cy = y + BAND / 2;
      const slot = (j) => left + (j + 0.5) * pitch;
      R.seq.forEach((it, j) => drawItem(g, it, slot(j), cy, size, true, api));
      const box = { x: slot(R.seq.length), y: cy, w: Math.min(118, pitch - 4), g: el('g', {}, g) };

      // The choices, with the green or yellow marks behind and over them.
      const back = el('g', {}, g);
      const list = shuffle([R.answer, ...R.others]);
      const choices = list.map((it, j) => {
        const x = 500 + (j - (list.length - 1) / 2) * CHOICE_GAP;
        const c = el('g', { class: 'next-choice' }, g);
        const { w, h } = drawItem(c, it, x, y + CHOICE_Y, it.size ? size : CHOICE, false, api);
        const right = it === R.answer;
        const data = { row: r, v: nameOf(it), right: right ? 1 : 0, cx: x, cy: y + CHOICE_Y, w: w.toFixed(1), h: h.toFixed(1) };
        for (const k in data) c.setAttribute(`data-${k}`, data[k]);
        return { right, x, y: y + CHOICE_Y, w, h };
      });
      return { g, box, size, back, marks: el('g', {}, g), choices, answer: R.answer };
    });
    page = { svg, hint: K.hint, rows, counter: el('g', { class: 'next-counter' }, svg), hinted: new WeakSet(), done: false };
    for (const R of rows) showRow(R, null, api);
    showCount(0);
  }

  const check = (g, x, y, k) => el('path', {
    d: `M${x - 9 * k} ${y + k} L${x - 2 * k} ${y + 8 * k} L${x + 10 * k} ${y - 7 * k}`,
    fill: 'none', stroke: '#fff', 'stroke-width': 5 * k, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  }, g);

  // One bubble for each row, green when the row is right.
  function showCount(right) {
    const { counter, rows } = page;
    counter.innerHTML = '';
    rows.forEach((_, j) => {
      const cx = 942 - (rows.length - 1 - j) * 46;
      el('circle', { cx, cy: 90, r: 17, fill: j < right ? GOOD : '#fff', stroke: j < right ? GOOD : '#d1d5db', 'stroke-width': 3 }, counter);
      if (j < right) check(counter, cx, 90, 0.85);
    });
  }

  // Marks the circled choice of a row (null: none yet) and fills the "?" box.
  function showRow(R, choice, api) {
    const { g, box, back, marks } = R;
    const right = !!choice && choice.right;
    g.setAttribute('data-right', right ? 1 : 0);
    for (const layer of [box.g, back, marks]) layer.innerHTML = '';

    const frame = el('rect', {
      x: box.x - box.w / 2, y: box.y - 52, width: box.w, height: 104, rx: 18,
      fill: right ? '#dcfce7' : '#fff', stroke: right ? GOOD : ACCENT, 'stroke-width': 4,
    }, box.g);
    if (right) {
      drawItem(box.g, R.answer, box.x, box.y, R.size, true, api);
    } else {
      frame.setAttribute('stroke-dasharray', '11 9');
      el('text', { x: box.x, y: box.y + 23, 'font-size': 64, 'font-weight': 700, 'text-anchor': 'middle', fill: ACCENT }, box.g).textContent = '?';
    }

    if (!choice) return;
    const [x, y] = [choice.x + 62, choice.y - 46];
    if (right) {
      el('circle', { cx: choice.x, cy: choice.y, r: 62, fill: '#dcfce7' }, back);
      el('circle', { cx: x, cy: y, r: 18, fill: GOOD, stroke: '#fff', 'stroke-width': 3, class: 'next-right' }, marks);
      check(marks, x, y, 0.9);
    } else {
      el('circle', { cx: x, cy: y, r: 18, fill: '#fef3c7', stroke: HINT, 'stroke-width': 2.5, class: 'next-wrong' }, marks);
      el('text', { x, y: y + 9, 'font-size': 26, 'font-weight': 700, 'text-anchor': 'middle', fill: HINT }, marks).textContent = '?';
    }
  }

  // ---------------------------------------------------------------------------
  // Circles
  // ---------------------------------------------------------------------------

  const STEP = 8; // the stroke is looked at in steps this long (page units)
  const MIN_SIZE = 36; // a circle is at least this wide and this high
  const MAX_GAP = 0.85; // how open a circle may be, as a part of its width
  const COVER = 0.55; // a circle is at least this part of its choice's size
  const NEAR = 55; // a circle beside its choice may have its middle this far off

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
    return out;
  }

  // The closed part of a stroke, or null when it is not a circle. The ends
  // seldom meet: they may leave a gap, cross or run on past the start. So take
  // the two points, at least half the stroke apart along the line, that come
  // closest to each other, and drop the tails outside them. A slightly longer
  // part wins over a slightly closer pair.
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
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const w = x1 - x0;
    const h = y1 - y0;
    if (Math.min(w, h) < MIN_SIZE || dist(P[from], P[to]) > MAX_GAP * Math.sqrt(w * h)) return null;
    let area = 0;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      area += (p[0] * q[1] - q[0] * p[1]) / 2;
    });
    return { pts, x: (x0 + x1) / 2, y: (y0 + y1) / 2, w, h, area: Math.abs(area), len: (to - from) * STEP };
  }

  // How the loop goes round (x, y): whole turns, and how steadily it turns
  // (1 is always the same way, near 0 is back and forth like a scribble).
  function turnsAround({ pts }, x, y) {
    let net = 0;
    let all = 0;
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

  // The choices a stroke circles, as [row, choice] pairs. Empty when it is not
  // a circle or is somewhere else on the page.
  function circled(stroke) {
    const loop = findLoop(stroke);
    if (!loop) return [];
    // Round enough (1 is a perfect circle), not a scribble, not a tiny ring
    // inside the picture.
    const clean = (c, { turns, steady }) => turns > 0 && steady > 0.6
      && 4 * Math.PI * loop.area * turns / (loop.len * loop.len) > 0.2
      && loop.w > COVER * c.w && loop.h > COVER * c.h;
    const all = page.rows.flatMap((R) => R.choices.map((c) => [R, c]));
    const inside = all.filter(([, c]) => turnsAround(loop, c.x, c.y).turns);
    if (inside.length) return inside.some(([, c]) => clean(c, turnsAround(loop, c.x, c.y))) ? inside : [];
    // It misses every middle: a circle that slipped a little to one side.
    return all.filter(([, c]) => Math.hypot(c.x - loop.x, c.y - loop.y) < NEAR && clean(c, turnsAround(loop, loop.x, loop.y)));
  }

  function onInk(strokes, svg, api) {
    if (!page || page.svg !== svg || !svg.contains(page.counter)) return;
    const { rows, hinted } = page;
    const chosen = new Map(); // row -> its newest circled choice
    let hint = '';
    for (const s of strokes) {
      const inside = circled(s);
      if (!inside.length) continue;
      const [[R, choice]] = inside;
      if (inside.length === 1) chosen.set(R, choice);
      if (hinted.has(s)) continue; // say it only once for each stroke
      hinted.add(s);
      if (inside.length > 1) hint = 'Circle just one!';
      else hint = choice.right ? '' : `${page.hint} Try another one.`;
    }

    for (const R of rows) showRow(R, chosen.get(R), api);
    const right = rows.filter((R) => chosen.has(R) && chosen.get(R).right).length;
    showCount(right);

    if (right === rows.length && !page.done) {
      page.done = true;
      api.celebrate();
    } else if (hint) {
      api.toast(hint);
    }
  }

  // ---------------------------------------------------------------------------
  // Home tile: four items of the pattern and a "?" box.
  // ---------------------------------------------------------------------------

  const TILE_AT = [[38, 62], [100, 62], [162, 62], [66, 138]];
  const SHAPES = {
    A: (g, x, y) => el('circle', { cx: x, cy: y, r: 22, fill: 'currentColor' }, g),
    B: (g, x, y) => el('rect', { x: x - 20, y: y - 20, width: 40, height: 40, rx: 5 }, g),
    C: (g, x, y) => el('path', { d: `M${x} ${y - 23}L${x + 24} ${y + 19}H${x - 24}Z` }, g),
  };

  function tile(i) {
    const svg = el('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' });
    const g = el('g', { fill: 'none', stroke: 'currentColor', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    const K = KINDS[i];
    TILE_AT.forEach(([x, y], j) => {
      if (K.tile === 'sizes') {
        const r = [8, 15, 24, 8][j];
        el('circle', { cx: x, cy: y + 24 - r, r, fill: 'currentColor' }, g);
      } else if (K.tile === 'arrows') {
        el('path', { d: `M${x} ${y + 21}V${y - 21}M${x - 17} ${y - 4}L${x} ${y - 21}L${x + 17} ${y - 4}`, transform: `rotate(${90 * j} ${x} ${y})` }, g);
      } else if (K.text || /\d/.test(K.tile)) {
        const G = window.GLYPHS[K.tile[j]];
        const s = 0.5;
        const t = el('g', { transform: `translate(${x - G.w / 2 * s} ${y - 50 * s}) scale(${s})`, 'stroke-width': 8 / s }, g);
        for (const d of G.s) el('path', { d }, t);
      } else {
        SHAPES[K.tile[j]](g, x, y);
      }
    });
    el('rect', { x: 105, y: 108, width: 60, height: 60, rx: 12, 'stroke-width': 6, 'stroke-dasharray': '9 10' }, g);
    el('text', { x: 135, y: 154, 'font-size': 44, 'font-weight': 700, 'text-anchor': 'middle', fill: 'currentColor', stroke: 'none' }, g).textContent = '?';
    return svg;
  }

  (window.EXTRA_SETS = window.EXTRA_SETS || []).push({
    id: 'next',
    title: 'What Comes Next?',
    chip: '❓',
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
