// The plot of the enquiry and what can stand on it, in metres. ../house/model.js is loaded first: it brings the pieces
// (boxes, tubes, balls, leaves), the furniture and the first of the buildings, the house itself.
// x runs to the right, y to the back, z up. Every building stands around the middle, inside about 14 by 10 metres.
Object.assign(M, { WATER: 50, EARTH: 51, CONCRETE: 52, LIME: 53, WHITE: 54, NAVY: 55, BLACK: 56, PAVE: 57, CANVAS: 58, PINK: 59, GREEN: 60, SAND: 61, PIPE: 62, FORM: 63 })
const HOME_LAMPS = LAMPS.splice(0)
for (const p of PRIMS) p.group = p.group.startsWith('palm') || (p.group === 'roof' && Math.max(p.c[0], p.type === CYL ? p.h[0] : -99) > -1.7) ? 'gone' : 'home'
const none = { line: 0 }
const S = (x0, x1, y0, y1, z0, z1, mat, o = {}) => slab(x0, x1, y0, y1, z0, z1, mat, { ...none, ...o })
const B = (c, size, mat, o = {}) => box(c, size, mat, { ...none, ...o })
const C = (c, size, r, mat, o = {}) => soft(c, size, r, mat, { ...none, ...o })
const T = (a, b, r, mat, o = {}) => tube(a, b, r, mat, { ...none, ...o })
const O = (c, r, mat, o = {}) => ball(c, r, mat, { ...none, ...o })
const PLANS = {} // the lime lines each building starts from: runs of points on the ground

// Ground, wall, trees ---------------------------------------------------------------------------------------
inGroup('ground')
S(-90, 70, -60, 110, -1, 0, M.EARTH)
const limeLine = (a, b, w = 0.09) => { const d = sub(b, a), l = len(d); B([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.004], [l + w, w, 0.012], M.LIME, { yaw: (Math.atan2(d[1], d[0]) * 180) / Math.PI }) }
const X0 = -8.6, X1 = 8.8, Y0 = -8.4, Y1 = 6.6
for (const [a, b] of [[[X0, Y0], [X1, Y0]], [[X1, Y0], [X1, Y1]], [[X1, Y1], [X0, Y1]], [[X0, Y1], [X0, Y0]]]) {
  limeLine([...a, 0], [...b, 0]); T([...a, 0.42], [...b, 0.42], 0.018, M.LIME)
}
for (const [x, y] of [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]]) for (const [a, b] of [[0, 0], [x < 0 ? -0.7 : 0.7, 0], [0, y < 0 ? -0.7 : 0.7]]) B([x + a, y + b, 0.28], [0.09, 0.09, 0.58], M.TEAK)
for (const [x, y] of [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]]) { const s = x < 0 ? -0.7 : 0.7, t = y < 0 ? -0.7 : 0.7; B([x + s / 2, y, 0.46], [0.86, 0.03, 0.11], M.TEAK); B([x, y + t / 2, 0.46], [0.03, 0.86, 0.11], M.TEAK) }
function boundary(x0, x1, y0, y1) { S(x0, x1, y0, y1, 0, 1.25, M.LATERITE); S(x0 - 0.05, x1 + 0.05, y0 - 0.05, y1 + 0.05, 1.25, 1.34, M.PLINTH) }
boundary(-7, 13.6, 10.4, 10.64); boundary(13.4, 13.64, -5, 10.4)
for (const [x, y] of [[-7, 10.52], [13.52, 10.52], [13.52, -5]]) { S(x - 0.24, x + 0.24, y - 0.24, y + 0.24, 0, 1.6, M.PLASTER); S(x - 0.3, x + 0.3, y - 0.3, y + 0.3, 1.6, 1.7, M.PLINTH) }
function shrub(x, y, s, n = 46) { for (let i = 0; i < n; i++) { const a = i * 2.4, t = rand(0.35, 1.7), r = rand(0, 0.35) * s; leaf([x + Math.cos(a) * r, y + Math.sin(a) * r, 0.02], unit([Math.cos(a), Math.sin(a), t]), [0, 0, 1], s * rand(0.6, 1), s * 0.17, null, M.LEAF, rand(-0.35, 0.2)) } }
for (const [x, y, s] of [[-5.6, 9.7, 0.8], [-3.2, 9.8, 0.7], [1.2, 9.7, 0.9], [2.4, 9.9, 0.6], [6.8, 9.6, 0.9], [12.6, 8.8, 1], [12.7, 6.7, 0.7], [12.6, 1.2, 0.9], [12.8, -3.4, 0.8]]) shrub(x, y, s)
palm(11.2, 8.6, 5.4, 'ground', [0.8, 0.4]); palm(11.6, 2.4, 4.3, 'ground', [0.6, -0.5]); palm(4.6, 12.4, 5.2, 'ground', [-0.6, 0.3]); palm(-3.4, 13.2, 4.4, 'ground', [-0.7, 0.2])
palm(15.6, 5.5, 5.6, 'ground', [0.6, 0.4]); palm(9.4, 14.2, 6, 'ground', [0.5, 0.4])
palm(1.2, 15.6, 5.4, 'ground', [0.5, 0.4]); palm(13.6, 12.6, 5, 'ground', [0.7, 0.1])
for (let i = 0; i < 46; i++) { const t = i / 45; shrub(-6.5 + t * 27 + rand(-0.5, 0.5), 11.5 + rand(0, 1) ** 1.6 * 5, rand(0.8, 1.7), 30) }
for (let i = 0; i < 12; i++) shrub(14.6 + rand(0, 2), -4 + i * 1.2, rand(0.9, 1.5), 30)

