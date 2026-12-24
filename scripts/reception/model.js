// The reception of LBS's office, in metres, after the two photographs of it in the company portfolio: the ribbed wall
// with the steel letters, the desk with the roses, the glass room with the painted arches. render.html draws it.
// x runs to the right, y to the back, z up. The visitor stands at the front and looks towards +y.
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

const M = { CLAY: 4, LEAF: 11, GLOW: 13, GLASS: 14, BLUE: 21, POT: 23, SHADE: 26, RIB: 30, PANEL: 31, TOP: 32, STEEL: 33, ROSE: 34, GYP: 35, SNAKE: 36, BLACK: 37, CHAIR: 38, WHITECLOTH: 39, MURAL: 40, CHAR: 41, CURTAIN: 42, BEAM: 43, PLY: 44, GALV: 45, ORANGE: 46, PINE: 47, SLAT: 48, PAPER: 49, TEAL: 50, OAK: 51, VOID: 52, CHROME: 53, WHITE: 54, LEATHER: 55, HEDGE: 56, BLOCK: 57, YELLOW: 58 }
const BOX = 0, SOFT = 1, CYL = 2, BALL = 3, LEAF = 4, HIP = 5, GLYPH = 6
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

// The room -------------------------------------------------------------------------------------------------
// Groups that belong to one state only: "skin …" is what you see in the finished room, "frame …" is what stands
// behind it while the technicians are at work. Everything else is there in both.
const F = 0.02, H = 2.92 // floor, underside of the ceiling
const GLYPHS = 'LBS'
const glyph = (c, h, which, mat) => prim(GLYPH, c, h, mat, { extra: which })

inGroup('floor'); slab(-5.7, 5.6, -7.6, 4.6, 0.012, F, M.OAK, { line: 0 })
for (let i = 0; i < 60; i++) line([-5.6 + i * 0.19, -7, F], [-5.6 + i * 0.19, 1.0, F], 0.16)
inGroup('shell')
slab(-5.75, -5.55, -7.6, 4.6, 0, 3.4, M.CHAR, { line: 0.5 }); slab(5.4, 5.6, -7.6, 4.6, 0, 3.4, M.CHAR, { line: 0 })
slab(-5.7, 5.6, 4.4, 4.6, 0, 3.4, M.CHAR, { line: 0 })
slab(-5.7, 5.6, -7.6, 4.6, 3.24, 3.4, M.VOID, { line: 0 })
line([-5.55, 4.4, F], [0.7, 4.4, F], 0.7); line([-5.55, 1.1, F], [-5.55, 4.4, F], 0.6)
// The front of the shop: black frames and daylight. The visitor never sees it, but the steel letters do.
inGroup('front')
for (let i = 0; i <= 8; i++) slab(-5.6 + i * 1.375, -5.54 + i * 1.375, -7.56, -7.5, 0, 3.1, M.BLACK, { line: 0 })
for (const z of [0.05, 2.2, 3.05]) slab(-5.6, 5.5, -7.56, -7.5, z - 0.04, z + 0.04, M.BLACK, { line: 0 })
for (let i = 0; i < 26; i++) ball([-6 + i * 0.5 + rand(-0.2, 0.2), -10.4 + rand(-0.6, 0.6), rand(0.2, 1.3)], [rand(0.4, 0.9), 0.5, rand(0.4, 0.9)], M.HEDGE, { line: 0 })

// The ribbed wall with the name on it
const WX0 = 0.62, WX1 = 3.98, RIBS = 33, RIB = (WX1 - WX0) / RIBS
inGroup('core'); slab(WX0 + 0.01, WX1 - 0.01, 0.12, 0.32, 0, H + 0.05, M.CHAR, { line: 0 })
inGroup('skin wall')
slab(WX0, WX1, 0.0, 0.12, 0, H + 0.05, M.VOID, { line: 0 }); line([WX0 - 0.012, -0.024, F], [WX0 - 0.012, -0.024, H], 1.1); line([WX0 - 0.012, -0.024, H], [WX1, -0.024, H], 0.8)
for (let i = 0; i < RIBS; i++) { const x = WX0 + (i + 0.5) * RIB; box([x, -0.011, (H + 0.05) / 2], [RIB - 0.019, 0.024, H + 0.05], M.RIB, { line: 0, seed: i }); line([x - RIB / 2 + 0.0095, -0.024, F], [x - RIB / 2 + 0.0095, -0.024, H], 0.34); line([x + RIB / 2 - 0.0095, -0.024, F], [x + RIB / 2 - 0.0095, -0.024, H], 0.34) }
slab(WX0 - 0.012, WX0, -0.023, 0.33, 0, H + 0.05, M.RIB, { line: 0 })
inGroup('skin name')
const LETTERS = [[1.36, 0.27], [2.03, 0.31], [2.72, 0.31]], LZ = 1.98, LH = 0.262 // middle and half width; middle and half height
LETTERS.forEach(([x, w], i) => { glyph([x, -0.085, LZ], [0.42, 0.028, 0.42], i, M.STEEL) })

