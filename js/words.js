// First Words: short words to read and write, after the single letters. Each
// page has three words that rhyme (cat, hat, bat) or share a middle sound.
// For every word: its picture, the dotted word to trace, the word with one
// letter missing, and an empty row to write it alone.
// The pages are fixed, so the child's writing is saved per page.
(function () {
  'use strict';

  const ACCENT = '#0d9488';
  const TINT = '#ecfdf9';
  const INK = '#1f2937';

  // `part` is what the words share; it is coloured in the model words.
  // `miss` is the place of the missing letter: 0 first, 1 middle, 2 last.
  const PAGES = [
    { part: 'at', miss: 0, words: [['cat', '🐱'], ['hat', '🎩'], ['bat', '🦇']] },
    { part: 'an', miss: 2, words: [['van', '🚐'], ['pan', '🍳'], ['man', '👨']] },
    { part: 'ap', miss: 1, words: [['cap', '🧢'], ['map', '🗺️'], ['nap', '😴']] },
    { part: 'en', miss: 0, words: [['hen', '🐔'], ['pen', '🖊️'], ['ten', '🔟']] },
    { part: 'e', miss: 2, words: [['bed', '🛏️'], ['leg', '🦵'], ['web', '🕸️']] },
    { part: 'i', miss: 1, words: [['pig', '🐷'], ['pin', '📌'], ['six', '6️⃣']] },
    { part: 'o', miss: 2, words: [['dog', '🐶'], ['fox', '🦊'], ['box', '📦']] },
    { part: 'ut', miss: 1, words: [['nut', '🥜'], ['hut', '🛖'], ['cut', '✂️']] },
    { part: 'u', miss: 2, words: [['sun', '☀️'], ['bus', '🚌'], ['cup', '☕']] },
    { part: 'u', miss: 0, words: [['bug', '🐞'], ['run', '🏃'], ['hug', '🤗']] },
  ];

  // Page frame (viewBox 0 0 1000 1333). Each word has a picture on the left and
  // two writing rows on the right, larger than the rows of the letter pages.
  const TOP = 168; // below the title and instruction
  const STEP = 360; // from one word to the next
  const S = 1.08; // glyph units -> page units in the rows
  const ROW_H = 150 * S;
  const GAP = 12; // between the two rows of a word
  const PIC_X = 135; // middle of the picture
  const X = 240; // the rows
  const W = 720;
  const SLOT = 78; // the empty place, in glyph units: wide enough for any letter
  const SPACE = 24; // between the letters beside it

  // Like the book's rows (rowBox in app.js), but larger.
  function row(svg, api, y) {
    for (const k of [1, 2]) {
      api.el('line', { x1: X, x2: X + W, y1: y + 50 * S * k, y2: y + 50 * S * k, stroke: '#7cc0e0', 'stroke-width': 1.6 }, svg);
    }
    api.el('rect', { x: X, y, width: W, height: ROW_H, fill: 'none', stroke: '#e8915f', 'stroke-width': 1.8 }, svg);
  }

  // The picture with its word below, the shared letters in colour.
  function picture(svg, api, y, word, emoji, part) {
    api.emoji(svg, emoji, PIC_X, y + 92, 150);
    const s = 0.8;
    const at = word.indexOf(part);
    const x = PIC_X - api.textWidth(word) * s / 2;
    [[0, at], [at, at + part.length], [at + part.length, word.length]].forEach(([a, b], k) => {
      if (a === b) return;
      const before = api.textWidth(word.slice(0, b)) - api.textWidth(word.slice(a, b));
      api.drawText(svg, word.slice(a, b), x + before * s, y + 204, s, { color: k === 1 ? ACCENT : INK, sw: 8 });
    });
  }

  // The word with an empty box for the missing letter, centred on cx.
  function missing(svg, api, y, word, miss, cx) {
    const wide = [...word].map((ch, k) => (k === miss ? SLOT : api.textWidth(ch)));
    let x = cx - (wide.reduce((a, b) => a + b) + 2 * SPACE) * S / 2;
    [...word].forEach((ch, k) => {
      if (k === miss) {
        api.el('rect', {
          x, y: y + 8, width: SLOT * S, height: ROW_H - 16, rx: 12, fill: TINT,
          stroke: ACCENT, 'stroke-width': 3, 'stroke-dasharray': '9 7', 'stroke-linecap': 'round',
        }, svg);
      } else api.drawText(svg, ch, x, y, S, { color: INK, sw: 8 });
      x += (wide[k] + SPACE) * S;
    });
  }

  function wordBlock(svg, api, y, [word, emoji], p) {
    picture(svg, api, y, word, emoji, p.part);
    // First row: trace the word, then fill in the missing letter.
    missing(svg, api, y, word, p.miss, X + W * 0.75);
    row(svg, api, y);
    api.el('line', { x1: X + W / 2, x2: X + W / 2, y1: y, y2: y + ROW_H, stroke: '#e8915f', 'stroke-width': 1.8 }, svg);
    const x = X + W / 4 - api.textWidth(word) * S / 2;
    api.startDots(svg, api.drawText(svg, word, x, y, S, Object.assign({}, api.DOTTED, { sw: 6, dotGap: 10.5 })));
    // Second row: write it alone.
    row(svg, api, y + ROW_H + GAP);
  }

  // Tile: the first word of the page with its picture.
  const NS = 'http://www.w3.org/2000/svg';
  function tile(p) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('aria-hidden', 'true');
    const [word, emoji] = p.words[0];
    for (const [s, y, size] of [[emoji, 52, 54], [word, 94, 40]]) {
      const t = document.createElementNS(NS, 'text');
      const attrs = { x: 50, y, 'font-size': size, 'font-weight': 700, 'text-anchor': 'middle', fill: 'currentColor' };
      for (const k in attrs) t.setAttribute(k, attrs[k]);
      t.textContent = s;
      svg.appendChild(t);
    }
    return svg;
  }

  (window.EXTRA_SETS = window.EXTRA_SETS || []).push({
    id: 'words',
    title: 'First Words',
    chip: '🐱',
    accent: ACCENT,
    place: 'abc',
    subtitle: 'Read, trace and write short words',
    count: PAGES.length,
    label: (i) => PAGES[i].words[0][0], // one word: the toolbar has no room for more
    tile: (i) => tile(PAGES[i]),
    build(svg, i, api) {
      const p = PAGES[i];
      api.header(svg, 'First Words');
      const t = api.el('text', { x: 40, y: 104, 'font-size': 46, 'font-weight': 800, fill: INK }, svg);
      t.append('Words with ');
      api.el('tspan', { fill: ACCENT }, t).textContent = p.part;
      api.el('text', { x: 42, y: 144, 'font-size': 25, 'font-weight': 600, fill: '#6b7280' }, svg)
        .textContent = 'Trace the word. Fill the empty box. Then write it yourself!';
      p.words.forEach((w, k) => wordBlock(svg, api, TOP + k * STEP, w, p));
      api.pageNumber(svg, i + 1);
    },
  });
})();
