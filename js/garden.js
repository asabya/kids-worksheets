// The home page: Daisy's garden. One scene with four places to tap; a place
// opens to its sets, and a set opens to its pages. Every finished page grows a
// flower. js/app.js calls GARDEN.show(view, sets, tile) with the data, and
// GARDEN.cheer(box) when a worksheet is finished.
(function () {
  'use strict';

  const INK = '#2b2350';
  const BN = 'font-family="Kohinoor Bangla, Bangla Sangam MN, Noto Sans Bengali, sans-serif"';
  const isBn = (s) => /[\u0980-\u09ff]/.test(s);
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => document.querySelector(s);

  // The places. A set says where it lives with its `place`; the ids are also
  // used in the URL (#/<place>), so no set may have the same id.
  const PLACES = [
    { id: 'abc', name: 'ABC & 123', color: '#ffd23f' },
    { id: 'bangla', name: 'বাংলা', color: '#ff7fb6' },
    { id: 'art', name: 'Art', color: '#ff9f45' },
    { id: 'puzzles', name: 'Puzzles', color: '#b794ff' },
  ];
  const placeOf = (set) => PLACES.find((p) => p.id === set.place) || PLACES[PLACES.length - 1];

  // ---------------------------------------------------------------------------
  // Pictures: one for each set (0..100 box) and one for each place (0..200 box)
  // ---------------------------------------------------------------------------
  const st = `stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
  const txt = (s, x, y, size, fill, extra) =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${fill || INK}" ${isBn(s) ? BN : ''} ${extra || ''}>${s}</text>`;
  const face = (x, y, k) => `<g fill="${INK}"><circle cx="${x - 5 * k}" cy="${y}" r="${1.9 * k}"/><circle cx="${x + 5 * k}" cy="${y}" r="${1.9 * k}"/></g>`
    + `<path d="M${x - 4 * k} ${y + 4 * k}q${4 * k} ${5 * k} ${8 * k} 0" fill="none" ${st}/>`;
  const block = (x, y, c, s) => `<g><rect x="${x}" y="${y}" width="38" height="38" rx="7" fill="${c}" ${st}/>${txt(s, x + 19, y + 29, 29, '#fff', `stroke="${INK}" stroke-width="4" paint-order="stroke"`)}</g>`;
  const balloon = (x, y, c, s) => `<path d="M${x} ${y + 20}Q${x - 4} ${y + 38} 50 95" fill="none" ${st}/><ellipse cx="${x}" cy="${y}" rx="17" ry="20" fill="${c}" ${st}/>${txt(s, x, y + 9, 25)}`;
  const kite = (x, y, c, s, r) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x} ${y + 24}q-8 9 0 16q7 8 -1 16" fill="none" ${st}/><path d="M${x} ${y - 25}L${x + 20} ${y}L${x} ${y + 25}L${x - 20} ${y}Z" fill="${c}" ${st}/>${txt(s, x, y + 7, 21)}</g>`;
  const petal = (r, c) => `<ellipse cx="50" cy="24" rx="15" ry="21" fill="${c}" ${st} transform="rotate(${r} 50 50)"/>`;
  const spiral = 'M61 47c0-7-11-7-11 1c0 12 20 11 20-3c0-19-31-18-31 3c0 27 42 25 42-3';
  const PIC = {
    upper: block(9, 53, '#ff5d5d', 'B') + block(53, 53, '#3fa9ff', 'C') + `<g>${block(31, 13, '#36c26e', 'A')}</g>`,
    lower: `<g fill="#7be36b" ${st}><circle cx="82" cy="66" r="15"/><circle cx="62" cy="58" r="16"/><circle cx="41" cy="65" r="17"/></g>`
      + `<path d="M12 27q-4-12-10-10M25 25q2-12 9-12" fill="none" ${st}/><circle cx="20" cy="45" r="20" fill="#ffd23f" ${st}/>${face(20, 43, 1.1)}`
      + txt('a', 41, 73, 24) + txt('b', 62, 67, 24) + txt('c', 82, 73, 22)
      + `<path d="M36 82v8M46 82v8M59 74v9M80 81v8M88 79v8" ${st}/>`,
    en: balloon(22, 34, '#ff7fb6', '1') + balloon(78, 34, '#5cc8ff', '3') + balloon(50, 26, '#ffd23f', '2'),
    bn: `<path d="M49 8V70" ${st}/><path d="M53 12Q92 34 88 62H53Z" fill="#fff" ${st}/><path d="M45 22Q16 40 14 62H45Z" fill="#ffd23f" ${st}/>${txt('১২', 69, 54, 22)}${txt('৩', 32, 56, 20)}`
      + `<path d="M6 69H94Q88 92 70 92H30Q12 92 6 69Z" fill="#ff5d5d" ${st}/>${face(50, 77, 1)}`,
    sw: [0, 60, 120, 180, 240, 300].map((r, i) => petal(r, i % 2 ? '#d9c2ff' : '#fff')).join('') + `<circle cx="50" cy="50" r="20" fill="#ffd23f" ${st}/>${txt('অ', 50, 58, 25)}`,
    bj: kite(22, 38, '#5cc8ff', 'ক', -14) + kite(78, 38, '#7be36b', 'গ', 14) + kite(50, 30, '#ffd23f', 'খ', 0),
    lines: `<path d="M6 82C22 40 38 96 46 66C52 38 24 40 34 58C42 72 58 60 62 50" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray=".1 8" stroke-linecap="round"/>`
      + `<g><g fill="#d9f3ff" ${st}><ellipse cx="68" cy="20" rx="9" ry="14" transform="rotate(-20 68 20)"/><ellipse cx="82" cy="20" rx="9" ry="14" transform="rotate(20 82 20)"/></g><ellipse cx="75" cy="42" rx="21" ry="16" fill="#ffd23f" ${st}/><path d="M66 28v28M60 31v22" ${st}/>${face(82, 40, .9)}</g>`,
    match: [[8, '#ff5d5d', 0], [54, '#ff5d5d', 1]].map(([x, c]) => `<g transform="translate(${x} 14)"><path d="M10 0H32V40L38 58Q38 70 26 70Q16 70 10 48Z" fill="${c}" ${st}/><path d="M10 14H32M10 26H32" stroke="#fff" stroke-width="6"/><path d="M10 0H32V40L38 58Q38 70 26 70Q16 70 10 48Z" fill="none" ${st}/></g>`).join('')
      + `<path d="M44 34h16" stroke="${INK}" stroke-width="4" stroke-dasharray=".1 7" stroke-linecap="round"/>`,
    draw: `<path d="M8 88q12-16 22 0t22 0" fill="none" stroke="#3fa9ff" stroke-width="6" stroke-linecap="round"/><g><g transform="rotate(38 58 48)"><path d="M46 70L58 92L70 70Z" fill="#ffe2b8" ${st}/><path d="M54 84L58 92L62 84Z" fill="${INK}"/><rect x="46" y="14" width="24" height="56" fill="#ffd23f" ${st}/><path d="M46 14v-6q0-6 6-6h12q6 0 6 6v6Z" fill="#ff7fb6" ${st}/>${face(58, 38, 1)}</g></g>`,
    color: `<path d="M50 12C22 12 6 30 6 52C6 76 28 90 48 90C60 90 56 78 56 74C56 64 66 66 78 66C90 66 95 58 94 48C92 26 74 12 50 12Z" fill="#fff" ${st}/><g ${st}><circle cx="26" cy="48" r="8" fill="#ff5d5d"/><circle cx="38" cy="29" r="8" fill="#ffd23f"/><circle cx="59" cy="26" r="8" fill="#36c26e"/><circle cx="77" cy="40" r="8" fill="#3fa9ff"/><circle cx="31" cy="69" r="8" fill="#8b5cf6"/></g>`,
    maze: `<path d="M4 88Q2 78 14 78H70V56Q70 46 80 46Q94 46 94 60Q94 88 72 88Z" fill="#ffe08a" ${st}/><path d="M76 47L72 32M87 47L93 33" ${st}/><circle cx="72" cy="30" r="3" fill="${INK}"/><circle cx="94" cy="31" r="3" fill="${INK}"/>${face(83, 59, .8)}<circle cx="42" cy="50" r="32" fill="#ff7fb6" ${st}/><g transform="translate(-14 3)"><path d="${spiral}" fill="none" ${st}/></g>`,
    dots: (() => {
      const p = [...Array(10)].map((_, k) => { const a = (k * 36 - 90) * Math.PI / 180, r = k % 2 ? 20 : 43; return [50 + r * Math.cos(a), 53 + r * Math.sin(a)]; });
      return `<path d="M${p.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L')}Z" fill="#ffd23f"/><path d="M${p.slice(0, 7).map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L')}" fill="none" ${st}/>`
        + p.map((q) => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="4" fill="#ff5d5d" stroke="#fff" stroke-width="1.5"/>`).join('') + face(50, 50, 1.2);
    })(),
    copy: [[8, 8, '#ff5d5d', 0], [52, 8, '#5cc8ff', 90], [8, 52, '#7be36b', 270], [52, 52, '#ffd23f', 180]].map(([x, y, c, r]) => `<rect x="${x}" y="${y}" width="40" height="40" rx="5" fill="#fff" ${st}/><path d="M${x} ${y + 40}V${y}H${x + 40}Z" fill="${c}" ${st} transform="rotate(${r} ${x + 20} ${y + 20})"/>`).join(''),
    hidden: `<g><path d="M28 44L30 18L46 32H56L72 18L74 44Q74 66 51 66Q28 66 28 44Z" fill="#ff9f45" ${st}/>${face(51, 42, 1.4)}</g><path d="M8 92Q0 70 18 66Q22 52 38 60Q50 48 62 60Q78 50 84 66Q100 70 92 92Z" fill="#36c26e" ${st}/><g fill="#fff"><circle cx="26" cy="78" r="3.5"/><circle cx="54" cy="74" r="3.5"/><circle cx="78" cy="80" r="3.5"/></g>`,
    hunt: `<path d="M64 64L90 90" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M66 66L89 89" stroke="#ff5d5d" stroke-width="9" stroke-linecap="round"/><circle cx="42" cy="42" r="34" fill="#d9f3ff" ${st}/><g>${txt('R', 42, 58, 46, '#8b5cf6')}</g><path d="M20 36q4-12 14-16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
    words: `<g fill="#fff" ${st}><path d="M50 30Q28 14 6 24V84Q28 74 50 90Q72 74 94 84V24Q72 14 50 30Z"/><path d="M50 30V90"/></g><g><path d="M17 34L18 23L26 28H32L40 23L41 34Q43 51 29 51Q15 51 17 34Z" fill="#ff9f45" ${st}/>${face(29, 37, .8)}</g>${txt('cat', 28, 72, 20, '#0d9488')}<g><path d="M62 44V26H82V44Z" fill="#8b5cf6" ${st}/><path d="M62 39H82" stroke="#ffd23f" stroke-width="5"/><path d="M55 46H89" ${st} stroke-width="6"/></g>${txt('hat', 72, 72, 20, '#0d9488')}`,
    sums: `<path d="M19 20q1-8 8-10M65 20q1-8 8-10M88 20q1-8 8-10" fill="none" ${st}/><g ${st}><circle cx="19" cy="32" r="11.5" fill="#ff5d5d"/><circle cx="65" cy="32" r="11.5" fill="#7be36b"/><circle cx="88" cy="32" r="11.5" fill="#7be36b"/></g><path d="M42 25v14M35 32h14" ${st}/>${block(0, 54, '#ff5d5d', '1')}${block(57, 54, '#36c26e', '2')}`,
    bncount: `${[[22, 27], [50, 31], [78, 27]].map(([x, y]) => `<path d="M${x} ${y - 15}q3-8 11-8q-1 8-11 8Z" fill="#36c26e" ${st}/><path d="M${x} ${y - 15}C${x + 13} ${y - 17} ${x + 15} ${y + 2} ${x + 7} ${y + 11}C${x - 1} ${y + 19} ${x - 13} ${y + 12} ${x - 12} ${y}C${x - 11} ${y - 9} ${x - 6} ${y - 14} ${x} ${y - 15}Z" fill="#ffb020" ${st}/>`).join('')}<rect x="25" y="52" width="50" height="44" rx="9" fill="#fff" ${st}/>${txt('৩', 50, 87, 40, '#0d9488')}`,
    shapes: `<path d="M50 6L84 52H16Z" fill="#ffd23f" ${st}/><g><rect x="6" y="48" width="44" height="44" rx="4" fill="#3fa9ff" ${st}/>${face(28, 66, 1.3)}</g><g><circle cx="72" cy="69" r="24" fill="#ff5d5d" ${st}/>${face(72, 66, 1.3)}</g>`,
    next: [['#ff5d5d', 18, 26], ['#ffd23f', 50, 26], ['#ff5d5d', 82, 26], ['#ffd23f', 28, 72]].map(([c, x, y]) => `<g><circle cx="${x}" cy="${y}" r="${y > 50 ? 20 : 14}" fill="${c}" ${st}/>${y > 50 ? face(x, y - 2, 1.1) : ''}</g>`).join('')
      + `<rect x="56" y="52" width="40" height="40" rx="8" fill="#d9f3ff" ${st}/>${txt('?', 76, 83, 33, '#8b5cf6')}`,
  };
  // A set without a picture of its own shows its chip.
  const pic = (id, chip) => `<svg class="pic" viewBox="-3 -3 106 106" aria-hidden="true">${PIC[id] || txt(chip || '⭐', 50, 68, 52)}</svg>`;

  const sT = st.replace('"3"', '"4"');
  const LAND = {
    abc: `<path d="M82 196Q92 160 88 110H116Q112 160 124 196Z" fill="#b5713a" ${sT}/>`
      + `<g fill="#36c26e" ${sT}><circle cx="46" cy="82" r="36"/><circle cx="154" cy="82" r="36"/><circle cx="100" cy="48" r="44"/></g><path d="M40 82a30 30 0 0 1 24-30H140a34 34 0 0 1 26 50H50Z" fill="#36c26e"/>`
      + `<path d="M66 128V76H134V128Z" fill="#ffd23f" ${sT}/><path d="M56 80L100 42L144 80Z" fill="#ff5d5d" ${sT}/><path d="M90 128V104a10 10 0 0 1 20 0V128Z" fill="#7a4522" ${sT}/><path d="M50 128H150" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M92 134V192M112 134V192M92 148H112M92 164H112M92 180H112" stroke="#ffe2b8" stroke-width="5" stroke-linecap="round"/>`
      + [['A', 34, 78, '#ff5d5d'], ['b', 164, 74, '#5cc8ff'], ['1', 100, 24, '#ff9f45']].map(([s, x, y, c]) => `<circle cx="${x}" cy="${y}" r="17" fill="${c}" ${sT}/>${txt(s, x, y + 9, 26, '#fff', `stroke="${INK}" stroke-width="4" paint-order="stroke"`)}`).join(''),
    bangla: `<g class="rock"><path d="M98 18V140" ${sT}/><path d="M98 18L126 28L98 38Z" fill="#ff5d5d" ${sT}/><path d="M104 42Q176 70 168 126H104Z" fill="#fff" ${sT}/><path d="M92 54Q34 86 30 126H92Z" fill="#ffd23f" ${sT}/>${txt('অ', 132, 112, 48, '#d61f78')}${txt('১', 68, 116, 40)}<path d="M12 138H188Q178 182 142 182H58Q22 182 12 138Z" fill="#ff7fb6" ${sT}/><path d="M20 152H180" stroke="#fff" stroke-width="6"/>${face(100, 162, 1.5)}</g>`
      + `<path d="M0 178q12-12 25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0V200H0Z" fill="#3fa9ff"/><path d="M0 178q12-12 25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0" fill="none" stroke="#d9f3ff" stroke-width="5"/>`,
    art: `<path d="M100 26V8" ${sT}/><path d="M100 6L132 14L100 24Z" fill="#8b5cf6" ${sT}/><path d="M100 26Q74 74 12 92L26 188H174L188 92Q126 74 100 26Z" fill="#fff" ${sT}/><path d="M100 26Q86 70 58 84L66 188H26L12 92Q74 74 100 26ZM100 26Q114 70 142 84L134 188H174L188 92Q126 74 100 26Z" fill="#ff7a2f" ${sT}/><path d="M12 92q14 18 29 0t29 0t30 0t30 0t29 0t29 0" fill="#ffd23f" ${sT}/><path d="M76 188Q76 126 100 116Q124 126 124 188Z" fill="#7a2f8f" ${sT}/>`
      + [[78, '#3fa9ff', -8], [94, '#ff5d5d', 0], [110, '#36c26e', 8]].map(([x, c, r]) => `<g transform="rotate(${r} 100 190)"><path d="M${x} 190V152L${x + 6} 138L${x + 12} 152V190Z" fill="${c}" ${sT}/></g>`).join(''),
    puzzles: `<path d="M4 190Q8 62 100 56Q192 62 196 190Z" fill="#9b6cf5" ${sT}/><path d="M30 118q8-22 26-32M170 118q-6-20-20-28" fill="none" stroke="#cdb4ff" stroke-width="8" stroke-linecap="round"/><path d="M52 190V148a48 48 0 0 1 96 0V190Z" fill="#ffd23f" ${sT}/><path d="M64 190V150a36 36 0 0 1 72 0V190Z" fill="#4a2a8a" ${sT}/>`
      + `<g><path d="M78 190V160Q70 124 82 122Q92 122 94 148H106Q108 122 118 122Q130 124 122 160V190Z" fill="#fff" ${sT}/>${face(100, 164, 1.8)}</g>`
      + `<path d="M84 44a16 16 0 1 1 22 15q-6 3-6 9" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M84 44a16 16 0 1 1 22 15q-6 3-6 9" fill="none" stroke="#7be36b" stroke-width="9" stroke-linecap="round"/><circle cx="100" cy="84" r="7" fill="#7be36b" ${sT}/><path d="M12 190v-18h14v18Z" fill="#fff" ${sT}/><path d="M0 174q18-34 38 0Z" fill="#ff5d5d" ${sT}/>`,
  };
  const land = (id) => `<svg class="land" viewBox="-4 -4 208 208" aria-hidden="true">${LAND[id]}</svg>`;

  // ---------------------------------------------------------------------------
  // Movement
  // ---------------------------------------------------------------------------

  // Plays a one-off CSS animation: the class goes on, and off when it ends.
  function play(node, cls) {
    if (still()) return;
    node.classList.remove(cls);
    void node.getBoundingClientRect(); // restart it if it is still playing
    node.classList.add(cls);
    const end = (e) => {
      if (e.target !== node) return; // a part inside it, such as Daisy's arm
      node.classList.remove(cls);
      node.removeEventListener('animationend', end);
    };
    node.addEventListener('animationend', end);
  }

  // Daisy is the coloring set's own picture. She waves when the garden opens
  // and does a different trick each time she is tapped.
  function daisySvg() {
    const svg = window.EXTRA_SETS.find((x) => x.id === 'color').tile(0);
    svg.querySelectorAll('text').forEach((t) => t.remove());
    return svg;
  }
  const TRICKS = ['jump', 'spin', 'giggle'];
  let trick = 0;
  function addDaisy(button) {
    const svg = daisySvg();
    button.appendChild(svg);
    button.addEventListener('click', () => {
      if (TRICKS.some((t) => svg.classList.contains(t))) return; // let her finish
      play(svg, TRICKS[trick++ % TRICKS.length]);
    });
    setTimeout(() => play(svg.querySelector('.arm'), 'wave'), 900);
  }

  // Daisy comes up from the bottom of a finished worksheet and cheers.
  let cheering = 0;
  function cheer(box) {
    if (!box.firstChild) box.appendChild(daisySvg());
    clearTimeout(cheering);
    box.classList.add('up');
    setTimeout(() => {
      play(box.firstChild, 'jump');
      play(box.querySelector('.arm'), 'wave');
    }, 350);
    cheering = setTimeout(() => box.classList.remove('up'), 2600);
  }

  // Now and then one place hops, to say "tap me".
  function hopNowAndThen() {
    setInterval(() => {
      if (document.hidden || $('#home').hidden || $('#garden').inert) return;
      const all = document.querySelectorAll('#garden .land');
      play(all[Math.floor(Math.random() * all.length)], 'hop');
    }, 3200);
  }

  // ---------------------------------------------------------------------------
  // The garden
  // ---------------------------------------------------------------------------

  // The app's name in the letters the child traces, fat and colourful. It
  // writes itself when the app opens.
  const AMPERSAND = 'M70 100 L24 40 C12 24 18 2 36 2 C52 2 58 18 50 30 C42 42 14 54 12 74 C10 92 22 101 37 101 C52 101 62 92 70 76';
  const TITLE_COLORS = ['#ff4f4f', '#ff8a1f', '#ffc800', '#2fbf62', '#2f9bff', '#8b5cf6', '#ff4f9e'];
  function titleSvg() {
    let x = 0, n = 0, delay = 0.2, back = '', front = '';
    for (const ch of 'Trace & Write') {
      if (ch === ' ') { x += 26; continue; }
      const g = ch === '&' ? { s: [AMPERSAND], w: 72 } : GLYPHS[ch];
      for (const d of g.s) {
        const path = `<path d="${d}" transform="translate(${x} 0)"`;
        back += `${path}/>`;
        front += `${path} pathLength="1" stroke="${TITLE_COLORS[n % TITLE_COLORS.length]}" style="animation-delay:${delay.toFixed(2)}s"/>`;
        delay += 0.09;
      }
      n++;
      x += g.w + 24;
    }
    return `<svg viewBox="-22 -24 ${x + 20} 150" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">`
      + `<g stroke="${INK}" stroke-width="35">${back}</g><g stroke="#fff" stroke-width="27">${back}</g>`
      + `<g class="write" stroke-width="16">${front}</g></svg>`;
  }

  const langOf = (s) => (isBn(s) ? ' lang="bn"' : '');
  const safe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const pill = (s) => `<span class="pill"${langOf(s)}>${safe(s)}</span>`;

  function buildGarden() {
    $('#garden-title').insertAdjacentHTML('beforeend', titleSvg());
    addDaisy($('#daisy'));
    $('#places').innerHTML = PLACES.map((p) => `<a class="place" href="#/${p.id}">${land(p.id)}${pill(p.name)}</a>`).join('');
    // A place or set opens out of the thing that was tapped.
    $('#home').addEventListener('click', (e) => {
      const a = e.target.closest('.place, .choice');
      if (!a) return;
      const r = a.getBoundingClientRect();
      tapped = [r.left + r.width / 2, r.top + r.height / 2];
    });
    hopNowAndThen();
  }

  // One flower for each finished page. New ones grow while you watch.
  const MOST_FLOWERS = 24;
  const flower = (k, grow) => {
    const c = ['#ff4f9e', '#ffffff', '#ffd23f', '#ff7a2f', '#b794ff'][k % 5];
    return `<svg class="flower${grow ? ' grow' : ''}" viewBox="0 0 40 70" style="--h:${[0, 14, 6, 18, 9][(k * 3) % 5]}px" aria-hidden="true"><path d="M20 26V70M20 56q-12-2-13-12q12 0 13 12" fill="#1f9d4d" stroke="#1f9d4d" stroke-width="4"/>`
      + [0, 72, 144, 216, 288].map((r) => `<ellipse cx="20" cy="10" rx="7" ry="9" fill="${c}" stroke="${INK}" stroke-width="1.6" transform="rotate(${r} 20 20)"/>`).join('')
      + `<circle cx="20" cy="20" r="6" fill="${c === '#ffd23f' ? '#ff7a2f' : '#ffd23f'}" stroke="${INK}" stroke-width="1.6"/></svg>`;
  };
  let planted = null; // flowers seen so far; null until the garden first opens
  function plant(n) {
    const before = planted == null ? n : planted;
    planted = n;
    let html = '';
    for (let k = Math.max(0, n - MOST_FLOWERS); k < n; k++) html += flower(k, k >= before);
    $('#flowers').innerHTML = html;
    $('#flower-count').textContent = n ? `${n} ${n === 1 ? 'flower' : 'flowers'}` : 'Finish a page to grow a flower';
    if (n > before) play($('#daisy svg'), 'jump');
  }

  // ---------------------------------------------------------------------------
  // Screens over the garden: a place with its sets, or a set with its pages
  // ---------------------------------------------------------------------------

  let tapped = null;
  const scrolled = {}; // where each screen was scrolled to, for coming back

  function buildScreen(view, sets, tile) {
    const set = sets.find((s) => s.id === view);
    const place = set ? placeOf(set) : PLACES.find((p) => p.id === view);
    const name = set ? set.title : place.name;
    const screen = document.createElement('div');
    screen.className = 'screen';
    screen.dataset.view = view;
    screen.style.setProperty('--place', place.color);
    screen.innerHTML = `<header><a class="back" href="#/${set ? place.id : ''}" aria-label="Back"><svg viewBox="0 0 40 40" aria-hidden="true">`
      + `<path d="M25 7L11 20L25 33" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg></a>`
      + `${set ? pic(set.id, set.chip) : land(place.id)}<h2${langOf(name)}>${safe(name)}${set && set.subtitle ? `<small>${safe(set.subtitle)}</small>` : ''}</h2>`
      + `${set ? `<span class="count">${set.star}<span>${set.done} of ${set.count}</span></span>` : ''}</header>`;
    const box = document.createElement('nav');
    if (set) {
      box.className = 'pages';
      box.style.setProperty('--accent', set.accent || '#6366f1');
      for (const i of set.order) box.appendChild(tile(set.id, i));
    } else {
      const here = sets.filter((s) => placeOf(s) === place);
      box.className = `choices${here.length > 4 ? ' many' : ''}`;
      box.innerHTML = here.map((s) => `<a class="choice" href="#/${s.id}">${pic(s.id, s.chip)}${pill(s.title)}</a>`).join('');
    }
    screen.appendChild(box);
    return screen;
  }

  let built = false;
  // view: '' for the garden, or the id of a place or a set.
  // sets: [{ id, title, subtitle, chip, accent, place, count, order, done, star }]
  // tile(id, i): the link to page i of a set.
  function show(view, sets, tile) {
    const first = !built;
    if (first) { built = true; buildGarden(); }
    const from = tapped;
    tapped = null;
    const old = [...document.querySelectorAll('.screen')];
    for (const s of old) scrolled[s.dataset.view] = s.scrollTop;
    $('#garden').inert = !!view;
    document.body.classList.toggle('on-screen', !!view);
    if (!view) {
      old.forEach((s) => s.remove());
      plant(sets.reduce((n, s) => n + s.done, 0));
      return;
    }
    const screen = buildScreen(view, sets, tile);
    $('#home').appendChild(screen);
    const clear = () => old.forEach((s) => s.remove());
    if (from) {
      screen.style.setProperty('--x', `${from[0]}px`);
      screen.style.setProperty('--y', `${from[1]}px`);
      screen.classList.add('opening');
      old.forEach((s) => { s.inert = true; });
      screen.addEventListener('animationend', (e) => {
        if (e.target !== screen) return;
        screen.classList.remove('opening');
        clear();
      });
    } else {
      clear();
      screen.scrollTop = scrolled[view] || 0;
    }
    if (!first) screen.querySelector('.back').focus({ preventScroll: true });
  }

  window.GARDEN = { PLACES, placeOf, show, cheer };
})();