// The desk
const DX0 = -0.28, DX1 = 5.3, DY0 = -1.58, DY1 = -0.86, DT = 1.05
inGroup('skin desk')
slab(DX0 + 0.05, DX1, DY0 + 0.06, DY1 - 0.03, F, 0.09, M.BLACK, { line: 0 })
for (let i = 0; i < 13; i++) { const x = DX0 + i * 0.455; if (x < DX1 - 0.1) slab(x + 0.006, Math.min(DX1, x + 0.449), DY0, DY0 + 0.02, 0.09, DT - 0.065, M.PANEL, { line: 0.55, over: 0, seed: i * 3.1 }) }
slab(DX0 + 0.012, DX1, DY0 + 0.012, DY1 - 0.012, 0.09, DT - 0.066, M.VOID, { line: 0 })
slab(DX0, DX0 + 0.012, DY0, DY1, 0.09, DT - 0.065, M.PANEL, { line: 0.55, over: 0 })
inGroup('skin top'); slab(DX0 - 0.05, DX1, DY0 - 0.05, DY1 + 0.04, DT - 0.062, DT, M.TOP, { line: 1.0 })

// Roses, as they stand on the desk in LBS's photograph
inGroup('skin roses')
const RX = 0.42, RY = -1.2, N = 46
for (let i = 0; i < N; i++) {
  const t = Math.acos(1 - (i + 0.5) / N * 0.99), a = i * 2.39996, d = [Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), Math.cos(t)]
  const c = [RX + d[0] * 0.235, RY + d[1] * 0.2, DT + 0.035 + d[2] * 0.17], r = rand(0.043, 0.053)
  prim(BALL, c, [r, r, r * 0.92], M.ROSE, { u: d, v: [Math.cos(a * 3), Math.sin(a * 3), 0], seed: i }); LINES.push({ shape: 'rose', a: c, r, d, group, phase, weight: 0.42, at: 0.5 })
}
for (let i = 0; i < 260; i++) { const a = rand(0, 6.283), k = rand(1.02, 1.3), c = [RX + Math.cos(a) * 0.235 * k, RY + Math.sin(a) * 0.2 * k, DT + rand(0.006, 0.05)]; ball(c, [0.0055, 0.0055, 0.005], M.GYP, { line: 0 }) }
for (let i = 0; i < 40; i++) { const t = rand(0.5, 1.5), a = rand(0, 6.283), d = unit([Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), Math.cos(t)]), f = [RX + d[0] * 0.2, RY + d[1] * 0.17, DT + 0.03 + d[2] * 0.15]; leaf(f, d, unit([d[1], -d[0], 0.4]), rand(0.07, 0.1), 0.04, 0) }
for (let i = 0; i < 26; i++) { const a = i * 0.2417 * 2, k = 1.12; leaf([RX + Math.cos(a) * 0.2, RY + Math.sin(a) * 0.17, DT + 0.02], [Math.cos(a), Math.sin(a), rand(-0.05, 0.25)], [0, 0, 1], rand(0.09, 0.14) * k, 0.045, 0) }

// Ceiling: dark slats over the desk, beams and the open ceiling on the left
inGroup('skin ceiling')
for (let i = 0; i < 62; i++) { const x = -0.76 + i * 0.1; slab(x, x + 0.062, -7.5, 1.0, H, H + 0.045, M.SLAT, { line: 0, seed: i * 1.7, tone: rand(-0.15, 0.15) }); if (i % 2 === 0) line([x, -7, H], [x, 1.0, H], 0.26) }
slab(-0.8, 5.5, -7.5, 1.0, H + 0.12, H + 0.14, M.VOID, { line: 0 })
inGroup('beams')
slab(-1.06, -0.78, -7.5, 4.4, H - 0.06, 3.24, M.BEAM, { line: 0.8 })
slab(-5.55, 0.6, 1.0, 1.24, H - 0.1, 3.24, M.BEAM, { line: 0.8 }); slab(-5.55, -1.06, -3.2, -2.96, H - 0.02, 3.24, M.BEAM, { line: 0.7 })
slab(-5.55, 0.6, 1.24, 4.4, 3.1, 3.24, M.VOID, { line: 0 })

