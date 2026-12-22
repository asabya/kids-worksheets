// "Show me": writes the model letter or number of a page stroke by stroke,
// with a pencil at the tip. js/app.js gives the page's `demo`:
//   paths: strokes in writing order, as drawText returns them, or
//   marks: [{ el, X, Y, dx, dy, dot }] for the Bengali letters. Their data has
//     only where each stroke starts and which way it goes, so the pencil shows
//     just that, one numbered stroke after another.
//   width: how wide to write, if not as wide as the model.
// The pencil is drawn in `parent`, whose units are the demo's units.
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const COLOR = '#ff4f9e';
  const SPEED = 230; // page units a second: slow enough to follow
  const REST = 320; // ms between strokes
  const FIRST_STEPS = 58; // page units the pencil goes for a Bengali stroke

  let stopNow = null;
  function stop() { if (stopNow) stopNow(); }

  function play(parent, demo, onEnd) {
    stop();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const added = [];
    const faded = (demo.paths || demo.marks).map((p) => p.el);
    let frame = 0;
    let timer = 0;
    const end = () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      added.forEach((e) => e.remove());
      faded.forEach((e) => { e.style.opacity = ''; });
      stopNow = null;
      onEnd();
    };
    stopNow = end;

    const pencil = document.createElementNS(NS, 'text');
    pencil.textContent = '✏️';
    pencil.setAttribute('font-size', 60);
    pencil.setAttribute('visibility', 'hidden');
    const point = (x, y) => {
      pencil.setAttribute('x', x - 5);
      pencil.setAttribute('y', y - 2);
      if (!still) pencil.setAttribute('visibility', 'visible');
    };

    const steps = demo.paths ? demo.paths.map((p) => {
      const line = p.el.cloneNode();
      const len = p.el.getTotalLength();
      line.style.stroke = COLOR;
      if (demo.width) line.style.strokeWidth = demo.width;
      line.style.strokeDasharray = `${len + 1} ${len + 1}`;
      line.style.strokeDashoffset = len + 1;
      line.style.visibility = 'hidden';
      p.el.parentNode.appendChild(line);
      added.push(line);
      return {
        ms: Math.max(260, len * p.s / SPEED * 1000),
        at(t) {
          const q = p.el.getPointAtLength(len * t);
          line.style.visibility = 'visible';
          line.style.strokeDashoffset = (len + 1) * (1 - t);
          point(p.x + (p.ox + q.x) * p.s, p.y + q.y * p.s);
        },
      };
    }) : demo.marks.map((m) => ({
      ms: m.dot ? 300 : 650,
      at(t) {
        m.el.style.opacity = 1;
        const d = m.dot ? 0 : FIRST_STEPS * t;
        point(m.X + m.dx * d, m.Y + m.dy * d);
      },
    }));
    faded.forEach((e) => { e.style.opacity = demo.paths ? 0.18 : 0; });
    parent.appendChild(pencil);
    added.push(pencil);

    const run = (n) => {
      if (n === steps.length) { timer = setTimeout(end, 900); return; }
      const s = steps[n];
      if (still) { s.at(1); timer = setTimeout(() => run(n + 1), 800); return; }
      let t0 = null;
      const tick = (now) => {
        if (t0 == null) t0 = now;
        const t = Math.min(1, (now - t0) / s.ms);
        s.at(t);
        if (t < 1) frame = requestAnimationFrame(tick);
        else timer = setTimeout(() => run(n + 1), REST);
      };
      frame = requestAnimationFrame(tick);
    };
    run(0);
  }

  window.SHOW_ME = { play, stop };
})();
