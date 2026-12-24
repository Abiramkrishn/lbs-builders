# Renders the uru on the Contact page: the timber ship that is built by hand at Beypore, a few kilometres from the head
# office, as a small model on the sea of the plan. Everything it needs is numpy, scipy, numba and Pillow.
#   python scripts/uru/uru.py <folder> [quick]      then copy uru.webp and uru-s.webp to assets/map
# x runs from the stern to the bow, y to port, z up, in metres. The sun stands on the same side as in
# scripts/map/city.py, but higher, so that the shadow of the sails stays short of the words on the page.
import math, os, sys
import numpy as np
from numba import njit, prange
from PIL import Image
from scipy import ndimage as nd

HULL, DECK, SPAR, SAIL, ROPE, CLOTH, RAIL = range(7)
V, UV, MAT = [], [], []


def quad(a, b, c, d, mat, ua=(0, 0), ub=(1, 0), uc=(1, 1), ud=(0, 1)):
    V.extend([(a, b, c), (a, c, d)]); UV.extend([(ua, ub, uc), (ua, uc, ud)]); MAT.extend([mat, mat])


def sheet(P, U, mat):
    """a curved surface: P[i][j] points, U[i][j] places in the pattern"""
    for i in range(len(P) - 1):
        for j in range(len(P[0]) - 1):
            quad(P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1], mat, U[i][j], U[i + 1][j], U[i + 1][j + 1], U[i][j + 1])


def spar(a, b, r0, r1, mat=SPAR, n=10):
    a, b = np.array(a, float), np.array(b, float); d = b - a; l = np.linalg.norm(d); d /= l
    p = np.cross(d, [0, 0, 1] if abs(d[2]) < .9 else [1, 0, 0]); p /= np.linalg.norm(p); q = np.cross(d, p)
    ring = lambda c, r: [c + (p * math.cos(t) + q * math.sin(t)) * r for t in np.linspace(0, 2 * math.pi, n + 1)]
    A, B = ring(a, r0), ring(b, r1)
    sheet([A, B], [[(0, k * r0 * .6) for k in range(n + 1)], [(l, k * r0 * .6) for k in range(n + 1)]], mat)
    for c, R in ((a, A), (b, B)):
        for k in range(n): V.append((c, R[k], R[k + 1])); UV.append(((0, 0), (.1, 0), (.1, .1))); MAT.append(mat)


def block(c, size, mat, yaw=0., along=0):
    x, y, z = (s / 2 for s in size); co, si = math.cos(yaw), math.sin(yaw)
    at = lambda i, j, k: np.array([c[0] + i * x * co - j * y * si, c[1] + i * x * si + j * y * co, c[2] + k * z])
    U = lambda p, q: (p, q) if along == 0 else (q, p)
    X, Y, Z = size
    quad(at(-1, -1, 1), at(1, -1, 1), at(1, 1, 1), at(-1, 1, 1), mat, U(0, 0), U(X, 0), U(X, Y), U(0, Y))
    for s in (-1, 1):
        quad(at(-1, s, -1), at(1, s, -1), at(1, s, 1), at(-1, s, 1), mat, (0, 0), (X, 0), (X, Z), (0, Z))
        quad(at(s, -1, -1), at(s, 1, -1), at(s, 1, 1), at(s, -1, 1), mat, (0, 0), (Y, 0), (Y, Z), (0, Z))


def coil(c, r, turns=3, thick=.11):
    for k in range(turns):
        R = r - k * thick * 1.7; p = [np.array([c[0] + R * math.cos(t), c[1] + R * math.sin(t), c[2] + thick]) for t in np.linspace(0, 2 * math.pi, 19)]
        for a, b in zip(p, p[1:]): spar(a, b, thick, thick, ROPE, 6)


# The hull ----------------------------------------------------------------------------------------------------
L, BEAM, MID = 31., 4.5, .44
s01 = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(min(1., max(0., (x - a) / (b - a))))
def half(t):  # half the width at the rail, t from the stern (0) to the stem (1)
    if t < MID: return BEAM * (.66 + .34 * math.sin(math.pi / 2 * (t / MID) ** .85))
    return BEAM * (1 - ((t - MID) / (1 - MID)) ** 2.35)
