/*
 * Maze pages: the child draws a way from an animal to what it is looking for.
 * Every page is new each time it opens (fresh). The mazes are "perfect": every
 * cell can be reached, and there is only one route between any two cells.
 *
 * onInk() follows each stroke through the grid. A stroke counts up to the
 * place where it goes through a wall; the good parts that touch, or nearly
 * touch, are joined, and the maze is solved when they link start and goal.
 * Until then a soft amber dot shows where a stroke went through a wall, so the
 * child can go on from there.
 *
 * For tests, the maze <g data-route> holds the answer in page units
 * ("x,y x,y ..."), with data-size (cells per side) and data-cells (one digit
 * per cell, row by row: 1 = open to the right, 2 = open below, 3 = both).
 */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#1f2937';
  const ACCENT = '#0d9488';
  const GOOD = '#16a34a';

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  const SIZES = [4, 5, 6, 7, 8, 9]; // cells per side

  // Who is looking for what.
  const PAIRS = [
    ['🐭', 'mouse', '🧀', 'cheese'], ['🐝', 'bee', '🌻', 'flower'], ['🐰', 'rabbit', '🥕', 'carrot'],
    ['🐵', 'monkey', '🍌', 'banana'], ['🐶', 'dog', '🦴', 'bone'], ['🐿️', 'squirrel', '🌰', 'nut'],
    ['🐻', 'bear', '🍯', 'honey'], ['🐱', 'cat', '🧶', 'wool'], ['🐧', 'penguin', '🐟', 'fish'],
    ['🐥', 'chick', '🐔', 'hen'], ['🐴', 'horse', '🍎', 'apple'], ['🐌', 'snail', '🍄', 'mushroom'],
    ['🐞', 'ladybug', '🍃', 'leaf'], ['🚀', 'rocket', '🌙', 'moon'], ['🚗', 'car', '🏠', 'house'],
  ];

  // ---------------------------------------------------------------------------
  // Making a maze. Cells are numbered row by row; open[c] is 1 when there is no
  // wall to the right of c, 2 when there is none below it, 3 for both.
  // ---------------------------------------------------------------------------

  // Are neighbours a and b (in either order) joined?
  function joined(open, n, a, b) {
    const lo = Math.min(a, b);
    return (open[lo] & (Math.abs(a - b) === n ? 2 : 1)) !== 0;
  }

  function neighbours(n, c) {
    const out = [];
    if (c >= n) out.push(c - n);
    if (c % n < n - 1) out.push(c + 1);
    if (c < n * (n - 1)) out.push(c + n);
    if (c % n > 0) out.push(c - 1);
    return out;
  }

  // Walk to a random unvisited neighbour; step back when there is none.
  function carve(n, rand) {
    const open = new Array(n * n).fill(0);
    const seen = new Set();
    const stack = [Math.floor(rand() * n * n)];
    seen.add(stack[0]);
    while (stack.length) {
      const c = stack[stack.length - 1];
      const next = neighbours(n, c).filter((d) => !seen.has(d));
      if (!next.length) { stack.pop(); continue; }
      const d = next[Math.floor(rand() * next.length)];
      open[Math.min(c, d)] |= Math.abs(c - d) === n ? 2 : 1;
      seen.add(d);
      stack.push(d);
    }
    return open;
  }

  // The route from the cell `from` to the farthest cell in the bottom row.
  function longRoute(open, n, from) {
    const prev = new Map([[from, -1]]);
    const queue = [from];
    let goal = -1;
    for (const c of queue) { // nearest first, so the last one found is farthest
      if (c >= n * (n - 1)) goal = c;
      for (const d of neighbours(n, c)) {
        if (!prev.has(d) && joined(open, n, c, d)) { prev.set(d, c); queue.push(d); }
      }
    }
    const route = [];
    for (let c = goal; c >= 0; c = prev.get(c)) route.unshift(c);
    return route;
  }

  // A maze whose route, from the top row to the bottom row, is not too short
  // and still leaves room for some wrong turns.
  function makeMaze(n, rand) {
    let best = null;
    for (let k = 0; k < 200; k++) {
      const open = carve(n, rand);
      const route = longRoute(open, n, Math.floor(rand() * n));
      const m = { n, open, route };
      if (route.length >= 2 * n && route.length <= 0.7 * n * n) return m;
      if (!best || Math.abs(route.length - 2.5 * n) < Math.abs(best.route.length - 2.5 * n)) best = m;
    }
    return best;
  }

  // ---------------------------------------------------------------------------
  // Drawing the walls: a rounded frame, and the inside walls joined into long
  // lines with soft bends.
  // ---------------------------------------------------------------------------

  // box: { x, y, cw, ch } (top left corner and cell size)
  function wallPath({ n, open }, box) {
    const links = new Map(); // grid corner -> the corners its walls lead to
    const V = n + 1;
    const link = (a, b) => {
      for (const [p, q] of [[a, b], [b, a]]) {
        if (!links.has(p)) links.set(p, []);
        links.get(p).push(q);
      }
    };
    for (let c = 0; c < n * n; c++) {
      const r = Math.floor(c / n);
      const q = c % n;
      if (q < n - 1 && !(open[c] & 1)) link(r * V + q + 1, (r + 1) * V + q + 1);
      if (r < n - 1 && !(open[c] & 2)) link((r + 1) * V + q, (r + 1) * V + q + 1);
    }
    const at = (v) => [box.x + (v % V) * box.cw, box.y + Math.floor(v / V) * box.ch];
    const onFrame = (v) => v < V || v >= V * n || v % V === 0 || v % V === n;
    const isEnd = (v) => onFrame(v) || links.get(v).length !== 2;
    const R = 0.22 * Math.min(box.cw, box.ch);
    const toward = (p, q) => {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [p[0] + (q[0] - p[0]) * R / L, p[1] + (q[1] - p[1]) * R / L];
    };
    const f = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    const done = new Set();
    let d = '';
    for (const [v, outs] of links) {
      if (!isEnd(v)) continue;
      for (const first of outs) {
        if (done.has(`${v}>${first}`)) continue;
        d += `M${f(at(v))}`;
        let a = v;
        let b = first;
        while (!isEnd(b)) {
          const c = links.get(b).find((x) => x !== a);
          d += ` L${f(toward(at(b), at(a)))} Q${f(at(b))} ${f(toward(at(b), at(c)))}`;
          a = b;
          b = c;
        }
        d += ` L${f(at(b))} `;
        done.add(`${b}>${a}`);
      }
    }
    return d;
  }

  function drawWalls(parent, maze, box, color, sw) {
    const g = el('g', { fill: 'none', stroke: color, 'stroke-width': sw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
    const w = box.cw * maze.n;
    el('rect', { x: box.x, y: box.y, width: w, height: box.ch * maze.n, rx: 0.22 * box.cw }, g);
    el('path', { d: wallPath(maze, box) }, g);
    return g;
  }

  // ---------------------------------------------------------------------------
  // Following the ink. A point near a wall or a corner could belong to any cell
  // within `slack` of it, so the place of the pen is a set of cells: the ones
  // near the point that it can have come to without going through a wall. A
  // bump into a wall, or a corner cut a little, keeps the set alive. When the
  // set is empty the pen has really gone through a wall.
  // ---------------------------------------------------------------------------

  function cellsNear(P, x, y) {
    const { n, box, slack } = P;
    const c0 = Math.max(0, Math.floor((x - slack - box.x) / box.cw));
    const c1 = Math.min(n - 1, Math.floor((x + slack - box.x) / box.cw));
    const r0 = Math.max(0, Math.floor((y - slack - box.y) / box.ch));
    const r1 = Math.min(n - 1, Math.floor((y + slack - box.y) / box.ch));
    const out = [];
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) out.push(r * n + c);
    return out;
  }

  // The cells of `near` that can be reached from `cells` without leaving `near`.
  function spread(P, cells, near) {
    const got = near.filter((c) => cells.includes(c));
    for (const c of got) {
      for (const d of near) {
        if (got.includes(d)) continue;
        const gap = Math.abs(c - d);
        const beside = gap === P.n || (gap === 1 && Math.floor(c / P.n) === Math.floor(d / P.n));
        if (beside && joined(P.open, P.n, c, d)) got.push(d);
      }
    }
    return got;
  }

  // Move from a to b in small steps. Returns the cells at b, empty if a wall was
  // crossed; visit(x, y, cells) sees every step.
  function walk(P, cells, a, b, visit) {
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (P.slack / 3)));
    for (let k = 1; k <= steps && cells.length; k++) {
      const x = a[0] + (b[0] - a[0]) * k / steps;
      const y = a[1] + (b[1] - a[1]) * k / steps;
      cells = spread(P, cells, cellsNear(P, x, y));
      if (cells.length && visit) visit(x, y, cells);
    }
    return cells;
  }

  // The good part of a stroke, from its first point up to where it goes through
  // a wall: { spots: [[x, y, cells]...], start, goal, length, bump }, or null.
  // bump is the place on the wall where it went through, if it did.
  function goodPart(P, pts) {
    const near = cellsNear(P, pts[0][0], pts[0][1]);
    // A stroke that starts on a wall may belong to either side: try each one,
    // and keep the side where it gets farthest (its own side if equal).
    const own = P.cellAt(pts[0]);
    const sides = [];
    for (const c of near.slice().sort((a, b) => (b === own) - (a === own))) {
      if (!sides.some((s) => s.includes(c))) sides.push(spread(P, [c], near));
    }
    let best = null;
    for (const side of sides) {
      const part = { spots: [], start: false, goal: false, length: 0, bump: null };
      const seen = new Set();
      const grain = P.reach / 3; // one spot per little square is enough
      const visit = (x, y, cells) => {
        part.length++;
        if (cells.includes(P.start)) part.start = true;
        if (cells.includes(P.goal) && Math.hypot(x - P.goalAt[0], y - P.goalAt[1]) < P.goalR) part.goal = true;
        const key = `${Math.floor(x / grain)},${Math.floor(y / grain)},${cells.slice().sort()}`;
        if (seen.has(key)) return;
        seen.add(key);
        part.spots.push([x, y, cells]);
      };
      let cells = side;
      let last = null;
      let inside = pts[0]; // the last point on the good side of the walls
      const note = (x, y, cs) => {
        last = [x, y, cs];
        if (cs.includes(P.cellAt(last))) inside = last;
        visit(x, y, cs);
      };
      note(pts[0][0], pts[0][1], cells);
      for (let i = 1; i < pts.length && cells.length; i++) cells = walk(P, cells, pts[i - 1], pts[i], note);
      if (!cells.length) part.bump = [inside[0], inside[1]];
      part.spots.push(last); // the very end, where the next stroke may go on
      if (!best || part.length > best.length) best = part;
    }
    if (best) {
      const xs = best.spots.map((p) => p[0]);
      const ys = best.spots.map((p) => p[1]);
      Object.assign(best, {
        x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys),
        near: new WeakMap(), // other good parts -> do they touch this one?
      });
    }
    return best;
  }

  // Do two good parts come close to each other, with no wall in between?
  // The answer is kept in A.near, so a new stroke is only compared once.
  function touching(P, A, B) {
    if (!A.near.has(B)) {
      const yes = findTouch(P, A, B);
      A.near.set(B, yes);
      B.near.set(A, yes);
    }
    return A.near.get(B);
  }

  function findTouch(P, A, B) {
    const R = P.reach;
    if (A.x0 - R > B.x1 || B.x0 - R > A.x1 || A.y0 - R > B.y1 || B.y0 - R > A.y1) return false;
    for (const a of A.spots) {
      if (a[0] < B.x0 - R || a[0] > B.x1 + R || a[1] < B.y0 - R || a[1] > B.y1 + R) continue;
      for (const b of B.spots) {
        if (Math.abs(a[0] - b[0]) > R || Math.hypot(a[0] - b[0], a[1] - b[1]) > R) continue;
        if (walk(P, a[2], a, b).some((c) => b[2].includes(c))) return true;
      }
    }
    return false;
  }

  function goodParts(P, strokes) {
    const parts = [];
    for (const s of strokes) {
      if (!s.pts || s.pts.length < 2) continue; // a tap is not a line
      if (!P.parts.has(s)) P.parts.set(s, goodPart(P, s.pts));
      const part = P.parts.get(s);
      if (part) parts.push(part);
    }
    return parts;
  }

  function isSolved(P, parts) {
    const reached = parts.filter((p) => p.start);
    let rest = parts.filter((p) => !p.start);
    for (const p of reached) {
      if (p.goal) return true;
      rest = rest.filter((q) => {
        if (!touching(P, p, q)) return true;
        reached.push(q);
        return false;
      });
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // Page
  // ---------------------------------------------------------------------------

  const AREA = { x: 50, y: 192, w: 900, h: 1046 };

  let page = null; // the page on show
  let lastPair = null;

  function build(svg, i, api) {
    const n = SIZES[i];
    const maze = makeMaze(n, api.rand);
    const pair = api.pick(PAIRS.filter((p) => p !== lastPair)); // 🎲 always brings someone else
    lastPair = pair;
    const [who, whoName, what, whatName] = pair;
    api.header(svg, `Mazes · ${n} × ${n}`);
    api.pageNumber(svg, i + 1);

    // Instruction, after a little picture of the job.
    const iy = 108;
    api.emoji(svg, who, 66, iy + 6, 56);
    el('path', { d: `M104 ${iy + 6} C 118 ${iy - 12}, 130 ${iy + 24}, 144 ${iy + 6}`, fill: 'none', stroke: ACCENT, 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
    api.emoji(svg, what, 182, iy + 6, 56);
    el('text', { x: 230, y: iy + 7, 'font-size': 38, 'font-weight': 700, fill: INK }, svg)
      .textContent = `Help the ${whoName} find the ${whatName}.`;
    el('text', { x: 230, y: iy + 46, 'font-size': 26, fill: '#6b7280', 'font-weight': 500 }, svg)
      .textContent = 'Draw the way. Do not cross the walls.';

    const box = { x: AREA.x, y: AREA.y, cw: AREA.w / n, ch: AREA.h / n };
    const cell = Math.min(box.cw, box.ch);
    const centre = (c) => [box.x + (c % n + 0.5) * box.cw, box.y + (Math.floor(c / n) + 0.5) * box.ch];
    const route = maze.route.map(centre);
    const start = maze.route[0];
    const goal = maze.route[maze.route.length - 1];

    const g = el('g', {
      'data-size': n,
      'data-cells': maze.open.join(''),
      'data-route': route.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '),
    }, svg);
    el('rect', { x: AREA.x, y: AREA.y, width: AREA.w, height: AREA.h, rx: 0.22 * box.cw, fill: '#f7fefc' }, g);
    const under = el('g', { 'pointer-events': 'none' }, g); // success marks below the pictures
    for (const [c, ch, fill, line] of [[start, who, '#ccfbf1', '#5eead4'], [goal, what, '#fef3c7', '#fcd34d']]) {
      const [x, y] = centre(c);
      el('circle', { cx: x, cy: y, r: cell * 0.39, fill, stroke: line, 'stroke-width': 3 }, g);
      api.emoji(g, ch, x, y + cell * 0.02, cell * 0.52);
    }
    drawWalls(g, maze, box, '#115e59', Math.max(10, Math.min(18, cell * 0.09)));
    const over = el('g', { 'pointer-events': 'none' }, g); // and above them

    page = {
      svg, under, over, n, box, open: maze.open, route, start, goal,
      goalAt: centre(goal),
      goalR: cell * 0.5, // the line must really get to the goal
      slack: Math.min(24, cell * 0.16), // how far a wobble may go past a wall
      reach: Math.min(70, cell * 0.45), // how near a new stroke must start to go on
      cellAt: ([x, y]) => {
        const c = Math.max(0, Math.min(n - 1, Math.floor((x - box.x) / box.cw)));
        const r = Math.max(0, Math.min(n - 1, Math.floor((y - box.y) / box.ch)));
        return r * n + c;
      },
      parts: new WeakMap(), // stroke -> its good part (a finished stroke never changes)
      done: false,
    };
  }

  function tick(g, cx, cy) {
    el('circle', { cx, cy, r: 20, fill: GOOD, stroke: '#fff', 'stroke-width': 3 }, g);
    el('path', { d: `M${cx - 9} ${cy + 1} L${cx - 2} ${cy + 8} L${cx + 10} ${cy - 7}`, fill: 'none', stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  }

  // "Oops, a wall": a small soft dot.
  function bumpMark(g, cx, cy, r) {
    const m = el('g', { 'data-bump': '' }, g);
    el('circle', { cx, cy, r, fill: '#fde68a', opacity: 0.75 }, m);
    el('circle', { cx, cy, r: r * 0.55, fill: '#fbbf24', stroke: '#fff', 'stroke-width': 2.5 }, m);
  }

  function onInk(strokes, svg, api) {
    if (!page || page.svg !== svg || !svg.contains(page.over)) return;
    const { under, over, box, route } = page;
    under.innerHTML = '';
    over.innerHTML = '';
    const cell = Math.min(box.cw, box.ch);
    const parts = goodParts(page, strokes);
    if (!isSolved(page, parts)) {
      for (const { bump } of parts) if (bump) bumpMark(over, bump[0], bump[1], Math.min(24, cell * 0.17));
      return;
    }
    // A soft green path, and a tick on both pictures.
    el('polyline', { points: route.map((p) => p.join(',')).join(' '), fill: 'none', stroke: '#bbf7d0', 'stroke-width': cell * 0.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, under);
    for (const [x, y] of [route[0], route[route.length - 1]]) {
      el('circle', { cx: x, cy: y, r: cell * 0.39, fill: 'none', stroke: GOOD, 'stroke-width': 5 }, over);
      tick(over, x + cell * 0.28, y - cell * 0.28);
    }
    if (!page.done) {
      page.done = true;
      api.celebrate();
    }
  }

  // Home tile: a small maze of the page's size, the same one every time.
  function tile(i) {
    const n = SIZES[i];
    let seed = 7 + i;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const maze = makeMaze(n, rand);
    const svg = el('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' });
    const box = { x: 8, y: 8, cw: 184 / n, ch: 184 / n };
    drawWalls(svg, maze, box, 'currentColor', 12 - n * 0.7);
    const ends = [maze.route[0], maze.route[maze.route.length - 1]];
    ends.forEach((c, k) => el('circle', {
      cx: box.x + (c % n + 0.5) * box.cw, cy: box.y + (Math.floor(c / n) + 0.5) * box.ch,
      r: box.cw * 0.25, fill: k ? '#f59e0b' : 'currentColor',
    }, svg));
    return svg;
  }

  (window.EXTRA_SETS = window.EXTRA_SETS || []).push({
    id: 'maze',
    title: 'Mazes',
    chip: '🌀',
    accent: ACCENT,
    place: 'puzzles',
    subtitle: 'new every time',
    fresh: true,
    count: SIZES.length,
    label: (i) => `${SIZES[i]} × ${SIZES[i]}`,
    tile,
    build,
    onInk,
  });
})();
