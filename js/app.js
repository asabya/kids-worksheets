(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Config
  // ---------------------------------------------------------------------------

  // Views counter. hits.sh counts one hit each time the badge image loads.
  // Set to '' to turn the counter off, or point it at another badge service.
  const COUNTER = (pageId) =>
    `https://hits.sh/${pageId}.svg?label=views&color=f59e0b&labelColor=6366f1&style=flat-square`;

  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const WORDS = {
    A: ['apple', '🍎'], B: ['ball', '⚽'], C: ['cat', '🐱'], D: ['dog', '🐶'],
    E: ['egg', '🥚'], F: ['fish', '🐟'], G: ['grapes', '🍇'], H: ['hat', '🎩'],
    I: ['ice cream', '🍦'], J: ['juice', '🧃'], K: ['kite', '🪁'], L: ['lion', '🦁'],
    M: ['moon', '🌙'], N: ['nest', '🪺'], O: ['owl', '🦉'], P: ['pig', '🐷'],
    Q: ['queen', '👸'], R: ['rainbow', '🌈'], S: ['sun', '☀️'], T: ['tree', '🌳'],
    U: ['umbrella', '☂️'], V: ['van', '🚐'], W: ['whale', '🐳'], X: ['x-ray', '🩻'],
    Y: ['yo-yo', '🪀'], Z: ['zebra', '🦓'],
  };
  const MODES = {
    upper: { title: 'Capital Letters', short: 'ABC' },
    lower: { title: 'Cursive Letters', short: 'abc' },
  };

  // Worksheet page in its own units (portrait, roughly the iPad's 3:4 shape).
  const PW = 1000;
  const PH = 1333;
  const ROW_SCALE = 0.72; // glyph units -> page units inside writing rows
  const ROW_H = 14 + 150 * ROW_SCALE; // 122
  const ROW_GAP = 16;
  const ROW_X = 40;
  const ROW_W = 920;
  const MODEL_SCALE = 0.8;

  const INK_COLORS = ['#1f2937', '#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c'];

  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s) => document.querySelector(s);

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // ---------------------------------------------------------------------------
  // Storage
  // ---------------------------------------------------------------------------

  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem('kw1:' + key);
        return v == null ? fallback : JSON.parse(v);
      } catch (_) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem('kw1:' + key, JSON.stringify(value)); } catch (_) { /* full or private */ }
    },
    remove(key) {
      try { localStorage.removeItem('kw1:' + key); } catch (_) { /* ignore */ }
    },
  };
  const sheetKey = (mode, i) => `ink:${mode}:${i}`;
  const doneSet = () => new Set(store.get('done', []));
  function setDone(id, on) {
    const s = doneSet();
    on ? s.add(id) : s.delete(id);
    store.set('done', [...s]);
  }

  // ---------------------------------------------------------------------------
  // Text drawn with the stroke font
  // ---------------------------------------------------------------------------

  // Small letters (any all-lowercase text) are written in joined cursive;
  // capitals use the print letters.
  const isCursive = (str) => /[a-z]/.test(str) && !/[A-Z]/.test(str);

  // Lays `str` out as strokes: [{ d, ox, n }] plus the total width.
  function layoutText(str) {
    if (isCursive(str)) {
      const c = cursiveLayout(str);
      return { items: c.items.map((it) => ({ d: it.d, ox: 0, n: it.n })), w: c.w };
    }
    const items = [];
    const chars = [...str];
    let cx = 0;
    chars.forEach((ch, i) => {
      const gl = GLYPHS[ch] || GLYPHS[' '];
      gl.s.forEach((d, n) => items.push({ d, ox: cx, n: n + 1 }));
      cx += gl.w + (i < chars.length - 1 ? GLYPH_GAP : 0);
    });
    return { items, w: cx };
  }

  const textWidth = (str) => layoutText(str).w;

  // Draws `str` with its top line at (x, y). Returns the stroke <path>s.
  function drawText(parent, str, x, y, s, o) {
    const attrs = {
      transform: `translate(${x} ${y}) scale(${s})`,
      fill: 'none',
      stroke: o.color,
      'stroke-width': o.sw / s,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    };
    if (o.dotted) attrs['stroke-dasharray'] = `0.01 ${o.dotGap / s}`;
    const grp = el('g', attrs, parent);
    return layoutText(str).items.map((it) => {
      const p = el('path', { d: it.d, transform: `translate(${it.ox} 0)` }, grp);
      return { el: p, ox: it.ox, n: it.n, x, y, s };
    });
  }

  // Numbered green start badges showing stroke order (needs paths in the DOM).
  function strokeOrder(parent, paths) {
    const grp = el('g', { class: 'order' }, parent);
    for (const p of paths) {
      const len = p.el.getTotalLength();
      const a = p.el.getPointAtLength(0);
      const b = p.el.getPointAtLength(Math.min(8, len));
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const m = Math.hypot(dx, dy);
      if (m < 0.001) { dx = 0; dy = 1; } else { dx /= m; dy /= m; }
      const X = p.x + (p.ox + a.x) * p.s;
      const Y = p.y + a.y * p.s;
      // Badge sits just before the start point, an arrowhead just after it.
      const bx = X - dx * 24;
      const by = Y - dy * 24;
      el('circle', { cx: X, cy: Y, r: 6, fill: '#16a34a' }, grp);
      const ang = Math.atan2(dy, dx) * 180 / Math.PI;
      el('path', {
        d: 'M-7 -7 L5 0 L-7 7',
        transform: `translate(${X + dx * 22} ${Y + dy * 22}) rotate(${ang})`,
        fill: 'none', stroke: '#16a34a', 'stroke-width': 3.5,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      }, grp);
      el('circle', { cx: bx, cy: by, r: 13, fill: '#16a34a' }, grp);
      const t = el('text', {
        x: bx, y: by + 6, 'text-anchor': 'middle',
        'font-size': 17, 'font-weight': 700, fill: '#fff',
      }, grp);
      t.textContent = p.n;
    }
  }

  // Small green dot where each stroke of a dotted letter begins.
  function startDots(parent, paths) {
    for (const p of paths) {
      const a = p.el.getPointAtLength(0);
      el('circle', { cx: p.x + (p.ox + a.x) * p.s, cy: p.y + a.y * p.s, r: 4.5, fill: '#22c55e' }, parent);
    }
  }

  // ---------------------------------------------------------------------------
  // Worksheet page
  // ---------------------------------------------------------------------------

  function rowBox(svg, y) {
    const cap = y + 14;
    el('rect', { x: ROW_X, y, width: ROW_W, height: ROW_H, rx: 3, fill: 'none', stroke: '#ef9a73', 'stroke-width': 2.5 }, svg);
    el('line', { x1: ROW_X, x2: ROW_X + ROW_W, y1: cap, y2: cap, stroke: '#93c5fd', 'stroke-width': 2 }, svg);
    el('line', { x1: ROW_X, x2: ROW_X + ROW_W, y1: cap + 50 * ROW_SCALE, y2: cap + 50 * ROW_SCALE, stroke: '#93c5fd', 'stroke-width': 2, 'stroke-dasharray': '10 8' }, svg);
    el('line', { x1: ROW_X, x2: ROW_X + ROW_W, y1: cap + 100 * ROW_SCALE, y2: cap + 100 * ROW_SCALE, stroke: '#60a5fa', 'stroke-width': 2.5 }, svg);
    return cap;
  }

  const DOTTED = { color: '#9ca3af', sw: 4.5, dotted: true, dotGap: 8.5 };
  // Cursive strokes are smaller and closer together: denser dots on a faint guide.
  const DOTTED_CURSIVE = { color: '#8b93a1', sw: 3.6, dotted: true, dotGap: 5.2 };
  const GUIDE = { color: '#eceff3', sw: 6 };

  function traceRow(svg, cap, text, repeat, spacing, dots) {
    const unit = textWidth(text) * ROW_SCALE;
    const cursive = isCursive(text);
    const avail = ROW_W - 40;
    const count = repeat ? Math.max(1, Math.floor((avail + spacing) / (unit + spacing))) : 1;
    for (let i = 0; i < count; i++) {
      const x = ROW_X + 22 + i * (unit + spacing);
      if (cursive) drawText(svg, text, x, cap, ROW_SCALE, GUIDE);
      const paths = drawText(svg, text, x, cap, ROW_SCALE, cursive ? DOTTED_CURSIVE : DOTTED);
      if (i === 0 && dots) startDots(svg, paths);
    }
  }

  function section(svg, y, text, o) {
    // Model text, like "I can snap." at the top of the book page.
    const letter = o.kind === 'letter';
    const cursive = isCursive(text);
    // A cursive letter mostly sits below the middle line, so draw it bigger
    // and raise it into the empty space above.
    const ms = letter ? (cursive ? 1.26 : 1.1) : MODEL_SCALE;
    const head = letter ? 168 : 135;
    const ty = letter && cursive ? y - 36 : y;
    const paths = drawText(svg, text, letter ? 80 : 60, ty, ms, { color: '#1f2937', sw: 8 });
    if (o.order) strokeOrder(svg, paths);
    if (o.emoji) {
      const t = el('text', { x: 865, y: y + 62, 'font-size': 104, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, svg);
      t.textContent = o.emoji;
    }
    if (o.note) {
      const t = el('text', { x: 950, y: y + 90, 'text-anchor': 'end', 'font-size': 24, fill: '#9ca3af', 'font-weight': 600 }, svg);
      t.textContent = o.note;
    }
    let ry = y + head;
    for (let r = 0; r < 3; r++) {
      const cap = rowBox(svg, ry);
      if (r === 0) traceRow(svg, cap, text, true, o.kind === 'letter' ? 46 : 70, o.kind === 'letter');
      if (r === 1 && o.kind === 'letter') traceRow(svg, cap, text, false, 0, true);
      ry += ROW_H + ROW_GAP;
    }
  }

  function buildSheet(svg, mode, i) {
    svg.innerHTML = '';
    svg.setAttribute('viewBox', `0 0 ${PW} ${PH}`);
    el('rect', { x: 0, y: 0, width: PW, height: PH, fill: '#fff' }, svg);

    const L = LETTERS[i];
    const ch = mode === 'upper' ? L : L.toLowerCase();
    const [word, emoji] = WORDS[L];
    const w = mode === 'upper' ? word.toUpperCase() : word;

    const head = el('text', { x: 40, y: 38, 'font-size': 24, fill: '#9ca3af', 'font-weight': 700 }, svg);
    head.textContent = `${MODES[mode].title} · ${L}${L.toLowerCase()}`;
    const nm = el('text', { x: 620, y: 38, 'font-size': 24, fill: '#9ca3af', 'font-weight': 700 }, svg);
    nm.textContent = 'Name';
    el('line', { x1: 690, x2: 960, y1: 40, y2: 40, stroke: '#d1d5db', 'stroke-width': 2 }, svg);

    section(svg, 92, ch, { kind: 'letter', order: true, note: 'Trace, then write!' });
    section(svg, 690, w, { kind: 'word', emoji });

    el('circle', { cx: PW / 2, cy: 1288, r: 22, fill: 'none', stroke: '#374151', 'stroke-width': 2.5 }, svg);
    const pn = el('text', { x: PW / 2, y: 1297, 'text-anchor': 'middle', 'font-size': 24, fill: '#374151', 'font-weight': 600 }, svg);
    pn.textContent = i + 1;
  }

  // ---------------------------------------------------------------------------
  // Ink layer (Apple Pencil, finger or mouse)
  // ---------------------------------------------------------------------------

  const ink = {
    mode: null, index: 0,
    strokes: [], history: [],
    color: INK_COLORS[0], tool: 'pen', width: 6,
  };
  let k = 1; // canvas pixels per page unit
  let penSeen = store.get('penSeen', false);
  let fingerDraws = store.get('fingerDraws', null); // null = automatic
  let active = null; // { id, stroke | erase }

  const canvas = $('#ink');
  const ctx = canvas.getContext('2d');
  const paper = $('#paper');

  const allowFinger = () => (fingerDraws == null ? !penSeen : fingerDraws);
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const widthAt = (s, p) => s.w * (0.45 + 1.1 * p) * k;

  function setStyle(s) {
    ctx.strokeStyle = s.c;
    ctx.fillStyle = s.c;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function drawDot(s) {
    const p = s.pts[0];
    setStyle(s);
    ctx.beginPath();
    ctx.arc(p[0] * k, p[1] * k, widthAt(s, p[2]) / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Smooth curve through midpoints; draws the piece that ends near point i.
  function drawPiece(s, i) {
    const P = s.pts;
    const a = i === 1 ? P[0] : mid(P[i - 2], P[i - 1]);
    const c = P[i - 1];
    const b = mid(P[i - 1], P[i]);
    setStyle(s);
    ctx.lineWidth = widthAt(s, c[2]);
    ctx.beginPath();
    ctx.moveTo(a[0] * k, a[1] * k);
    ctx.quadraticCurveTo(c[0] * k, c[1] * k, b[0] * k, b[1] * k);
    ctx.stroke();
  }

  function drawTail(s) {
    const P = s.pts;
    const n = P.length;
    if (n < 2) return;
    const a = mid(P[n - 2], P[n - 1]);
    const b = P[n - 1];
    setStyle(s);
    ctx.lineWidth = widthAt(s, b[2]);
    ctx.beginPath();
    ctx.moveTo(a[0] * k, a[1] * k);
    ctx.lineTo(b[0] * k, b[1] * k);
    ctx.stroke();
  }

  function drawStroke(s) {
    drawDot(s);
    for (let i = 1; i < s.pts.length; i++) drawPiece(s, i);
    drawTail(s);
  }

  function redraw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of ink.strokes) drawStroke(s);
    if (active && active.stroke) drawStroke(active.stroke);
  }

  function fit() {
    const stage = $('#stage');
    const W = stage.clientWidth - 16;
    const H = stage.clientHeight - 16;
    const w = Math.max(200, Math.floor(Math.min(W, H * PW / PH)));
    const h = Math.floor(w * PH / PW);
    paper.style.width = w + 'px';
    paper.style.height = h + 'px';
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    k = canvas.width / PW;
    redraw();
  }

  function toPage(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * PW, (e.clientY - r.top) / r.height * PH];
  }

  function pressureOf(e, prev) {
    if (e.pointerType !== 'pen') return 0.5;
    const p = e.pressure > 0 ? e.pressure : 0.5;
    return prev == null ? p : prev * 0.6 + p * 0.4; // smooth jitter
  }

  function pushHistory(snapshot) {
    ink.history.push(snapshot);
    if (ink.history.length > 60) ink.history.shift();
    updateButtons();
  }

  function save() {
    const data = ink.strokes.map((s) => ({
      c: s.c, w: s.w,
      pts: s.pts.map((p) => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10, Math.round(p[2] * 100) / 100]),
    }));
    if (data.length) store.set(sheetKey(ink.mode, ink.index), data);
    else store.remove(sheetKey(ink.mode, ink.index));
  }

  function distToSeg(p, a, b) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const L2 = dx * dx + dy * dy;
    let t = L2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
  }

  // Kid-friendly eraser: touching a stroke removes the whole stroke.
  function eraseAt(pt) {
    const R = 16;
    const before = ink.strokes.length;
    ink.strokes = ink.strokes.filter((s) => {
      const P = s.pts;
      if (P.length === 1) return Math.hypot(pt[0] - P[0][0], pt[1] - P[0][1]) > R + s.w;
      for (let i = 1; i < P.length; i++) if (distToSeg(pt, P[i - 1], P[i]) < R + s.w / 2) return false;
      return true;
    });
    if (ink.strokes.length !== before) redraw();
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'pen' && !penSeen) {
      penSeen = true;
      store.set('penSeen', true);
      updateButtons();
    }
    if (e.pointerType === 'touch' && !allowFinger()) return; // palm rejection
    if (active) return; // one pen at a time
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* synthetic events */ }
    const pt = toPage(e);
    if (ink.tool === 'eraser') {
      active = { id: e.pointerId, erase: true, snapshot: ink.strokes.slice() };
      eraseAt(pt);
    } else {
      const s = { c: ink.color, w: ink.width, pts: [[pt[0], pt[1], pressureOf(e)]] };
      active = { id: e.pointerId, stroke: s };
      drawDot(s);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!active || e.pointerId !== active.id) return;
    e.preventDefault();
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (events.length ? events : [e])) {
      const pt = toPage(ev);
      if (active.erase) { eraseAt(pt); continue; }
      const s = active.stroke;
      const last = s.pts[s.pts.length - 1];
      if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) < 0.8) continue;
      s.pts.push([pt[0], pt[1], pressureOf(ev, last[2])]);
      drawPiece(s, s.pts.length - 1);
    }
  });

  function endStroke(e) {
    if (!active || e.pointerId !== active.id) return;
    if (active.erase) {
      if (active.snapshot.length !== ink.strokes.length) {
        pushHistory(active.snapshot);
        save();
      }
    } else {
      pushHistory(ink.strokes.slice());
      ink.strokes.push(active.stroke);
      drawTail(active.stroke);
      save();
    }
    active = null;
  }
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  // iOS: stop Safari from zooming or scrolling while writing. Quick Pencil
  // strokes one after another otherwise count as a double-tap and zoom in.
  // Pointer events still arrive when these touch events are cancelled.
  const block = (e) => { if (e.cancelable) e.preventDefault(); };
  for (const type of ['touchstart', 'touchmove', 'touchend', 'dblclick']) {
    canvas.addEventListener(type, block, { passive: false });
  }
  // Anywhere on a worksheet: no pinch zoom, no double-tap zoom.
  const sheetEl = $('#sheet');
  sheetEl.addEventListener('touchmove', (e) => { if (e.touches.length > 1) block(e); }, { passive: false });
  sheetEl.addEventListener('dblclick', block);
  let lastTouchEnd = 0;
  sheetEl.addEventListener('touchend', (e) => {
    const now = e.timeStamp;
    if (now - lastTouchEnd < 350 && !e.target.closest('button, a')) block(e);
    lastTouchEnd = now;
  }, { passive: false });
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(type, (e) => { if (ink.mode) block(e); }, { passive: false });
  }

  // ---------------------------------------------------------------------------
  // Toolbar
  // ---------------------------------------------------------------------------

  const colorsEl = $('#colors');
  INK_COLORS.forEach((c) => {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.style.setProperty('--c', c);
    b.setAttribute('aria-label', 'Pencil colour');
    b.dataset.color = c;
    b.addEventListener('click', () => { ink.color = c; ink.tool = 'pen'; updateButtons(); });
    colorsEl.appendChild(b);
  });

  $('#btn-eraser').addEventListener('click', () => { ink.tool = ink.tool === 'eraser' ? 'pen' : 'eraser'; updateButtons(); });
  $('#btn-undo').addEventListener('click', () => {
    if (!ink.history.length) return;
    ink.strokes = ink.history.pop();
    redraw(); save(); updateButtons();
  });
  $('#btn-clear').addEventListener('click', () => {
    if (!ink.strokes.length) return;
    pushHistory(ink.strokes.slice());
    ink.strokes = [];
    redraw(); save(); updateButtons();
  });
  $('#btn-finger').addEventListener('click', () => {
    fingerDraws = !allowFinger();
    store.set('fingerDraws', fingerDraws);
    updateButtons();
    toast(fingerDraws ? 'Fingers can draw now ☝️' : 'Only the Pencil draws now ✏️');
  });
  $('#btn-done').addEventListener('click', () => {
    const id = `${ink.mode}:${ink.index}`;
    const on = !doneSet().has(id);
    setDone(id, on);
    updateButtons();
    if (on) celebrate();
  });
  $('#btn-prev').addEventListener('click', () => go(ink.mode, (ink.index + 25) % 26));
  $('#btn-next').addEventListener('click', () => go(ink.mode, (ink.index + 1) % 26));

  function updateButtons() {
    document.querySelectorAll('.swatch').forEach((b) => {
      b.classList.toggle('on', ink.tool === 'pen' && b.dataset.color === ink.color);
    });
    $('#btn-eraser').classList.toggle('on', ink.tool === 'eraser');
    $('#btn-undo').disabled = !ink.history.length;
    $('#btn-finger').classList.toggle('on', allowFinger());
    $('#btn-finger').title = allowFinger() ? 'Fingers can draw (tap for Pencil only)' : 'Pencil only (tap to let fingers draw)';
    const done = ink.mode && doneSet().has(`${ink.mode}:${ink.index}`);
    $('#btn-done').classList.toggle('on', !!done);
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
  }

  function celebrate() {
    const box = $('#confetti');
    const bits = ['⭐', '🌟', '✨', '🎉', '💛', '🎈'];
    for (let i = 0; i < 28; i++) {
      const s = document.createElement('span');
      s.textContent = bits[i % bits.length];
      s.style.left = Math.random() * 100 + 'vw';
      s.style.animationDelay = Math.random() * 0.4 + 's';
      s.style.fontSize = 24 + Math.random() * 26 + 'px';
      box.appendChild(s);
      setTimeout(() => s.remove(), 2600);
    }
    toast('Great job! ⭐');
  }

  // ---------------------------------------------------------------------------
  // Home
  // ---------------------------------------------------------------------------

  function glyphTile(ch) {
    const w = textWidth(ch);
    const svg = el('svg', { viewBox: `${(w - 140) / 2} -15 140 180`, 'aria-hidden': 'true' });
    drawText(svg, ch, 0, 0, 1, { color: 'currentColor', sw: 10 });
    return svg;
  }

  function buildHome() {
    const done = doneSet();
    for (const mode of Object.keys(MODES)) {
      const grid = $(`#grid-${mode}`);
      grid.innerHTML = '';
      LETTERS.forEach((L, i) => {
        const ch = mode === 'upper' ? L : L.toLowerCase();
        const a = document.createElement('a');
        a.className = 'tile';
        a.href = `#/${mode}/${i}`;
        a.setAttribute('aria-label', `${MODES[mode].title}: ${ch}`);
        a.appendChild(glyphTile(ch));
        if (done.has(`${mode}:${i}`)) a.insertAdjacentHTML('beforeend', '<span class="badge star">⭐</span>');
        else if (store.get(sheetKey(mode, i), null)) a.insertAdjacentHTML('beforeend', '<span class="badge">✏️</span>');
        grid.appendChild(a);
      });
      const n = LETTERS.filter((_, i) => done.has(`${mode}:${i}`)).length;
      $(`#count-${mode}`).textContent = `${n} / 26 ⭐`;
    }
  }

  // ---------------------------------------------------------------------------
  // Views counter
  // ---------------------------------------------------------------------------

  function setupCounter() {
    const img = $('#views');
    const local = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname);
    if (!COUNTER || !/^https?:$/.test(location.protocol) || local) return;
    const path = location.pathname.replace(/index\.html$/, '').replace(/\/+$/, '');
    img.onload = () => img.parentElement.classList.add('ready');
    img.onerror = () => img.parentElement.remove();
    img.src = COUNTER(location.host + path);
  }

  // ---------------------------------------------------------------------------
  // Routing
  // ---------------------------------------------------------------------------

  function go(mode, i) { location.hash = `#/${mode}/${i}`; }

  function showSheet(mode, i) {
    document.body.classList.add('on-sheet');
    $('#home').hidden = true;
    $('#sheet').hidden = false;
    ink.mode = mode;
    ink.index = i;
    ink.history = [];
    ink.strokes = store.get(sheetKey(mode, i), []);
    active = null;
    const L = LETTERS[i];
    $('#sheet-title').textContent = mode === 'upper' ? L : L.toLowerCase();
    document.title = `${MODES[mode].title}: ${mode === 'upper' ? L : L.toLowerCase()} · Trace & Write`;
    buildSheet($('#page'), mode, i);
    fit();
    updateButtons();
  }

  function showHome() {
    document.body.classList.remove('on-sheet');
    $('#sheet').hidden = true;
    $('#home').hidden = false;
    ink.mode = null;
    document.title = 'Trace & Write · ABC handwriting worksheets';
    buildHome();
  }

  function route() {
    const m = location.hash.match(/^#\/(upper|lower)\/(\d+)$/);
    if (m && +m[2] < 26) showSheet(m[1], +m[2]);
    else showHome();
  }

  window.addEventListener('hashchange', route);
  window.addEventListener('resize', () => { if (ink.mode) fit(); });
  setupCounter();
  route();
})();