def rail(t): return 2.9 + 3.3 * max(0, (t - .42) / .58) ** 2.3 + 1.5 * max(0, (.42 - t) / .42) ** 2
def side(t, k, sign, out=0.):
    """a point on the hull: k = 0 at the water, 1 at the rail"""
    lean = .74 + .26 * k ** .7
    x = (t - .5) * L - (1 - k) ** 1.15 * (5.6 * s01(t, .55, 1) - 1.3 * (1 - s01(t, 0, .3)))
    return np.array([x, sign * (half(t) * lean + out), rail(t) * k - .05])
POOP, FORE, N = .235, .83, 90
T = np.linspace(0, 1, N + 1)
for sign in (-1, 1):
    K = np.linspace(0, 1, 13)
    sheet([[side(t, k, sign) for k in K] for t in T], [[(t * L, rail(t) * k) for k in K] for t in T], HULL)
    # strakes that stand out from the planking, and the rail
    for k, r in ((.80, .10), (.56, .075)):
        for a, b in zip(T, T[1:]): spar(side(a, k, sign, .03), side(b, k, sign, .03), r, r, RAIL, 6)
    for a, b in zip(T, T[1:]): spar(side(a, 1, sign), side(b, 1, sign), .17, .17, RAIL, 8)
    # bulwark on the inside
    sheet([[side(t, 1, sign, -.16) - np.array([0, 0, d]) for d in (0, 1.)] for t in T[:-3]], [[(t * L, d) for d in (0, 1.)] for t in T[:-3]], HULL)
    for t in np.linspace(POOP + .02, FORE - .01, 15):
        p = side(t, 1, sign, -.24); spar(p, p - np.array([0, 0, .95]), .085, .085, RAIL, 6)
stem = [side(1, k, 1) for k in np.linspace(0, 1, 9)]
for a, b in zip(stem, stem[1:]): spar(a, b, .24, .24, RAIL, 8)
spar(stem[-1] - np.array([.3, 0, .2]), stem[-1] + np.array([.75, 0, 1.15]), .25, .17, RAIL, 8)
K = np.linspace(0, 1, 7); W = np.linspace(-1, 1, 13)
sheet([[side(0, k, 1) * np.array([1, w, 1]) for w in W] for k in K], [[(w * 3, rail(0) * k) for w in W] for k in K], HULL)
def deck(t0, t1, drop, n=40):
    R = np.linspace(t0, t1, n + 1); W = np.linspace(-1, 1, 25)
    rows = [[np.array([(t - .5) * L, w * max(half(t) - .12, 0), rail(t) - drop + .10 * (1 - w * w)]) for w in W] for t in R]
    sheet(rows, [[(p[0] + 50, p[1] + 50) for p in row] for row in rows], DECK)
deck(POOP, FORE, .92)
deck(FORE, .995, .22, 16)
t = FORE; quad(*[np.array([(t - .5) * L, s * half(t), rail(t) - d]) for s, d in ((-1, .95), (1, .95), (1, .2), (-1, .2))], HULL, (0, 0), (6, 0), (6, 1), (0, 1))

# The raised deck at the stern
UP = 1.15
S = np.linspace(0, POOP, 19)
lift = lambda t, sign, h, out=0.: side(t, 1, sign, out) + np.array([0, 0, h])
for sign in (-1, 1):
    sheet([[lift(t, sign, h) for h in (0, UP)] for t in S], [[(t * L, h) for h in (0, UP)] for t in S], HULL)
    for a, b in zip(S, S[1:]):
        spar(lift(a, sign, UP), lift(b, sign, UP), .13, .13, RAIL, 6); spar(lift(a, sign, UP + 1.), lift(b, sign, UP + 1.), .085, .085, RAIL, 6)
    for t in np.linspace(0, POOP, 9): spar(lift(t, sign, UP), lift(t, sign, UP + 1.), .06, .06, RAIL, 6)
for t, h in ((0, UP), (POOP, UP)):
    a, b = lift(t, -1, h), lift(t, 1, h); spar(a, b, .12, .12, RAIL, 6)
    quad(lift(t, -1, -.95), lift(t, 1, -.95), b, a, HULL, (0, 0), (7, 0), (7, 2), (0, 2))