// The home -----------------------------------------------------------------------------------------------------
PLANS.home = [
  [[0.4, -3.4], [6.4, -3.4], [6.4, 4.2], [0.4, 4.2], [0.4, -3.4]], [[-6.8, -1.2], [-2.8, -1.2], [-2.8, 4.2], [-6.8, 4.2], [-6.8, -1.2]], [[-2.8, 3.8], [0.4, 3.8]], [[-2.8, -1.4], [0.4, -1.4]],
  [[4.05, 1], [6.2, 1]], [[-6.6, 2.4], [-3, 2.4]], [[0.1, -5], [6.7, -5], [6.7, -3.4]], [[0.1, -5], [0.1, -3.4]],
]

// The office: a glazed ground floor and an open floor of desks above --------------------------------------------
inGroup('office')
const glass = (a, b, at, along, z0, z1, panes, frame = M.BLACK) => {
  const put = (p, w, z, h, t, mat) => (along ? B([at, p, z], [t, w, h], mat) : B([p, at, z], [w, t, h], mat))
  for (let i = 0; i <= panes; i++) put(mix(a, b, i / panes), 0.055, (z0 + z1) / 2, z1 - z0, 0.08, frame)
  for (const z of [z0 + 0.03, z1 - 0.03]) put((a + b) / 2, b - a, z, 0.06, 0.08, frame)
  put((a + b) / 2, b - a, (z0 + z1) / 2, z1 - z0, 0.014, M.GLASS)
}
const swivel = (x, y, z, yaw, cloth) => {
  const { u } = turn(yaw), back = [x - u[0] * 0.24, y - u[1] * 0.24]
  C([x, y, z + 0.47], [0.48, 0.48, 0.09], 0.04, cloth, { yaw }); C([...back, z + 0.8], [0.07, 0.44, 0.56], 0.03, cloth, { yaw })
  T([x, y, z + 0.06], [x, y, z + 0.44], 0.03, M.BLACK); for (let i = 0; i < 5; i++) { const a = i * 1.2566; T([x, y, z + 0.07], [x + Math.cos(a) * 0.27, y + Math.sin(a) * 0.27, z + 0.05], 0.02, M.BLACK) }
}
{
  const f1 = 0.3, f2 = 3.75
  S(-7.1, 7.1, -4.8, 4.5, 0, f1, M.PLINTH); S(-2.4, 1.2, -5.2, -4.8, 0, 0.15, M.PLINTH)
  for (const x of [-6.4, -2.15, 2.15, 6.4]) for (const y of [-3.75, 3.75]) S(x - 0.17, x + 0.17, y - 0.17, y + 0.17, f1, 3.5, M.CONCRETE)
  S(-6.9, 6.9, -4.4, 4.2, 3.45, f2, M.WHITE); S(-6.7, 6.7, -4.2, 4.0, f2, f2 + 0.012, M.DECK)
  glass(-6.4, 6.4, -3.6, false, f1, 3.45, 9); glass(-3.6, 3.7, -6.3, true, f1, 3.45, 5)
  S(-6.3, 6.4, 3.62, 3.8, f1, 3.45, M.CLAY); S(6.25, 6.42, -3.6, 3.7, f1, 3.45, M.PLASTER)
  C([-0.8, -0.6, f1 + 0.55], [3.2, 0.8, 1.05], 0.05, M.CARVED); S(-2.5, 0.9, -1.05, -0.15, f1 + 1.08, f1 + 1.14, M.WHITE)
  C([-4.6, -1.2, f1 + 0.25], [2, 0.85, 0.42], 0.1, M.NAVY); C([-4.6, -0.85, f1 + 0.55], [2, 0.25, 0.5], 0.1, M.NAVY); C([4.3, -1.4, f1 + 0.25], [2.2, 0.85, 0.42], 0.1, M.PLUM); C([4.3, -1.05, f1 + 0.55], [2.2, 0.25, 0.5], 0.1, M.PLUM)
  for (const x of [-4.6, -0.8, 4.3]) O([x, -1.2, 2.7], [0.2, 0.2, 0.2], M.GLOW)
  // the open floor
  S(-6.7, 6.7, 3.85, 4.0, f2, f2 + 2.7, M.WHITE); S(6.55, 6.7, -1.2, 3.85, f2, f2 + 2.7, M.WHITE)
  for (const [x, m] of [[-5.6, M.PINK], [-0.9, M.TEAK], [0.4, M.TEAK], [4.3, M.GREEN]]) S(x - 0.62, x + 0.62, 3.8, 3.86, f2 + 0.1, f2 + 2.5, m)
  glass(-6.7, 6.7, -4.1, false, f2, f2 + 1.05, 8); glass(-4.1, 3.9, -6.65, true, f2, f2 + 1.05, 5); glass(-4.1, -1.2, 6.62, true, f2, f2 + 1.05, 2)
  glass(-6.6, -2.7, 0.75, false, f2, f2 + 2.4, 3); glass(0.75, 3.8, -2.7, true, f2, f2 + 2.4, 3) // meeting room
  S(-6.6, -2.65, 0.7, 0.8, f2 + 2.4, f2 + 2.5, M.BLACK); S(-2.75, -2.65, 0.7, 3.85, f2 + 2.4, f2 + 2.5, M.BLACK)
  C([-4.7, 2.3, f2 + 0.74], [2.5, 1.05, 0.06], 0.03, M.TEAK); for (const x of [-5.4, -4]) S(x - 0.05, x + 0.05, 1.95, 2.65, f2, f2 + 0.72, M.BLACK)
  for (const x of [-5.5, -4.7, -3.9]) { swivel(x, 1.45, f2, 90, M.CLAY === 4 ? M.PLUM : M.PLUM); swivel(x, 3.15, f2, -90, M.PLUM) }
  for (const [cx, cy] of [[-3.9, -1.9], [0.7, -1.9], [0.7, 1.5], [4.6, 1.2]]) { // islands of desks
    const n = cx > 4 ? 2 : 3, w = 1.25
    B([cx, cy, f2 + 0.73], [n * w, 1.5, 0.05], M.WHITE); B([cx, cy, f2 + 0.98], [n * w - 0.1, 0.03, 0.42], M.CLAY)
    for (const s of [-1, 1]) S(cx + (s * n * w) / 2 - 0.03 - (s > 0 ? 0.04 : 0), cx + (s * n * w) / 2 + (s < 0 ? 0.06 : 0.02), cy - 0.72, cy + 0.72, f2, f2 + 0.71, M.BLACK)
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = cx + (i - (n - 1) / 2) * w; B([x, cy + s * 0.24, f2 + 1.02], [0.62, 0.03, 0.36], M.BLACK); B([x, cy + s * 0.24, f2 + 0.8], [0.05, 0.05, 0.12], M.BLACK); B([x, cy + s * 0.52, f2 + 0.765], [0.42, 0.13, 0.015], M.PIPE); swivel(x + 0.05, cy + s * 1.12, f2, s > 0 ? -90 + rand(-22, 22) : 90 + rand(-22, 22), M.NAVY) }
  }
  C([4.9, -2.9, f2 + 0.24], [2.2, 0.8, 0.4], 0.1, M.PLUM); C([4.9, -3.22, f2 + 0.5], [2.2, 0.22, 0.46], 0.09, M.PLUM); T([4.9, -1.9, f2], [4.9, -1.9, f2 + 0.36], 0.34, M.TEAK)
  for (const [x, y] of [[6.1, -0.7], [-2.2, 3.4], [2.9, 3.4]]) { T([x, y, f2], [x, y, f2 + 0.45], 0.2, M.POT); for (let i = 0; i < 26; i++) { const a = i * 2.4, t = rand(0.6, 2.4); leaf([x, y, f2 + 0.45], unit([Math.cos(a), Math.sin(a), t]), [0, 0, 1], rand(0.5, 0.95), 0.15, null, M.LEAF, rand(-0.25, 0.2)) } }
}
PLANS.office = [[[-6.4, -3.75], [6.4, -3.75], [6.4, 3.75], [-6.4, 3.75], [-6.4, -3.75]], [[-2.15, -3.75], [-2.15, 3.75]], [[2.15, -3.75], [2.15, 3.75]], [[-7.1, -4.8], [7.1, -4.8], [7.1, 4.5], [-7.1, 4.5], [-7.1, -4.8]], [[-6.4, 0], [6.4, 0]]]

