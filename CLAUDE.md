# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Trace & Write": handwriting, tracing, matching, drawing and coloring worksheets
for a child using an **iPad Air (4th gen, 820 × 1180 pt, 2× pixels) with an Apple
Pencil**, in Safari or added to the Home Screen. Design and check every layout
for that screen, upright and sideways. It is published on GitHub Pages from
`main` at the repository root.

## Commands

Plain static files: no build step, package manager, linter or test suite.

```sh
python3 -m http.server 8000          # run locally, open http://localhost:8000
node -e "new Function(require('fs').readFileSync('js/app.js','utf8'))"   # syntax check a file
```

Pages are routed as `#/<set id>/<page index>`, e.g. `index.html#/color/0`.
`#/<place id>` (`abc`, `bangla`, `art`, `puzzles`) and `#/<set id>` open that
part of the home page.
To see a page at iPad size without a device, use headless Chrome:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --window-size=820,1180 --virtual-time-budget=3000 --screenshot=/tmp/shot.png \
  "http://localhost:8000/index.html#/color/0"
```

To test Pencil input, serve a harness page from the same origin that loads the
app in an iframe and dispatches `PointerEvent`s with `pointerType: 'pen'` on
`#ink`. Then read `localStorage` (keys `kw1:ink:<set>:<i>`) or screenshot it.

`js/bangla-glyphs.js` is generated: rebuild it with `tools/bangla_glyphs.py`
(see the docstring there for the pip packages and the font). Never edit it by hand.

## Architecture

Scripts are classic `<script>` tags in `index.html`, loaded in order. Each file
is an IIFE that shares data through `window`:

- `js/glyphs.js` → `window.GLYPHS`, `GLYPH_GAP`: single-stroke English letters
  and digits in writing order (glyph units: y 0 top line, 50 midline, 100
  baseline, 150 descender).
- `js/bangla-glyphs.js` → `BN_STROKES`, `BN_WORD_STROKES`. `js/bangla.js` →
  `BANGLA` (letters, picture words, stroke starts in the same glyph units).
- `js/lines.js`, `js/matching.js`, `js/drawing.js`, `js/coloring.js` each push
  one **extra set** onto `window.EXTRA_SETS`. These must load before `js/app.js`.
- `js/garden.js` → `window.GARDEN`: the home page (places, set pictures, Daisy,
  flowers, page lists). `app.js` calls `GARDEN.show(view, sets, tile)`.
- `js/showme.js` → `window.SHOW_ME`: the ▶ demo on letter and number pages. The
  page builders in `app.js` set `demo` (strokes and the button's place).
- `js/app.js` holds everything else: the built-in sets (capital and small
  letters, English and Bengali numbers, স্বরবর্ণ, ব্যঞ্জনবর্ণ), page builders,
  the ink layer, toolbar, storage and hash routing.

### Extra sets (the plug-in contract)

The contract is documented at the top of `js/app.js` (`MODES`, `EXTRAS`):
`{ id, title, chip, accent, place, subtitle?, count, label(i), tile(i), build(svg, i, api), order?, fresh?, onInk?, coloring? }`.
A new set needs no changes to `app.js`: add a file, register it and add its
`<script>` tag before `app.js`. `place` puts it in one of the garden's places;
its picture goes in `PIC` in `js/garden.js` (without one, the chip is shown).
`build` draws into the page `<svg>` (viewBox `0 0 1000 1333`) through the `api` object: the `el` element maker, stroke-font
text, writing rows, `header`, `pageNumber`, random helpers, `toast` and
`celebrate`. `order` lists the page indexes in the order to show them. Writing
and stars are saved by index, so add new pages at the end and use `order` to
move them. `fresh` pages are new each time they open and are never saved.
`onInk` runs after each stroke, undo and clear (matching uses it to tick
correct lines).

### Page and ink

`#paper` stacks the page `<svg id="page">` and a `<canvas id="ink">`. The ink
canvas is on top, except on coloring pages, where the svg lies over the canvas
with `pointer-events: none`. Strokes are `{c, w, pts:[[x, y, pressure]], f?}`
in page units and are redrawn on every resize. The ink layer handles
palm rejection (touch is ignored once a Pencil has been seen), a whole-stroke
eraser and undo history. Writing and ⭐ "done" marks are saved in
`localStorage` with the prefix `kw1:`.

### Coloring mode (`coloring: true`)

The Pencil becomes a crayon (`CRAYONS`, `CRAYON_SIZES`, 🪣 fill, size button,
crayon row or column via `body.coloring` CSS). When a coloring page opens,
`mapAreas` turns the page svg into an image and draws it on an offscreen
canvas, one pixel per page unit. It then labels every enclosed area. Each
stroke is cut to the area where its first point lies: `paintStroke` draws to a
scratch canvas, then applies the area mask with `destination-in`. A fill is a
stroke with `f: 1`. The area is not stored; it is worked out again from
`pts[0]` on load. So coloring pictures (`js/coloring.js`) must be closed
outlines with fill `none`. Their parts are listed back to front, and SVG masks
hide the lines that a later shape covers, so every visible outline bounds a
real area. The coloured picture to copy (`drawCard`) is marked `data-no-area`
(not mapped) and `data-no-ink` (strokes can't start on it). Keep it clear of the
outlines, and don't move the outlines: saved coloring is in page units.

## Conventions

- Pictures are original line art in a 0..200 box (see the helpers at the top
  of `drawing.js` and `coloring.js`). Don't copy existing characters or brands.
- UI text is short and child-friendly. Bengali text uses `BN_FONT` / `lang="bn"`.
- Work happens on `feat-*` branches. Commit messages are plain-language
  sentences ("Add tracing lines pages, from standing lines to spirals").
- When a set is added or changed, update the set list and the Files table in
  `README.md`.