a, b = lift(0, -1, UP + 1), lift(0, 1, UP + 1); spar(a, b, .085, .085, RAIL, 6)
for w in np.linspace(-.8, .8, 6): spar(a * [1, 0, 1] + [0, w * half(0), -1], a * [1, 0, 1] + [0, w * half(0), 0], .055, .055, RAIL, 6)
deck(0, POOP, -UP + .04, 14)
floor = lambda t: rail(t) - .92 + .1
at = lambda t, y, z=0.: np.array([(t - .5) * L, y, floor(t) + z])
# on the poop: a small canopy of cloth on posts, and the tiller
top = rail(.09) + UP
for i in (.035, .145):
    for y in (-1.7, 1.7): spar([(i - .5) * L, y, rail(i) + UP - .1], [(i - .5) * L, y, top + 2.1], .06, .06, SPAR, 6)
C = np.linspace(-1, 1, 11)
sheet([[np.array([(i - .5) * L, 2.05 * y, top + 2.35 - .55 * y * y]) for y in C] for i in np.linspace(.02, .16, 5)], [[(k * 1.1, 2 * y) for y in C] for k in range(5)], CLOTH)
# on the deck: hatches, chests, barrels, coils of rope, the windlass
block(at(.43, 0, .32), (4.6, 2.9, .64), RAIL); block(at(.43, 0, .68), (4.3, 2.6, .12), DECK, along=1)
block(at(.665, 0, .26), (2.5, 2., .52), RAIL); block(at(.665, 0, .56), (2.3, 1.8, .1), DECK, along=1)
for t, y in ((.30, 2.6), (.33, 2.8), (.315, 1.9)): spar(at(t, y), at(t, y, 1.05), .40, .36, RAIL, 12)
block(at(.30, -2.5, .4), (1.7, 1., .8), HULL, .1); block(at(.36, -3., .33), (1.2, .8, .66), RAIL, -.06)
for t, y, r in ((.57, -2.6, .62), (.585, 2.7, .55), (.72, -1.7, .5), (.265, .3, .5)): coil(at(t, y), r)
spar(at(.775, -1.7, .55), at(.775, 1.7, .55), .26, .26, SPAR, 10)
for y in (-1.6, 1.6): block(at(.775, y, .4), (.5, .24, .9), RAIL)
# The long spar over the bow
tip = stem[-1] + np.array([6.4, 0, 2.6]); spar(at(.86, .0, .9), tip, .22, .11, SPAR, 10)


# Masts and sails ------------------------------------------------------------------------------------------------
def rig(t, tall, rake, long, low, rise, swing, belly, clew, r):
    """a lateen sail: a mast, a long yard that rises to the stern and the cloth below it, blown to one side"""
    foot = at(t, 0); top = foot + np.array([math.sin(rake) * tall, 0, math.cos(rake) * tall]); spar(foot, top, r, r * .62, SPAR, 12)
    c, s = math.cos(swing), math.sin(swing); back = np.array([-c, -s, 0]); lee = np.array([s, -c, 0]) * (1 if belly > 0 else -1)
    sling = foot + (top - foot) * .93 + lee * r * 1.7
    way = back * math.cos(rise) + np.array([0, 0, math.sin(rise)]); A, Z = sling - way * long * low, sling + way * long * (1 - low)
    mid = (A + Z) / 2; spar(A, mid, r * .42, r * .78, SPAR, 10); spar(mid, Z, r * .78, r * .3, SPAR, 10)
    for k in (.88, .95): spar(sling - way * .5 + [0, 0, 0], sling + way * .5, r * 1.05, r * 1.05, ROPE, 8)
    H = foot + back * clew[0] + lee * clew[1] + np.array([0, 0, clew[2]])  # the free corner
    A1, Z1 = A + way * .5, Z - way * .6; n, m = 44, 34; P, U = [], []
    span = np.linalg.norm(Z1 - A1)
    for i in range(n + 1):
        u = i / n; head = A1 + (Z1 - A1) * u; row, urow = [], []
        for j in range(m + 1):
            v = j / m; foot_ = A1 + (H - A1) * u
            p = head + (foot_ - head) * v
            # deepest a third of the way down, flat along the yard, a little slack along the free edges
            full = math.sin(math.pi * min(1, u ** .75)) * .55 + .45 * math.sin(math.pi / 2 * u) * (1 - .55 * u); drop = math.sin(math.pi * v ** .8) * .9 + .22 * v * math.sin(math.pi * u)
            scallop = .035 * abs(math.sin(math.pi * u * 13)) * (1 - v)
            row.append(p + lee * abs(belly) * full * drop + np.array([0, 0, .28 * abs(belly) * full * drop]) - np.array([0, 0, scallop * 4])); urow.append((u * span, v * u * span * .8))
        P.append(row); U.append(urow)
    sheet(P, U, SAIL)
    edge = [P[i][m] for i in range(0, n + 1, 2)]; [spar(a, b, .05, .05, ROPE, 5) for a, b in zip(edge, edge[1:])]
    leech = [P[n][j] for j in range(0, m + 1, 2)]; [spar(a, b, .05, .05, ROPE, 5) for a, b in zip(leech, leech[1:])]
    for k in range(1, 26): q = A1 + (Z1 - A1) * (k / 26); spar(q - way * .06, q + way * .06, r * .84, r * .84, ROPE, 8)
    return top, A, Z, P[n][m]


