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
  const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
  const toBn = (n) => String(n).replace(/\d/g, (d) => BN_DIGITS[d]);
  const EN_WORDS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN',
    'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN', 'TWENTY'];
  const BN_WORDS = ['এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়', 'দশ',
    'এগারো', 'বারো', 'তেরো', 'চোদ্দ', 'পনেরো', 'ষোলো', 'সতেরো', 'আঠারো', 'উনিশ', 'কুড়ি'];
  // Things to count on each number page.
  const COUNT_EMOJI = ['🍎', '⭐', '🐟', '🌸', '🎈', '🐞', '🍓', '🦋', '🚗', '🐥',
    '🍌', '⚽', '🐢', '🍪', '🌼', '🐸', '🍊', '🐝', '🧁', '🐠'];
  const BN_FONT = '"Kohinoor Bangla", "Bangla Sangam MN", "Noto Sans Bengali", "Hind Siliguri", sans-serif';

  const MODES = {
    upper: { title: 'Capital Letters', count: 26, label: (i) => LETTERS[i] },
    lower: { title: 'Small Letters', count: 26, label: (i) => LETTERS[i].toLowerCase() },
    en: { title: 'Numbers', count: 20, label: (i) => String(i + 1), accent: '#16a34a', tint: '#ecfdf3', word: (i) => EN_WORDS[i] },
    bn: { title: 'বাংলা সংখ্যা', count: 20, label: (i) => toBn(i + 1), accent: '#db2777', tint: '#fdf2f8', word: (i) => BN_WORDS[i], bengali: true },
    sw: { title: 'স্বরবর্ণ', count: BANGLA.vowels.length, label: (i) => BANGLA.vowels[i].ch, letters: BANGLA.vowels, accent: '#ea580c', tint: '#fff7ed', bengali: true },
    bj: { title: 'ব্যঞ্জনবর্ণ', count: BANGLA.consonants.length, label: (i) => BANGLA.consonants[i].ch, letters: BANGLA.consonants, accent: '#0891b2', tint: '#ecfeff', bengali: true },
  };
  // Extra sets (js/lines.js, js/matching.js, js/drawing.js) push themselves
  // onto window.EXTRA_SETS before this file runs. Each one is
  //   { id, title, chip, accent, count, label(i), tile(i), build(svg, i, api),
  //     fresh?, onInk?(strokes, svg, api), coloring? }
  // id: lowercase letters only, used in the URL (#/<id>/<i>).
  // tile(i): an Element (an <svg> is sized to fit) or a short string (emoji).
  // build: draws page i into the page <svg> (PW x PH units) with `api` below.
  // fresh: a new random page each time it opens; its writing is not saved,
  //   and 🎲 in the toolbar makes another one. true, or fresh(i) per page.
  // onInk: called after every stroke, undo, clear and page build, so a page
  //   can react to what was drawn (e.g. tick a matched pair).
  // coloring: the Pencil is a crayon. The page draws only outlines (no white
  //   background) and sits on top of the ink, every stroke stays inside the
  //   area it starts in, and the toolbar has crayons, sizes and a 🪣 fill.
  //   Mark labels printed inside an area with data-no-area, so that they are
  //   not taken for outlines.
  const EXTRAS = window.EXTRA_SETS || [];
  for (const x of EXTRAS) MODES[x.id] = Object.assign({ extra: true }, x);

  const isFresh = (mode, i) => {
    const f = MODES[mode].fresh;
    return typeof f === 'function' ? !!f(i) : !!f;
  };
  const isNumbers = (mode) => mode === 'en' || mode === 'bn';
  const isAlphabet = (mode) => mode === 'sw' || mode === 'bj';

  // Phones show one big letter or number at a time instead of the worksheet,
  // unless the child switched back (remembered). The shorter side decides, so
  // turning the phone changes nothing. Tablets always get the worksheet.
  const PHONE = 600;
  const hasBig = (mode) => !MODES[mode].extra && Math.min(innerWidth, innerHeight) < PHONE;
  const showsBig = (mode) => hasBig(mode) && store.get('bigLetters', true);

  // Worksheet page in its own units (portrait, roughly the iPad's 3:4 shape).
  const PW = 1000;
  const PH = 1333;
  const ROW_SCALE = 0.8; // glyph units -> page units inside writing rows
  const ROW_H = 150 * ROW_SCALE; // three equal bands: top, middle, base, descender
  const ROW_GAP = 16;
  const ROW_X = 40;
  const ROW_W = 920;
  const MODEL_SCALE = 0.8;

  const INK_COLORS = ['#1f2937', '#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c'];
  // Crayons for coloring pages: red, orange, yellow, light green, green, sky,
  // blue, purple, pink, brown, peach and black.
  const CRAYONS = ['#ef4444', '#f97316', '#facc15', '#84cc16', '#16a34a', '#38bdf8',
    '#2563eb', '#8b5cf6', '#f472b6', '#92400e', '#f8c4a0', '#1f2937'];
  const CRAYON_SIZES = [9, 18, 34]; // page units at medium pressure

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
  const bigKey = (mode, i) => `big:${mode}:${i}`; // writing on the big letter page
  const doneSet = () => new Set(store.get('done', []));
  function setDone(id, on) {
    const s = doneSet();
    on ? s.add(id) : s.delete(id);
    store.set('done', [...s]);
  }

  // ---------------------------------------------------------------------------
  // Text drawn with the stroke font
  // ---------------------------------------------------------------------------

  // Top and bottom of a small letter's ink, in glyph units (see glyphs.js).
  const smallInk = (ch) => [
    /[bdfhkl]/.test(ch) ? 0 : ch === 't' ? 18 : /[ij]/.test(ch) ? 28 : 50,
    /[gjpqy]/.test(ch) ? 150 : 100,
  ];
  const isDigit = (ch) => /[0-9০-৯]/.test(ch);
  const DIGIT_GAP = 30; // room for the stroke-order badges of the second digit

  // Lays `str` out as strokes: [{ d, ox, n }] plus the total width.
  function layoutText(str) {
    const items = [];
    const chars = [...str];
    let cx = 0;
    chars.forEach((ch, i) => {
      const gl = GLYPHS[ch] || GLYPHS[' '];
      gl.s.forEach((d, n) => items.push({ d, ox: cx, n: n + 1 }));
      const next = chars[i + 1];
      if (next) cx += gl.w + (isDigit(ch) && isDigit(next) ? DIGIT_GAP : GLYPH_GAP);
      else cx += gl.w;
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
    const starts = paths.map((p) => {
      const a = p.el.getPointAtLength(0);
      return [p.x + (p.ox + a.x) * p.s, p.y + a.y * p.s];
    });
    paths.forEach((p, i) => {
      const len = p.el.getTotalLength();
      const a = p.el.getPointAtLength(0);
      const b = p.el.getPointAtLength(Math.min(8, len));
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const m = Math.hypot(dx, dy);
      if (m < 0.001) { dx = 0; dy = 1; } else { dx /= m; dy /= m; }
      const [X, Y] = starts[i];
      // The badge goes just before the start. If that covers where another
      // stroke starts (the dot of i and j), it moves to the left or right.
      const clear = ([x, y]) => starts.every(([sx, sy], j) => j === i || Math.hypot(sx - x, sy - y) > 20);
      const spots = [[X - dx * 24, Y - dy * 24], [X - dy * 26, Y + dx * 26], [X + dy * 26, Y - dx * 26]];
      orderBadge(grp, X, Y, dx, dy, p.n, { at: spots.find(clear) || spots[0] });
    });
  }

  // Start dot at (X, Y), the stroke number just before it and an arrowhead
  // just after it, pointing along (dx, dy). A dot stroke has no arrow.
  function orderBadge(grp, X, Y, dx, dy, n, opts) {
    const o = opts || {};
    const dist = o.dist || 24;
    const bx = o.at ? o.at[0] : X - dx * dist;
    const by = o.at ? o.at[1] : Y - dy * dist;
    el('circle', { cx: X, cy: Y, r: 6, fill: '#16a34a', stroke: o.ring || 'none', 'stroke-width': 2 }, grp);
    if (!o.dot) {
      const ang = Math.atan2(dy, dx) * 180 / Math.PI;
      const arrow = {
        d: 'M-7 -7 L5 0 L-7 7',
        transform: `translate(${X + dx * (dist - 2)} ${Y + dy * (dist - 2)}) rotate(${ang})`,
        fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      };
      if (o.ring) el('path', Object.assign({ stroke: o.ring, 'stroke-width': 8 }, arrow), grp);
      el('path', Object.assign({ stroke: '#16a34a', 'stroke-width': 3.5 }, arrow), grp);
    }
    el('circle', { cx: bx, cy: by, r: 13, fill: '#16a34a', stroke: o.ring || 'none', 'stroke-width': 2.5 }, grp);
    const t = el('text', {
      x: bx, y: by + 6, 'text-anchor': 'middle',
      'font-size': 17, 'font-weight': 700, fill: '#fff',
    }, grp);
    t.textContent = n;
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

  // Like the book: an orange box (top line and descender line) split into
  // three equal bands by two thin blue lines (middle line and baseline).
  function rowBox(svg, y) {
    const band = 50 * ROW_SCALE;
    for (const k of [1, 2]) {
      el('line', { x1: ROW_X, x2: ROW_X + ROW_W, y1: y + band * k, y2: y + band * k, stroke: '#7cc0e0', 'stroke-width': 1.6 }, svg);
    }
    el('rect', { x: ROW_X, y, width: ROW_W, height: ROW_H, fill: 'none', stroke: '#e8915f', 'stroke-width': 1.8 }, svg);
    return y;
  }

  const DOTTED = { color: '#9ca3af', sw: 4.5, dotted: true, dotGap: 8.5 };

  function traceRow(svg, cap, text, repeat, spacing, dots) {
    const unit = textWidth(text) * ROW_SCALE;
    const avail = ROW_W - 40;
    const count = repeat ? Math.max(1, Math.floor((avail + spacing) / (unit + spacing))) : 1;
    for (let i = 0; i < count; i++) {
      const x = ROW_X + 22 + i * (unit + spacing);
      const paths = drawText(svg, text, x, cap, ROW_SCALE, DOTTED);
      if (i === 0 && dots) startDots(svg, paths);
    }
  }

  function section(svg, y, text, o) {
    // Model text, like "I can snap." at the top of the book page.
    const letter = o.kind === 'letter';
    const small = letter && /^[a-z]$/.test(text);
    const ms = letter ? (small ? 1.25 : 1.1) : MODEL_SCALE;
    const head = letter ? 168 : 135;
    // Small letters differ in height (a, b, g, j), so centre each one's ink
    // in the space above the first writing row.
    let ty = y;
    if (small) {
      const [top, bottom] = smallInk(text);
      ty = y + 64 - ((top + bottom) / 2) * ms;
    }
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

  // Number page, like the book: a big model number, its name and things to
  // count, then a grid of boxes (one model, five to trace, the rest blank).
  function buildNumberSheet(svg, mode, i) {
    const M = MODES[mode];
    const n = i + 1;
    const num = M.label(i);
    const bnText = (attrs, text) => {
      const t = el('text', Object.assign({ 'font-family': BN_FONT }, attrs), svg);
      t.textContent = text;
      return t;
    };

    const head = M.bengali
      ? bnText({ x: 40, y: 40, 'font-size': 26, fill: '#9ca3af', 'font-weight': 700 }, `${M.title} · ${num}`)
      : el('text', { x: 40, y: 38, 'font-size': 24, fill: '#9ca3af', 'font-weight': 700 }, svg);
    if (!M.bengali) head.textContent = `${M.title} · ${num}`;
    if (M.bengali) bnText({ x: 620, y: 40, 'font-size': 26, fill: '#9ca3af', 'font-weight': 700 }, 'নাম');
    else el('text', { x: 620, y: 38, 'font-size': 24, fill: '#9ca3af', 'font-weight': 700 }, svg).textContent = 'Name';
    el('line', { x1: 690, x2: 960, y1: 40, y2: 40, stroke: '#d1d5db', 'stroke-width': 2 }, svg);

    // Model number with stroke order.
    const card = { x: 40, y: 66, w: 360, h: 340 };
    el('rect', { x: card.x, y: card.y, width: card.w, height: card.h, rx: 30, fill: M.tint, stroke: M.accent, 'stroke-width': 3 }, svg);
    const nw = textWidth(num);
    const ms = Math.min(2.3, (card.w - 90) / nw);
    const model = drawText(svg, num, card.x + (card.w - nw * ms) / 2, card.y + (card.h - 100 * ms) / 2, ms, { color: M.accent, sw: 15 });
    strokeOrder(svg, model);

    // Its name.
    if (M.bengali) {
      bnText({ x: 440, y: 142, 'font-size': 80, 'font-weight': 700, fill: '#1f2937' }, M.word(i));
    } else {
      const word = M.word(i);
      const ws = Math.min(0.62, 520 / textWidth(word));
      drawText(svg, word, 440, 120 - 50 * ws, ws, { color: '#1f2937', sw: 7 });
    }

    // Things to count, in ten frames (two frames from 11 to 20).
    const frames = n > 10 ? 2 : 1;
    const area = { x: 440, y: 172, w: 520, h: 234 };
    const rowH = frames === 1 ? 104 : 56;
    const colW = area.w / 5;
    const fy0 = area.y + (area.h - frames * 2 * rowH - (frames - 1) * 14) / 2;
    for (let f = 0; f < frames; f++) {
      const fy = fy0 + f * (2 * rowH + 14);
      el('rect', { x: area.x, y: fy, width: area.w, height: 2 * rowH, rx: 12, fill: '#fff', stroke: '#d1d5db', 'stroke-width': 2 }, svg);
      for (let c = 1; c < 5; c++) el('line', { x1: area.x + c * colW, x2: area.x + c * colW, y1: fy, y2: fy + 2 * rowH, stroke: '#e5e7eb', 'stroke-width': 2 }, svg);
      el('line', { x1: area.x, x2: area.x + area.w, y1: fy + rowH, y2: fy + rowH, stroke: '#e5e7eb', 'stroke-width': 2 }, svg);
      for (let k = 0; k < 10; k++) {
        if (f * 10 + k >= n) break;
        const t = el('text', {
          x: area.x + (k % 5 + 0.5) * colW, y: fy + (Math.floor(k / 5) + 0.5) * rowH,
          'font-size': rowH * 0.7, 'text-anchor': 'middle', 'dominant-baseline': 'central',
        }, svg);
        t.textContent = COUNT_EMOJI[i];
      }
    }

    // Practice grid.
    const G = { x: 40, y: 432, w: 920, h: 815, cols: 3, rows: 5 };
    const cw = G.w / G.cols;
    const chh = G.h / G.rows;
    el('rect', { x: G.x, y: G.y, width: G.w, height: chh, fill: M.tint }, svg);
    for (let c = 1; c < G.cols; c++) el('line', { x1: G.x + c * cw, x2: G.x + c * cw, y1: G.y, y2: G.y + G.h, stroke: '#4b5563', 'stroke-width': 1.8 }, svg);
    for (let r = 1; r < G.rows; r++) el('line', { x1: G.x, x2: G.x + G.w, y1: G.y + r * chh, y2: G.y + r * chh, stroke: '#4b5563', 'stroke-width': 1.8 }, svg);
    el('rect', { x: G.x, y: G.y, width: G.w, height: G.h, rx: 14, fill: 'none', stroke: M.accent, 'stroke-width': 3 }, svg);
    const cs = Math.min(0.95, (cw - 60) / nw);
    for (let k = 0; k < 6; k++) {
      const x = G.x + (k % G.cols) * cw + (cw - nw * cs) / 2;
      const y = G.y + Math.floor(k / G.cols) * chh + (chh - 100 * cs) / 2;
      if (k === 0) drawText(svg, num, x, y, cs, { color: '#1f2937', sw: 8 });
      else startDots(svg, drawText(svg, num, x, y, cs, DOTTED));
    }

    el('circle', { cx: PW / 2, cy: 1290, r: 24, fill: 'none', stroke: '#374151', 'stroke-width': 2.5 }, svg);
    const pn = M.bengali
      ? bnText({ x: PW / 2, y: 1299, 'text-anchor': 'middle', 'font-size': 26, fill: '#374151', 'font-weight': 600 }, num)
      : el('text', { x: PW / 2, y: 1298, 'text-anchor': 'middle', 'font-size': 24, fill: '#374151', 'font-weight': 600 }, svg);
    if (!M.bengali) pn.textContent = num;
  }

  // ---------------------------------------------------------------------------
  // Bengali alphabet page (বর্ণমালা)
  // ---------------------------------------------------------------------------

  // Letters are single lines (js/bangla-glyphs.js), like the book: a red
  // model letter, then dotted letters to write over.
  const BN_MODEL = '#e11d48';
  const BN_DOTTED = { color: '#6b7280', sw: 4.5, dotted: true, dotGap: 8.5 };

  // Draws a letter or word from js/bangla-glyphs.js with its headline at y.
  function bnLetter(parent, g, x, y, s, o) {
    const attrs = {
      d: g.d,
      transform: `translate(${x} ${y}) scale(${s})`,
      fill: 'none', stroke: o.color, 'stroke-width': o.sw / s,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    };
    if (o.dotted) attrs['stroke-dasharray'] = `0.01 ${o.dotGap / s}`;
    return el('path', attrs, parent);
  }

  // Dashed guide lines at the headline and the baseline of a writing row
  // whose glyph y = 0 sits at page y.
  function bnGuides(parent, x, w, y, s) {
    for (const gy of [4, 95]) {
      el('line', {
        x1: x, x2: x + w, y1: y + gy * s, y2: y + gy * s,
        stroke: '#7cc0e0', 'stroke-width': 1.6, 'stroke-dasharray': '7 6',
      }, parent);
    }
  }

  // Green dots where each stroke starts.
  function letterStartDots(parent, strokes, x, y, s) {
    for (const st of strokes) {
      el('circle', { cx: x + st[0] * s, cy: y + st[1] * s, r: 4.5, fill: '#22c55e' }, parent);
    }
  }

  // Stroke numbers for the model letter. A number goes just before its
  // stroke's start; when that spot is taken by an earlier number or arrow it
  // swings round the start point to the nearest free spot. `nums` are the
  // numbers to show (1, 2, 3... if left out).
  function letterOrder(parent, strokes, x, y, s, nums) {
    const grp = el('g', { class: 'order' }, parent);
    const DIST = 26;
    const marks = strokes.map((st) => {
      const dot = st.length === 2;
      let dx = dot ? 1 : st[2] - st[0];
      let dy = dot ? 0 : st[3] - st[1];
      const m = Math.hypot(dx, dy) || 1;
      return { dot, dx: dx / m, dy: dy / m, X: x + st[0] * s, Y: y + st[1] * s, dist: DIST };
    });
    // Two strokes from one point (A, M, N): the second arrow stands further on.
    marks.forEach((k, n) => {
      if (marks.slice(0, n).some((j) => Math.hypot(j.X - k.X, j.Y - k.Y) < 1)) k.dist += 16;
    });
    // Start dots and arrowheads first, then the numbers around them.
    const taken = []; // [x, y, clearance]
    for (const k of marks) {
      taken.push([k.X, k.Y, 20]);
      if (!k.dot) taken.push([k.X + k.dx * k.dist, k.Y + k.dy * k.dist, 22]);
    }
    const free = (p) => taken.every(([tx, ty, r]) => Math.hypot(p[0] - tx, p[1] - ty) >= r);
    marks.forEach((k, n) => {
      const back = Math.atan2(-k.dy, -k.dx);
      let at = null;
      for (const r of [DIST, DIST + 10]) {
        for (const turn of [0, 35, -35, 70, -70, 105, -105]) {
          const a = back + turn * Math.PI / 180;
          const p = [k.X + Math.cos(a) * r, k.Y + Math.sin(a) * r];
          if (free(p)) { at = p; break; }
        }
        if (at) break;
      }
      at = at || [k.X - k.dx * DIST, k.Y - k.dy * DIST];
      taken.push([at[0], at[1], 30]);
      orderBadge(grp, k.X, k.Y, k.dx, k.dy, nums ? nums[n] : n + 1, { dot: k.dot, dist: k.dist, ring: '#fff', at });
    });
  }


  function buildAlphabetSheet(svg, mode, i) {
    const M = MODES[mode];
    const L = M.letters[i];
    const G = BN_STROKES[L.ch];
    const bnText = (attrs, text) => {
      const t = el('text', Object.assign({ 'font-family': BN_FONT }, attrs), svg);
      t.textContent = text;
      return t;
    };

    bnText({ x: 40, y: 40, 'font-size': 26, fill: '#9ca3af', 'font-weight': 700 }, `${M.title} · ${L.ch}`);
    bnText({ x: 620, y: 40, 'font-size': 26, fill: '#9ca3af', 'font-weight': 700 }, 'নাম');
    el('line', { x1: 690, x2: 960, y1: 40, y2: 40, stroke: '#d1d5db', 'stroke-width': 2 }, svg);

    // Model letter with stroke order: "how to write the letter".
    const card = { x: 40, y: 66, w: 480, h: 374 };
    el('rect', { x: card.x, y: card.y, width: card.w, height: card.h, rx: 30, fill: M.tint, stroke: M.accent, 'stroke-width': 3 }, svg);
    bnText({ x: card.x + card.w / 2, y: card.y + card.h - 20, 'text-anchor': 'middle', 'font-size': 24, fill: M.accent, 'font-weight': 600 }, 'কেমন করে অক্ষরটি লিখবে');
    const area = { x: card.x + 50, y: card.y + 40, w: card.w - 100, h: card.h - 110 };
    const gh = G.bot - G.top;
    const ms = Math.min(2.4, area.w / G.w, area.h / gh);
    const mx = area.x + (area.w - G.w * ms) / 2;
    const my = area.y + (area.h - gh * ms) / 2 - G.top * ms;
    bnLetter(svg, G, mx, my, ms, { color: BN_MODEL, sw: 11 });
    letterOrder(svg, L.strokes, mx, my, ms);

    // Picture and word. A picture is an emoji, or an image file for words
    // no emoji shows (ঋষি).
    if (L.emoji.startsWith('img/')) {
      el('image', { href: L.emoji, x: 650, y: 90, width: 200, height: 200 }, svg);
    } else {
      const pic = el('text', { x: 750, y: 190, 'font-size': 170, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, svg);
      pic.textContent = L.emoji;
    }
    const fs = Math.min(84, 400 / ([...L.word].length * 0.5));
    bnText({ x: 750, y: 410, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 700, fill: '#1f2937' }, L.word);

    // Practice boxes: one model, dotted letters to trace, then blank boxes.
    const GR = { x: 40, y: 462, w: 920, h: 480, rows: 3 };
    const rh = GR.h / GR.rows;
    // Every box on the page leaves the same room above the headline and below
    // the baseline, just enough for this letter.
    const bandTop = Math.min(G.top, 0) - 6;
    const bandBot = Math.max(G.bot, 100) + 6;
    const s = (rh - 30) / (bandBot - bandTop);
    const cols = Math.max(3, Math.min(6, Math.floor(GR.w / (G.w * s + 56))));
    const cw = GR.w / cols;
    el('rect', { x: GR.x, y: GR.y, width: cw, height: rh, fill: M.tint }, svg);
    for (let r = 0; r < GR.rows; r++) bnGuides(svg, GR.x, GR.w, GR.y + r * rh + 15 - bandTop * s, s);
    for (let c = 1; c < cols; c++) el('line', { x1: GR.x + c * cw, x2: GR.x + c * cw, y1: GR.y, y2: GR.y + GR.h, stroke: '#4b5563', 'stroke-width': 1.8 }, svg);
    for (let r = 1; r < GR.rows; r++) el('line', { x1: GR.x, x2: GR.x + GR.w, y1: GR.y + r * rh, y2: GR.y + r * rh, stroke: '#4b5563', 'stroke-width': 1.8 }, svg);
    el('rect', { x: GR.x, y: GR.y, width: GR.w, height: GR.h, rx: 14, fill: 'none', stroke: M.accent, 'stroke-width': 3 }, svg);
    const traced = 2 * cols; // model + the rest of row 1, all of row 2, first of row 3
    for (let k = 0; k <= traced; k++) {
      const x = GR.x + (k % cols) * cw + (cw - G.w * s) / 2;
      const y = GR.y + Math.floor(k / cols) * rh + 15 - bandTop * s;
      if (k === 0) bnLetter(svg, G, x, y, s, { color: BN_MODEL, sw: 6 });
      else {
        bnLetter(svg, G, x, y, s, BN_DOTTED);
        letterStartDots(svg, L.strokes, x, y, s);
      }
    }

    // Word rows, like the English pages: the model word and dotted words to
    // write over, then a row to write it alone.
    const W = BN_WORD_STROKES[L.word];
    const WR = { x: 40, y: 962, w: 920, h: 290, rows: 2 };
    const wh = WR.h / WR.rows;
    const wTop = Math.min(W.top, 0) - 6;
    const wBot = Math.max(W.bot, 100) + 6;
    const ws = Math.min(0.9, (wh - 26) / (wBot - wTop));
    const gap = 60;
    const fit = Math.max(1, Math.floor((WR.w - 40 + gap) / (W.w * ws + gap)));
    for (let r = 0; r < WR.rows; r++) {
      const y = WR.y + r * wh + 13 - wTop * ws;
      bnGuides(svg, WR.x, WR.w, y, ws);
      const n = r === 0 ? fit : 1;
      for (let k = 0; k < n; k++) {
        const x = WR.x + 22 + k * (W.w * ws + gap);
        bnLetter(svg, W, x, y, ws, r === 0 && k === 0 ? { color: BN_MODEL, sw: 5 } : BN_DOTTED);
      }
    }
    el('line', { x1: WR.x, x2: WR.x + WR.w, y1: WR.y + wh, y2: WR.y + wh, stroke: '#4b5563', 'stroke-width': 1.8 }, svg);
    el('rect', { x: WR.x, y: WR.y, width: WR.w, height: WR.h, rx: 14, fill: 'none', stroke: M.accent, 'stroke-width': 3 }, svg);

    el('circle', { cx: PW / 2, cy: 1290, r: 24, fill: 'none', stroke: '#374151', 'stroke-width': 2.5 }, svg);
    bnText({ x: PW / 2, y: 1299, 'text-anchor': 'middle', 'font-size': 26, fill: '#374151', 'font-weight': 600 }, toBn(i + 1));
  }

  // ---------------------------------------------------------------------------
  // Big letter page (phones)
  // ---------------------------------------------------------------------------

  // One letter or number to trace with a finger, as large as the page allows.
  // Everything is drawn BIG times larger than on a worksheet, so that the
  // dots, stroke numbers and arrows are easy to see on a small screen too.
  const BIG = 2.5;
  const BIG_MARGIN = 50; // room for the stroke numbers around the letter
  const BIG_INK = 26; // a finger-wide line, in page units

  function buildBigSheet(svg, mode, i) {
    const grp = el('g', { transform: `scale(${BIG})` }, svg);
    const W = PW / BIG;
    const H = PH / BIG;
    const text = MODES[mode].label(i);
    const draw = (x, y, s, o) => (isAlphabet(mode)
      ? bnLetter(grp, BN_STROKES[text], x, y, s, o)
      : drawText(grp, text, x, y, s, o));

    // Measure the letter, then size and centre it.
    const trial = el('g', {}, grp);
    const d = isAlphabet(mode) ? [{ d: BN_STROKES[text].d, ox: 0 }] : layoutText(text).items;
    for (const it of d) el('path', { d: it.d, transform: `translate(${it.ox} 0)` }, trial);
    const b = trial.getBBox();
    trial.remove();
    const s = Math.min((W - 2 * BIG_MARGIN) / b.width, (H - 2 * BIG_MARGIN) / b.height);
    const x = W / 2 - (b.x + b.width / 2) * s;
    const y = H / 2 - (b.y + b.height / 2) * s;

    // The same letter lines as on the worksheet.
    if (isAlphabet(mode)) bnGuides(grp, 0, W, y, s);
    else if (!isNumbers(mode)) {
      for (const [gy, c] of [[0, '#e8915f'], [50, '#7cc0e0'], [100, '#7cc0e0'], [150, '#e8915f']]) {
        el('line', { x1: 0, x2: W, y1: y + gy * s, y2: y + gy * s, stroke: c, 'stroke-width': 1.6 }, grp);
      }
    }

    // A wide pale letter with dots along its middle, then the stroke order.
    draw(x, y, s, { color: '#e5e7eb', sw: Math.min(20, 7 * s) });
    const paths = draw(x, y, s, DOTTED);
    if (isAlphabet(mode)) { letterOrder(grp, MODES[mode].letters[i].strokes, x, y, s); return; }
    const starts = paths.map((p) => {
      const a = p.el.getPointAtLength(0);
      const c = p.el.getPointAtLength(8 / s);
      const start = [p.ox + a.x, a.y];
      return p.el.getTotalLength() < 1 ? start : [...start, p.ox + c.x, c.y]; // a dot has no arrow
    });
    // In 10 to 20 each digit starts again at 1, as on the worksheet.
    letterOrder(grp, starts, x, y, s, paths.map((p) => p.n));
  }

  // Helpers handed to extra sets (see EXTRAS above).
  const shuffle = (a) => {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };
  const api = {
    PW, PH, NS, el,
    // English stroke font (A-Z, a-z, 0-9): drawText(parent, str, x, topY, scale,
    // { color, sw, dotted?, dotGap? }); textWidth(str) is in glyph units.
    drawText, textWidth, strokeOrder, startDots, orderBadge,
    // Book-style writing row with its top at y (height ROW_H) and dotted text.
    rowBox, traceRow, ROW_H, ROW_GAP, ROW_X, ROW_W, ROW_SCALE, DOTTED,
    BN_FONT, toBn, LETTERS, WORDS, COUNT_EMOJI,
    rand: Math.random,
    randInt: (n) => Math.floor(Math.random() * n),
    pick: (a) => a[Math.floor(Math.random() * a.length)],
    shuffle,
    // Grey "Title" at the top left, "Name ____" at the top right.
    header(svg, title) {
      el('text', { x: 40, y: 38, 'font-size': 24, fill: '#9ca3af', 'font-weight': 700 }, svg).textContent = title;
      el('text', { x: 620, y: 38, 'font-size': 24, fill: '#9ca3af', 'font-weight': 700 }, svg).textContent = 'Name';
      el('line', { x1: 690, x2: 960, y1: 40, y2: 40, stroke: '#d1d5db', 'stroke-width': 2 }, svg);
    },
    // Circled page number at the bottom centre.
    pageNumber(svg, n) {
      el('circle', { cx: PW / 2, cy: 1288, r: 22, fill: 'none', stroke: '#374151', 'stroke-width': 2.5 }, svg);
      el('text', { x: PW / 2, y: 1297, 'text-anchor': 'middle', 'font-size': 24, fill: '#374151', 'font-weight': 600 }, svg).textContent = n;
    },
    emoji(svg, ch, x, y, size) {
      const t = el('text', { x, y, 'font-size': size, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, svg);
      t.textContent = ch;
      return t;
    },
    toast: (msg) => toast(msg),
    celebrate: () => celebrate(),
  };

  function buildSheet(svg, mode, i, big) {
    svg.innerHTML = '';
    svg.setAttribute('viewBox', `0 0 ${PW} ${PH}`);
    // A coloring page lies over the ink, so it must be see-through.
    if (!MODES[mode].coloring) el('rect', { x: 0, y: 0, width: PW, height: PH, fill: '#fff' }, svg);
    if (MODES[mode].build) { MODES[mode].build(svg, i, api); return; }
    if (big) { buildBigSheet(svg, mode, i); return; }
    if (isNumbers(mode)) { buildNumberSheet(svg, mode, i); return; }
    if (isAlphabet(mode)) { buildAlphabetSheet(svg, mode, i); return; }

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
    mode: null, index: 0, big: false, // big: the big letter page is open
    strokes: [], history: [],
    color: INK_COLORS[0], tool: 'pen', width: 6,
    crayon: CRAYONS[0], size: Math.min(2, Math.max(0, store.get('crayonSize', 1) | 0)),
  };
  let k = 1; // canvas pixels per page unit
  let penSeen = store.get('penSeen', false);
  let fingerDraws = store.get('fingerDraws', null); // null = automatic
  let active = null; // { id, stroke | erase }

  const canvas = $('#ink');
  const ctx = canvas.getContext('2d');
  const paper = $('#paper');
  // Coloring strokes are drawn here first, then cut to their area's mask.
  const scratch = document.createElement('canvas');
  const sctx = scratch.getContext('2d');
  let g = ctx; // where the stroke drawing functions draw

  const allowFinger = () => (fingerDraws == null ? !penSeen : fingerDraws);
  const isColoring = () => !!(ink.mode && MODES[ink.mode].coloring);
  const inkKey = () => (ink.big ? bigKey : sheetKey)(ink.mode, ink.index);
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const widthAt = (s, p) => s.w * (0.45 + 1.1 * p) * k;

  // ---------------------------------------------------------------------------
  // Areas of a coloring page. The page's lines are drawn into an offscreen
  // canvas (1 pixel per page unit) and every enclosed area gets a number. A
  // stroke belongs to the area it starts in and is only painted there. The
  // mask of an area reaches a few pixels under its outline so no white
  // shows between the colour and the line.
  // ---------------------------------------------------------------------------

  const AREA = { MIN: 40, NEAR: 12, UNDER: 3 }; // smallest area, search radius, px under the line
  const areas = { job: 0, ready: false, lab: null, size: null, box: null, masks: new Map() };

  function mapAreas(svg) {
    const job = ++areas.job;
    areas.ready = false;
    areas.lab = null;
    areas.masks = new Map();
    const copy = svg.cloneNode(true);
    copy.setAttribute('width', PW);
    copy.setAttribute('height', PH);
    copy.querySelectorAll('[data-no-area]').forEach((e) => e.remove());
    const img = new Image();
    img.onload = () => {
      if (job !== areas.job) return;
      try { label(img); } catch (_) { areas.lab = null; } // no map: strokes are not cut
      areas.ready = true;
      redraw();
    };
    img.onerror = () => { if (job === areas.job) { areas.ready = true; redraw(); } };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
  }

  function label(img) {
    const c = document.createElement('canvas');
    c.width = PW;
    c.height = PH;
    const cc = c.getContext('2d', { willReadFrequently: true });
    cc.drawImage(img, 0, 0, PW, PH);
    const px = cc.getImageData(0, 0, PW, PH).data;
    const N = PW * PH;
    const lab = new Int32Array(N); // 0: line, -1: not yet labelled, n: area n
    for (let i = 0; i < N; i++) lab[i] = px[i * 4 + 3] > 90 ? 0 : -1;
    const size = [0];
    const box = [null];
    const stack = new Int32Array(N);
    let n = 0;
    for (let i = 0; i < N; i++) {
      if (lab[i] !== -1) continue;
      n++;
      let sp = 0;
      let cnt = 0;
      let x0 = PW, y0 = PH, x1 = 0, y1 = 0;
      lab[i] = n;
      stack[sp++] = i;
      while (sp) {
        const p = stack[--sp];
        const x = p % PW;
        const y = (p - x) / PW;
        cnt++;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (x > 0 && lab[p - 1] === -1) { lab[p - 1] = n; stack[sp++] = p - 1; }
        if (x < PW - 1 && lab[p + 1] === -1) { lab[p + 1] = n; stack[sp++] = p + 1; }
        if (y > 0 && lab[p - PW] === -1) { lab[p - PW] = n; stack[sp++] = p - PW; }
        if (y < PH - 1 && lab[p + PW] === -1) { lab[p + PW] = n; stack[sp++] = p + PW; }
      }
      size.push(cnt);
      box.push([x0, y0, x1 + 1, y1 + 1]);
    }
    areas.lab = lab;
    areas.size = size;
    areas.box = box;
  }

  const realArea = (n) => n > 0 && areas.size[n] >= AREA.MIN;

  // The area at a page point; on a line, the nearest area around it.
  function areaAt(pt) {
    if (!areas.lab) return 0;
    const X = Math.round(pt[0]);
    const Y = Math.round(pt[1]);
    let best = 0;
    let bestD = Infinity;
    for (let dy = -AREA.NEAR; dy <= AREA.NEAR; dy++) {
      for (let dx = -AREA.NEAR; dx <= AREA.NEAR; dx++) {
        const x = X + dx;
        const y = Y + dy;
        const d = dx * dx + dy * dy;
        if (d >= bestD || x < 0 || y < 0 || x >= PW || y >= PH) continue;
        const n = areas.lab[y * PW + x];
        if (realArea(n)) { best = n; bestD = d; }
      }
    }
    return best;
  }

  // A stroke's area, worked out once per area map (0: not cut).
  function areaOf(s) {
    if (!isColoring() || !areas.lab) return 0;
    if (s._map !== areas.lab) { s._map = areas.lab; s._area = areaAt(s.pts[0]); }
    return s._area;
  }

  // An area's mask: a canvas over its box, opaque inside the area and a few
  // pixels into the lines around it.
  function maskOf(n) {
    if (areas.masks.has(n)) return areas.masks.get(n);
    const U = AREA.UNDER;
    const b = areas.box[n];
    const x0 = Math.max(0, b[0] - U), y0 = Math.max(0, b[1] - U);
    const w = Math.min(PW, b[2] + U) - x0, h = Math.min(PH, b[3] + U) - y0;
    const lab = areas.lab;
    let m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) if (lab[(y0 + y) * PW + x0 + x] === n) m[y * w + x] = 1;
    }
    for (let r = 0; r < U; r++) {
      const next = m.slice();
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (m[i] || realArea(lab[(y0 + y) * PW + x0 + x])) continue;
          if ((x > 0 && m[i - 1]) || (x < w - 1 && m[i + 1]) || (y > 0 && m[i - w]) || (y < h - 1 && m[i + w])) next[i] = 1;
        }
      }
      m = next;
    }
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const cc = c.getContext('2d');
    const img = cc.createImageData(w, h);
    for (let i = 0; i < m.length; i++) if (m[i]) img.data[i * 4 + 3] = 255;
    cc.putImageData(img, 0, 0);
    const mask = { c, x: x0, y: y0, w, h };
    areas.masks.set(n, mask);
    return mask;
  }

  // Runs paint() for stroke s. On a coloring page it paints into the scratch
  // canvas inside `box` (page units), cuts that to the stroke's area and
  // copies it onto the ink.
  function paintStroke(s, box, paint) {
    const n = areaOf(s);
    if (!n) { paint(); return; }
    const m = maskOf(n);
    const x0 = Math.max(box[0], m.x), y0 = Math.max(box[1], m.y);
    const x1 = Math.min(box[2], m.x + m.w), y1 = Math.min(box[3], m.y + m.h);
    if (x1 <= x0 || y1 <= y0) return;
    const bx = Math.max(0, Math.floor(x0 * k) - 1), by = Math.max(0, Math.floor(y0 * k) - 1);
    const bw = Math.min(canvas.width, Math.ceil(x1 * k) + 1) - bx;
    const bh = Math.min(canvas.height, Math.ceil(y1 * k) + 1) - by;
    if (bw <= 0 || bh <= 0) return;
    sctx.save();
    sctx.beginPath();
    sctx.rect(bx, by, bw, bh);
    sctx.clip();
    sctx.clearRect(bx, by, bw, bh);
    g = sctx;
    try { paint(); } finally { g = ctx; }
    sctx.globalCompositeOperation = 'destination-in';
    sctx.drawImage(m.c, m.x * k, m.y * k, m.w * k, m.h * k);
    sctx.restore();
    ctx.drawImage(scratch, bx, by, bw, bh, bx, by, bw, bh);
  }

  // Box around some points, wide enough for the stroke's thickest line.
  function boxOf(s, pts) {
    const r = s.w * 0.8 + 2;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) {
      if (p[0] < x0) x0 = p[0];
      if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1];
      if (p[1] > y1) y1 = p[1];
    }
    return [x0 - r, y0 - r, x1 + r, y1 + r];
  }
  const WHOLE = [0, 0, PW, PH];

  function setStyle(s) {
    g.strokeStyle = s.c;
    g.fillStyle = s.c;
    g.lineCap = 'round';
    g.lineJoin = 'round';
  }

  function rawDot(s) {
    const p = s.pts[0];
    setStyle(s);
    g.beginPath();
    g.arc(p[0] * k, p[1] * k, widthAt(s, p[2]) / 2, 0, Math.PI * 2);
    g.fill();
  }

  // Smooth curve through midpoints; draws the piece that ends near point i.
  function pieceEnds(s, i) {
    const P = s.pts;
    return [i === 1 ? P[0] : mid(P[i - 2], P[i - 1]), P[i - 1], mid(P[i - 1], P[i])];
  }
  function rawPiece(s, i) {
    const [a, c, b] = pieceEnds(s, i);
    setStyle(s);
    g.lineWidth = widthAt(s, c[2]);
    g.beginPath();
    g.moveTo(a[0] * k, a[1] * k);
    g.quadraticCurveTo(c[0] * k, c[1] * k, b[0] * k, b[1] * k);
    g.stroke();
  }

  function rawTail(s) {
    const P = s.pts;
    const n = P.length;
    if (n < 2) return;
    const a = mid(P[n - 2], P[n - 1]);
    const b = P[n - 1];
    setStyle(s);
    g.lineWidth = widthAt(s, b[2]);
    g.beginPath();
    g.moveTo(a[0] * k, a[1] * k);
    g.lineTo(b[0] * k, b[1] * k);
    g.stroke();
  }

  // A 🪣 fill: the whole area in one colour.
  function rawFill(s) {
    g.fillStyle = s.c;
    g.fillRect(0, 0, canvas.width, canvas.height);
  }

  const drawDot = (s) => paintStroke(s, boxOf(s, s.pts.slice(0, 1)), () => rawDot(s));
  const drawPiece = (s, i) => paintStroke(s, boxOf(s, pieceEnds(s, i)), () => rawPiece(s, i));
  const drawTail = (s) => paintStroke(s, boxOf(s, s.pts.slice(-2)), () => rawTail(s));

  function drawStroke(s) {
    if (s.f) {
      if (areaOf(s)) paintStroke(s, WHOLE, () => rawFill(s));
      return;
    }
    paintStroke(s, boxOf(s, s.pts), () => {
      rawDot(s);
      for (let i = 1; i < s.pts.length; i++) rawPiece(s, i);
      rawTail(s);
    });
  }

  function redraw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (isColoring() && !areas.ready) return; // drawn once the areas are known
    for (const s of ink.strokes) drawStroke(s);
    if (active && active.stroke) drawStroke(active.stroke);
  }

  function fit() {
    const stage = $('#stage');
    const pad = getComputedStyle(stage); // sideways, the tools stand in the padding
    const W = stage.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight) - 16;
    const H = stage.clientHeight - parseFloat(pad.paddingBottom) - 16;
    const w = Math.max(120, Math.floor(Math.min(W, H * PW / PH)));
    const h = Math.floor(w * PH / PW);
    paper.style.width = w + 'px';
    paper.style.height = h + 'px';
    const dpr = window.devicePixelRatio || 1;
    canvas.width = scratch.width = Math.round(w * dpr);
    canvas.height = scratch.height = Math.round(h * dpr);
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

  function inkChanged() {
    const M = ink.mode && MODES[ink.mode];
    if (M && M.onInk) M.onInk(ink.strokes, $('#page'), api);
  }

  function save() {
    inkChanged();
    if (isFresh(ink.mode, ink.index)) return; // a new page each time: nothing to keep
    const data = ink.strokes.map((s) => {
      const o = {
        c: s.c, w: s.w,
        pts: s.pts.map((p) => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10, Math.round(p[2] * 100) / 100]),
      };
      if (s.f) o.f = 1;
      return o;
    });
    if (data.length) store.set(inkKey(), data);
    else store.remove(inkKey());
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
    const R = ink.big ? 30 : 16;
    const before = ink.strokes.length;
    const here = isColoring() ? areaAt(pt) : 0;
    ink.strokes = ink.strokes.filter((s) => {
      if (s.f) return !here || areaOf(s) !== here; // touching a filled area empties it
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
    const coloring = isColoring();
    if (coloring && !areas.ready) return; // the areas are still being worked out
    const pt = toPage(e);
    if (coloring && ink.tool === 'fill') {
      const s = { c: ink.crayon, w: 0, f: 1, pts: [[pt[0], pt[1], 0.5]] };
      if (!areaOf(s)) return;
      pushHistory(ink.strokes.slice());
      ink.strokes.push(s);
      drawStroke(s);
      save();
      return;
    }
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* synthetic events */ }
    if (ink.tool === 'eraser') {
      active = { id: e.pointerId, erase: true, snapshot: ink.strokes.slice() };
      eraseAt(pt);
    } else {
      const s = coloring
        ? { c: ink.crayon, w: CRAYON_SIZES[ink.size], pts: [[pt[0], pt[1], pressureOf(e)]] }
        : { c: ink.color, w: ink.big ? BIG_INK : ink.width, pts: [[pt[0], pt[1], pressureOf(e)]] };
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

  // Pencil colours on writing pages, crayons on coloring pages.
  const colorsEl = $('#colors');
  let palette = null;
  function buildPalette(coloring) {
    if (palette === coloring) return;
    palette = coloring;
    colorsEl.innerHTML = '';
    colorsEl.classList.toggle('crayons', coloring);
    (coloring ? CRAYONS : INK_COLORS).forEach((c) => {
      const b = document.createElement('button');
      b.className = `swatch ${coloring ? 'crayon' : 'pencil'}`;
      b.innerHTML = '<span class="stick"><i class="tip"></i><i class="body"></i></span>';
      b.style.setProperty('--c', c);
      b.setAttribute('aria-label', coloring ? 'Crayon colour' : 'Pencil colour');
      b.dataset.color = c;
      b.addEventListener('click', () => {
        if (coloring) ink.crayon = c; else ink.color = c;
        if (ink.tool === 'eraser' || !coloring) ink.tool = 'pen'; // a 🪣 stays a 🪣
        updateButtons();
      });
      colorsEl.appendChild(b);
    });
  }
  const currentColor = () => (isColoring() ? ink.crayon : ink.color);

  $('#btn-fill').addEventListener('click', () => { ink.tool = ink.tool === 'fill' ? 'pen' : 'fill'; updateButtons(); });
  $('#btn-size').addEventListener('click', () => {
    ink.size = (ink.size + 1) % CRAYON_SIZES.length;
    store.set('crayonSize', ink.size);
    if (ink.tool !== 'pen') ink.tool = 'pen';
    updateButtons();
    toast(['Thin crayon', 'Middle crayon', 'Fat crayon'][ink.size] + ' 🖍️');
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
    toast(fingerDraws ? 'Fingers can draw now ☝️' : 'Only the pen draws now ✏️');
  });
  $('#btn-done').addEventListener('click', () => {
    const id = `${ink.mode}:${ink.index}`;
    const on = !doneSet().has(id);
    setDone(id, on);
    updateButtons();
    if (on) celebrate();
  });
  $('#btn-big').addEventListener('click', () => {
    store.set('bigLetters', !ink.big);
    showSheet(ink.mode, ink.index);
    toast(!ink.big ? 'The whole page 📝' : isNumbers(ink.mode) ? 'One big number 🔍' : 'One big letter 🔍');
  });
  $('#btn-new').addEventListener('click', () => showSheet(ink.mode, ink.index));
  const pageCount = () => MODES[ink.mode].count;
  $('#btn-prev').addEventListener('click', () => go(ink.mode, (ink.index + pageCount() - 1) % pageCount()));
  $('#btn-next').addEventListener('click', () => go(ink.mode, (ink.index + 1) % pageCount()));

  function updateButtons() {
    const paint = ink.tool === 'pen' || (ink.tool === 'fill' && isColoring());
    document.querySelectorAll('.swatch').forEach((b) => {
      const on = paint && b.dataset.color === currentColor();
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    });
    $('#btn-eraser').classList.toggle('on', ink.tool === 'eraser');
    $('#btn-fill').classList.toggle('on', ink.tool === 'fill');
    $('#btn-fill').style.setProperty('--c', ink.crayon);
    $('#btn-size').style.setProperty('--d', [8, 15, 24][ink.size] + 'px');
    $('#btn-size').style.setProperty('--c', ink.crayon);
    $('#btn-undo').disabled = !ink.history.length;
    $('#btn-finger').classList.toggle('on', allowFinger());
    $('#btn-finger').title = allowFinger() ? 'Fingers can draw (tap for pen only)' : 'Pen only (tap to let fingers draw)';
    // The button shows what a tap opens.
    const other = ink.big ? 'Whole page' : isNumbers(ink.mode) ? 'One big number' : 'One big letter';
    $('#btn-big').textContent = ink.big ? '📝' : '🔍';
    $('#btn-big').title = other;
    $('#btn-big').setAttribute('aria-label', other);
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

  function glyphTile(ch, number) {
    const w = textWidth(ch);
    // Letters leave room for descenders; numbers sit centred and two-digit
    // numbers get a wider view.
    const vw = number ? Math.max(130, w + 24) : 140;
    const vh = number ? vw : 180;
    const cy = number ? 50 : 75;
    const svg = el('svg', { viewBox: `${(w - vw) / 2} ${cy - vh / 2} ${vw} ${vh}`, 'aria-hidden': 'true' });
    drawText(svg, ch, 0, 0, 1, { color: 'currentColor', sw: 10 });
    return svg;
  }

  function bnTile(ch) {
    const G = BN_STROKES[ch];
    const v = Math.max(G.w, G.bot - G.top, 110) + 16;
    const cy = (G.top + G.bot) / 2;
    const svg = el('svg', { viewBox: `${(G.w - v) / 2} ${cy - v / 2} ${v} ${v}`, 'aria-hidden': 'true' });
    bnLetter(svg, G, 0, 0, 1, { color: 'currentColor', sw: 10 });
    return svg;
  }

  function extraTile(M, i) {
    const t = M.tile(i);
    if (typeof t !== 'string') return t;
    const span = document.createElement('span');
    span.className = 'tile-emoji';
    span.textContent = t;
    return span;
  }

  // A home section for each extra set, after the built-in ones.
  function buildExtraSections() {
    const box = $('#extra-sets');
    if (box.childElementCount) return;
    for (const M of EXTRAS) {
      const set = document.createElement('div');
      set.className = 'set';
      set.id = `set-${M.id}`;
      set.style.setProperty('--accent', M.accent || '#6366f1');
      set.innerHTML = `<div class="set-head"><h2><span class="chip chip-extra"></span> <span class="set-title"></span></h2>`
        + `<span class="count" id="count-${M.id}"></span></div><nav class="grid grid-extra" id="grid-${M.id}"></nav>`;
      set.querySelector('.chip').textContent = M.chip || '';
      set.querySelector('.set-title').textContent = M.title;
      if (M.subtitle) {
        const sm = document.createElement('small');
        sm.textContent = M.subtitle;
        set.querySelector('h2').appendChild(sm);
      }
      box.appendChild(set);
    }
  }

  // The built-in sets' cover colours and chips (the extras bring their own).
  const COVERS = {
    upper: ['#6366f1', 'ABC'], lower: ['#f97316', 'abc'], en: ['#16a34a', '123'],
    bn: ['#db2777', '১২৩'], sw: ['#ea580c', 'অআই'], bj: ['#0891b2', 'কখগ'],
  };
  const hasBn = (str) => /[\u0980-\u09ff]/.test(str);

  // A gold star sticker, drawn once and copied wherever a star is earned.
  const STAR = (() => {
    const pts = [];
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? 4.4 : 10.5;
      const a = (k * 36 - 90) * Math.PI / 180;
      pts.push(`${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a) + 0.8).toFixed(2)}`);
    }
    return `<svg class="sticker" viewBox="-13 -13 26 26" aria-hidden="true"><path d="M${pts.join(' L')}Z"/></svg>`;
  })();

  // The app's name, written with the same letters the child traces, on the
  // same four lines as the worksheet rows. It writes itself the first time
  // the home page opens.
  const AMPERSAND = 'M70 100 L24 40 C12 24 18 2 36 2 C52 2 58 18 50 30 C42 42 14 54 12 74 C10 92 22 101 37 101 C52 101 62 92 70 76';
  let titleWritten = false;
  function writeTitle() {
    const svg = $('#title-ink');
    if (svg.childElementCount) return;
    const gap = 46;
    const wT = textWidth('Trace');
    const xA = wT + gap;
    const xW = xA + 72 + gap;
    const total = xW + textWidth('Write');
    svg.setAttribute('viewBox', `-24 -14 ${total + 48} 178`);
    const rule = (y, c) => el('line', { x1: -3000, x2: 3000, y1: y, y2: y, stroke: c, 'stroke-width': 2.4, class: 'rule' }, svg);
    rule(0, '#e8915f'); rule(50, '#7cc0e0'); rule(100, '#7cc0e0'); rule(150, '#e8915f');
    const ink = { color: '#2a2b30', sw: 9 };
    const paths = drawText(svg, 'Trace', 0, 0, 1, ink).map((p) => p.el);
    drawText(svg, ' ', xA, 0, 1, ink); // an empty group, styled like the letters
    paths.push(el('path', { d: AMPERSAND }, svg.lastChild));
    paths.push(...drawText(svg, 'Write', xW, 0, 1, ink).map((p) => p.el));
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (titleWritten || still) return;
    titleWritten = true;
    svg.classList.add('writing');
    let t = 0.25;
    for (const p of paths) {
      const len = p.getTotalLength();
      p.setAttribute('pathLength', '1');
      p.style.animationDelay = `${t.toFixed(2)}s`;
      p.style.animationDuration = `${(0.12 + len / 900).toFixed(2)}s`;
      t += 0.1 + len / 1100;
    }
  }

  // One exercise book per set. Tapping a book turns to its section.
  function buildShelf(done) {
    const shelf = $('#shelf');
    shelf.innerHTML = '';
    for (const mode of Object.keys(MODES)) {
      const M = MODES[mode];
      const [accent, chip] = COVERS[mode] || [M.accent || '#6366f1', M.chip || ''];
      let n = 0;
      for (let i = 0; i < M.count; i++) if (done.has(`${mode}:${i}`)) n++;
      const b = document.createElement('button');
      b.className = 'book';
      b.style.setProperty('--accent', accent);
      b.innerHTML = '<span class="book-label"><span class="book-chip"></span><span class="book-title"></span>'
        + `<span class="book-count">${STAR}<span></span></span></span>`;
      b.querySelector('.book-chip').textContent = chip;
      b.querySelector('.book-title').textContent = M.title;
      b.querySelector('.book-count span').textContent = `${n} of ${M.count}`;
      if (hasBn(chip)) b.querySelector('.book-chip').lang = 'bn';
      if (hasBn(M.title)) b.querySelector('.book-title').lang = 'bn';
      b.setAttribute('aria-label', `${M.title}: ${n} of ${M.count} stars`);
      b.addEventListener('click', () => {
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        $(`#set-${mode}`).scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
      });
      shelf.appendChild(b);
    }
  }

  function buildHome() {
    buildExtraSections();
    writeTitle();
    const done = doneSet();
    buildShelf(done);
    let stars = 0;
    for (const mode of Object.keys(MODES)) {
      const grid = $(`#grid-${mode}`);
      grid.innerHTML = '';
      for (let i = 0; i < MODES[mode].count; i++) {
        const ch = MODES[mode].label(i);
        const a = document.createElement('a');
        a.className = 'tile';
        if (mode === 'upper' || mode === 'lower') a.classList.add('ruled');
        a.href = `#/${mode}/${i}`;
        a.setAttribute('aria-label', `${MODES[mode].title}: ${ch}`);
        a.appendChild(MODES[mode].extra ? extraTile(MODES[mode], i)
          : isAlphabet(mode) ? bnTile(ch) : glyphTile(ch, isNumbers(mode)));
        if (done.has(`${mode}:${i}`)) a.insertAdjacentHTML('beforeend', `<span class="badge star">${STAR}</span>`);
        else if (store.get(sheetKey(mode, i), null) || store.get(bigKey(mode, i), null)) a.insertAdjacentHTML('beforeend', '<span class="badge">✏️</span>');
        grid.appendChild(a);
      }
      let n = 0;
      for (let i = 0; i < MODES[mode].count; i++) if (done.has(`${mode}:${i}`)) n++;
      stars += n;
      $(`#count-${mode}`).innerHTML = `${STAR}<span>${n} of ${MODES[mode].count}</span>`;
    }
    $('#stars-total').innerHTML = stars
      ? `${STAR}<span>${stars} ${stars === 1 ? 'star' : 'stars'} in your book</span>`
      : `${STAR}<span>Finish a page, then tap the star to stick one here</span>`;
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
    ink.big = showsBig(mode);
    ink.history = [];
    const fresh = isFresh(mode, i);
    ink.strokes = fresh ? [] : store.get(inkKey(), []);
    active = null;
    $('#btn-new').hidden = !fresh;
    $('#btn-big').hidden = !hasBig(mode);
    const coloring = !!MODES[mode].coloring;
    buildPalette(coloring);
    $('#btn-fill').hidden = !coloring;
    $('#btn-size').hidden = !coloring;
    if (!coloring && ink.tool === 'fill') ink.tool = 'pen';
    paper.classList.toggle('coloring', coloring);
    document.body.classList.toggle('coloring', coloring);
    const label = MODES[mode].label(i);
    $('#sheet-title').textContent = label;
    document.title = `${MODES[mode].title}: ${label} · Trace & Write`;
    buildSheet($('#page'), mode, i, ink.big);
    areas.job++; // forget the last page's areas
    areas.lab = null;
    if (coloring) mapAreas($('#page'));
    fit();
    updateButtons();
    inkChanged();
    if (coloring && !store.get('crayonTip', false)) {
      store.set('crayonTip', true);
      toast('Your crayon stays inside the lines 🖍️');
    }
  }

  function showHome() {
    document.body.classList.remove('on-sheet', 'coloring');
    $('#sheet').hidden = true;
    $('#home').hidden = false;
    ink.mode = null;
    document.title = 'Trace & Write · ABC and 123 handwriting worksheets';
    buildHome();
  }

  function route() {
    const m = location.hash.match(/^#\/([a-z]+)\/(\d+)$/);
    if (m && MODES.hasOwnProperty(m[1]) && +m[2] < MODES[m[1]].count) showSheet(m[1], +m[2]);
    else showHome();
  }

  window.addEventListener('hashchange', route);
  window.addEventListener('resize', () => {
    if (!ink.mode) return;
    // A window that grew or shrank past phone size (a folding phone, split
    // screen) swaps the page, but never in the middle of a stroke or a print.
    const swap = $('#btn-big').hidden === hasBig(ink.mode);
    if (swap && !active && !matchMedia('print').matches) showSheet(ink.mode, ink.index);
    else fit();
  });
  setupCounter();
  route();
})();
