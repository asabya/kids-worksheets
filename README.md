# Trace & Write ✏️

**Open the app: <https://asabya.github.io/kids-worksheets/>**

| Home | Letter page | Bengali page | Coloring page |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/home.png" width="200" alt="Home page: Daisy the Piglet in a bright garden with a treehouse, a boat, a tent and a burrow to tap"> | <img src="docs/screenshots/letter.png" width="200" alt="Capital letter A page: a model letter with numbered strokes, dotted rows to trace and the word APPLE"> | <img src="docs/screenshots/bengali.png" width="200" alt="Bengali vowel অ page: a model letter with stroke arrows, dotted letters to write over and a picture word"> | <img src="docs/screenshots/coloring.png" width="200" alt="Coloring page: an outline of Daisy the Piglet with a row of crayons above it"> |

ABC and 123 handwriting worksheets for tablets and phones, made first
for an iPad with an Apple Pencil: 26 capital letter
pages, 26 small letter pages, 20 English number pages
(1–20), 20 Bengali number pages (১–২০) and 50 Bengali alphabet pages
(বর্ণমালা: 11 স্বরবর্ণ and 39 ব্যঞ্জনবর্ণ), in the style of a printed
handwriting book. Each letter page has:

- a large model letter with numbered stroke-order dots,
- book-style writing rows: an orange box split into three equal bands by two blue lines,
- a dotted row to trace, a row that starts with one dotted letter, and a blank row,
- a picture word ("apple 🍎", "ball ⚽", …) to trace and write.

Each number page has:

- a large model number with numbered stroke-order dots,
- its name ("THREE", "তিন") and things to count in ten frames,
- a grid of boxes: one model, five dotted numbers to trace, and nine blank boxes.

Each Bengali alphabet page has:

- a large red model letter with numbered stroke-order arrows (headline first),
- a picture word ("আম 🥭", "কলা 🍌", …),
- a grid of boxes: one model, dotted letters to write over, then blank boxes,
- the picture word to write over, then to write alone.

On a phone these pages open as **one big letter or number** instead, as large as
the page allows, to trace with a finger: a wide pale letter with dots along its
middle and numbered stroke-order arrows. ◀ ▶ go to the next one, 📝 opens the
whole worksheet and 🔍 goes back to the big letter; the phone remembers the
choice. Writing on the big letter is saved apart from the worksheet, and both
share one ⭐. Tablets always show the worksheet.

The small letters are shaped like Quicksand (SIL Open Font License): round
bowls, narrow arches, a hooked f and t, and g, j, y tails that curl back left.

The Bengali letters and words are single lines: the centre lines of Hind
Siliguri Light (SIL Open Font License, `tools/OFL.txt`). `tools/bangla_glyphs.py`
rebuilds `js/bangla-glyphs.js`. The rishi picture for ঋষি is `img/rishi.svg`.
Words and stroke starts are in `js/bangla.js`.

There are also fourteen more sets:

- **First Words** (10 pages): three short words on each page that rhyme (cat,
  hat, bat) or share a middle sound. Trace the word, fill in its missing
  letter, then write it alone.
- **Add & Take Away** (12 pages): first sums with pictures to count, from 1 + 1
  to making 10, then taking away with crossed-out pictures. The first answer on
  each page is dotted to trace.
- **গুনে লেখো** (Count and Write, 12 pages): count things and write how many in
  Bengali digits, from ১–৩ up to ২০ in ten frames, then fill the empty wagons
  of number trains.
- **Tracing Lines** (12 pages): standing, sleeping and slanting lines,
  zigzags, waves, rainbow and cup curves, castles, circles, loops, spirals and
  a mixed page. Each row takes a picture somewhere (🐝 → 🌸).
- **Shapes** (11 pages): circle, square, triangle, rectangle, oval, diamond,
  star, heart, crescent and hexagon. Each page has a big model with arrows, a
  picture made from the shape (a clock, a slice of pizza, a turtle), its name
  to trace, smaller and smaller shapes, and room to draw it alone. The last
  page is a rocket made from all ten.
- **Matching** (9 kinds): capital ↔ small letter, number ↔ that many things,
  picture ↔ first letter, picture ↔ word, same picture, shadows, who eats
  what, Bengali number ↔ count and Bengali letter ↔ picture. Every page is
  new each time it opens, and 🎲 makes another. A correct line gets a green ✓;
  matching them all sets off the confetti.