def shrouds(t, top, spread, both=(-1, 1)):
    for sign in both:
        for d in spread: spar(side(t + d, 1, sign), top - np.array([0, 0, .5]), .045, .04, ROPE, 5)
SW = math.radians(34)  # how far the yards are swung out
top, A, Z, H = rig(.60, 17.5, math.radians(5), 25., .40, math.radians(47), SW, 3.4, (8.6, 2.4, 1.6), .30)
shrouds(.60, top, (-.07, -.03, .02)); spar(A, side(.97, 1, -1), .04, .04, ROPE, 5); spar(H, side(.30, 1, -1), .045, .045, ROPE, 5); spar(H, side(.27, 1, -1), .045, .045, ROPE, 5); spar(top, tip, .04, .04, ROPE, 5)
top2, A2, Z2, H2 = rig(.20, 14., math.radians(4), 16.5, .40, math.radians(47), SW * .9, 2.3, (5.4, 1.6, 2.7), .23)
shrouds(.20, top2, (-.04, .02)); spar(H2, side(.0, 1, -1) + [0, 0, UP], .04, .04, ROPE, 5); spar(top2, at(.58, 0, 1.), .035, .035, ROPE, 5)


# The renderer ------------------------------------------------------------------------------------------------------
def tree(tri, leaf=4):
    """boxes around boxes: lo, hi, first child or first triangle, count (0: not a leaf)"""
    mid, lo_, hi_ = tri.mean(1), tri.min(1), tri.max(1); order = np.arange(len(tri)); LO, HI, A, C = [], [], [], []
    def grow(a, b):
        me = len(LO); ids = order[a:b]; LO.append(lo_[ids].min(0)); HI.append(hi_[ids].max(0)); A.append(a); C.append(b - a)
        if b - a > leaf:
            m = mid[ids]; k = int(np.argmax(np.ptp(m, 0))); order[a:b] = ids[np.argsort(m[:, k], kind='stable')]; cut = (a + b) // 2
            C[me] = 0; grow(a, cut); A[me] = grow(cut, b)
        return me
    sys.setrecursionlimit(10000); grow(0, len(tri)); return np.array(LO), np.array(HI), np.array(A), np.array(C), order