// Low wall, glass and door on the left
inGroup('skin low wall'); slab(-5.55, -2.02, 0.94, 1.16, F, 0.52, M.PANEL, { line: 0.9, over: 0 }); slab(-0.9, WX0 - 0.012, 0.94, 1.16, F, 0.52, M.PANEL, { line: 0.9, over: 0 })
inGroup('frames')
const GY = 1.05, GT = H - 0.12
for (const x of [-5.53, -4.36, -3.19, -2.02, -0.92, 0.58]) slab(x - 0.016, x + 0.016, GY - 0.025, GY + 0.025, F, GT, M.BLACK, { line: 0.6, over: 0 })
slab(-5.55, 0.6, GY - 0.025, GY + 0.025, GT - 0.03, GT + 0.02, M.BLACK, { line: 0.6 }); slab(-2.02, -0.92, GY - 0.02, GY + 0.02, 2.28, 2.32, M.BLACK, { line: 0.5 })
slab(-5.55, -2.02, GY - 0.02, GY + 0.02, 0.52, 0.55, M.BLACK, { line: 0.4 }); slab(-0.92, 0.6, GY - 0.02, GY + 0.02, 0.52, 0.55, M.BLACK, { line: 0.4 })
inGroup('skin glass')
for (const [a, b] of [[-5.51, -4.38], [-4.34, -3.21], [-3.17, -2.04], [-0.9, 0.56]]) slab(a, b, GY - 0.005, GY + 0.005, 0.55, GT - 0.03, M.GLASS, { line: 0 })
slab(-2.0, -0.94, GY - 0.006, GY + 0.006, F + 0.02, 2.27, M.GLASS, { line: 0.4 }); slab(-2.0, -0.94, GY - 0.005, GY + 0.005, 2.33, GT - 0.03, M.GLASS, { line: 0 })
tube([-1.08, GY - 0.05, 0.86], [-1.08, GY - 0.05, 1.42], 0.014, M.CHROME, { line: 0.6 }); for (const z of [0.93, 1.35]) tube([-1.08, GY - 0.05, z], [-1.08, GY, z], 0.009, M.CHROME, { line: 0 })

// The meeting room behind the glass
inGroup('mural'); slab(-5.55, 0.6, 4.385, 4.4, F, 3.1, M.MURAL, { line: 0 })
inGroup('side wall'); slab(0.6, 0.72, 0.32, 4.4, F, 3.24, M.CURTAIN, { line: 0.6 })
inGroup('skin table')
soft([-2.3, 2.75, 0.75], [2.3, 1.05, 0.036], 0.014, M.WHITE, { line: 0.7 })
for (const x of [-3.2, -1.4]) { slab(x - 0.025, x + 0.025, 2.32, 3.18, F, 0.06, M.BLACK, { line: 0.4 }); slab(x - 0.025, x + 0.025, 2.33, 2.38, F, 0.73, M.BLACK, { line: 0.4 }); slab(x - 0.025, x + 0.025, 3.12, 3.17, F, 0.73, M.BLACK, { line: 0.4 }) }
box([-2.0, 2.62, 0.771], [0.84, 0.59, 0.004], M.PAPER, { yaw: 7, line: 0.4 }); box([-1.62, 2.86, 0.776], [0.6, 0.42, 0.003], M.PAPER, { yaw: -11, line: 0.3 })
tube([-2.5, 2.52, 0.79], [-1.86, 2.44, 0.79], 0.022, M.PAPER, { line: 0.35 }); tube([-2.36, 2.56, 0.79], [-1.8, 2.42, 0.835], 0.018, M.PAPER, { line: 0 })
const LX = -2.95, LY = 2.72
box([LX, LY, 0.777], [0.33, 0.23, 0.014], M.CHROME, { yaw: 172, line: 0.45 }); { const { u, v } = turn(172), up = unit(add([0, 0, 1], mul(v, 0.24))); box(add([LX, LY, 0.885], mul(v, 0.135)), [0.33, 0.21, 0.008], M.CHROME, { u, v: up, line: 0.45 }) }
for (const [x, y] of [[-1.42, 2.55], [-3.2, 2.98]]) tube([x, y, 0.77], [x, y, 0.85], 0.036, M.CLAY, { line: 0.3 })
inGroup('skin chairs')
const officeChair = (x, y, yaw, cloth) => { // five feet, a stem, a seat and a bent back
  const { u, v } = turn(yaw), at = (a, b, z) => [x + u[0] * a + v[0] * b, y + u[1] * a + v[1] * b, z]
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3, p = [x + Math.cos(a) * 0.29, y + Math.sin(a) * 0.29, 0.07]; tube([x, y, 0.13], p, 0.016, M.CHROME, { line: 0.35 }); ball([p[0], p[1], 0.045], [0.026, 0.026, 0.026], M.BLACK, { line: 0 }) }
  tube([x, y, 0.12], [x, y, 0.42], 0.024, M.CHROME, { line: 0.4 })
  soft(at(0.02, 0, 0.465), [0.5, 0.5, 0.075], 0.034, cloth, { yaw, line: 0.55 })
  for (let k = 0; k < 5; k++) { const t = k / 4, z = 0.56 + t * 0.5, b = -0.25 - 0.1 * t * t + 0.03 * Math.sin(t * 3), up = unit([-u[0] * (0.05 + 0.26 * t), -u[1] * (0.05 + 0.26 * t), 1]), out = unit(cross(v, up)); soft2(at(b, 0, z), [0.032, 0.47 - 0.07 * t * t, 0.14], 0.015, cloth, out, v, k === 0 || k === 4) }
  for (const s of [-1, 1]) { tube(at(-0.16, s * 0.27, 0.45), at(-0.1, s * 0.28, 0.67), 0.012, M.CHROME, { line: 0.3 }); box(at(0.03, s * 0.28, 0.68), [0.27, 0.05, 0.022], M.BLACK, { yaw, line: 0.35 }) }
}
function soft2(c, size, r, mat, u, v, drawn) { prim(SOFT, c, size.map((s) => s / 2), mat, { u, v, extra: r }); if (drawn) edges(c, size, u, v, 0.4, 0) }
officeChair(-3.0, 1.93, 84, M.WHITECLOTH); officeChair(-1.72, 1.96, 100, M.CHAIR); officeChair(-2.9, 3.62, -92, M.CHAIR); officeChair(-1.75, 3.6, -84, M.WHITECLOTH); officeChair(-3.95, 2.72, 4, M.CHAIR)
inGroup('skin sofa')
soft([-5.05, 3.62, 0.24], [0.86, 1.35, 0.32], 0.07, M.LEATHER, { line: 0.6 }); soft([-5.38, 3.62, 0.5], [0.24, 1.35, 0.6], 0.09, M.LEATHER, { line: 0.6 }); soft([-5.0, 3.62, 0.44], [0.72, 1.2, 0.14], 0.05, M.LEATHER, { line: 0.4 })
box([-5.1, 3.3, 0.68], [0.13, 0.42, 0.42], M.CLAY, { yaw: 18, line: 0.5 }); box([-5.06, 3.86, 0.67], [0.12, 0.4, 0.4], M.TEAL, { yaw: -14, line: 0.5 })
inGroup('skin side lamp')
tube([-0.42, 3.72, F], [-0.42, 3.72, 0.52], 0.2, M.BLACK, { line: 0.5 }); tube([-0.42, 3.72, 0.52], [-0.42, 3.72, 0.7], 0.035, M.TEAL, { line: 0.3 }); tube([-0.42, 3.72, 0.7], [-0.42, 3.72, 0.98], 0.13, M.SHADE, { line: 0.5 })

