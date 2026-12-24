// The house: every wall, slat, cushion and leaf, in metres. render.html draws it, plot.js moves it.
// x runs to the right, y to the back, z up. The front of the house looks towards -y.
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))
const mix = (a, b, t) => a + (b - a) * t
const span = (f, a, b) => { const t = clamp((f - a) / (b - a)); return t * t * (3 - 2 * t) }
const add = (a, b) => a.map((v, i) => v + b[i])
const sub = (a, b) => a.map((v, i) => v - b[i])
const mul = (a, k) => a.map((v) => v * k)
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = (a) => Math.hypot(...a)
const unit = (a) => { const l = len(a) || 1; return a.map((v) => v / l) }
let seed = 11
const rand = (a = 0, b = 1) => { seed = (seed * 1103515245 + 12345) % 2147483648; return a + (b - a) * (seed / 2147483648) }

const M = { TEAK: 1, DARK: 2, PLASTER: 3, CLAY: 4, STONE: 5, TILE: 6, LINEN: 7, PLUM: 8, RUG: 9, METAL: 10, LEAF: 11, BARK: 12, GLOW: 13, GLASS: 14, ART: 15, BRASS: 16, GRAVEL: 17, PLINTH: 18, MARBLE: 19, CARVED: 20, BLUE: 21, WATER: 22, POT: 23, DECK: 24, LATERITE: 25, SHADE: 26 }
const BOX = 0, SOFT = 1, CYL = 2, BALL = 3, LEAF = 4, HIP = 5
const PRIMS = [] // { type, c, h, u, v, mat, tone, seed, group }
const LINES = [] // { a, b, group, weight, at } or a shape drawn towards the camera
let group = 'base', phase = 'out', order = null
const inGroup = (name, when = phase) => { group = name; phase = when }
const when = (p) => (phase === 'out' ? clamp(p[2] / 7) * 0.55 + rand(0, 0.4) : rand(0, 0.7))
const line = (a, b, weight = 1, at = when(a)) => LINES.push({ a, b, group, phase, weight, at })
function prim(type, c, h, mat, o = {}) {
  PRIMS.push({ type, c, h, u: o.u || [1, 0, 0], v: o.v || [0, 1, 0], mat, tone: o.tone || 0, seed: o.seed ?? rand(0, 60), group, wall: o.wall, extra: o.extra || 0 })
}
const turn = (yaw) => { const a = (yaw * Math.PI) / 180; return { u: [Math.cos(a), Math.sin(a), 0], v: [-Math.sin(a), Math.cos(a), 0] } }
function edges(c, size, u, v, weight, over) {
  const w = cross(u, v), at = (i, j, k) => [0, 1, 2].map((n) => c[n] + u[n] * i * size[0] / 2 + v[n] * j * size[1] / 2 + w[n] * k * size[2] / 2)
  for (const a of [-1, 1]) for (const b of [-1, 1])
    for (let [p, q] of [[at(-1, a, b), at(1, a, b)], [at(a, -1, b), at(a, 1, b)], [at(a, b, -1), at(a, b, 1)]]) {
      const l = len(sub(q, p)); if (l < 0.035) continue
      if (rand() < 0.5) [p, q] = [q, p]
      const run = mul(unit(sub(q, p)), Math.min(over, l * 0.06))
      line(sub(p, run), add(q, run), weight)
    }
}
// box by centre and size; o.yaw turns it, o.line is the weight of its drawn edges
function box(c, size, mat, o = {}) {
  const r = o.u ? o : turn(o.yaw || 0)
  prim(BOX, c, size.map((s) => s / 2), mat, { ...o, ...r })
  if (o.line !== 0) edges(c, size, r.u, r.v, o.line || 0.8, o.over ?? 0.06)
}
const span3 = (x0, x1, y0, y1, z0, z1) => [[(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0]]
const slab = (x0, x1, y0, y1, z0, z1, mat, o) => box(...span3(x0, x1, y0, y1, z0, z1), mat, o)
function wall(x0, x1, y0, y1, z0, z1, mat = M.PLASTER, o = {}) { slab(x0, x1, y0, y1, z0, z1, mat, { line: 1, ...o, wall: true }) }
function soft(c, size, r, mat, o = {}) {
  const t = turn(o.yaw || 0), R = Math.min(r, ...size.map((s) => s / 2 - 0.004))
  prim(SOFT, c, size.map((s) => s / 2), mat, { ...o, ...t, extra: R })
  if (o.line !== 0) edges(c, size.map((s) => s - R * 0.6), t.u, t.v, o.line || 0.7, 0)
}
function tube(a, b, r, mat, o = {}) {
  prim(CYL, a, b, mat, { ...o, u: [r, 0, 0] })
  if (o.line === 0) return
  if (r < 0.05) return line(a, b, o.line || 0.7)
  LINES.push({ shape: 'tube', a, b, r, group, phase, weight: o.line || 0.7, at: when(a) })
}
function ball(c, r, mat, o = {}) {
  prim(BALL, c, r, mat, o)
  if (o.line !== 0) LINES.push({ shape: 'ball', a: c, r, group, phase, weight: o.line || 0.6, at: when(c) })
}
// a leaf from its foot, pointing along d, with n roughly its upper side
function leaf(foot, d, n, length, width, drawn, mat = M.LEAF, tone = 0) {
  const u = unit(d), v = unit(cross(n, u)), c = add(foot, mul(u, length / 2))
  prim(LEAF, c, [length / 2, width / 2, 0], mat, { u, v, tone })
  if (drawn === 'line') line(foot, add(foot, mul(u, length)), 0.42)
  if (drawn === 'shape') for (const s of [-1, 1]) {
    const p = [0, 0.45, 0.8, 1].map((t) => add(foot, add(mul(u, t * length), mul(v, (s * width * 0.5 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.04)))))))
    const at = when(foot); for (let i = 0; i < 3; i++) line(p[i], p[i + 1], 0.5, at)
  }
}

