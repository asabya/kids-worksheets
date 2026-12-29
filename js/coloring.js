// Coloring: one big outline picture per page. The page sets `coloring: true`,
// which makes js/app.js treat the Pencil as a crayon: the outlines sit on top
// of the colour, every stroke stays inside the shape it starts in, there is a
// crayon palette, three crayon sizes and a 🪣 to fill a shape with one tap.
// Plugs into js/app.js through window.EXTRA_SETS (see the "Extra sets" note).
(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Shape helpers. Every picture lives in a 0..200 box.
  // ---------------------------------------------------------------------------

  const r1 = (n) => Math.round(n * 10) / 10;
  const E = (cx, cy, rx, ry) =>
    `M ${r1(cx - rx)} ${r1(cy)} A ${rx} ${ry} 0 1 0 ${r1(cx + rx)} ${r1(cy)} A ${rx} ${ry} 0 1 0 ${r1(cx - rx)} ${r1(cy)} Z`;
  const C = (cx, cy, r) => E(cx, cy, r, r);
  // Ellipse centred at (cx, cy), turned by deg degrees.
  const RE = (cx, cy, rx, ry, deg) => {
    const a = (deg * Math.PI) / 180;
    const dx = rx * Math.cos(a);
    const dy = rx * Math.sin(a);
    return `M ${r1(cx - dx)} ${r1(cy - dy)} A ${rx} ${ry} ${r1(deg)} 1 0 ${r1(cx + dx)} ${r1(cy + dy)} `
      + `A ${rx} ${ry} ${r1(deg)} 1 0 ${r1(cx - dx)} ${r1(cy - dy)} Z`;
  };
  // A star with n points, outer radius R and inner radius r.
  const star = (cx, cy, R, r, n) => {
    const pts = [];
    const m = n || 5;
    for (let k = 0; k < 2 * m; k++) {
      const a = ((-90 + (180 / m) * k) * Math.PI) / 180;
      const d = k % 2 ? r : R;
      pts.push(`${r1(cx + d * Math.cos(a))} ${r1(cy + d * Math.sin(a))}`);
    }
    return `M ${pts.join(' L ')} Z`;
  };
  // Straight rays from radius a to radius b around (cx, cy).
  const rays = (cx, cy, a, b, degs) => degs.map((deg) => {
    const t = (deg * Math.PI) / 180;
    return `M ${r1(cx + a * Math.cos(t))} ${r1(cy + a * Math.sin(t))} L ${r1(cx + b * Math.cos(t))} ${r1(cy + b * Math.sin(t))}`;
  }).join(' ');
  // Mirror an absolute path (M L H V C Q A Z) left-to-right across x = ax.
  const mir = (d, ax = 100) => {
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
      if (cmd === 'H') out.push(r1(2 * ax - num()));
      else if (cmd === 'V') out.push(num());
      else if (cmd === 'A') {
        const rx = num(), ry = num(), rot = num(), large = num(), sweep = num(), x = num(), y = num();
        out.push(rx, ry, -rot, large, 1 - sweep, r1(2 * ax - x), y);
      } else {
        const x = num();
        const y = num();
        out.push(r1(2 * ax - x), y);
      }
    }
    return out.join(' ');
  };
  const both = (d, ax) => `${d} ${mir(d, ax)}`;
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
  // The pictures. A part is [d] (a line), [d, colour] (a closed shape; the
  // colour is for the home tile and the picture to copy) or [d, K] (solid
  // black, such as eyes). A third item is a class for the home tile, so that the home page can
  // move that part. Parts are listed back to front: a shape hides the lines of
  // earlier parts that pass inside it, so every outline bounds one area.
  // Add new pictures at the end: saved coloring belongs to a picture's place in
  // this list. `animal` pictures are shown first (see `order` at the bottom).
  // ---------------------------------------------------------------------------

  const K = 'K';
  const RED = '#ef4444', ORANGE = '#fb923c', YELLOW = '#fde047', GREEN = '#4ade80', DKGREEN = '#16a34a',
    BLUE = '#60a5fa', SKY = '#bae6fd', PURPLE = '#c084fc', PINK = '#f9a8d4', BROWN = '#b45309',
    GREY = '#cbd5e1', CREAM = '#fef3c7';

  const PICS = [
    {
      name: 'Daisy the Piglet', title: 'Daisy the Piglet', animal: true, special: true,
      parts: [
        ['M 134 168 C 156 184 186 178 184 162 C 182 150 166 152 168 163 C 169 169 177 168 177 163'],
        ['M 72 120 C 54 121 45 112 39 101 C 36 93 28 92 26 98 C 19 96 14 102 17 110 C 23 126 40 142 66 143 Z', PINK, 'arm'],
        ['M 128 120 C 151 126 163 140 163 153 C 163 161 156 164 152 159 C 147 162 142 158 136 146 Z', PINK],
        [both('M 66 176 V 185 C 56 184 50 198 58 198 H 93 V 176 Z'), GREEN],
        ['M 74 106 C 62 122 58 136 59 149 L 64 160 H 136 L 141 149 C 142 136 138 122 126 106 Z', PINK],
        [both('M 77 106 L 80 134 H 89 L 86 106 Z'), BLUE],
        ['M 59 149 Q 77 150 80 131 H 120 Q 123 150 141 149 C 142 160 140 171 137 181 H 105 '
          + 'Q 105 173 100 173 Q 95 173 95 181 H 63 C 60 171 58 160 59 149 Z', BLUE],
        ['M 82 145 H 118 V 159 Q 118 168 109 168 H 91 Q 82 168 82 159 Z', SKY],
        [bloom(100, 156, 6, 9.5), '#fff'],
        ['M 78 34 C 62 10 38 6 26 18 C 12 32 14 54 24 67 C 32 66 42 60 54 48 Z', PINK],
        ['M 149 26 L 166 16 C 187 28 186 54 176 67 C 168 66 158 60 146 48 Z', PINK],
        [E(100, 70, 56, 47), PINK],
        [C(62, 85, 8.5), '#fb7185'], [C(138, 85, 8.5), '#fb7185'],
        [E(100, 83, 17, 12), '#f472b6'],
        [E(94, 83, 2, 3.5), K], [E(106, 83, 2, 3.5), K],
        [eye(78, 64, 3.8), K, 'eye'], [eye(122, 64, 3.8), K, 'eye'],
        ['M 87 100 Q 100 104 113 100 Q 111 112 100 112 Q 89 112 87 100 Z', RED],
        [bloom(147.5, 27.5, 7, 18), '#fff'],
        [C(147.5, 27.5, 6), YELLOW],
      ],
    },
    {
      name: 'Apple', title: 'the apple', card: 160, // its leaf reaches up to the corner
      parts: [
        ['M 98 64 C 98 48 102 34 110 22 L 117 26 C 109 38 105 50 105 66 Z', BROWN],
        ['M 108 46 C 118 22 148 16 166 24 C 154 48 128 56 108 46 Z', GREEN],
        ['M 113 43 Q 136 34 158 27'],
        ['M 100 62 C 80 46 34 48 32 100 C 30 150 66 186 88 180 C 95 178 105 178 112 180 '
          + 'C 134 186 170 150 168 100 C 166 48 120 46 100 62 Z', RED],
        ['M 54 96 C 56 80 66 72 78 70'],
      ],
    },
    {
      name: 'Ball', title: 'the ball',
      parts: [
        [E(100, 192, 48, 6), GREY],
        [C(100, 104, 76), YELLOW],
        ['M 100 28 A 76 76 0 0 0 100 180 C 60 150 60 58 100 28 Z', RED],
        ['M 100 28 A 76 76 0 0 1 100 180 C 140 150 140 58 100 28 Z', BLUE],
        [C(100, 40, 9), '#fff'],
        ['M 54 74 Q 60 62 70 56'],
      ],
    },
    {
      name: 'Bee', title: 'the bee', animal: true,
      parts: [
        [E(94, 58, 18, 30), SKY], [E(124, 60, 18, 28), SKY],
        ['M 157 104.6 L 180 112 L 157 119.4 Z', '#374151'],
        [E(100, 112, 58, 40), YELLOW],
        ['M 80 74.5 Q 72 112 80 149.5 A 58 40 0 0 0 96 151.9 Q 88 112 96 72.1 A 58 40 0 0 0 80 74.5 Z', '#374151'],
        ['M 112 72.9 Q 104 112 112 151.1 A 58 40 0 0 0 128 147 Q 120 112 128 77 A 58 40 0 0 0 112 72.9 Z', '#374151'],
        ['M 34 81 Q 28 62 18 56'], ['M 46 81 Q 50 60 60 52'],
        [C(18, 54, 4.5), K], [C(61, 50, 4.5), K],
        [C(40, 104, 24), YELLOW],
        [C(33, 99, 4), K],
        ['M 26 113 Q 33 119 41 115'],
      ],
    },
    {
      name: 'Carrot', title: 'the carrot',
      parts: [
        ['M 100 74 C 82 52 78 26 92 10 C 104 26 108 50 100 74 Z', DKGREEN],
        ['M 92 74 C 66 62 50 40 56 22 C 76 30 90 50 92 74 Z', GREEN],
        ['M 108 74 C 134 62 150 40 144 22 C 124 30 110 50 108 74 Z', GREEN],
        ['M 100 192 C 88 160 64 98 66 78 C 68 62 132 62 134 78 C 136 98 112 160 100 192 Z', ORANGE],
        ['M 74 100 L 90 102'], ['M 126 120 L 110 122'], ['M 84 142 L 97 144'], ['M 116 158 L 106 160'],
      ],
    },
    {
      name: 'Cupcake', title: 'the cupcake',
      parts: [
        ['M 46 120 L 62 188 H 138 L 154 120 Z', SKY],
        ['M 72 120 L 80 188 M 100 120 V 188 M 128 120 L 120 188'],
        [C(100, 36, 12), RED],
        ['M 100 24 Q 104 12 114 7'],
        ['M 40 122 C 26 120 26 96 44 92 C 40 66 66 56 80 64 C 84 40 116 40 120 64 C 134 56 160 66 156 92 '
          + 'C 174 96 174 120 160 122 Q 150 132 140 122 Q 130 132 120 122 Q 110 132 100 122 Q 90 132 80 122 '
          + 'Q 70 132 60 122 Q 50 132 40 122 Z', PINK],
        [RE(66, 90, 7, 3, -30), YELLOW], [RE(96, 78, 7, 3, 20), BLUE], [RE(128, 84, 7, 3, -50), GREEN],
        [RE(84, 104, 7, 3, 40), PURPLE], [RE(118, 108, 7, 3, -10), ORANGE], [RE(146, 104, 7, 3, 30), YELLOW],
      ],
    },
    {
      name: 'Duck', title: 'the duck', animal: true,
      parts: [
        ['M 46 76 C 30 72 18 78 16 86 C 26 94 42 92 50 88 Z', ORANGE],
        ['M 16 86 Q 32 84 46 84'],
        ['M 44 134 C 44 112 60 104 82 108 C 102 112 118 118 140 108 C 150 104 158 98 164 90 '
          + 'C 172 124 160 168 116 172 H 84 C 58 172 44 156 44 134 Z', YELLOW],
        [C(72, 80, 28), YELLOW],
        [C(66, 72, 4.5), K],
        ['M 94 128 C 110 114 142 118 148 136 C 136 152 110 156 94 128 Z', '#fef08a'],
        ['M 112 138 Q 124 140 136 136'],
        ['M 14 184 Q 34 174 54 184 Q 74 194 94 184 Q 114 174 134 184 Q 154 194 174 184 Q 182 180 190 182'],
      ],
    },
    {
      name: 'Elephant', title: 'the elephant', animal: true,
      parts: [
        ['M 74 130 V 182 Q 74 187 79 187 H 93 Q 98 187 98 182 V 130 Z', GREY],
        ['M 138 130 V 182 Q 138 187 143 187 H 157 Q 162 187 162 182 V 130 Z', GREY],
        ['M 172 110 Q 186 122 182 138'],
        [E(118, 112, 56, 42), GREY],
        ['M 38 100 C 30 126 26 150 16 164 C 12 172 22 178 28 170 C 42 152 52 128 58 108 Z', GREY],
        [C(64, 84, 34), GREY],
        ['M 76 58 C 104 44 124 70 114 102 C 106 124 84 124 76 110 Z', PINK],
        [C(50, 76, 4.5), K],
        ['M 79 182 V 187 M 86 182 V 187 M 143 182 V 187 M 150 182 V 187'],
      ],
    },
    {
      name: 'Dinosaur', title: 'the dinosaur', animal: true,
      parts: [
        ['M 76 150 V 184 Q 76 188 80 188 H 92 Q 96 188 96 184 V 150 Z', GREEN],
        ['M 126 150 V 184 Q 126 188 130 188 H 142 Q 146 188 146 184 V 150 Z', GREEN],
        ['M 150 116 C 172 120 186 140 196 160 C 176 152 162 148 150 144 Z', GREEN],
        ['M 88 104 L 98 82 L 108 100 Z', ORANGE], ['M 108 100 L 118 80 L 128 100 Z', ORANGE],
        ['M 128 102 L 138 84 L 148 108 Z', ORANGE],
        ['M 72 116 C 62 80 58 50 52 40 C 44 28 52 14 66 16 C 82 18 88 30 80 40 C 76 48 80 80 92 100 Z', GREEN],
        [E(110, 130, 52, 34), GREEN],
        [C(96, 124, 8), DKGREEN], [C(124, 136, 7), DKGREEN], [C(126, 112, 5), DKGREEN], [C(146, 128, 4), DKGREEN],
        [C(66, 26, 3.5), K],
        ['M 52 36 Q 58 40 64 37'],
      ],
    },
    {
      name: 'Christmas Tree', title: 'the Christmas tree',
      parts: [
        ['M 90 166 V 192 H 110 V 166 Z', BROWN],
        ['M 100 96 L 164 168 Q 100 180 36 168 Z', DKGREEN],
        ['M 100 64 L 148 124 Q 100 134 52 124 Z', DKGREEN],
        ['M 100 32 L 132 84 Q 100 92 68 84 Z', DKGREEN],
        [star(100, 26, 17, 7), YELLOW],
        [C(72, 156, 6), RED], [C(126, 150, 6), BLUE], [C(100, 158, 6), YELLOW], [C(146, 160, 5), PURPLE],
        [C(80, 116, 5.5), BLUE], [C(118, 112, 5.5), RED], [C(100, 102, 5), ORANGE],
        [C(92, 74, 5), RED], [C(110, 66, 4.5), YELLOW],
        ['M 130 178 H 160 V 196 H 130 Z', RED], ['M 145 178 V 196 M 130 187 H 160'],
        ['M 40 180 H 68 V 196 H 40 Z', BLUE], ['M 54 180 V 196 M 40 188 H 68'],
      ],
    },
    {
      name: 'Easter Egg', title: 'the Easter egg',
      parts: [
        [E(100, 104, 58, 78), PINK],
        ['M 42.9 90 L 57 78 L 71 90 L 85 78 L 100 90 L 115 78 L 129 90 L 143 78 L 157.1 90'],
        ['M 45.3 130 Q 54.4 118 63.5 130 T 81.8 130 T 100 130 T 118.2 130 T 136.5 130 T 154.7 130'],
        ['M 56.8 156 H 143.2'],
        [C(70, 110, 6), YELLOW], [C(100, 110, 6), BLUE], [C(130, 110, 6), YELLOW],
        [star(100, 52, 12, 5), YELLOW], [C(74, 60, 5), PURPLE], [C(126, 60, 5), PURPLE],
        [C(86, 168, 4), GREEN], [C(114, 168, 4), GREEN],
      ],
    },
    {
      name: 'Avocado', title: 'the avocado',
      parts: [
        ['M 100 22 C 128 22 136 60 146 92 C 162 140 140 188 100 188 C 60 188 38 140 54 92 C 64 60 72 22 100 22 Z', DKGREEN],
        ['M 100 34 C 120 34 126 66 134 94 C 148 136 130 176 100 176 C 70 176 52 136 66 94 C 74 66 80 34 100 34 Z', '#bef264'],
        [C(100, 130, 26), BROWN],
        [C(91, 126, 3.5), K], [C(109, 126, 3.5), K],
        ['M 93 137 Q 100 143 107 137'],
        ['M 84 116 Q 88 110 94 108'],
      ],
    },
    {
      name: 'Butterfly', title: 'the butterfly', animal: true,
      parts: [
        [both('M 97 84 C 76 36 24 30 24 70 C 24 100 66 106 97 100 Z'), PURPLE],
        [both('M 97 110 C 64 104 36 130 50 156 C 64 176 92 152 97 128 Z'), PINK],
        [C(56, 70, 13), YELLOW], [C(144, 70, 13), YELLOW], [C(68, 140, 8), SKY], [C(132, 140, 8), SKY],
        [both('M 96 50 Q 90 30 80 24')],
        [C(80, 22, 4.5), K], [C(120, 22, 4.5), K],
        [E(100, 110, 9, 42), '#78350f'],
        [C(100, 58, 11), '#78350f'],
      ],
    },
    {
      name: 'Fish', title: 'the fish', animal: true,
      parts: [
        ['M 144 100 L 184 64 Q 172 100 184 136 Z', ORANGE],
        ['M 68 76 Q 94 26 126 80 Z', ORANGE],
        ['M 84 132 Q 98 160 118 128 Z', ORANGE],
        ['M 30 100 C 56 50 124 50 150 100 C 124 150 56 150 30 100 Z', YELLOW],
        [C(58, 92, 10), '#fff'], [C(60, 92, 5), K],
        ['M 36 110 Q 44 116 52 109'],
        ['M 80 72 Q 94 100 80 128'],
        ['M 106 66 Q 120 100 106 134'],
        ['M 116 88 Q 124 92 116 98 M 116 104 Q 124 108 116 114 M 130 94 Q 138 100 130 106'],
        [C(22, 58, 6), SKY], [C(14, 36, 8), SKY], [C(28, 14, 5), SKY],
      ],
    },
    {
      name: 'House', title: 'the house',
      parts: [
        ['M 128 72 V 34 H 146 V 82 Z', RED],
        ['M 44 98 V 186 H 156 V 98 Z', YELLOW],
        ['M 26 102 L 100 32 L 174 102 Z', RED],
        [C(100, 76, 11), SKY], ['M 89 76 H 111 M 100 65 V 87'],
        ['M 86 186 V 144 Q 86 130 100 130 Q 114 130 114 144 V 186 Z', BROWN],
        [C(107, 160, 3), K],
        ['M 56 114 H 78 V 136 H 56 Z', SKY], ['M 67 114 V 136 M 56 125 H 78'],
        ['M 122 114 H 144 V 136 H 122 Z', SKY], ['M 133 114 V 136 M 122 125 H 144'],
        [C(146, 22, 6), GREY], [C(158, 12, 8), GREY],
        [C(28, 28, 12), YELLOW], [rays(28, 28, 17, 25, [0, 45, 90, 135, 180, 225, 270, 315])],
        ['M 8 186 H 192'],
      ],
    },
    {
      name: 'Car', title: 'the car',
      parts: [
        ['M 25 140 H 42 A 20 20 0 0 1 82 140 H 118 A 20 20 0 0 1 158 140 H 178 V 117 '
          + 'Q 178 105 166 105 H 150 L 130 75 H 72 L 52 105 H 36 Q 25 105 25 117 Z', RED],
        [C(62, 142, 15), '#374151'], [C(138, 142, 15), '#374151'],
        [C(62, 142, 6), GREY], [C(138, 142, 6), GREY],
        ['M 62 101 L 76 82 H 97 V 101 Z', SKY], ['M 103 101 V 82 H 126 L 140 101 Z', SKY],
        ['M 100 108 V 134 M 106 116 H 114'],
        [C(170, 116, 5), YELLOW],
        ['M 25 113 H 32 V 124 H 25'],
        ['M 8 160 H 192'],
      ],
    },
    {
      name: 'Rocket', title: 'the rocket',
      parts: [
        ['M 84 140 Q 84 172 100 194 Q 116 172 116 140 Z', ORANGE],
        ['M 92 140 Q 93 164 100 178 Q 107 164 108 140 Z', YELLOW],
        [both('M 70 104 L 40 140 V 162 L 72 140 Z'), RED],
        ['M 100 18 C 132 44 136 92 130 140 H 70 C 64 92 68 44 100 18 Z', '#e2e8f0'],
        ['M 67.8 112 H 132.2'],
        [C(100, 72, 17), RED],
        [C(100, 72, 11), SKY],
        [star(30, 40, 11, 5), YELLOW], [star(172, 60, 9, 4), YELLOW], [star(26, 178, 10, 4.5), YELLOW],
        [C(32, 120, 4), YELLOW], [C(176, 116, 3), YELLOW],
      ],
    },
    {
      name: 'Ice Cream', title: 'the ice cream',
      parts: [
        ['M 66 104 L 100 192 L 134 104 Z', '#fbbf24'],
        [both('M 80 104 L 110.5 164.9 M 100 104 L 119.2 142.4 M 120 104 L 127.9 119.8')],
        [C(100, 40, 9), RED],
        ['M 100 31 Q 104 18 116 12'],
        ['M 64 106 C 48 104 48 80 64 74 C 60 38 140 38 136 74 C 152 80 152 104 136 106 '
          + 'Q 130 118 120 106 Q 110 120 100 106 Q 90 120 80 106 Q 72 118 64 106 Z', PINK],
        [RE(78, 72, 6, 2.5, -40), BLUE], [RE(104, 62, 6, 2.5, 20), YELLOW], [RE(122, 78, 6, 2.5, -40), GREEN],
        [RE(92, 90, 6, 2.5, 30), PURPLE], [RE(116, 94, 6, 2.5, -20), ORANGE], [RE(66, 94, 6, 2.5, 50), YELLOW],
      ],
    },
    {
      name: 'Turtle', title: 'the turtle', animal: true,
      parts: [
        [both('M 52 146 V 165 Q 52 170 57 170 H 72 Q 77 170 77 165 V 146 Z'), GREEN],
        ['M 40 142 Q 20 144 12 156 Q 26 157 40 152 Z', GREEN],
        ['M 156 132 C 166 104 198 104 196 124 C 194 142 176 146 160 146 Z', GREEN],
        [C(182, 120, 4), K],
        ['M 184 132 Q 190 135 194 129'],
        ['M 34 150 C 40 70 160 70 166 150 Z', DKGREEN],
        ['M 82 112 L 100 98 L 118 112 L 112 134 H 88 Z', '#86efac'],
        ['M 82 112 L 54.2 103.6 M 118 112 L 145.8 103.6 M 88 134 L 76 150 M 112 134 L 124 150 M 100 98 V 85.6'],
      ],
    },
    {
      name: 'Sun', title: 'the sun',
      parts: [
        [star(100, 100, 92, 58, 12), ORANGE],
        [C(100, 100, 52), YELLOW],
        [C(82, 90, 6), K], [C(118, 90, 6), K],
        ['M 76 112 Q 100 136 124 112'],
        [C(70, 110, 8), '#fca5a5'], [C(130, 110, 8), '#fca5a5'],
      ],
    },
    {
      name: 'T-Rex', title: 'the T-Rex', animal: true,
      parts: [
        ['M 66 136 L 70 174 C 54 175 52 188 60 188 H 94 V 136 Z', DKGREEN],
        ['M 100 40 L 122 38 L 110 62 Z', ORANGE], ['M 107 62 L 130 64 L 116 84 Z', ORANGE],
        ['M 116 82 L 140 86 L 130 104 Z', ORANGE], ['M 132 101 L 156 98 L 152 118 Z', ORANGE],
        ['M 62 60 C 56 84 52 110 62 134 C 72 160 112 166 132 150 C 156 148 184 134 196 100 '
          + 'C 178 116 154 118 138 106 C 122 94 112 78 106 52 Z', GREEN],
        ['M 62 60 C 56 84 52 110 62 134 C 84 134 94 92 82 60 Z', YELLOW],
        ['M 94 134 C 94 110 138 108 140 134 C 141 150 128 156 124 166 L 126 188 H 90 C 80 188 82 175 94 175 '
          + 'L 104 174 C 106 164 94 152 94 134 Z', GREEN],
        ['M 92 188 V 182 M 101 188 V 182'],
        ['M 80 96 C 70 90 54 92 47 99 C 42 107 50 112 56 107 C 62 105 70 108 78 109 C 86 108 86 99 80 96 Z', GREEN],
        [C(104, 98, 6), DKGREEN], [C(154, 130, 6), DKGREEN], [C(118, 132, 7), DKGREEN],
        ['M 28 46 L 36 74 H 84 V 46 Z', RED],
        ['M 30 70 C 32 88 66 94 92 80 L 98 50 L 82 54 C 78 68 56 74 30 70 Z', GREEN],
        ['M 33 52 L 39 66 L 45 52 Z', '#fff'], ['M 47 52 L 53 66 L 59 52 Z', '#fff'], ['M 61 52 L 67 65 L 73 52 Z', '#fff'],
        ['M 82 56 H 28 C 16 56 12 46 16 36 C 22 22 42 24 52 18 C 72 6 106 16 107 44 C 107 58 98 66 90 64 Z', GREEN],
        [C(70, 34, 9), '#fff'], [C(68, 35, 4.5), K],
        [C(27, 38, 2.5), K],
      ],
    },
    {
      name: 'Triceratops', title: 'the triceratops', animal: true,
      parts: [
        ['M 104 136 V 176 Q 104 181 109 181 H 121 Q 126 181 126 176 V 136 Z', PURPLE],
        ['M 134 136 V 176 Q 134 181 139 181 H 149 Q 154 181 154 176 V 136 Z', PURPLE],
        ['M 160 98 C 182 102 194 124 198 150 C 186 140 172 138 156 140 Z', BLUE],
        ['M 80 134 V 182 Q 80 188 86 188 H 102 Q 108 188 108 182 V 134 Z', BLUE],
        ['M 148 126 V 182 Q 148 188 154 188 H 168 Q 174 188 174 182 V 126 Z', BLUE],
        [E(126, 114, 54, 38), BLUE],
        ['M 87 188 V 182 M 95 188 V 182 M 155 188 V 182 M 163 188 V 182'],
        [C(142, 96, 8), PURPLE], [C(160, 114, 6), PURPLE], [C(138, 122, 7), PURPLE],
        [bloom(80, 80, 9, 48), ORANGE],
        [C(80, 80, 31), YELLOW],
        ['M 62 80 C 58 56 48 38 32 28 C 30 52 36 72 44 88 Z', '#fff'],
        ['M 90 80 C 99 56 92 34 74 20 C 64 42 62 60 66 80 Z', '#fff'],
        ['M 36 100 C 32 86 24 76 12 72 C 10 88 14 102 22 112 Z', '#fff'],
        ['M 100 92 C 98 64 60 60 46 80 C 38 92 24 96 17 110 C 14 120 18 130 26 134 C 32 128 38 126 46 128 '
          + 'C 62 134 80 130 90 120 C 98 112 101 102 100 92 Z', BLUE],
        ['M 17 110 C 14 120 18 130 26 134 C 32 128 38 126 46 128 C 40 120 32 112 17 110 Z', YELLOW],
        [C(62, 92, 5), K],
        ['M 46 128 Q 62 124 70 112'],
      ],
    },
    {
      name: 'Frog', title: 'the frog', animal: true,
      parts: [
        [E(100, 181, 96, 18), DKGREEN],
        [both('M 66 116 C 44 108 22 124 22 146 C 22 164 40 174 74 172 V 116 Z'), GREEN],
        [both('M 48 162 C 34 162 20 165 13 171 C 7 178 15 183 22 179 Q 28 187 36 181 Q 45 187 52 180 C 60 175 60 164 48 162 Z'), ORANGE],
        ['M 74 96 V 160 Q 84 174 100 174 Q 116 174 126 160 V 96 Z', YELLOW],
        [both('M 66 98 C 62 126 62 150 67 166 C 56 169 52 179 59 183 Q 66 186 71 181 Q 77 188 83 181 '
          + 'Q 90 185 94 180 C 97 173 90 168 83 166 C 82 146 86 126 88 98 Z'), GREEN],
        ['M 100 36 C 95 36 90 37 86 38 C 86 21 74 14 62 16 C 48 18 41 31 46 46 C 36 54 31 66 34 78 '
          + 'C 38 99 68 109 100 109 C 132 109 162 99 166 78 C 169 66 164 54 154 46 C 159 31 152 18 138 16 '
          + 'C 126 14 114 21 114 38 C 110 37 105 36 100 36 Z', GREEN],
        [both(C(66, 36, 12)), '#fff'],
        [C(68, 37, 6), K], [C(132, 37, 6), K],
        [C(94, 62, 2), K], [C(106, 62, 2), K],
        [C(49, 74, 7.5), PINK], [C(151, 74, 7.5), PINK],
        ['M 64 78 Q 100 104 136 78'],
      ],
    },
    {
      name: 'Caterpillar', title: 'the caterpillar', animal: true,
      parts: [
        ['M 4 164 C 30 118 192 108 196 160 C 156 196 48 198 4 164 Z', GREEN],
        ['M 4 164 Q 100 176 176 162 M 70 170 L 58 182 M 108 170 L 98 186 M 146 166 L 138 181'],
        [E(74, 150, 8, 9), RED], [E(102, 148, 8, 9), RED], [E(130, 145, 8, 9), RED],
        [E(157, 146, 8, 9), RED], [E(180, 147, 7, 8), RED],
        [C(180, 129, 14), PINK],
        [C(158, 121, 20), PURPLE],
        [C(130, 116, 24), BLUE],
        [C(102, 120, 24), DKGREEN],
        [C(74, 124, 23), ORANGE],
        ['M 36 64 Q 34 46 24 36'], ['M 58 64 Q 62 46 72 38'],
        [C(22, 32, 7), RED], [C(75, 34, 7), RED],
        [C(46, 92, 34), YELLOW],
        [C(34, 84, 8.5), '#fff'], [C(58, 84, 8.5), '#fff'],
        [C(33, 85, 4.5), K], [C(57, 85, 4.5), K],
        [C(24, 102, 6), PINK], [C(68, 102, 6), PINK],
        ['M 35 104 Q 46 116 57 104'],
      ],
    },
    {
      name: 'Cow', title: 'the cow', animal: true,
      parts: [
        ['M 4 188 H 196'],
        ['M 176 88 C 192 92 192 112 186 128'],
        ['M 186 124 C 176 136 178 150 187 156 C 196 148 196 136 186 124 Z', BROWN],
        ['M 98 136 V 184 H 113 V 136 Z', '#fff'], ['M 98 174 H 113 V 188 H 98 Z', '#374151'],
        ['M 141 136 V 184 H 156 V 136 Z', '#fff'], ['M 141 174 H 156 V 188 H 141 Z', '#374151'],
        ['M 113 146 C 113 160 119 162 120 168 H 125 L 127 163 L 129 168 H 134 C 135 162 141 160 141 146 Z', PINK],
        ['M 72 136 V 184 H 92 V 136 Z', '#fff'], ['M 72 173 H 92 V 188 H 72 Z', '#374151'],
        ['M 162 130 V 184 H 181 V 130 Z', '#fff'], ['M 162 173 H 181 V 188 H 162 Z', '#374151'],
        ['M 66 84 C 90 74 150 72 168 80 C 184 88 185 118 181 138 C 178 150 162 152 142 152 H 92 '
          + 'C 72 152 64 138 62 116 Z', '#fff'],
        ['M 118 86 C 130 80 146 84 146 96 C 146 106 136 104 132 112 C 126 120 112 112 114 102 C 115 96 110 92 118 86 Z', BROWN],
        ['M 156 112 C 166 106 174 114 172 126 C 170 138 156 142 150 134 C 146 126 150 116 156 112 Z', BROWN],
        ['M 98 124 C 108 120 118 128 114 136 C 110 144 94 144 92 136 C 90 130 92 126 98 124 Z', BROWN],
        ['M 42 46 C 30 40 26 28 31 17 C 38 28 48 30 55 38 Z', YELLOW],
        ['M 74 46 C 86 40 90 28 85 17 C 78 28 68 30 61 38 Z', YELLOW],
        ['M 36 52 C 22 42 8 46 5 56 C 12 69 26 71 38 66 Z', BROWN],
        ['M 80 52 C 94 42 108 46 111 56 C 104 69 90 71 78 66 Z', BROWN],
        ['M 58 36 C 80 36 87 50 85 70 C 83 92 78 104 58 104 C 38 104 33 92 31 70 C 29 50 36 36 58 36 Z', '#fff'],
        ['M 66 54 C 74 48 82 56 81 68 C 80 80 68 82 64 74 C 61 67 61 58 66 54 Z', BROWN],
        ['M 46 40 C 44 30 54 28 58 33 C 62 28 72 30 70 40 C 68 48 62 46 58 52 C 54 46 48 48 46 40 Z', BROWN],
        [E(45, 67, 4.5, 6), K], [E(71, 67, 4.5, 6), K],
        [E(58, 98, 30, 19), PINK],
        [E(48, 93, 3, 4), K], [E(68, 93, 3, 4), K],
        ['M 44 104 Q 58 115 72 104'],
        [bloom(30, 172, 6, 12), RED], [C(30, 172, 4.5), YELLOW],
      ],
    },
    {
      name: 'Rabbit', title: 'the rabbit', animal: true,
      parts: [
        [C(146, 160, 13), '#fff'],
        [both('M 74 66 C 54 46 50 8 66 3 C 84 0 98 32 96 60 Z'), '#fbbf24'],
        [both('M 78 56 C 65 42 60 18 68 14 C 77 12 87 34 88 54 Z'), PINK],
        [E(100, 146, 44, 42), '#fbbf24'],
        [E(100, 150, 28, 32), '#fff'],
        [both(E(70, 184, 24, 12)), '#fbbf24'],
        [both(E(66, 185, 9, 5.5)), PINK],
        [E(100, 82, 47, 36), '#fbbf24'],
        [eye(81, 74, 3.2), K], [eye(119, 74, 3.2), K],
        [C(65, 92, 7), PINK], [C(135, 92, 7), PINK],
        ['M 93 85 Q 100 81 107 85 Q 106 92 100 94 Q 94 92 93 85 Z', RED],
        ['M 100 94 V 98 M 87 97 Q 93 106 100 98 Q 107 106 113 97'],
        [both('M 50 82 L 34 78 M 50 91 L 34 93')],
        ['M 100 134 C 88 130 83 121 85 113 C 92 111 97 112 100 115 C 103 112 108 111 115 113 C 117 121 112 130 100 134 Z', GREEN],
        ['M 86 136 C 87 127 113 127 114 136 C 115 150 107 166 100 175 C 93 166 85 150 86 136 Z', ORANGE],
        ['M 97 160 L 104 161'],
        [both(RE(76, 143, 17, 9, 15)), '#fbbf24'],
      ],
    },
    {
      name: 'Cat', title: 'the cat', animal: true,
      parts: [
        ['M 136 182 C 172 190 196 166 190 134 C 186 114 160 114 160 131 C 160 142 172 141 171 151 C 169 163 150 163 136 154 Z', ORANGE],
        ['M 190 134 C 186 114 160 114 160 131 C 160 136 163 139 166 141 C 172 134 182 131 190 134 Z', '#fff'],
        ['M 70 104 C 50 124 44 154 50 188 H 150 C 156 154 150 124 130 104 Z', ORANGE],
        [both('M 49.7 144 C 58 142 66 145 71 151 C 63 154 55 154 48.3 153 Z'), BROWN],
        [both('M 47.8 162 C 56 160 64 163 69 169 C 61 172 54 172 48 171 Z'), BROWN],
        ['M 76 108 C 74 130 84 148 100 150 C 116 148 126 130 124 108 Z', '#fff'],
        [both('M 78 142 C 75 156 75 168 76 176 H 100 V 142 C 94 136 82 136 78 142 Z'), ORANGE],
        [both('M 80 172 C 66 172 64 188 74 188 H 100 V 176 C 96 172 88 171 80 172 Z'), '#fff'],
        [both('M 79 188 V 182 M 88 188 V 182')],
        ['M 66 104 Q 100 128 134 104 L 137 113 Q 100 139 63 113 Z', RED],
        [C(100, 129, 8.5), YELLOW],
        [C(100, 129, 1.8), K], ['M 100 130 V 137'],
        [both('M 52 66 C 46 44 46 22 52 8 C 66 14 76 24 83 40 Z'), ORANGE],
        [both('M 58 50 C 55 38 55 28 57 20 C 64 25 70 32 73 42 Z'), PINK],
        [E(100, 74, 54, 42), ORANGE],
        ['M 95 32.2 H 105 L 100 54 Z', BROWN],
        [both('M 82 34.4 L 89.5 32.8 L 89 48 Z'), BROWN],
        [both('M 47 65 L 60 71 L 46 75 Z'), BROWN],
        [both(E(78, 71, 10, 11)), GREEN],
        [both(E(78, 71, 3.6, 8.5)), K],
        ['M 100 87 C 90 78 74 84 74 95 C 74 108 92 110 100 102 C 108 110 126 108 126 95 C 126 84 110 78 100 87 Z', '#fff'],
        ['M 92 83 Q 100 79 108 83 Q 107 91 100 94 Q 93 91 92 83 Z', PINK],
        ['M 100 94 V 102'],
        [both('M 69 92 L 39 88 M 69 98 L 41 102')],
        [C(22, 168, 20), BLUE],
        ['M 10 162 Q 20 151 34 157 M 7 170 Q 20 157 37 165 M 11 178 Q 22 166 37 174'],
        ['M 22 188 C 40 197 58 192 70 196 C 84 200 98 194 112 196'],
      ],
    },
    {
      name: 'Excavator', title: 'the excavator',
      parts: [
        ['M 4 190 H 196'],
        ['M 4 190 C 6 176 16 172 24 174 C 32 164 48 166 52 176 C 62 176 68 182 70 190 Z', BROWN],
        [C(25, 182, 4), '#e2e8f0'], [C(46, 180, 4), '#e2e8f0'],
        ['M 174 106 V 88 H 183 V 106 Z', '#374151'],
        ['M 118 142 H 160 V 158 H 118 Z', '#374151'],
        ['M 22 146 L 28 160 L 35 146 Z', '#e2e8f0'], ['M 35 146 L 41 160 L 48 146 Z', '#e2e8f0'],
        ['M 48 146 L 54 160 L 60 146 Z', '#e2e8f0'],
        ['M 20 112 H 50 L 61 148 H 22 Q 8 146 10 130 Q 12 116 20 112 Z', ORANGE],
        ['M 18 128 Q 18 139 29 139 H 48'],
        ['M 48 28 L 62 34 L 44 118 C 42 126 26 122 27 114 Z', YELLOW],
        ['M 108 142 L 122 126 C 118 84 98 40 62 20 C 48 14 38 30 50 40 C 78 62 94 96 108 142 Z', YELLOW],
        [C(56, 31, 5), '#e2e8f0'], [C(35, 115, 4.5), '#e2e8f0'],
        ['M 120 72 V 66 Q 120 61 126 61 Q 132 61 132 66 V 72 Z', RED],
        ['M 150 144 V 104 H 180 Q 194 104 194 118 V 144 Z', YELLOW],
        ['M 180 104 Q 194 104 194 118 V 144 H 180 Z', '#374151'],
        ['M 159 115 H 172 M 159 123 H 172 M 159 131 H 172'],
        ['M 106 144 V 110 L 114 78 Q 116 71 123 71 H 146 Q 153 71 153 78 V 144 Z', YELLOW],
        ['M 113 114 L 121 83 Q 122 79 126 79 H 141 Q 145 79 145 83 V 114 Z', SKY],
        ['M 138 122 H 145'],
        ['M 96 154 H 178 A 18 18 0 0 1 178 190 H 96 A 18 18 0 0 1 96 154 Z', '#374151'],
        ['M 97 161 H 177 A 11 11 0 0 1 177 183 H 97 A 11 11 0 0 1 97 161 Z', '#e2e8f0'],
        [C(98, 172, 8), ORANGE], [C(124, 172, 8), ORANGE], [C(150, 172, 8), ORANGE], [C(176, 172, 8), ORANGE],
      ],
    },
    {
      name: 'Tiger', title: 'the tiger', animal: true,
      parts: [
        ['M 4 190 H 196'],
        ['M 8 190 L 4 166 L 18 178 L 24 156 L 34 177 L 46 164 L 48 190 Z', GREEN],
        ['M 160 92 C 176 92 178 80 173 64 C 167 44 172 22 188 20 C 200 19 202 34 192 37 C 184 40 184 50 187 62 '
          + 'C 193 86 186 110 162 112 Z', ORANGE],
        ['M 175.4 76.3 C 175.3 73.3 174.7 70 173.7 66.4 L 188.6 70.6 C 189 74.2 189.1 77.6 188.9 81 Z', '#374151'],
        ['M 170.6 50.7 C 170.4 46.8 170.6 42.9 171.3 39.4 L 185.6 44.8 C 184.9 48.2 185.1 52.2 185.9 56.8 Z', '#374151'],
        [C(189, 27, 10.5), '#374151'],
        ['M 102 140 V 177 C 94 178 94 190 102 190 H 121 V 140 Z', ORANGE],
        ['M 102 177 C 94 178 94 190 102 190 H 121 V 177 Z', '#fff'],
        ['M 136 140 V 177 C 128 178 128 190 136 190 H 153 V 140 Z', ORANGE],
        ['M 136 177 C 128 178 128 190 136 190 H 153 V 177 Z', '#fff'],
        ['M 78 92 C 100 80 144 80 166 90 C 184 98 184 120 180 140 C 176 152 160 156 148 156 H 90 '
          + 'C 74 154 68 140 66 118 Z', ORANGE],
        ['M 94 156 Q 122 140 150 156 Z', '#fff'],
        ['M 114.1 83.1 C 117 82.9 120 82.8 123 82.7 Q 125 104 117 120 Q 112 102 114.1 83.1 Z', '#374151'],
        ['M 131.9 82.9 C 134.8 83.1 137.7 83.3 140.5 83.6 Q 144 106 137 124 Q 130 104 131.9 82.9 Z', '#374151'],
        ['M 149.6 85 C 152.3 85.6 154.8 86.2 157.2 86.8 Q 162 104 156 120 Q 149 104 149.6 85 Z', '#374151'],
        ['M 72 142 V 175 C 63 176 63 190 72 190 H 95 V 142 C 95 128 72 128 72 142 Z', ORANGE],
        ['M 72 175 C 63 176 63 190 72 190 H 95 V 175 Z', '#fff'],
        ['M 95 150 V 158 Q 86 159 79 154 Q 87 149 95 150 Z', '#374151'],
        ['M 180 140 C 182 152 181 164 181 175 V 190 H 158 C 149 190 149 176 158 175 C 158 164 149 158 149 147 C 149 130 170 128 180 140 Z', ORANGE],
        ['M 158 175 C 149 176 149 190 158 190 H 181 V 175 Z', '#fff'],
        ['M 181.3 152 Q 181.6 156 181.4 161 Q 171 162 164 156 Q 172 151 181.3 152 Z', '#374151'],
        ['M 175.4 97.1 C 176.8 98.9 178 100.8 178.9 102.9 Q 172 109 163 108 Q 168 100 175.4 97.1 Z', '#374151'],
        ['M 182 117 C 182.2 120 182 123.5 181.8 127 Q 172 131 163 127 Q 171 119 182 117 Z', '#374151'],
        ['M 77 190 V 184 M 86 190 V 184 M 163 190 V 184 M 172 190 V 184'],
        [both(C(28, 38, 16), 58), ORANGE],
        [both(C(28, 38, 8.5), 58), PINK],
        ['M 58 28 C 84 28 98 44 99 64 C 106 72 108 82 99 86 C 96 104 78 114 58 114 C 38 114 20 104 17 86 '
          + 'C 8 82 10 72 17 64 C 18 44 32 28 58 28 Z', ORANGE],
        ['M 52 28.3 Q 58 27.7 64 28.3 L 58 48 Z', '#374151'],
        [both('M 37.9 32 C 35.4 33.1 33.2 34.4 31.2 35.9 L 44 50 Z', 58), '#374151'],
        [both('M 15.1 66.5 C 12.7 69.8 11.2 73.3 11 76.5 L 29 76 Z', 58), '#374151'],
        [both('M 18.7 92.1 C 19.9 95 21.4 97.6 23.4 100 L 28 90 Z', 58), '#374151'],
        [both(E(41, 64, 9, 10), 58), '#fff'],
        [both(C(43, 65, 5), 58), K],
        ['M 58 80 C 50 72 33 77 33 90 C 33 103 50 105 58 98 C 66 105 83 103 83 90 C 83 77 66 72 58 80 Z', '#fff'],
        ['M 48 76 Q 58 71 68 76 Q 67 85 58 88 Q 49 85 48 76 Z', PINK],
        ['M 58 88 V 98'],
        [both(C(43, 89, 1.5), 58), K], [both(C(47, 95, 1.5), 58), K],
      ],
    },
    {
      name: 'Parrot', title: 'the parrot', animal: true,
      parts: [
        ['M 126 159 L 142 190 Q 150 196 154 186 L 149 159 Z', GREEN],
        ['M 94 140 L 104 192 Q 111 201 118 193 L 120 140 Z', BLUE],
        ['M 108 140 L 122 196 Q 131 203 136 193 L 136 140 Z', YELLOW],
        ['M 94 12 C 120 8 138 28 141 56 C 146 86 148 124 130 152 C 116 170 88 166 77 144 C 66 120 66 92 71 70 '
          + 'C 62 50 66 18 94 12 Z', RED],
        ['M 78 96 Q 84 102 90 96 M 76 112 Q 82 118 88 112 M 80 128 Q 86 134 92 128'],
        ['M 98 116 C 98 136 112 150 132 162 C 150 154 156 134 150 108 Z', BLUE],
        ['M 118 122 Q 118 142 126 158 M 134 122 Q 140 142 139 158'],
        ['M 96 96 C 93 112 95 124 102 130 Q 110 135 115 127 Q 122 137 130 128 Q 139 135 144 125 Q 152 124 153 112 '
          + 'C 154 102 152 94 149 88 Z', YELLOW],
        ['M 110 66 C 136 60 152 78 153 98 Q 146 109 137 101 Q 130 111 121 102 Q 113 111 106 102 Q 96 106 93 96 '
          + 'C 92 80 98 69 110 66 Z', GREEN],
        ['M 54 60 C 50 74 58 82 72 76 L 76 58 Z', '#374151'],
        ['M 76 32 C 54 26 36 42 38 68 C 39 76 46 75 48 69 C 52 61 62 60 76 62 Z', ORANGE],
        [C(60, 43, 2), K],
        ['M 72 46 C 71 32 88 26 98 35 C 107 45 101 63 86 65 C 76 66 72 58 72 46 Z', '#fff'],
        [eye(85, 44, 2.8), K],
        ['M 80 59 Q 86 61 92 57'],
        ['M 6 154 C 60 148 140 158 194 146 L 196 161 C 140 173 60 164 8 170 Q 2 162 6 154 Z', BROWN],
        ['M 24 162 H 48 M 158 160 L 178 157'],
        ['M 172 150 C 166 132 176 118 190 112 C 198 128 192 146 172 150 Z', GREEN], ['M 173 148 L 186 124'],
        ['M 30 153 C 14 148 6 134 8 118 C 26 122 38 136 30 153 Z', GREEN], ['M 29 151 L 15 128'],
        [E(78, 158, 5.5, 10), YELLOW], [E(94, 159, 5.5, 10), YELLOW],
        [E(108, 160, 5.5, 10), YELLOW], [E(124, 160, 5.5, 10), YELLOW],
      ],
    },
  ];

  // ---------------------------------------------------------------------------
  // Drawing
  // ---------------------------------------------------------------------------

  const INK = '#1f2937';
  const ACCENT = '#8b5cf6';
  const SVGNS = 'http://www.w3.org/2000/svg';
  function mk(tag, attrs, parent) {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // The outline page: no fills (the colour goes under the page), and each
  // part masked by the shapes in front of it, so hidden lines stay hidden.
  function drawOutline(parent, P) {
    const g = mk('g', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
    const defs = mk('defs', {}, g);
    const parts = P.parts;
    const shape = (p) => !!p[1];
    // Mask j hides everything inside the shapes from part j on.
    const masks = {};
    const maskFrom = (j) => {
      if (masks[j]) return masks[j];
      const id = `cm-${j}`;
      const m = mk('mask', { id, maskUnits: 'userSpaceOnUse', x: -60, y: -60, width: 320, height: 320 }, defs);
      mk('rect', { x: -60, y: -60, width: 320, height: 320, fill: '#fff' }, m);
      for (let k = j; k < parts.length; k++) if (shape(parts[k])) mk('path', { d: parts[k][0], fill: '#000' }, m);
      masks[j] = `url(#${id})`;
      return masks[j];
    };
    parts.forEach((p, k) => {
      const a = { d: p[0], fill: p[1] === K ? INK : 'none', stroke: INK };
      const next = parts.findIndex((q, j) => j > k && shape(q));
      if (next > 0) a.mask = maskFrom(next);
      mk('path', a, g);
    });
    return g;
  }

  // Scales the picture to fill the box, keeping its outlines sw thick.
  function fitInto(g, box, sw, pad) {
    let b = { x: 0, y: 0, width: 200, height: 200 };
    try {
      const bb = g.getBBox();
      if (bb.width > 1 && bb.height > 1) b = bb;
    } catch (_) { /* not rendered: use the whole 0..200 box */ }
    const s = Math.min((box.w - 2 * pad) / b.width, (box.h - 2 * pad) / b.height, 5.6);
    const x = box.x + box.w / 2 - (b.x + b.width / 2) * s;
    const y = box.y + box.h / 2 - (b.y + b.height / 2) * s;
    g.setAttribute('transform', `translate(${r1(x)} ${r1(y)}) scale(${Math.round(s * 1000) / 1000})`);
    g.setAttribute('stroke-width', Math.round((sw / s) * 100) / 100);
  }

  // The picture coloured in, back to front. paint(colour) can change a colour.
  function drawColored(parent, P, paint) {
    const g = mk('g', { stroke: INK, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
    for (const p of P.parts) {
      const path = mk('path', { d: p[0], fill: p[1] === K ? INK : p[1] ? paint(p[1]) : 'none' }, g);
      if (p[2]) path.setAttribute('class', p[2]);
    }
    return g;
  }

  // The home tile: the same picture in its own colours.
  function tileSvg(P) {
    const svg = mk('svg', { viewBox: '-6 -6 212 212' });
    drawColored(svg, P, (c) => c);
    if (P.special) mk('text', { x: -10, y: 28, 'font-size': 44 }, svg).textContent = '⭐';
    return svg;
  }

  // The picture to copy, on a card in the top right corner. It only uses colours
  // that are in the crayon box (CRAYONS in js/app.js), or white paper, so that a
  // child can match every part. The card has to stay clear of the outlines: a
  // picture that reaches into the corner sets a smaller `card` size.
  const CARD = { x: 750, y: 54, w: 210, h: 206 };
  const CRAYON = {
    [RED]: '#ef4444', [ORANGE]: '#f97316', [YELLOW]: '#facc15', [GREEN]: '#84cc16', [DKGREEN]: '#16a34a',
    [BLUE]: '#2563eb', [SKY]: '#38bdf8', [PURPLE]: '#8b5cf6', [PINK]: '#f472b6', [BROWN]: '#92400e',
    [GREY]: '#38bdf8', '#374151': '#1f2937', '#78350f': '#92400e', '#e2e8f0': '#fff',
    '#bef264': '#84cc16', '#86efac': '#84cc16', '#fbbf24': '#f8c4a0', '#fef08a': '#f97316',
    '#fca5a5': '#f472b6', '#fb7185': '#ef4444', '#f472b6': '#f8c4a0', // Daisy's cheeks and snout
  };
  function drawCard(svg, P) {
    const w = P.card || CARD.w;
    const box = { x: CARD.x + CARD.w - w, y: CARD.y, w, h: P.card || CARD.h };
    const g = mk('g', { 'data-no-area': '' }, svg);
    mk('rect', {
      x: box.x, y: box.y, width: box.w, height: box.h, rx: 24,
      fill: '#fff', stroke: ACCENT, 'stroke-width': 5, 'data-no-ink': '',
    }, g);
    fitInto(drawColored(g, P, (c) => CRAYON[c] || c), box, 3, 18);
  }

  function buildPage(svg, api, P, n) {
    const { el } = api;
    api.header(svg, 'Coloring');
    const title = `Color ${P.title}!${P.special ? ' ⭐' : ''}`;
    const fs = Math.min(52, Math.floor((CARD.x - 60) / (title.length * 0.56)));
    el('text', { x: 40, y: 118, 'font-size': fs, 'font-weight': 800, fill: INK }, svg).textContent = title;
    const box = { x: 40, y: 150, w: 920, h: 1086 };
    el('rect', { x: box.x, y: box.y, width: box.w, height: box.h, rx: 28, fill: 'none', stroke: '#ddd6fe', 'stroke-width': 5 }, svg);
    fitInto(drawOutline(svg, P), box, 6.5, 70);
    drawCard(svg, P);
    api.pageNumber(svg, n);
  }

  // Animals first, then the rest.
  const all = PICS.map((_, i) => i);
  const ORDER = [...all.filter((i) => PICS[i].animal), ...all.filter((i) => !PICS[i].animal)];

  (window.EXTRA_SETS = window.EXTRA_SETS || []).push({
    id: 'color',
    title: 'Coloring',
    chip: '🎨',
    accent: ACCENT,
    place: 'art',
    subtitle: 'Your crayon stays inside the lines',
    coloring: true,
    count: PICS.length,
    order: ORDER,
    label: (i) => PICS[i].name,
    tile: (i) => tileSvg(PICS[i]),
    build: (svg, i, api) => buildPage(svg, api, PICS[i], ORDER.indexOf(i) + 1),
  });
})();