@njit(fastmath=True, cache=True)
def hit(o, d, far, any_, T0, E1, E2, LO, HI, A, C):
    best, bi, bu, bv = far, -1, 0., 0.; stack = np.empty(64, np.int64); n = 1; stack[0] = 0
    ix, iy, iz = 1 / (d[0] if abs(d[0]) > 1e-12 else 1e-12), 1 / (d[1] if abs(d[1]) > 1e-12 else 1e-12), 1 / (d[2] if abs(d[2]) > 1e-12 else 1e-12)
    while n:
        n -= 1; k = stack[n]
        a, b = (LO[k, 0] - o[0]) * ix, (HI[k, 0] - o[0]) * ix; t0, t1 = min(a, b), max(a, b)
        a, b = (LO[k, 1] - o[1]) * iy, (HI[k, 1] - o[1]) * iy; t0, t1 = max(t0, min(a, b)), min(t1, max(a, b))
        a, b = (LO[k, 2] - o[2]) * iz, (HI[k, 2] - o[2]) * iz; t0, t1 = max(t0, min(a, b)), min(t1, max(a, b))
        if t0 > t1 or t1 < 1e-4 or t0 > best: continue
        if C[k] == 0: stack[n] = k + 1; stack[n + 1] = A[k]; n += 2; continue
        for i in range(A[k], A[k] + C[k]):
            px, py, pz = d[1] * E2[i, 2] - d[2] * E2[i, 1], d[2] * E2[i, 0] - d[0] * E2[i, 2], d[0] * E2[i, 1] - d[1] * E2[i, 0]
            det = E1[i, 0] * px + E1[i, 1] * py + E1[i, 2] * pz
            if abs(det) < 1e-12: continue
            det = 1 / det; sx, sy, sz = o[0] - T0[i, 0], o[1] - T0[i, 1], o[2] - T0[i, 2]; u = (sx * px + sy * py + sz * pz) * det
            if u < 0 or u > 1: continue
            qx, qy, qz = sy * E1[i, 2] - sz * E1[i, 1], sz * E1[i, 0] - sx * E1[i, 2], sx * E1[i, 1] - sy * E1[i, 0]; v = (d[0] * qx + d[1] * qy + d[2] * qz) * det
            if v < 0 or u + v > 1: continue
            t = (E2[i, 0] * qx + E2[i, 1] * qy + E2[i, 2] * qz) * det
            if 1e-4 < t < best:
                best, bi, bu, bv = t, i, u, v
                if any_: return best, bi, bu, bv
    return best, bi, bu, bv


@njit(fastmath=True, cache=True)
def rough(x, y, s):
    i, j = math.floor(x), math.floor(y); f, g = x - i, y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g)
    def h(a, b):
        q = math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return q - math.floor(q)
    return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g


@njit(fastmath=True, cache=True)
def paint(m, u, v, c):
    """the colour of the ship at a place in the pattern of the piece"""
    if m == 0 or m == 1:  # planks, along u
        w = .30 if m == 0 else .34; k = math.floor(v / w); r = rough(k * 3.7, 1.3, 5.); a = u / 5.5 + r * 7; b = math.floor(a); tone = rough(k * 1.7 + .5, b * 2.3 + .5, 2.)
        seam = abs(v / w - k - .5) > .455; end = abs(a - b - .5) > .494
        grain = rough(u * .9, v * 26, k + b * 3.) * .6 + rough(u * 3.1, v * 60, 7.) * .4
        s = (.74 + .40 * tone) * (.80 + .40 * grain) * (.42 if seam or end else 1.)
        if m == 0: c[0], c[1], c[2] = .270 * s, .112 * s, .050 * s
        else: c[0], c[1], c[2] = .43 * s, .250 * s, .125 * s
    elif m == 2: s = .8 + .4 * rough(u * .8, v * 20, 3.); c[0], c[1], c[2] = .36 * s, .185 * s, .082 * s
    elif m == 3:  # cloth in panels, with seams and two rows of reef points
        k = math.floor(u / .82); s = .955 + .07 * rough(k * 2.1, .5, 9.) + .03 * (rough(u * 7, v * 1.1, 4.) - .5); f = abs(u / .82 - k - .5)
        if f > .46: s *= .84
        c[0], c[1], c[2] = .86 * s, .815 * s, .725 * s
    elif m == 4: c[0], c[1], c[2] = .50, .40, .27
    elif m == 5: c[0], c[1], c[2] = .82, .775, .69
    else: s = .8 + .4 * rough(u * 1.1, v * 22, 1.); c[0], c[1], c[2] = .215 * s, .092 * s, .042 * s


