# Trace & Write ✏️

ABC handwriting worksheets for iPad and Apple Pencil: 26 capital letter pages
(print) and 26 small letter pages (joined cursive), in the style of a printed
handwriting book. Each page has:

- a large model letter with numbered stroke-order dots,
- book-style writing rows: an orange box split into three equal bands by two blue lines,
- a dotted row to trace, a row that starts with one dotted letter, and a blank row,
- a picture word ("apple 🍎", "ball ⚽", …) to trace and write.

Kids write directly on the page. With an Apple Pencil:

- pressure changes the line thickness,
- palm rejection turns on as soon as the Pencil is used (☝️ lets fingers draw again),
- 🧽 eraser (touch a line to remove it), ↩️ undo, 🗑️ clear page,
- ⭐ marks the page as done and shows on the home grid.

Writing is saved per page in the browser (localStorage) on that iPad.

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
The site appears at `https://<user>.github.io/kids-worksheets/`.

On the iPad, open it in Safari and use **Share → Add to Home Screen** for a
full-screen, app-like experience.

## Views counter

The home page footer shows a views badge from [hits.sh](https://hits.sh). It
counts one view per page load, keyed by the site URL. It needs no account and is
off when you run the site from `localhost` or a file. To change or remove it,
edit `COUNTER` at the top of `js/app.js`.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page shell: home grid and worksheet view |
| `js/glyphs.js` | Single-stroke print letters in writing order |
| `js/cursive.js` | Joined cursive small letters and word layout |
| `js/app.js` | Worksheet layout, Pencil drawing, saving, routing, counter |
| `css/style.css` | Styles |
| `manifest.webmanifest`, `icons/` | Home Screen app icon |

To change the picture words, edit `WORDS` in `js/app.js`.