// Light lines
inGroup('skin light table'); slab(-3.45, -1.15, 2.7, 2.78, 2.06, 2.16, M.BEAM, { line: 0.6 }); slab(-3.43, -1.17, 2.715, 2.765, 2.053, 2.06, M.GLOW, { line: 0 }); for (const x of [-3.2, -1.4]) tube([x, 2.74, 2.16], [x, 2.74, 3.1], 0.004, M.BLACK, { line: 0.25 })
inGroup('skin light room'); slab(-3.14, -3.06, -2.9, 0.4, 2.5, 2.58, M.BEAM, { line: 0.7 }); slab(-3.125, -3.075, -2.88, 0.38, 2.494, 2.5, M.GLOW, { line: 0 }); for (const y of [-2.6, 0.1]) tube([-3.1, y, 2.58], [-3.1, y, 3.24], 0.004, M.BLACK, { line: 0.25 })
inGroup('skin downlights')
const DOWN = [1.0, 1.72, 2.44, 3.16, 3.88]
for (const x of DOWN) { tube([x, -0.62, H - 0.012], [x, -0.62, H + 0.03], 0.052, M.BLACK, { line: 0.4 }); tube([x, -0.62, H - 0.013], [x, -0.62, H - 0.012], 0.036, M.GLOW, { line: 0 }) }
for (const x of [0.4, 2.2, 4.0]) tube([x, -2.0, H - 0.012], [x, -2.0, H + 0.03], 0.052, M.BLACK, { line: 0.4 })

// Plants
const blades = (x, y, z, n, tall, wide) => {
  tube([x, y, z], [x, y, z + 0.24], 0.15, M.POT, { line: 0.6 }); tube([x, y, z + 0.235], [x, y, z + 0.24], 0.135, M.VOID, { line: 0 })
  for (let i = 0; i < n; i++) { const a = i * 2.4, t = 0.05 + (i / n) * 0.42, l = tall * rand(0.72, 1.05) * (1 - 0.25 * (i / n)), d = unit([Math.cos(a) * t, Math.sin(a) * t, 1]), f = [x + Math.cos(a) * 0.05, y + Math.sin(a) * 0.05, z + 0.22]; leaf(f, d, unit([Math.cos(a + 0.6), Math.sin(a + 0.6), 0.1]), l, wide, 'shape', M.SNAKE, rand(-0.15, 0.2)) }
}
inGroup('skin plant'); blades(0.2, 0.55, 0.52 - 0.5, 17, 1.12, 0.085)
inGroup('skin plant far'); blades(-4.95, 0.45, F, 20, 1.15, 0.09)