@njit(fastmath=True, cache=True)
def around(n, r1, r2, out):
    a = math.sqrt(r1); t = 6.2831853 * r2; x, y, z = a * math.cos(t), a * math.sin(t), math.sqrt(max(0., 1 - r1))
    if abs(n[2]) < .9: px, py, pz = n[1], -n[0], 0.
    else: px, py, pz = 0., n[2], -n[1]
    l = 1 / math.sqrt(px * px + py * py + pz * pz); px, py, pz = px * l, py * l, pz * l
    qx, qy, qz = n[1] * pz - n[2] * py, n[2] * px - n[0] * pz, n[0] * py - n[1] * px
    out[0], out[1], out[2] = px * x + qx * y + n[0] * z, py * x + qy * y + n[1] * z, pz * x + qz * y + n[2] * z


@njit(parallel=True, fastmath=True, cache=True)
def shoot(w, h, spp, eye, right, up, ahead, scale, sun, SUN, SKY, blur, T0, E1, E2, NO, N1, N2, U0, U1, U2, M, LO, HI, A, C):
    out = np.zeros((h, w, 6))  # colour and cover of the ship, share of the sun and of the sky that reaches the sea
    for y in prange(h):
        np.random.seed(y * 7919 + 13); o, d, n, q, sd, c = np.empty(3), np.empty(3), np.empty(3), np.empty(3), np.empty(3), np.empty(3); thr = np.empty(3)
        for x in range(w):
            for s in range(spp):
                a, b = (x + np.random.random() - w / 2) * scale, (h / 2 - y - np.random.random()) * scale
                for k in range(3): o[k] = eye[k] + right[k] * a + up[k] * b; d[k] = ahead[k]; thr[k] = 1.
                for bounce in range(5):
                    t, i, u, v = hit(o, d, 1e9, False, T0, E1, E2, LO, HI, A, C); g = -o[2] / d[2] if d[2] < -1e-9 else 1e9; sea = i < 0 or g < t
                    if sea and g > 1e8:
                        for k in range(3): out[y, x, k] += thr[k] * SKY[k]
                        break
                    if sea: t = g
                    for k in range(3): o[k] += d[k] * t
                    # a point on the sun, which is as soft as in the plan of the city
                    r, f = math.sqrt(np.random.random()) * blur, 6.2831853 * np.random.random()
                    sd[0], sd[1], sd[2] = sun[0] + r * math.cos(f), sun[1] + r * math.sin(f) * .7, sun[2] + r * math.sin(f) * .7; l = 1 / math.sqrt(sd[0] ** 2 + sd[1] ** 2 + sd[2] ** 2); sd *= l
                    if sea:
                        n[0], n[1], n[2] = 0., 0., 1.; o[2] = 1e-3; free = hit(o, sd, 1e9, True, T0, E1, E2, LO, HI, A, C)[1] < 0
                        if bounce == 0:
                            around(n, np.random.random(), np.random.random(), q); out[y, x, 4] += free; out[y, x, 5] += hit(o, q, 1e9, True, T0, E1, E2, LO, HI, A, C)[1] < 0
                            break
                        c[:] = .86; clear = 0.
                    else:
                        if bounce == 0: out[y, x, 3] += 1
                        m = M[i]
                        for k in range(3): n[k] = NO[i, k] * (1 - u - v) + N1[i, k] * u + N2[i, k] * v
                        l = 1 / math.sqrt(n[0] ** 2 + n[1] ** 2 + n[2] ** 2 + 1e-20); n *= l
                        gx, gy, gz = E1[i, 1] * E2[i, 2] - E1[i, 2] * E2[i, 1], E1[i, 2] * E2[i, 0] - E1[i, 0] * E2[i, 2], E1[i, 0] * E2[i, 1] - E1[i, 1] * E2[i, 0]
                        side = -1. if gx * d[0] + gy * d[1] + gz * d[2] > 0 else 1.
                        if (n[0] * gx + n[1] * gy + n[2] * gz) * side < 0: n *= -1.
                        paint(m, U0[i, 0] * (1 - u - v) + U1[i, 0] * u + U2[i, 0] * v, U0[i, 1] * (1 - u - v) + U1[i, 1] * u + U2[i, 1] * v, c)
                        clear = .36 if m == 3 or m == 5 else 0.  # light through the cloth
                        for k in range(3): o[k] += n[k] * 2e-3
                        free = True
                    e = n[0] * sd[0] + n[1] * sd[1] + n[2] * sd[2]; w_ = max(e, 0.) * (1 - clear) if e > 0 else -e * clear
                    if w_ > 0:
                        if not sea:
                            if e < 0:
                                for k in range(3): q[k] = o[k] - n[k] * 4e-3
                                free = hit(q, sd, 1e9, True, T0, E1, E2, LO, HI, A, C)[1] < 0
                            else: free = hit(o, sd, 1e9, True, T0, E1, E2, LO, HI, A, C)[1] < 0
                        if free:
                            for k in range(3): out[y, x, k] += thr[k] * c[k] * w_ * SUN[k]
                    for k in range(3): thr[k] *= c[k]
                    if clear > 0 and np.random.random() < clear:
                        for k in range(3): o[k] -= n[k] * 4e-3; n[k] = -n[k]
                    around(n, np.random.random(), np.random.random(), q); d[:] = q
        out[y] /= spp
    return out