// Site and floors -----------------------------------------------------------------------------------------
const F = 0.45, W = 3.2 // floor, top of the walls
inGroup('plinth', 'out')
slab(0.1, 6.7, -5, 4.5, 0, F - 0.02, M.PLINTH, { line: 1.1 })
slab(-7.1, -2.5, -1.5, 4.5, 0, F - 0.02, M.PLINTH, { line: 1.1 })
slab(-2.5, 0.1, -1.5, 4.5, 0, 0.3, M.PLINTH, { line: 0.9 })
slab(2.3, 4.5, -5.36, -5, 0, 0.3, M.PLINTH); slab(2.3, 4.5, -5.72, -5.36, 0, 0.15, M.PLINTH)
for (const [x, y, w, d] of [[3.3, -6.35, 1.5, 0.7], [2.95, -7.35, 1.4, 0.7], [2.3, -8.3, 1.35, 0.7]]) slab(x - w / 2, x + w / 2, y - d / 2, y + d / 2, 0, 0.05, M.PLINTH, { line: 0.6 })
inGroup('floor', 'out')
slab(0.1, 6.7, -5, 4.5, F - 0.02, F, M.STONE, { line: 0 })
slab(-7.1, -2.5, -1.5, 4.5, F - 0.02, F, M.DECK, { line: 0 })
slab(-2.5, 0.1, 1.5, 4.5, 0.3, F, M.STONE, { line: 0.6 })
slab(-2.3, -0.1, -1.1, 1.3, 0.3, 0.33, M.GRAVEL, { line: 0.5 })
inGroup('walls', 'in')
for (let i = 1; i < 8; i++) line([0.4 + i * 0.8, -5, F + 0.002], [0.4 + i * 0.8, 4.2, F + 0.002], 0.22)
for (let i = 0; i < 12; i++) line([0.1, -5 + i * 0.8, F + 0.002], [6.4, -5 + i * 0.8, F + 0.002], 0.22)
for (let i = 1; i < 14; i++) line([-6.8, -1.2 + i * 0.4, F + 0.002], [-2.8, -1.2 + i * 0.4, F + 0.002], 0.18)

