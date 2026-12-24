# Turns the pictures from render.mjs into the files of the page:
#   python scripts/plot/pack.py <folder>        in the root of the project
# assets/plot/open.webp is the empty plot. The others hold only what differs from it (the building and its shadow) and
# are transparent elsewhere, so they can be laid over it. "-s" is the upright picture for phones. src/plot.json keeps
# the lime lines.
import json, os, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
source, target = Path(sys.argv[1]), Path('assets/plot')
target.mkdir(parents=True, exist_ok=True)
plans = json.loads((source / 'plans.json').read_text())
lines = {}
for view, end, width in (('wide', '', 2560), ('tall', '-s', 1080)):
    kinds = plans[view]; w, h = kinds.pop('size'); high = round(width * h / w)
    lines[view] = {'size': [1000, round(1000 * h / w, 1)], 'at': [width, high], **{k: ''.join('M' + 'L'.join(f'{x:g} {y:g}' for x, y in run) for run in runs) for k, runs in kinds.items()}}
    read = lambda k: Image.open(source / f'{k}-{view}.png').convert('RGB').resize((width, high), Image.LANCZOS)
    ground = read('open'); ground.save(target / f'open{end}.webp', quality=74, method=6)
    g = np.asarray(ground.filter(ImageFilter.GaussianBlur(2)), float)
    print(f'open{end}', os.path.getsize(target / f'open{end}.webp') // 1024, 'KB')
    for k in kinds:
        if k == 'open': continue
        picture = read(k); d = np.abs(np.asarray(picture.filter(ImageFilter.GaussianBlur(2)), float) - g).max(2)
        # everything that differs, closed and a little wider than it is, with a soft edge
        mask = Image.fromarray(((d > 7) * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5))
        mask = mask.resize((width // 4, high // 4), Image.BOX).point(lambda v: 255 if v > 20 else 0).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.6)).resize((width, high), Image.BICUBIC).point(lambda v: min(255, int(v * 1.6)))
        picture.putalpha(mask); picture.save(target / f'{k}{end}.webp', quality=76, method=6, alpha_quality=70)
        ys, xs = np.nonzero(np.asarray(mask) > 128); print(f'{k}{end}', os.path.getsize(target / f'{k}{end}.webp') // 1024, 'KB', 'from', round(ys.min() / high * 100), 'to', round(ys.max() / high * 100), '% down,', round(xs.min() / width * 100), 'to', round(xs.max() / width * 100), '% across')
Path('src/plot.json').write_text(json.dumps(lines, separators=(',', ':')) + '\n')
