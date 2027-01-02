// Shapes: one basic shape per page. A big model with arrows, a picture made
// from the shape, its name to trace, the shape in smaller and smaller sizes,
// and room to draw it alone. The last page is a rocket made from all of them.
// The pages are fixed, so the child's writing is saved per page.
(function () {
  'use strict';

  const ACCENT = '#0d9488';
  const GREEN = '#16a34a';
  const LINE = '#4b5563'; // the finished lines of a picture
  const DOT = { color: '#9ca3af', sw: 6.5, gap: 12 };
  const LANE = { fill: '#f8fafc', stroke: '#e5e7eb', 'stroke-width': 2, rx: 26 };

  // ---------------------------------------------------------------------------
  // The shapes, in a -1..1 box. Each is a list of sides and each side a list of
  // [x, y] points, in drawing order: from the top and round to the left, the
  // way the letter o goes.
  // ---------------------------------------------------------------------------

  const RAD = Math.PI / 180;
  const sample = (n, f) => Array.from({ length: n + 1 }, (_, k) => f(k / n));
  // Part of an ellipse, from angle a to b (degrees, 0 = right, 90 = down).
  const arc = (cx, cy, rx, ry, a, b) => sample(72, (t) => {
    const u = (a + (b - a) * t) * RAD;
    return [cx + rx * Math.cos(u), cy + ry * Math.sin(u)];
  });
  const bezier = (p, q, r, s) => sample(24, (t) => [0, 1].map((k) =>
    p[k] * (1 - t) ** 3 + 3 * q[k] * t * (1 - t) ** 2 + 3 * r[k] * t * t * (1 - t) + s[k] * t ** 3));
  const polygon = (...pts) => pts.map((p, k) => [p, pts[(k + 1) % pts.length]]);

  const heartLeft = bezier([0, -0.5], [-0.2, -1], [-1, -1], [-1, -0.3])
    .concat(bezier([-1, -0.3], [-1, 0.2], [-0.35, 0.5], [0, 0.92]).slice(1));
  const starPoint = (k) => {
    const r = k % 2 ? 0.46 : 1.05;
    const a = (-90 - 36 * k) * RAD;
    return [r * Math.cos(a), r * Math.sin(a) + 0.1];
  };

  const SHAPES = {
    circle: [arc(0, 0, 0.95, 0.95, -90, -450)],
    square: polygon([-0.86, -0.86], [-0.86, 0.86], [0.86, 0.86], [0.86, -0.86]),
    triangle: polygon([0, -0.87], [-1, 0.87], [1, 0.87]),
    rectangle: polygon([-1, -0.6], [-1, 0.6], [1, 0.6], [1, -0.6]),
    oval: [arc(0, 0, 0.68, 1, -90, -450)],
    diamond: polygon([0, -1], [-0.74, 0], [0, 1], [0.74, 0]),
    star: polygon(...Array.from({ length: 10 }, (_, k) => starPoint(k))),
    heart: [heartLeft, heartLeft.slice().reverse().map(([x, y]) => [-x, y])],
    // Two arcs that meet at the tips, like a fat letter c.
    crescent: [arc(0.25, 0, 1, 1, -60, -300), arc(0.823, 0, 0.873, 0.873, 97.3, 262.7)
      .map((p, k, all) => (k === 0 ? [0.75, 0.866] : k === all.length - 1 ? [0.75, -0.866] : p))],
    hexagon: polygon([-0.5, -0.87], [-1, 0], [-0.5, 0.87], [0.5, 0.87], [1, 0], [0.5, -0.87]),
  };
  const NAMES = Object.keys(SHAPES);

  // ---------------------------------------------------------------------------
  // Drawing helpers
  // ---------------------------------------------------------------------------

  // The sides of a shape on the page: centre (cx, cy), size r, or rx and ry to
  // stretch it.
  const place = (name, cx, cy, rx, ry) =>
    SHAPES[name].map((side) => side.map(([x, y]) => [cx + x * rx, cy + y * (ry || rx)]));
  const toD = (pts) => 'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L');
  const outline = (sides) => sides.map((s, k) => toD(s).replace('M', k ? 'L' : 'M')).join('') + 'Z';
  const length = (pts) => pts.reduce((n, p, k) => (k ? n + Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1]) : 0), 0);

  // The point at fraction f of a side, and the way the side goes there.
  function along(pts, f) {
    let left = length(pts) * f;
    for (let k = 1; k < pts.length; k++) {
      const [x, y] = pts[k - 1];
      const dx = pts[k][0] - x;
      const dy = pts[k][1] - y;
      const n = Math.hypot(dx, dy);
      if (n && (left <= n || k === pts.length - 1)) return { x: x + dx * left / n, y: y + dy * left / n, dx: dx / n, dy: dy / n };
      left -= n;
    }
  }

  function arrow(svg, api, x, y, dx, dy, k, color) {
    api.el('path', {
      d: 'M-15 0H11M1 -9L11 0L1 9',
      transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Math.atan2(dy, dx) / RAD).toFixed(1)}) scale(${k})`,
      fill: 'none', stroke: color, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, svg);
  }

  // Dotted sides to trace. Every side has its own dots, spaced to end exactly
  // in the corners, so that the corners stay sharp.
  function dotted(svg, api, sides, gap) {
    for (const pts of sides) {
      const len = length(pts);
      const step = len / Math.max(2, Math.round(len / (gap || DOT.gap)));
      api.el('path', {
        d: toD(pts), fill: 'none', stroke: DOT.color, 'stroke-width': DOT.sw,
        'stroke-linecap': 'round', 'stroke-dasharray': `0.01 ${(step - 0.01).toFixed(3)}`,
      }, svg);
    }
  }

  // Green dot where to start, and an arrow outside the shape, if asked for.
  function start(svg, api, sides, withArrow) {
    const s = along(sides[0], 0);
    if (withArrow) {
      const a = along(sides[0], Math.min(0.5, 26 / length(sides[0])));
      arrow(svg, api, a.x - a.dy * 22, a.y + a.dx * 22, a.dx, a.dy, 0.9, GREEN);
    }
    api.el('circle', { cx: s.x, cy: s.y, r: 9, fill: GREEN, stroke: '#fff', 'stroke-width': 2.5 }, svg);
  }

  function trace(svg, api, sides, withArrow) {
    dotted(svg, api, sides);
    start(svg, api, sides, withArrow);
  }

  const card = (svg, api, x, y, width, height, more) =>
    api.el('rect', Object.assign({ x, y, width, height }, LANE, more), svg);

  const text = (svg, api, s, x, y, size, attrs) => {
    api.el('text', Object.assign({ x, y, 'font-size': size, 'font-weight': 600, fill: '#6b7280' }, attrs), svg).textContent = s;
  };

  function heading(svg, api, title, note) {
    api.header(svg, 'Shapes');
    text(svg, api, title, 40, 112, 46, { 'font-weight': 800, fill: '#1f2937' });
    text(svg, api, note, 42, 154, 25);
  }

  // ---------------------------------------------------------------------------
  // Pictures with the shape in them. (0, 0) is the middle of the card, about
  // 200 to each side. `at` is the dotted shape: [x, y, size].
  // ---------------------------------------------------------------------------

  const r1 = (n) => Math.round(n * 10) / 10;
  const O = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry || rx} 0 1 0 ${2 * rx} 0a${rx} ${ry || rx} 0 1 0 ${-2 * rx} 0`;
  const R = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
  const ray = (cx, cy, a, b, deg) => `M${r1(cx + a * Math.cos(deg * RAD))} ${r1(cy + a * Math.sin(deg * RAD))}L${r1(cx + b * Math.cos(deg * RAD))} ${r1(cy + b * Math.sin(deg * RAD))}`;
  const sparkle = (x, y, s) => `M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`;
  const bow = (x, y) => `M${x} ${y}l-11 -20h22ZM${x} ${y}l-11 20h22Z`;
  const eyes = (x, y, gap, r) => O(x - gap, y, r) + O(x + gap, y, r);
  const smile = (x, y, w) => `M${x - w} ${y}Q${x} ${y + w * 1.1} ${x + w} ${y}`;
  const bell = (deg) => `M${r1(118 * Math.cos((deg - 19) * RAD))} ${r1(5 + 118 * Math.sin((deg - 19) * RAD))}`
    + `A42 42 0 0 1 ${r1(118 * Math.cos((deg + 19) * RAD))} ${r1(5 + 118 * Math.sin((deg + 19) * RAD))}Z`;

  const PAGES = [
    {
      name: 'circle', note: 'Round and round. No corners!', color: '#fecaca', thing: 'a clock',
      at: [0, 5, 110],
      lines: [30, 60, 120, 150, 210, 240, 300, 330].map((a) => ray(0, 5, 82, 92, a)).join('')
        + 'M0 5V-44M0 5H34' + bell(-46) + bell(-134) + ray(0, 5, 118, 148, 58) + ray(0, 5, 118, 148, 122),
      solid: O(0, 5, 7),
      words: [['12', 0, -63], ['3', 76, 14], ['6', 0, 91], ['9', -76, 14]],
    },
    {
      name: 'square', note: '4 sides, all the same.', color: '#bfdbfe', thing: 'a present',
      at: [0, 32, 116],
      lines: 'M-15 -60V124M15 -60V124M-92 17H-15M15 17H92M-92 47H-15M15 47H92'
        + 'M-12 -78C-36 -128 -96 -130 -92 -98C-89 -74 -44 -70 -12 -78M12 -78C36 -128 96 -130 92 -98C89 -74 44 -70 12 -78' + O(0, -82, 13),
    },
    {
      name: 'triangle', note: '3 sides and 3 corners.', color: '#fde68a', thing: 'a slice of pizza',
      at: [0, -22, 138],
      lines: 'M-136 109C-164 112 -164 142 -136 142H136C164 142 164 112 136 109'
        + O(0, -48, 19) + O(-46, 42, 24) + O(38, 24, 21) + O(54, 76, 13) + 'M-6 72q10 -12 20 0M-26 -6q8 -8 16 0M-92 82q9 -8 18 0',
    },
    {
      name: 'rectangle', note: '2 long sides and 2 short sides.', color: '#bbf7d0', thing: 'a bus',
      at: [0, -22, 172],
      lines: R(-150, -100, 62, 58, 10) + R(-74, -100, 62, 58, 10) + R(2, -100, 62, 58, 10) + R(82, -100, 66, 148, 10)
        + 'M115 -100V48M-150 -16H64M-150 6H64M-132 92A36 36 0 0 0 -60 92M-110 92A14 14 0 0 0 -82 92M50 92A36 36 0 0 0 122 92M72 92A14 14 0 0 0 100 92',
    },
    {
      name: 'oval', note: 'A circle that grew long.', color: '#fbcfe8', thing: 'a balloon',
      at: [0, -34, 112],
      lines: 'M0 82L-13 100H13ZM0 100C-30 118 28 132 -4 152' + smile(0, -20, 24) + 'M48 -76Q55 -58 53 -38'
        + 'M-178 60a17 17 0 0 1 8 -32a26 26 0 0 1 48 -4a20 20 0 0 1 12 36ZM112 -92a15 15 0 0 1 8 -28a23 23 0 0 1 42 -4a18 18 0 0 1 12 32Z',
      solid: eyes(0, -44, 24, 6),
    },
    {
      name: 'diamond', note: '4 sides, standing on a corner.', color: '#ddd6fe', thing: 'a kite',
      at: [0, -42, 122],
      lines: 'M0 -150V68M-78 -42H78M0 86C40 90 30 128 70 128S110 108 150 124' + bow(70, 128) + bow(110, 120),
    },
    {
      name: 'star', note: '5 points. Count them!', color: '#fef08a', thing: 'a magic wand',
      at: [0, -44, 112],
      lines: 'M-9 30V150H9V30M-9 132H9' + smile(0, -24, 20)
        + sparkle(-142, -116, 15) + sparkle(142, -106, 19) + sparkle(-128, 84, 19) + sparkle(120, 104, 14),
      solid: eyes(0, -46, 20, 6),
    },
    {
      name: 'heart', note: '2 bumps and 1 point.', color: '#fda4af', thing: 'a teddy bear',
      at: [0, 52, 92],
      lines: O(0, -98, 54, 50) + 'M-52 -115A25 25 0 1 1 -24 -144M52 -115A25 25 0 1 0 24 -144' + O(0, -84, 22, 17) + 'M0 -84V-76M-8 -75Q0 -68 8 -75'
        + 'M-46 -64C-96 -52 -124 -8 -118 26M46 -64C96 -52 124 -8 118 26' + O(-112, 46, 20, 22) + O(112, 46, 20, 22)
        + O(-66, 130, 30, 24) + O(66, 130, 30, 24),
      solid: eyes(0, -108, 20, 6) + O(0, -91, 8, 5),
    },
    {
      name: 'crescent', note: 'Like the moon at night.', color: '#c7d2fe', thing: 'the moon',
      at: [-34, -18, 122],
      lines: 'M-102 -38q12 12 24 0M-98 8q14 17 34 6'
        + 'M96 138a24 24 0 0 1 8 -46a36 36 0 0 1 66 -8a28 28 0 0 1 20 54Z'
        + sparkle(36, -28, 18) + sparkle(124, -106, 20) + sparkle(118, 8, 15) + sparkle(-166, -130, 13) + sparkle(-164, 116, 16),
    },
    {
      name: 'hexagon', note: '6 sides. Can you count them?', color: '#a7f3d0', thing: 'a turtle',
      at: [-18, -14, 118],
      lines: outline(place('hexagon', -18, -14, 52)) + [0, 60, 120, 180, 240, 300].map((a) => ray(-18, -14, 52, a % 180 ? 92 : 94, a)).join('')
        + 'M108 -14C112 -52 176 -56 178 -16C180 16 140 26 92 18' + 'M148 2q12 6 20 -4'
        + 'M-82 97V122Q-82 136 -66 136H-48Q-34 136 -34 122V97M-2 97V122Q-2 136 14 136H32Q46 136 46 122V97M-136 2Q-160 6 -168 26Q-146 32 -126 20',
      solid: O(150, -22, 6),
    },
    { title: 'Rocket', note: 'Trace the rocket. Then find all 10 shapes!' },
  ];
  const MIX = PAGES.length - 1;
  const title = (p) => p.title || p.name[0].toUpperCase() + p.name.slice(1);

  // ---------------------------------------------------------------------------
  // Shape pages
  // ---------------------------------------------------------------------------

  // A wide pale road with dots along its middle and arrows to follow.
  function model(svg, api, p, cx, cy, r) {
    const sides = place(p.name, cx, cy, r);
    api.el('path', { d: outline(sides), fill: '#fff', stroke: p.color, 'stroke-width': 34, 'stroke-linejoin': 'round' }, svg);
    dotted(svg, api, sides, 14);
    const few = sides.length === 1 ? [0.14, 0.4, 0.65, 0.9] : sides.length === 2 ? [0.3, 0.75] : [0.55];
    sides.forEach((side, k) => {
      if (sides.length > 6 && k % 2) return; // a star has too many sides for an arrow on each
      for (const f of few) {
        const a = along(side, f);
        api.el('circle', { cx: a.x, cy: a.y, r: 15, fill: p.color }, svg); // no dots under the arrow
        arrow(svg, api, a.x, a.y, a.dx, a.dy, 1, GREEN);
      }
    });
    const s = along(sides[0], 0);
    api.el('circle', { cx: s.x, cy: s.y, r: 14, fill: GREEN, stroke: '#fff', 'stroke-width': 3 }, svg);
  }

  function picture(svg, api, p, cx, cy) {
    const g = api.el('g', { transform: `translate(${cx} ${cy}) scale(0.92)` }, svg);
    const line = { stroke: LINE, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    api.el('path', Object.assign({ d: p.lines, fill: 'none' }, line), g);
    if (p.solid) api.el('path', { d: p.solid, fill: LINE }, g);
    for (const [s, x, y] of p.words || []) text(g, api, s, x, y, 27, { 'text-anchor': 'middle', 'font-weight': 700, fill: LINE });
    trace(g, api, place(p.name, ...p.at), true);
  }

  // The shape in smaller and smaller sizes, with equal gaps between them.
  function sizesRow(svg, api, name, y, h) {
    card(svg, api, 40, y, 920, h);
    const sizes = [68, 60, 52, 44, 37, 30];
    const xs = SHAPES[name].flat().map((p) => p[0]);
    const half = (Math.max(...xs) - Math.min(...xs)) / 2;
    const gap = (920 - sizes.reduce((n, r) => n + 2 * half * r, 0)) / (sizes.length + 1);
    let x = 40 + gap;
    sizes.forEach((r, k) => {
      trace(svg, api, place(name, x + half * r, y + h / 2 + 7, r), k < 3);
      x += 2 * half * r + gap;
    });
  }

  function shapePage(svg, api, p) {
    card(svg, api, 40, 180, 450, 372, { fill: '#fff' });
    model(svg, api, p, 265, 366, 138);
    card(svg, api, 510, 180, 450, 372);
    picture(svg, api, p, 735, 354);
    text(svg, api, p.thing, 735, 536, 25, { 'text-anchor': 'middle' });

    api.traceRow(svg, api.rowBox(svg, 572), p.name, true, 70);
    sizesRow(svg, api, p.name, 712, 190);

    card(svg, api, 40, 922, 920, 318, { fill: '#fff', stroke: '#cbd5e1', 'stroke-width': 3, 'stroke-dasharray': '12 10' });
    text(svg, api, 'Now draw your own!', 64, 962, 25);
  }

  // ---------------------------------------------------------------------------
  // The last page: a rocket made of all the shapes, and a list to tick
  // ---------------------------------------------------------------------------

  // [shape, x, y, rx, ry]
  const ROCKET = [
    ['triangle', 500, 314, 122, 108], ['rectangle', 500, 658, 122, 378],
    ['circle', 500, 520, 62], ['heart', 500, 672, 48], ['square', 500, 804, 64],
    ['triangle', 302, 808, 60, 90], ['triangle', 698, 808, 60, 90],
    ['diamond', 500, 998, 74, 78], ['diamond', 412, 966, 42, 46], ['diamond', 588, 966, 42, 46],
    ['star', 170, 300, 74], ['star', 860, 640, 58], ['star', 104, 990, 46], ['crescent', 810, 330, 100],
    ['oval', 180, 620, 140, 42], ['hexagon', 850, 980, 52],
  ];
  // A flying saucer's dome, a friend in it, and wings for the satellite.
  const SPACE = 'M118 574C118 470 242 470 242 574' + O(180, 538, 22) + 'M172 545q8 7 16 0M173 533v.1M187 533v.1'
    + 'M746 960H788V1000H746ZM767 960V1000M912 960H954V1000H912ZM933 960V1000M850 926V904' + O(850, 896, 8);

  function rocketPage(svg, api) {
    api.el('path', { d: SPACE, fill: 'none', stroke: LINE, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    for (const [name, x, y, rx, ry] of ROCKET) trace(svg, api, place(name, x, y, rx, ry), false);

    card(svg, api, 40, 1108, 920, 136);
    NAMES.forEach((name, k) => {
      const x = 40 + 92 * (k + 0.5);
      api.el('path', { d: outline(place(name, x, 1148, 25)), fill: PAGES[k].color, stroke: LINE, 'stroke-width': 3, 'stroke-linejoin': 'round' }, svg);
      api.el('rect', { x: x - 20, y: 1190, width: 40, height: 40, rx: 9, fill: '#fff', stroke: '#9ca3af', 'stroke-width': 2.5 }, svg);
    });
  }

  // ---------------------------------------------------------------------------
  // Home tiles
  // ---------------------------------------------------------------------------

  const ICON = [['triangle', 50, 21, 20, 17], ['rectangle', 50, 58, 20, 33], ['circle', 50, 54, 8], ['triangle', 19, 70, 9, 13], ['triangle', 81, 70, 9, 13], ['diamond', 50, 90, 9, 8]];

  function tile(i) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('aria-hidden', 'true');
    for (const s of i === MIX ? ICON : [[PAGES[i].name, 50, 50, 43]]) {
      const path = document.createElementNS(NS, 'path');
      const attrs = { d: outline(place(...s)), fill: 'none', stroke: 'currentColor', 'stroke-width': i === MIX ? 5 : 9, 'stroke-linejoin': 'round' };
      for (const k in attrs) path.setAttribute(k, attrs[k]);
      svg.appendChild(path);
    }
    return svg;
  }

  (window.EXTRA_SETS = window.EXTRA_SETS || []).push({
    id: 'shapes',
    title: 'Shapes',
    chip: '🔺',
    accent: ACCENT,
    place: 'art',
    subtitle: 'Trace them, then draw your own',
    count: PAGES.length,
    label: (i) => title(PAGES[i]),
    tile,
    build(svg, i, api) {
      const p = PAGES[i];
      heading(svg, api, title(p), p.note);
      if (i === MIX) rocketPage(svg, api);
      else shapePage(svg, api, p);
      api.pageNumber(svg, i + 1);
    },
  });
})();