// Walls: pavilion A (living, dining), pavilion B (bedroom), the link between them -----------------------------
inGroup('wall a right', 'out')
wall(6.2, 6.4, -3.4, -2.9, F, W); wall(6.2, 6.4, -1.3, 2.0, F, W); wall(6.2, 6.4, 3.3, 4.2, F, W)
wall(6.2, 6.4, -2.9, -1.3, F, F + 0.45); wall(6.2, 6.4, -2.9, -1.3, F + 2.35, W); wall(6.2, 6.4, 2.0, 3.3, F, F + 1.0); wall(6.2, 6.4, 2.0, 3.3, F + 2.35, W)
inGroup('wall a back', 'out'); wall(0.4, 6.2, 4.0, 4.2, F, W)
inGroup('wall a left', 'out'); wall(0.4, 0.6, 3.6, 4.0, F, W); wall(0.4, 0.6, 1.3, 1.75, F, W); wall(0.4, 0.6, 1.75, 3.6, F + 2.2, W)
inGroup('wall b', 'out')
wall(-6.8, -6.6, -1.2, 0.2, F, W); wall(-6.8, -6.6, 1.8, 4.2, F, W); wall(-6.8, -6.6, 0.2, 1.8, F, F + 0.8); wall(-6.8, -6.6, 0.2, 1.8, F + 2.2, W)
wall(-6.6, -2.8, 4.0, 4.2, F, W)
wall(-6.6, -5.9, -1.2, -1.0, F, W, M.LATERITE); wall(-3.5, -2.8, -1.2, -1.0, F, W, M.LATERITE); wall(-5.9, -3.5, -1.2, -1.0, F, F + 0.5, M.LATERITE); wall(-5.9, -3.5, -1.2, -1.0, F + 2.35, W, M.LATERITE)
wall(-3.0, -2.8, -1.0, -0.4, F, W); wall(-3.0, -2.8, 1.2, 1.75, F, W); wall(-3.0, -2.8, 3.4, 4.0, F, W); wall(-3.0, -2.8, -0.4, 1.2, F + 2.3, W); wall(-3.0, -2.8, 1.75, 3.4, F + 2.2, W)
inGroup('wall link', 'out'); wall(-2.8, 0.4, 3.6, 3.8, F, F + 2.15)
wall(-2.8, 0.4, -1.5, -1.3, 0.3, 0.86, M.LATERITE) // low wall in front of the courtyard, with a stone bench
slab(-2.8, 0.4, -1.58, -1.22, 0.86, 0.92, M.PLINTH, { line: 0.7 })
inGroup('wall in', 'in')
wall(4.05, 6.2, 0.9, 1.06, F, F + 2.5, M.CLAY)
wall(-6.6, -3.0, 2.3, 2.44, F, F + 2.5); // bedroom | bath

// Posts, beams, glass -----------------------------------------------------------------------------------------
inGroup('posts', 'out')
for (const x of [0.62, 2.45, 4.35, 6.18]) { tube([x, -4.72, F], [x, -4.72, 2.93], 0.065, M.TEAK, { line: 0.8 }); tube([x, -4.72, F], [x, -4.72, F + 0.16], 0.1, M.PLINTH, { line: 0.5 }) }
for (const [x, y] of [[0.5, -3.3], [0.5, -1.0], [0.5, 1.2], [6.3, -3.48]]) box([x, y, (F + W) / 2], [0.12, 0.12, W - F], M.DARK)
inGroup('beams', 'out')
slab(0.4, 6.4, -3.42, -3.24, W - 0.24, W, M.TEAK); slab(0.4, 0.6, -3.24, 1.3, W - 0.24, W, M.TEAK)
function glazed(a, b, y0, y1, along, panes, z1 = W - 0.24) { // a row of timber-framed glass doors
  for (let i = 0; i <= panes; i++) { const p = mix(a, b, i / panes); along ? box([y0, p, (F + z1) / 2], [0.06, 0.05, z1 - F], M.TEAK, { line: 0.55 }) : box([p, y0, (F + z1) / 2], [0.05, 0.06, z1 - F], M.TEAK, { line: 0.55 }) }
  for (const z of [F + 0.04, z1 - 0.04]) along ? box([y0, (a + b) / 2, z], [0.06, b - a, 0.08], M.TEAK, { line: 0.4 }) : box([(a + b) / 2, y0, z], [b - a, 0.06, 0.08], M.TEAK, { line: 0.4 })
  for (let i = 0; i < panes; i++) { const p = mix(a, b, (i + 0.5) / panes), w = (b - a) / panes - 0.05; along ? box([y0, p, (F + z1) / 2], [0.012, w, z1 - F - 0.14], M.GLASS, { line: 0 }) : box([p, y0, (F + z1) / 2], [w, 0.012, z1 - F - 0.14], M.GLASS, { line: 0 }) }
}
inGroup('glass', 'out')
glazed(0.62, 1.5, -3.33, 0, false, 1); glazed(5.35, 6.2, -3.33, 0, false, 1) // front, folded open in the middle
for (const [x, s] of [[1.56, 1], [5.29, -1]]) for (const k of [0, 1]) box([x + s * k * 0.07, -3.72, (F + W - 0.24) / 2], [0.045, 0.8, W - 0.24 - F], M.TEAK, { line: 0.45, yaw: s * 6 * k })
glazed(-0.94, 1.14, 0.5, 0, true, 3)
glazed(-3.24, -2.2, 0.5, 0, true, 1)
glazed(-0.4, 1.2, -2.9, 0, true, 2, F + 2.3) // bedroom to courtyard
glazed(-2.75, 0.35, 1.62, 0, false, 4, F + 2.12) // link to courtyard
slab(-2.8, 0.4, 1.52, 3.86, F + 2.15, F + 2.3, M.PLINTH, { line: 0.9 }) // flat roof of the link
inGroup('louvres', 'out')
for (let i = 0; i < 13; i++) box([6.3, -2.1, F + 0.55 + i * 0.145], [0.12, 1.6, 0.02], M.TEAK, { line: 0.35, u: unit([1, 0, 0.3]), v: [0, 1, 0] })
for (let i = 0; i < 9; i++) box([6.3, 2.65, F + 1.09 + i * 0.145], [0.13, 1.3, 0.022], M.TEAK, { line: 0.35, u: unit([1, 0, -0.55]), v: [0, 1, 0] })
for (let i = 0; i < 24; i++) box([-5.85 + i * 0.0998, -1.1, F + 1.425], [0.045, 0.09, 1.85], M.TEAK, { line: 0.35 })
for (let i = 0; i < 10; i++) box([-6.7, 1.0, F + 0.88 + i * 0.135], [0.13, 1.6, 0.022], M.TEAK, { line: 0.3, u: unit([1, 0, 0.55]), v: [0, 1, 0] })

