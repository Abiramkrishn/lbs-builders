"""Prepare the depth pictures for the 3D walk on the home page. Run locally when a room changes; the Node
build only uses the finished files in assets/walk.

    python scripts/depth.py path/to/model.onnx [key ...]

The model is Depth Anything V2 Small (Apache 2.0), exported to ONNX. Everything runs on this computer.
For each room in src/walk.json it writes to assets/walk:
  <key>.webp       the photograph, as large as the original allows (never enlarged)
  <key>-s.webp     the same for phones
  <key>-map.webp   lossless: green is the depth, blue the line drawing
"""
from pathlib import Path
import json
import os
import sys
import cv2
import numpy as np
import onnxruntime as ort

OUT = Path("assets/walk")
ROOMS = Path("src/walk.json")
IMAGES = Path("assets/images")
MAP = 768  # width of the depth pictures

def disparity(session, rgb):
    """Relative closeness from the model, averaged over two sizes: one for the room, one for its edges."""
    h, w = rgb.shape[:2]
    total = 0
    for long_side, weight in ((770, 0.45), (1190, 0.55)):
        s = long_side / max(h, w)
        size = [max(14, round(v * s / 14) * 14) for v in (w, h)]
        x = cv2.resize(rgb, size, interpolation=cv2.INTER_AREA).astype(np.float32) / 255
        x = (x - (0.485, 0.456, 0.406)) / (0.229, 0.224, 0.225)
        out = session.run(None, {session.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0]
        d = cv2.resize(np.squeeze(out), (w, h), interpolation=cv2.INTER_CUBIC)
        lo, hi = np.percentile(d, (0.5, 99.5))
        total = total + weight * np.clip((d - lo) / (hi - lo), 0, 1.05)
    return total.astype(np.float32)

def closeness(session, rgb, key, size):
    """The model's answer for one photograph; kept in LBS_DEPTH_CACHE when that is set, to try settings quickly."""
    kept = Path(os.environ["LBS_DEPTH_CACHE"]) / f"{key}.npy" if os.environ.get("LBS_DEPTH_CACHE") else None
    if kept and kept.exists():
        return np.load(kept)
    w, h = size[0] * 2, size[1] * 2
    d = disparity(session, cv2.resize(rgb, (w, h), interpolation=cv2.INTER_AREA if rgb.shape[1] >= w else cv2.INTER_CUBIC))
    d = cv2.resize(d, size, interpolation=cv2.INTER_AREA)
    if kept:
        np.save(kept, d)
    return d

def crisp(d, size=9, rounds=2):
    """Objects end in a step, not a ramp: at an edge every pixel joins the nearer or the farther side."""
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))
    for _ in range(rounds):
        hi, lo = cv2.dilate(d, k), cv2.erode(d, k)
        step = (hi - lo) > 0.055
        d = np.where(step, np.where(hi - d < d - lo, hi, lo), d)
        d = np.where(step, cv2.medianBlur(d.astype(np.float32), 5), d)
    return d.astype(np.float32)

def whole(d, soft):
    """One unbroken surface. Nothing is cut out of the photograph: thin things (chair legs, timber slats, palm
    leaves) lie on what is around them and every step is eased, over `soft` pixels."""
    r = max(3, round(soft * 1.2)) | 1
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r, r))
    d = cv2.morphologyEx(cv2.morphologyEx(d.astype(np.float32), cv2.MORPH_CLOSE, k), cv2.MORPH_OPEN, k)
    return cv2.GaussianBlur(d, (0, 0), soft)

