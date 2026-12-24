"""Line drawings for the photographs of the enquiry section, in the manner of the services scene: the drawing rises
first and the photograph follows it. Run locally; the Node build only uses the finished files in assets/sketches.

    python scripts/sketches.py            every photograph the enquiry uses, from src/data.mjs
    python scripts/sketches.py key key    only these

The edges of the photograph are found pixel by pixel, smoothed along their length and written as an SVG in the
photograph's own proportions, so the drawing sits exactly on the picture.
"""
from pathlib import Path
import json
import re
import sys
import cv2
import numpy as np

OUT = Path("assets/sketches")
W = 1000

def sketch(key, sizes):
    file = Path("assets/images") / f"{key}-{min((s for s in sizes if s >= W), default=max(sizes))}.webp"
    rgb = cv2.imdecode(np.fromfile(file, np.uint8), cv2.IMREAD_COLOR)
    h = round(rgb.shape[0] * W / rgb.shape[1])
    grey = cv2.cvtColor(cv2.resize(rgb, (W, h), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    for _ in range(2):
        grey = cv2.bilateralFilter(grey, 9, 42, 9)
    edge = cv2.Canny(cv2.createCLAHE(2.0, (8, 8)).apply(grey), 40, 110)
    count, label, stats, _ = cv2.connectedComponentsWithStats(edge, connectivity=8)
    span = np.maximum(stats[:, cv2.CC_STAT_WIDTH], stats[:, cv2.CC_STAT_HEIGHT])
    # the longest lines only, so that leaves and woven patterns do not turn into noise
    order = [i for i in np.argsort(-span) if i and span[i] > 32][:700]
    edge = (np.isin(label, order) * 255).astype(np.uint8)
    weights = np.exp(-0.5 * (np.arange(-10, 11) / 3.6) ** 2)
    weights /= weights.sum()
    d = []
    for path in cv2.findContours(edge, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)[0]:
        path = path[:, 0].astype(np.float64)
        if len(path) < 32:
            continue
        around = np.vstack([path[-10:], path, path[:10]])
        path = np.stack([np.convolve(around[:, k], weights, "valid") for k in (0, 1)], 1).astype(np.float32)
        path = cv2.approxPolyDP(path[:, None], 0.45, True)[:, 0]
        points = np.round(path).astype(int)
        step = np.diff(points, axis=0)
        d.append(f"M{points[0][0]} {points[0][1]}l" + " ".join(f"{x} {y}" for x, y in step if x or y) + "z")
    OUT.mkdir(parents=True, exist_ok=True)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {h}" width="{W}" height="{h}" fill="none" stroke="#1b1a18" '
           f'stroke-width=".9" stroke-linejoin="round"><path d="{"".join(d)}"/></svg>')
    (OUT / f"{key}.svg").write_text(svg.replace(" -", "-"))
    print(key, len(d), "lines", (OUT / f"{key}.svg").stat().st_size // 1024, "KB")

if __name__ == "__main__":
    images = json.loads(Path("src/images.json").read_text())
    keys = sys.argv[1:] or sorted(set(re.findall(r"(?:scene:|enquiryScene =) '([\w-]+)'", Path("src/data.mjs").read_text(encoding="utf-8"))))
    for key in keys:
        sketch(key, images[key][2])
