# Renders the plan of Kozhikode on the Contact page as an architect's site model: white card with the streets cut into
# it, the rivers open and the low hills in steps. Also draws the same plan in ink, which the page shows first.
#   python path/to/scripts/map/city.py [quick]     in any folder; what it needs is fetched into it (about 13 MB) and kept
# Writes out/kozhikode.webp, out/kozhikode-s.webp, out/kozhikode-lines.webp. Streets, rivers and coast: OpenStreetMap
# (ODbL: the credit line in src/data.mjs is required). Heights: Terrain Tiles on AWS, as in get.py.
import json, math, os, sys, urllib.request, urllib.parse, concurrent.futures as cf
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
W, S, E, N = 75.615, 11.163, 75.945, 11.347  # the picture; src/pages.mjs places the two offices in the same box
QUICK = 'quick' in sys.argv
WIDTH = 1500 if QUICK else 3600
UA = {'User-Agent': 'map-data-fetch/1.0'}
QUERY = '''[out:json][timeout:80];(
way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|motorway_link|trunk_link|primary_link|living_street)$"](11.16,75.70,11.35,75.95);
way["railway"="rail"](11.16,75.70,11.35,75.95);way["natural"~"^(coastline|water)$"](11.16,75.70,11.35,75.95);way["waterway"~"^(river|canal|riverbank)$"](11.16,75.70,11.35,75.95);
relation["natural"="water"](11.16,75.70,11.35,75.95););out geom;'''
mx = lambda lon: (np.asarray(lon, float) + 180) / 360
my = lambda lat: (1 - np.log(np.tan(np.radians(lat)) + 1 / np.cos(np.radians(lat))) / math.pi) / 2
X0, X1, Y0, Y1 = float(mx(W)), float(mx(E)), float(my(N)), float(my(S))
w0, h0 = WIDTH, round(WIDTH * (Y1 - Y0) / (X1 - X0))
SS = 1.5
w, h = round(w0 * SS), round(h0 * SS)
KM = w / ((E - W) * 111.32 * math.cos(math.radians((S + N) / 2)))  # pixels to a kilometre


def fetch():
    os.makedirs('raw', exist_ok=True)
    if not os.path.exists('raw/kozhikode.json'):
        body = urllib.parse.urlencode({'data': QUERY}).encode()
        open('raw/kozhikode.json', 'wb').write(urllib.request.urlopen(urllib.request.Request('https://overpass-api.de/api/interpreter', body, UA), timeout=100).read())
    n = 2 ** 12
    jobs = [(x, y) for x in range(int(X0 * n), int(X1 * n) + 1) for y in range(int(Y0 * n), int(Y1 * n) + 1)]
    def tile(at):
        f = f'raw/12_{at[0]}_{at[1]}.png'
        if not os.path.exists(f):
            open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{at[0]}/{at[1]}.png', headers=UA), timeout=60).read())
    with cf.ThreadPoolExecutor(8) as pool: list(pool.map(tile, jobs))