// The hotel: three floors of rooms with balconies, a terrace and a pool -------------------------------------------
inGroup('hotel')
{
  const h = 2.45, y0 = 0.9, y1 = 4.6, x0 = -6.6, bays = 5, w = 2.05, x1 = x0 + bays * w
  S(-7.1, 7.4, -5.2, 5, 0, 0.3, M.PLINTH); S(-7.0, 7.3, -5.1, 0.6, 0.3, 0.315, M.PAVE)
  for (let k = 0; k < 3; k++) {
    const z = 0.3 + k * h
    S(x0 - 0.15, x1 + 0.15, y0 - 1.25, y1 + 0.1, z + h - 0.22, z + h, M.WHITE)
    S(x0, x1, y1 - 0.15, y1, z, z + h - 0.22, M.PLASTER); for (const x of [x0, x1]) S(x - 0.1, x + 0.1, y0 - (k ? 1.1 : 0), y1, z, z + h - 0.22, M.PLASTER)
    for (let i = 0; i < bays; i++) {
      const x = x0 + i * w
      if (i) S(x - 0.06, x + 0.06, y0 - (k ? 1.1 : 0), y1, z, z + h - 0.22, M.PLASTER)
      glass(x + 0.08, x + w - 0.08, y0, false, z, z + h - 0.24, 2, M.TEAK)
      S(x + 0.1, x + 0.55, y0 + 0.16, y0 + 0.24, z + 0.05, z + h - 0.26, M.LINEN)
      if (k) { // room, balcony with a slatted screen that stands somewhere else on every one
        C([x + 1.15, y0 + 1.6, z + 0.32], [1.3, 1.7, 0.42], 0.1, M.LINEN); C([x + 1.15, y0 + 1.1, z + 0.5], [1.34, 0.6, 0.12], 0.05, k === 1 ? M.PLUM : M.BLUE); O([x + 1.7, y0 + 2.6, z + 1.3], [0.16, 0.16, 0.16], M.GLOW)
        glass(x + 0.05, x + w - 0.05, y0 - 1.12, false, z, z + 0.95, 1, M.BLACK)
        const s = [0.1, 1.05, 0.5, 1.05, 0.1, 0.6][(i * 2 + k) % 6]; for (let n = 0; n < 9; n++) B([x + s + n * 0.1, y0 - 1.18, z + (h - 0.22) / 2], [0.045, 0.09, h - 0.24], M.TEAK, { tone: rand(-0.1, 0.1) })
      } else O([x + 1, y0 + 1.2, z + 1.8], [0.2, 0.2, 0.2], M.GLOW)
    }
  }
  const top = 0.3 + 3 * h // roof terrace
  S(x0, x1, y1 - 0.12, y1, top, top + 0.5, M.WHITE); S(x0, x0 + 0.12, y0 - 1.1, y1, top, top + 0.5, M.WHITE); S(x1 - 0.12, x1, y0 - 1.1, y1, top, top + 0.5, M.WHITE); glass(x0, x1, y0 - 1.12, false, top, top + 0.95, 5)
  for (const x of [-6, -3.2]) for (const y of [0.4, 4]) S(x - 0.07, x + 0.07, y - 0.07, y + 0.07, top, top + 1.9, M.TEAK)
  for (const y of [0.4, 4]) S(-6.3, -2.9, y - 0.06, y + 0.06, top + 1.9, top + 2.04, M.TEAK); for (let i = 0; i < 13; i++) S(-6.2 + i * 0.262, -6.13 + i * 0.262, 0.1, 4.3, top + 2.04, top + 2.16, M.TEAK)
  C([-4.6, 3.3, top + 0.25], [2, 0.8, 0.42], 0.1, M.LINEN); C([-4.6, 3.62, top + 0.5], [2, 0.24, 0.5], 0.09, M.LINEN); T([-4.6, 2.2, top], [-4.6, 2.2, top + 0.38], 0.4, M.TEAK); S(1.2, 3, 2.4, 4, top, top + 1.1, M.WHITE)
  // pool, deck, chairs
  S(-1.2, 6.6, -4.6, -1.6, 0.3, 0.36, M.WHITE); S(-1.0, 6.4, -4.4, -1.8, 0.33, 0.37, M.WATER)
  S(-6.8, -1.6, -4.9, -0.7, 0.3, 0.37, M.DECK)
  for (const x of [0.2, 2.1, 4.0, 5.6]) { const z = 0.33, y = -0.75; S(x - 0.34, x + 0.34, y - 0.85, y + 0.5, z + 0.2, z + 0.27, M.TEAK); C([x, y - 0.25, z + 0.32], [0.62, 1.2, 0.11], 0.05, M.LINEN); B([x, y + 0.55, z + 0.52], [0.62, 0.7, 0.1], M.LINEN, { u: [1, 0, 0], v: unit([0, 0.8, 0.6]) }); for (const a of [-0.28, 0.28]) for (const b of [-0.75, 0.4]) S(x + a - 0.03, x + a + 0.03, y + b - 0.03, y + b + 0.03, z, z + 0.2, M.TEAK) }
  const shade = (x, y, z, s, mat) => { T([x, y, z], [x, y, z + 2.45], 0.035, M.TEAK); prim(HIP, [x, y, z + 2.05], [s, s, 0.34], mat, { u: [0.035, 0, 0] }) }
  shade(1.15, -0.55, 0.3, 1.05, M.CANVAS); shade(4.8, -0.55, 0.3, 1.05, M.CANVAS)
  for (const [x, y] of [[-5.6, -2], [-3, -2], [-5.6, -4], [-3, -4]]) {
    T([x, y, 1.05], [x, y, 1.1], 0.52, M.TEAK); T([x, y, 0.37], [x, y, 1.05], 0.05, M.BLACK); T([x, y, 0.37], [x, y, 0.4], 0.28, M.BLACK)
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.5, px = x + Math.cos(a) * 0.82, py = y + Math.sin(a) * 0.82, yaw = (a * 180) / Math.PI + 180; C([px, py, 0.82], [0.44, 0.44, 0.08], 0.03, M.PLUM, { yaw }); C([px + Math.cos(a) * 0.21, py + Math.sin(a) * 0.21, 1.08], [0.05, 0.42, 0.42], 0.02, M.TEAK, { yaw }); for (const s of [-0.16, 0.16]) for (const t of [-0.16, 0.16]) T([px + s, py + t, 0.37], [px + s, py + t, 0.8], 0.017, M.TEAK) }
  }
  shade(-4.3, -3, 0.37, 1.35, M.CLAY)
  shrub(6.9, 0.6, 1.1); shrub(5.6, 1.4, 1); frangipani(5.3, 3, 0.3, 4.6, 'hotel'); inGroup('hotel')
}
PLANS.hotel = [[[-6.6, 0.9], [3.65, 0.9], [3.65, 4.6], [-6.6, 4.6], [-6.6, 0.9]], ...[1, 2, 3, 4].map((i) => [[-6.6 + i * 2.05, 0.9], [-6.6 + i * 2.05, 4.6]]), [[-1.2, -4.6], [6.6, -4.6], [6.6, -1.6], [-1.2, -1.6], [-1.2, -4.6]], [[-6.8, -4.9], [-1.6, -4.9], [-1.6, -0.7], [-6.8, -0.7], [-6.8, -4.9]]]