// Roofs: tiled above, boarded below, on rafters ------------------------------------------------------------------
const K = 0.51, ROOF_T = 0.13
function hip(x0, x1, y0, y1, z) {
  prim(HIP, [(x0 + x1) / 2, (y0 + y1) / 2, z], [(x1 - x0) / 2, (y1 - y0) / 2, K], M.TILE, { u: [ROOF_T, 0, 0] })
  const r = Math.min(x1 - x0, y1 - y0) / 2, wide = x1 - x0 > y1 - y0, t = z + ROOF_T + 0.012, top = t + r * K
  const a = wide ? [x0 + r, (y0 + y1) / 2, top] : [(x0 + x1) / 2, y0 + r, top], b = wide ? [x1 - r, (y0 + y1) / 2, top] : [(x0 + x1) / 2, y1 - r, top]
  const at = (z) => clamp((z - 2.5) / 2.6) * 0.3 + 0.35 + rand(0, 0.2)
  line(a, b, 1.25, at(top))
  for (const [p, q] of [[[x0, y0, t], a], [[x1, y0, t], wide ? b : a], [[x0, y1, t], wide ? a : b], [[x1, y1, t], b]]) line(p, q, 1.15, at(t))
  for (const e of [0, -ROOF_T - 0.012]) for (const [p, q] of [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]]) line([...p, t + e], [...q, t + e], e ? 0.8 : 1.15, at(t))
  const step = 0.42 // courses of tiles
  for (let d = step; d < r - 0.1; d += step) { const h = t + d * K, w = at(h) + 0.12; for (const [p, q] of [[[x0 + d, y0 + d], [x1 - d, y0 + d]], [[x1 - d, y0 + d], [x1 - d, y1 - d]], [[x1 - d, y1 - d], [x0 + d, y1 - d]], [[x0 + d, y1 - d], [x0 + d, y0 + d]]]) line([...p, h], [...q, h], 0.26, w) }
  // rafters under the two long slopes and, shorter, under the hips
  const cx = (x0 + x1) / 2, n = unit([K, 0, 1])
  for (let y = y0 + 0.5; y < y1 - 0.3; y += 0.78) for (const s of [-1, 1]) {
    const reach = Math.min(r, y - y0, y1 - y), w = (x1 - x0) / 2
    const p = [cx - s * w, y, z], q = [cx - s * (w - reach), y, z + reach * K], u = unit(sub(q, p)), l = len(sub(q, p)); if (l < 0.5) continue
    box(sub(mul(add(p, q), 0.5), [0, 0, 0.075]), [l, 0.065, 0.13], M.TEAK, { u, v: [0, 1, 0], line: 0 })
  }
  // a board along the eaves covers the ends of the rafters
  for (const [a, b, c, d] of [[x0 - 0.03, x1 + 0.03, y0 - 0.03, y0], [x0 - 0.03, x1 + 0.03, y1, y1 + 0.03], [x0 - 0.03, x0, y0, y1], [x1, x1 + 0.03, y0, y1]]) slab(a, b, c, d, z - 0.15, z + ROOF_T + 0.005, M.TEAK, { line: 0, tone: -0.15 })
  if (!wide) box([cx, (a[1] + b[1]) / 2, z + r * K - 0.12], [0.09, b[1] - a[1], 0.22], M.TEAK, { line: 0 })
}
inGroup('roof', 'out')
hip(-0.5, 7.3, -5.1, 5.1, 2.75)
hip(-7.6, -2.0, -2.1, 5.1, 2.79)
for (const [a, b, c, d] of [[6.2, 6.27, -3.4, 4.2], [0.53, 0.6, -3.4, 4.2], [0.4, 6.4, 4.0, 4.07]]) slab(a, b, c, d, W - 0.02, W + 0.08, M.TEAK, { line: 0 }) // closes the walls against the slope