def picture(width, high, spp, tilt, heading, metres, look):
    tri = np.array(V, float); uv = np.array(UV, float); mat = np.array(MAT)
    a = math.radians(heading); turn = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]); tri = tri @ turn.T
    e1, e2 = tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]; flat = np.cross(e1, e2); keep = np.linalg.norm(flat, axis=1) > 1e-9
    tri, uv, mat, flat = tri[keep], uv[keep], mat[keep], flat[keep]; flat /= np.linalg.norm(flat, axis=1)[:, None]
    # round pieces and cloth are smooth, everything else has its edges: normals shared only between faces that nearly agree
    key = {}; nor = np.repeat(flat[:, None], 3, 1)
    q = np.round(tri, 4)
    for i in range(len(tri)):
        for k in range(3): key.setdefault((mat[i], *q[i, k]), []).append(i)
    for i in range(len(tri)):
        for k in range(3):
            near = flat[key[(mat[i], *q[i, k])]]; dot = near @ flat[i]; ok = np.abs(dot) > .72; nor[i, k] = (near[ok] * np.sign(dot[ok])[:, None]).sum(0)
    lo, hi, A, C, order = tree(tri); tri, uv, mat, nor = tri[order], uv[order], mat[order], nor[order]
    s = math.radians(tilt); ahead = np.array([0, math.sin(s), -math.cos(s)]); right = np.array([1., 0, 0]); up = np.cross(right, ahead)
    eye = np.array([*look, 0.]) - ahead * 200
    sun = np.array([-.80, .60, 1.12]); sun /= np.linalg.norm(sun)
    f = lambda x: np.ascontiguousarray(x)
    out = shoot(width, high, spp, eye, right, up, ahead, metres / width, sun, np.array([1.75, 1.65, 1.47]), np.array([.66, .69, .73]), .055,
                f(tri[:, 0]), f(tri[:, 1] - tri[:, 0]), f(tri[:, 2] - tri[:, 0]), f(nor[:, 0]), f(nor[:, 1]), f(nor[:, 2]), f(uv[:, 0]), f(uv[:, 1]), f(uv[:, 2]), mat.astype(np.int64), lo, hi, A, C)
    return out


