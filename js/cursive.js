/*
 * Joined cursive small letters.
 *
 * Same coordinate system as glyphs.js (top 0, middle 50, baseline 100,
 * descender 150), drawn upright and slanted when laid out.
 *
 * Each letter has:
 *   J   where the joining stroke arrives (start of the letter's own body)
 *   Jc  control point the joining stroke uses to arrive at J
 *   body the letter's main stroke, starting at J; its last point is the exit
 *   ed  exit direction (default: along the baseline to the right)
 *   high true when the letter exits from the middle line (b, o, v, w)
 *   extras strokes added after the word: i/j dots, t/x crosses
 */
(function () {
  const RAD = Math.PI / 180;
  const SLANT = Math.tan(9 * RAD);
  const LEAD = 16; // lead-in length before the first letter
  const GAP = 14; // room for the joining stroke between letters

  function B() {
    const c = [];
    const api = {
      M(x, y) { c.push(['M', x, y]); return api; },
      L(x, y) { c.push(['L', x, y]); return api; },
      C(x1, y1, x2, y2, x, y) { c.push(['C', x1, y1, x2, y2, x, y]); return api; },
      // Elliptical arc as cubic curves; current point must be at angle a0.
      arc(ox, oy, rx, ry, a0, a1) {
        const n = Math.ceil(Math.abs(a1 - a0) / 90);
        const step = (a1 - a0) / n;
        for (let i = 0; i < n; i++) {
          const t0 = (a0 + i * step) * RAD;
          const t1 = (a0 + (i + 1) * step) * RAD;
          const k = 4 / 3 * Math.tan((t1 - t0) / 4);
          const x0 = ox + rx * Math.cos(t0), y0 = oy + ry * Math.sin(t0);
          const x3 = ox + rx * Math.cos(t1), y3 = oy + ry * Math.sin(t1);
          c.push(['C',
            x0 - k * rx * Math.sin(t0), y0 + k * ry * Math.cos(t0),
            x3 + k * rx * Math.sin(t1), y3 - k * ry * Math.cos(t1),
            x3, y3]);
        }
        return api;
      },
      cmds: c,
    };
    return api;
  }

  const pts = (cmds) => cmds.flatMap((c) => {
    const out = [];
    for (let i = 1; i < c.length; i += 2) out.push([c[i], c[i + 1]]);
    return out;
  });

  function def(J, Jc, body, o = {}) {
    const cmds = body.cmds;
    const last = cmds[cmds.length - 1];
    return {
      J, Jc,
      body: cmds,
      E: [last[last.length - 2], last[last.length - 1]],
      ed: o.ed || [1, 0],
      high: !!o.high,
      extras: (o.extras || []).map((b) => b.cmds),
      L: Math.min(...pts(cmds).map((p) => p[0])),
    };
  }

  const dot = (x, y) => B().M(x, y).L(x, y + 0.01);

  // Shared pieces
  const OVAL_J = [30, 53.4];
  const OVAL_JC = [8, 42];
  const oval = () => B().M(...OVAL_J).arc(22, 75, 15, 25, -60, -420);
  const loopUp = () => B().M(12, 62).C(18, 40, 24, 16, 22, 7).C(20, -2, 8, -1, 8, 14);
  const hump = (b, x0, x1) => b.C(x0, 72, x0 + 4, 52, (x0 + x1) / 2, 52)
    .C(x1 - 4, 52, x1, 62, x1, 72);
  const foot = (b, x) => b.L(x, 92).C(x, 97, x + 4, 100, x + 10, 100);

  const G = {};

  G.a = def(OVAL_J, OVAL_JC, foot(oval().L(37, 50), 37));
  G.c = def(OVAL_J, OVAL_JC, B().M(...OVAL_J).arc(22, 75, 15, 25, -60, -270).C(28, 100, 34, 100, 40, 100));
  G.d = def(OVAL_J, OVAL_JC, foot(oval().L(37, 0), 37));
  G.g = def(OVAL_J, OVAL_JC,
    oval().L(37, 50).L(37, 132).C(37, 154, 13, 154, 12, 140).C(11, 126, 30, 110, 46, 100),
    { ed: [1, -0.7] });
  G.q = def(OVAL_J, OVAL_JC,
    oval().L(37, 50).L(37, 140).C(37, 150, 46, 150, 48, 138).C(50, 124, 48, 108, 60, 100),
    { ed: [1, -0.6] });
  G.o = def(OVAL_J, OVAL_JC,
    oval().C(34, 50, 40, 52, 46, 52), { high: true });

  G.e = def([10, 82], [2, 88],
    B().M(10, 82).C(24, 78, 34, 68, 32, 58).C(30, 49, 18, 50, 13, 57)
      .C(5, 68, 6, 92, 16, 98).C(23, 102, 32, 100, 40, 100));

  G.i = def([12, 50], [5, 76], foot(B().M(12, 50), 12), { extras: [dot(12, 30)] });
  G.t = def([12, 18], [6, 64], foot(B().M(12, 18), 12), { extras: [B().M(1, 47).L(25, 47)] });
  G.u = def([10, 50], [4, 76],
    foot(B().M(10, 50).L(10, 86).C(10, 96, 16, 100, 23, 100).C(31, 100, 36, 93, 36, 84).L(36, 50), 36));
  G.w = def([10, 50], [4, 76],
    B().M(10, 50).L(10, 86).C(10, 96, 16, 100, 22, 100).C(30, 100, 34, 92, 34, 82).L(34, 50)
      .L(34, 86).C(34, 96, 40, 100, 46, 100).C(54, 100, 58, 92, 58, 82).L(58, 52)
      .C(61, 58, 66, 56, 72, 52), { high: true });
  G.j = def([14, 50], [6, 76],
    B().M(14, 50).L(14, 134).C(14, 153, -2, 153, -1, 141).C(0, 127, 16, 111, 30, 100),
    { ed: [1, -0.7], extras: [dot(14, 30)] });

  G.n = def([8, 52], [0, 58],
    foot(hump(B().M(8, 52).C(11, 52, 12, 56, 12, 62).L(12, 100), 12, 40), 40));
  G.m = def([8, 52], [0, 58],
    foot(hump(hump(B().M(8, 52).C(11, 52, 12, 56, 12, 62).L(12, 100), 12, 34).L(34, 100), 34, 56), 56));
  G.v = def([8, 52], [0, 58],
    B().M(8, 52).C(13, 52, 15, 60, 17, 72).C(19, 86, 19, 100, 25, 100)
      .C(33, 100, 36, 72, 36, 52).C(39, 57, 43, 56, 48, 52), { high: true });
  G.x = def([8, 52], [0, 58],
    B().M(8, 52).C(14, 50, 18, 56, 20, 66).L(24, 90).C(26, 98, 30, 100, 38, 100),
    { extras: [B().M(33, 52).L(11, 100)] });
  G.y = def([8, 52], [0, 58],
    B().M(8, 52).C(11, 52, 12, 56, 12, 62).L(12, 86).C(12, 96, 18, 100, 24, 100)
      .C(32, 100, 36, 92, 36, 84).L(36, 50).L(36, 134).C(36, 153, 14, 153, 14, 141)
      .C(14, 127, 30, 111, 44, 100), { ed: [1, -0.7] });
  G.z = def([8, 52], [0, 58],
    B().M(8, 52).C(16, 46, 30, 48, 28, 60).C(26, 70, 16, 78, 10, 84)
      .C(22, 80, 34, 88, 34, 106).C(34, 126, 26, 150, 15, 147).C(4, 144, 14, 118, 28, 108)
      .C(34, 103, 39, 100, 46, 100));

  G.r = def([10, 48], [4, 70],
    B().M(10, 48).C(12, 56, 17, 58, 25, 54).L(25, 92).C(25, 97, 29, 100, 35, 100));
  G.s = def([12, 48], [4, 72],
    B().M(12, 48).C(26, 62, 32, 74, 29, 87).C(26, 100, 10, 102, 8, 92)
      .C(14, 98, 24, 100, 34, 100));
  G.p = def([10, 46], [4, 70],
    B().M(10, 46).L(10, 148).L(10, 78).C(10, 58, 26, 50, 32, 62).C(37, 72, 33, 98, 20, 100)
      .C(16, 100, 12, 98, 10, 96).C(18, 99, 28, 100, 38, 100));

  G.l = def([12, 62], [4, 84], foot(loopUp(), 8));
  G.b = def([12, 62], [4, 84],
    loopUp().L(8, 94).C(12, 101, 26, 101, 30, 86).C(33, 72, 26, 60, 18, 62)
      .C(24, 58, 30, 54, 40, 54), { high: true });
  G.h = def([12, 62], [4, 84], foot(hump(loopUp().L(8, 100), 8, 36), 36));
  G.k = def([12, 62], [4, 84],
    loopUp().L(8, 100).C(8, 72, 16, 54, 26, 54).C(36, 54, 35, 72, 16, 75)
      .C(26, 77, 30, 96, 36, 100).L(42, 100));
  G.f = def([12, 62], [4, 84],
    loopUp().L(8, 138).C(8, 152, 20, 150, 20, 136).C(20, 120, 12, 104, 8, 100)
      .C(16, 100, 22, 100, 30, 99));

  // ---------------------------------------------------------------------------
  // Layout: joins letters into strokes, then slants and serialises them.
  // ---------------------------------------------------------------------------

  function shift(cmds, ox) {
    return cmds.map((c) => c.map((v, i) => (i === 0 ? v : i % 2 ? v + ox : v)));
  }

  function layout(str) {
    const strokes = [];
    const extras = [];
    let run = null; // current joined stroke
    let prev = null; // { g, E }
    let cursor = 0;

    function endRun() {
      if (!run) return;
      const [ex, ey] = prev.E;
      const ed = prev.g.ed;
      if (prev.g.high) run.push(['C', ex + 4, ey, ex + 8, ey, ex + 12, ey + 2]);
      else if (ed[1] !== 0) run.push(['L', ex + ed[0] * 9, ey + ed[1] * 9]);
      else run.push(['C', ex + 5, ey, ex + 10, ey - 2, ex + 15, ey - 10]);
      cursor = ex + 16;
      strokes.push(run);
      run = null;
      prev = null;
    }

    for (const ch of str) {
      const g = G[ch];
      if (!g) {
        endRun();
        if (ch === '-') strokes.push([['M', cursor + 4, 75], ['L', cursor + 22, 75]]);
        cursor += ch === '.' ? 10 : 26;
        continue;
      }
      let ox;
      if (!prev) {
        ox = cursor + LEAD - g.L;
        const sx = ox + g.L - LEAD;
        run = [['M', sx, 100], ['C', sx + LEAD * 0.5, 100, ox + g.Jc[0], g.Jc[1], ox + g.J[0], g.J[1]]];
      } else {
        const [ex, ey] = prev.E;
        ox = ex + GAP - g.L;
        const jx = ox + g.J[0];
        const jy = g.J[1];
        const k = Math.max(6, (jx - ex) * 0.5);
        const jc = prev.g.high ? [jx - 10, jy] : [ox + g.Jc[0], g.Jc[1]];
        run.push(['C', ex + prev.g.ed[0] * k, ey + prev.g.ed[1] * k, jc[0], jc[1], jx, jy]);
      }
      run.push(...shift(g.body.slice(1), ox));
      for (const e of g.extras) extras.push(shift(e, ox));
      prev = { g, E: [ox + g.E[0], g.E[1]] };
    }
    endRun();

    // Slant around the baseline and find the extent.
    const all = [...strokes, ...extras];
    let min = Infinity;
    let max = -Infinity;
    const slanted = all.map((cmds) => cmds.map((c) => {
      const out = [c[0]];
      for (let i = 1; i < c.length; i += 2) {
        const x = c[i] + (100 - c[i + 1]) * SLANT;
        min = Math.min(min, x);
        max = Math.max(max, x);
        out.push(x, c[i + 1]);
      }
      return out;
    }));
    const f = (n) => +n.toFixed(2);
    const items = slanted.map((cmds, i) => ({
      d: cmds.map((c) => c[0] + c.slice(1).map((v, j) => f(j % 2 ? v : v - min)).join(' ')).join(' '),
      n: i + 1,
    }));
    return { items, w: max - min };
  }

  window.CURSIVE = G;
  window.cursiveLayout = layout;
})();