// The living room -------------------------------------------------------------------------------------------------
const chair = (x, y, yaw, cloth = M.LINEN) => { // timber armchair
  const { u, v } = turn(yaw), at = (a, b, z) => [x + u[0] * a + v[0] * b, y + u[1] * a + v[1] * b, F + z]
  for (const s of [-1, 1]) {
    tube(at(0.36, s * 0.34, 0), at(0.3, s * 0.34, 0.6), 0.02, M.DARK, { line: 0.6 }); tube(at(-0.4, s * 0.34, 0), at(-0.3, s * 0.34, 0.62), 0.02, M.DARK, { line: 0.6 })
    box(at(0.0, s * 0.34, 0.61), [0.78, 0.055, 0.03], M.DARK, { yaw, line: 0.5 }); box(at(0, s * 0.3, 0.27), [0.66, 0.03, 0.06], M.DARK, { yaw, line: 0.3 })
  }
  soft(at(0.02, 0, 0.37), [0.66, 0.6, 0.16], 0.06, cloth, { yaw })
  const back = unit([-u[0] * 0.26, -u[1] * 0.26, 1]), out = unit(cross(v, back))
  box(at(-0.36, 0, 0.66), [0.13, 0.6, 0.62], cloth, { u: out, v, line: 0.6 })
}
inGroup('rug', 'in'); slab(2.1, 5.35, -2.35, -0.1, F, F + 0.018, M.RUG, { line: 0.6 })
inGroup('sofa', 'in')
soft([4.35, 0.36, F + 0.22], [3.1, 0.92, 0.36], 0.09, M.LINEN); soft([4.35, 0.68, F + 0.5], [3.1, 0.3, 0.62], 0.12, M.LINEN)
soft([5.66, -0.75, F + 0.22], [0.92, 1.5, 0.36], 0.09, M.LINEN); soft([5.98, -0.4, F + 0.47], [0.28, 2.2, 0.56], 0.11, M.LINEN)
soft([2.92, 0.36, F + 0.36], [0.26, 0.9, 0.5], 0.11, M.LINEN)
for (const [x, w] of [[3.62, 1.12], [4.8, 1.12]]) soft([x, 0.26, F + 0.45], [w, 0.7, 0.16], 0.06, M.LINEN, { line: 0.4 })
soft([5.6, -0.72, F + 0.45], [0.72, 1.36, 0.16], 0.06, M.LINEN, { line: 0.4 })
for (const [x, y, z, yaw, m] of [[3.32, 0.42, 0.72, 12, M.PLUM], [3.72, 0.4, 0.7, -8, M.LINEN], [5.2, 0.42, 0.72, -10, M.PLUM], [5.66, -0.95, 0.68, 78, M.PLUM]]) { const { v } = turn(yaw), up = unit([-v[0] * 0.3 * -1, v[1] * 0.3, 1]); soft([x, y, F + z], [0.44, 0.15, 0.42], 0.07, m, { yaw, line: 0.4 }) }
inGroup('low table', 'in')
box([3.75, -1.2, F + 0.2], [1.35, 0.78, 0.3], M.CARVED); box([3.75, -1.2, F + 0.37], [1.43, 0.86, 0.045], M.DARK)
tube([3.5, -1.1, F + 0.395], [3.5, -1.1, F + 0.42], 0.17, M.BRASS, { line: 0.4 }); ball([3.5, -1.1, F + 0.47], [0.085, 0.085, 0.07], M.BLUE, { line: 0.3 })
box([4.05, -1.28, F + 0.41], [0.32, 0.23, 0.03], M.PLUM, { yaw: 14, line: 0.35 }); box([4.06, -1.28, F + 0.435], [0.27, 0.2, 0.022], M.LINEN, { yaw: 8, line: 0.3 })
inGroup('chairs', 'in'); chair(2.32, -1.55, 22, M.PLUM); chair(2.3, -0.35, -12, M.PLUM)
inGroup('lamp', 'in')
tube([2.42, 0.42, F], [2.42, 0.42, F + 0.46], 0.035, M.DARK, { line: 0.5 }); tube([2.42, 0.42, F + 0.46], [2.42, 0.42, F + 0.49], 0.26, M.DARK, { line: 0.5 }); tube([2.42, 0.42, F], [2.42, 0.42, F + 0.025], 0.17, M.DARK, { line: 0.3 })
ball([2.42, 0.42, F + 0.65], [0.13, 0.13, 0.16], M.BLUE, { line: 0.4 }); tube([2.42, 0.42, F + 0.8], [2.42, 0.42, F + 0.9], 0.012, M.BRASS, { line: 0 }); tube([2.42, 0.42, F + 0.88], [2.42, 0.42, F + 1.17], 0.2, M.SHADE, { line: 0.5 })
inGroup('round light', 'in')
tube([4.95, 0.9 - 0.075, F + 1.62], [4.95, 0.9 - 0.045, F + 1.62], 0.47, M.TEAK, { line: 0.8 })
const SLATS = 21
for (let i = 0; i < SLATS; i++) { // the screen: slats, with wider pieces set between them at different heights
  inGroup('slat ' + i, 'in')
  const x = 2.02 + i * 0.099, h = 2.6
  box([x, 0.98, F + h / 2], [0.038, 0.1, h], M.TEAK, { line: 0.4, tone: rand(-0.12, 0.12) })
  if (i < SLATS - 1) for (const [a, b] of [[[0.05, 0.95], [1.7, 2.55]], [[0.5, 1.65]], [[0.05, 0.4], [1.2, 2.2]], [[0.8, 2.0]], [[0.05, 1.3], [2.1, 2.55]]][(i * 7 + 3) % 5]) box([x + 0.0495, 0.98, F + (a + b) / 2], [0.058, 0.055, b - a], M.TEAK, { line: 0.28, tone: rand(-0.2, 0.1) })
}
inGroup('screen rails', 'in'); box([3.0, 0.98, F + 2.63], [2.12, 0.12, 0.07], M.TEAK, { line: 0.5 }); box([3.0, 0.98, F + 0.02], [2.12, 0.12, 0.04], M.TEAK, { line: 0.3 })

