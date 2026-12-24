"""Turn a photograph into the line drawing it is "built" over, and write the blur shown while each photograph loads.
Run locally; the Node build only uses the finished files in assets/drawings.

    python scripts/drawings.py            every drawing
    python scripts/drawings.py key key    only these

Only straight architectural lines are kept (OpenCV's line segment detector): nearby pieces of one edge
are joined, short and duplicate lines are dropped, and the strongest are written to a small SVG in the
photograph's own proportions, so the drawing sits exactly on the picture. `rings` adds circles measured on the
photograph (centre and radius, on a 1200-wide copy) where a plan is round. Check each new drawing over
its photograph; if it reads as noise, take it out of the list and the photograph simply appears.
"""
from pathlib import Path
import math
import sys
import cv2
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
import media

OUT = Path("assets/drawings")
W = 1200
# minimum length (share of the width), how many lines to keep, areas to leave out (left, top, right, bottom as shares)
DRAWINGS = {
    "markaz-township": dict(min=0.03, keep=210, skip=[(0, 0, .16, .34), (.14, 0, .34, .10), (.30, .78, .70, 1), (.79, .44, 1, .84)],
                            rings=[(816.6, 266, 164), (816.6, 264, 148), (816.6, 263, 116.4), (824, 249, 22), (824, 249, 15.5), (59, 497, 60)]),
    "tigris-lobby": dict(min=0.028, keep=320, skip=[(.02, .62, .50, 1), (.40, .86, .62, 1), (.82, .84, 1, 1)]),
    # the room only: nobody's face or figure is traced
    "founders-office": dict(min=0.035, keep=150, skip=[(0, .33, .29, .84), (.38, .33, .70, .82), (.62, .28, 1, 1), (.56, .36, .72, .56)]),
    "heritage-villa": dict(min=0.05, keep=170, skip=[(.62, .34, .82, .60), (.40, .52, .62, .62)]),
    "retailcloud": dict(min=0.05, keep=170, skip=[]),
    "studio-lounge": dict(min=0.05, keep=170, skip=[]),
    "fezinn-lounge": dict(min=0.05, keep=150, skip=[]),
    "fezinn-lobby": dict(min=0.05, keep=180, skip=[]),
    "tirur-stair": dict(min=0.05, keep=150, skip=[(.25, 0, .6, .3)]),
    "xylem-learning": dict(min=0.05, keep=150, skip=[]),
}

def segments(gray):
    found = cv2.createLineSegmentDetector(cv2.LSD_REFINE_STD).detect(gray)[0].reshape(-1, 4)
    return [tuple(map(float, s)) for s in found]

def length(s): return math.hypot(s[2] - s[0], s[3] - s[1])
def angle(s): return math.atan2(s[3] - s[1], s[2] - s[0]) % math.pi
def turn(a, b): d = abs(a - b); return min(d, math.pi - d)

def join(lines, gap, off=3.2, tilt=math.radians(2.2)):
    """Merge pieces that lie on one line and nearly touch."""
    lines = sorted(lines, key=length, reverse=True)
    done = []
    while lines:
        base = lines.pop(0)
        grown = True
        while grown:
            grown = False
            a, L = angle(base), max(length(base), 1e-6)
            ux, uy = (base[2] - base[0]) / L, (base[3] - base[1]) / L
            for i, s in enumerate(lines):
                if turn(angle(s), a) > tilt: continue
                along = [(x - base[0]) * ux + (y - base[1]) * uy for x, y in ((s[0], s[1]), (s[2], s[3]))]
                across = [abs(-(x - base[0]) * uy + (y - base[1]) * ux) for x, y in ((s[0], s[1]), (s[2], s[3]))]
                if max(across) > off or min(along) > L + gap or max(along) < -gap: continue
                lo, hi = min(0, *along), max(L, *along)
                base = (base[0] + ux * lo, base[1] + uy * lo, base[0] + ux * hi, base[1] + uy * hi)
                lines.pop(i); grown = True
                break
        done.append(base)
    return done

