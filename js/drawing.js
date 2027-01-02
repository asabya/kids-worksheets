// Draw Step by Step: a pool of simple line drawings, each shown as numbered
// step panels (earlier steps grey, the new lines bright), then a dotted copy
// to trace and an empty frame to draw in. Plugs into js/app.js through
// window.EXTRA_SETS (see the "Extra sets" note there).
(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Shape helpers. Every drawing lives in a 0..200 box; a step is a list of
  // path strings (lines) or { d, fill: true } (solid dots such as eyes).
  // ---------------------------------------------------------------------------

  const r1 = (n) => Math.round(n * 10) / 10;
  const E = (cx, cy, rx, ry) =>
    `M ${r1(cx - rx)} ${r1(cy)} A ${rx} ${ry} 0 1 0 ${r1(cx + rx)} ${r1(cy)} A ${rx} ${ry} 0 1 0 ${r1(cx - rx)} ${r1(cy)}`;
  const C = (cx, cy, r) => E(cx, cy, r, r);
  const dot = (cx, cy, r) => ({ d: C(cx, cy, r || 5), fill: true });
  // Ellipse centred at (cx, cy), turned by deg degrees.
  const RE = (cx, cy, rx, ry, deg) => {
    const a = (deg * Math.PI) / 180;
    const dx = rx * Math.cos(a);
    const dy = rx * Math.sin(a);
    return `M ${r1(cx - dx)} ${r1(cy - dy)} A ${rx} ${ry} ${r1(deg)} 1 0 ${r1(cx + dx)} ${r1(cy + dy)} `
      + `A ${rx} ${ry} ${r1(deg)} 1 0 ${r1(cx - dx)} ${r1(cy - dy)}`;
  };
  // n petals (turned ellipses) around (cx, cy).
  const petals = (cx, cy, n, dist, rx, ry, start) => {
    const out = [];
    for (let k = 0; k < n; k++) {
      const deg = (start === undefined ? -90 : start) + (360 / n) * k;
      const a = (deg * Math.PI) / 180;
      out.push(RE(cx + dist * Math.cos(a), cy + dist * Math.sin(a), rx, ry, deg));
    }
    return out.join(' ');
  };
  // Straight rays from radius a to radius b around (cx, cy).
  const rays = (cx, cy, a, b, degs) => degs.map((deg) => {
    const t = (deg * Math.PI) / 180;
    const c = Math.cos(t);
    const s = Math.sin(t);
    return `M ${r1(cx + a * c)} ${r1(cy + a * s)} L ${r1(cx + b * c)} ${r1(cy + b * s)}`;
  }).join(' ');
  // Mirror an absolute path (M L H V C Q A Z) left-to-right across x = 100.
  const mir = (d) => {
    const tok = d.match(/[A-Za-z]|-?\d*\.?\d+/g);
    const out = [];
    let cmd = '';
    let i = 0;
    const num = () => +tok[i++];
    while (i < tok.length) {
      if (/[A-Za-z]/.test(tok[i])) {
        cmd = tok[i++];
        out.push(cmd);
        if (cmd === 'Z') continue;
      }
      if (cmd === 'H') out.push(r1(200 - num()));
      else if (cmd === 'V') out.push(num());
      else if (cmd === 'A') {
        const rx = num(), ry = num(), rot = num(), large = num(), sweep = num(), x = num(), y = num();
        out.push(rx, ry, -rot, large, 1 - sweep, r1(200 - x), y);
      } else {
        const x = num();
        const y = num();
        out.push(r1(200 - x), y);
      }
    }
    return out.join(' ');
  };
  const both = (d) => `${d} ${mir(d)}`;
  // Daisy's flower: n petals of radius R around (cx, cy), as one outline.
  const bloom = (cx, cy, n, R) => {
    const h = Math.PI / n;
    const a = R * 0.64;
    const at = (t) => `${r1(cx + a * Math.sin(t))} ${r1(cy - a * Math.cos(t))}`;
    let d = `M ${at(-h)}`;
    for (let k = 0; k < n; k++) {
      d += ` A ${r1(a * Math.sin(h))} ${r1(R - a * Math.cos(h))} ${r1((360 / n) * k)} 0 1 ${at((2 * k + 1) * h)}`;
    }
    return `${d} Z`;
  };
  // Daisy's eye: an oval with a round hole for the sparkle.
  const eye = (cx, cy, r) => `${E(cx, cy, 7, 9)} `
    + `M ${r1(cx + 1.6 - r)} ${cy - 2.8} a ${r} ${r} 0 1 1 ${2 * r} 0 a ${r} ${r} 0 1 1 ${-2 * r} 0 Z`;

  // ---------------------------------------------------------------------------
  // The drawings
  // ---------------------------------------------------------------------------

  const POOL = [
    {
      name: 'Cat', title: 'a cat',
      steps: [
        [C(100, 80, 45)],
        [both('M 66 51 L 63 13 L 91 37')],
        [dot(83, 75), dot(117, 75), 'M 95 89 L 105 89 L 100 95 Z',
          'M 100 95 Q 100 103 91 103 M 100 95 Q 100 103 109 103'],
        [both('M 78 91 L 48 85 M 78 98 L 48 103')],
        ['M 72 118 C 48 150 54 192 100 192 C 146 192 152 150 128 118',
          'M 142 182 C 178 182 184 142 160 128'],
      ],
    },
    {
      name: 'Fish', title: 'a fish',
      steps: [
        ['M 28 100 C 52 52 122 48 150 100 C 122 152 52 148 28 100 Z'],
        ['M 150 100 L 184 66 Q 172 100 184 134 Z'],
        [C(60, 90, 11), dot(62, 90, 5), 'M 36 110 Q 44 116 52 109', 'M 84 72 Q 98 100 84 128'],
        ['M 86 66 Q 104 40 128 72', 'M 92 135 Q 104 156 120 128'],
        ['M 112 68 Q 124 100 112 132', C(24, 66, 6), C(16, 44, 8), C(28, 20, 6)],
      ],
    },
    {
      name: 'House', title: 'a house',
      steps: [
        ['M 45 100 V 185 H 155 V 100'],
        ['M 28 102 L 100 30 L 172 102 Z'],
        ['M 86 185 V 142 Q 86 128 100 128 Q 114 128 114 142 V 185', dot(108, 160, 3.5)],
        ['M 56 112 H 78 V 134 H 56 Z M 67 112 V 134 M 56 123 H 78',
          'M 122 112 H 144 V 134 H 122 Z M 133 112 V 134 M 122 123 H 144'],
        ['M 128 58 V 34 H 146 V 76', 'M 137 26 Q 128 20 136 13 Q 144 6 136 0'],
      ],
    },
    {
      name: 'Sun', title: 'a sun',
      steps: [
        [C(100, 100, 46)],
        [dot(84, 90, 5.5), dot(116, 90, 5.5), 'M 80 110 Q 100 130 120 110'],
        [C(70, 108, 7), C(130, 108, 7)],
        [rays(100, 100, 58, 90, [0, 90, 180, 270])],
        [rays(100, 100, 58, 82, [45, 135, 225, 315])],
      ],
    },
    {
      name: 'Car', title: 'a car',
      steps: [
        ['M 25 140 H 42 A 20 20 0 0 1 82 140 H 118 A 20 20 0 0 1 158 140 H 178 V 117 '
          + 'Q 178 105 166 105 H 150 L 130 75 H 72 L 52 105 H 36 Q 25 105 25 117 Z'],
        [C(62, 142, 15), C(138, 142, 15), dot(62, 142, 4), dot(138, 142, 4)],
        ['M 62 101 L 76 82 H 97 V 101 Z', 'M 103 101 V 82 H 126 L 140 101 Z'],
        ['M 100 108 V 136 M 106 116 H 114', C(170, 116, 4), 'M 25 113 H 32 V 124 H 25'],
        ['M 12 158 H 188', 'M 3 116 H 16 M 6 130 H 18'],
      ],
    },
    {
      name: 'Butterfly', title: 'a butterfly',
      steps: [
        [E(100, 108, 8, 40)],
        [C(100, 57, 11), both('M 96 47 Q 90 28 80 22'), dot(80, 22, 4), dot(120, 22, 4)],
        [both('M 93 84 C 72 36 22 30 22 70 C 22 100 66 106 93 100')],
        [both('M 93 110 C 62 106 34 130 48 156 C 62 176 90 152 94 128')],
        [C(56, 72, 12), C(144, 72, 12), C(66, 140, 7), C(134, 140, 7)],
      ],
    },
    {
      name: 'Owl', title: 'an owl',
      steps: [
        ['M 60 48 L 54 18 L 82 36 Q 100 31 118 36 L 146 18 L 140 48 '
          + 'C 162 82 162 150 140 172 C 124 188 76 188 60 172 C 38 150 38 82 60 48 Z'],
        [C(78, 76, 19), C(122, 76, 19), dot(80, 78, 7), dot(120, 78, 7)],
        ['M 92 96 L 108 96 L 100 110 Z'],
        [both('M 56 104 Q 74 130 62 160'),
          'M 82 132 Q 87 139 92 132 Q 97 139 102 132 Q 107 139 112 132 Q 117 139 118 134',
          'M 86 148 Q 91 155 96 148 Q 101 155 106 148 Q 111 155 114 150'],
        ['M 18 193 H 182', both('M 84 184 L 79 194 M 89 185 V 195 M 94 184 L 97 194')],
      ],
    },
    {
      name: 'Rocket', title: 'a rocket',
      steps: [
        ['M 100 18 C 132 44 136 92 130 140 H 70 C 64 92 68 44 100 18 Z'],
        [C(100, 72, 16), 'M 92 66 Q 95 60 101 59'],
        [both('M 68 108 L 42 140 V 160 L 70 140')],
        ['M 80 140 L 86 152 H 114 L 120 140', 'M 71 112 H 129'],
        ['M 88 152 Q 88 176 100 194 Q 112 176 112 152', 'M 95 152 Q 96 168 100 176 Q 104 168 105 152'],
      ],
    },
    {
      name: 'Snowman', title: 'a snowman',
      steps: [
        [C(100, 146, 45)],
        [C(100, 71, 30)],
        [dot(89, 64, 4.5), dot(111, 64, 4.5), 'M 100 72 L 124 78 L 100 81 Z', 'M 88 87 Q 100 95 112 87'],
        ['M 66 41 H 134', 'M 80 41 V 10 H 120 V 41', 'M 80 33 H 120'],
        [both('M 60 126 L 22 102 M 34 110 L 26 94'), dot(100, 124, 5), dot(100, 146, 5), dot(100, 168, 5)],
      ],
    },
    {
      name: 'Flower', title: 'a flower',
      steps: [
        [C(100, 70, 18)],
        [petals(100, 70, 6, 37, 18, 12)],
        ['M 100 125 C 94 150 106 170 100 194'],
        ['M 99 162 C 82 140 62 142 52 150 C 66 166 86 168 99 162',
          'M 101 178 C 118 156 138 158 148 166 C 134 182 114 184 101 178'],
        [dot(94, 66, 3), dot(106, 66, 3), 'M 93 75 Q 100 81 107 75', 'M 56 195 H 144'],
      ],
    },
    {
      name: 'Turtle', title: 'a turtle',
      steps: [
        ['M 34 150 C 40 70 160 70 166 150 Z'],
        ['M 82 112 L 100 98 L 118 112 L 112 134 H 88 Z',
          'M 82 112 L 56 104 M 118 112 L 144 104 M 88 134 L 74 150 M 112 134 L 126 150 M 100 98 V 91'],
        ['M 160 128 C 168 104 198 104 196 124 C 194 142 176 146 164 142', dot(182, 120, 4), 'M 184 132 Q 190 135 194 129'],
        [both('M 52 150 V 165 Q 52 170 57 170 H 72 Q 77 170 77 165 V 150')],
        ['M 36 142 Q 22 144 14 154 Q 26 155 35 150'],
      ],
    },
    {
      name: 'Ice cream', title: 'an ice cream',
      steps: [
        ['M 68 104 L 100 192 L 132 104'],
        [both('M 93.6 114 L 111 161.7 M 113.6 114 L 121 134.3')],
        ['M 64 106 C 48 104 48 80 64 74 C 60 38 140 38 136 74 C 152 80 152 104 136 106 '
          + 'Q 130 118 120 106 Q 110 120 100 106 Q 90 120 80 106 Q 72 118 64 106 Z'],
        [C(100, 36, 9), 'M 100 27 Q 104 14 116 9'],
        ['M 76 73 L 83 66 M 99 59 L 108 62 M 118 77 L 125 70 M 87 87 L 95 92 '
          + 'M 111 92 L 119 87 M 65 95 L 70 88 M 131 93 L 136 86'],
      ],
    },
    {
      name: 'Duck', title: 'a duck',
      steps: [
        [C(62, 52, 32)],
        ['M 42.8 77.6 C 22 104 30 166 84 168 H 122 C 166 166 186 126 182 84 Q 156 108 122 102 C 100 98 92 90 87.6 71.2'],
        ['M 32 41 C 18 40 6 48 4 58 Q 16 69 34.3 68', 'M 4 58 Q 18 59 31 55', dot(56, 44, 5.5)],
        ['M 88 122 C 106 106 142 108 156 124 C 144 148 104 150 88 122 Z'],
        ['M 110 130 Q 122 134 134 127', 'M 6 186 Q 22 174 38 186 T 70 186 T 102 186 T 134 186 T 166 186 T 198 186'],
      ],
    },
    {
      name: 'Elephant', title: 'an elephant',
      steps: [
        ['M 90 104 C 52 104 50 30 100 30 C 150 30 148 104 110 104'],
        [both('M 68.6 46 C 48 10 6 24 6 64 C 6 104 46 116 66 88')],
        ['M 90 104 V 128 C 90 156 128 156 128 132 H 115 C 115 140 110 138 110 130 V 104', dot(83, 70, 5.5), dot(117, 70, 5.5)],
        ['M 71.7 96.3 C 56 118 52 150 54 192 H 86 V 174 Q 100 164 114 174 V 192 H 146 C 148 150 144 118 128.3 96.3'],
        [both('M 54 50 C 38 32 20 44 20 64 C 20 86 38 94 52 82'), 'M 91 114 H 98 M 91 124 H 98',
          both('M 62 192 Q 62 184 70 184 Q 78 184 78 192')],
      ],
    },
  ];

  // The special one: Daisy the Piglet, an original front-facing piglet in
  // dungarees with a daisy tucked by her ear.
  const DAISY = {
    name: 'Daisy the Piglet', title: 'Daisy the Piglet', special: true,
    steps: [
      [E(100, 70, 56, 47)],
      [bloom(152, 23, 7, 17), C(152, 23, 5.5),
        'M 74 28.4 C 62 10 38 6 26 18 C 12 32 14 54 24 67 C 32 66 42 60 48.3 52',
        'M 169 17 C 187 28 186 54 176 67 C 168 66 158 60 151.7 52'],
      [{ d: eye(78, 64, 4.6), fill: true }, { d: eye(122, 64, 4.6), fill: true },
        E(100, 83, 17, 12), { d: E(94, 83, 2, 3.5), fill: true }, { d: E(106, 83, 2, 3.5), fill: true }],
      ['M 87 100 Q 100 104 113 100 Q 111 112 100 112 Q 89 112 87 100 Z', C(62, 85, 8.5), C(138, 85, 8.5)],
      ['M 72 110.7 C 62 122 58 136 59 149 C 58 160 60 171 63 181 H 95 Q 95 173 100 173 Q 105 173 105 181 '
        + 'H 137 C 140 171 142 160 141 149 C 142 136 138 122 128 110.7'],
      ['M 63.7 123.4 C 54 121 45 112 39 101 C 36 93 28 92 26 98 C 19 96 14 102 17 110 C 23 126 40 140 58.9 143',
        'M 136.3 123.4 C 151 126 163 140 163 153 C 163 161 156 164 152 159 C 147 162 142 158 141 149'],
      ['M 59 149 Q 77 150 80 131 H 120 Q 123 150 141 149',
        both('M 78 113.2 L 80 131 M 86 115.5 L 88 131'),
        'M 82 145 H 118 V 159 Q 118 168 109 168 H 91 Q 82 168 82 159 Z', bloom(100, 156, 6, 9.5)],
      [both('M 66 181 V 185 C 56 184 50 198 58 198 H 93 V 181'),
        'M 139.5 172 C 156 184 186 178 184 162 C 182 150 166 152 168 163 C 169 169 177 168 177 163'],
    ],
  };

  const ALL = [DAISY].concat(POOL);
  const ACCENT = '#f43f5e';
  const GREY = '#cbd5e1';

  // Draws a list of steps into a group placed at (x, y), scaled s.
  // style(k) gives { color, sw, dotted?, gap?, dotFill? } for step k.
  function drawSteps(el, parent, steps, x, y, s, style) {
    const g = el('g', { transform: `translate(${r1(x)} ${r1(y)}) scale(${Math.round(s * 1000) / 1000})` }, parent);
    steps.forEach((step, k) => {
      const st = style(k);
      for (const p of step) {
        const fill = typeof p !== 'string' && p.fill;
        const a = {
          d: typeof p === 'string' ? p : p.d,
          fill: fill ? st.color : 'none',
          stroke: st.color,
          'stroke-width': Math.round((st.sw / s) * 100) / 100,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        };
        if (st.dotted && fill) { a.fill = st.dotFill; a.stroke = 'none'; }
        else if (st.dotted) a['stroke-dasharray'] = `0.01 ${Math.round((st.gap / s) * 100) / 100}`;
        el('path', a, g);
      }
    });
    return g;
  }

  function buildPage(svg, api, D, opts) {
    const { el, PW } = api;
    api.header(svg, opts.surprise ? 'Draw Step by Step · Surprise!' : 'Draw Step by Step');

    // Title, plus a ribbon for the special drawing or the surprise pick.
    const title = `Let's draw ${D.title}!`;
    const ribbon = D.special ? ['⭐ Special!', '#f59e0b'] : opts.surprise ? ['🎲 Surprise!', ACCENT] : null;
    const room = ribbon ? 690 : 920;
    const fs = Math.min(46, Math.floor(room / (title.length * 0.56)));
    el('text', { x: 40, y: 116, 'font-size': fs, 'font-weight': 800, fill: '#1f2937' }, svg).textContent = title;
    if (ribbon) {
      const w = 200;
      const x = 960 - w;
      el('path', { d: `M ${x} 74 H ${x + w} L ${x + w - 18} 100 L ${x + w} 126 H ${x} L ${x + 18} 100 Z`, fill: ribbon[1] }, svg);
      el('text', {
        x: x + w / 2 - 4, y: 110, 'text-anchor': 'middle', 'font-size': 28, 'font-weight': 800, fill: '#fff',
      }, svg).textContent = ribbon[0];
    }

    // Step panels: one or two centred rows.
    const n = D.steps.length;
    const cols = n <= 4 ? n : Math.ceil(n / 2);
    const rows = Math.ceil(n / cols);
    const gap = 16;
    const size = (920 - 3 * gap) / 4;
    const top = 148;
    for (let k = 0; k < n; k++) {
      const row = Math.floor(k / cols);
      const inRow = Math.min(cols, n - row * cols);
      const col = k - row * cols;
      const rowW = inRow * size + (inRow - 1) * gap;
      const px = (PW - rowW) / 2 + col * (size + gap);
      const py = top + row * (size + gap);
      el('rect', {
        x: px, y: py, width: size, height: size, rx: 18,
        fill: '#fff', stroke: '#fecdd3', 'stroke-width': 3,
      }, svg);
      const pad = 22;
      const s = (size - 2 * pad) / 200;
      drawSteps(el, svg, D.steps.slice(0, k + 1), px + pad, py + pad + 4, s, (j) => (j === k
        ? { color: ACCENT, sw: 5 }
        : { color: GREY, sw: 4 }));
      el('circle', { cx: px + 22, cy: py + 22, r: 17, fill: ACCENT }, svg);
      el('text', {
        x: px + 22, y: py + 31, 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 800, fill: '#fff',
      }, svg).textContent = k + 1;
    }

    // Trace it (left) and Now you draw! (right).
    const labY = top + rows * size + (rows - 1) * gap + 52;
    const boxY = labY + 18;
    const boxH = 1236 - boxY;
    const boxW = (920 - 20) / 2;
    const lx = 40;
    const rx = 40 + boxW + 20;
    el('text', { x: lx + 6, y: labY, 'font-size': 32, 'font-weight': 800, fill: '#374151' }, svg)
      .textContent = 'Trace it ✏️';
    el('text', { x: rx + 6, y: labY, 'font-size': 32, 'font-weight': 800, fill: ACCENT }, svg)
      .textContent = 'Now you draw! 🖍️';
    el('rect', {
      x: lx, y: boxY, width: boxW, height: boxH, rx: 24,
      fill: 'none', stroke: '#e5e7eb', 'stroke-width': 3,
    }, svg);
    el('rect', {
      x: rx, y: boxY, width: boxW, height: boxH, rx: 24,
      fill: '#fffafb', stroke: '#fda4af', 'stroke-width': 4, 'stroke-dasharray': '14 10',
    }, svg);
    const fit = Math.min(boxW - 50, boxH - 50);
    const D0 = api.DOTTED || { color: '#9ca3af', sw: 4.5, dotGap: 8.5 };
    drawSteps(el, svg, D.steps, lx + (boxW - fit) / 2, boxY + (boxH - fit) / 2, fit / 200, () => ({
      color: D0.color, sw: D0.sw, dotted: true, gap: D0.dotGap, dotFill: '#d1d5db',
    }));

    api.pageNumber(svg, opts.page);
  }

  // The finished drawing as a small line-art tile picture.
  const SVGNS = 'http://www.w3.org/2000/svg';
  function mk(tag, attrs, parent) {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function tileSvg(D) {
    const svg = mk('svg', { viewBox: '-6 -6 212 212' });
    drawSteps(mk, svg, D.steps, 0, 0, 1, () => ({ color: 'currentColor', sw: 9 }));
    if (D.special) mk('text', { x: -10, y: 28, 'font-size': 44 }, svg).textContent = '⭐';
    return svg;
  }

  let lastPick = -1;
  function surprise() {
    let k;
    do k = Math.floor(Math.random() * ALL.length); while (k === lastPick && ALL.length > 1);
    lastPick = k;
    return ALL[k];
  }

  (window.EXTRA_SETS = window.EXTRA_SETS || []).push({
    id: 'draw',
    title: 'Draw Step by Step',
    chip: '🖍️',
    accent: ACCENT,
    place: 'art',
    subtitle: 'Follow the steps, trace, then draw your own',
    count: ALL.length + 1,
    fresh: (i) => i === 0,
    label: (i) => (i === 0 ? 'Surprise me' : ALL[i - 1].name),
    tile: (i) => (i === 0 ? '🎲' : tileSvg(ALL[i - 1])),
    build(svg, i, api) {
      if (i === 0) buildPage(svg, api, surprise(), { surprise: true, page: 1 });
      else buildPage(svg, api, ALL[i - 1], { page: i + 1 });
    },
  });
})();