// Dining, kitchen, bedroom ---------------------------------------------------------------------------------------------
inGroup('dining', 'in')
soft([2.5, 2.55, F + 0.74], [2.3, 1.02, 0.05], 0.02, M.MARBLE); for (const x of [1.75, 3.25]) box([x, 2.55, F + 0.36], [0.09, 0.7, 0.71], M.DARK, { line: 0.5 })
for (const [x, y, s] of [[1.85, 1.85, 1], [2.5, 1.85, 1], [3.15, 1.85, 1], [1.85, 3.25, -1], [2.5, 3.25, -1], [3.15, 3.25, -1]]) {
  soft([x, y, F + 0.45], [0.48, 0.48, 0.09], 0.04, M.LINEN, { line: 0.5 }); soft([x, y - s * 0.22, F + 0.68], [0.48, 0.07, 0.4], 0.03, M.LINEN, { line: 0.5 })
  for (const a of [-1, 1]) for (const b of [-1, 1]) tube([x + a * 0.19, y + b * 0.19, F], [x + a * 0.18, y + b * 0.18, F + 0.42], 0.014, M.DARK, { line: 0.3 })
}
inGroup('pendants', 'in')
for (const x of [1.8, 2.5, 3.2]) { tube([x, 2.55, F + 1.84], [x, 2.55, 2.75 + K * Math.min(x + 0.5, 2.55) - 0.03], 0.008, M.METAL, { line: 0 }); ball([x, 2.55, F + 1.72], [0.12, 0.12, 0.12], M.GLOW, { line: 0.5 }) }
inGroup('kitchen', 'in')
box([5.2, 3.7, F + 0.44], [1.9, 0.58, 0.86], M.TEAK); box([5.2, 3.68, F + 0.89], [1.94, 0.64, 0.04], M.MARBLE, { line: 0.6 }); box([5.35, 3.86, F + 1.75], [1.6, 0.3, 0.6], M.TEAK, { line: 0.6 })
box([5.0, 2.4, F + 0.45], [1.0, 0.6, 0.88], M.DARK, { line: 0.7 }); box([5.0, 2.4, F + 0.91], [1.1, 0.7, 0.045], M.MARBLE, { line: 0.6 })
inGroup('art', 'in')
for (const x of [1.55, 2.6]) { box([x, 3.985, F + 1.55], [0.86, 0.03, 1.5], M.DARK, { line: 0.6 }); box([x, 3.965, F + 1.55], [0.78, 0.02, 1.42], M.ART, { line: 0.3 }) }
inGroup('bed', 'in')
box([-5.55, 1.0, F + 0.17], [2.1, 1.95, 0.26], M.TEAK); soft([-5.5, 1.0, F + 0.41], [2.02, 1.85, 0.26], 0.07, M.LINEN); soft([-5.0, 1.0, F + 0.47], [1.05, 1.9, 0.2], 0.05, M.PLUM, { line: 0.5 })
box([-6.52, 1.0, F + 0.62], [0.09, 2.6, 1.1], M.TEAK, { line: 0.7 }); for (const y of [0.55, 1.45]) soft([-6.2, y, F + 0.62], [0.42, 0.7, 0.18], 0.08, M.LINEN, { line: 0.5 })
for (const y of [-0.25, 2.1]) { box([-6.3, y, F + 0.24], [0.45, 0.4, 0.42], M.DARK, { line: 0.5 }) }
tube([-6.3, -0.25, F + 0.45], [-6.3, -0.25, F + 0.62], 0.05, M.BLUE, { line: 0.3 }); tube([-6.3, -0.25, F + 0.62], [-6.3, -0.25, F + 0.85], 0.14, M.SHADE, { line: 0.4 })
slab(-5.0, -3.4, 0.0, 2.0, F, F + 0.016, M.RUG, { line: 0.4 }); box([-3.95, 2.02, F + 1.1], [1.5, 0.5, 2.2], M.TEAK, { line: 0.7 })
inGroup('bath', 'in')
soft([-5.9, 3.2, F + 0.3], [0.8, 1.45, 0.58], 0.12, M.MARBLE); box([-4.3, 3.75, F + 0.42], [1.3, 0.48, 0.8], M.TEAK, { line: 0.6 }); soft([-4.3, 3.72, F + 0.88], [0.6, 0.38, 0.12], 0.04, M.MARBLE, { line: 0.5 })
inGroup('bench', 'in'); box([-1.2, 3.3, F + 0.24], [1.6, 0.42, 0.44], M.CARVED, { line: 0.6 })

