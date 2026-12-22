/*
 * Connect the Dots: numbered (or lettered) dots that make a picture when they
 * are joined in order. Every page is new each time it opens (fresh): build()
 * picks a random picture, sometimes mirrored.
 *
 * A picture is one closed outline in a box about 200 wide. The child joins the
 * first dot to the last; the closing line is then drawn by the page, which
 * also fills in the picture and its details (eyes, windows...).
 *
 * onInk() follows every stroke from dot to dot. A stroke may join two dots or
 * run through many, either way round. Only neighbours in the order count.
 *
 * For tests: the dots are [data-dot] circles, in order, with data-x and data-y
 * (page units) and data-label. Their group [data-dots] has data-picture,
 * data-links (how many are joined) and data-done.
 */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#1f2937';
  const ACCENT = '#ca8a04';
  const START = '#ea580c'; // the first dot
  const GOOD = '#16a34a';
  const GOOD_LINE = '#bbf7d0';
  const BN_FONT = '"Kohinoor Bangla", "Bangla Sangam MN", "Noto Sans Bengali", "Hind Siliguri", sans-serif';

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const toBn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // ---------------------------------------------------------------------------
  // Pictures: { id, name, bn, fill, pts, more(d) }
  // pts go clockwise. [x, y, b, m]: the side that starts here bulges outwards
  // by b (inwards if negative) and is cut into at least m pieces when there
  // are more dots than corners. more(d) adds the details, back to front.
  // ---------------------------------------------------------------------------

  const LINE = 1.7; // outline width in picture units

  // Pencils for the details, in picture units.
  function pens(g) {
    const pen = { stroke: INK, 'stroke-width': LINE, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    const add = (tag, attrs, fill) => el(tag, { ...pen, fill: fill || 'none', ...attrs }, g);
    return {
      line: (d, color) => add('path', color ? { d, stroke: color } : { d }),
      area: (d, fill) => add('path', { d }, fill),
      ring: (cx, cy, r, fill) => add('circle', { cx, cy, r }, fill),
      oval: (cx, cy, rx, ry, fill) => add('ellipse', { cx, cy, rx, ry }, fill),
      box: (x, y, width, height, fill, rx) => add('rect', { x, y, width, height, rx: rx || 0 }, fill),
      eye(cx, cy, r) {
        el('circle', { cx, cy, r, fill: INK }, g);
        el('circle', { cx: cx - r * 0.3, cy: cy - r * 0.35, r: r * 0.35, fill: '#fff' }, g);
      },
      cheek: (cx, cy, r) => el('circle', { cx, cy, r, fill: '#fda4af', opacity: 0.8 }, g),
    };
  }

  // Ten dots: every corner is a dot.
  const SMALL = [
    {
      id: 'star', name: 'a star', bn: 'তারা', fill: '#fef08a',
      pts: range(10, (k) => {
        const a = (-90 + k * 36) * Math.PI / 180;
        const r = k % 2 ? 46 : 100;
        return [100 + r * Math.cos(a), 100 + r * Math.sin(a)];
      }),
      more(d) {
        d.eye(84, 94, 5); d.eye(116, 94, 5);
        d.line('M86 110 Q100 124 114 110');
        d.cheek(74, 107, 6); d.cheek(126, 107, 6);
      },
    },
    {
      id: 'house', name: 'a house', bn: 'বাড়ি', fill: '#fed7aa',
      pts: [[25, 190], [25, 92], [100, 15], [128, 44], [128, 14], [156, 14], [156, 73], [175, 92], [175, 190], [100, 190]],
      more(d) {
        d.area('M25 92 L100 15 L175 92 Z', '#fca5a5');
        d.box(82, 130, 36, 60, '#a16207', 3);
        d.ring(110, 162, 2.5, '#fef08a');
        for (const x of [38, 134]) {
          d.box(x, 112, 28, 28, '#bae6fd', 2);
          d.line(`M${x + 14} 112 v28 M${x} 126 h28`);
        }
        d.ring(100, 64, 11, '#bae6fd');
      },
    },
    {
      id: 'fish', name: 'a fish', bn: 'মাছ', fill: '#bae6fd',
      pts: [[0, 100], [36, 58], [92, 42], [142, 82], [195, 42], [178, 100], [195, 158], [142, 118], [92, 158], [36, 142]],
      more(d) {
        d.eye(38, 88, 6);
        d.line('M10 112 Q24 120 34 112');
        d.line('M62 62 Q78 100 62 140');
        d.area('M84 100 L112 86 L106 104 L112 120 Z', '#7dd3fc');
        d.line('M160 82 L176 72 M160 100 H174 M160 118 L176 128');
      },
    },
    {
      id: 'boat', name: 'a boat', bn: 'নৌকা', fill: '#fde68a',
      pts: [[88, 5], [168, 112], [108, 112], [108, 140], [198, 140], [162, 188], [100, 194], [38, 188], [2, 140], [88, 140]],
      more(d) {
        d.area('M2 140 H198 L162 188 L100 194 L38 188 Z', '#fca5a5');
        d.line('M88 112 H108');
        d.line('M88 78 H142');
        for (const x of [60, 100, 140]) d.ring(x, 162, 8, '#bae6fd');
        d.line('M0 204 q12 -9 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0', '#0ea5e9');
      },
    },
    {
      id: 'rocket', name: 'a rocket', bn: 'রকেট', fill: '#e0e7ff',
      pts: [[100, 0], [134, 52], [134, 118], [168, 172], [124, 156], [100, 190], [76, 156], [32, 172], [66, 118], [66, 52]],
      more(d) {
        d.area('M100 0 L134 52 H66 Z', '#fca5a5');
        d.area('M134 118 L168 172 L124 156 Z', '#fca5a5');
        d.area('M66 118 L32 172 L76 156 Z', '#fca5a5');
        d.area('M124 156 L100 190 L76 156 Z', '#fdba74');
        d.ring(100, 84, 17, '#bae6fd');
        d.ring(100, 84, 11, '#fff');
        d.line('M80 132 H120');
      },
    },
    {
      id: 'heart', name: 'a heart', bn: 'হৃদয়', fill: '#fecdd3',
      pts: [[100, 188], [32, 122], [4, 70], [22, 24], [66, 14], [100, 48], [134, 14], [178, 24], [196, 70], [168, 122]],
      more(d) {
        d.eye(78, 84, 6); d.eye(122, 84, 6);
        d.line('M82 104 Q100 124 118 104');
        d.cheek(62, 102, 8); d.cheek(138, 102, 8);
        d.line('M24 68 Q26 42 48 34', '#fff');
      },
    },
    {
      id: 'crown', name: 'a crown', bn: 'মুকুট', fill: '#fde047',
      pts: [[24, 176], [0, 62], [48, 106], [58, 16], [100, 92], [142, 16], [152, 106], [200, 62], [176, 176], [100, 184]],
      more(d) {
        d.line('M19 150 Q100 166 181 150');
        d.ring(100, 130, 11, '#fca5a5');
        d.ring(55, 128, 8, '#93c5fd'); d.ring(145, 128, 8, '#93c5fd');
        for (const [x, y] of [[0, 62], [58, 16], [142, 16], [200, 62]]) d.ring(x, y, 6, '#fca5a5');
      },
    },
    {
      id: 'cat', name: 'a cat', bn: 'বিড়াল', fill: '#fed7aa',
      pts: [[24, 6], [72, 42], [128, 42], [176, 6], [186, 92], [166, 146], [126, 180], [74, 180], [34, 146], [14, 92]],
      more(d) {
        d.area('M34 28 L58 46 L32 62 Z', '#fda4af');
        d.area('M166 28 L142 46 L168 62 Z', '#fda4af');
        d.eye(66, 92, 9); d.eye(134, 92, 9);
        d.area('M91 116 H109 L100 126 Z', '#fb7185');
        d.line('M100 126 V134 Q88 148 76 138 M100 134 Q112 148 124 138');
        d.line('M60 122 L26 114 M60 132 L38 137 M140 122 L174 114 M140 132 L162 137');
        d.line('M100 46 V62 M86 46 V56 M114 46 V56');
      },
    },
    {
      id: 'icecream', name: 'an ice cream', bn: 'আইসক্রিম', fill: '#fbcfe8',
      pts: [[100, 200], [46, 100], [22, 72], [38, 30], [70, 8], [100, 0], [130, 8], [162, 30], [178, 72], [154, 100]],
      more(d) {
        d.area('M100 200 L46 100 H154 Z', '#fcd34d');
        d.line('M64 133 L82 100 M82 167 L118 100 M136 133 L118 100 M118 167 L82 100');
        d.line('M46 100 Q60 116 73 100 Q87 116 100 100 Q114 116 127 100 Q141 116 154 100');
        for (const [x, y, c] of [[62, 48, '#60a5fa'], [96, 28, '#facc15'], [132, 46, '#4ade80'], [84, 70, '#fb7185'], [118, 76, '#60a5fa'], [50, 78, '#4ade80'], [152, 74, '#facc15']]) {
          d.line(`M${x} ${y} l7 5`, c);
        }
      },
    },
    {
      id: 'mushroom', name: 'a mushroom', bn: 'মাশরুম', fill: '#fff7ed',
      pts: [[72, 108], [4, 108], [16, 52], [62, 10], [138, 10], [184, 52], [196, 108], [128, 108], [138, 184], [62, 184]],
      more(d) {
        d.area('M4 108 L16 52 L62 10 H138 L184 52 L196 108 Z', '#fca5a5');
        d.ring(100, 46, 16, '#fff'); d.ring(52, 72, 12, '#fff'); d.ring(148, 72, 12, '#fff');
        d.eye(88, 136, 4.5); d.eye(112, 136, 4.5);
        d.line('M91 150 Q100 159 109 150');
      },
    },
  ];

  // Twenty dots or more: at most 20 corners, and the long sides are cut up.
  const BIG = [
    {
      id: 'whale', name: 'a whale', bn: 'তিমি', fill: '#bfdbfe',
      pts: [[0, 122, 14, 2], [58, 62, 10, 2], [126, 88, -8, 2], [164, 72], [138, 24], [172, 40], [206, 18], [194, 78, 6, 2], [162, 150, 10, 2], [96, 178, 8, 2], [22, 160, 6]],
      more(d) {
        d.eye(42, 112, 6);
        d.line('M3 136 Q26 148 52 134');
        d.area('M92 134 Q100 164 122 158 Q122 138 112 128 Z', '#93c5fd');
        d.line('M58 50 Q58 30 40 28 Q30 30 30 40 M58 50 Q58 24 78 24 Q88 26 88 38', '#0ea5e9');
        d.line('M34 164 Q80 172 120 166');
      },
    },
    {
      id: 'dinosaur', name: 'a dinosaur', bn: 'ডাইনোসর', fill: '#bbf7d0',
      pts: [[0, 40], [16, 14], [46, 14], [62, 42], [70, 84, 0], [106, 72, 4], [146, 92, 3], [206, 162, -5], [154, 146], [154, 192], [124, 192], [120, 158], [90, 158], [86, 192], [56, 192], [48, 140], [32, 92], [28, 54]],
      more(d) {
        d.eye(28, 30, 5);
        d.line('M6 44 Q16 48 26 42');
        for (const [x, y, r] of [[92, 100, 8], [118, 94, 6], [112, 122, 7], [142, 116, 7], [78, 124, 5]]) d.ring(x, y, r, '#4ade80');
        d.line('M62 192 v-6 M72 192 v-6 M132 192 v-6 M142 192 v-6');
      },
    },
    {
      id: 'car', name: 'a car', bn: 'গাড়ি', fill: '#fecaca',
      pts: [[0, 140], [4, 98], [48, 86, 0], [74, 42], [136, 42], [164, 86], [202, 100], [206, 140], [188, 140, 26, 3], [138, 140], [70, 140, 26, 3], [20, 140]],
      more(d) {
        d.area('M58 86 L79 52 H100 V86 Z', '#bae6fd');
        d.area('M108 52 H131 L152 86 H108 Z', '#bae6fd');
        d.line('M104 92 V134 M110 100 H120');
        for (const x of [45, 163]) { d.ring(x, 140, 28, '#6b7280'); d.ring(x, 140, 12, '#e5e7eb'); }
        d.ring(11, 108, 5, '#fef08a');
        d.box(193, 104, 10, 9, '#fb7185', 2);
      },
    },
    {
      id: 'butterfly', name: 'a butterfly', bn: 'প্রজাপতি', fill: '#e9d5ff',
      pts: [[100, 54], [130, 16], [176, 6], [200, 42], [186, 86], [150, 106], [180, 134], [170, 176], [130, 186], [100, 148], [70, 186], [30, 176], [20, 134], [50, 106], [14, 86], [0, 42], [24, 6], [70, 16]],
      more(d) {
        d.line('M97 52 Q92 30 80 24 M103 52 Q108 30 120 24');
        d.ring(79, 23, 2.5, INK); d.ring(121, 23, 2.5, INK);
        for (const x of [48, 152]) { d.ring(x, 56, 17, '#f9a8d4'); d.ring(x, 56, 8, '#fef08a'); }
        for (const x of [54, 146]) d.ring(x, 150, 12, '#93c5fd');
        d.oval(100, 104, 9, 48, '#a78bfa');
        d.line('M92 88 H108 M91 104 H109 M92 120 H108');
        d.eye(96, 68, 2.5); d.eye(104, 68, 2.5);
      },
    },
    {
      id: 'tree', name: 'a tree', bn: 'গাছ', fill: '#86efac',
      pts: [[100, 0], [142, 54], [120, 54], [164, 108], [138, 108], [186, 164], [116, 164], [116, 196], [84, 196], [84, 164], [14, 164], [62, 108], [36, 108], [80, 54], [58, 54]],
      more(d) {
        d.box(84, 164, 32, 32, '#a16207');
        d.line('M80 54 Q100 66 120 54 M62 108 Q100 124 138 108');
        for (const [x, y, c] of [[100, 34, '#fca5a5'], [84, 82, '#fde047'], [118, 86, '#93c5fd'], [62, 142, '#93c5fd'], [100, 138, '#fca5a5'], [140, 144, '#fde047']]) d.ring(x, y, 6.5, c);
      },
    },
    {
      id: 'duck', name: 'a duck', bn: 'হাঁস', fill: '#fef08a',
      pts: [[0, 66], [30, 46, 6], [62, 14, 8], [96, 50, 4], [90, 88, -3], [136, 98, -5], [198, 66, 4], [184, 132, 8], [138, 172, 4], [66, 172, 8], [22, 132, 6], [42, 90], [30, 74]],
      more(d) {
        d.area('M0 66 L30 46 Q38 60 30 74 Z', '#fdba74');
        d.eye(54, 42, 6);
        d.cheek(50, 62, 6);
        d.area('M82 116 Q120 104 158 112 Q148 150 112 150 Q88 146 82 116 Z', '#fde047');
        d.line('M104 134 Q120 138 134 128');
        d.line('M0 186 q12 -9 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0', '#0ea5e9');
      },
    },
    {
      id: 'rabbit', name: 'a rabbit', bn: 'খরগোশ', fill: '#f3e8ff',
      pts: [[52, 92], [36, 46], [44, 4], [70, 4], [86, 42], [88, 78], [112, 78], [114, 42], [130, 4], [156, 4], [164, 46], [148, 92], [172, 132, 4], [154, 176, 4], [100, 196, 4], [46, 176, 4], [28, 132, 4]],
      more(d) {
        d.area('M52 48 L55 18 L64 18 L73 46 L73 74 L62 76 Z', '#fbcfe8');
        d.area('M148 48 L145 18 L136 18 L127 46 L127 74 L138 76 Z', '#fbcfe8');
        d.eye(74, 120, 7); d.eye(126, 120, 7);
        d.oval(100, 138, 7, 5, '#fb7185');
        d.line('M100 143 V152 Q88 164 78 154 M100 152 Q112 164 122 154');
        d.box(94, 158, 12, 13, '#fff', 1); d.line('M100 158 v13');
        d.cheek(56, 144, 8); d.cheek(144, 144, 8);
      },
    },
    {
      id: 'castle', name: 'a castle', bn: 'দুর্গ', fill: '#e5e7eb',
      pts: [[0, 200], [0, 26], [21, 26], [21, 50], [42, 50], [42, 26], [63, 26], [63, 92], [137, 92], [137, 26], [158, 26], [158, 50], [179, 50], [179, 26], [200, 26], [200, 200], [126, 200], [126, 150, -26, 3], [74, 150], [74, 200]],
      more(d) {
        d.line('M63 92 V200 M137 92 V200');
        for (const x of [31, 169]) {
          d.area(`M${x - 9} 100 V84 Q${x} 70 ${x + 9} 84 V100 Z`, '#93c5fd');
          d.area(`M${x - 9} 152 V136 Q${x} 122 ${x + 9} 136 V152 Z`, '#93c5fd');
        }
        d.line('M100 92 V44');
        d.area('M100 44 L128 54 L100 64 Z', '#fca5a5');
        d.line('M72 108 h12 M116 108 h12 M94 114 h12');
      },
    },
    {
      id: 'turtle', name: 'a turtle', bn: 'কচ্ছপ', fill: '#86efac',
      pts: [[0, 108], [12, 76, 4], [44, 76], [56, 102, 56, 5], [172, 118], [204, 140], [170, 146], [170, 178], [134, 178], [130, 150], [88, 150], [84, 178], [48, 178], [46, 146], [16, 136]],
      more(d) {
        d.line('M56 102 L46 146 H170 L172 118');
        d.area('M98 70 H130 L144 96 L130 124 H98 L84 96 Z', '#4ade80');
        d.line('M98 70 L93 63 M130 70 L135 63 M144 96 L157 95 M130 124 L138 146 M98 124 L90 146 M84 96 L66 95');
        d.eye(22, 96, 5);
        d.line('M8 118 Q20 126 32 118');
      },
    },
  ];

  // ---------------------------------------------------------------------------
  // Page kinds
  // ---------------------------------------------------------------------------

  const EN_T = 'Join the dots in order.';
  const BN_T = 'বিন্দুগুলো পরপর যোগ করো।';
  const say = (list) => `Start at the big orange dot: ${list} …`;
  const sayBn = 'বড় কমলা বিন্দু থেকে শুরু করো: ১, ২, ৩ …';
  const KINDS = [
    { name: '1 to 10', label: '1–10', labels: range(10, (k) => String(k + 1)), hint: say('1, 2, 3'), tile: 'star' },
    { name: '1 to 20', label: '1–20', labels: range(20, (k) => String(k + 1)), hint: say('1, 2, 3'), tile: 'house' },
    { name: 'Count by 2s', label: '2 4 6', labels: range(10, (k) => String(2 * k + 2)), hint: say('2, 4, 6'), tile: 'fish' },
    { name: 'Count by 5s', label: '5 10 15', labels: range(10, (k) => String(5 * k + 5)), hint: say('5, 10, 15'), tile: 'crown' },
    { name: 'A to Z', label: 'A–Z', labels: range(26, (k) => String.fromCharCode(65 + k)), hint: say('A, B, C'), tile: 'cat' },
    { name: 'a to z', label: 'a–z', labels: range(26, (k) => String.fromCharCode(97 + k)), hint: say('a, b, c'), tile: 'mushroom' },
    { name: '১ থেকে ১০', label: '১–১০', labels: range(10, (k) => toBn(k + 1)), hint: sayBn, tile: 'boat', bengali: true },
    { name: '১ থেকে ২০', label: '১–২০', labels: range(20, (k) => toBn(k + 1)), hint: sayBn, tile: 'heart', bengali: true },
  ];

  // ---------------------------------------------------------------------------
  // Dots: where they go, and where their labels fit
  // ---------------------------------------------------------------------------

  const AREA = { x0: 88, x1: 912, y0: 262, y1: 1190 }; // dot centres stay in here
  const ROOM = { x0: 14, x1: 986, y0: 186, y1: 1254 }; // and labels in here
  const DOT_R = 11;
  const FIRST_R = 18;
  const dotR = (k) => (k ? DOT_R : FIRST_R + 7); // the first dot has a ring

  // Cut the outline's sides until it has n points, longest pieces first.
  function outline(pts, n) {
    const sides = pts.map((p, k) => {
      const q = pts[(k + 1) % pts.length];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const b = p[2] || 0;
      return { p, q, len, b, arc: Math.sqrt(len * len + 16 / 3 * b * b), m: 1 };
    });
    let left = n - pts.length;
    const cut = (s) => { s.m++; left--; };
    sides.forEach((s) => { while (left > 0 && s.m < (s.p[3] || 1)) cut(s); });
    while (left > 0) {
      cut(sides.reduce((a, b) => (b.arc / b.m > a.arc / a.m ? b : a)));
    }
    const out = [];
    for (const { p, q, len, b, m } of sides) {
      for (let j = 0; j < m; j++) {
        const t = j / m;
        const h = 4 * b * t * (1 - t) / len; // a curve through the bulge
        out.push([p[0] + (q[0] - p[0]) * t + (q[1] - p[1]) * h, p[1] + (q[1] - p[1]) * t - (q[0] - p[0]) * h]);
      }
    }
    return out;
  }

  // Picture units -> page units: as big as fits, in the middle.
  function place(pts, mirror) {
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const s = Math.min((AREA.x1 - AREA.x0) / (x1 - x0), (AREA.y1 - AREA.y0) / (y1 - y0));
    const sx = mirror ? -s : s;
    const tx = (AREA.x0 + AREA.x1) / 2 - sx * (x0 + x1) / 2;
    const ty = (AREA.y0 + AREA.y1) / 2 - s * (y0 + y1) / 2;
    return { transform: `translate(${tx} ${ty}) scale(${sx} ${s})`, dots: pts.map(([x, y]) => [x * sx + tx, y * s + ty]) };
  }

  const boxDist = (b, [x, y]) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1));
  const overlap = (a, b, gap) => a.x0 < b.x1 + gap && b.x0 < a.x1 + gap && a.y0 < b.y1 + gap && b.y0 < a.y1 + gap;
  // Does the line p-q touch the box? (Looked at every few units.)
  function crosses(b, p, q) {
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 6);
    for (let j = 0; j <= n; j++) {
      if (boxDist(b, [p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n]) < 3) return true;
    }
    return false;
  }

  // A clear spot beside each dot for its label, away from the outline.
  function placeLabels(dots, labels, size) {
    const n = dots.length;
    const cx = dots.reduce((a, p) => a + p[0], 0) / n;
    const cy = dots.reduce((a, p) => a + p[1], 0) / n;
    const options = dots.map((p, k) => {
      const small = /[gjpqy]/.test(labels[k]);
      const w = labels[k].length * size * (labels[k].length > 1 ? 0.62 : 0.8);
      const h = size * (small ? 1 : 0.8);
      const out = Math.atan2(p[1] - cy, p[0] - cx);
      const list = [];
      for (let a = 0; a < 24; a++) {
        const t = a * Math.PI / 12;
        for (const extra of [0, 8, 18, 30]) {
          let r = dotR(k);
          let b;
          do {
            r += 2;
            const x = p[0] + r * Math.cos(t);
            const y = p[1] + r * Math.sin(t);
            b = { x, y, x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 };
          } while (boxDist(b, p) < dotR(k) + 7 + extra);
          b.base = b.y0 + size * 0.76;
          let cost = extra * 0.8 + (1 - Math.cos(t - out)) * 6;
          if (b.x0 < ROOM.x0 || b.x1 > ROOM.x1 || b.y0 < ROOM.y0 || b.y1 > ROOM.y1) cost += 5000;
          dots.forEach((q, j) => {
            if (j !== k) {
              const d = boxDist(b, q);
              if (d < dotR(j) + 6) cost += 2000;
              else if (d < dotR(k) + extra + 22) cost += 80; // whose label is it?
            }
            if (crosses(b, q, dots[(j + 1) % n])) cost += 60;
          });
          list.push({ b, cost });
        }
      }
      return list.sort((a, b) => a.cost - b.cost);
    });
    const at = options.map((o) => o[0].b);
    for (let pass = 0, moved = true; pass < 12 && moved; pass++) {
      moved = false;
      options.forEach((list, k) => {
        let best = null;
        let bc = Infinity;
        for (const { b, cost } of list) {
          if (cost >= bc) break;
          const c = cost + 2000 * at.filter((o, j) => j !== k && overlap(b, o, 8)).length;
          if (c < bc) { bc = c; best = b; }
        }
        if (best !== at[k]) { at[k] = best; moved = true; }
      });
    }
    return at;
  }

  // ---------------------------------------------------------------------------
  // Page
  // ---------------------------------------------------------------------------

  let page = null; // the page on show
  let last = null; // the last picture, so the next one is different

  function build(svg, i, api) {
    const K = KINDS[i];
    const n = K.labels.length;
    const P = pick((n > 10 ? BIG : SMALL).filter((p) => p.id !== last));
    last = P.id;
    const { dots, transform } = place(outline(P.pts, n), Math.random() < 0.5);
    const bn = K.bengali ? { lang: 'bn', 'font-family': BN_FONT } : {};

    api.header(svg, `Connect the Dots · ${K.name}`);
    api.pageNumber(svg, i + 1);

    // Instruction, after three joined dots.
    const iy = 108;
    el('path', { d: `M52 ${iy + 12} L90 ${iy - 14} L128 ${iy + 12}`, fill: 'none', stroke: ACCENT, 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
    [[52, 12, START], [90, -14, INK], [128, 12, INK]].forEach(([x, dy, fill]) => el('circle', { cx: x, cy: iy + dy, r: 9, fill }, svg));
    const title = el('text', { x: 158, y: iy + 13, 'font-size': 38, 'font-weight': 700, fill: INK, ...bn }, svg);
    title.textContent = K.bengali ? BN_T : EN_T;
    const hint = el('text', { x: 158, y: iy + 54, 'font-size': 26, fill: '#6b7280', 'font-weight': 500, ...bn }, svg);
    hint.textContent = K.hint;

    const picture = el('g', { 'data-reveal': '' }, svg); // the finished picture
    const g = el('g', { 'data-dots': n, 'data-picture': P.id }, svg);
    const lines = el('g', {}, g); // joined so far
    const size = n > 10 ? 38 : 46;
    const spots = placeLabels(dots, K.labels, size);
    const marks = dots.map(([x, y], k) => {
      if (!k) el('circle', { cx: x, cy: y, r: FIRST_R + 5, fill: '#fff', stroke: START, 'stroke-width': 4 }, g);
      const c = el('circle', {
        cx: x, cy: y, r: k ? DOT_R : FIRST_R - 4, fill: k ? INK : START,
        'data-dot': k, 'data-x': x.toFixed(1), 'data-y': y.toFixed(1), 'data-label': K.labels[k],
      }, g);
      const t = el('text', {
        x: spots[k].x, y: spots[k].base, 'font-size': size, 'font-weight': 700, 'text-anchor': 'middle',
        fill: k ? INK : START, 'data-for': k, ...bn,
      }, g);
      t.textContent = K.labels[k];
      return c;
    });
    // How near a line must come to a dot: generous, but never as far as half
    // way to the next one.
    const reach = dots.map((p, k) => Math.min(50, ...dots.map((q, j) => (
      j === k ? 50 : 0.38 * Math.hypot(p[0] - q[0], p[1] - q[1])))));
    page = { svg, P, K, dots, reach, marks, lines, g, picture, transform, title, hint, done: false };
  }

  // Follow one stroke and add the links it joins: link k is dot k to k + 1.
  function follow(pts, links) {
    const { dots, reach } = page;
    // The dots this line may be coming from. Going right over a dot starts
    // again from there; only passing near one does not spoil the line.
    let from = [];
    const visit = (x, y) => {
      let k = -1;
      let d = Infinity;
      dots.forEach((p, j) => {
        const e = Math.hypot(p[0] - x, p[1] - y);
        if (e <= reach[j] && e < d) { d = e; k = j; }
      });
      if (k < 0) return;
      const near = from.filter((j) => Math.abs(j - k) === 1);
      near.forEach((j) => links.add(Math.min(j, k)));
      if (near.length || d <= DOT_R + 6) from = [k];
      else if (!from.includes(k)) from.push(k);
    };
    for (let j = 1; j < pts.length; j++) {
      const [ax, ay] = pts[j - 1];
      const [bx, by] = pts[j];
      const m = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 6));
      for (let s = j === 1 ? 0 : 1; s <= m; s++) visit(ax + (bx - ax) * s / m, ay + (by - ay) * s / m);
    }
  }

  function reveal() {
    const { P, dots, picture, transform } = page;
    const d = `M${dots.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L')} Z`;
    el('path', { d, fill: P.fill, stroke: INK, 'stroke-width': 7, 'stroke-linejoin': 'round' }, picture);
    P.more(pens(el('g', { transform }, picture)));
  }

  function onInk(strokes, svg, api) {
    if (!page || page.svg !== svg || !svg.contains(page.g)) return;
    const { K, P, dots, marks, lines, g, picture, title, hint } = page;
    const links = new Set();
    for (const s of strokes) if (s.pts) follow(s.pts, links);
    const all = links.size === dots.length - 1;

    lines.innerHTML = '';
    for (const k of links) {
      el('line', { x1: dots[k][0], y1: dots[k][1], x2: dots[k + 1][0], y2: dots[k + 1][1], stroke: GOOD_LINE, 'stroke-width': 20, 'stroke-linecap': 'round' }, lines);
    }
    marks.forEach((c, k) => {
      const on = links.has(k) || links.has(k - 1);
      c.setAttribute('fill', on ? GOOD : k ? INK : START);
    });
    g.setAttribute('data-links', links.size);
    g.setAttribute('data-done', all);
    g.setAttribute('opacity', all ? 0 : 1);
    picture.innerHTML = '';
    if (all) reveal();
    if (K.bengali) title.textContent = all ? `এটা একটা ${P.bn}!` : BN_T;
    else title.textContent = all ? `It's ${P.name}!` : EN_T;
    hint.textContent = all ? '' : K.hint;
    if (all && !page.done) {
      page.done = true;
      api.celebrate();
    }
  }

  // Home tile: a small dotted picture over what to count.
  function tile(i) {
    const K = KINDS[i];
    const C = 'currentColor';
    const svg = el('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' });
    const pts = SMALL.find((p) => p.id === K.tile).pts.map(([x, y]) => [42 + x * 0.58, 8 + y * 0.58]);
    el('path', { d: `M${pts.slice(0, 7).join(' L')}`, fill: 'none', stroke: C, 'stroke-width': 6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: 0.45 }, svg);
    for (const [cx, cy] of pts) el('circle', { cx, cy, r: 7.5, fill: C }, svg);
    const t = el('text', {
      x: 100, y: 188, 'font-size': 54, 'font-weight': 700, 'text-anchor': 'middle', fill: C,
      ...(K.bengali ? { lang: 'bn', 'font-family': BN_FONT } : {}),
    }, svg);
    t.textContent = K.label;
    return svg;
  }

  (window.EXTRA_SETS = window.EXTRA_SETS || []).push({
    id: 'dots',
    title: 'Connect the Dots',
    chip: '🔢',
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
