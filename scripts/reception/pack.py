"""Turns the pictures of render.mjs into what src/room.js and the About page use.

    python scripts/reception/pack.py <folder>

Writes assets/about/: each stage of the room as WebP in two sizes, the distances (lossless), the two drawings as SVG,
and one small picture of every trade for visitors without the moving scene. Needs Pillow.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

source = Path(sys.argv[1])
target = Path(__file__).resolve().parents[2] / 'assets' / 'about'
target.mkdir(parents=True, exist_ok=True)
SIZES = {'wide': [('', 2560), ('-s', 1600)], 'tall': [('', 1200), ('-s', 800)]}
QUALITY = {'finished': 90, 'unlit': 84, 'clay': 86, 'frame': 88}
PAPER, INK, CLAY = (247, 246, 243), (27, 26, 24), (185, 98, 60)


def chains(lines):
    """Joins pieces of equal weight that meet end to end, so that an arch is one stroke.

    The outlines of the letters are many short pieces with small gaps, where a piece ran just behind an edge; they are
    joined across those gaps."""
    cells = {}
    cell = lambda p: (int(p[0] // 9), int(p[1] // 9))
    items = [{'p': [l['a'], l['b']], 'w': l['weight'], 'used': False} for l in lines]
    for item in items:
        for end in (0, 1):
            cells.setdefault(cell(item['p'][end]), []).append((item, end))

    def next_to(here, weight):
        x, y = cell(here)
        near = [
            (((o['p'][e][0] - here[0]) ** 2 + (o['p'][e][1] - here[1]) ** 2) ** 0.5, n, o, e)
            for n, (o, e) in enumerate(piece for dx in (-1, 0, 1) for dy in (-1, 0, 1) for piece in cells.get((x + dx, y + dy), []))
            if not o['used'] and o['w'] == weight
        ]
        best = min(near, key=lambda c: c[:2], default=None)
        return best[2:] if best and best[0] <= (9 if weight > 1 else 0.8) else None

    out = []
    for item in items:
        if item['used']:
            continue
        item['used'] = True
        run = list(item['p'])
        for side in (1, 0):
            while found := next_to(run[-1] if side else run[0], item['w']):
                other, end = found
                other['used'] = True
                points = [other['p'][end], other['p'][1 - end]]
                run = run + points if side else points[::-1] + run
        out.append((item['w'], run))
    letters = [run for weight, run in out if weight > 1]
    apart = lambda p, q: ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5
    # What is left of the letters are a few long strokes: they are joined at their nearest ends, and each is closed.
    while True:
        joints = [(apart(a[i], b[j]), n, m, i, j) for n, a in enumerate(letters) for m, b in enumerate(letters) if n < m for i in (0, -1) for j in (0, -1)]
        near = min(joints, default=None)
        if not near or near[0] > 26:
            break
        _, n, m, i, j = near
        b = letters.pop(m)
        a = letters.pop(n)
        letters.append((a if i else a[::-1]) + (b[::-1] if j else b))
    letters = [run + [run[0]] if apart(run[0], run[-1]) < 40 else run for run in letters if length(run) > 30]
    return [(weight, run) for weight, run in out if weight <= 1] + [(1.1, run) for run in letters]


def thin(run, slack):
    """Leaves out points that lie on a straight line between their neighbours."""
    if len(run) < 3:
        return run
    (x0, y0), (x1, y1) = run[0], run[-1]
    length = max(1e-6, ((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5)
    far, at = max((abs((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0)) / length if length > 1 else ((x - x0) ** 2 + (y - y0) ** 2) ** 0.5, i) for i, (x, y) in enumerate(run[1:-1], 1))
    if far <= slack:
        return [run[0], run[-1]]
    return thin(run[: at + 1], slack)[:-1] + thin(run[at:], slack)


def stroke(run, k):
    points = [(round(x * k), round(y * k)) for x, y in run]
    d = f'M{points[0][0]} {points[0][1]}'
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        dx, dy = x1 - x0, y1 - y0
        if dx or dy:
            d += f'v{dy}' if not dx else f'h{dx}' if not dy else f'l{dx} {dy}'.replace(' -', '-')
    return d if len(d) > len(f'M{points[0][0]} {points[0][1]}') else ''


def length(run):
    return sum(((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** 0.5 for a, b in zip(run, run[1:]))


def svg(view):
    data, sizes = (json.loads((source / f'{name}-{view}.json').read_text()) for name in ('lines', 'sizes'))
    k = 2560 / data['w'] if view == 'wide' else 1800 / data['h']
    w, h = round(data['w'] * k), round(data['h'] * k)
    runs = [(weight, thin(run, 0.55)) for weight, run in chains(data['lines'])]
    runs = [(weight, run) for weight, run in runs if length(run) * k > 7]
    # The lines that carry the room are drawn one by one, from the floor up; the fine ones come in together.
    main = sorted((r for r in runs if r[0] >= 0.5 and length(r[1]) * k > 60), key=lambda r: -max(p[1] for p in r[1]))
    fine = [r for r in runs if not (r[0] >= 0.5 and length(r[1]) * k > 60)]
    passes = 5
    size = -(-len(main) // passes)
    body = ''.join(
        f'<g class="pass">{"".join(f"""<path pathLength="1" stroke-width="{2.1 if weight < 0.7 else 3.1}" d="{stroke(run, k)}"/>""" for weight, run in main[n * size : (n + 1) * size])}</g>'
        for n in range(passes)
    )
    for n, (low, high, wide) in enumerate([(0, 0.3, 1.1), (0.3, 0.45, 1.4), (0.45, 9, 1.8)]):
        d = ''.join(stroke(run, k) for weight, run in fine if low <= weight < high)
        body += f'<path class="fine" stroke-width="{wide}" d="{d}"/>'
    measured = ''.join(stroke([l['a'], l['b']], k) for l in sizes['lines'])
    body += f'<path class="sizes" stroke-width="2.2" d="{measured}"/>'
    (target / f'lines-{view}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" fill="none" stroke="currentColor" preserveAspectRatio="xMidYMid slice">{body}</svg>', encoding='utf-8')
    print(view, len(main), 'strokes,', len(fine), 'fine lines,', (target / f'lines-{view}.svg').stat().st_size // 1024, 'KB')
    return data, sizes


def sketch(data, sizes, ground, measured):
    """The drawing on paper, or with its sizes on the white model."""
    big = ground.resize((data['w'], data['h']), Image.LANCZOS) if ground else Image.new('RGB', (data['w'], data['h']), PAPER)
    pen = ImageDraw.Draw(big)
    for weight, run in chains(data['lines']):
        shade = min(1, 0.35 + weight * 0.6)
        pen.line([tuple(p) for p in run], fill=tuple(round(p + (i - p) * shade) for p, i in zip(PAPER, INK)), width=2 if weight < 0.7 else 3)
    if measured:
        for line in sizes['lines']:
            pen.line(line['a'] + line['b'], fill=CLAY, width=4)
    return big


if (source / 'day-desk.png').exists():  # the contact section: python scripts/reception/pack.py <folder of "desk">
    target = target.parent / 'contact'
    target.mkdir(exist_ok=True)
    for view, suffix, width in (('desk', '', 2560), ('desk-tall', '-s', 1200)):
        for state, quality in (('day', 84), ('dim', 72)):
            picture = Image.open(source / f'{state}-{view}.png').convert('RGB')
            wide = width if state == 'day' else width // 2  # seen for a moment only, before the lamps go on
            picture.resize((wide, round(picture.height * wide / picture.width)), Image.LANCZOS).save(target / f'{state}{suffix}.webp', quality=quality, method=6)
    print('Written', sum(f.stat().st_size for f in target.iterdir()) // 1024, 'KB to', target)
    raise SystemExit

for view, widths in SIZES.items():
    pictures = {}
    for state, quality in QUALITY.items():
        picture = pictures[state] = Image.open(source / f'{state}-{view}.png').convert('RGB')
        for suffix, width in widths:
            small = picture if width == picture.width else picture.resize((width, round(picture.height * width / picture.width)), Image.LANCZOS)
            small.save(target / f'{state}-{view}{suffix}.webp', quality=quality, method=6)
    Image.open(source / f'depth-{view}.png').convert('RGB').save(target / f'depth-{view}.webp', lossless=True, quality=100, method=6, exact=True)
    data, sizes = svg(view)
    if view == 'wide':
        pale = Image.blend(pictures['clay'], Image.new('RGB', pictures['clay'].size, PAPER), 0.35)
        stills = [sketch(data, sizes, None, False), pictures['clay'], sketch(data, sizes, pale, True), pictures['frame'], pictures['finished']]
        for name, still in zip(['architects', 'visualisers', 'draughtsmen', 'technicians', 'contractors'], stills):
            still.resize((1280, 720), Image.LANCZOS).save(target / f'{name}.webp', quality=78, method=6)
print('Written', sum(f.stat().st_size for f in target.iterdir()) // 1024, 'KB to', target)