// Behind the surfaces: what the technicians put in --------------------------------------------------------------
phase = 'in'
inGroup('frame wall')
for (let i = 0; i <= 8; i++) { const x = WX0 + 0.03 + i * (WX1 - WX0 - 0.06) / 8; box([x, 0.05, H / 2], [0.05, 0.08, H], M.PINE, { line: 0.6, over: 0, seed: i * 2.3 }) }
for (const z of [0.045, 0.72, 1.42, 2.5, H - 0.03]) for (let i = 0; i < 8; i++) { const w = (WX1 - WX0 - 0.06) / 8, x = WX0 + 0.03 + (i + 0.5) * w; box([x, 0.05, z + (i % 2 ? 0.02 : -0.02) * (z > 0.1 && z < 2.8)], [w - 0.05, 0.08, 0.045], M.PINE, { line: 0.45, over: 0, seed: i + z * 9 }) }
slab(WX0 + 0.62, WX1 - 0.4, 0.012, 0.03, LZ - 0.44, LZ + 0.44, M.PLY, { line: 0.7 })
slab(WX0, WX1, 0.1, 0.12, F, H, M.BLOCK, { line: 0 })
inGroup('frame wires')
const cable = (points, r, mat) => { for (let i = 0; i + 1 < points.length; i++) { tube(points[i], points[i + 1], r, mat, { line: 0.4 }); ball(points[i + 1], [r, r, r], mat, { line: 0 }) } }
LETTERS.forEach(([x], i) => { cable([[x + 0.1, 0.0, LZ], [x + 0.1, -0.012, LZ + 0.44], [x + 0.1, 0.0, 2.72 + i * 0.05], [WX1 - 0.26 + i * 0.05, 0.0, 2.72 + i * 0.05], [WX1 - 0.26 + i * 0.05, 0.0, 0.35]], 0.0105, M.ORANGE); box([x + 0.1, -0.004, LZ], [0.09, 0.05, 0.09], M.BLACK, { line: 0.4 }) })
box([WX1 - 0.21, -0.01, 0.35], [0.3, 0.09, 0.42], M.GALV, { line: 0.6 })
inGroup('frame ceiling')
for (let i = 0; i < 8; i++) slab(-0.74 + i * 0.8, -0.7 + i * 0.8, -7.4, 1.0, H + 0.05, H + 0.09, M.GALV, { line: 0.4 })
for (let i = 0; i < 9; i++) slab(-0.78, 5.4, -6.6 + i * 0.9, -6.55 + i * 0.9, H + 0.09, H + 0.12, M.GALV, { line: 0.3 })
tube([-0.5, -1.9, 3.06], [5.4, -1.9, 3.06], 0.13, M.GALV, { line: 0.7 }); tube([-3.9, -7.3, 2.98], [-3.9, 4.2, 2.98], 0.16, M.GALV, { line: 0.7 }); for (let i = 0; i < 11; i++) tube([-3.9, -6.8 + i, 2.98], [-3.9, -6.77 + i, 2.98], 0.168, M.GALV, { line: 0.4 })
for (const [i, x] of DOWN.entries()) { cable([[x, -0.62, H + 0.05], [x + 0.01, -0.6, 2.62], [x + 0.02, -0.62, 2.5 - (i % 2) * 0.12]], 0.006, M.BLACK); const z = 2.44 - (i % 2) * 0.12; ball([x + 0.02, -0.62, z], [0.036, 0.036, 0.046], M.GLOW, { line: 0.5 }); tube([x + 0.02, -0.62, z + 0.03], [x + 0.02, -0.62, z + 0.075], 0.017, M.BLACK, { line: 0 }) }
inGroup('frame desk')
for (let i = 0; i < 8; i++) for (const y of [DY0 + 0.05, DY1 - 0.06]) box([DX0 + 0.05 + i * 0.78, y, (DT - 0.06) / 2], [0.05, 0.05, DT - 0.06], M.PINE, { line: 0.55, over: 0, seed: i + y })
for (const z of [0.12, 0.55, DT - 0.09]) for (const y of [DY0 + 0.05, DY1 - 0.06]) slab(DX0 + 0.03, DX1, y - 0.02, y + 0.02, z - 0.025, z + 0.025, M.PINE, { line: 0.5 })
for (let i = 0; i < 8; i++) for (const z of [0.12, DT - 0.09]) slab(DX0 + 0.03 + i * 0.78, DX0 + 0.07 + i * 0.78, DY0 + 0.05, DY1 - 0.06, z - 0.025, z + 0.025, M.PINE, { line: 0.4 })
slab(DX0, DX1, DY0, DY1, DT - 0.062, DT - 0.04, M.PLY, { line: 0.9 })
slab(DX0 + 2.45, DX1, DY0 + 0.01, DY0 + 0.028, 0.09, DT - 0.065, M.PLY, { line: 0.7 })
box([1.62, -1.24, DT + 0.01], [0.6, 0.028, 0.06], M.YELLOW, { yaw: 4, line: 0.5 }) // a spirit level on the desk
box([0.62, -1.25, DT + 0.045], [0.4, 0.2, 0.15], M.TEAL, { yaw: -12, line: 0.5 }); box([0.62, -1.25, DT + 0.125], [0.41, 0.21, 0.02], M.BLACK, { yaw: -12, line: 0.4 }); tube([0.52, -1.23, DT + 0.18], [0.72, -1.272, DT + 0.18], 0.012, M.BLACK, { line: 0.4 }); for (const e of [[0.52, -1.23], [0.72, -1.272]]) tube([...e, DT + 0.13], [...e, DT + 0.18], 0.008, M.BLACK, { line: 0 })
inGroup('frame low wall'); for (const [a, b] of [[-5.55, -2.02], [-0.9, WX0 - 0.012]]) { const n = Math.round((b - a) / 0.6); for (let i = 0; i <= n; i++) box([mix(a + 0.025, b - 0.025, i / n), 1.05, 0.27], [0.05, 0.08, 0.5], M.PINE, { line: 0.5, over: 0, seed: i }); for (const z of [0.05, 0.5]) slab(a, b, 1.01, 1.09, z - 0.022, z + 0.022, M.PINE, { line: 0.5 }) }
inGroup('frame ladder')
{ const lx = -2.5, ly = 2.7; for (const s of [-1, 1]) { tube([lx + s * 0.27, ly - 0.42, F], [lx + s * 0.18, ly, 2.0], 0.019, M.YELLOW, { line: 0.6 }); tube([lx + s * 0.27, ly + 0.42, F], [lx + s * 0.18, ly, 2.0], 0.016, M.YELLOW, { line: 0.5 }) } for (let k = 1; k <= 6; k++) { const t = k / 6.6; box([lx, mix(ly - 0.42, ly, t), mix(F, 2.0, t)], [0.54 - 0.18 * t, 0.085, 0.024], M.GALV, { line: 0.4 }) } box([lx, ly, 2.02], [0.42, 0.24, 0.03], M.YELLOW, { line: 0.5 }) }
box([-3.75, 3.4, 0.6], [1.22, 0.1, 1.16], M.PLY, { yaw: 0, u: [1, 0, 0], v: unit([0, 1, 0.18]), line: 0.6 }); box([-3.65, 3.28, 0.56], [1.22, 0.022, 1.08], M.PLY, { u: [1, 0, 0], v: unit([0, 1, 0.2]), line: 0.6 })
tube([-1.35, 3.0, F], [-1.35, 3.0, 0.05], 0.17, M.ORANGE, { line: 0.4 }); tube([-1.35, 3.0, 0.05], [-1.35, 3.0, 0.2], 0.1, M.ORANGE, { line: 0.4 }); tube([-1.35, 3.0, 0.2], [-1.35, 3.0, 0.23], 0.17, M.ORANGE, { line: 0.4 })
cable([[-3.1, -1.2, 3.24], [-3.1, -1.2, 2.55]], 0.006, M.BLACK); ball([-3.1, -1.2, 2.5], [0.04, 0.04, 0.05], M.GLOW, { line: 0.5 })
cable([[-2.3, 2.0, 3.1], [-2.3, 2.0, 2.4]], 0.006, M.BLACK); ball([-2.3, 2.0, 2.35], [0.04, 0.04, 0.05], M.GLOW, { line: 0.5 })

