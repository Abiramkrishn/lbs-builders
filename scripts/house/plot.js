// The plot: what stands where at moment f, from 0 to 153.
//   0-27    Visualise: the house is drawn
//   27-62   Design: the roof lifts off, rooms and furniture are drawn, floors get their materials
//   62-120  Build on site: walls rise course by course, the interior is fitted, the view goes in and across the room
//   120-153 Support: back outside, evening, the lights on
// The moments that become pictures. Where the view travels fast they lie closer together.
const PICTURES = [[0, 21, 1.5], [21, 27, 2], [27, 46, 1], [46, 61, 1.5], [61, 97, 1], [97, 109, 0.5], [109, 123, 1], [123, 136, 0.5], [136, 147, 1], [147, 153, 1.2]]
  .flatMap(([from, to, step]) => Array.from({ length: Math.round((to - from) / step) }, (_, i) => from + i * step)).concat(153)
const out3 = (t) => 1 - (1 - clamp(t)) ** 3
const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10) }

const COMES = { // when each group arrives: first picture, how many it takes, how far it comes down
  beams: [69, 4, 1.2], glass: [80, 5, 0.9], louvres: [82, 5, 0.9], 'screen rails': [80, 3, 1],
  kitchen: [81, 4, 1.3], bath: [82, 4, 1.3], rug: [83, 3, 0.3], bed: [83.5, 4, 1.3], dining: [85, 4, 1.3], bench: [85, 4, 1], art: [86.5, 3, 0.6],
  sofa: [86, 4.5, 1.3], 'low table': [88, 4, 1.3], chairs: [89, 4, 1.3], 'round light': [89, 3.5, 0.6], pendants: [89, 4, 1], lamp: [90, 4, 1], pots: [88, 4, 0.8], 'plant in': [91, 4, 0.8],
}
for (let i = 0; i < SLATS; i++) COMES['slat ' + i] = [81 + i * 0.36, 3, 1.4]
const RISES = { posts: [62, 9], 'wall b': [63, 16], 'wall a back': [64, 15], 'wall a right': [66, 15], 'wall a left': [68, 12], 'wall link': [66, 10], 'wall in': [71, 11] }
const GROWS = { 'tree court': [79, 15, [-1.3, 0.35, 0.3]], 'tree front': [82, 14, [-0.95, -3.35, 0]] }

const VIEWS = [ // picture, looking at, direction, height in degrees, distance, half width of the lens
  [0, [-0.35, 0.3, 2.7], -119, 16, 39.5, 0.262],
  [27, [-0.35, 0.3, 2.7], -117, 17, 39.5, 0.262],
  [47, [-0.3, -1.1, 0.7], -108, 53, 36, 0.262],
  [62, [-0.3, -1.1, 0.7], -106, 51, 35.5, 0.262],
  [92, [-0.1, -0.7, 1.2], -115, 41, 35, 0.262],
  [112, [3.05, 0.9, 1.78], -79.5, 1.6, 4.95, 0.68],
  [120, [2.72, 0.9, 1.74], -84, 1.6, 4.6, 0.68],
  [147, [-0.35, 0.3, 2.7], -121, 13, 39.5, 0.262],
  [153, [-0.35, 0.3, 2.7], -121.5, 13, 39.5, 0.262],
]
function camera(f) {
  const i = Math.max(1, VIEWS.findIndex(([n]) => n >= f)), [A, B] = [VIEWS[i - 1], VIEWS[i]], t = smooth((f - A[0]) / (B[0] - A[0]))
  const inward = B[4] < A[4] / 3, outward = A[4] < B[4] / 3 // the way in goes down first and then forward, under the eaves
  const near = inward ? t ** 1.25 : outward ? 1 - (1 - t) ** 1.25 : t, low = inward ? 1 - (1 - t) ** 2.1 : outward ? t ** 2.1 : t
  const at = A[1].map((v, k) => mix(v, B[1][k], inward ? 1 - (1 - t) ** 1.6 : outward ? t ** 1.6 : t))
  const a = (mix(A[2], B[2], inward ? 1 - (1 - t) ** 1.5 : outward ? t ** 1.5 : t) * Math.PI) / 180, e = (mix(A[3], B[3], low) * Math.PI) / 180
  const far = Math.exp(mix(Math.log(A[4]), Math.log(B[4]), near)), lens = Math.exp(mix(Math.log(A[5]), Math.log(B[5]), inward ? t ** 1.6 : outward ? 1 - (1 - t) ** 1.6 : t))
  return { at, far, lens, eye: add(at, [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)].map((v) => v * far)) }
}
const inside = (f) => span(f, 100, 111) * (1 - span(f, 123, 135))
const evening = (f) => span(f, 124, 147)
function state(f) {
  const drawing = f < 100
  return {
    ...camera(f),
    // the finished pieces: null if not there yet
    real(g) {
      if (g === 'sizes') return null
      if (g === 'plinth' || g === 'floor') return f > 46 ? { made: f >= 60 ? 9 : span(f, 46, 60) * 1.25 } : null
      if (g.startsWith('palm')) return f > 108 ? {} : null // they grow while the visitor is inside
      if (g === 'roof') return f > 95 ? { off: [0, 0, 9 * (1 - smooth((f - 95) / 12)) ** 1.2] } : null
      if (COMES[g]) { const [at, long, far] = COMES[g], t = (f - at) / long; return t > 0 ? { off: [0, 0, far * (1 - out3(t))], seen: clamp(t * 2.4) } : null }
      if (RISES[g]) { const [at, long] = RISES[g], t = (f - at) / long; return t > 0 ? { rise: clamp(t) } : null }
      if (GROWS[g]) { const [at, long, pivot] = GROWS[g], t = (f - at) / long; return t > 0 ? { scale: mix(0.12, 1, out3(t)), pivot, seen: clamp(t * 5) } : null }
      throw new Error('No plot for ' + g)
    },
    // the drawing: how strong the lines of a group are, how much of them is drawn, below which height they are gone
    ink(g, phase) {
      if (!drawing) return null
      const lift = g === 'roof' ? { off: [0, 0, 5.5 * span(f, 27, 44)] } : {}
      const drawn = phase === 'out' ? clamp(f / 20) : phase === 'sizes' ? clamp((f - 45) / 9) : clamp((f - 38) / 17)
      let ink = phase === 'sizes' ? 1 - span(f, 63, 70) : 1, below = -9
      if (g === 'roof') ink = 1 - span(f, 31, 42)
      if (g === 'plinth' || g === 'floor') ink = 1 - span(f, 56, 62) * 0.75 - span(f, 62, 70) * 0.25
      if (COMES[g]) ink = 1 - clamp((f - COMES[g][0]) / 2)
      if (g.startsWith('palm')) ink = 1 - span(f, 26, 38)
      if (GROWS[g]) ink = (1 - span(f, 27, 45) * 0.25) * (1 - span(f, GROWS[g][0], GROWS[g][0] + GROWS[g][1] * 0.6))
      if (RISES[g]) { const t = clamp((f - RISES[g][0]) / RISES[g][1]); below = t > 0 ? (t >= 1 ? 99 : F + t * (W - F)) : -9 }
      return ink > 0 && drawn > 0 ? { ink, drawn, below, ...lift } : null
    },
    solid: (g) => g !== 'sizes' && !(g === 'roof' && f > 36), // what hides lines behind it
    roofOff: 5.5 * span(f, 27, 44),
    coat: f < 77 ? -9 : f > 88 ? 99 : F + (W - F) * span(f, 77, 88) * 1.1, // plaster, from the floor up
    evening: evening(f), lamps: span(f, 103, 111) * mix(0.6, 2.5, evening(f)),
    exposure: Math.exp(mix(mix(0, Math.log(1.16), evening(f)), Math.log(3.3), inside(f))),
    ground: 1 - inside(f),
    rim: 1 - span(f, 97, 103) + span(f, 129, 135), // how soon the shadow on the paper runs out
  }
}