- **Draw Step by Step** (15 drawings): numbered steps with the new lines in
  colour, a dotted picture to trace and a box to draw in. The special drawing
  is Daisy the Piglet, an original character. 🎲 *Surprise me* picks a random
  drawing each time.
- **Coloring** (34 pictures): first the animals (Daisy the Piglet, bee, duck,
  elephant, dinosaur, butterfly, fish, turtle, T-Rex, triceratops, frog,
  caterpillar, cow, rabbit, cat, tiger, parrot, owl and goat), then apple, ball,
  carrot, cupcake, Christmas tree, Easter egg, avocado, house, car, rocket, ice
  cream, sun, excavator, snowman and flower. The home tiles show them coloured
  in.
- **Mazes** (6 sizes, 4 × 4 to 9 × 9): help the mouse find the cheese. The way
  turns green when the line gets there without crossing a wall, and an amber
  dot shows where a line went through one.
- **Connect the Dots** (8 pages): 1–10, 1–20, counting by 2s and 5s, A–Z, a–z,
  ১–১০ and ১–২০. Joining the last dot colours in the picture.
- **Copy the Pattern** (6 pages): copy a line pattern onto an empty grid of
  dots, or draw the other half across a fold line, on 3 × 3, 4 × 4 and 5 × 5
  dots. Right lines glow green and extra lines get orange dots.
- **Hidden Picture** (8 pages): colour every cell that has the asked-for letter
  or number, with a crayon or 🪣, and a hidden letter, number or picture
  appears. The last two pages use look-alikes such as b/d and 6/9.
- **Letter Hunt** (8 pages): circle every matching letter among look-alikes:
  b d p q, m n u h, capitals, i l t j, 6 9 2 5, mixed small letters, ব র ক ঝ
  and ড ঢ ঙ উ. Found letters get a green tick and a counter keeps score.
- **What Comes Next?** (8 pages): circle what comes next: pictures that take
  turns, small to big, turning arrows, numbers in order and by 2s, and letters
  in order. The right one gets a green tick and fills the "?" box.

The last six are new each time they open, like Matching, and 🎲 makes another.

On a coloring page the pen (or finger) becomes a crayon:

- a small coloured picture in the top right corner shows one way to colour it,
  using only colours from the crayon box,
- the outlines lie on top of the colour, so colouring never covers a line,
- a stroke stays inside the shape it starts in (the page's lines are mapped
  into areas when it opens, and each stroke is cut to its area),
- twelve crayon colours, and a size button for a thin, middle or fat crayon,
- 🪣 fills a whole shape with one tap; the 🧽 on a filled shape empties it.

Kids write directly on the page, with a finger, an Apple Pencil or another
stylus:

- with a pen, pressure changes the line thickness,
- palm rejection turns on as soon as a pen is used (☝️ under ⋯ lets fingers draw again),
- 🧽 eraser (touch a line to remove it), ↩️ undo, and 🗑️ clear page under ⋯,
- ⭐ marks the page as done: it gets a star, and a flower grows in the garden.

Writing is saved per page in the browser (localStorage) on that device.

## The look

The home page is a bright garden where Daisy the Piglet lives. The title writes
itself in the letters the child traces, and Daisy waves (tap her: she jumps,
spins or giggles). There are four places to tap, and each opens to its sets:

- **ABC & 123** (treehouse): capital letters, small letters, numbers,
  First Words, Add & Take Away,
- **বাংলা** (boat): বাংলা সংখ্যা, স্বরবর্ণ, ব্যঞ্জনবর্ণ and গুনে লেখো,
- **Art** (tent): Tracing Lines, Draw Step by Step, Coloring, Copy the Pattern,
  Shapes,
- **Puzzles** (burrow): Matching, Mazes, Connect the Dots, Hidden Picture,
  Letter Hunt, What Comes Next?

A set opens to its pages. Pages that are done get a gold star sticker, and each
one grows a flower in the garden. Nothing moves by itself while a worksheet is
open, and the iPad's Reduce Motion setting turns the movement off.

A worksheet is white and calm, on the colour of its place in the garden. The
pencil colours stand in a strip and the one in use is pulled up. On coloring
pages they are crayons. On letter and number pages ▶ shows how to write the
model: a pencil draws English letters and all numbers stroke by stroke, and for
Bengali letters it shows where each stroke starts and which way it goes. Daisy
comes up and cheers when a page is finished. The text is set in Andika (SIL Open Font License, `fonts/OFL.txt`), a font made for children
learning to read.

## Run locally

Plain static files with no build step:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Publish on GitHub Pages