def lines(rgb, d):
    """The line drawing, stored as the distance to the nearest line, so it stays sharp at any size. The lines are
    found pixel by pixel, then smoothed along their length and measured four times finer, or they would show steps."""
    grey = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    calm = cv2.bilateralFilter(cv2.bilateralFilter(grey, 9, 45, 9), 9, 45, 9)
    calm = cv2.createCLAHE(2.0, (8, 8)).apply(calm)
    edge = cv2.Canny(calm, 60, 150) | cv2.Canny((np.clip(d, 0, 1) * 255).astype(np.uint8), 14, 34)
    count, label, stats, _ = cv2.connectedComponentsWithStats(edge, connectivity=8)
    span = np.maximum(stats[:, cv2.CC_STAT_WIDTH], stats[:, cv2.CC_STAT_HEIGHT])
    keep = span > 40
    keep[0] = False
    edge = (keep[label] * 255).astype(np.uint8)
    h, w = edge.shape
    fine = np.full((h * 4, w * 4), 255, np.uint8)
    weights = np.exp(-0.5 * (np.arange(-9, 10) / 3.2) ** 2)
    weights /= weights.sum()
    for path in cv2.findContours(edge, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)[0]:
        path = path[:, 0].astype(np.float64)
        if len(path) < 24:
            continue
        around = np.vstack([path[-9:], path, path[:9]])
        path = np.stack([np.convolve(around[:, k], weights, "valid") for k in (0, 1)], 1)
        cv2.polylines(fine, [np.round((path * 4 + 1.5) * 16).astype(np.int32)], True, 0, 1, cv2.LINE_8, 4)
    away = cv2.resize(cv2.distanceTransform(fine, cv2.DIST_L2, 5) / 4, (w, h), interpolation=cv2.INTER_AREA)
    return np.round(np.round(np.clip(1 - away / 2, 0, 1) * 16) * 15.5).astype(np.uint8)

def level(d):
    """Closeness from 0 (the far end) to 255 (nearest). walk.js turns it into distance with the room's "far"."""
    return np.round(np.clip(d, 0, 1) * 255).astype(np.uint8)

def save(name, rgb, quality=None):
    flags = [cv2.IMWRITE_WEBP_QUALITY, quality or 101]
    path = OUT / name
    cv2.imwrite(str(path), cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), flags)
    return path.stat().st_size // 1024

def photo(name, rgb, best, limit):
    """Foliage and fine patterns make heavy files, so quality steps down until the file is under `limit` KB."""
    for quality in range(best, 50, -6):
        size = save(name, rgb, quality)
        if size <= limit:
            break
    return size

def main(model, only):
    rooms = json.loads(ROOMS.read_text(encoding="utf-8"))
    manifest = json.loads(Path("src/images.json").read_text(encoding="utf-8"))
    session = ort.InferenceSession(model, providers=["CPUExecutionProvider"])
    OUT.mkdir(parents=True, exist_ok=True)
    for room in rooms:
        key = room["photo"]
        if only and key not in only:
            continue
        widest = min(2000, manifest[key][2][-1]) if 2000 in manifest[key][2] or manifest[key][2][-1] <= 2000 else 1600
        rgb = cv2.cvtColor(cv2.imdecode(np.fromfile(IMAGES / f"{key}-{widest}.webp", np.uint8), cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB)
        h, w = rgb.shape[:2]
        if room.get("size", w) < w:
            h, w = round(h * room["size"] / w), room["size"]
            rgb = cv2.resize(rgb, (w, h), interpolation=cv2.INTER_AREA)
        mw, mh = MAP, round(MAP * h / w)
        small = cv2.resize(rgb, (mw, mh), interpolation=cv2.INTER_AREA)
        d = np.clip(closeness(session, rgb, key, (mw, mh)), 0, 1)
        drawn = lines(small, crisp(d))
        d = whole(d, room["soft"])
        sizes = [
            photo(f"{key}.webp", rgb, 80, 330),
            photo(f"{key}-s.webp", cv2.resize(rgb, (900, round(900 * h / w)), interpolation=cv2.INTER_AREA) if w > 900 else rgb, 74, 110),
            save(f"{key}-map.webp", np.dstack([np.zeros_like(drawn), level(d), drawn])),
        ]
        print(f"{key}: {w}x{h}, {sizes} KB")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
