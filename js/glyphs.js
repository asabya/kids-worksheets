/*
 * Single-stroke "ball and stick" manuscript letters, drawn the way children
 * are taught to print them. Each glyph is a list of strokes in writing order.
 *
 * Coordinate system (glyph units, y grows downward):
 *   y = 0    top line (capital height / ascender)
 *   y = 50   dashed middle line (x-height)
 *   y = 100  baseline
 *   y = 150  descender line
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
    a: g(50, P().MA(25, 75, 25, 25, -30, -390), line(50, 50, 50, 100)),
    b: g(50, line(0, 0, 0, 100), P().MA(25, 75, 25, 25, 180, 540)),
    c: g(48, P().MA(25, 75, 25, 25, -40, -320)),
    d: g(50, P().MA(25, 75, 25, 25, -30, -390), line(50, 0, 50, 100)),
    e: g(50, P().M(0, 75).L(50, 75).A(25, 75, 25, 25, 0, -320)),
    f: g(45, P().MA(30, 20, 15, 15, -20, -180).L(15, 100), line(0, 50, 35, 50)),
    g: g(50, P().MA(25, 75, 25, 25, -30, -390), P().M(50, 50).L(50, 125).A(25, 125, 25, 25, 0, 160)),
    h: g(50, line(0, 0, 0, 100), P().M(0, 75).A(25, 75, 25, 25, 180, 360).L(50, 100)),
    i: g(10, line(5, 50, 5, 100), dot(5, 28)),
    j: g(40, P().M(35, 50).L(35, 125).A(17, 125, 18, 25, 0, 160), dot(35, 28)),
    k: g(45, line(0, 0, 0, 100), line(45, 50, 0, 78, 45, 100)),
    l: g(10, line(5, 0, 5, 100)),
    m: g(70, line(0, 50, 0, 100),
      P().M(0, 75).A(17.5, 75, 17.5, 25, 180, 360).L(35, 100),
      P().M(35, 75).A(52.5, 75, 17.5, 25, 180, 360).L(70, 100)),
    n: g(50, line(0, 50, 0, 100), P().M(0, 75).A(25, 75, 25, 25, 180, 360).L(50, 100)),
    o: g(50, P().MA(25, 75, 25, 25, -90, -450)),
    p: g(50, line(0, 50, 0, 150), P().MA(25, 75, 25, 25, 180, 540)),
    q: g(50, P().MA(25, 75, 25, 25, -30, -390), line(50, 50, 50, 150)),
    r: g(36, line(0, 50, 0, 100), P().M(0, 75).A(22, 75, 22, 25, 180, 300)),
    s: g(40, P().MA(20, 62.5, 18, 12.5, -20, -270).A(20, 87.5, 20, 12.5, -90, 160)),
    t: g(32, line(15, 15, 15, 100), line(0, 50, 32, 50)),
    u: g(50, P().M(0, 50).L(0, 75).A(25, 75, 25, 25, 180, 0).L(50, 50), line(50, 50, 50, 100)),
    v: g(50, line(0, 50, 25, 100, 50, 50)),
    w: g(70, line(0, 50, 17.5, 100, 35, 50, 52.5, 100, 70, 50)),
    x: g(45, line(0, 50, 45, 100), line(45, 50, 0, 100)),
    y: g(50, line(0, 50, 25, 100), line(50, 50, 0, 150)),
    z: g(45, line(0, 50, 45, 50, 0, 100, 45, 100)),

    // ---------- Punctuation ----------
    '-': g(25, line(0, 75, 25, 75)),
    '.': g(6, dot(3, 98)),
    ' ': g(30),
  };

  window.GLYPHS = G;
  window.GLYPH_GAP = 18; // space between letters, in glyph units
})();
