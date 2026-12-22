// Tracing Lines: pre-writing pages, one kind of line per page, easy to hard.
// Each row is a dotted path that takes a picture to its friend (🐝 → 🌸).
// The pages are fixed, so the child's writing is saved per page.
(function () {
  'use strict';

  // Dotted lines a little bolder than the letter pages: these are for
  // 4-5 year olds and the paths are long.
  const DOT = { color: '#9ca3af', sw: 6, gap: 11 };
  const GREEN = '#16a34a';
  const ACCENT = '#0ea5e9';

  // Page frame (viewBox 0 0 1000 1333).
  const AREA_TOP = 182; // below the title and instruction
  const AREA_BOT = 1240; // above the page number
  const X1 = 150; // where a row's path starts (after its picture)
  const X2 = 850; // where it ends (before the other picture)
  const PIC_L = 90; // picture centres
  const PIC_R = 910;
  const PIC = 58; // picture size

  // ---------------------------------------------------------------------------
  // Path shapes. Each returns a list of [x, y] points, in drawing order.
  // ---------------------------------------------------------------------------

  const TAU = Math.PI * 2;
  const sample = (n, f) => {
    const pts = [];
    for (let k = 0; k <= n; k++) pts.push(f(k / n));
    return pts;
  };
  const steps = (len) => Math.max(24, Math.ceil(len / 3));
  // 0 at whole numbers, 1 halfway between: a round-topped rainbow arch.
  const arch = (u) => Math.pow(Math.abs(Math.sin(Math.PI * u)), 0.7);

  const shapes = {
    line: (x1, y1, x2, y2) => [[x1, y1], [x2, y2]],

    // Up-and-down mountains with n peaks, starting at the bottom left.
    zigzag(x1, x2, cy, h, n) {
      const pts = [];
      for (let k = 0; k <= 2 * n; k++) pts.push([x1 + (x2 - x1) * k / (2 * n), k % 2 ? cy - h : cy + h]);
      return pts;
    },

    // Smooth waves, first going up.
    wave: (x1, x2, cy, h, periods) =>
      sample(steps((x2 - x1) * 1.6), (t) => [x1 + (x2 - x1) * t, cy - h * Math.sin(TAU * periods * t)]),

    // Rainbow hops (∩∩∩) standing on a baseline.
    hills: (x1, x2, base, h, n) =>
      sample(steps((x2 - x1) * 2), (t) => [x1 + (x2 - x1) * t, base - h * arch(n * t)]),

    // Cups (∪∪∪) hanging from a top line.
    cups: (x1, x2, top, h, n) =>
      sample(steps((x2 - x1) * 2), (t) => [x1 + (x2 - x1) * t, top + h * arch(n * t)]),

    // Castle wall: a short walk in, then n square towers.
    castle(x1, x2, base, h, n) {
      const w = (x2 - x1) / (2 * n);
      const pts = [[x1, base]];
      let x = x1 + w / 2;
      for (let k = 0; k < n; k++) {
        pts.push([x, base], [x, base - h], [x + w, base - h], [x + w, base]);
        x += 2 * w;
      }
      pts.push([x2, base]);
      return pts;
    },

    // Joined cursive loops (like "llll"), from the bottom left: a prolate
    // cycloid stretched to fit x1..x2, h above and below cy.
    loops(x1, x2, cy, h, n) {
      const D = 1.75; // more than 1 makes the loops
      const raw = sample(n * 90, (t) => {
        const a = Math.PI + TAU * n * t;
        return [a - D * Math.sin(a), -Math.cos(a)];
      });
      const xs = raw.map((p) => p[0]);
      const lo = Math.min(...xs);
      const s = (x2 - x1) / (Math.max(...xs) - lo);
      return raw.map(([x, y]) => [x1 + (x - lo) * s, cy + y * h]);
    },

    // Circle starting at the top and going left (anticlockwise), like "o".
    circle: (cx, cy, r) =>
      sample(steps(TAU * r), (t) => {
        const a = -Math.PI / 2 - TAU * t;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      }),

    // Snail shell: from the top outside, winding in (anticlockwise).
    spiral: (cx, cy, r, turns) =>
      sample(steps(Math.PI * r * turns), (t) => {
        const a = -Math.PI / 2 - TAU * turns * t;
        const rr = r * (1 - t) + 5 * t;
        return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
      }),
  };

  // ---------------------------------------------------------------------------
  // Drawing helpers
  // ---------------------------------------------------------------------------

  const toD = (pts) => 'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L');
  const isList = (a) => Array.isArray(a[0][0]); // several paths, not one

  function dotted(svg, api, pts) {
    return api.el('path', {
      d: toD(pts), fill: 'none', stroke: DOT.color, 'stroke-width': DOT.sw,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': `0.01 ${DOT.gap}`,
    }, svg);
  }

  // Green start dot and a small arrow beside it, pointing along the path.
  // side 1 puts the arrow on the path's left, -1 on its right (outside a
  // circle that goes round to the left).
  function startMark(svg, api, pts, side) {
    const [x0, y0] = pts[0];
    let k = 1;
    while (k < pts.length - 1 && Math.hypot(pts[k][0] - x0, pts[k][1] - y0) < 12) k++;
    let dx = pts[k][0] - x0;
    let dy = pts[k][1] - y0;
    const m = Math.hypot(dx, dy) || 1;
    dx /= m; dy /= m;
    const ang = Math.atan2(dy, dx) * 180 / Math.PI;
    const g = api.el('g', {}, svg);
    const ax = x0 + dx * 22 + side * dy * 22;
    const ay = y0 + dy * 22 - side * dx * 22;
    api.el('path', {
      d: 'M-14 0 L8 0 M-1 -8 L8 0 L-1 8',
      transform: `translate(${ax.toFixed(1)} ${ay.toFixed(1)}) rotate(${ang.toFixed(1)})`,
      fill: 'none', stroke: GREEN, 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, g);
    api.el('circle', { cx: x0, cy: y0, r: 9, fill: GREEN, stroke: '#fff', 'stroke-width': 2.5 }, g);
  }

  function trace(svg, api, pts, side) {
    dotted(svg, api, pts);
    startMark(svg, api, pts, side || 1);
  }

  // Soft rounded lane behind a row so the rows read as separate tasks.
  function lane(svg, api, y, h) {
    api.el('rect', { x: 40, y: y + 6, width: 920, height: h - 12, rx: 26, fill: '#f8fafc', stroke: '#e5e7eb', 'stroke-width': 2 }, svg);
  }

  // Splits the area into n equal rows: [{ top, h, cy }].
  function rows(n) {
    const h = (AREA_BOT - AREA_TOP) / n;
    return Array.from({ length: n }, (_, r) => ({ top: AREA_TOP + r * h, h, cy: AREA_TOP + (r + 0.5) * h }));
  }

  // One row per pair of pictures, with dotted path(s) from make(row, r) between.
  function rowPage(svg, api, pairs, make, side) {
    rows(pairs.length).forEach((row, r) => {
      lane(svg, api, row.top, row.h);
      api.emoji(svg, pairs[r][0], PIC_L, row.cy, PIC);
      api.emoji(svg, pairs[r][1], PIC_R, row.cy, PIC);
      const out = make(row, r);
      for (const pts of isList(out) ? out : [out]) trace(svg, api, pts, side);
    });
  }

  // n separate shapes (circles, spirals) spaced evenly along a row, a little
  // low so the start arrow above each one stays inside the row.
  function shapesRow(row, n, size, make) {
    const pitch = (X2 - X1) / n;
    return Array.from({ length: n }, (_, k) => make(X1 + pitch * (k + 0.5), row.cy + 10, size));
  }

  // Two bands of lines, each from a top picture down to a bottom one.
  // bands: [{ lean, pairs }], lean = how far right the bottom end is.
  function columnPage(svg, api, bands) {
    const mid = (AREA_TOP + AREA_BOT) / 2;
    const spans = [[AREA_TOP, mid], [mid, AREA_BOT]];
    bands.forEach((b, i) => {
      const [top, bot] = spans[i];
      lane(svg, api, top, bot - top);
      const yT = top + 58;
      const yB = bot - 58;
      const n = b.pairs.length;
      const spread = 820 - Math.abs(b.lean);
      const left = 90 + Math.max(0, -b.lean);
      b.pairs.forEach(([a, z], k) => {
        const xT = left + spread * k / (n - 1);
        const xB = xT + b.lean;
        api.emoji(svg, a, xT, yT, 52);
        api.emoji(svg, z, xB, yB, 52);
        const len = Math.hypot(xB - xT, yB - yT);
        const ux = (xB - xT) / len;
        const uy = (yB - yT) / len;
        const gap = 54;
        trace(svg, api, shapes.line(xT + ux * gap, yT + uy * gap, xB - ux * gap, yB - uy * gap));
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Pages (easy to hard). Rows get a little smaller and tighter going down.
  // ---------------------------------------------------------------------------

  const ease = (a, b, r) => a + (b - a) * r / 5; // row r of 6

  const PAGES = [
    {
      title: 'Standing lines', note: 'Start at the green dot and go straight down.',
      icon: [[[25, 15], [25, 85]], [[50, 15], [50, 85]], [[75, 15], [75, 85]]],
      draw: (svg, api) => columnPage(svg, api, [
        { lean: 0, pairs: [['🍎', '🧺'], ['☁️', '🌷'], ['🐒', '🍌'], ['🪂', '🏝️'], ['🐦', '🪺'], ['💧', '🌱']] },
        { lean: 0, pairs: [['🌧️', '☂️'], ['🍐', '🧺'], ['🐿️', '🌰'], ['🚁', '🏠'], ['🌟', '🎄'], ['🐝', '🌻'], ['🍂', '🦔']] },
      ]),
    },
    {
      title: 'Sleeping lines', note: 'Start at the green dot and go across.',
      icon: [[[12, 25], [88, 25]], [[12, 50], [88, 50]], [[12, 75], [88, 75]]],
      draw: (svg, api) => rowPage(svg, api,
        [['🚗', '🏠'], ['🐝', '🌸'], ['🐭', '🧀'], ['🐶', '🦴'], ['🐵', '🍌'], ['🐰', '🥕']],
        (row) => shapes.line(X1, row.cy, X2, row.cy)),
    },
    {
      title: 'Slanting lines', note: 'Slide down from the green dot.',
      icon: [[[15, 15], [42, 85]], [[85, 15], [58, 85]]],
      draw: (svg, api) => columnPage(svg, api, [
        { lean: 130, pairs: [['🐧', '🐟'], ['⛷️', '🏁'], ['🍂', '🧺'], ['🐿️', '🌰'], ['🛷', '⛄']] },
        { lean: -130, pairs: [['🍎', '🧺'], ['🐦', '🪺'], ['🌧️', '🌷'], ['🚀', '🌍'], ['🐞', '🍃']] },
      ]),
    },
    {
      title: 'Zigzag lines', note: 'Go up and down the mountains.',
      icon: shapes.zigzag(10, 90, 50, 25, 3),
      draw: (svg, api) => rowPage(svg, api,
        [['🐞', '🍃'], ['🐿️', '🌰'], ['🦊', '🍇'], ['🐜', '🍉'], ['🐔', '🌽'], ['🐻', '🍯']],
        (row, r) => shapes.zigzag(X1, X2, row.cy, ease(55, 38, r), 3 + r)),
    },
    {
      title: 'Wavy lines', note: 'Ride the waves, up and down.',
      icon: shapes.wave(8, 92, 50, 22, 2),
      draw: (svg, api) => rowPage(svg, api,
        [['⛵', '🏝️'], ['🐠', '🐚'], ['🐟', '🫧'], ['🦆', '🌾'], ['🐬', '🏖️'], ['🐙', '🦀']],
        (row, r) => shapes.wave(X1, X2, row.cy, ease(52, 36, r), [2, 2.5, 3, 3.5, 4, 5][r])),
    },
    {
      title: 'Rainbow lines', note: 'Hop over each rainbow.',
      icon: shapes.hills(8, 92, 72, 44, 3),
      draw: (svg, api) => rowPage(svg, api,
        [['🐰', '🥕'], ['⚽', '🥅'], ['🐸', '🌼'], ['🦘', '🌴'], ['🐱', '🧶'], ['🐥', '🌽']],
        (row, r) => {
          const h = ease(100, 64, r);
          return shapes.hills(X1, X2, row.cy + h / 2, h, 3 + r);
        }),
    },
    {
      title: 'Cup lines', note: 'Swing down and up, like a cup.',
      icon: shapes.cups(8, 92, 28, 44, 3),
      draw: (svg, api) => rowPage(svg, api,
        [['🐒', '🍌'], ['🐝', '🍯'], ['🦋', '🌷'], ['🐧', '🐟'], ['🐨', '🌿'], ['🐼', '🎋']],
        (row, r) => {
          const h = ease(100, 64, r);
          return shapes.cups(X1, X2, row.cy - h / 2, h, 3 + r);
        }),
    },
    {
      title: 'Castle lines', note: 'Up, across, down. Build the castle walls.',
      icon: shapes.castle(8, 92, 72, 44, 3),
      draw: (svg, api) => rowPage(svg, api,
        [['👸', '🏰'], ['🚜', '🌽'], ['🐭', '🧀'], ['🤖', '🔋'], ['🐫', '🌵'], ['🐘', '🥜']],
        (row, r) => {
          const h = ease(90, 60, r);
          return shapes.castle(X1, X2, row.cy + h / 2, h, [3, 3, 4, 5, 6, 7][r]);
        }, -1),
    },
    {
      title: 'Circles', note: 'Start at the top and go round to the left.',
      icon: shapes.circle(50, 50, 36),
      draw: (svg, api) => rowPage(svg, api,
        [['🐶', '⚽'], ['🐻', '🍪'], ['🐵', '🍩'], ['🐔', '🥚'], ['🐟', '🫧'], ['🧸', '🎈']],
        (row, r) => shapesRow(row, [4, 4, 5, 6, 7, 8][r], [60, 54, 48, 42, 36, 31][r], shapes.circle), -1),
    },
    {
      title: 'Loopy lines', note: 'Loop up and around, like a bee flying.',
      icon: shapes.loops(8, 92, 50, 34, 3),
      draw: (svg, api) => rowPage(svg, api,
        [['🐝', '🌸'], ['🦋', '🌷'], ['✈️', '☁️'], ['🐞', '🍀'], ['🐦', '🌳'], ['🦇', '🌙']],
        (row, r) => shapes.loops(X1, X2, row.cy, ease(58, 42, r), 4 + r)),
    },
    {
      title: 'Spirals', note: 'Go round and round, into the middle.',
      icon: shapes.spiral(50, 50, 40, 2.5),
      draw: (svg, api) => rowPage(svg, api,
        [['🐌', '🍃'], ['🐚', '🦀'], ['🍭', '😋'], ['🐌', '🍓'], ['🐙', '🐚'], ['🌀', '🌈']],
        (row, r) => shapesRow(row, [3, 3, 4, 4, 5, 5][r], [62, 60, 58, 56, 54, 52][r],
          (cx, cy, size) => shapes.spiral(cx, cy, size, [1.75, 2, 2, 2.25, 2.25, 2.5][r])), -1),
    },
    {
      title: 'Mix it up!', note: 'All the lines together. You can do it!',
      icon: [shapes.wave(8, 92, 30, 12, 2), shapes.zigzag(8, 92, 72, 14, 4)],
      draw: (svg, api) => rowPage(svg, api,
        [['🚗', '🏠'], ['⛵', '🏝️'], ['🐰', '🥕'], ['👸', '🏰'], ['🐒', '🍌'], ['🐝', '🌸']],
        (row, r) => [
          () => shapes.zigzag(X1, X2, row.cy, 40, 7),
          () => shapes.wave(X1, X2, row.cy, 38, 4),
          () => shapes.hills(X1, X2, row.cy + 34, 68, 7),
          () => shapes.castle(X1, X2, row.cy + 30, 60, 5),
          () => shapes.cups(X1, X2, row.cy - 34, 68, 7),
          () => shapes.loops(X1, X2, row.cy, 44, 8),
        ][r]()),
    },
  ];

  // ---------------------------------------------------------------------------
  // Icons (home tile and the top right of each page)
  // ---------------------------------------------------------------------------

  const NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // Small solid drawing of a page's kind of line, in currentColor.
  function icon(p, attrs) {
    const svg = svgEl('svg', Object.assign({ viewBox: '0 0 100 100', 'aria-hidden': 'true' }, attrs));
    for (const pts of isList(p.icon) ? p.icon : [p.icon]) {
      svgEl('path', {
        d: toD(pts), fill: 'none', stroke: 'currentColor', 'stroke-width': 9,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      }, svg);
    }
    return svg;
  }

  (window.EXTRA_SETS = window.EXTRA_SETS || []).push({
    id: 'lines',
    title: 'Tracing Lines',
    chip: '〰️',
    accent: ACCENT,
    place: 'art',
    subtitle: 'Get ready to write: lines, curves and loops',
    count: PAGES.length,
    label: (i) => PAGES[i].title,
    tile: (i) => icon(PAGES[i], {}),
    build(svg, i, api) {
      const p = PAGES[i];
      api.header(svg, 'Tracing Lines');
      api.el('text', { x: 40, y: 112, 'font-size': 46, 'font-weight': 800, fill: '#1f2937' }, svg).textContent = p.title;
      api.el('text', { x: 42, y: 154, 'font-size': 25, 'font-weight': 600, fill: '#6b7280' }, svg).textContent = p.note;
      svg.appendChild(icon(p, { x: 872, y: 72, width: 84, height: 84, color: ACCENT }));
      p.draw(svg, api);
      api.pageNumber(svg, i + 1);
    },
  });
})();
