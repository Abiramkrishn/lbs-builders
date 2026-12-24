// From Olavanna outward: a relief map, cut from sheets of card like a site model.
// It opens over the head office, with photographs of nearby projects lying on it. Scrolling draws the view back to all
// of Kerala, then to the southern states, then across the sea to the United States. The sea is the page itself.
// The pictures are rendered by scripts/map at five scales; the nearest one or two show. The list in the page is the
// real content: without this file, or with reduced motion, it stays as it is, with a still map.
;(() => {
  const root = document.documentElement
  const section = document.querySelector('.reach')
  if (!section || !root.classList.contains('motion') || !window.IntersectionObserver) return

  const $ = (query) => section.querySelector(query)
  const all = (query) => [...section.querySelectorAll(query)]
  const hold = $('.reach-hold')
  const stage = $('.reach-stage')
  const relief = $('.relief')
  const list = $('.rings')
  const steps = all('.rings > li')
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))
  const mix = (a, b, t) => a + (b - a) * t
  const span = (n, a, b) => clamp((n - a) / (b - a))
  const soft = (t) => t * t * (3 - 2 * t)
  const make = (tag, cls) => Object.assign(document.createElement(tag), { className: cls })
  const drawn = (tag, attributes) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag)
    for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value)
    return el
  }
  // Web Mercator, in degrees of longitude, downwards
  const down = (lat) => (1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) * 180
  const up = (v) => (Math.atan(Math.sinh(Math.PI * (1 - v / 180))) * 180) / Math.PI

  // How far through the scroll (in units), which step. In between, the view draws back.
  const PLOT = [[0, 0], [0.24, 0], [1, 1], [1.3, 1], [2, 2], [2.3, 2], [3.25, 3], [3.5, 3]]
  const LENGTH = PLOT.at(-1)[0]
  const STARTS = [0, 0.66, 1.68, 2.7, 3.25]
  const RESTS = [0, 1.14, 2.14, 3.38]
  const travel = () => (hold.offsetHeight - stage.offsetHeight) / LENGTH
  function stepAt(y) {
    const i = Math.max(1, PLOT.findIndex(([at]) => at >= y))
    const [[a, p], [b, q]] = [PLOT[i - 1], PLOT[i]]
    return mix(p, q, soft(span(y, a, b)))
  }

  // What each step shows: west, south, east, north
  const narrow = matchMedia('(max-width: 940px) and (orientation: portrait), (max-width: 940px) and (min-height: 541px)')
  const small = matchMedia('(max-width: 740px), (max-height: 540px)')
  const BOXES = {
    wide: [[75.45, 10.72, 77.2, 11.86], [74.4, 8.15, 77.9, 12.9], [73.4, 7.9, 84.4, 19.9], [-125, -40, 91, 62]],
    narrow: [[75.42, 10.76, 76.72, 11.84], [74.4, 8.15, 77.9, 12.9], [73.4, 7.9, 84.8, 19.9], [-125, -42, 91, 66]],
  }
  let views = []
  let room = {}
  function plan() {
    const el = $('.room')
    room = { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2, w: stage.clientWidth, h: stage.clientHeight }
    views = BOXES[narrow.matches ? 'narrow' : 'wide'].map(([w, s, e, n]) => ({
      s: Math.min(el.offsetWidth / (e - w), el.offsetHeight / (down(s) - down(n))),
      x: (w + e) / 2,
      y: (down(s) + down(n)) / 2,
    }))
  }
  // Drawing back keeps one point of the map still on the screen, as a camera does that only rises.
  function viewAt(step) {
    const i = Math.min(Math.floor(step), 2)
    const [a, b] = [views[i], views[i + 1]]
    const s = a.s * (b.s / a.s) ** (step - i)
    const t = (1 / s - 1 / a.s) / (1 / b.s - 1 / a.s)
    return { s, x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) }
  }

  // The pictures: the box each one covers, its pixels to a degree, and between which scales it gives way to the next
  const SHEETS = [
    { name: 'world', box: [-172, 76, 155], per: 7.5 },
    { name: 'asia', box: [20, 56, 125], per: 13 },
    { name: 'south', box: [67, 24.5, 93], per: 96 },
    { name: 'south-states', box: [67, 24.5, 93], per: 96 },
    { name: 'kerala', box: [73.6, 14, 82], per: 250 },
    { name: 'near', box: [74.9, 13, 77.88], per: 800 },
  ]
  const EDGE = 0.075 // the part of a picture along its rim that fades out
  let kind = ''
  function supply() {
    const size = small.matches ? '-s' : ''
    if (kind === size + '!') return
    kind = size + '!'
    // First what shows on arrival, then the rest, one after another
    const [world, asia, south, states, kerala, near] = SHEETS
    ;[near, kerala, south, states, asia, world].reduce(async (before, sheet) => {
      await before
      const img = new Image()
      img.alt = ''
      img.src = section.dataset.map + sheet.name + size + '.webp' + section.dataset.version
      try {
        await img.decode()
      } catch {
        return // this scale is left out
      }
      if (kind !== size + '!') return
      sheet.img?.remove()
      sheet.img = img
      img.style.width = img.naturalWidth + 'px'
      img.style.height = img.naturalHeight + 'px'
      img.style.opacity = 0
      const after = SHEETS.slice(SHEETS.indexOf(sheet) + 1).find((other) => other.img)
      relief.insertBefore(img, after?.img ?? null)
      state = ''
      section.classList.add('ready')
      wake()
    }, Promise.resolve())
  }
  function place(view) {
    const { s } = view
    const left = (lon) => room.x + (lon - view.x) * s
    const top = (v) => room.y + (v - view.y) * s
    const shown = (sheet) => sheet.img && sheet.seen > 0.002
    const [world, asia, south, states, kerala, near] = SHEETS
    // Does a picture, without its faded rim, fill the window to the right, the top and the bottom?
    const fills = ({ img, box }) => {
      if (!img) return 0
      const width = (box[2] - box[0]) * s
      const height = (width * img.naturalHeight) / img.naturalWidth
      const x = left(box[0])
      const y = top(down(box[1]))
      return span(Math.min(x + width * (1 - EDGE) - room.w, y + height * (1 - EDGE) - room.h, -y - height * EDGE), 0, 24)
    }
    const order = [near, kerala, south, asia, world]
    const ends = [
      [views[0].s * 0.62, views[0].s * 0.42],
      [views[1].s * 0.74, views[1].s * 0.5],
      [views[2].s * 0.62, views[2].s * 0.34],
      [views[3].s * 3, views[3].s * 1.7],
    ]
    let cover = 0 // how completely the finer pictures already fill the window
    order.forEach((sheet, i) => {
      const [from, to] = ends[i] ?? [0, 0]
      const own = i === 4 ? 1 : span(s, to, from)
      // A picture is there in full before the finer one above it starts to go
      sheet.seen = cover >= 1 ? 0 : own
      const settled = i === 4 ? 0 : span(s, from, from * 1.25)
      if (sheet.img) cover = Math.max(cover, Math.min(fills(sheet), settled))
      if (sheet.seen && cover > 0 && order.slice(0, i).some((finer) => finer.img)) sheet.seen = own
    })
    states.seen = south.seen * span(step, 1.45, 1.95)
    for (const sheet of SHEETS) {
      if (!sheet.img) continue
      const on = shown(sheet)
      sheet.img.style.visibility = on ? 'visible' : 'hidden'
      if (!on) continue
      const k = ((sheet.box[2] - sheet.box[0]) * s) / sheet.img.naturalWidth
      sheet.img.style.opacity = sheet.seen.toFixed(3)
      sheet.img.style.transform = `translate3d(${left(sheet.box[0]).toFixed(2)}px,${top(down(sheet.box[1])).toFixed(2)}px,0) scale(${k.toFixed(5)})`
    }
    return { left, top }
  }

  // Names on the map, and the photographs lying on it
  const tags = all('.spot').map((el) => {
    const [lon, lat] = el.dataset.at.split(',').map(Number)
    return { el, lon, v: down(lat), on: el.dataset.on.split(' ').map(Number), name: el.textContent }
  })
  const strings = make('div', 'strings')
  $('.prints').before(strings)
  const prints = all('.print').map((el) => {
    const pin = tags.find((tag) => tag.name === el.dataset.pin)
    const string = make('i', '')
    strings.append(string)
    return { el, pin, string }
  })
  function layPrints() {
    for (const print of prints) {
      const own = narrow.matches ? print.el.dataset.phone : print.el.dataset.wide
      print.el.hidden = print.string.hidden = !own
      if (!own) continue
      const [x, y, w] = own.split(' ').map(Number)
      Object.assign(print, { x, y })
      // Wide enough for its name; on a tablet the photographs would otherwise fill the map
      const wide = w * views[0].s * (narrow.matches && views[0].s > 420 ? 0.78 : 1)
      print.el.classList.remove('snug')
      const name = print.el.lastElementChild.offsetWidth + 6
      print.el.classList.toggle('snug', wide < name + 24) // a name as wide as the photograph runs right across it
      print.el.style.width = Math.max(wide, name).toFixed(1) + 'px'
      print.string.style.width = (Math.hypot(x, y) * views[0].s).toFixed(1) + 'px'
      print.turn = Math.atan2(y, x)
    }
  }

  // The way to the United States
  const way = drawn('svg', { class: 'way', 'aria-hidden': 'true' })
  const arc = drawn('path', { pathLength: 1 })
  way.append(arc)
  $('.spots').before(way)
  const [from, to] = [tags.find((tag) => tag.name === 'Kochi'), tags.find((tag) => tag.name === 'United States')]

  // How long a distance is on the map right now
  const measure = make('div', 'distance')
  measure.setAttribute('aria-hidden', 'true')
  const reading = make('span', '')
  measure.append(reading)
  stage.append(measure)
  const LENGTHS = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000]
  function gauge({ s, y }) {
    const each = s / (111.32 * Math.cos((up(y) * Math.PI) / 180)) // pixels to a kilometre
    const most = narrow.matches ? 90 : 150
    const km = LENGTHS.findLast((n) => n * each <= most) ?? LENGTHS[0]
    measure.style.width = (km * each).toFixed(1) + 'px'
    const text = km.toLocaleString('en-IN') + ' km'
    if (reading.textContent !== text) reading.textContent = text
  }

  // The steps -------------------------------------------------------------------------------------------
  let going
  function go(i, quick) {
    going?.kill()
    const start = { y: scrollY }
    const y = hold.getBoundingClientRect().top + scrollY + RESTS[i] * travel()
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
  hold.calm = () => RESTS.map((rest) => [hold.getBoundingClientRect().top + scrollY + rest * travel(), 1.5])
  const ruler = make('div', 'ruler')
  ruler.setAttribute('role', 'group')
  ruler.setAttribute('aria-labelledby', 'reach-title')
  const names = steps.map((li, i) => {
    const button = make('button', '')
    button.type = 'button'
    button.textContent = li.querySelector('h3').textContent
    button.addEventListener('click', () => go(i))
    button.addEventListener('focus', () => button.matches(':focus-visible') && i !== shown && go(i, true))
    return button
  })
  ruler.append(...names)
  list.after(ruler)
  let shown = -1
  function say(y) {
    const n = Math.max(0, STARTS.findLastIndex((at, i) => i < 4 && y >= at))
    names.forEach((button, i) => button.style.setProperty('--done', span(y, STARTS[i], STARTS[i + 1]).toFixed(3)))
    if (n === shown) return
    shown = n
    steps.forEach((li, i) => li.classList.toggle('on', i === n))
    names.forEach((button, i) => (i === n ? button.setAttribute('aria-current', 'step') : button.removeAttribute('aria-current')))
  }

  let y = -1 // smoothed place in the scroll
  let step = 0
  let state = ''
  function draw(rise) {
    step = stepAt(clamp(y, 0, LENGTH))
    const view = viewAt(step)
    view.s *= 1 + 0.12 * (1 - soft(rise)) // the map settles while the section comes up
    const name = [view.s.toFixed(4), step.toFixed(4), room.w, room.h].join()
    if (name === state) return
    state = name
    const { left, top } = place(view)
    for (const tag of tags) {
      const on = tag.on.some((n) => Math.abs(step - n) < (n === 0 ? 0.3 : 0.24))
      if (tag.on.length > 1 && step > tag.on[0] && step < tag.on.at(-1)) tag.near = true
      else tag.near = on
      tag.el.classList.toggle('on', tag.near)
      tag.el.style.transform = `translate3d(${left(tag.lon).toFixed(1)}px,${top(tag.v).toFixed(1)}px,0)`
    }
    const k = view.s / views[0].s
    section.classList.toggle('far', k < 0.5)
    const seen = span(k, 0.45, 0.8)
    $('.prints').style.visibility = strings.style.visibility = seen ? 'visible' : 'hidden'
    if (seen)
      for (const { el, pin, string, x, y: drop, turn } of prints) {
        if (el.hidden) continue
        const [px, py] = [left(pin.lon), top(pin.v)]
        el.style.opacity = string.style.opacity = seen
        el.style.transform = `translate3d(${(px + x * view.s).toFixed(1)}px,${(py + drop * view.s).toFixed(1)}px,0) scale(${k.toFixed(4)}) translate(-50%,-50%)`
        string.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) rotate(${turn.toFixed(4)}rad) scaleX(${k.toFixed(4)})`
      }
    const gone = span(step, 2.5, 2.98)
    way.style.visibility = gone ? 'visible' : 'hidden'
    if (gone) {
      const [ax, ay, bx, by] = [left(from.lon), top(from.v), left(to.lon), top(to.v)]
      arc.setAttribute('d', `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${mix(ax, bx, 0.46).toFixed(1)} ${(Math.min(ay, by) - Math.abs(ax - bx) * 0.3).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`)
      arc.style.strokeDashoffset = 1 - soft(gone)
    }
    gauge(view)
  }

  let running = false
  let near = false
  let last = 0
  function tick(time) {
    if (!running) return
    const gap = Math.min(80, time - last || 16)
    last = time
    const { top } = hold.getBoundingClientRect()
    const goal = clamp(-top / travel(), 0, LENGTH)
    say(goal)
    // At rest the land runs to the edges of the window; before and after, it fades out above and below.
    const beyond = -top / travel()
    stage.style.setProperty('--above', (1 - soft(span(beyond, -0.04, 0.2))).toFixed(3))
    stage.style.setProperty('--below', soft(span(beyond, LENGTH - 0.2, LENGTH + 0.02)).toFixed(3))
    const rise = span(-top / innerHeight, -0.9, 0)
    if (rise > 0.45) section.classList.add('laid')
    y = y < 0 || Math.abs(goal - y) > 2.6 ? goal : y + (goal - y) * (1 - Math.exp(-gap / 100))
    if (Math.abs(goal - y) < 0.0008) y = goal
    draw(rise)
    if (y === goal && time - moved > 300) running = false
    if (running) requestAnimationFrame(tick)
  }
  let moved = 0
  function wake() {
    if (running || !near) return
    running = true
    last = 0
    requestAnimationFrame(tick)
  }
  addEventListener(
    'scroll',
    () => {
      moved = performance.now()
      wake()
    },
    { passive: true },
  )

  section.classList.add('live')
  function fit() {
    plan()
    layPrints()
    state = ''
    wake()
  }
  // Fetch the pictures one and a half screens before the section arrives.
  new IntersectionObserver(([seen]) => seen.isIntersecting && supply(), { rootMargin: '150% 0px' }).observe(hold)
  new IntersectionObserver(([seen]) => {
    near = seen.isIntersecting
    wake()
  }).observe(hold)
  new ResizeObserver(fit).observe(stage)
  small.addEventListener('change', () => kind && supply())
  say(0)
  fit()
})()
