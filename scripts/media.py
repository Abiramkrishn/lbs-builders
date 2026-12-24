"""Prepare the site's photographs. Run locally when a source photo changes; the Node build only
uses the finished files in assets/images and the manifest in src/images.json.

    python scripts/media.py            every photo
    python scripts/media.py key key    only these

Each entry: where the original is, the crop taken from it (left, top, right, bottom, in original
pixels) and, for photographs shown across the full screen, AVIF copies as well as WebP.
Edits are limited to cropping and levelling. Never list a width larger than the crop: nothing is enlarged.

`level` straightens a photograph taken with a tilted camera, so that walls, columns and frames stand upright:
(roll and pitch of the camera in degrees, focal length as a part of the longest side, then left, top, right and
bottom of what is kept). Take it out to have the photograph as it was. A `crop` beside it is ignored.
"""
from pathlib import Path
import io
import json
import math
import subprocess
import sys
import tempfile
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
SOURCE = Path("Images and Videos")
RAR = SOURCE / "From image.rar"
DECK = SOURCE / "Kerala karnataka Tamilnadu Telangana Overseas.zip"
PDF = "LBS_Builders_Company_Profile.pdf"
OUT = Path("assets/images")
MANIFEST = Path("src/images.json")

def rar(name): return ("file", RAR / name)
def deck(slide): return ("deck", slide)
def pdf(xref): return ("pdf", xref)
def frame(name, seconds): return ("frame", SOURCE / name, seconds)