def waves(width, high, tilt, heading, metres, look):
    """the wake that follows any ship (Kelvin's), as a relief: how much each place turns to the sun, about -1 to 1"""
    w0, h0 = width, high; width, high = width // 2, high // 2  # waves are smooth: half the size is enough
    each = metres / width; gx = (np.arange(width) + .5 - width / 2) * each + look[0]; gy = (high / 2 - np.arange(high) - .5) * each / math.cos(math.radians(tilt)) + look[1]
    X, Y = np.meshgrid(gx, gy); a = math.radians(heading); along, over = X * math.cos(a) + Y * math.sin(a), -X * math.sin(a) + Y * math.cos(a)
    k, Z = 2 * math.pi / 5.2, np.zeros_like(X)
    for start, force in ((9.5, 1.), (-13., .8)):  # one from the bow, one from the stern
        back = start - along; near = np.clip(back / 5, 0, 1); near = near * near * (3 - 2 * near); far = np.clip(1 - (back - 14) / 34, 0, 1) ** 1.4
        T = np.linspace(-1.12, 1.12, 150); W = np.zeros_like(X)
        for t in T: c = 1 / math.cos(t); W += math.exp(-(t / .98) ** 4) * np.cos(k * c * c * (back * math.cos(t) + over * math.sin(t)) + .6)
        wide = np.abs(over) - (3.5 + np.maximum(back, 0) * .37); inside = np.clip(1 - wide / 4, 0, 1); inside = inside * inside * (3 - 2 * inside)  # the wedge the waves stay in
        Z += force * W / len(T) * near * far * inside * np.sqrt(np.maximum(back, 1))
    dy, dx = np.gradient(Z); Z = np.clip((-dx * .8 + dy * .6) / each * -.62, -1, 1)
    return nd.zoom(Z, (h0 / high, w0 / width), order=3)[:h0, :w0]


def finish(out, relief):
    """the ship, what it takes from the light on the sea, and its wake, as one transparent picture"""
    cover = out[..., 3:4]; x = out[..., :3] / np.maximum(cover, 1e-6) * .98; ship = np.clip((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0, 1) ** (1 / 2.2)
    sea = 1 - cover[..., 0]; big = out.shape[1] / 1400
    def calm(v, s):  # smooths the grain of the light on the sea, without the ship running into it
        return nd.gaussian_filter(v, s) / np.maximum(nd.gaussian_filter(sea, s), 1e-4)
    sun, sky = np.clip(calm(out[..., 4], .9 * big), 0, 1), np.clip(calm(out[..., 5], 5 * big), 0, 1)
    dark = 1 - (1 - .36 * (1 - sun)) * (1 - .34 * (1 - sky))
    hollow, crest = np.clip(-relief, 0, 1) * .26, np.clip(relief, 0, 1) * .85 * sun
    shade = 1 - (1 - dark) * (1 - hollow); under = 1 - (1 - shade) * (1 - crest)  # crests lie white over the shade
    tone = (np.array([.20, .16, .13]) * (shade * (1 - crest))[..., None] + crest[..., None]) / np.maximum(under, 1e-4)[..., None]
    alpha = cover + (1 - cover) * under[..., None]
    return np.dstack([(ship * cover + tone * (1 - cover) * under[..., None]) / np.maximum(alpha, 1e-4), alpha])


VIEW = dict(tilt=28, heading=17, metres=74, look=(-6.5, 1.5))  # the picture: 74 m wide, the middle of the ship right of its own
SHAPE = 1480, 1040
def save(rgba, out):
    h, w = rgba.shape[:2]; m = min(w, h) * .2; Y, X = np.mgrid[0:h, 0:w]; edge = np.clip(np.minimum(np.minimum(X, w - 1 - X), np.minimum(Y, h - 1 - Y)) / m, 0, 1); a = rgba[..., 3]
    a = a * np.where(a > .3, np.clip(edge * 4, 0, 1), edge * edge * (3 - 2 * edge)); grain = np.random.default_rng(1).random(a.shape)
    a = np.where(a > .12, a, np.floor(a * 255 + grain) / 255)  # a little grain, so that the faintest shade ends without a line
    im = Image.fromarray((np.clip(np.dstack([rgba[..., :3], a]), 0, 1) * 255 + .5).astype('uint8'))
    for name, k in (('uru', 1), ('uru-s', .5)):
        p = im if k == 1 else im.resize((round(w * k), round(h * k)), Image.LANCZOS); f = os.path.join(out, name + '.webp'); p.save(f, quality=84, method=6, alpha_quality=100); print(f, p.size, os.path.getsize(f) // 1024, 'KB')


if __name__ == '__main__':
    quick = 'quick' in sys.argv; w, h = (v // (2 if quick else 1) for v in SHAPE); out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    save(finish(picture(w, h, 24 if quick else 64, VIEW['tilt'], VIEW['heading'], VIEW['metres'], VIEW['look']), waves(w, h, **VIEW)), out)
