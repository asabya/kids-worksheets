"""Builds js/bangla-glyphs.js: single-line strokes for the 50 Bengali letters
and for the picture words in js/bangla.js.

Children write over a thin line, not inside a fat outline, so each letter is
the centre line (skeleton) of Hind Siliguri Light (SIL Open Font License, see
tools/OFL.txt), a font whose letters are shaped like the ones children see in
books and on the iPad. The outline is filled on a fine grid, thinned to one
pixel, and traced back into smooth strokes. Small blobs (the dot of র, ড়, ...)
become dots, and solid blobs are traced round their edge, the way a child
draws them as small loops. Words are shaped with HarfBuzz first, so vowel
signs and conjuncts sit where the font puts them.

Glyph units match js/glyphs.js: the top of the headline (matra) is y = 0, the
baseline is y = 100 and y grows downward. x = 0 is where the ink starts.

    pip install fonttools skia-pathops numpy scikit-image pillow uharfbuzz
    curl -L -o HindSiliguri-Light.ttf \
      'https://github.com/google/fonts/raw/main/ofl/hindsiliguri/HindSiliguri-Light.ttf'
    python3 tools/bangla_glyphs.py HindSiliguri-Light.ttf > js/bangla-glyphs.js
"""
import io
import json
import math
import re
import sys

import numpy as np
from fontTools.pens.basePen import BasePen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
import uharfbuzz as hb
from fontTools.varLib.instancer import OverlapMode, instantiateVariableFont
from PIL import Image, ImageChops, ImageDraw
from scipy.ndimage import distance_transform_edt
from skimage.measure import find_contours, label, regionprops
from skimage.morphology import dilation, disk, opening, skeletonize

LETTERS = (
    "অআইঈউঊঋএঐওঔ"
    "কখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহ"
    "\u09dc\u09dd\u09df"  # ড় ঢ় য় (single code points)
    "ৎংঃঁ"
)
# Chandrabindu sits above the headline; on its own page it moves down into
# the body of the line.
SHIFT_Y = {"ঁ": 62}
FONT_NAME = "Hind Siliguri Light"
THIN = 300     # weight the centre lines come from (Light)
RES = 8        # raster pixels per glyph unit
SPUR = 3       # dead-end branches shorter than this many stroke half-widths are noise
DOT = 4        # pieces smaller than this many stroke half-widths across are dots...
DOT_R = 2.5    # ...drawn as little circles of this radius
BLOB = 2.2     # parts over this many stroke half-widths thick...
BLOB_AREA = 400  # ...and bigger than this (square units) are blobs
STRAIGHT = 55  # degrees: through a junction a line continues if it bends less


def num(v):
    return ("%.1f" % v).rstrip("0").rstrip(".")


class FlattenPen(BasePen):
    """Collects contours as point lists, curves cut into short segments."""

    def __init__(self, glyphset, xform):
        super().__init__(glyphset)
        self.xform = xform
        self.contours = []
        self.cur = None

    def _pt(self, p):
        return self.xform(*p)

    def _moveTo(self, p):
        self.cur = [self._pt(p)]
        self.contours.append(self.cur)

    def _lineTo(self, p):
        self.cur.append(self._pt(p))

    def _curveToOne(self, p1, p2, p3):
        p0 = self._getCurrentPoint()
        for i in range(1, 13):
            t = i / 12
            mt = 1 - t
            x = mt**3 * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t**3 * p3[0]
            y = mt**3 * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t**3 * p3[1]
            self.cur.append(self._pt((x, y)))

    def _closePath(self):
        pass


def thin_to_lines(mask):
    """One-pixel skeleton. (skimage's skeletonize can crash on some boolean
    arrays; uint8 input is safe.)"""
    return skeletonize(mask.astype(np.uint8)).astype(bool)