// Planting ------------------------------------------------------------------------------------------------------------------
function frangipani(x, y, z, size, name) {
  inGroup(name, 'out')
  const grow = (p, d, l, r, depth) => {
    const q = add(p, mul(d, l)); tube(p, q, r, M.BARK, { line: depth > 1 ? 0.6 : 0.4 })
    if (!depth) {
      const n = 9; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + rand(0, 0.5), t = rand(0.05, 0.75), dir = unit([Math.cos(a), Math.sin(a), t]); leaf(q, dir, [0, 0, 1], size * rand(0.12, 0.17), size * rand(0.04, 0.055), 'shape', M.LEAF, rand(-0.25, 0.3)) }
      return
    }
    const k = depth > 1 ? 3 : 2, a0 = rand(0, 6.283)
    for (let i = 0; i < k; i++) { const a = a0 + (i / k) * 6.283 + rand(-0.3, 0.3), s = rand(0.5, 0.75); grow(q, unit([d[0] * 0.6 + Math.cos(a) * s, d[1] * 0.6 + Math.sin(a) * s, d[2] * 0.75 + 0.35]), l * rand(0.66, 0.82), r * 0.68, depth - 1) }
  }
  grow([x, y, z], unit([0.06, -0.04, 1]), size * 0.27, size * 0.021, 3)
}
function palm(x, y, height, name, lean) {
  inGroup(name, 'out')
  const at = (t) => [x + lean[0] * t * t, y + lean[1] * t * t, height * t]
  for (let i = 0; i < 9; i++) tube(at(i / 9), at((i + 1) / 9), mix(0.16, 0.1, i / 9), M.BARK, { line: 0.5 })
  const top = at(1), n = 14
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + rand(-0.15, 0.15), lift = rand(0.15, 1.1), l = rand(2.2, 2.8), out = [Math.cos(a), Math.sin(a), 0]
    const curve = (t) => add(top, add(mul(out, l * t * 0.92), [0, 0, l * (lift * t - (0.55 + lift * 0.55) * t * t)]))
    let p = curve(0); for (let k = 1; k <= 5; k++) { const q = curve(k / 5); tube(p, q, 0.018, M.LEAF, { line: 0.5 }); p = q }
    const side = cross(out, [0, 0, 1])
    for (let k = 1; k <= 15; k++) for (const s of [-1, 1]) { const t = 0.12 + (k / 15) * 0.86, foot = curve(t), dir = unit(add(add(mul(side, s), mul(out, 0.55)), [0, 0, -0.32 - t * 0.35])); leaf(foot, dir, [0, 0, 1], (0.32 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.05))) * 0.95, 0.055, 'line', M.LEAF, rand(-0.3, 0.15)) }
  }
}
frangipani(-1.3, 0.35, 0.3, 3.5, 'tree court')
frangipani(-0.95, -3.35, 0, 2.5, 'tree front')
palm(-4.4, 6.9, 7.4, 'palm left', [-0.9, 0.3]); palm(7.6, 6.4, 6.4, 'palm right', [0.8, -0.2])
inGroup('pots', 'out')
tube([1.05, -4.35, F], [1.05, -4.35, F + 0.42], 0.2, M.POT, { line: 0.6 }); for (let i = 0; i < 16; i++) { const a = i * 2.4, t = rand(0.5, 1.6); leaf([1.05, -4.35, F + 0.42], unit([Math.cos(a), Math.sin(a), t]), [0, 0, 1], rand(0.42, 0.7), 0.1, 'shape', M.LEAF, rand(-0.2, 0.2)) }
tube([-0.45, 1.0, 0.33], [-0.45, 1.0, 0.62], 0.27, M.BRASS, { line: 0.5 })
inGroup('plant in', 'in')
tube([1.0, 0.55, F], [1.0, 0.55, F + 0.4], 0.19, M.POT, { line: 0.6 }); for (let i = 0; i < 22; i++) { const a = i * 2.4, t = rand(0.7, 2.4); leaf([1.0, 0.55, F + 0.4], unit([Math.cos(a), Math.sin(a), t]), [0, 0, 1], rand(0.5, 1.0), 0.13, 'shape', M.LEAF, rand(-0.25, 0.2)) }