// The painting on the back wall: arches, stairs and columns, in the colours of the one in LBS's office. Metres from
// the lower left corner of the wall. The same shapes are drawn as lines.
const MURAL = { x: -5.55, w: 6.15, h: 3.08, shapes: [] }
{
  const paint = (fill, points, drawn = 0.4) => MURAL.shapes.push({ fill, points, drawn })
  const C = { teal: '#23424e', deep: '#15262b', red: '#96392a', clay: '#b2603f', sky: '#93b4b8', pale: '#bdb6a4', ink: '#11171a', sand: '#b08a62' }
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
  const arch = (x, w, y0, top) => { const r = w / 2, p = [[x, y0]]; for (let i = 0; i <= 26; i++) { const a = Math.PI - (i / 26) * Math.PI; p.push([x + r + Math.cos(a) * r, top - r + Math.sin(a) * r]) } p.push([x + w, y0]); return p }
  const stairs = (x, y, step, n, dir, y0) => { const p = [[x, y0], [x, y]]; for (let i = 0; i < n; i++) { p.push([x + dir * step * (i + 1), y + step * i]); p.push([x + dir * step * (i + 1), y + step * (i + 1)]) } p.push([x + dir * step * n, y0]); return p }
  paint(C.teal, rect(0, 0, 6.15, 3.08), 0)
  paint(C.deep, rect(0, 0, 6.15, 0.42), 0.3)
  paint(C.red, rect(0.12, 0.42, 0.34, 2.66)); paint(C.clay, rect(0.46, 0.42, 0.1, 2.66), 0)
  paint(C.deep, arch(0.72, 1.24, 0.42, 2.62)); paint(C.red, arch(0.82, 1.04, 0.42, 2.52)); paint(C.sky, arch(0.98, 0.72, 0.42, 2.34)); paint(C.clay, stairs(0.98, 0.72, 0.144, 5, 1, 0.42)); paint(C.deep, arch(1.2, 0.3, 0.42, 0.86), 0.3)
  paint(C.pale, rect(2.12, 0.42, 0.16, 2.66)); paint(C.clay, rect(2.28, 1.72, 1.02, 1.36)); paint(C.sand, arch(2.42, 0.74, 1.72, 2.82)); paint(C.deep, arch(2.54, 0.5, 1.72, 2.68)); paint(C.sky, arch(2.54, 0.36, 1.72, 2.62), 0)
  paint(C.deep, rect(2.28, 1.6, 1.02, 0.12)); paint(C.sky, arch(2.36, 0.4, 0.42, 1.46)); paint(C.sky, arch(2.84, 0.4, 0.42, 1.46)); paint(C.red, stairs(3.24, 0.5, 0.1, 6, -1, 0.42))
  paint(C.red, rect(3.3, 0.42, 0.14, 2.66)); paint(C.ink, arch(3.6, 1.36, 0.42, 2.86)); paint(C.sky, arch(3.7, 1.16, 0.42, 2.76)); paint(C.clay, arch(3.7, 0.72, 0.42, 1.98)); paint(C.deep, arch(3.82, 0.48, 0.42, 1.84)); paint(C.red, stairs(4.86, 0.62, 0.13, 6, -1, 0.42))
  const sun = []; for (let i = 0; i < 40; i++) sun.push([4.5 + Math.cos(i / 40 * 6.2832) * 0.17, 2.28 + Math.sin(i / 40 * 6.2832) * 0.17]); paint(C.clay, sun)
  paint(C.pale, rect(5.08, 0.42, 0.14, 2.66)); paint(C.red, arch(5.34, 0.7, 0.42, 2.3)); paint(C.sand, arch(5.44, 0.5, 0.42, 2.18)); paint(C.deep, arch(5.5, 0.38, 0.42, 2.08))
}
inGroup('mural', 'out')
for (const s of MURAL.shapes) if (s.drawn) for (let i = 0; i < s.points.length; i++) { const p = s.points[i], q = s.points[(i + 1) % s.points.length]; line([MURAL.x + p[0], 4.383, F + p[1]], [MURAL.x + q[0], 4.383, F + q[1]], s.drawn, 0.6 + rand(0, 0.2)) }