LOBBY = rar("DSC00127.JPG.jpg")
LEVEL = (-1.65, 6.95, 0.5) # how the camera stood in the lobby
AERIAL = rar("585 (1).jpg")
ROOMS = SOURCE / "Design views, enlarged from the portfolio"
def room(name): return dict(src=("file", ROOMS / f"{name}.jpg"), sizes=(480, 800, 1200), og=False)
def founders(name): return ("file", SOURCE / "Founders" / name)
def restored(name): return ("file", SOURCE / "Restored" / f"{name}.jpg")
# For photographs that fill the window on the Projects pages
WINDOW = dict(avif=True, sizes=(640, 1000, 1500, 2000, 2560))
PHOTOS = {
    # Tigris Valley, Markaz Knowledge City: one 24-megapixel photograph and close-ups cut from it
    "tigris-lobby": dict(src=LOBBY, avif=True, sizes=(800, 1200, 1600, 2400, 3200)),
    "tigris-wall": dict(src=LOBBY, crop=(1400, 1180, 2700, 2480)),
    # The same photograph levelled, for the page of the project; the home page and Services keep the two above
    "tigris-hall": dict(src=LOBBY, level=LEVEL + (228, -467, 5869, 3293), avif=True, sizes=(800, 1200, 1600, 2400, 3200)),
    "tigris-columns": dict(src=LOBBY, level=LEVEL + (1774, -160, 3774, 1040)),
    "tigris-blocks": dict(src=LOBBY, level=LEVEL + (1400, 830, 2670, 2100)),
    "tigris-seating": dict(src=LOBBY, crop=(1300, 2560, 2980, 3520)),
    "tigris-floor": dict(src=LOBBY, crop=(3080, 2790, 4940, 3720)),
    # Markaz Knowledge City
    "markaz-aerial": dict(src=AERIAL, avif=True, sizes=(800, 1200, 1600, 2400, 3200)),
    # the opening slide: cut so the mosque stands clear of the headline
    "markaz-township": dict(src=AERIAL, crop=(0, 683, 4826, 3640), avif=True, sizes=(800, 1200, 1600, 2400), crf=34),
    "markaz-mosque": dict(src=AERIAL, crop=(1750, 640, 4710, 2500), avif=True, sizes=(800, 1200, 1600, 2000)),
    "markaz-minarets": dict(src=deck(4), crop=(640, 215, 1800, 735)),
    "markaz-convention": dict(src=AERIAL, crop=(0, 2280, 900, 3000)),
    "markaz-hospital": dict(src=AERIAL, crop=(640, 1020, 1540, 1900)),
    "markaz-sharia": dict(src=AERIAL, crop=(3880, 1700, 4640, 2360)),
    "markaz-school": dict(src=AERIAL, crop=(3120, 2520, 4020, 3320)),
    "markaz-night": dict(src=("file", SOURCE / "Wikimedia Commons" / "Markaz_knowledge_city.jpg")),
    "alif-school": dict(src=frame("1U9A9887.MP4", 1.0)),
    "markaz-dome": dict(src=pdf(3), crop=(26, 22, 762, 702)),
    "markaz-hall": dict(src=pdf(20), crop=(20, 20, 440, 612)),
    "markaz-column": dict(src=pdf(17), crop=(22, 20, 440, 392)),
    # Fezinn Hotel
    "fezinn-buffet": dict(src=rar("Untitled Design - 1.jpg")),
    "fezinn-table": dict(src=rar("f64e76e5-e716-4a4b-9923-d786ab051259.jpg"), crop=(0, 0, 1159, 1558)),
    "fezinn-night": dict(src=rar("f0063039-9390-493c-81f1-931e9ea68bc2.jpg")),
    "fezinn-lounge": dict(src=rar("Fezinn-Visuals-27 (1).png")),
    "fezinn-dining": dict(src=rar("Fezinn-Visuals-12.png")),
    "fezinn-lobby": dict(src=rar("Fezinn-Visuals-11.png")),
    # Homes
    "heritage-villa": dict(src=rar("WhatsApp Image 2026-08-18 at 10.05.52 PM (3) (1).jpg")),
    "nadumuttam": dict(src=rar("WhatsApp Image 2026-08-18 at 10.05.52 PM (1).jpg")),
    "villa-window": dict(src=rar("WhatsApp Image 2026-08-18 at 10.05.51 PM.jpg")),
    "villa-armchair": dict(src=rar("WhatsApp Image 2026-08-18 at 10.05.53 PM (1).jpg")),
    "courtyard": dict(src=deck(12), crop=(946, 60, 1800, 1036)),  # the same villa, as the portfolio shows it
    "timber-console": dict(src=("file", SOURCE / "WhatsApp Image 2026-12-18 at 2.33.54 PM18.jpeg"), crop=(170, 0, 960, 1280)),
    "villa-carving": dict(src=rar("WhatsApp Image 2026-08-18 at 10.05.55 PM.jpg")),
    "studio-lounge": dict(src=rar("image.png")),
    "studio-dining": dict(src=rar("image (2).png")),
    "studio-vanity": dict(src=rar("image (1).png")),
    "tirur-residence": dict(src=rar("5d5089cb-b9ba-4e11-b085-38151759076a.jpg")),
    "tirur-stair": dict(src=rar("WhatsApp Image 2026-07-17 at 4.05.29 PM.jpg"), crop=(0, 6, 912, 1280)),
    "kuttiyadi-residence": dict(src=rar("207.jpg"), crop=(0, 130, 1800, 1480)),
    # Workplaces
    "retailcloud": dict(src=rar("image (7).png")),
    "office-lighting": dict(src=rar("image (6).png")),
    "office-recreation": dict(src=rar("image (4).png")),
    "xylem-learning": dict(src=rar("0dc6c5ce-008e-4c1b-9158-8f67cf8c1d79.jpg")),
    "xylem-bay": dict(src=rar("image (3).png")),
    "xylem-console": dict(src=rar("image (10).png"), crop=(180, 190, 1100, 1420)),
    "xylem-cabin": dict(src=rar("image (9).png"), crop=(0, 380, 899, 1599)),
    "hilite-office": dict(src=rar("e2837f57-ba28-4982-af79-9eba2ceaae3a.jpg"), crop=(0, 60, 1600, 1010)),
    "icg-office": dict(src=rar("views 1.jpg"), sizes=(800, 1200, 1600, 2000)),
    "icg-desk": dict(src=rar("views 2.jpg"), sizes=(800, 1200, 1600, 2000)),
    "school-front": dict(src=rar("063d790f-e441-44ed-9a3c-6eb7b362b27d.jpg"), crop=(0, 0, 920, 960)),
    "sacred-heart-school": dict(src=rar("063d790f-e441-44ed-9a3c-6eb7b362b27d.jpg"), crop=(0, 90, 950, 700)),
    # The reception, taken out of slide 17 of the portfolio and enlarged; replace it when LBS has the original
    "lbs-reception": dict(src=("file", SOURCE / "LBS office" / "LBS reception, enlarged from the portfolio.jpg"), sizes=(480, 800, 1200)),
    # The founders
    "founders-office": dict(src=founders("Founders in the office.jpg")),
    "founders-work": dict(src=founders("Founders at work.jpg"), crop=(0, 0, 1600, 1066)),
    # Cropped alike: the three heads have one size and stand at one height, and the desk calendars are left out
    "founder-lalu": dict(src=founders("Lalu CP at the desk.jpg"), crop=(350, 149, 1280, 994)),
    "founder-baiju": dict(src=founders("Baiju T at the desk.jpg"), crop=(0, 92, 1071, 1066)),
    "founder-subeesh": dict(src=founders("Subeesh K at the desk.png"), crop=(205, 0, 1289, 985)),
    # Design visualisations from the company's portfolio deck
    "design-kitchen": dict(src=deck(9), crop=(46, 106, 1178, 736)),
    "design-bedroom": dict(src=deck(8), crop=(52, 88, 946, 552)),
    "design-wardrobe": dict(src=deck(8), crop=(1060, 28, 1800, 404)),
    "design-living": dict(src=deck(10), crop=(48, 86, 806, 480)),
    "design-library": dict(src=deck(11), crop=(268, 126, 748, 690)),
    # The seven rooms on the Services page: cut out of slides 8 to 11 and enlarged; replace them when LBS has the originals
    "room-living": room("living"),
    "room-bedroom": room("bedroom"),
    "room-wardrobe": room("wardrobe"),
    "room-pooja": room("pooja"),
    "room-ceiling": room("ceiling") | dict(sizes=(480, 800, 1152)),
    "room-library": room("library"),
    # The Projects pages. These were restored from LBS's own photographs and film (scripts/restore.py, README "Photographs").
    "villa-living": dict(src=restored("villa-living"), level=(-0.93, -2.0, 0.72, 15, 103, 2521, 1983), **WINDOW),
    "villa-court": dict(src=restored("villa-court"), **WINDOW),
    "villa-corner": dict(src=restored("villa-corner"), level=(0.69, -1.45, 0.72, 27, 69, 1628, 2206), **WINDOW),
    "villa-panel": dict(src=restored("villa-panel"), level=(0.69, -2.1, 0.72, 31, 114, 1623, 2238), **WINDOW),
    "markaz-central-dome": dict(src=restored("markaz-central-dome"), **WINDOW),
    "markaz-above": dict(src=restored("markaz-above"), **WINDOW),
    "markaz-boardroom": dict(src=restored("markaz-boardroom"), level=(0.27, -3.75, 0.7, 34, 152, 2143, 1545), **WINDOW),
    "alif-front": dict(src=restored("alif-front"), level=(0.15, 7.8, 0.9, 26, -299, 2367, 728), **WINDOW),
    "fezinn-waiting": dict(src=restored("fezinn-waiting"), level=(0.54, -4.6, 0.45, 59, 284, 2355, 1738), **WINDOW),
    "fezinn-restaurant": dict(src=restored("fezinn-restaurant"), **WINDOW),
    "fezinn-breakfast": dict(src=restored("fezinn-breakfast"), **WINDOW),
    "fezinn-cafe": dict(src=restored("fezinn-cafe"), **WINDOW),
    "tigris-lounge": dict(src=restored("tigris-lounge"), level=(-0.33, 4.05, 0.7, 26, -123, 2374, 908), **WINDOW),
    "tigris-herbs": dict(src=restored("tigris-herbs"), level=(-1.05, -1.55, 0.7, 48, 72, 2348, 1081), **WINDOW),
    "tigris-dining": dict(src=restored("tigris-dining"), level=(-1.56, -15.85, 0.7, 26, 569, 2345, 1587), **WINDOW),
    "tigris-treatment": dict(src=restored("tigris-treatment"), level=(0.15, -3.1, 0.7, 21, 103, 2375, 1137), **WINDOW),
    "tigris-rest": dict(src=restored("tigris-rest"), level=(1.35, -8.45, 0.7, 51, 289, 2369, 1307), **WINDOW),
    "kuttiyadi-garden": dict(src=restored("kuttiyadi-garden"), **WINDOW),
    "studio-living": dict(src=restored("studio-living"), level=(0.6, -2.05, 0.72, 40, 117, 2381, 2458), **WINDOW),
    "studio-table": dict(src=restored("studio-table"), level=(-1.59, -3.45, 0.72, 10, 191, 1905, 2226), **WINDOW),
    "studio-wash": dict(src=restored("studio-wash"), level=(0.66, -2.3, 0.72, 40, 129, 1955, 2466), **WINDOW),
    "retail-floor": dict(src=restored("retail-floor"), level=(0.06, -4.15, 0.45, 60, 209, 2338, 1919), **WINDOW),
    "retail-ceiling": dict(src=restored("retail-ceiling"), level=(-0.27, -5.45, 0.45, 45, 146, 2349, 1189), **WINDOW),
    "retail-games": dict(src=restored("retail-games"), level=(0.18, -3.25, 0.45, 52, 169, 2355, 1897), **WINDOW),
    "tirur-hall": dict(src=restored("tirur-hall"), **WINDOW),
    "tirur-chandelier": dict(src=restored("tirur-chandelier"), **WINDOW),
    "xylem-hall": dict(src=restored("xylem-hall"), level=(-0.18, 3.15, 0.5, 46, -102, 2440, 1692), **WINDOW),
    "xylem-green": dict(src=restored("xylem-green"), **WINDOW),
    "school-block": dict(src=restored("school-block"), level=(-2.01, 2.55, 0.72, 50, -48, 2040, 1293), **WINDOW),
}