def heights():
    n = 2 ** 12; tx, ty = int(X0 * n), int(Y0 * n); cols, rows = int(X1 * n) - tx + 1, int(Y1 * n) - ty + 1
    big = np.zeros((rows * 256, cols * 256), np.float32)
    for r in range(rows):
        for c in range(cols):
            a = np.asarray(Image.open(f'raw/12_{tx + c}_{ty + r}.png').convert('RGB'), np.float32)
            big[r * 256:r * 256 + 256, c * 256:c * 256 + 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    big = nd.gaussian_filter(big, 3.4)
    px = (X0 + (np.arange(w) + .5) / w * (X1 - X0)) * n * 256 - tx * 256 - .5; py = (Y0 + (np.arange(h) + .5) / h * (Y1 - Y0)) * n * 256 - ty * 256 - .5
    return nd.map_coordinates(big, np.meshgrid(py, px, indexing='ij'), order=1, mode='nearest')


spot = lambda g: [(float(x), float(y)) for x, y in zip((mx([p['lon'] for p in g]) - X0) / (X1 - X0) * w, (my(np.array([p['lat'] for p in g])) - Y0) / (Y1 - Y0) * h)]
def mask(lines=(), areas=(), holes=()):
    im = Image.new('L', (w, h)); d = ImageDraw.Draw(im)
    for a in areas: d.polygon(a, fill=255)
    for a in holes: d.polygon(a, fill=0)
    for g, wide in lines:
        d.line(g, fill=255, width=max(1, round(wide)), joint='curve')
        if wide > 3: r = wide / 2; [d.ellipse((x - r, y - r, x + r, y + r), fill=255) for x, y in (g[0], g[-1])]
    return np.asarray(im, np.float32) / 255
def rings(members):
    """joins the pieces of a river's outline into closed rings"""
    todo = [spot(m['geometry']) for m in members if m.get('geometry')]; out = []
    while todo:
        run = todo.pop()
        while math.dist(run[0], run[-1]) > .5:
            for i, piece in enumerate(todo):
                if math.dist(run[-1], piece[0]) < .5: run += piece[1:]; todo.pop(i); break
                if math.dist(run[-1], piece[-1]) < .5: run += piece[::-1][1:]; todo.pop(i); break
            else: break
        out.append(run)
    return [r for r in out if len(r) > 2]


fetch()
data = json.load(open('raw/kozhikode.json', encoding='utf-8'))['elements']
WIDE = {'motorway': 46, 'trunk': 46, 'primary': 36, 'secondary': 30, 'tertiary': 24, 'motorway_link': 24, 'trunk_link': 24, 'primary_link': 24, 'unclassified': 15, 'residential': 12, 'living_street': 11}  # metres, wider than they are
roads, coast, rail, water, holes, streams = [], [], [], [], [], []
for e in data:
    t = e.get('tags', {})
    if e['type'] == 'relation':
        water += rings([m for m in e['members'] if m.get('role') != 'inner']); holes += rings([m for m in e['members'] if m.get('role') == 'inner'])
    elif e['type'] == 'way' and e.get('geometry'):
        g = spot(e['geometry'])
        if t.get('highway') in WIDE: roads.append((g, WIDE[t['highway']] * KM / 1000, t['highway']))
        elif t.get('natural') == 'coastline': coast.append((g, 2))
        elif t.get('natural') == 'water' and len(g) > 2: water.append(g)
        elif t.get('waterway'): streams.append((g, (26 if t['waterway'] == 'river' else 12) * KM / 1000))
        elif t.get('railway'): rail.append((g, 14 * KM / 1000, 'rail'))
barrier = mask(coast) > .2
lab, _ = nd.label(~barrier); sea = lab == lab[h // 2, 4]
river = np.maximum(mask(areas=water, holes=holes), mask(streams)) > .5
lab, n = nd.label(river); river = np.isin(lab, np.where(np.bincount(lab.ravel()) > (.34 * KM) ** 2)[0]) & (lab > 0)  # no ponds
land = ~sea & ~river
soft = lambda m, r, k: np.clip((nd.gaussian_filter(m.astype(np.float32), r) - .5) * k + .5, 0, 1)
ground = soft(land, 1.6 * SS, 2.4)
major = mask([(g, wide) for g, wide, kind in roads if WIDE[kind] >= 24])
minor = mask([(g, wide) for g, wide, kind in roads if WIDE[kind] < 24] + [(g, wide) for g, wide, _ in rail])
H = heights(); thick = (6.6 if not QUICK else 2.8) * SS
steps = []
for t in (22, 38, 56, 76, 100, 130):
    m = H > t; lab, n = nd.label(m); m = np.isin(lab, np.where(np.bincount(lab.ravel(), minlength=n + 1) > (.22 * KM) ** 2)[0]) & (lab > 0)
    steps.append(soft(m, 2.4 * SS, 2.6) * ground)
Z = (ground * 1.5 + sum(steps)) * thick
cut = np.maximum(nd.gaussian_filter(major, .55 * SS), nd.gaussian_filter(minor, .4 * SS) * .6)
Z = Z - cut * thick * .8 * ground
lx, ly = .80, .60; sh = np.zeros_like(Z); reach = thick * 9; K = 22
for i in range(1, K + 1):
    d = reach * (i / K) ** 1.35; a = nd.shift(Z, (ly * d, lx * d), order=1, mode='nearest')
    sh = np.maximum(sh, np.clip((a - Z - d * .62) / (thick * .55 + d * .16), 0, 1) * (1 - .45 * i / K))
ao = np.clip((nd.gaussian_filter(Z, thick * 1.5) - Z) / (thick * 3.2), 0, 1); ao2 = np.clip((nd.gaussian_filter(Z, thick * 7) - Z) / (thick * 9), 0, 1)
zy, zx = np.gradient(nd.gaussian_filter(Z, .6 * SS)); lit = np.clip((zx * lx + zy * ly) / thick * 1.1, -.5, .5)
shade = (1 - .46 * sh) * (1 - .28 * ao) * (1 - .16 * ao2) * (1 + .20 * lit) * (1 - .20 * cut)
rgb = np.clip(np.array([.972, .962, .940]) * shade[..., None], 0, 1)
dark = 1 - (1 - .42 * sh) * (1 - .25 * ao) * (1 - .12 * ao2); alpha = ground + (1 - ground) * dark
out = (rgb * ground[..., None] + np.array([.20, .16, .13]) * ((1 - ground) * dark)[..., None]) / np.maximum(alpha, 1e-4)[..., None]
edge = np.minimum(np.minimum.outer(np.arange(h), np.full(w, 1e9)), np.minimum.outer(np.arange(h)[::-1], np.full(w, 1e9))); edge = np.minimum(edge, np.arange(w)[::-1][None])
fade = np.clip(edge / (.9 * KM), 0, 1); fade = fade * fade * (3 - 2 * fade)
os.makedirs('out', exist_ok=True)
def save(a, name, sizes, **how):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).resize((w0, h0), Image.LANCZOS)
    for tag, s in sizes:
        p = im if s == 1 else im.resize((round(w0 * s), round(h0 * s)), Image.LANCZOS); f = f'out/{name}{tag}.webp'; p.save(f, method=6, **how); print(f, p.size, os.path.getsize(f) // 1024, 'KB')
save(np.dstack([out, alpha * fade]), 'kozhikode', [('', 1), ('-s', .5)], quality=74, alpha_quality=80)
# The plan in ink: coast and rivers as one outline, streets as lines
outline = np.abs(nd.gaussian_filter(land.astype(np.float32), 1.2 * SS) - .5) < .22
thin = np.maximum(mask([(g, max(2.2, wide * .42)) for g, wide, k in roads if WIDE[k] >= 24]) * .85, mask([(g, 1.3) for g, _, k in roads if WIDE[k] < 24]) * .42)
ink = np.maximum(thin * land, outline * .9); ink = nd.gaussian_filter(ink, .35 * SS) * fade
save(np.dstack([np.broadcast_to(np.array([.106, .102, .094]), (h, w, 3)), ink]), 'kozhikode-lines', [('', .5)], quality=60, alpha_quality=60)
print('box', W, S, E, N, 'km', round((E - W) * 111.32 * math.cos(math.radians(11.25)), 2))
# The way by road from one office to the other, as a path in per mille of the picture's width (src/pages.mjs)
import heapq
OFFICES = {'head': (75.8363, 11.2258), 'branch': (75.8051, 11.2737)}  # Olavanna; Nethaji Nagar beside Kottooli: right to the neighbourhood
links = {}
key = lambda p: (round(p['lon'], 6), round(p['lat'], 6))
far = lambda a, b: math.hypot((a[0] - b[0]) * math.cos(math.radians(11.25)), a[1] - b[1]) * 111.32
for e in data:
    kind = e.get('tags', {}).get('highway')
    if kind in WIDE and e.get('geometry'):
        cost = 1 if WIDE[kind] >= 24 else 1.8
        for a, b in zip(e['geometry'], e['geometry'][1:]):
            a, b = key(a), key(b); links.setdefault(a, []).append((b, far(a, b) * cost)); links.setdefault(b, []).append((a, far(a, b) * cost))
start, goal = (min(links, key=lambda k: far(k, at)) for at in OFFICES.values())
best, came, heap = {start: 0}, {}, [(0, start)]
while heap:
    d, at = heapq.heappop(heap)
    if at == goal: break
    if d > best[at]: continue
    for to, l in links[at]:
        if d + l < best.get(to, 1e9): best[to] = d + l; came[to] = at; heapq.heappush(heap, (d + l, to))
way = [goal]
while way[-1] != start: way.append(came[way[-1]])
way = [((float(mx(a)) - X0) / (X1 - X0) * 1000, (float(my(b)) - Y0) / (X1 - X0) * 1000) for a, b in way[::-1]]
def thin(p, slack):
    if len(p) < 3: return p
    (a, b), (c, d) = p[0], p[-1]; l = math.hypot(c - a, d - b) or 1e-9
    m, i = max((abs((x - a) * (d - b) - (y - b) * (c - a)) / l, i) for i, (x, y) in enumerate(p[1:-1], 1))
    return [p[0], p[-1]] if m <= slack else thin(p[:i + 1], slack)[:-1] + thin(p[i:], slack)
way = thin(way, .25)
print('way', len(way), 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in way), 'height', round((Y1 - Y0) / (X1 - X0) * 1000, 1))
at = lambda lon, lat: (round((float(mx(lon)) - X0) / (X1 - X0) * 100, 2), round((float(my(lat)) - Y0) / (Y1 - Y0) * 100, 2))
print('per cent', {n: at(*p) for n, p in OFFICES.items()}, {n: at(*p) for n, p in {'Kozhikode': (75.7805, 11.2535), 'Mankavu': (75.8045, 11.2365), 'Pantheerankavu': (75.8503, 11.2298), 'Beypore': (75.8102, 11.1791), 'Feroke': (75.8375, 11.1825), 'Medical College': (75.8375, 11.271), 'Kunnamangalam': (75.8786, 11.3047), 'West Hill': (75.7676, 11.2851), 'Elathur': (75.7385, 11.3436)}.items()})