def raster(contours, x0, y0, w, h):
    """Even-odd fill of the contours on a RES-per-unit grid."""
    img = Image.new("1", (w, h), 0)
    for c in contours:
        layer = Image.new("1", (w, h), 0)
        ImageDraw.Draw(layer).polygon([((x - x0) * RES, (y - y0) * RES) for x, y in c], fill=1)
        img = ImageChops.logical_xor(img, layer)
    return np.array(img, dtype=bool)


NB = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def trace(skel):
    """Skeleton pixels -> list of polylines (lists of (row, col)) between
    end points and junctions; closed loops come back as rings."""
    pix = set(zip(*np.nonzero(skel)))
    nbrs = {p: [(p[0] + a, p[1] + b) for a, b in NB if (p[0] + a, p[1] + b) in pix] for p in pix}
    nodes = {p for p in pix if len(nbrs[p]) != 2}
    used = set()  # undirected pixel steps already walked
    lines = []

    def walk(a, b):
        line = [a, b]
        used.add(frozenset((a, b)))
        while line[-1] not in nodes:
            nxt = [q for q in nbrs[line[-1]] if frozenset((line[-1], q)) not in used]
            if not nxt:
                break
            used.add(frozenset((line[-1], nxt[0])))
            line.append(nxt[0])
        return line

    for n in nodes:
        for q in nbrs[n]:
            if frozenset((n, q)) not in used:
                lines.append(walk(n, q))
    for p in pix:  # rings with no end point or junction
        for q in nbrs[p]:
            if frozenset((p, q)) not in used:
                nodes.add(p)
                lines.append(walk(p, q))
                nodes.discard(p)
    return lines


def tidy(lines, spur):
    """Drops short dead-end spurs and merges lines through junctions,
    keeping straight continuations together."""
    def key(p):
        return (round(p[0] / RES / 3), round(p[1] / RES / 3))  # junction pixels cluster

    def length(l):
        return sum(math.dist(l[i], l[i + 1]) for i in range(len(l) - 1)) / RES

    changed = True
    while changed:
        changed = False
        ends = {}
        for i, l in enumerate(lines):
            for p in (l[0], l[-1]):
                ends.setdefault(key(p), []).append(i)
        for i, l in enumerate(lines):
            a, b = len(ends[key(l[0])]), len(ends[key(l[-1])])
            if length(l) < spur and (a == 1) != (b == 1) and len(lines) > 1:
                del lines[i]
                changed = True
                break
        if changed:
            continue
        # Join lines that meet end to end: straightest pair first.
        best = None
        for k, ids in ends.items():
            if len(ids) < 2:
                continue
            for x in range(len(ids)):
                for y in range(x + 1, len(ids)):
                    i, j = ids[x], ids[y]
                    if i == j:
                        continue
                    li, lj = lines[i], lines[j]
                    ei = li if key(li[-1]) == k else li[::-1]
                    ej = lj if key(lj[0]) == k else lj[::-1]
                    if key(ei[-1]) != k or key(ej[0]) != k:
                        continue
                    di = direction(ei, end=True)
                    dj = direction(ej, end=False)
                    bend = math.degrees(math.acos(max(-1, min(1, di[0] * dj[0] + di[1] * dj[1]))))
                    if (len(ids) == 2 or bend < STRAIGHT) and (best is None or bend < best[0]):
                        best = (bend, i, j, ei, ej)
        if best:
            _, i, j, ei, ej = best
            lines = [l for n, l in enumerate(lines) if n not in (i, j)] + [ei + ej[1:]]
            changed = True
    return lines


def direction(line, end):
    """Unit direction of travel near one end of a polyline."""
    n = min(len(line) - 1, 4 * RES)
    a, b = (line[-1 - n], line[-1]) if end else (line[0], line[n])
    d = math.dist(a, b) or 1
    return ((b[0] - a[0]) / d, (b[1] - a[1]) / d)