def load(source, temp):
    kind = source[0]
    if kind == "file":
        return Image.open(source[1]).convert("RGB")
    if kind == "deck":
        import zipfile
        with zipfile.ZipFile(DECK) as z:
            return Image.open(io.BytesIO(z.read(f"{source[1]}.png"))).convert("RGB")
    if kind == "pdf":
        import pymupdf
        with pymupdf.open(PDF) as doc:
            return Image.open(io.BytesIO(doc.extract_image(source[1])["image"])).convert("RGB")
    still = Path(temp) / "frame.png"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(source[2]), "-i", source[1],
                    "-frames:v", "1", still], check=True)
    return Image.open(still).convert("RGB")

def upright(photo, roll, pitch, lens, left, top, right, bottom):
    """The photograph as a level camera would have taken it, cut to the given box."""
    w, h = photo.size
    f = lens * max(w, h)
    cr, sr, cp, sp = (fn(math.radians(v)) for v in (roll, pitch) for fn in (math.cos, math.sin))
    # From a place in the result back to the place in the photograph: turn the ray by minus pitch, then by minus roll
    def back(x, y):
        x, y, z = (x - w / 2) / f, (y - h / 2) / f, 1
        y, z = cp * y + sp * z, cp * z - sp * y
        x, y = cr * x + sr * y, cr * y - sr * x
        return x, y, z
    o, i, j = back(left, top), back(left + 1, top), back(left, top + 1)
    dx, dy = [a - b for a, b in zip(i, o)], [a - b for a, b in zip(j, o)]
    row = lambda n, c: [(f * v[n] + c * v[2]) / o[2] for v in (dx, dy, o)]
    z = [v[2] / o[2] for v in (dx, dy)]
    return photo.transform((right - left, bottom - top), Image.PERSPECTIVE, row(0, w / 2) + row(1, h / 2) + z, Image.BICUBIC)