```sh
git init && git add . && git commit -m "Trace & Write worksheets"
gh repo create kids-worksheets --public --source . --push
gh api -X POST repos/{owner}/kids-worksheets/pages -f "source[branch]=main" -f "source[path]=/"
```

Or in the repository: **Settings → Pages → Deploy from a branch → `main` / root**.
This repository's site is at <https://asabya.github.io/kids-worksheets/>; a copy
under another account appears at `https://<account>.github.io/kids-worksheets/`.

For a full-screen, app-like experience, open it on the iPad in Safari and use
**Share → Add to Home Screen**, or on Android in Chrome and use **⋮ → Add to
Home screen**.

## Views counter

The home page footer shows a views badge from [hits.sh](https://hits.sh). It
counts one view per page load, keyed by the site URL. It needs no account and is
off when you run the site from `localhost` or a file, or open it from another
device on your home network (addresses such as `192.168.1.20` or `my-mac.local`).
To change or remove it, edit `COUNTER` at the top of `js/app.js`.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page shell: garden home page and worksheet view |
| `js/glyphs.js` | Single-stroke print letters in writing order |
| `js/app.js` | Worksheet layout, the big letter page for phones, Pencil drawing, saving, routing, counter |
| `js/garden.js` | Home page: the garden, its places and pictures, Daisy, the flowers |
| `js/showme.js` | ▶ on letter and number pages: writes the model stroke by stroke |
| `js/lines.js` | Tracing Lines pages |
| `js/matching.js` | Matching pages, built anew each time, and the line checker |
| `js/drawing.js` | Step-by-step drawings and Daisy the Piglet |
| `js/coloring.js` | Coloring pictures (the crayon itself is in `js/app.js`) |
| `js/maze.js` | Maze pages: makes a new maze each time and checks the drawn way |
| `js/dots.js` | Connect the Dots pages: picture outlines, dots and labels, and the link checker |
| `js/copy.js` | Copy the Pattern pages: random patterns, their mirror halves and the line checker |
| `js/hidden.js` | Hidden Picture pages: the hidden shapes, the wobbly grid and the colour checker |
| `js/hunt.js` | Letter Hunt pages: look-alike letters and the circle checker |
| `js/words.js` | First Words pages: short words to trace, complete and write |
| `js/sums.js` | Add & Take Away pages: the sums and their pictures |
| `js/bncount.js` | গুনে লেখো pages: things to count, ten frames and number trains, in Bengali digits |
| `js/shapes.js` | Shapes pages: the shapes, the pictures made from them and the rocket |
| `js/next.js` | What Comes Next? pages: the pattern maker, its pictures and the circle checker |
| `tools/pen-test.html` | Test page that draws with a pretend Pencil (see its comment) |
| `tools/pen-test-example.js` | A short example test to run with it: draws a line, checks it is saved and undoes it |
| `tools/link-preview.html`, `img/link-preview.png` | The picture shown when the link is shared, and the page that makes it (see its comment) |
| `css/style.css` | Styles: the garden and its movement, worksheet, toolbar, pencils and crayons |
| `fonts/` | Andika, regular and bold (Latin subset), and its licence |
| `manifest.webmanifest`, `icons/` | Home Screen app icon |
| `docs/screenshots/` | The pictures at the top of this README, taken at iPad size (820 × 1180) |

To change the picture words, edit `WORDS` in `js/app.js`.

### Adding a set

A set lives in its own file, loaded in `index.html` before `js/app.js`, and
pushes itself onto `window.EXTRA_SETS`. The comment above `EXTRAS` in
`js/app.js` describes the fields, and `api` (just above `buildSheet`) lists the
drawing helpers a set can use. A set with `fresh` builds a new page every time
it opens and does not save writing on it. `place` says which part of the garden
it is in; draw its picture in `PIC` in `js/garden.js`, or it shows its `chip`.

## License

The code and worksheets are under the [MIT License](LICENSE). Two parts stay
under the SIL Open Font License 1.1 instead:

- the Andika font files in `fonts/` (see [`fonts/OFL.txt`](fonts/OFL.txt)),
- the Bengali strokes in `js/bangla-glyphs.js`, made from Hind Siliguri (see
  [`tools/OFL.txt`](tools/OFL.txt)).

The Bengali digits ০–৯ in `js/glyphs.js` were traced from a typeface we have not
been able to confirm, so we can't say that the MIT License covers them. If you
know which one it is, please open an issue.

## Contributing

Parents, teachers and developers are all welcome, and you don't need to code to
help. See [CONTRIBUTING.md](CONTRIBUTING.md).