// The hall: arcades around a dome ----------------------------------------------------------------------------------
inGroup('hall')
// a wall with round-headed openings, laid in thin courses; along x or y
function arches(from, to, at, along, z0, z1, count, open, depth, mat = M.WHITE) {
  const bay = (to - from) / count, r = open / 2, spring = z1 - 0.32 - r, put = (a, b, lo, hi, d = depth, m = mat) => (along ? S(at - d / 2, at + d / 2, a, b, lo, hi, m) : S(a, b, at - d / 2, at + d / 2, lo, hi, m))
  for (let i = 0; i <= count; i++) { const c = from + i * bay, a = i ? c - (bay - open) / 2 : c, b = i < count ? c + (bay - open) / 2 : c; put(a, b, z0, spring); put(a - 0.04, b + 0.04, spring - 0.1, spring, depth + 0.08); put(a - 0.05, b + 0.05, z0, z0 + 0.16, depth + 0.1, M.PLINTH) }
  const n = 16; for (let k = 0; k < n; k++) { const lo = spring + (k / n) * r, hi = spring + ((k + 1) / n) * r, half = Math.sqrt(Math.max(0, r * r - ((k + 0.5) / n * r) ** 2)); for (let i = 0; i <= count; i++) { const c = from + i * bay, a = i ? c - bay / 2 + half : c, b = i < count ? c + bay / 2 - half : c; if (b - a > 0.005) put(a, b, lo, hi) } }
  put(from, to, spring + r, z1)
}
{
  const f = 0.55
  for (const [k, z] of [[0.7, 0.18], [0.35, 0.36], [0, f]]) S(-6.7 - k, 6.7 + k, -4.9 - k, 4.9 + k * 0.5, 0, z, M.PLINTH)
  S(-6.7, 6.7, -4.9, 4.9, f, f + 0.012, M.PAVE)
  arches(-6.4, 6.4, -4.5, false, f, 3.9, 7, 1.4, 0.36); arches(-6.4, 6.4, 4.5, false, f, 3.9, 7, 1.4, 0.36)
  arches(-4.5, 4.5, -6.4, true, f, 3.9, 5, 1.4, 0.36); arches(-4.5, 4.5, 6.4, true, f, 3.9, 5, 1.4, 0.36)
  // the roof of the arcade and the hall inside it
  S(-6.75, 6.75, -4.85, 4.85, 3.9, 4.12, M.WHITE); for (const [a, b, c, d] of [[-6.6, 6.6, -4.7, -4.58], [-6.6, 6.6, 4.58, 4.7], [-6.6, -6.48, -4.7, 4.7], [6.48, 6.6, -4.7, 4.7]]) S(a, b, c, d, 4.12, 4.5, M.WHITE)
  S(-4.6, 4.6, -2.95, 3.0, f, 3.9, M.CLAY); for (const x of [-2.9, 0, 2.9]) { S(x - 0.75, x + 0.75, -3.0, -2.93, f, 2.9, M.CARVED); S(x - 0.02, x + 0.02, -3.03, -2.98, f, 2.9, M.BRASS) }
  for (let i = 0; i < 6; i++) O([-5.5 + i * 2.2, -3.75, 3.1], [0.13, 0.13, 0.17], M.GLOW)
  // drum with windows, dome with ribs, lantern
  const R = 3.05, z = 4.12
  T([0, 0, z], [0, 0, z + 0.22], R + 0.32, M.WHITE); T([0, 0, z + 0.22], [0, 0, z + 1.35], R - 0.12, M.BLACK); T([0, 0, z + 1.35], [0, 0, z + 1.6], R + 0.14, M.WHITE)
  const N = 24; for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, yaw = (a * 180) / Math.PI; B([Math.cos(a) * (R - 0.02), Math.sin(a) * (R - 0.02), z + 0.78], [0.26, 0.34, 1.14], M.WHITE, { yaw }) }
  O([0, 0, z + 1.5], [R, R, R * 1.02], M.WHITE)
  for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, p = (t) => [Math.cos(a) * Math.cos(t) * R, Math.sin(a) * Math.cos(t) * R, z + 1.5 + Math.sin(t) * R * 1.02]; for (let k = 0; k < 9; k++) T(p((k / 9) * 1.45), p(((k + 1) / 9) * 1.45), 0.045, M.BRASS) }
  const t = z + 1.5 + R * 1.02; T([0, 0, t - 0.08], [0, 0, t + 0.22], 0.4, M.WHITE); O([0, 0, t + 0.3], [0.3, 0.3, 0.24], M.BRASS); T([0, 0, t + 0.4], [0, 0, t + 1.05], 0.035, M.BRASS); O([0, 0, t + 0.78], [0.1, 0.1, 0.1], M.BRASS)
  for (const [x, y] of [[-5.45, -3.7], [5.45, -3.7], [-5.45, 3.7], [5.45, 3.7]]) { T([x, y, 4.12], [x, y, 4.6], 0.62, M.WHITE); O([x, y, 4.6], [0.6, 0.6, 0.62], M.WHITE); O([x, y, 5.27], [0.09, 0.09, 0.12], M.BRASS) }
}
PLANS.hall = [[[-6.7, -4.9], [6.7, -4.9], [6.7, 4.9], [-6.7, 4.9], [-6.7, -4.9]], [[-4.6, -2.95], [4.6, -2.95], [4.6, 3], [-4.6, 3], [-4.6, -2.95]], Array.from({ length: 49 }, (_, i) => [Math.cos(i / 48 * 6.2832) * 3.05, Math.sin(i / 48 * 6.2832) * 3.05]), [[-6.7, 0], [6.7, 0]], [[0, -4.9], [0, 4.9]]]