// The draughtsman's lines: sizes, centre lines and the lines of the grid -------------------------------------------
const SIZES = []
{
  const size = (p, q, tick, marks = []) => { SIZES.push([p, q]); for (const t of [0, ...marks, 1]) { const e = p.map((v, i) => mix(v, q[i], t)); SIZES.push([sub(e, tick), add(e, tick)]) } }
  const reach = (p, q) => SIZES.push([p, q])
  const dashed = (p, q, n) => { for (let i = 0; i < n; i++) { const a = i / n; SIZES.push([mix3(p, q, a), mix3(p, q, a + 0.62 / n)]); SIZES.push([mix3(p, q, a + 0.78 / n), mix3(p, q, a + 0.83 / n)]) } }
  const y = -0.1
  size([WX0, y, 2.62], [WX1, y, 2.62], [0.035, 0, 0.035], [0.5]); reach([WX0, y, 2.5], [WX0, y, 2.7]); reach([WX1, y, 2.5], [WX1, y, 2.7])
  size([1.17, y, 1.54], [2.93, y, 1.54], [0.03, 0, 0.03], [0.21, 0.385, 0.6, 0.77]); for (const x of [1.17, 2.93]) reach([x, y, 1.48], [x, y, 1.7])
  size([0.86, y, LZ - LH], [0.86, y, LZ + LH], [0.03, 0, 0.03]); reach([0.8, y, LZ - LH], [1.06, y, LZ - LH]); reach([0.8, y, LZ + LH], [1.06, y, LZ + LH])
  dashed([2.05, y, 1.12], [2.05, y, 2.86], 9); dashed([-5.4, GY - 0.06, 1.42], [0.5, GY - 0.06, 1.42], 22)
  size([DX0, DY0 - 0.12, F], [DX0 + 0.455 * 6, DY0 - 0.12, F], [0.03, 0.03, 0], [1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6]); size([DX0 - 0.2, DY0, F], [DX0 - 0.2, DY0, DT], [0.03, 0, 0.03]); reach([DX0 - 0.26, DY0, DT], [DX0 - 0.07, DY0, DT])
  size([-5.53, GY - 0.06, 2.58], [0.58, GY - 0.06, 2.58], [0.035, 0, 0.035], [1.17 / 6.11, 2.34 / 6.11, 3.51 / 6.11, 4.61 / 6.11])
  size([-5.2, 0.6, F], [-5.2, 0.6, 0.52], [0.03, 0, 0.03])
}
function mix3(a, b, t) { return a.map((v, i) => mix(v, b[i], t)) }