// How the picture moves from moment f to moment g: enlarged by so much, then shifted (half the picture = 1).
// The page uses it to bring two neighbouring pictures into line before it blends them.
function movement(f, g) {
  const views = [f, g].map((n) => { const c = camera(n), ahead = unit(sub(c.at, c.eye)), right = unit(cross(ahead, [0, 0, 1])); return { ...c, ahead, right, up: cross(right, ahead) } })
  const near = Math.min(views[0].far, views[1].far) < 14, pairs = []
  for (let x = near ? 0.5 : -6.8; x < 6.6; x += 0.8) for (let y = -3.4; y < (near ? 1.1 : 4.3); y += 0.75) for (let z = 0.45; z < 3.3; z += 0.7) {
    const [a, b] = views.map((v) => { const d = sub([x, y, z], v.eye), depth = dot(d, v.ahead) * v.lens; return depth > 0.4 ? [dot(d, v.right) / depth, -dot(d, v.up) / depth] : [9, 9] })
    if (Math.max(...[...a, ...b].map(Math.abs)) < 1) pairs.push([a, b])
  }
  if (pairs.length < 6) return [1, 0, 0]
  const middle = (k) => [0, 1].map((n) => pairs.reduce((s, p) => s + p[k][n], 0) / pairs.length), [m, n] = [middle(0), middle(1)]
  let up = 0, down = 0
  for (const [a, b] of pairs) for (const k of [0, 1]) { up += (a[k] - m[k]) * (b[k] - n[k]); down += (a[k] - m[k]) ** 2 }
  const scale = up / down
  return [scale, n[0] - scale * m[0], n[1] - scale * m[1]]
}

// Everything the page needs besides the pictures: when they were taken, from where, and the shape of the finished
// house, as whole numbers in half millimetres (directions in 1/16384). Glass is left out, the page looks through it.
function scene() {
  const from = (step) => PICTURES.map((f, i) => (i >= step ? movement(PICTURES[i - step], f) : [1, 0, 0])).filter((_, i) => i % step === 0)
  const views = PICTURES.map((f) => { const c = camera(f), ahead = unit(sub(c.at, c.eye)); return [...c.eye, ...ahead, c.lens, f < 46 ? state(f).roofOff : state(f).real('roof')?.off[2] ?? 9] })
  const whole = (list, k) => list.map((v) => Math.round(v * k))
  const parts = PRIMS.filter((p) => p.mat !== M.GLASS).map((p) => [p.type, p.group === 'roof' ? 1 : p.group.startsWith('palm') ? 2 : 0, ...whole([...p.c, ...p.h], 2000),
    ...(p.type === CYL || p.type === HIP ? [Math.round(p.u[0] * 2000), 0, 0] : whole(p.u, 16384)), ...whole(p.v, 16384), Math.round(p.extra * 2000), 0])
  return { moments: PICTURES, large: from(1), small: from(2), views, parts }
}