def simplify(pts, eps):
    """Ramer-Douglas-Peucker."""
    if len(pts) < 3:
        return pts
    a, b = pts[0], pts[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    n = math.hypot(dx, dy)
    far, idx = -1, 0
    for i in range(1, len(pts) - 1):
        p = pts[i]
        d = abs(dy * (p[0] - a[0]) - dx * (p[1] - a[1])) / n if n else math.dist(p, a)
        if d > far:
            far, idx = d, i
    if far <= eps:
        return [a, b]
    return simplify(pts[: idx + 1], eps)[:-1] + simplify(pts[idx:], eps)


def smooth_path(pts, closed):
    """Quadratic curves through midpoints: smooth, and passes the ends."""
    if len(pts) == 2:
        return f"M{num(pts[0][0])} {num(pts[0][1])}L{num(pts[1][0])} {num(pts[1][1])}"
    mids = [((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2) for i in range(len(pts) - 1)]
    if closed:
        d = f"M{num(mids[-1][0])} {num(mids[-1][1])}"
        ring = pts[:-1]
        for i, p in enumerate(ring):
            m = mids[i]
            d += f"Q{num(p[0])} {num(p[1])} {num(m[0])} {num(m[1])}"
        return d
    d = f"M{num(pts[0][0])} {num(pts[0][1])}"
    for i in range(1, len(pts) - 1):
        d += f"Q{num(pts[i][0])} {num(pts[i][1])} {num(mids[i][0])} {num(mids[i][1])}"
    d += f"L{num(pts[-1][0])} {num(pts[-1][1])}"
    return d


def load(path, wght):
    """The font at this weight (variable fonts are instanced), overlaps merged."""
    font = TTFont(path)
    if "fvar" in font:
        axes = {a.axisTag for a in font["fvar"].axes}
        loc = {"wght": wght}
        if "wdth" in axes:
            loc["wdth"] = 100
        font = instantiateVariableFont(font, loc, overlap=OverlapMode.REMOVE)
    else:
        removeOverlaps(font)
    return font


class Shaper:
    """Lays out letters (by code point) and words (shaped by HarfBuzz) as
    flattened contours in glyph units."""

    def __init__(self, font):
        self.font = font
        self.glyphs = font.getGlyphSet()
        self.order = font.getGlyphOrder()
        self.cmap = font.getBestCmap()
        data = io.BytesIO()
        font.save(data)
        self.hb = hb.Font(hb.Face(hb.Blob(data.getvalue())))
        pen = BoundsPen(self.glyphs)
        self.glyphs[self.cmap[ord("ক")]].draw(pen)
        self.top = pen.bounds[3]  # top of the headline
        self.s = 100.0 / self.top

    def run(self, text):
        if len(text) == 1:
            return [(self.cmap[ord(text)], 0, 0)]
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(self.hb, buf)
        out, x = [], 0
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            out.append((self.order[info.codepoint], x + pos.x_offset, pos.y_offset))
            x += pos.x_advance
        return out

    def contours(self, text, dy=0):
        s, top, cs = self.s, self.top, []
        for name, gx, gy in self.run(text):
            pen = FlattenPen(self.glyphs, lambda x, y, gx=gx, gy=gy: ((x + gx) * s, (top - y - gy) * s + dy))
            self.glyphs[name].draw(pen)
            cs += pen.contours
        x0 = min(p[0] for c in cs for p in c)
        return [[(x - x0, y) for x, y in c] for c in cs]


def half_width(contours):
    """Typical half-width of the strokes, in glyph units."""
    xs = [p[0] for c in contours for p in c]
    ys = [p[1] for c in contours for p in c]
    x0, y0 = min(xs) - 2, min(ys) - 2
    w, h = int((max(xs) - x0 + 2) * RES), int((max(ys) - y0 + 2) * RES)
    filled = raster(contours, x0, y0, w, h)
    return float(np.median(distance_transform_edt(filled)[thin_to_lines(filled)])) / RES


def centre_lines(contours, half):
    """Contours -> {w, top, bot, d}: the single-line strokes of the shape.
    `half` is the font's stroke half-width."""
    xs = [p[0] for c in contours for p in c]
    ys = [p[1] for c in contours for p in c]
    x0, y0 = min(xs) - 2, min(ys) - 2
    w, h = int((max(xs) - x0 + 2) * RES), int((max(ys) - y0 + 2) * RES)
    lab = label(raster(contours, x0, y0, w, h), connectivity=2)
    strokes, dots = [], []
    for reg in regionprops(lab):
        r0, c0, r1, c1 = reg.bbox
        if max(r1 - r0, c1 - c0) / RES < max(14, DOT * half):  # a dot
            cy, cx = reg.centroid
            dots.append((cx / RES + x0, cy / RES + y0))
            continue
        part = lab == reg.label
        skel = thin_to_lines(part)
        blob = None
        if distance_transform_edt(part).max() > BLOB * half * RES:
            # Ball ends of curls are thick too, but small; keep big blobs only.
            thick = label(opening(part, disk(round(BLOB * half * RES))))
            blob = np.isin(thick, [r.label for r in regionprops(thick) if r.area / RES**2 >= BLOB_AREA])
        if blob is not None and blob.any():
            skel &= ~dilation(blob, disk(RES))
            for c in find_contours(np.pad(blob, 1).astype(float), 0.5):
                pts = [((x - 1) / RES + x0, (y - 1) / RES + y0) for y, x in c]
                strokes.append(smooth_path(simplify(pts, 0.35), True))
        spur = max(7, SPUR * half)
        lines = [[(c / RES + x0, r / RES + y0) for r, c in line] for line in tidy(trace(skel), spur)]
        # A short loose scrap lying against another line is left over from
        # where strokes meet, not a stroke of its own. (Short pieces joined to
        # other lines, like the bend of ু, stay.)
        def loose(l):
            return not any(math.dist(e, f) < 1.5 for m in lines if m is not l
                           for e in (l[0], l[-1]) for f in (m[0], m[-1]))
        lines = [l for l in lines if math.dist(l[0], l[-1]) + 1 >= spur or not loose(l) or not any(
            math.dist(p, q) < 2 * half for m in lines if m is not l for p in l for q in m)]
        lines = [l for l in lines if len(lines) == 1 or
                 sum(math.dist(l[i], l[i + 1]) for i in range(len(l) - 1)) >= half]
        for pts in lines:
            closed = len(pts) > 3 and math.dist(pts[0], pts[-1]) < 1.5
            strokes.append(smooth_path(simplify(pts, 0.35), closed))
    d = "".join(strokes) + "".join(
        f"M{num(x - DOT_R)} {num(y)}a{DOT_R} {DOT_R} 0 1 0 {2 * DOT_R} 0a{DOT_R} {DOT_R} 0 1 0 {-2 * DOT_R} 0"
        for x, y in dots)
    return {"w": round(max(xs), 1), "top": round(min(ys), 1), "bot": round(max(ys), 1), "d": d}


def words_in(bangla_js):
    """The picture words listed in js/bangla.js."""
    src = open(bangla_js, encoding="utf-8").read()
    return re.findall(r"^\s*'[^']+': \['([^']+)'", src, re.M)


def main(path, wght, bangla_js):
    shaper = Shaper(load(path, wght))
    half = half_width(shaper.contours("ক"))
    letters = {ch: centre_lines(shaper.contours(ch, SHIFT_Y.get(ch, 0)), half) for ch in LETTERS}
    words = {w: centre_lines(shaper.contours(w), half) for w in words_in(bangla_js)}

    print(f"// Generated by tools/bangla_glyphs.py from {FONT_NAME}")
    print("// (SIL Open Font License 1.1, see tools/OFL.txt). Do not edit by hand.")
    print("// Single-line strokes. Glyph units: headline top y = 0, baseline y = 100.")
    for var, table in (("BN_STROKES", letters), ("BN_WORD_STROKES", words)):
        print(f"window.{var} = {{")
        for k, v in table.items():
            print(f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)},")
        print("};")


if __name__ == "__main__":
    main(sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else THIN, sys.argv[3] if len(sys.argv) > 3 else "js/bangla.js")