def draw(key, spec):
    import tempfile
    from PIL import Image
    source = media.PHOTOS[key]
    with tempfile.TemporaryDirectory() as temp:
        photo = media.load(source["src"], temp)
    if "crop" in source: photo = photo.crop(source["crop"])
    H = round(photo.height * W / photo.width)
    gray = cv2.cvtColor(np.array(photo.resize((W, H), Image.LANCZOS)), cv2.COLOR_RGB2GRAY)
    gray = cv2.createCLAHE(2.0, (8, 8)).apply(cv2.bilateralFilter(gray, 7, 32, 7))
    lines = join([s for s in segments(gray) if length(s) > 9], gap=16)
    def allowed(s):
        x, y = (s[0] + s[2]) / 2 / W, (s[1] + s[3]) / 2 / H
        return not any(l < x < r and t < y < b for l, t, r, b in spec["skip"])
    lines = sorted((s for s in lines if length(s) > spec["min"] * W and allowed(s)), key=length, reverse=True)
    kept = []
    for s in lines:  # a double edge (both sides of one bar) becomes a single line
        def near(k):
            if turn(angle(k), angle(s)) > math.radians(2): return False
            L = length(k); ux, uy = (k[2] - k[0]) / L, (k[3] - k[1]) / L
            mx, my = (s[0] + s[2]) / 2 - k[0], (s[1] + s[3]) / 2 - k[1]
            return abs(-mx * uy + my * ux) < 4 and -6 < mx * ux + my * uy < L + 6
        if not any(near(k) for k in kept): kept.append(s)
        if len(kept) >= spec["keep"]: break
    # drawn from the outside in, longest lines first within each of three passes
    groups = [kept[:len(kept) // 5], kept[len(kept) // 5: len(kept) // 2], kept[len(kept) // 2:]]
    rings = "".join(f'<path pathLength="1" d="M{x - r:g} {y:g}a{r:g} {r:g} 0 0 1 {2 * r:g} 0a{r:g} {r:g} 0 0 1 {-2 * r:g} 0"/>'
                    for x, y, r in spec.get("rings", []))
    paths = "".join(
        f'<g class="pass">' + (rings if not i else "") + "".join(f'<path pathLength="1" d="M{s[0]:.0f} {s[1]:.0f}L{s[2]:.0f} {s[3]:.0f}"/>' for s in g) + "</g>"
        for i, g in enumerate(groups))
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"{key}.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" fill="none" stroke="currentColor" preserveAspectRatio="xMidYMid slice">{paths}</svg>')
    print(key, len(kept), "lines", (OUT / f"{key}.svg").stat().st_size, "bytes")

def blurs():
    """A 20 px version of every photograph, stored in src/blur.json and shown until the real one has loaded."""
    import base64, io, json
    from PIL import Image
    out = {}
    for key, (w, h, sizes, *_) in json.loads(Path("src/images.json").read_text()).items():
        small = Image.open(f"assets/images/{key}-{min(sizes)}.webp").convert("RGB")
        small = small.resize((20, max(1, round(20 * h / w))), Image.LANCZOS)
        data = io.BytesIO()
        small.save(data, "WEBP", quality=42, method=6)
        out[key] = "data:image/webp;base64," + base64.b64encode(data.getvalue()).decode()
    Path("src/blur.json").write_text(json.dumps(out, indent=1) + "\n", newline="\n")
    print("blurs", len(out), round(sum(map(len, out.values())) / len(out)), "bytes each")

# The opening slides, as small pictures for the control that chooses between them.
# The aerial is cut closer (left, top, right, bottom as shares), so the mosque still reads at this size.
THUMBS = {"markaz-township": (.42, .075, .94, .641), "tigris-lobby": None, "heritage-villa": None, "retailcloud": None, "kuttiyadi-residence": None}
def thumbs():
    from PIL import Image, ImageOps
    Path("assets/thumbs").mkdir(exist_ok=True)
    sizes = __import__("json").loads(Path("src/images.json").read_text())
    for key, cut in THUMBS.items():
        photo = Image.open(f"assets/images/{key}-{min(sizes[key][2])}.webp").convert("RGB")
        if cut: photo = photo.crop(tuple(round(s * n) for s, n in zip(cut, photo.size * 2)))
        ImageOps.fit(photo, (264, 176), Image.LANCZOS).save(f"assets/thumbs/{key}.webp", "WEBP", quality=74, method=6)

if __name__ == "__main__":
    for key in sys.argv[1:] or DRAWINGS:
        draw(key, DRAWINGS[key])
    blurs()
    thumbs()