def encode(image, path, *codec):
    with tempfile.TemporaryDirectory() as temp:
        png = Path(temp) / "in.png"
        image.save(png, compress_level=1)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", png, *codec, path], check=True)

def export(key, spec):
    with tempfile.TemporaryDirectory() as temp:
        photo = load(spec["src"], temp)
    if "level" in spec:
        photo = upright(photo, *spec["level"])
    elif "crop" in spec:
        photo = photo.crop(spec["crop"])
    width, height = photo.size
    wanted = spec.get("sizes", (480, 800, 1200, 1600))
    sizes = [w for w in wanted if w < width * 0.9] + ([] if "sizes" in spec and max(wanted) < width else [width])
    for old in OUT.glob(f"{key}-*"):
        if old.stem[len(key) + 1:].isdigit() or old.stem.endswith("-og"):
            old.unlink()
    for w in sizes:
        copy = photo if w == width else photo.resize((w, round(height * w / width)), Image.LANCZOS)
        encode(copy, OUT / f"{key}-{w}.webp", "-c:v", "libwebp", "-quality", "80" if w > 1300 else "84")
        if spec.get("avif"):
            even = copy.crop((0, 0, copy.width - copy.width % 2, copy.height - copy.height % 2))
            encode(even, OUT / f"{key}-{w}.avif", "-pix_fmt", "yuv420p", "-c:v", "libaom-av1",
                   "-still-picture", "1", "-cpu-used", "5", "-crf", str(spec.get("crf", 31 if w > 1300 else 28)))
    entry = [sizes[-1], round(height * sizes[-1] / width), sizes]
    if spec.get("avif"):
        entry.append("avif")
    if not spec.get("og", True):
        return entry
    # Share image, 1200 x 630, cut from the middle
    scale = max(1200 / width, 630 / height)
    cover = photo.resize((round(width * scale), round(height * scale)), Image.LANCZOS)
    left, top = (cover.width - 1200) // 2, (cover.height - 630) // 2
    cover.crop((left, top, left + 1200, top + 630)).save(OUT / f"{key}-og.jpg", quality=84, optimize=True)
    return entry

if __name__ == "__main__":
    manifest = {k: v for k, v in json.loads(MANIFEST.read_text()).items() if k in PHOTOS}
    keys = sys.argv[1:] or list(PHOTOS)
    for key in keys:
        manifest[key] = export(key, PHOTOS[key])
        print(key, manifest[key][:2])
    lines = ",\n".join(f"  {json.dumps(k)}: {json.dumps(v)}" for k, v in sorted(manifest.items()))
    MANIFEST.write_text("{\n" + lines + "\n}\n")
# The client interviews are cut separately: python scripts/voices.py