// Lamps: place; r = a ball, line = half its length as a vector; aim and narrow = a cone. "site" lamps burn only while the frame is open
const WARM = [1, 0.76, 0.52], SOFTW = [1, 0.84, 0.67]
const LAMPS = [
  ...DOWN.map((x) => ({ at: [x, -0.62, H - 0.03], r: 0.03, aim: unit([0, 0.40, -1]), narrow: [0.70, 0.93], c: WARM, k: 5.2 })),
  ...[0.4, 2.2, 4.0].map((x) => ({ at: [x, -1.75, H - 0.03], r: 0.03, aim: [0, 0.12, -1], narrow: [0.80, 0.97], c: WARM, k: 3.6 })),
  { at: [-2.3, 2.74, 2.04], line: [1.12, 0, 0], c: SOFTW, k: 3.4 },
  { at: [-3.1, -1.25, 2.485], line: [0, 1.6, 0], c: SOFTW, k: 2.6 },
  { at: [-2.4, 4.0, 3.02], line: [2.9, 0, 0], c: WARM, k: 1.75 }, // washes the painting
  { at: [0.3, 2.6, 3.0], line: [0, 1.4, 0], c: WARM, k: 1.7 },
  { at: [-0.42, 3.72, 0.84], r: 0.08, c: WARM, k: 0.7 },
  ...DOWN.map((x, i) => ({ at: [x + 0.02, -0.62, 2.44 - (i % 2) * 0.12], r: 0.03, c: WARM, k: 0.55, site: true })),
  { at: [-3.1, -1.2, 2.5], r: 0.04, c: WARM, k: 1.3, site: true }, { at: [-2.3, 2.0, 2.35], r: 0.04, c: WARM, k: 1.9, site: true },
]
// Where the visitor stands: one view for wide windows, one for tall ones. lens = half the picture, across and up, at a
// distance of 1; shift moves the picture without tilting the walls.
const VIEWS = {
  // at the desk: the contact section
  desk: { eye: [4.5, -3.5, 1.5], ahead: [-0.8, 1, 0], lens: [0.56, 0.2931], shift: [-0.22, -0.012], size: [2560, 1340], focus: 4.2 },
  'desk-tall': { eye: [3.9, -4.3, 1.5], ahead: [-0.5, 1, 0], lens: [0.4, 0.36], shift: [-0.075, -0.035], size: [1200, 1080], focus: 4.5 },
  wide: { eye: [0.0, -5.7, 1.58], ahead: [0, 1, 0], lens: [0.62, 0.34875], shift: [0.02, -0.055], size: [2560, 1440], focus: 5.4 },
  tall: { eye: [1.55, -6.6, 1.6], ahead: [0, 1, 0], lens: [0.36, 0.54], shift: [0.02, -0.155], size: [1200, 1800], focus: 6.4 },
}
// The contact section has words on the left wall: the lamp and the plant in front of it are left out there, and the
// roses stand further along the desk, below the letters.
const AWAY = ['skin light room', 'skin plant far', 'skin roses']
PRIMS.push(...PRIMS.filter((p) => p.group === 'skin roses').map((p) => ({ ...p, c: [p.c[0] + 1.75, p.c[1], p.c[2]], group: 'contact roses' })))
const shown = (state) => (g) => {
  if (state === 'day' || state === 'dim') return !g.startsWith('frame') && !AWAY.includes(g)
  return !g.startsWith(state === 'frame' ? 'skin' : 'frame') && !g.startsWith('contact')
}