// The building site: frame, laterite walls, scaffolding ----------------------------------------------------------------
inGroup('site')
{
  const X = [-6, -2, 2, 6], Y = [-3.4, 0.4, 4], h = 2.8
  S(-6.5, 6.5, -3.9, 4.5, 0, 0.3, M.CONCRETE)
  for (let k = 0; k < 3; k++) {
    const z = 0.3 + k * h, full = k < 2, x1 = full ? 6 : 2
    for (const x of X) for (const y of Y) {
      if (k === 2 && x > 2) { for (const [a, b] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) T([x + a, y + b, z - 0.1], [x + a + rand(-0.03, 0.03), y + b, z + 0.95], 0.018, M.POT); continue }
      S(x - 0.17, x + 0.17, y - 0.17, y + 0.17, z, z + h - 0.24, M.CONCRETE)
      if (k === 2) for (const [a, b] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) T([x + a, y + b, z + h - 0.3], [x + a + rand(-0.03, 0.03), y + b, z + h + 0.8], 0.018, M.POT)
    }
    S(-6.5, x1 + 0.5, -3.9, 4.5, z + h - 0.24, z + h, M.CONCRETE)
    for (const y of Y) S(-6.2, x1 + 0.2, y - 0.13, y + 0.13, z + h - 0.5, z + h - 0.24, M.CONCRETE)
  }
  // laterite walls: finished below, on their way above
  const lay = (x0, x1, y, z, top, along = false) => { let n = 0; for (let t = z; t < top - 0.01; t += 0.2) { const cut = top - t < 0.61 ? (n++) * 0.4 : 0; along ? S(y - 0.1, y + 0.1, x0, x1 - cut, t, t + 0.2, M.LATERITE) : S(x0, x1 - cut, y - 0.1, y + 0.1, t, t + 0.2, M.LATERITE) } }
  const z1 = 0.3, z2 = 3.1
  lay(-5.83, -4.9, -3.4, z1, 2.6); lay(-3.1, -2.17, -3.4, z1, 2.6); lay(-4.9, -3.1, -3.4, z1, 1.2); S(-5.1, -2.9, -3.52, -3.28, 2.3, 2.45, M.CONCRETE); lay(-4.9, -3.1, -3.4, 2.45, 2.6)
  lay(2.17, 5.83, -3.4, z1, 1.9); lay(-3.23, 0.2, 6, z1, 2.6, true); lay(0.6, 3.8, 6, z1, 2.6, true); lay(-3.23, 0.2, -6, z1, 2.6, true); lay(0.6, 3.8, -6, z1, 2.6, true); lay(-5.83, 5.83, 4, z1, 2.6)
  lay(-5.83, -2.17, -3.4, z2, 4.5); lay(-3.23, 0.2, -6, z2, 4.9, true); lay(0.6, 3.8, -6, z2, 4.7, true); lay(-5.83, 1.8, 4, z2, 4.9)
  // timber formwork and its props under the youngest slab
  S(-6.5, 2.5, -3.95, 4.5, 0.3 + 3 * h - 0.3, 0.3 + 3 * h - 0.24, M.FORM); for (let x = -5.2; x < 2; x += 1.3) for (const y of [-2.6, -1.2, 1.6, 2.9]) T([x, y, 5.9], [x, y, 8.4], 0.035, M.BARK)
  S(-6.6, 2.6, -4.0, -3.95, 8.4, 8.82, M.FORM); S(2.5, 2.56, -3.95, 4.5, 8.4, 8.82, M.FORM)
  // scaffolding in front
  for (let i = 0; i < 6; i++) for (const y of [-4.5, -5.4]) T([-6.4 + i * 1.85, y, 0], [-6.4 + i * 1.85, y, 9.4], 0.035, M.PIPE)
  for (const z of [2.1, 4.2, 6.3, 8.4]) { for (const y of [-4.5, -5.4]) for (const d of [0, 1]) T([-6.6, y, z + d], [3.05, y, z + d], 0.028, M.PIPE); for (let i = 0; i < 6; i++) T([-6.4 + i * 1.85, -4.4, z], [-6.4 + i * 1.85, -5.5, z], 0.028, M.PIPE); for (const y of [-4.65, -4.95, -5.25]) S(-6.5 + rand(0, 0.3), 2.95 - rand(0, 0.5), y - 0.13, y + 0.13, z + 0.03, z + 0.08, M.FORM, { tone: rand(-0.1, 0.15) }) }
  for (let i = 0; i < 5; i += 2) for (let k = 0; k < 4; k++) T([-6.4 + (i + (k % 2)) * 1.85, -5.42, k * 2.1 + 0.1], [-6.4 + (i + 1 - (k % 2)) * 1.85, -5.42, k * 2.1 + 2.1], 0.025, M.PIPE)
  for (let k = 0; k < 2; k++) { const a = [3.6 + k * 0.45, -5.3, 0], b = [3.6 + k * 0.45, -4.1, 3.6]; T(a, b, 0.03, M.TEAK); if (k) for (let i = 1; i < 12; i++) { const p = i / 12; T([3.6, mix(-5.3, -4.1, p), 3.6 * p], [4.05, mix(-5.3, -4.1, p), 3.6 * p], 0.02, M.TEAK) } }
  // materials on the ground
  for (let k = 0; k < 5; k++) for (let i = 0; i < 5 - (k > 2 ? k - 2 : 0); i++) for (let j = 0; j < 3; j++) B([5.2 + i * 0.44 + rand(-0.02, 0.02), -6.9 + j * 0.24, 0.1 + k * 0.2], [0.4, 0.21, 0.19], M.LATERITE, { yaw: rand(-3, 3) })
  O([1.2, -7, -0.15], [1.7, 1.15, 0.95], M.SAND); for (let i = 0; i < 9; i++) S(-6 + rand(-0.1, 0.1), -2.6 + rand(-0.1, 0.1), -7.5 + (i % 5) * 0.27, -7.27 + (i % 5) * 0.27, Math.floor(i / 5) * 0.07, Math.floor(i / 5) * 0.07 + 0.06, M.FORM, { tone: rand(-0.12, 0.12) })
}
PLANS.site = [[[-6.5, -3.9], [6.5, -3.9], [6.5, 4.5], [-6.5, 4.5], [-6.5, -3.9]], ...[-6, -2, 2, 6].map((x) => [[x, -3.4], [x, 4]]), ...[-3.4, 0.4, 4].map((y) => [[-6, y], [6, y]])]

