# Helping with Trace & Write

Thank you for helping children learn to write! Parents, teachers and developers
are all welcome, and you don't need to know how to code.

Please keep children private: **don't share a child's name, photo, voice or
school** in an issue or a change. Everything here is public. Before sharing a
screenshot, check that no name is written on the page.

## Help without code

You only need a free GitHub account to
[open an issue](https://github.com/asabya/kids-worksheets/issues/new/choose).

- **Suggest a word.** Tell us the letter, the word you'd like and an emoji that
  shows it. Short words that a young child knows work best.
- **Check the Bengali.** Look for wrong spelling, a picture that doesn't fit its
  word, or strokes that start in the wrong place or go in the wrong order.
  Tell us the letter and, if you can, the book or rule you follow.
- **Test with a child.** Let them try a page without help and watch. Where did
  they get stuck? What did they enjoy? Tell us the page, the device, whether
  they used a finger or a Pencil, and their age if you are happy to share it.

The app is at <https://asabya.github.io/kids-worksheets/>.

## Run the app

There is nothing to build or install apart from Python 3. In the project folder:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. Reload the page after you change a file.

## Check a page

Each page has its own address, `#/<set id>/<page>`, counting pages from 0. For
example, <http://localhost:8000/index.html#/color/0> is the first coloring page.

The app is designed for an iPad Air (820 × 1180) with an Apple Pencil. In your
browser's developer tools, set the screen to that size and look at your page
**upright and sideways**. Then:

- draw on it, and try undo, the eraser and clear,
- on a coloring page, use a crayon and 🪣 in each area,
- look at your page's tile too: tap its place in the garden, then its set,
- check that the browser console shows no errors.

Trying it on a real iPad is even better: on the same Wi-Fi as your computer, open
`http://<your computer's IP address>:8000` in Safari. If you can't, say so in your
pull request.

There is no test suite. If you have Node.js, this checks a file for syntax
mistakes, and prints nothing when all is well:

```sh
node -e "new Function(require('fs').readFileSync('js/app.js','utf8'))"
```

`tools/pen-test.html` can draw on pages with a pretend Pencil. The comment
inside it explains how.

## Change a word

- **English:** edit `WORDS` near the top of `js/app.js`.
- **Bengali:** edit the word and its picture in `js/bangla.js`. A new word also
  needs new lines to trace, so rebuild `js/bangla-glyphs.js` with
  `tools/bangla_glyphs.py` (the steps are at the top of that file). Never edit
  `js/bangla-glyphs.js` by hand. If you can't run the tool, open an issue with
  the word instead.

## Add a picture

Draw your own simple line art. Please don't copy characters, brands or other
people's pictures. A picture is a list of SVG paths in a box from 0 to 200 each
way, with y going down. Helpers at the top of each file make common shapes, such
as `C(cx, cy, r)` for a circle and `both(d)` for a shape and its mirror image.

**Add new pictures at the end of the list.** Saved writing and stars are kept by
page number, so a picture in the middle would move them to the wrong page.

### A coloring picture

Add it to the end of `PICS` in `js/coloring.js`:

```js
{
  name: 'Balloon', title: 'the balloon',
  parts: [
    ['M 100 140 Q 88 164 100 192'],     // a line
    ['M 100 124 L 88 142 H 112 Z', RED], // a closed shape
    [E(100, 72, 44, 54), RED],
    [C(84, 62, 4), K], [C(116, 62, 4), K], // solid black eyes
    ['M 84 84 Q 100 98 116 84'],
  ],
},
```

- List the parts from back to front. A shape hides the parts behind it.
- Close every shape that should be coloured (end its path with `Z`). A crayon
  stays inside the lines around it, so a gap lets the colour out.
- The colour is only for the small picture on the home page.

### A step-by-step drawing

Add it to the end of `POOL` in `js/drawing.js`. It has a `name`, a `title` (such
as `'a balloon'`) and `steps`. Each step is a list of path strings, or `dot(cx, cy, r)`
for a solid dot. Start with the big shapes. Four or five steps is a good number.

## Add a set

A set is a group of pages with its own picture on the home page. It lives in one
file and needs no changes to `js/app.js`. For example, `js/hello.js`:

```js
(function () {
  'use strict';

  const WORDS = ['sun', 'hat'];

  (window.EXTRA_SETS = window.EXTRA_SETS || []).push({
    id: 'hello',            // lowercase letters a-z only, not used by another set or a place
    title: 'Hello Words',
    chip: '👋',             // its picture, unless js/garden.js has one
    place: 'abc',           // 'abc', 'bangla', 'art' or 'puzzles'
    accent: '#0891b2',
    count: WORDS.length,    // how many pages
    label: (i) => WORDS[i], // the name of page i
    tile: (i) => ['☀️', '🎩'][i], // an emoji or an SVG element
    build(svg, i, api) {    // draws page i, 1000 wide and 1333 high
      api.header(svg, 'Hello Words');
      const y = api.rowBox(svg, 200);
      api.traceRow(svg, y, WORDS[i], true, 70, true);
      api.pageNumber(svg, i + 1);
    },
  });
})();
```

Then add its script tag to `index.html`, **before** `js/app.js`:

```html
<script src="js/hello.js"></script>
```

Your first page is now at `#/hello/0`. A set can also have:

- `subtitle`: a few words beside the title,
- `fresh`: `true` for a new page each time it opens. Writing on it isn't saved,
- `onInk(strokes, svg, api)`: called when the page opens and after each stroke,
  undo or clear, to check what was drawn,
- `coloring`: `true` to turn the Pencil into a crayon.

The comment above `EXTRAS` in `js/app.js` explains most of these, and `const api`
in the same file lists the drawing helpers. `js/lines.js` is a good set to read first.

Keep words on the page short and friendly. When you add or change a set, update
the set list and the Files table in `README.md`.

## Send a change

For anything big, open an issue first so we can agree on the idea.

1. Fork the repository on GitHub and clone your fork.
2. Make a branch whose name starts with `feat-`: `git switch -c feat-balloon`
3. Make one small change and check it as above.
4. Commit it with a plain sentence, such as "Add a balloon coloring page".
5. Push the branch and open a pull request to `main`. Say what changed and how you
   checked it. A screenshot helps.

The project uses the MIT license, and your change will be shared under it too. The
fonts have their own license. If you add something made by someone else, say where
it came from and which license it has.