// Measuring lines, without figures
inGroup('sizes', 'sizes')
function measure(p, q, tick, marks) { line(p, q, 0.55); for (const t of [0, ...marks, 1]) { const e = p.map((v, i) => mix(v, q[i], t)); line(sub(e, tick), add(e, tick), 0.55) } }
measure([-7.1, -6.0, 0.01], [0.1, -6.0, 0.01], [0.1, 0.2, 0], [0.64]); measure([-8.1, -1.5, 0.01], [-8.1, 4.5, 0.01], [0.2, 0.1, 0], [0.63])

const LAMPS = [ // where the light of the finished rooms comes from: place, size, colour
  { at: [4.95, 0.865, F + 1.62], ring: 0.44, c: [1, 0.70, 0.42], k: 0.42, day: 1.5 },
  ...[1.8, 2.5, 3.2].map((x) => ({ at: [x, 2.55, F + 1.72], r: 0.13, c: [1, 0.74, 0.46], k: 0.9, day: 1 })),
  { at: [2.42, 0.42, F + 1.02], r: 0.1, c: [1, 0.68, 0.40], k: 0.7, day: 1.1 },
  { at: [-6.3, -0.25, F + 0.74], r: 0.1, c: [1, 0.6, 0.3], k: 0.9 },
  { at: [-4.6, 0.6, 3.6], r: 0.2, c: [1, 0.7, 0.42], k: 2.2 },
  { at: [3.4, -1.4, 4.2], r: 0.25, c: [1, 0.80, 0.58], k: 2.6, day: 0.12 },
  { at: [2.5, -4.1, 2.95], r: 0.05, c: [1, 0.68, 0.38], k: 0.7 },
  { at: [-1.2, 2.7, F + 2.05], r: 0.08, c: [1, 0.68, 0.38], k: 0.8 },
  { at: [-1.7, -0.3, 0.42], r: 0.05, c: [1, 0.72, 0.44], k: 0.8 },
]