// Furniture: a workshop floor, enlarged ------------------------------------------------------------------------------------
inGroup('furniture')
{ // built at its own size around the middle; plot.js enlarges it three times
  const deck = 0.09, at0 = deck
  S(-2.15, 2.15, -1.55, 1.5, 0, deck, M.DECK); S(-2.2, 2.2, -1.6, 1.55, 0, deck - 0.03, M.TEAK)
  const seat = (x, y, yaw, cloth) => { // the armchair of the house, on this floor
    const { u, v } = turn(yaw), at = (a, b, z) => [x + u[0] * a + v[0] * b, y + u[1] * a + v[1] * b, at0 + z]
    for (const s of [-1, 1]) { T(at(0.36, s * 0.34, 0), at(0.3, s * 0.34, 0.6), 0.022, M.TEAK); T(at(-0.4, s * 0.34, 0), at(-0.3, s * 0.34, 0.62), 0.022, M.TEAK); C(at(0, s * 0.34, 0.615), [0.8, 0.07, 0.035], 0.015, M.TEAK, { yaw }); B(at(0, s * 0.3, 0.27), [0.66, 0.03, 0.06], M.TEAK, { yaw }) }
    C(at(0.02, 0, 0.37), [0.66, 0.6, 0.16], 0.06, cloth, { yaw }); const back = unit([-u[0] * 0.26, -u[1] * 0.26, 1]), out = unit(cross(v, back)); B(at(-0.36, 0, 0.66), [0.12, 0.6, 0.62], cloth, { u: out, v })
    for (let i = -3; i <= 3; i++) B(at(-0.44, i * 0.09, 0.66), [0.02, 0.035, 0.66], M.TEAK, { u: out, v })
  }
  slab(-1.35, 0.75, -1.2, 0.35, at0, at0 + 0.014, M.RUG, none)
  seat(-0.95, -0.35, -18, M.PLUM); seat(0.45, -0.75, 128, M.LINEN)
  B([-0.2, -0.42, at0 + 0.2], [0.62, 0.62, 0.28], M.CARVED, { yaw: 12 }); B([-0.2, -0.42, at0 + 0.36], [0.7, 0.7, 0.035], M.TEAK, { yaw: 12 }); O([-0.28, -0.36, at0 + 0.44], [0.075, 0.075, 0.065], M.BLUE)
  for (let i = 0; i < 20; i++) { const x = -1.95 + i * 0.099; B([x, 1.2, at0 + 1.0], [0.038, 0.1, 2.0], M.TEAK, { tone: rand(-0.12, 0.12) }); if (i < 19) for (const [a, b] of [[[0.05, 0.75], [1.35, 1.95]], [[0.4, 1.25]], [[0.05, 0.3], [0.95, 1.7]], [[0.6, 1.5]], [[0.05, 1.0], [1.65, 1.95]]][(i * 7 + 3) % 5]) B([x + 0.0495, 1.2, at0 + (a + b) / 2], [0.058, 0.055, b - a], M.TEAK, { tone: rand(-0.2, 0.1) }) }
  B([-1.0, 1.2, at0 + 2.03], [2.0, 0.13, 0.06], M.TEAK); T([-0.9, 1.08, at0 + 1.35], [-0.9, 1.05, at0 + 1.35], 0.36, M.TEAK); T([-0.9, 1.05, at0 + 1.35], [-0.9, 1.035, at0 + 1.35], 0.3, M.GLOW)
  // carved sideboard and a shelf
  B([1.1, 1.15, at0 + 0.45], [1.5, 0.44, 0.66], M.CARVED); B([1.1, 1.15, at0 + 0.8], [1.56, 0.48, 0.04], M.TEAK); for (const x of [0.45, 1.75]) B([x, 1.15, at0 + 0.06], [0.06, 0.4, 0.12], M.TEAK)
  O([0.65, 1.12, at0 + 0.95], [0.1, 0.1, 0.14], M.POT); O([1.55, 1.12, at0 + 0.92], [0.13, 0.13, 0.1], M.BRASS); for (let i = 0; i < 9; i++) leaf([0.65, 1.12, at0 + 1.06], unit([Math.cos(i * 2.4), Math.sin(i * 2.4), rand(1, 3)]), [0, 0, 1], rand(0.25, 0.45), 0.07, null, M.LEAF, rand(-0.2, 0.2))
  // a stool in the making: bench, boards
  B([1.45, -0.95, at0 + 0.5], [1.1, 0.42, 0.06], M.FORM); for (const s of [-1, 1]) for (const t of [-1, 1]) T([1.45 + s * 0.42, -0.95 + t * 0.2, at0], [1.45 + s * 0.36, -0.95 + t * 0.12, at0 + 0.48], 0.022, M.FORM)
  T([1.25, -0.95, at0 + 0.53], [1.25, -0.95, at0 + 0.57], 0.17, M.TEAK); for (let i = 0; i < 3; i++) B([1.62, -1.02 + i * 0.09, at0 + 0.55 + i * 0.012], [0.5, 0.075, 0.025], M.TEAK, { yaw: 8 - i * 6, tone: 0.1 })
  for (let i = 0; i < 6; i++) B([1.98, -0.1 + (i % 3) * 0.13, at0 + 0.03 + Math.floor(i / 3) * 0.05], [0.2, 0.11, 0.04], M.TEAK, { u: [0, 1, 0], v: [-1, 0, 0] })
}
PLANS.furniture = [[[-2.2, -1.6], [2.2, -1.6], [2.2, 1.55], [-2.2, 1.55], [-2.2, -1.6]], [[-1.95, 1.2], [0, 1.2]], [[-1.35, -1.2], [0.75, -1.2], [0.75, 0.35], [-1.35, 0.35], [-1.35, -1.2]], [[0.35, 0.93], [1.85, 0.93], [1.85, 1.37], [0.35, 1.37], [0.35, 0.93]]].map((run) => run.map((p) => p.map((v) => v * 3)))
// Nothing decided yet: only lines
{ // a floor plan with nothing on it yet: walls, and the swing of each door
  const door = (x, y, from, to, r) => [[x, y], ...Array.from({ length: 13 }, (_, i) => { const a = ((from + ((to - from) * i) / 12) * Math.PI) / 180; return [x + Math.cos(a) * r, y + Math.sin(a) * r] })]
  PLANS.open = [
    [[1.2, -4], [6, -4], [6, 4], [-6, 4], [-6, -4], [-0.5, -4]], door(-0.5, -4, 90, 0, 1.7),
    [[-6, 0.2], [-3.4, 0.2]], [[-1.9, 0.2], [-1.4, 0.2], [-1.4, 4]], door(-3.4, 0.2, 90, 0, 1.5),
    [[6, 0.9], [3.6, 0.9]], [[2.1, 0.9], [1.7, 0.9], [1.7, 4]], door(3.6, 0.9, 90, 180, 1.5),
    [[-1.1, -4.7], [1.8, -4.7]],
  ]
}
