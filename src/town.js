// Our work since 2000: a town that grows from one house to 5,000 buildings, one for each project.
// Scrolling draws the view back while the town spreads: first the floors, as on a plan, then the walls and roofs. At
// the last figure the evening comes and the lamps go on, from the first house outwards. Nothing is downloaded for it:
// the town is worked out and drawn in the browser, with the same plan every time. The list in the page is the real
// content; without this file, WebGL or movement it stays as it is, over a still picture of the town at night.
;(() => {
  const root = document.documentElement
  const section = document.querySelector('.town')
  if (!section || !root.classList.contains('motion') || !window.WebGL2RenderingContext) return

  const $ = (query) => section.querySelector(query)
  const all = (query) => [...section.querySelectorAll(query)]
  const hold = $('.town-hold')
  const stage = $('.town-stage')
  const list = $('.tally')
  const steps = all('.tally > li')
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))
  const mix = (a, b, t) => a + (b - a) * t
  const span = (n, a, b) => clamp((n - a) / (b - a))
  const soft = (t) => t * t * (3 - 2 * t)
  const make = (tag, cls) => Object.assign(document.createElement(tag), { className: cls })
  const small = matchMedia('(max-width: 940px), (pointer: coarse)')
  const mouse = matchMedia('(hover: hover) and (pointer: fine)')

  // The scroll, in windows. One more window at the end belongs to the map, which climbs over the town.
  const LENGTH = 2.3
  const STARTS = [0, 0.72, 1.45, LENGTH] // when each figure comes
  const RESTS = [0.3, 1.05, 2.15] // where its button goes
  const EVENING = 1.33
  section.style.setProperty('--length', LENGTH)
  section.classList.add('live')
  const canvas = make('canvas', '')
  canvas.setAttribute('aria-hidden', 'true')
  stage.prepend(canvas)

  // The figures -----------------------------------------------------------------------------------------
  let going
  function go(i, quick) {
    going?.kill()
    const start = { y: scrollY }
    const y = hold.getBoundingClientRect().top + scrollY + RESTS[i] * innerHeight
    if (quick || !window.gsap) return scrollTo({ top: y, behavior: 'instant' })
    going = gsap.to(start, {
      y,
      duration: clamp(Math.abs(y - scrollY) / innerHeight / 0.75, 0.8, 2.6),
      ease: 'power1.inOut',
      onUpdate: () => scrollTo({ top: start.y, behavior: 'instant' }),
    })
  }
  for (const name of ['wheel', 'touchstart', 'keydown']) addEventListener(name, () => going?.kill(), { passive: true })
  // Where auto scroll slows down, and for how many seconds (src/tour.js)
  hold.calm = () => RESTS.map((rest, i) => [hold.getBoundingClientRect().top + scrollY + rest * innerHeight, [1.6, 1.6, 3.2][i]])
  const ruler = make('div', 'ruler')
  ruler.setAttribute('role', 'group')
  ruler.setAttribute('aria-labelledby', 'town-title')
  let shown = -1
  const names = steps.map((li, i) => {
    const button = make('button', '')
    button.type = 'button'
    button.textContent = li.dataset.name
    button.addEventListener('click', () => go(i))
    button.addEventListener('focus', () => button.matches(':focus-visible') && i !== shown && go(i, true))
    return button
  })
  ruler.append(...names)
  list.after(ruler)
  function say(y) {
    const n = Math.max(0, STARTS.findLastIndex((at, i) => i < 3 && y >= at))
    names.forEach((button, i) => button.style.setProperty('--done', span(y, STARTS[i], STARTS[i + 1]).toFixed(3)))
    if (n === shown) return
    shown = n
    steps.forEach((li, i) => li.classList.toggle('on', i === n))
    names.forEach((button, i) => (i === n ? button.setAttribute('aria-current', 'step') : button.removeAttribute('aria-current')))
  }

  // One moment ------------------------------------------------------------------------------------------
  const DAY = [236 / 255, 235 / 255, 231 / 255] // --sand
  const NIGHT = [27 / 255, 26 / 255, 24 / 255] // --dark
  const NEAR = 7.5 // units across the picture at the start; a plot is about one unit wide
  let town = null
  let y = -9 // smoothed place in the scroll
  let dusk = 0 // from 0 to 1 in time, not with the scroll, so that no one is left in a half-light
  let wave = 0 // how far out the lamps are on
  let sway = 0
  let look = 0
  let sharp = 1
  let box = {}
  function size() {
    const pixel = Math.min(devicePixelRatio || 1, small.matches ? 1.6 : 2) * sharp
    const w = Math.round(stage.clientWidth * pixel)
    const h = Math.round(stage.clientHeight * pixel)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    const el = $('.town-room')
    box = { x: (el.offsetLeft + el.offsetWidth / 2) * pixel, y: (el.offsetTop + el.offsetHeight / 2) * pixel, w: el.offsetWidth * pixel, h: el.offsetHeight * pixel }
  }
  function moment() {
    const { EDGE } = town
    const upright = box.h > box.w * 0.85 // a tall box is filled by looking down more steeply
    const far = EDGE * (upright ? 2.1 : 2.04)
    const t = span(y, -0.15, 1.9)
    const k = soft(t)
    const wide = NEAR * (far / NEAR) ** k
    const come = (wide - NEAR) / (far - NEAR)
    const front = y < -0.15 ? mix(0.5, 1.9, span(y, -0.8, -0.15)) : 1.9 + (wide - NEAR) * 0.4 + 24 * soft(span(come, 0.5, 0.92))
    const w = Math.min(box.w, box.h * (upright ? 9 : 1.72))
    return {
      wide,
      front,
      floors: front * 1.2 + 0.4,
      at: [mix(0.35, 0, k), mix(0.2, 4, k)],
      pitch: 0.44 + 0.2 * Math.sin(Math.PI * t) + 0.06 * t + (upright ? mix(0.1, 0.34, k) : 0),
      turn: mix(0.55, -0.2, t) - 0.06 * span(y, 1.9, LENGTH + 1) + look * 0.05,
      low: span(y, 0.6, 1.7) * 0.8,
      sun: mix(2.6, 2.3, t),
      night: soft(dusk),
      lamps: span(dusk, 0.3, 0.9),
      wave,
      // Towards the words the town fades into the page, as the land does on the map.
      words: upright ? [-2, -1] : [box.x - box.w * 0.6, box.x - box.w * 0.45],
      page: DAY.map((n, i) => mix(n, NIGHT[i], soft(dusk))),
      box: { x: box.x, y: box.y + (upright ? 0 : box.h * mix(0, 0.07, k)), w },
    }
  }

  let running = false
  let near = false
  let last = 0
  let moved = 0
  let state = ''
  const slow = []
  function tick(time) {
    if (!running) return
    const real = time - last
    const gap = Math.min(80, real || 16)
    last = time
    const goal = clamp(-hold.getBoundingClientRect().top / innerHeight, -1, LENGTH + 1)
    say(goal)
    y = Math.abs(goal - y) > 2.6 ? goal : y + (goal - y) * (1 - Math.exp(-gap / 100))
    if (Math.abs(goal - y) < 0.0008) y = goal
    const late = goal > EVENING ? 1 : 0
    section.classList.toggle('dusk', !!late)
    dusk = clamp(dusk + ((late ? 1 : -1) * gap) / 1000)
    wave = late ? Math.min(90, wave + (dusk > 0.35 ? (gap / 1000) * (14 + wave * 1.25) : 0)) : dusk ? wave : 0
    look += (sway - look) * (1 - Math.exp(-gap / 260))
    if (Math.abs(sway - look) < 0.002) look = sway
    let ready = false
    try {
      ready = town?.ready()
    } catch (error) {
      console.warn(error)
      return leave()
    }
    const now = [y.toFixed(4), dusk.toFixed(3), wave.toFixed(1), look.toFixed(3), canvas.width, canvas.height, box.x].join()
    if (ready && now !== state) {
      state = now
      town.draw(moment())
      section.classList.add('ready')
      // A computer that cannot keep up gets a coarser picture.
      if (real < 200) slow.push(real)
      if (slow.length > 40) {
        slow.sort((a, b) => a - b)
        if (slow[20] > 25 && sharp > 0.6) {
          sharp *= 0.8
          size()
        }
        slow.length = 0
      }
    }
    const still = y === goal && dusk === late && (!late || wave >= 90) && look === sway && ready
    if (still && time - moved > 300) running = false
    if (running) requestAnimationFrame(tick)
  }
  function wake() {
    if (running || !near) return
    running = true
    last = performance.now()
    slow.length = 0
    requestAnimationFrame(tick)
  }
  function begin() {
    if (town) return
    try {
      town = Town(canvas, small.matches)
    } catch (error) {
      console.warn(error)
      return leave()
    }
    wake()
  }
  function leave() {
    running = near = false
    watching.forEach((watch) => watch.disconnect())
    town = null
    canvas.remove()
    ruler.remove()
    section.classList.remove('live', 'ready', 'dusk')
    window.ScrollTrigger?.refresh()
  }
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    town = null
  })
  canvas.addEventListener('webglcontextrestored', () => {
    state = ''
    begin()
  })
  addEventListener('scroll', () => {
    moved = performance.now()
    wake()
  }, { passive: true })
  stage.addEventListener('pointermove', ({ clientX }) => {
    if (!mouse.matches) return
    sway = (clientX / innerWidth) * 2 - 1
    wake()
  })
  const watching = [
    // Work the town out one and a half screens before the section arrives.
    new IntersectionObserver(([seen]) => seen.isIntersecting && (window.requestIdleCallback ? requestIdleCallback(begin, { timeout: 400 }) : begin()), { rootMargin: '150% 0px' }),
    new IntersectionObserver(([seen]) => {
      near = seen.isIntersecting
      wake()
    }),
  ]
  watching.forEach((watch) => watch.observe(hold))
  new ResizeObserver(() => {
    size()
    wake()
  }).observe(stage)
  say(0)
  size()

  /* The drawing. Everything on it follows from how far the visitor has scrolled and how far the evening has come. */
  function Town(canvas, phone) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' })
    if (!gl) throw new Error('This browser cannot draw the town')
    const COUNT = 5000 // as in `figures` in src/data.mjs; scripts/check.mjs compares the two
    const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))
    const mix = (a, b, t) => a + (b - a) * t
    const span = (n, a, b) => clamp((n - a) / (b - a))
    const soft = (t) => t * t * (3 - 2 * t)
    let seed = 20
    const chance = () => {
      seed = (seed + 0x6d2b79f5) | 0
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }

    // The plan ----------------------------------------------------------------------------------------------
    // Two rows of plots back to back, then a lane; the lanes bend, and a river runs through. The same lines are in GROUND.
    const LANE = 3.05
    const BLOCK = 11.3
    const bendX = (z) => 2.4 * Math.sin(z * 0.085 + 1.1) + 0.9 * Math.sin(z * 0.21 + 0.4)
    const bendZ = (x) => 2.1 * Math.sin(x * 0.075 + 2.0) + 0.8 * Math.sin(x * 0.19 + 1.7)
    const place = (u, v) => {
      let [x, z] = [u, v]
      for (let k = 0; k < 9; k++) [x, z] = [u - bendX(z), v - bendZ(x)]
      return [x, z]
    }
    const river = (x, z) => Math.abs(z - (17 + 9 * Math.sin(x * 0.062 + 0.5) + 2.5 * Math.sin(x * 0.17)))
    const reach = (x, z) => {
      const a = Math.atan2(z, x)
      return Math.hypot(x, z) * (1 + 0.07 * Math.sin(3 * a + 1) + 0.055 * Math.sin(5 * a + 2.4) + 0.03 * Math.sin(9 * a + 0.7))
    }
    const patch = (x, z) => Math.sin(x * 0.23 + 1.3) * Math.sin(z * 0.27 + 0.6) + 0.5 * Math.sin(x * 0.11 - z * 0.13 + 2)
    const [homeU, homeV] = [bendX(0), bendZ(0)]
    const DOME = place(homeU + 13.2, homeV - 9.2)
    const plots = []
    const greens = []
    for (let row = -30; row <= 30; row++)
      for (let block = -10; block <= 10; block++)
        for (let n = 0; n < 9; n++)
          for (const side of [-1, 1]) {
            const u = homeU + block * BLOCK + (n - 4) * 1.16
            const v = homeV + 0.58 + row * LANE + side * 0.58
            const [x, z] = place(u, v)
            const far = reach(x, z)
            if (far > 88) continue
            const rim = span(far, 38, 80) // towards the edge the town thins out
            const [x2, z2] = place(u + 0.2, v)
            const turn = Math.atan2(z2 - z, x2 - x)
            const wet = river(x, z)
            const first = row === 0 && block === 0 && n === 4 && side === -1
            const near = Math.hypot(x - DOME[0], z - DOME[1])
            if (wet < 2.05) {
              if (wet > 1.5 && chance() < 0.7) greens.push([x, z, far])
              continue
            }
            if (near < 3.4) {
              if (near > 2.6) greens.push([x, z, far])
              continue
            }
            if (chance() < rim * rim * 1.15) {
              if (chance() < 0.35) greens.push([x, z, far])
              continue
            }
            if (!first && patch(x, z) + (chance() - 0.5) * 0.5 > 1.16) {
              greens.push([x + chance() * 0.6, z + chance() * 0.6, far], [x - chance() * 0.6, z - chance() * 0.6, far])
              continue
            }
            // where the two rows meet stand trees
            if (chance() < 0.46) {
              const [gx, gz] = place(u + 0.58, homeV + 0.58 + row * LANE + (chance() - 0.5) * 0.3)
              if (Math.hypot(gx, gz) > 0.9) greens.push([gx, gz, far])
            }
            plots.push({ x: first ? x : x + (chance() - 0.5) * 0.12, z: first ? z : z + (chance() - 0.5) * 0.16, turn: turn + (side < 0 ? Math.PI : 0) + (first ? 0 : (chance() - 0.5) * 0.16), far: first ? 0 : Math.max(0.6, far), first })
          }
    plots.push({ x: DOME[0], z: DOME[1], turn: 0.3, far: reach(...DOME), dome: true })
    plots.sort((a, b) => a.far - b.far)
    plots.length = COUNT
    const EDGE = plots.at(-1).far

    // The buildings -----------------------------------------------------------------------------------------
    // Shapes stand on a unit square. Height 0 to 1 is wall and 1 to 2 is roof; `w` says what a face is:
    // 0 wall, 1 tiled roof, 2 flat top, 3 round and white, 4 leaf, 5 trunk.
    const shapes = {}
    const shape = (name, build) => {
      const out = []
      const put = (kind, ...points) => points.forEach((p) => out.push(p[0], p[1], p[2], kind))
      build({ put, face: (kind, a, b, c, d) => put(kind, a, b, c, a, c, d) })
      shapes[name] = new Float32Array(out)
    }
    const E2 = 0.5
    const walls = (face, top = 1) => {
      const p = [[-E2, -E2], [E2, -E2], [E2, E2], [-E2, E2]]
      p.forEach(([x, z], i) => {
        const [x2, z2] = p[(i + 1) % 4]
        face(0, [x, 0, z], [x, top, z], [x2, top, z2], [x2, 0, z2])
      })
    }
    const O = 0.575 // the eaves
    // the board under the lowest tiles, and the soffit
    const rim = (face, line) => {
      const low = line.map(([x, , z]) => [x, 0.9, z])
      line.forEach((p, i) => face(6, low[i], p, line[(i + 1) % 4], low[(i + 1) % 4]))
      face(6, low[0], low[1], low[2], low[3])
    }
    shape('hip', ({ face, put }) => {
      walls(face)
      const [a, b, c, d] = [[-O, 1, -O], [O, 1, -O], [O, 1, O], [-O, 1, O]]
      rim(face, [a, b, c, d])
      const [r, s] = [[-0.2, 2, 0], [0.2, 2, 0]]
      face(1, a, r, s, b)
      face(1, c, s, r, d)
      put(1, b, s, c, d, r, a)
    })
    shape('gable', ({ face, put }) => {
      walls(face)
      const G = 0.57
      const [a, b, c, d] = [[-G, 1, -O], [G, 1, -O], [G, 1, O], [-G, 1, O]]
      rim(face, [a, b, c, d])
      const [r, s] = [[-G, 2, 0], [G, 2, 0]]
      face(1, a, r, s, b)
      face(1, c, s, r, d)
      put(0, [E2, 1, -E2], [E2, 1.86, 0], [E2, 1, E2], [-E2, 1, E2], [-E2, 1.86, 0], [-E2, 1, -E2])
    })
    shape('flat', ({ face }) => {
      walls(face, 1.06)
      const i = 0.44
      face(2, [-i, 1, -i], [-i, 1, i], [i, 1, i], [i, 1, -i])
      const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
      p.forEach(([x, z], k) => {
        const [x2, z2] = p[(k + 1) % 4]
        face(2, [x * E2, 1.06, z * E2], [x * i, 1.06, z * i], [x2 * i, 1.06, z2 * i], [x2 * E2, 1.06, z2 * E2])
        face(2, [x * i, 1.06, z * i], [x * i, 1, z * i], [x2 * i, 1, z2 * i], [x2 * i, 1.06, z2 * i])
      })
      // the stair head on the roof
      const q = [[0.06, 0.02], [0.34, 0.02], [0.34, 0.34], [0.06, 0.34]]
      q.forEach(([x, z], k) => {
        const [x2, z2] = q[(k + 1) % 4]
        face(2, [x, 1, z], [x, 1.2, z], [x2, 1.2, z2], [x2, 1, z2])
      })
      face(2, [q[0][0], 1.2, q[0][1]], [q[3][0], 1.2, q[3][1]], [q[2][0], 1.2, q[2][1]], [q[1][0], 1.2, q[1][1]])
    })
    shape('dome', ({ face }) => {
      const ring = (r, y, n = 40) => Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * 6.28318) * r, y, Math.sin((i / n) * 6.28318) * r])
      const band = (kind, a, b) => a.slice(1).forEach((_, i) => face(kind, a[i], b[i], b[i + 1], a[i + 1]))
      band(3, ring(0.5, 0), ring(0.5, 0.5))
      band(2, ring(0.5, 0.5), ring(0.3, 0.5))
      band(3, ring(0.3, 0.5), ring(0.3, 1))
      for (let k = 0; k < 10; k++) {
        const [a, b] = [(k / 10) * 1.5708, ((k + 1) / 10) * 1.5708]
        band(3, ring(0.31 * Math.cos(a), 1 + Math.sin(a) * 0.92), ring(0.31 * Math.cos(b), 1 + Math.sin(b) * 0.92))
      }
      band(3, ring(0.012, 1.9, 6), ring(0.004, 2.2, 6))
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * 6.28318 + 0.39
        const at = (r, y, n = 10) => ring(r, y, n).map(([x, h, z]) => [x + Math.cos(a) * 0.42, h, z + Math.sin(a) * 0.42])
        band(3, at(0.06, 0.5), at(0.06, 0.66))
        for (let j = 0; j < 4; j++) band(3, at(0.062 * Math.cos(j * 0.3927), 0.66 + 0.2 * Math.sin(j * 0.3927)), at(0.062 * Math.cos((j + 1) * 0.3927), 0.66 + 0.2 * Math.sin((j + 1) * 0.3927)))
      }
    })
    shape('palm', ({ face, put }) => {
      const t = 0.022
      face(5, [-t, 0, -t], [-t, 1, -t], [t, 1, t], [t, 0, t])
      face(5, [t, 0, -t], [t, 1, -t], [-t, 1, t], [-t, 0, t])
      for (let k = 0; k < 13; k++) {
        const a = (k / 13) * 6.28318 + (k % 3) * 0.1
        const p = (r, y, w) => [Math.cos(a) * r - Math.sin(a) * w, y, Math.sin(a) * r + Math.cos(a) * w]
        const [m, n] = [[1.13, 0.98], [1.2, 1.08], [1.06, 0.8]][k % 3]
        put(4, p(0, 1, 0), p(0.3, m, -0.07), p(0.3, m + 0.03, 0), p(0, 1, 0), p(0.3, m + 0.03, 0), p(0.3, m, 0.07))
        put(4, p(0.3, m, -0.07), p(0.6, n, 0), p(0.3, m + 0.03, 0), p(0.3, m + 0.03, 0), p(0.6, n, 0), p(0.3, m, 0.07))
      }
    })
    shape('tree', ({ face }) => {
      const at = (i, j) => {
        const [a, b] = [(i / 12) * 6.28318, (j / 7) * 3.14159 - 1.5708]
        const r = 0.5 * (1 + 0.045 * Math.sin((i % 12) * 2.4 + j * 1.7))
        return [Math.cos(a) * Math.cos(b) * r, 0.62 + Math.sin(b) * r * 0.94, Math.sin(a) * Math.cos(b) * r]
      }
      for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) face(4, at(i, j), at(i, j + 1), at((i + 1) % 12, j + 1), at((i + 1) % 12, j))
    })

    // x, z, turn, how far out; width, depth, wall, roof; colour, its shade, chance, storeys
    const lists = { hip: [], gable: [], flat: [], dome: [], palm: [], tree: [] }
    const flatter = [] // every footprint, for the floors and the shade on the ground
    plots.forEach((p) => {
      const luck = chance()
      const busy = soft(span(Math.sin(p.x * 0.09 + 0.8) + Math.sin(p.z * 0.1 - 1.2) + 0.4 * Math.sin((p.x + p.z) * 0.21), 0.55, 1.5))
      let kind = 'hip'
      let [w, d, h, r, storeys] = [mix(0.62, 0.84, chance()), mix(0.58, 0.76, chance()), 0.34, mix(0.25, 0.34, chance()), 1]
      if (p.dome) [kind, w, d, h, r] = ['dome', 4.6, 4.6, 1.15, 1.25]
      else if (p.first) [w, d, h, r] = [0.92, 0.76, 0.36, 0.34]
      else if (luck < 0.1 + busy * 0.62) {
        kind = 'flat'
        storeys = 2 + Math.floor(chance() * (1.6 + busy * 5))
        h = storeys * 0.27
        r = 0.27
        w = mix(0.68, 0.94, chance())
        d = mix(0.64, 0.88, chance())
      } else {
        if (luck > 0.78) kind = 'gable'
        if (chance() < 0.42) [storeys, h] = [2, 0.58]
      }
      const colour = p.first ? 0.05 : kind === 'flat' ? 2 : chance() < 0.24 ? 1 : 0
      const data = [p.x, p.z, p.turn, p.far, w, d, h, r, colour, chance(), chance(), storeys]
      lists[kind].push(...data)
      flatter.push(...data)
    })
    greens.sort((a, b) => a[2] - b[2])
    greens.forEach(([x, z, far]) => {
      if (far > EDGE + 0.5) return
      const palm = chance() < 0.6 || far < 7
      const tall = palm ? mix(0.75, 1.15, chance()) : mix(0.42, 0.72, chance())
      const wide = palm ? mix(0.62, 0.86, chance()) : tall * mix(0.9, 1.1, chance())
      lists[palm ? 'palm' : 'tree'].push(x, z, palm ? chance() * 6.28 : 0, far + 0.4, wide, wide, tall, tall, palm ? 3 : 4, chance(), chance(), 0)
    })

    // Programs ----------------------------------------------------------------------------------------------
    const HEAD = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2DShadow;`
    const GROW = `
  uniform float front, floors;
  float grown(float far){float t=clamp((front-far)/(1.1+far*.16),0.,1.);float s=t-1.;return t<=0.?0.:1.+s*s*s;}
  float laid(float far){return smoothstep(0.,1.,(floors-far)/(1.+far*.14));}`
    const TAPS = phone ? 10 : 20
    const LIGHT = `
  uniform sampler2DShadow shade; uniform float lamps, wave;
  float lampsAt(float far){return lamps*smoothstep(0.,9.,wave-far);}
  uniform mat4 sunlight; uniform vec3 sun; uniform float blur, night, low;
  float sunny(vec3 p){
    vec4 q=sunlight*vec4(p,1.); vec3 c=q.xyz*.5+.5; if(abs(c.x-.5)>.499||abs(c.y-.5)>.499) return 1.;
    float a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), s=0.;
    for(int i=0;i<${TAPS};i++){ float r=sqrt((float(i)+.5)/${TAPS}.)*blur, t=float(i)*2.39996+a; s+=texture(shade,vec3(c.xy+r*vec2(cos(t),sin(t)),c.z)); }
    return s/${TAPS}.;
  }`
    const BODY_V = `${HEAD}
  layout(location=0) in vec4 at; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 c;
  uniform mat4 view; ${GROW}
  out vec3 p; out vec3 q; out vec3 size; flat out vec4 kind; out float face; flat out float part; flat out float home;
  void main(){
    float g=grown(a.w); part=at.w; face=at.w;
    bool plant=at.w>3.5&&at.w<5.5;
    vec3 l=vec3(at.x*b.x,(at.y<1.?at.y*b.z:b.z+(at.y-1.)*b.w),at.z*b.y);
    if(plant) l=vec3(at.x*b.x,at.y*b.z,at.z*b.y)*max(g,.0001);
    // walls first, then the roof
    float w=clamp(g*1.35,0.,1.); 
    if(!plant) l.y=min(at.y,1.)*b.z*w+max(at.y-1.,0.)*b.w*max(clamp(g*2.-1.,0.,1.),c.x>1.5?.4:0.);
    q=vec3(at.x*b.x,l.y,at.z*b.y); size=vec3(b.x,b.z,b.y); kind=c; home=a.w;
    float s=sin(a.z), k=cos(a.z);
    p=vec3(l.x*k-l.z*s+a.x,l.y,l.x*s+l.z*k+a.y);
    gl_Position=g<=0.?vec4(2.,2.,2.,1.):view*vec4(p,1.);
  }`
    const DEPTH_P = `${HEAD}
  void main(){}`
    const BODY_P = `${HEAD}
  in vec3 p; in vec3 q; in vec3 size; flat in vec4 kind; in float face; flat in float part; flat in float home;
  uniform vec3 eye, page; uniform vec2 words; uniform float near; ${LIGHT}
  out vec4 color;
  float line(float x,float w,float f){return 1.-smoothstep(w-f,w+f,abs(x));}
  float box(vec2 d,vec2 h,vec2 f){vec2 k=1.-smoothstep(h-f*.7,h+f*.7,abs(d));return k.x*k.y;}
  vec3 lin(vec3 c){return pow(c,vec3(2.2));}
  void main(){
    float lamp=lampsAt(home);
    vec3 n=normalize(cross(dFdx(p),dFdy(p))); vec3 v=normalize(eye-p); if(dot(n,v)<0.) n=-n;
    vec3 local=normalize(cross(dFdx(q),dFdy(q)));
    float luck=kind.y, glow=0.; vec3 paint=lin(vec3(.955,.945,.925));
    vec3 clay=mix(lin(vec3(.715,.465,.35)),lin(vec3(.625,.37,.265)),luck); clay=mix(clay,lin(vec3(.765,.53,.405)),step(.8,luck));
    if(part<.5){
      // storeys with windows; which ones are lit at night follows from the place of the wall
      paint=mix(paint,lin(vec3(.925,.885,.825)),step(.72,luck)*.8);
      bool longways=abs(local.z)>abs(local.x);
      float along=longways?q.x:q.z, wide=longways?size.x:size.z, floorsN=max(kind.w,1.);
      float one=size.y/floorsN, bays=max(2.,floor(wide/.24+.5)), bay=wide/bays;
      vec2 cell=vec2(floor((along+wide*.5)/bay),floor(q.y/one));
      vec2 d=vec2(mod(along+wide*.5,bay)-bay*.5,mod(q.y,one)-one*.53), f=max(vec2(fwidth(along),fwidth(q.y)),1e-4);
      float side=(longways?(local.z>0.?1.:2.):(local.x>0.?3.:4.));
      float r=fract(sin(dot(cell+vec2(side*7.3,kind.z*91.7),vec2(12.9898,78.233)))*43758.5453);
      bool door=cell.y<.5&&side==1.&&abs(cell.x-floor(bays*.5))<.5;
      if(door){d.y+=one*.2;}
      float hole=box(d,door?vec2(bay*.26,one*.36):vec2(bay*.22,one*.25),f)*step(q.y,size.y);
      vec3 glass=door?lin(vec3(.58,.40,.30)):lin(vec3(.60,.585,.56));
      float cross=door?0.:max(line(d.x,.0045,f.x),line(d.y,.004,f.y))*near;
      paint=mix(paint,mix(glass,paint,cross*.9),hole*.86);
      float on=step(.12,r)*(door?.5:1.);
      glow=hole*on*(1.-cross*.8)*mix(.75,1.25,fract(r*7.));
    } else if(part<1.5){
      paint=kind.x<.5?clay:kind.x<1.5?lin(vec3(.93,.92,.90)):clay;
      float courses=q.y/max(.03,1e-4); float f=fwidth(courses);
      paint*=1.-.20*smoothstep(.30,.5,abs(fract(courses)-.5))*(1.-smoothstep(.25,.7,f));
    } else if(part<2.5) paint=mix(lin(vec3(.90,.885,.86)),clay,step(.86,luck)*step(1.5,kind.x));
    else if(part<3.5){ paint=lin(vec3(.95,.94,.92)); 
      float a=atan(q.z,q.x)*20./3.14159; float up=q.y/size.y; float arch=(1.-smoothstep(.22,.30,abs(fract(a)-.5)))*max(step(.1,up)*step(up,.4),step(.58,up)*step(up,.9));
      paint=mix(paint,lin(vec3(.45,.42,.38)),arch*.7); glow=arch*1.1; if(q.y>size.y*1.01) {paint=lin(vec3(.93,.90,.84));glow=.10;} }
    else if(part<4.5) paint=mix(lin(vec3(.62,.655,.53)),lin(vec3(.50,.55,.42)),luck);
    else if(part>5.5) paint=lin(vec3(.86,.83,.78));
    else paint=lin(vec3(.66,.58,.50));
    if(kind.x>3.5) n=normalize(mix(n,normalize(vec3(q.x,q.y-size.y*.62,q.z)),.94));
    float ndl=dot(n,sun); if(part>3.5&&part<4.5) ndl=mix(abs(ndl),1.,.35);
    float lit=ndl>0.?sunny(p+n*.012)*ndl:0.;
    float open=mix(.52,1.,smoothstep(0.,.55,p.y)), up=n.y*.5+.5;
    vec3 warm=mix(vec3(1.,.965,.91),vec3(1.,.74,.48),low);
    vec3 day=warm*1.36*lit+mix(vec3(.56,.51,.46),vec3(.64,.645,.65),up)*open*.92*mix(1.,.84,low);
    vec3 moon=vec3(.052,.050,.058)*(open*(.35+.7*up)+lit*1.2);
    // the light of the lane on the lower walls
    moon+=vec3(1.,.55,.22)*.42*(1.-smoothstep(0.,.9,p.y))*lamp*(1.-up);
    vec3 c=paint*mix(day,moon,night);
    c=c/(1.+max(max(c.r,c.g),c.b)*.16)*1.05;
    c+=vec3(1.,.62,.25)*glow*lamp*2.6;
    color=vec4(mix(page,pow(clamp(c,0.,1.),vec3(1./2.2)),smoothstep(words.x,words.y,gl_FragCoord.x)),1.);
  }`
    const GROUND_V = `${HEAD}
  layout(location=0) in vec2 at; uniform mat4 view; uniform float wide; out vec3 p;
  void main(){p=vec3(at.x*wide,0.,at.y*wide);gl_Position=view*vec4(p,1.);}`
    const PLAN = `
  float bendX(float z){return 2.4*sin(z*.085+1.1)+.9*sin(z*.21+.4);}
  float bendZ(float x){return 2.1*sin(x*.075+2.)+.8*sin(x*.19+1.7);}
  float river(vec2 p){return abs(p.y-(17.+9.*sin(p.x*.062+.5)+2.5*sin(p.x*.17)));}
  float reach(vec2 p){float a=atan(p.y,p.x);return length(p)*(1.+.07*sin(3.*a+1.)+.055*sin(5.*a+2.4)+.03*sin(9.*a+.7));}`
    const GROUND_P = `${HEAD}
  in vec3 p; uniform vec3 page; uniform vec2 home, words; uniform float edge; ${GROW} ${LIGHT} ${PLAN}
  out vec4 color;
  void main(){
    vec2 uv=p.xz+vec2(bendX(p.z),bendZ(p.x))-home; float far=reach(p.xz);
    float px=length(fwidth(p.xz));
    float lane=abs(mod(uv.y-.58+1.525,3.05)-1.525); lane=smoothstep(1.195-px,1.195+px,lane);
    float street=abs(mod(uv.x+5.65,11.3)-5.65); street=smoothstep(5.29-px,5.29+px,street);
    float road=max(lane,street), wet=river(p.xz), water=1.-smoothstep(1.32-px,1.32+px,wet), bank=1.-smoothstep(1.62-px,1.62+px,wet);
    float there=smoothstep(floors+1.1,floors-.3,far)*smoothstep(edge+2.,edge*.70,far);
    road*=1.-bank; float bridge=street*bank; 
    vec3 plot=page*vec3(.965,.955,.935), way=min(page*1.045,vec3(1.));
    vec3 c=mix(plot,way,road); c=mix(c,page*vec3(.93,.915,.885),bank); c=mix(c,page*vec3(.80,.845,.86),water); c=mix(c,way,bridge);
    c=mix(page,c,there);
    float lit=sunny(p+vec3(0.,.004,0.));
    c*=mix(mix(vec3(.66,.655,.665),vec3(.60,.60,.64),low),vec3(1.),mix(lit,1.,night*.75));
    c=mix(c,c*mix(vec3(1.),vec3(1.03,.96,.87),there),low*(1.-night));
    // at night the lanes keep a little lamp light
    c+=vec3(1.,.60,.27)*(road*road*.46+.05)*there*lampsAt(far)*(1.-water)+vec3(.07,.075,.09)*water*there*night;
    color=vec4(mix(page,c,smoothstep(words.x,words.y,gl_FragCoord.x)),1.);
  }`
    const FLOOR_V = `${HEAD}
  layout(location=0) in vec2 at; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 c;
  uniform mat4 view; uniform float spread; ${GROW}
  out vec2 q; flat out vec2 h; flat out vec4 kind; flat out float state; flat out float g; flat out float home;
  void main(){
    home=a.w; state=laid(a.w); g=grown(a.w); h=b.xy*.5; kind=c; q=at*(h+spread);
    vec2 l=q*mix(.7,1.,state); float s=sin(a.z),k=cos(a.z);
    vec3 p=vec3(l.x*k-l.y*s+a.x,0.,l.x*s+l.y*k+a.y);
    gl_Position=state<=0.?vec4(2.,2.,2.,1.):view*vec4(p,1.);
  }`
    // The shade that gathers round the foot of a building
    const FOOT_P = `${HEAD}
  in vec2 q; flat in vec2 h; flat in vec4 kind; flat in float state; flat in float g; uniform float night; uniform vec2 words; out vec4 color;
  void main(){vec2 d=abs(q)-h; float r=h.x>2.?length(q)-h.x:length(max(d,0.))+min(max(d.x,d.y),0.); float k=exp(-max(r,0.)*5.5)*.42*clamp(g,0.,1.)*(1.-night*.4)*smoothstep(words.x,words.y,gl_FragCoord.x); color=vec4(vec3(1.-k),1.);}`
    // The floor itself, as on a plan: the area of a project before its walls stand
    const FLOOR_P = `${HEAD}
  in vec2 q; flat in vec2 h; flat in vec4 kind; flat in float state; flat in float g; uniform float night; uniform vec2 words; out vec4 color;
  float line(float x,float w){float f=fwidth(x);return 1.-smoothstep(w-f*.5,w+f,abs(x));}
  void main(){
    vec2 f=fwidth(q); vec2 d=1.-smoothstep(h-f*.5,h+f*.5,abs(q)); float big=step(2.,h.x), a=mix(d.x*d.y,1.-smoothstep(h.x-f.x*.5,h.x+f.x*.5,length(q)),big)*state; if(a<=0.) discard;
    vec3 c=mix(vec3(.80,.555,.44),vec3(.73,.46,.34),kind.y); if(kind.x>.5&&kind.x<1.5) c=mix(c,vec3(.86,.60,.46),.8);
    float rooms=max(line(q.x-mix(-.12,.12,kind.z)*h.x*2.,.012),line(q.y-mix(-.15,.1,kind.y)*h.y*2.,.012)*step(q.x,mix(-.12,.12,kind.z)*h.x*2.));
    vec2 e=h-abs(q); rooms=max(rooms,1.-smoothstep(.02,.02+max(f.x,f.y),min(e.x,e.y)));
    rooms=mix(rooms,1.-smoothstep(.04,.04+f.x,abs(length(q)-h.x*.62)),big);
    c=mix(c,vec3(.97,.95,.92),rooms*.85*(1.-smoothstep(.012,.05,max(f.x,f.y))));
    color=vec4(c*mix(1.,.2,night),a*smoothstep(words.x,words.y,gl_FragCoord.x));
  }`
    // Lamp light on the ground, and the glow over a roofscape seen from far
    const GLOW_P = `${HEAD}
  in vec2 q; flat in vec2 h; flat in vec4 kind; flat in float state; flat in float g; flat in float home; uniform float lamps, wave, haze; uniform vec2 words; out vec4 color;
  void main(){vec2 d=abs(q)-h; float r=h.x>2.?max(length(q)-h.x,0.):length(max(d,0.)); float k=exp(-r*mix(4.2,2.6,haze))*(.10+.16*kind.z)*clamp(g,0.,1.)*lamps*smoothstep(0.,9.,wave-home)*mix(1.25,.10,haze)*smoothstep(words.x,words.y,gl_FragCoord.x); color=vec4(vec3(1.,.56,.22)*k,1.);}`

    function program(vertex, pixel) {
      const made = gl.createProgram()
      for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, pixel]]) {
        const s = gl.createShader(type)
        gl.shaderSource(s, source)
        gl.compileShader(s)
        gl.attachShader(made, s)
      }
      gl.linkProgram(made)
      const places = {}
      return { made, at: (name) => (name in places ? places[name] : (places[name] = gl.getUniformLocation(made, name))) }
    }
    const kit = {
      body: program(BODY_V, BODY_P),
      cast: program(BODY_V, DEPTH_P),
      ground: program(GROUND_V, GROUND_P),
      foot: program(FLOOR_V, FOOT_P),
      floor: program(FLOOR_V, FLOOR_P),
      glow: program(FLOOR_V, GLOW_P),
    }
    // The browser translates the programs in the background. Asking for the result too early would hold up the page.
    const quietly = gl.getExtension('KHR_parallel_shader_compile')
    let tried = false
    function ready() {
      if (tried) return true
      const programs = Object.values(kit).map(({ made }) => made)
      if (quietly && programs.some((made) => !gl.getProgramParameter(made, quietly.COMPLETION_STATUS_KHR))) return false
      for (const made of programs)
        if (!gl.isContextLost() && !gl.getProgramParameter(made, gl.LINK_STATUS))
          throw new Error('The town cannot be drawn: ' + gl.getAttachedShaders(made).map((one) => gl.getShaderInfoLog(one)).join(' '))
      return (tried = true)
    }
    const buffer = (data) => {
      const b = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
      return b
    }
    const vao = (mesh, parts, list) => {
      const v = gl.createVertexArray()
      gl.bindVertexArray(v)
      buffer(mesh)
      gl.enableVertexAttribArray(0)
      gl.vertexAttribPointer(0, parts, gl.FLOAT, false, 0, 0)
      if (list) {
        buffer(new Float32Array(list))
        for (let i = 0; i < 3; i++) {
          gl.enableVertexAttribArray(1 + i)
          gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 48, i * 16)
          gl.vertexAttribDivisor(1 + i, 1)
        }
      }
      return v
    }
    // Each list runs from the first house outwards, so only what is there needs drawing
    const far = (list) => Float32Array.from({ length: list.length / 12 }, (_, i) => list[i * 12 + 3])
    const until = (fars, r) => {
      let [a, b] = [0, fars.length]
      while (a < b) {
        const m = (a + b) >> 1
        if (fars[m] < r) a = m + 1
        else b = m
      }
      return a
    }
    const bodies = Object.entries(lists).map(([name, list]) => ({ name, vao: vao(shapes[name], 4, list), points: shapes[name].length / 4, fars: far(list) }))
    const square = new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1])
    const plate = { vao: vao(square, 2, flatter), fars: far(flatter) }
    const land = vao(square, 2)

    const SIDE = phone ? 1536 : 3072
    const shade = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, shade)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SIDE, SIDE)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    const dark = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, dark)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shade, 0)
    gl.drawBuffers([gl.NONE])

    // Matrices, column by column ------------------------------------------------------------------------------
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    const unit = (a) => a.map((n) => n / Math.hypot(...a))
    const times = (a, b) => Float32Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + (i % 4)] * b[(i >> 2) * 4 + k], 0))
    const looking = (eye, at) => {
      const z = unit(eye.map((n, i) => n - at[i]))
      const x = unit(cross([0, 1, 0], z))
      const y = cross(z, x)
      return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]
    }

    /* `s` describes one moment: front and floors (how far the town has come), wide (units across the box), pitch, turn,
       night, low (how low the sun stands), page (the colour of the page), box (where the town may lie: middle and size in pixels) */
    function draw(s) {
      const { width: W, height: H } = canvas
      const D = 1 / Math.tan(0.17)
      const away = ((s.wide * D) / 2) * (W / s.box.w) * (H / W) // so that `wide` units fill the box
      const eye = [Math.sin(s.turn) * Math.cos(s.pitch) * away + s.at[0], Math.sin(s.pitch) * away, Math.cos(s.turn) * Math.cos(s.pitch) * away + s.at[1]]
      const [n, f] = [away * 0.3, away * 2.4 + 90]
      const [ox, oy] = [(s.box.x / W) * 2 - 1, 1 - (s.box.y / H) * 2]
      const lens = [(D * H) / W, 0, 0, 0, 0, D, 0, 0, -ox, -oy, -(f + n) / (f - n), -1, 0, 0, (-2 * f * n) / (f - n), 0]
      const view = times(lens, looking(eye, [s.at[0], 0, s.at[1]]))
      // the sun, and the part of the town its shadow map covers
      const height = mix(0.86, 0.36, s.low)
      const sun = unit([Math.cos(s.sun) * Math.cos(height), Math.sin(height), Math.sin(s.sun) * Math.cos(height)])
      const R = Math.min(s.front + 2, s.wide * 0.95 + 2, EDGE + 2)
      const l = looking([sun[0] * 200 + s.at[0], sun[1] * 200, sun[2] * 200 + s.at[1]], [s.at[0], 0, s.at[1]])
      const sunlight = times([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -1 / 100, 0, 0, 0, -2, 1], l)
      const common = (k, m) => {
        gl.useProgram(k.made)
        gl.uniformMatrix4fv(k.at('view'), false, m)
        gl.uniform1f(k.at('front'), s.front)
        gl.uniform1f(k.at('floors'), s.floors)
        gl.uniformMatrix4fv(k.at('sunlight'), false, sunlight)
        gl.uniform3fv(k.at('sun'), sun)
        gl.uniform1f(k.at('blur'), Math.max(1.3 / SIDE, 0.017 / R))
        gl.uniform1f(k.at('night'), s.night)
        gl.uniform1f(k.at('lamps'), s.lamps)
        gl.uniform1f(k.at('wave'), s.wave)
        gl.uniform1f(k.at('low'), s.low)
        gl.uniform3fv(k.at('page'), s.page)
      gl.uniform2fv(k.at('words'), s.words)
        gl.uniform3fv(k.at('eye'), eye)
        gl.uniform1f(k.at('near'), span(s.wide, 16, 7))
        gl.uniform1i(k.at('shade'), 0)
      }
      const all = () => bodies.forEach((b) => {
        const count = until(b.fars, s.front)
        if (!count) return
        gl.bindVertexArray(b.vao)
        gl.drawArraysInstanced(gl.TRIANGLES, 0, b.points, count)
      })
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, dark)
      gl.viewport(0, 0, SIDE, SIDE)
      gl.enable(gl.DEPTH_TEST)
      gl.disable(gl.BLEND)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.POLYGON_OFFSET_FILL)
      gl.polygonOffset(1.6, 3)
      common(kit.cast, sunlight)
      all()
      gl.disable(gl.POLYGON_OFFSET_FILL)

      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.bindTexture(gl.TEXTURE_2D, shade)
      gl.viewport(0, 0, W, H)
      gl.clearColor(...s.page, 1)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      // On the ground, from the bottom up: land, shade, floors, lamp light
      gl.disable(gl.DEPTH_TEST)
      common(kit.ground, view)
      gl.uniform1f(kit.ground.at('wide'), 120)
      gl.uniform1f(kit.ground.at('edge'), EDGE)
      gl.uniform2f(kit.ground.at('home'), homeU, homeV)
      gl.bindVertexArray(land)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
      gl.enable(gl.BLEND)
      gl.bindVertexArray(plate.vao)
      const count = until(plate.fars, s.floors)
      if (count) {
        common(kit.floor, view)
        gl.uniform1f(kit.floor.at('spread'), 0.03)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count)
        common(kit.foot, view)
        gl.uniform1f(kit.foot.at('spread'), 0.5)
        gl.blendFunc(gl.ZERO, gl.SRC_COLOR)
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count)
        if (s.lamps > 0) {
          common(kit.glow, view)
          gl.uniform1f(kit.glow.at('haze'), 0)
          gl.uniform1f(kit.glow.at('spread'), 1)
          gl.blendFunc(gl.ONE, gl.ONE)
          gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count)
        }
      }
      gl.disable(gl.BLEND)
      gl.enable(gl.DEPTH_TEST)
      common(kit.body, view)
      all()
      // the glow that hangs over it all
      if (s.lamps > 0 && count) {
        common(kit.glow, view)
        gl.uniform1f(kit.glow.at('haze'), 1)
        gl.uniform1f(kit.glow.at('spread'), 1.3)
        gl.disable(gl.DEPTH_TEST)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE, gl.ONE)
        gl.bindVertexArray(plate.vao)
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count)
        gl.disable(gl.BLEND)
      }
    }
    return { draw, ready, EDGE, gl }
  }
})()
