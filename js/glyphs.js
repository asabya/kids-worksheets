/*
 * Single-stroke "ball and stick" manuscript letters, drawn the way children
 * are taught to print them. Each glyph is a list of strokes in writing order.
 *
 * Coordinate system (glyph units, y grows downward):
 *   y = 0    top line (capital height / ascender)
 *   y = 50   dashed middle line (x-height)
 *   y = 100  baseline
 *   y = 150  descender line
 *
 * Digits (English and Bengali) sit between the top line and the baseline.
 */
(function () {
  const RAD = Math.PI / 180;
  const f = (n) => +n.toFixed(2);

  // Tiny path builder. Angles are in degrees, screen convention:
  // 0 = right, 90 = down. a1 < a0 draws counter-clockwise on screen.
  function P() {
    const d = [];
    const api = {
      M(x, y) { d.push(`M${f(x)} ${f(y)}`); return api; },
      L(x, y) { d.push(`L${f(x)} ${f(y)}`); return api; },
      // Arc around (cx, cy); the current point must already be at angle a0.
      A(cx, cy, rx, ry, a0, a1) {
        const dir = a1 > a0 ? 1 : -1;
        const sweep = a1 > a0 ? 1 : 0;
        let a = a0;
        while (a !== a1) {
          const next = Math.abs(a1 - a) > 170 ? a + dir * 170 : a1;
          d.push(`A${f(rx)} ${f(ry)} 0 0 ${sweep} ${f(cx + rx * Math.cos(next * RAD))} ${f(cy + ry * Math.sin(next * RAD))}`);
          a = next;
        }
        return api;
      },
      // Move to the point at angle a0, then arc.
      MA(cx, cy, rx, ry, a0, a1) {
        api.M(cx + rx * Math.cos(a0 * RAD), cy + ry * Math.sin(a0 * RAD));
        return api.A(cx, cy, rx, ry, a0, a1);
      },
      toString() { return d.join(' '); },
    };
    return api;
  }

  const line = (...pts) => {
    const p = P().M(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) p.L(pts[i], pts[i + 1]);
    return p;
  };
  const dot = (x, y) => P().M(x, y).L(x, y + 0.01);
  const g = (w, ...strokes) => ({ w, s: strokes.map(String) });
  // Moves a raw path of absolute x y pairs (M, L, C only) right by dx.
  const sh = (dx, d) => {
    let i = 0;
    return d.replace(/-?\d+(\.\d+)?/g, (n) => (i++ % 2 ? n : String(f(+n + dx))));
  };

  const G = {
    // ---------- Capital letters ----------
    A: g(80, line(40, 0, 0, 100), line(40, 0, 80, 100), line(15, 62, 65, 62)),
    B: g(62, line(0, 0, 0, 100),
      P().M(0, 0).L(32, 0).A(32, 25, 25, 25, -90, 90).L(0, 50)
        .L(36, 50).A(36, 75, 26, 25, -90, 90).L(0, 100)),
    C: g(82, P().MA(45, 50, 45, 50, -40, -320)),
    D: g(75, line(0, 0, 0, 100), P().M(0, 0).L(30, 0).A(30, 50, 45, 50, -90, 90).L(0, 100)),
    E: g(60, line(0, 0, 0, 100), line(0, 0, 60, 0), line(0, 50, 48, 50), line(0, 100, 60, 100)),
    F: g(58, line(0, 0, 0, 100), line(0, 0, 58, 0), line(0, 50, 46, 50)),
    G: g(90, P().MA(45, 50, 45, 50, -40, -350), line(55, 58.68, 89.32, 58.68)),
    H: g(70, line(0, 0, 0, 100), line(70, 0, 70, 100), line(0, 50, 70, 50)),
    I: g(40, line(20, 0, 20, 100), line(0, 0, 40, 0), line(0, 100, 40, 100)),
    J: g(48, P().M(45, 0).L(45, 75).A(22.5, 75, 22.5, 25, 0, 165)),
    K: g(65, line(0, 0, 0, 100), line(65, 0, 0, 55), line(22, 40, 65, 100)),
    L: g(55, line(0, 0, 0, 100, 55, 100)),
    M: g(85, line(0, 0, 0, 100), line(0, 0, 42.5, 70, 85, 0, 85, 100)),
    N: g(70, line(0, 0, 0, 100), line(0, 0, 70, 100), line(70, 100, 70, 0)),
    O: g(90, P().MA(45, 50, 45, 50, -90, -450)),
    P: g(57, line(0, 0, 0, 100), P().M(0, 0).L(32, 0).A(32, 25, 25, 25, -90, 90).L(0, 50)),
    Q: g(90, P().MA(45, 50, 45, 50, -90, -450), line(55, 70, 90, 105)),
    R: g(60, line(0, 0, 0, 100), P().M(0, 0).L(32, 0).A(32, 25, 25, 25, -90, 90).L(0, 50), line(28, 50, 60, 100)),
    S: g(64, P().MA(32, 25, 28, 25, -20, -270).A(32, 75, 32, 25, -90, 160)),
    T: g(70, line(35, 0, 35, 100), line(0, 0, 70, 0)),
    U: g(70, P().M(0, 0).L(0, 65).A(35, 65, 35, 35, 180, 0).L(70, 0)),
    V: g(80, line(0, 0, 40, 100, 80, 0)),
    W: g(110, line(0, 0, 27.5, 100, 55, 0, 82.5, 100, 110, 0)),
    X: g(70, line(0, 0, 70, 100), line(70, 0, 0, 100)),
    Y: g(70, line(0, 0, 35, 50), line(70, 0, 35, 50, 35, 100)),
    Z: g(70, line(0, 0, 70, 0, 0, 100, 70, 100)),

    // ---------- Small letters ----------
    // Shaped like Quicksand (SIL Open Font License): round, slightly tall
    // bowls, narrow arches that leave the stem high, a hooked f and t, and
    // g, j, y tails that curl back to the left. Ascenders and descenders
    // stretch to the top line and the descender line of the writing rows.
    a: g(44, P().MA(22, 75, 22, 25, -30, -390), line(44, 50, 44, 100)),
    b: g(44, line(0, 0, 0, 100), P().MA(22, 75, 22, 25, 180, 540)),
    c: g(40, P().MA(23, 75, 23, 25, -45, -315)),
    d: g(44, P().MA(22, 75, 22, 25, -30, -390), line(44, 0, 44, 100)),
    e: g(45, P().M(0, 75).L(45, 75).A(22.5, 75, 22.5, 25, 0, -315)),
    f: g(28, P().MA(22, 17, 11, 17, -55, -180).L(11, 100), line(0, 50, 27, 50)),
    g: g(44, P().MA(22, 75, 22, 25, -30, -390),
      P().M(44, 50).L(44, 128).A(22, 128, 22, 22, 0, 150)),
    h: g(38, line(0, 0, 0, 100), P().M(0, 72).A(19, 72, 19, 22, 180, 360).L(38, 100)),
    i: g(10, line(5, 50, 5, 100), dot(5, 28)),
    j: g(18, P().M(18, 50).L(18, 130).A(6, 130, 12, 20, 0, 115), dot(18, 28)),
    k: g(37, line(0, 0, 0, 100), line(37, 50, 0, 74), line(11, 67, 37, 100)),
    l: g(10, line(5, 0, 5, 100)),
    m: g(72, line(0, 50, 0, 100),
      P().M(0, 72).A(18, 72, 18, 22, 180, 360).L(36, 100),
      P().M(36, 72).A(54, 72, 18, 22, 180, 360).L(72, 100)),
    n: g(38, line(0, 50, 0, 100), P().M(0, 72).A(19, 72, 19, 22, 180, 360).L(38, 100)),
    o: g(47, P().MA(23.5, 75, 23.5, 25, -90, -450)),
    p: g(44, line(0, 50, 0, 150), P().MA(22, 75, 22, 25, 180, 540)),
    q: g(44, P().MA(22, 75, 22, 25, -30, -390), line(44, 50, 44, 150)),
    r: g(26, line(0, 50, 0, 100), P().M(0, 72).A(17, 72, 17, 22, 180, 300)),
    s: g(34, P().MA(17, 62.5, 15, 12.5, -20, -270).A(17, 87.5, 17, 12.5, -90, 160)),
    t: g(25, P().M(11, 18).L(11, 90).A(20, 90, 9, 10, 180, 90).L(25, 100), line(0, 50, 25, 50)),
    u: g(38, P().M(0, 50).L(0, 78).A(19, 78, 19, 22, 180, 0).L(38, 50), line(38, 50, 38, 100)),
    v: g(42, line(0, 50, 21, 100, 42, 50)),
    w: g(66, line(0, 50, 16.5, 100, 33, 50, 49.5, 100, 66, 50)),
    x: g(38, line(0, 50, 38, 100), line(38, 50, 0, 100)),
    y: g(38, P().M(0, 50).L(0, 78).A(19, 78, 19, 22, 180, 0).L(38, 50),
      P().M(38, 50).L(38, 128).A(19, 128, 19, 22, 0, 150)),
    z: g(36, line(0, 50, 36, 50, 0, 100, 36, 100)),

    // ---------- English digits ----------
    0: g(60, P().MA(30, 50, 30, 50, -90, -450)),
    1: g(32, line(6, 18, 26, 0, 26, 100)),
    2: g(62, P().MA(30, 28, 30, 28, 200, 390).L(0, 100).L(62, 100)),
    3: g(60, P().MA(30, 25, 28, 25, -160, 90).A(30, 75, 30, 25, -90, 160)),
    4: g(66, line(44, 0, 0, 66, 66, 66), line(48, 26, 48, 100)),
    5: g(60, P().M(6, 0).L(7.7, 49.9).A(30, 70, 30, 30, -138, 150), line(6, 0, 56, 0)),
    6: g(60, P().MA(30, 50, 30, 50, -60, -180).L(0, 70).A(30, 70, 30, 30, 180, -180)),
    7: g(62, line(0, 0, 62, 0, 20, 100)),
    8: g(60, P().MA(30, 25, 26, 25, -30, -270).A(30, 75, 30, 25, -90, 270).A(30, 25, 26, 25, 90, -30)),
    9: g(56, P().MA(28, 28, 28, 28, 0, -360).L(56, 100)),

    // ---------- Bengali digits (centre lines traced from a monoline face) ----------
    '০': g(76, P().MA(38, 50, 38, 50, -90, -450)),
    '১': g(62, sh(1, 'M10 0 C8 14 18 24 30 32 C45 42 59 52 59 72 C59 90 46 100 30 100 C12 100 0 92 0 80 C0 73 3 68 7 64')),
    '২': g(62, sh(2, 'M10 0 C8 14 20 22 32 30 C44 37 52 44 52 52 C52 64 40 70 24 70 C14 70 6 68 -2 65 L58 100')),
    '৩': g(108, sh(0, 'M62 50 C54 44 51 36 51 27 C51 12 62 1 76 1 C96 1 108 22 108 48 C108 80 88 100 60 100 C25 100 10 80 6 50 C4 30 2 15 0 2')),
    '৪': g(60, sh(1, 'M28 44 C14 37 1 32 1 20 C1 8 14 0 28 0 C43 0 55 8 55 20 C55 32 42 37 28 44 C14 51 -1 62 -1 76 C-1 92 13 101 29 101 C45 101 57 92 57 76 C57 62 42 51 28 44')),
    '৫': g(84, sh(1, 'M46 0 C20 8 0 28 0 52 C0 82 25 98 52 100 C62 101 70 100 75 99 C62 88 54 78 54 64 C54 52 66 42 80 37 C62 32 48 26 47 12 C46 6 46 3 46 0')),
    '৬': g(96, sh(1, 'M13 7 C18 2 24 0 29 0 C38 0 43 6 43 16 L43 42 C43 52 48 57 58 57 C70 57 80 46 86 36 C92 46 94 56 94 64 C94 86 76 100 54 100 C25 100 4 80 0 42')),
    '৭': g(86, sh(1, 'M55 48 C45 56 36 60 26 60 C10 60 0 50 0 36 C0 14 14 0 32 0 C46 0 55 8 55 22 L55 86 C55 96 62 101 70 101 C76 101 81 98 84 94')),
    '৮': g(117, sh(4, 'M-3 5 C2 2 6 0 11 0 C20 0 26 6 26 16 L26 76 C26 92 34 101 46 101 C66 101 80 84 80 66 C80 50 70 40 54 40 C42 40 32 46 26 52'),
      sh(4, 'M76 46 C84 44 100 46 108 42 C113 39 113 30 113 22')),
    '৯': g(84, sh(2, 'M5 0 C4 12 14 18 30 25 C55 36 80 46 80 68 C80 88 66 100 47 100 C49 90 50 80 49 70 C48 56 38 52 24 52 C8 52 -2 64 -2 78 C-2 90 3 97 10 101')),

    // ---------- Punctuation ----------
    '-': g(25, line(0, 75, 25, 75)),
    '.': g(6, dot(3, 98)),
    ' ': g(30),
  };

  window.GLYPHS = G;
  window.GLYPH_GAP = 18; // space between letters, in glyph units
})();
