"""Packs the rendered pictures of the house for the site.

    python scripts/house/pack.py <folder with large/, small/, still/ and scene.json>

frames.bin and frames-s.bin hold every picture as AVIF, one after another. In front of them (little-endian): the number
of pictures and of parts of the house, the size of each picture, twelve numbers for each picture (its moment, how the
view moved since the one before, where the camera stood, where it looked, how wide, how high the roof hung), and
sixteen small numbers for each part of the house. So src/house.js can use a picture as soon as it has arrived, and
knows the shape of the house to lay the pictures on.
The four still pictures are for the list that shows without the scene.
"""
import io
import json
import struct
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

source = Path(sys.argv[1])
target = Path(__file__).parents[2] / 'assets' / 'house'
target.mkdir(parents=True, exist_ok=True)
scene = json.loads((source / 'scene.json').read_text())
MOMENTS = scene['moments']
# What the visitor looks at while the page stands still keeps more detail than what flies past.
RESTS = ((21, 27, 8), (59.5, 62, 12), (110, 120, 11), (147, 153, 16))
QUALITY = {'large': 34, 'small': 33}


PAPER = (247, 246, 243)  # the page colour, --paper in style.css
# White survives compression, the page colour does not. So the paper is stored as white, and house.js multiplies the
# page colour back in; otherwise the picture would show as a faint square on the page. The palest shade, at the rim
# of the shadow, runs out into white.
def white(value, paper):
    shade = max(0, 255 - value * 255 / paper)
    return round(255 - max(0, (shade * shade + 9) ** 0.5 - 3))


WHITE = [white(v, paper) for paper in PAPER for v in range(256)]


def quality(moment, folder):
    return QUALITY[folder] + max([extra for start, end, extra in RESTS if start <= moment <= end], default=0)


def pack(file, kind, size=None, table=None, **options):
    data = io.BytesIO()
    picture = Image.open(file).convert('RGB')
    if size and picture.width != size:
        picture = picture.resize((size, size), Image.LANCZOS)
    (picture.point(table) if table else picture).save(data, kind, **options)
    return data.getvalue()


def frame(job):
    folder, number, size = job
    file = source / folder / f'{number:03}.png'
    if not file.exists():
        file = source / 'large' / file.name
    return pack(file, 'AVIF', size, WHITE, quality=quality(MOMENTS[number], folder), speed=3)


def head(folder, step, pictures):
    numbers = []
    for moment, move, view in zip(MOMENTS[::step], scene[folder], scene['views'][::step], strict=True):
        numbers += [moment, *move, *view]
    parts = [number for part in scene['parts'] for number in part]
    assert len(numbers) == len(pictures) * 12 and len(parts) == len(scene['parts']) * 16
    start = struct.pack(f'<{len(pictures) + 2}I{len(numbers)}f', len(pictures), len(scene['parts']), *map(len, pictures), *numbers)
    return start + struct.pack(f'<{len(parts)}h', *parts)


for folder, name, step, size in (('large', 'frames', 1, 1280), ('small', 'frames-s', 2, 800)):
    with ThreadPoolExecutor(6) as pool:
        pictures = list(pool.map(frame, [(folder, i, size) for i in range(0, len(MOMENTS), step)]))
    (target / f'{name}.bin').write_bytes(head(folder, step, pictures) + b''.join(pictures))
    print(name, len(pictures), 'pictures', round(sum(map(len, pictures)) / 1024), 'KB, largest', max(map(len, pictures)) // 1024, 'KB')
for name, file in {'drawing': 'still/drawing', 'plan': 'still/plan', 'room': f'large/{MOMENTS.index(114):03}', 'house': f'large/{len(MOMENTS) - 1:03}'}.items():
    (target / f'{name}.webp').write_bytes(pack(source / f'{file}.png', 'WEBP', 960, quality=80, method=6))
