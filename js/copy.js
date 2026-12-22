/*
 * Copy the Pattern: a random line pattern on a grid of dots. On the first
 * pages the child copies it onto an empty grid below; on the others half a
 * picture is shown above a fold line and the child draws its reflection.
 * Every page is new each time it opens (fresh).
 *
 * A pattern is a set of unit lines between neighbouring dots (across, down or
 * diagonal). Dots are numbered row by row and a line is the key "a-b", a < b.
 * onInk() reads every stroke back into such lines and compares the two sets.
 *
 * For tests, the <g data-kind> on the page holds data-n (dots per side),
 * data-step (dot spacing), data-targets (the lines to draw) and data-shown
 * (the lines on show). Lines are JSON lists of [x1, y1, x2, y2] in page units.
 */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#1f2937';
  const ACCENT = '#65a30d';
  const TINT = '#f7fee7';
  const EDGE = '#bef264';
  const DOT = '#6b7280';
  const GOOD = '#16a34a';
  const GOOD_BAND = '#86efac';
  const EXTRA_BAND = '#fdba74';

  // len: how many lines the child draws (fewest, most).
  const PAGES = [
    { kind: 'copy', n: 3, len: [4, 6] },
    { kind: 'copy', n: 4, len: [7, 9] },
    { kind: 'copy', n: 5, len: [10, 13] },
    { kind: 'mirror', n: 3, len: [3, 4] },
    { kind: 'mirror', n: 4, len: [5, 7] },
    { kind: 'mirror', n: 5, len: [8, 10] },
  ];

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  const randInt = (n) => Math.floor(Math.random() * n);
  const lineKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const lineEnds = (key) => key.split('-').map(Number);

  // ---------------------------------------------------------------------------
  // Random patterns on n x n dots
  // ---------------------------------------------------------------------------

  const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  // How much a walk likes to go straight on, or turn by 45, 90 or 135 degrees.
  const TURN = [3, 4, 4, 0.6];

  // A walk of up to `steps` lines over the dots where ok(x, y), using no line
  // twice and stopping when it comes back to a dot it has visited.
  function walk(n, steps, ok) {
    const lines = [];
    let x;
    let y;
    do { x = randInt(n); y = randInt(n); } while (!ok(x, y));
    let dir = -1;
    const seen = new Set([y * n + x]);
    while (lines.length < steps) {
      const at = y * n + x;
      const ways = [];
      let total = 0;
      DIRS.forEach(([dx, dy], d) => {
        const X = x + dx;
        const Y = y + dy;
        if (X < 0 || Y < 0 || X >= n || Y >= n || !ok(X, Y)) return;
        if (lines.includes(lineKey(at, Y * n + X))) return;
        const turn = dir < 0 ? 0 : Math.min((d - dir + 8) % 8, (dir - d + 8) % 8);
        const w = TURN[turn] || 0;
        total += w;
        ways.push([d, w]);
      });
      if (!total) break;
      let r = Math.random() * total;
      dir = (ways.find(([, w]) => (r -= w) < 0) || ways[0])[0];
      x += DIRS[dir][0];
      y += DIRS[dir][1];
      const to = y * n + x;
      lines.push(lineKey(at, to));
      if (seen.has(to)) break;
      seen.add(to);
    }
    return lines;
  }

  // Facts about a pattern, or null when it is not one we want.
  function score(lines, P) {
    const { n, kind, len } = P;
    if (lines.length < len[0] || lines.length > len[1]) return null;
    const next = new Map(); // dot -> its neighbours in the pattern
    const cells = new Set(); // cells with a diagonal
    let diagonals = 0;
    for (const key of lines) {
      const [a, b] = lineEnds(key);
      const [ax, ay, bx, by] = [a % n, Math.floor(a / n), b % n, Math.floor(b / n)];
      if (kind === 'mirror' && ay === n - 1 && by === n - 1) return null; // on the fold
      if (ax !== bx && ay !== by) {
        const cell = `${Math.min(ax, bx)},${Math.min(ay, by)}`;
        if (cells.has(cell)) return null; // two diagonals would cross
        cells.add(cell);
        diagonals++;
      }
      for (const [p, q] of [[a, b], [b, a]]) next.set(p, (next.get(p) || []).concat(q));
    }
    const dots = [...next.keys()];
    const reached = new Set([dots[0]]);
    for (const d of reached) next.get(d).forEach((q) => reached.add(q)); // a Set grows as we go
    if (reached.size !== dots.length) return null;

    const xs = dots.map((d) => d % n);
    const ys = dots.map((d) => Math.floor(d / n));
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    if (Math.min(w, h) < n - 2 || Math.max(w, h) < n - 1) return null; // too small for the grid

    const onFold = (d) => kind === 'mirror' && Math.floor(d / n) === n - 1;
    const touching = dots.filter(onFold).length;
    if (kind === 'mirror' && !touching) return null;

    // Nicer: closed shapes, no sharp spikes, and both straight and diagonal lines.
    let s = (diagonals ? 1.5 : 0) + (diagonals < lines.length ? 1.5 : 0) + 1.5 * Math.min(touching, 2);
    for (const [d, qs] of next) {
      if (qs.length === 1 && !onFold(d)) s -= 1.5;
      if (qs.length > 4) s -= 2;
      qs.forEach((q, j) => qs.slice(j + 1).forEach((r) => {
        const v = [q, r].map((o) => [o % n - d % n, Math.floor(o / n) - Math.floor(d / n)]);
        if (v[0][0] * v[1][0] + v[0][1] * v[1][1] > 0) s -= 0.6;
      }));
    }
    return s;
  }

  function candidate(P) {
    const { n, kind, len } = P;
    const steps = len[0] + randInt(len[1] - len[0] + 1);
    const lines = new Set();
    // About half of the patterns to copy are the same left and right.
    if (kind === 'copy' && Math.random() < 0.5) {
      const half = Math.ceil((n - 1) / 2);
      const flip = (d) => d - (d % n) + (n - 1 - (d % n));
      for (const key of walk(n, Math.ceil(steps / 2), (x) => x <= half)) {
        const [a, b] = lineEnds(key);
        lines.add(key).add(lineKey(flip(a), flip(b)));
      }
      return [...lines];
    }
    // One walk, then a second one if the first closed early.
    walk(n, steps, () => true).forEach((k) => lines.add(k));
    if (lines.size < steps) {
      const dots = new Set([...lines].flatMap(lineEnds));
      const more = walk(n, steps - lines.size, () => true);
      if (more.some((k) => lineEnds(k).some((d) => dots.has(d)))) more.forEach((k) => lines.add(k));
    }
    return [...lines];
  }

  const last = []; // the pattern each page showed last
  function makePattern(i) {
    const P = PAGES[i];
    let best = null;
    let bestScore = -Infinity;
    for (let found = 0; found < 24;) {
      const lines = candidate(P).sort();
      const s = score(lines, P);
      if (s === null || lines.join() === last[i]) continue;
      found++;
      const lucky = s + Math.random() * 2;
      if (lucky > bestScore) { best = lines; bestScore = lucky; }
    }
    last[i] = best.join();
    return best;
  }

  // ---------------------------------------------------------------------------
  // Page
  // ---------------------------------------------------------------------------

  const TOP = 192;
  const BOTTOM = 1250;
  const MODEL = 380; // size of the pattern to copy, and of the grid to draw on
  const BOARD = BOTTOM - TOP - 24 - MODEL;

  // A grid of dots: n wide, `rows` high, the first dot at (x, y).
  const dotAt = (G, d) => [G.x + (d % G.n) * G.step, G.y + Math.floor(d / G.n) * G.step];
  const lineAt = (G, key) => lineEnds(key).flatMap((d) => dotAt(G, d));

  function drawDots(parent, G, r) {
    for (let d = 0; d < G.n * G.rows; d++) {
      const [cx, cy] = dotAt(G, d);
      el('circle', { cx, cy, r, fill: DOT }, parent);
    }
  }
  function drawLines(parent, G, lines, attrs) {
    const g = el('g', Object.assign({ fill: 'none', 'stroke-linecap': 'round' }, attrs), parent);
    for (const key of lines) {
      const [x1, y1, x2, y2] = lineAt(G, key);
      el('line', { x1, y1, x2, y2 }, g);
    }
  }
  const panel = (parent, x, y, w, h, fill, stroke) => el('rect', {
    x, y, width: w, height: h, rx: 26, fill, stroke, 'stroke-width': 3,
  }, parent);

  // On show: { svg, marks, hint, tip, board, grid, targets, shown, done }
  let page = null;

  function build(svg, i, api) {
    const P = PAGES[i];
    const { n, kind } = P;
    const copy = kind === 'copy';
    const pattern = makePattern(i);
    api.header(svg, `Copy the Pattern · ${copy ? 'Copy' : 'Other half'}`);
    api.pageNumber(svg, i + 1);

    // Instruction, after a little zigzag from dot to dot.
    const iy = 108;
    const zig = [[52, iy + 14], [78, iy - 14], [104, iy + 14], [130, iy - 14]];
    el('path', { d: `M${zig.map((p) => p.join(' ')).join(' L')}`, fill: 'none', stroke: ACCENT, 'stroke-width': 5, 'stroke-linejoin': 'round' }, svg);
    for (const [cx, cy] of zig) el('circle', { cx, cy, r: 8, fill: INK }, svg);
    el('text', { x: 158, y: iy + 13, 'font-size': 38, 'font-weight': 700, fill: INK }, svg)
      .textContent = copy ? 'Copy the pattern.' : 'Draw the other half.';
    const tip = copy ? 'Join the dots to make the same picture.' : 'Make it match, like in a mirror.';
    const hint = el('text', { x: 158, y: iy + 54, 'font-size': 26, fill: '#6b7280', 'font-weight': 500 }, svg);
    hint.textContent = tip;

    const g = el('g', {}, svg);
    let grid; // the dots the child draws on
    let board;
    let marks;
    let targets = pattern;
    let shown = [];
    let model; // the grid the pattern is shown on
    if (copy) {
      const mx = 500 - MODEL / 2;
      const bx = 500 - BOARD / 2;
      const by = BOTTOM - BOARD;
      const pad = 52;
      model = { n, rows: n, x: mx + pad, y: TOP + pad, step: (MODEL - 2 * pad) / (n - 1) };
      grid = { n, rows: n, x: bx + 58, y: by + 58, step: (BOARD - 116) / (n - 1) };
      panel(g, mx, TOP, MODEL, MODEL, TINT, EDGE);
      board = panel(g, bx, by, BOARD, BOARD, '#fff', EDGE);
      api.emoji(g, '👀', mx - 62, TOP + MODEL / 2, 60);
      api.emoji(g, '✏️', bx - 62, by + BOARD / 2, 60);
      marks = el('g', {}, g);
      drawLines(g, model, pattern, { stroke: INK, 'stroke-width': 9 });
      drawDots(g, model, 9);
    } else {
      // The fold goes across the tall page: that leaves the most room between
      // dots, and the drawing hand never covers the half to look at.
      const rows = 2 * n - 1;
      const step = (BOTTOM - TOP - 100) / (rows - 1);
      const w = (n - 1) * step + 180;
      const x = 500 - w / 2;
      const fold = (TOP + BOTTOM) / 2;
      grid = { n, rows, x: x + 90, y: TOP + 50, step };
      model = grid;
      panel(g, x, TOP, w, BOTTOM - TOP, TINT, 'none');
      board = panel(g, x, TOP, w, BOTTOM - TOP, 'none', EDGE);
      el('path', { d: `M${x + 1.5} ${fold} H${x + w - 1.5} V${BOTTOM - 27.5} a26 26 0 0 1 -26 26 H${x + 27.5} a26 26 0 0 1 -26 -26 Z`, fill: '#fff' }, g);
      g.appendChild(board);
      api.emoji(g, '👀', x - 62, (TOP + fold) / 2, 60);
      api.emoji(g, '✏️', x - 62, (fold + BOTTOM) / 2, 60);
      el('line', { x1: x - 30, x2: x + w + 30, y1: fold, y2: fold, stroke: ACCENT, 'stroke-width': 5, 'stroke-dasharray': '20 13' }, g);
      marks = el('g', {}, g);
      drawLines(g, grid, pattern, { stroke: INK, 'stroke-width': 9 });
      const reflect = (d) => (rows - 1 - Math.floor(d / n)) * n + (d % n);
      shown = pattern;
      targets = pattern.map((key) => lineKey(...lineEnds(key).map(reflect)));
    }
    drawDots(g, grid, 12);

    g.setAttribute('data-kind', kind);
    g.setAttribute('data-n', n);
    g.setAttribute('data-step', grid.step);
    g.setAttribute('data-targets', JSON.stringify(targets.map((key) => lineAt(grid, key))));
    g.setAttribute('data-shown', JSON.stringify(pattern.map((key) => lineAt(model, key))));
    page = { svg, marks, hint, tip, board, grid, targets: new Set(targets), shown: new Set(shown), done: false };
  }

  // ---------------------------------------------------------------------------
  // Reading strokes
  // ---------------------------------------------------------------------------

  // All in dot spacings. NEAR stays under 0.447, the distance at which a line
  // to a dot two across and one down passes the dots beside it; a diagonal
  // passes them at 0.707. A stroke's two ends may miss their dot by more.
  const NEAR = 0.36;
  const NEAR_END = 0.46;
  const BOW = 0.5; // how far a long line may bend away from the dots it skips
  const LOOSE = 0.75; // how far a line between neighbours may wander

  // How far p is from the line a-b, and where along it (0..1) it is nearest.
  function toLine(p, a, b) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const L2 = dx * dx + dy * dy;
    const t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0;
    return { t, dist: Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy) };
  }

  // Adds the lines of one stroke to `lines`. A stretch that joins two dots
  // but is no line of the grid goes into `strays` as a list of page points.
  function readStroke(stroke, G, lines, strays) {
    const pts = stroke.pts.map((p) => [(p[0] - G.x) / G.step, (p[1] - G.y) / G.step]);
    const end = pts.length - 1;
    if (end < 1) return;
    // Dots in the order the stroke meets them, with the first and last piece
    // (pts[j - 1] to pts[j]) that touches each.
    const visits = [];
    const visit = (d, j) => {
      const v = visits[visits.length - 1];
      if (v && v.d === d) v.to = j;
      else visits.push({ d, from: j, to: j });
    };
    const visitEnd = (p, j) => {
      const x = Math.round(p[0]);
      const y = Math.round(p[1]);
      if (x < 0 || y < 0 || x >= G.n || y >= G.rows) return;
      if (Math.hypot(p[0] - x, p[1] - y) <= NEAR_END) visit(y * G.n + x, j);
    };
    visitEnd(pts[0], 1);
    for (let j = 1; j <= end; j++) {
      const hits = [];
      for (let d = 0; d < G.n * G.rows; d++) {
        const { t, dist } = toLine([d % G.n, Math.floor(d / G.n)], pts[j - 1], pts[j]);
        if (dist <= NEAR) hits.push([t, d]);
      }
      hits.sort((a, b) => a[0] - b[0]).forEach(([, d]) => visit(d, j));
    }
    visitEnd(pts[end], end);

    for (let v = 1; v < visits.length; v++) {
      const a = visits[v - 1];
      const b = visits[v];
      const A = [a.d % G.n, Math.floor(a.d / G.n)];
      const B = [b.d % G.n, Math.floor(b.d / G.n)];
      const between = pts.slice(a.to, b.from);
      const bend = Math.max(0, ...between.map((p) => toLine(p, A, B).dist));
      const dx = B[0] - A[0];
      const dy = B[1] - A[1];
      const steps = Math.max(Math.abs(dx), Math.abs(dy));
      const straight = !dx || !dy || Math.abs(dx) === Math.abs(dy);
      if (straight && bend <= (steps === 1 ? LOOSE : BOW)) {
        const one = (dy / steps) * G.n + dx / steps;
        for (let q = 0; q < steps; q++) lines.add(lineKey(a.d + q * one, a.d + (q + 1) * one));
      } else {
        strays.push([A, ...between, B].map(([x, y]) => [G.x + x * G.step, G.y + y * G.step]));
      }
    }
  }

  function onInk(strokes, svg, api) {
    if (!page || page.svg !== svg || !svg.contains(page.marks)) return;
    const { marks, hint, tip, board, grid, targets, shown } = page;
    const drawn = new Set();
    const strays = [];
    for (const s of strokes) if (s.pts) readStroke(s, grid, drawn, strays);
    const good = [...drawn].filter((key) => targets.has(key));
    const extra = [...drawn].filter((key) => !targets.has(key) && !shown.has(key));

    // Soft bands under the Pencil lines: green when right, dashed orange when
    // a line does not belong.
    marks.innerHTML = '';
    const orange = { stroke: EXTRA_BAND, 'stroke-width': 26, 'stroke-dasharray': '3 36' };
    drawLines(marks, grid, extra, Object.assign({ 'data-mark': 'extra' }, orange));
    for (const p of strays) {
      el('polyline', Object.assign({ points: p.map((q) => q.join()).join(' '), fill: 'none', 'stroke-linecap': 'round', 'data-mark': 'stray' }, orange), marks);
    }
    drawLines(marks, grid, good, { stroke: GOOD_BAND, 'stroke-width': 26, 'data-mark': 'good' });

    const wrong = extra.length + strays.length;
    hint.textContent = wrong ? 'Oops! Rub out the orange dotted line.' : tip;
    hint.setAttribute('fill', wrong ? '#c2410c' : '#6b7280');
    const finished = !wrong && good.length === targets.size;
    board.setAttribute('stroke', finished ? GOOD : EDGE);
    board.setAttribute('stroke-width', finished ? 7 : 3);
    if (finished && !page.done) {
      page.done = true;
      api.celebrate();
    }
  }

  // ---------------------------------------------------------------------------
  // Home tiles: a small pattern on its grid; the mirror pages show the fold
  // and a faint other half. Each list of dots [x, y] is one line.
  // ---------------------------------------------------------------------------

  const TILES = [
    [[0, 2], [0, 1], [1, 0], [2, 1], [2, 2], [0, 2]],
    [[0, 1], [1, 0], [2, 0], [3, 1], [3, 2], [2, 3], [1, 3], [0, 2], [0, 1]],
    [[2, 0], [4, 2], [3, 2], [3, 4], [1, 4], [1, 2], [0, 2], [2, 0]],
    [[0, 2], [0, 1], [1, 0], [2, 1], [2, 2]],
    [[0, 3], [0, 1], [1, 0], [2, 1], [3, 1], [3, 3]],
    [[0, 4], [0, 2], [2, 0], [4, 2], [3, 3], [3, 4]],
  ];

  function tile(i) {
    const { kind, n } = PAGES[i];
    const copy = kind === 'copy';
    const C = 'currentColor';
    const svg = el('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' });
    const rows = copy ? n : 2 * n - 1;
    const step = 172 / (rows - 1);
    const wide = (copy ? 172 : 124) / (n - 1); // the halves are stretched to fill the tile
    const x0 = copy ? 14 : 38;
    const at = ([x, y]) => `${x0 + x * wide} ${14 + y * step}`;
    const line = (pts, opacity) => el('path', {
      d: `M${pts.map(at).join(' L')}`, fill: 'none', stroke: C, 'stroke-width': copy ? 11 : 9,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity,
    }, svg);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < n; x++) {
        const [cx, cy] = at([x, y]).split(' ');
        el('circle', { cx, cy, r: copy ? 9 : 6, fill: C, opacity: 0.45 }, svg);
      }
    }
    line(TILES[i], 1);
    if (!copy) {
      line(TILES[i].map(([x, y]) => [x, rows - 1 - y]), 0.3);
      el('line', { x1: 4, x2: 196, y1: 100, y2: 100, stroke: C, 'stroke-width': 6, 'stroke-dasharray': '16 11' }, svg);
    }
    return svg;
  }

  (window.EXTRA_SETS = window.EXTRA_SETS || []).push({
    id: 'copy',
    title: 'Copy the Pattern',
    chip: '📐',
    accent: ACCENT,
    place: 'art',
    subtitle: 'new every time',
    fresh: true,
    count: PAGES.length,
    label: (i) => `${PAGES[i].kind === 'copy' ? 'Copy' : 'Half'} ${PAGES[i].n}×${PAGES[i].n}`,
    tile,
    build,
    onInk,
  });
})();
