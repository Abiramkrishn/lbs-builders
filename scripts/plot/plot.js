// What stands on the plot in which picture, and where it is seen from.
const SCENES = ['open', 'home', 'office', 'hotel', 'hall', 'site', 'furniture']
// size of the picture, where the middle of the plot lies in it (half the picture = 1), direction, height in degrees,
// distance, half width of the view in metres at that distance
const VIEWS = {
  wide: { size: [2560, 1340], at: [0.33, 0.07], turn: -116, tilt: 31, far: 66, half: 21 },
  tall: { size: [1200, 1500], at: [-0.05, 0.08], turn: -116, tilt: 33, far: 66, half: 11.7 },
}
function camera(view) {
  const { size, at, turn: a, tilt, far, half } = VIEWS[view], [r, e] = [a, tilt].map((v) => (v * Math.PI) / 180)
  const back = [Math.cos(r) * Math.cos(e), Math.sin(r) * Math.cos(e), Math.sin(e)], ahead = mul(back, -1), right = unit(cross(ahead, [0, 0, 1])), up = cross(right, ahead), high = (half * size[1]) / size[0]
  const look = add([0, 0, 1.9], add(mul(right, -at[0] * half), mul(up, -at[1] * high)))
  return { size, eye: add(look, mul(back, far)), ahead, right, up, far, lens: [half / far, high / far] }
}
function state(scene, view) {
  LAMPS.length = 0; if (scene === 'home') LAMPS.push(...HOME_LAMPS)
  return {
    ...camera(view),
    real: (g) => (g === 'ground' ? {} : g === scene ? (g === 'furniture' ? { scale: 3, pivot: [0, 0, 0] } : {}) : null),
    coat: 99, evening: 0, lamps: 0.5, exposure: 1.02,
  }
}
// The lime lines as the camera sees them, in thousandths of the width of the picture
function plan(scene, view) {
  const c = camera(view), high = (1000 * c.size[1]) / c.size[0]
  return PLANS[scene].map((run) => run.map(([x, y]) => { const d = sub([x, y, 0], c.eye), z = dot(d, c.ahead); return [(dot(d, c.right) / z / c.lens[0] * 0.5 + 0.5) * 1000, (0.5 - dot(d, c.up) / z / c.lens[1] * 0.5) * high].map((v) => Math.round(v * 10) / 10) }))
}
