// How a project runs, told by one house.
// It is drawn, its roof lifts off and the rooms are planned, the walls rise, the interior is fitted, the view goes
// into the living room and comes back out to the finished house in the evening. The names of the stages on the left
// are made the same way: drawn, measured, laid in courses, and finished with the lights on.
// The pictures are rendered by scripts/house and lie one after another in a single file. Scrolling decides which
// moment shows. The list in the page is the real content: without this file, with reduced motion or with data saving
// on, it stays as it is, with four still pictures.
;(() => {
  const root = document.documentElement
  const section = document.querySelector('.house')
  if (!section || !root.classList.contains('motion') || !window.createImageBitmap || !window.WebGL2RenderingContext || navigator.connection?.saveData) return

  const small = matchMedia('(max-width: 740px), (max-height: 540px)')
  const $ = (query) => section.querySelector(query)
  const hold = $('.house-hold')
  const stage = $('.house-stage')
  const list = $('.stages')
  const stages = [...section.querySelectorAll('.stages li')]
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))
  const mix = (a, b, t) => a + (b - a) * t
  const span = (n, a, b) => clamp((n - a) / (b - a))
  const ease = (n, a, b) => { const t = span(n, a, b); return t * t * (3 - 2 * t) }

  // The plot: this far through the scene, this moment of scripts/house/plot.js. Lengths are in screen heights on a
  // computer; phones play it over a shorter distance. From 97 to 110 the view goes in, until 119 it moves across the
  // room, by 140 it is out again.
  const PLOT = [[0, 21], [0.3, 25], [1, 61], [1.14, 61.5], [1.9, 97], [2.5, 110.5], [2.95, 119.5], [3.8, 152], [3.95, 153]]
  const LENGTH = PLOT.at(-1)[0]
  const LAST = PLOT.at(-1)[1]
  const STARTS = [0, 0.32, 1.14, 2.97, 3.8] // where each stage begins, and where the last is done
  const RESTS = [0.12, 1.07, 2.72, 3.87] // where a click on a stage goes: to its finished picture
  const INKED = 92 // until this moment there are ink lines round the parts of the house
  const DRAWING = 96 // until this moment the view rests on whole pictures only, because lines and bricks appear one by one
  const travel = () => (hold.offsetHeight - stage.offsetHeight) / LENGTH // pixels to scroll for a length of 1
  // A curve through the plot without corners, so that the speed never jumps
  const slopes = PLOT.map(([x, y], i) => {
    if (!i || i === PLOT.length - 1) return 0
    const [a, b] = [(y - PLOT[i - 1][1]) / (x - PLOT[i - 1][0]), (PLOT[i + 1][1] - y) / (PLOT[i + 1][0] - x)]
    return (2 * a * b) / (a + b)
  })
  function momentAt(y) {
    const i = Math.max(1, PLOT.findIndex(([x]) => x >= y))
    const [[x0, y0], [x1, y1]] = [PLOT[i - 1], PLOT[i]]
    const [w, t] = [x1 - x0, span(y, x0, x1)]
    return y0 * (1 + 2 * t) * (1 - t) ** 2 + slopes[i - 1] * w * t * (1 - t) ** 2 + y1 * t * t * (3 - 2 * t) + slopes[i] * w * t * t * (t - 1)
  }

  section.classList.add('live')
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  stage.prepend(canvas)
  const paper = getComputedStyle(section).backgroundColor.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255)

  // The words -------------------------------------------------------------------------------------------
  const svg = (name, attributes = {}, ...inside) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name)
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value)
    node.append(...inside)
    return node
  }
  const HIGH = 686 // capitals, in the units of the outlines
  const EDGE = 40 // room round a word for its guide lines
  const DRAWN = [[0, 19], [25, 33.5], [59.5, 66.5], [118, 124.5]] // when the outline of each name is drawn
  const words = [['VISUALISE'], ['DESIGN'], ['BUILD', 'ON SITE'], ['SUPPORT']].map((parts, n) =>
    parts.map((part) => {
      const [wide, letters] = window.houseWords[part]
      const id = 'word-' + part.toLowerCase().replace(' ', '-')
      const outlines = letters.flatMap((contours, i) => contours.map((d) => svg('path', { d, pathLength: 1, 'data-at': (i / letters.length) * 0.55 })))
      const word = { n, wide, outlines, bricks: [] }
      const inside = svg('g', { 'clip-path': `url(#${id})` })
      word.guides = svg('path', { class: 'guides', d: `M${-EDGE} 0H${wide + EDGE}M${-EDGE} ${HIGH}H${wide + EDGE}` })
      if (n === 1) {
        // Hatched like a cut wall in a plan, with a measuring line below
        inside.append((word.hatch = svg('rect', { y: 0, height: HIGH, width: 0, fill: `url(#${id}-hatch)` })))
        word.measured = svg('path', { class: 'measured', pathLength: 1, d: `M0 ${HIGH + 130}H${wide}` })
        word.ticks = [0, wide].map((x) => svg('path', { class: 'measured', d: `M${x - 26} ${HIGH + 156}L${x + 26} ${HIGH + 104}` }))
      }
      if (n === 2) {
        const [rows, course, long, joint] = [8, HIGH / 8, 205, 9]
        for (let row = 0; row < rows; row++)
          for (let x = row % 2 ? -long / 2 : 0, k = 0; x < wide; x += long, k++) {
            const tone = (row * 7 + k * 5 + ((row * k) % 3)) % 5
            const brick = svg('rect', { class: 'brick tone-' + tone, x, y: HIGH - (row + 1) * course + joint, width: long - joint, height: course - joint })
            word.bricks.push(brick)
          }
        inside.append(...word.bricks)
        word.laid = 0
      }
      if (n > 1) {
        // The finishing coat goes on from the bottom, with an uneven upper edge
        let edge = `M${-EDGE} ${HIGH + 60}V0`
        for (let x = -EDGE, k = 0; x < wide + EDGE; x += 90, k++) edge += `Q${x + 45} ${[-26, 18, -10, 30, -34, 8][k % 6]} ${x + 90} ${[6, -12, 14, -4][k % 4]}`
        inside.append((word.coat = svg('path', { class: 'coat', d: edge + `V${HIGH + 60}Z` })))
      }
      const all = [
        svg('defs', {}, svg('clipPath', { id }, svg('path', { d: letters.flat().join('') })),
          ...(n === 1 ? [svg('pattern', { id: id + '-hatch', width: 44, height: 44, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, svg('path', { class: 'hatch', d: 'M0 0V44' }))] : [])),
        word.guides,
        inside,
        ...(n === 3 ? [(word.lamps = svg('g', { class: 'lamps' }, ...letters.flatMap(([, ...holes]) => holes.map((d) => svg('path', { d })))))] : []),
        svg('g', { class: 'outline' }, ...outlines),
        ...(word.measured ? [word.measured, ...word.ticks] : []),
      ]
      word.node = svg('svg', { class: 'word', 'aria-hidden': 'true', viewBox: `${-EDGE} -8 ${wide + 2 * EDGE} ${HIGH + 16}`, style: `--wide: ${(wide + 2 * EDGE) / 1000}` }, ...all)
      return word
    }),
  )
  const plain = stages.map((li) => li.querySelector('h3').textContent)
  stages.forEach((li, n) => {
    const said = document.createElement('span')
    said.className = 'sr-only'
    said.textContent = plain[n]
    li.querySelector('h3').replaceChildren(said, ...words[n].map((word) => word.node))
    // The column is as wide as the longest line of the name; on phones the name stands on one line
    const lines = words[n].map(({ wide }) => (wide + 2 * EDGE) / 1000)
    li.style.setProperty('--most', Math.max(...lines))
    li.style.setProperty('--row', lines.reduce((a, b) => a + b + 0.14))
  })
  function letter(now) {
    for (const word of words.flat()) {
      const { n } = word
      // Only the word that can be seen, and its neighbours while they change
      if (now < DRAWN[n][0] - 3 || now > (DRAWN[n + 1]?.[0] ?? 999) + 9) continue
      const t = span(now, ...DRAWN[n])
      for (const path of word.outlines) path.style.strokeDashoffset = 1 - ease(t, +path.dataset.at, +path.dataset.at + 0.45)
      word.guides.style.opacity = n < 2 ? ease(t, 0, 0.3) : ease(t, 0, 0.3) * (1 - span(now, 80, 88)) * (n < 3)
      if (word.hatch) {
        word.hatch.setAttribute('width', word.wide * ease(now, 40, 57))
        word.measured.style.strokeDashoffset = 1 - ease(now, 46, 55)
        word.ticks.forEach((tick, i) => (tick.style.opacity = +(now > (i ? 54 : 46))))
      }
      if (word.bricks.length) {
        const laid = Math.round(word.bricks.length * span(now, 64, 79))
        for (let i = Math.min(laid, word.laid); i < Math.max(laid, word.laid); i++) word.bricks[i].classList.toggle('laid', i < laid)
        word.laid = laid
      }
      if (word.coat) word.coat.style.transform = `translateY(${(HIGH + 40) * (1 - (n === 2 ? ease(now, 78, 89) : ease(now, 120, 127)))}px)`
      if (word.lamps) word.lamps.style.opacity = ease(now, 131, 147)
    }
  }

  // The stages ------------------------------------------------------------------------------------------
  let going
  function go(i, quick) {
    going?.kill()
    const from = { y: scrollY }
    const y = hold.getBoundingClientRect().top + scrollY + RESTS[i] * travel()
    if (quick || !window.gsap) return scrollTo({ top: y, behavior: 'instant' })
    going = gsap.to(from, {
      y,
      duration: clamp(Math.abs(y - scrollY) / innerHeight / 0.8, 0.8, 3),
      ease: 'power1.inOut',
      onUpdate: () => scrollTo({ top: from.y, behavior: 'instant' }),
    })
  }
  for (const name of ['wheel', 'touchstart', 'keydown']) addEventListener(name, () => going?.kill(), { passive: true })
  // Where auto scroll slows down, and for how many seconds (src/tour.js)
  hold.calm = () => RESTS.map((rest) => [hold.getBoundingClientRect().top + scrollY + rest * travel(), 1.6])
  // A measuring line, like the ones in the drawing, with a stretch for each stage
  const measure = document.createElement('div')
  measure.className = 'measure'
  measure.setAttribute('role', 'group')
  measure.setAttribute('aria-labelledby', 'process-title')
  const names = plain.map((name, i) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.append(name, document.createElement('i'), ...(i === 3 ? [document.createElement('i')] : []))
    button.addEventListener('click', () => go(i))
    button.addEventListener('focus', () => button.matches(':focus-visible') && i !== shown && go(i, true))
    return button
  })
  measure.append(...names)
  list.after(measure)
  let shown = -1
  function say(at) {
    const n = Math.max(0, STARTS.findLastIndex((y, i) => i < 4 && at >= y))
    names.forEach((button, i) => button.style.setProperty('--done', span(at, STARTS[i], STARTS[i + 1]).toFixed(3)))
    if (n === shown) return
    shown = n
    stages.forEach((li, i) => li.classList.toggle('on', i === n))
    names.forEach((button, i) => (i === n ? button.setAttribute('aria-current', 'step') : button.removeAttribute('aria-current')))
  }

  // Notes in the drawing: the four things the text of "Design" names, each at its place in the house
  const NOTES = [
    ['Materials', [-5.6, 2, 0.45], 50],
    ['Layout', [-2.8, 2.6, 3.2], 52],
    ['Joinery', [2.6, 0.98, 3.1], 54],
    ['Lighting', [4.95, 0.86, 2.55], 56],
  ]
  const notes = document.createElement('div')
  notes.className = 'notes'
  notes.setAttribute('aria-hidden', 'true')
  const pins = NOTES.map(([name, at, from]) => {
    const pin = document.createElement('span')
    pin.append(document.createElement('i'), Object.assign(document.createElement('b'), { textContent: name }))
    notes.append(pin)
    return { pin, at, from }
  })
  canvas.after(notes)
  function point(now) {
    const seen = ease(now, 48, 52) * (1 - ease(now, 62, 64.5))
    notes.style.visibility = seen ? 'visible' : 'hidden'
    if (!seen || !reel?.views) return
    const view = camera(now)
    const side = canvas.clientWidth
    const top = Math.max(0.128 * side, 44 - canvas.offsetTop) // just above the house, inside the window
    for (const { pin, at, from } of pins) {
      const [x, y] = project(view, at)
      const shown = ease(now, from, from + 3) * (1 - ease(now, 62, 64.5))
      pin.style.transform = `translate(${x * side}px, ${top}px)`
      pin.style.setProperty('--tall', `${((y * side - top) * shown).toFixed(1)}px`)
      pin.style.setProperty('--seen', shown.toFixed(3))
    }
  }

  // The pictures ----------------------------------------------------------------------------------------
  // The file starts with the number of pictures and of parts of the house, the sizes of the pictures, where and when
  // each was taken, and the shape of the house. So each picture can be used as soon as it is here.
  let reel = null
  async function load(again = true) {
    try {
      if (!kit) start()
    } catch (error) {
      console.warn(error)
      return leave()
    }
    const phone = small.matches // phones get every second picture, and smaller ones
    const mine = (reel = { phone, moments: [], sizes: [], starts: [], bytes: null, here: 0, open: new Map(), busy: 0, failed: 0 })
    try {
      const response = await fetch(`${section.dataset.pictures}frames${phone ? '-s' : ''}.bin${section.dataset.version}`)
      if (!response.ok) throw new Error('The pictures of the house are missing: ' + response.status)
      const reader = response.body.getReader()
      let head = new Uint8Array(0)
      for (;;) {
        const { done, value } = await reader.read()
        if (mine !== reel) return reader.cancel()
        if (done) break
        if (mine.bytes) {
          mine.bytes.set(value, mine.here)
          mine.here += value.length
        } else {
          const more = new Uint8Array(head.length + value.length)
          more.set(head)
          more.set(value, head.length)
          head = more
          if (head.length < 8) continue
          const [count, parts] = new Uint32Array(head.buffer, 0, 2)
          const start = 8 + count * 52 + parts * 32
          if (head.length < start) continue
          let end = start
          for (const size of new Uint32Array(head.buffer, 8, count)) {
            mine.starts.push(end)
            mine.sizes.push(size)
            end += size
          }
          const numbers = new Float32Array(head.buffer, 8 + count * 4, count * 12)
          mine.views = Array.from({ length: count }, (_, i) => [...numbers.subarray(i * 12, i * 12 + 12)])
          mine.moments = mine.views.map(([moment]) => moment)
          build(new Int16Array(head.buffer, 8 + count * 52, parts * 16))
          mine.bytes = new Uint8Array(end)
          mine.bytes.set(head)
          mine.here = head.length
        }
        supply()
        wake()
      }
      if (!mine.bytes || mine.here < mine.bytes.length) throw new Error('The pictures of the house stopped arriving')
    } catch (error) {
      if (mine !== reel) return
      if (again) return setTimeout(() => load(false), 1200)
      console.warn(error)
      leave()
    }
  }
  // The place of a moment among the pictures, with a fraction
  function placeOf(moment) {
    const { moments } = reel
    const i = clamp(moments.findIndex((m) => m > moment) - 1, -1, moments.length - 1)
    return i < 0 ? moments.length - 1 : i + (moment - moments[i]) / (moments[i + 1] - moments[i])
  }
  // Keep the pictures round the current one unpacked, more of them in the direction of travel.
  let heading = 1
  let arrived = []
  function supply() {
    const mine = reel
    if (!mine?.bytes || !gl) return
    const middle = Math.round(placeOf(now))
    const ahead = 8
    const wanted = [middle]
    for (let k = 1; k <= ahead; k++) wanted.push(middle + k * heading, ...(k < 4 ? [middle - k * heading] : []))
    for (const [i, picture] of mine.open)
      if (Math.abs(i - middle) > ahead + 1) {
        free(picture)
        mine.open.delete(i)
      }
    for (const i of wanted) {
      if (mine.busy > 3) return
      const end = mine.starts[i] + mine.sizes[i]
      if (mine.open.has(i) || !(end <= mine.here)) continue
      mine.busy++
      const slot = {}
      mine.open.set(i, slot)
      createImageBitmap(new Blob([mine.bytes.subarray(mine.starts[i], end)], { type: 'image/avif' }))
        .then((bitmap) => {
          if (mine !== reel || mine.open.get(i) !== slot) return bitmap.close()
          arrived.push({ i, slot, bitmap })
        })
        .catch((error) => {
          mine.open.delete(i)
          // A browser that cannot read these pictures gets the list.
          if (mine === reel && ++mine.failed > 3) {
            console.warn(error)
            leave()
          }
        })
        .finally(() => {
          mine.busy--
          if (mine !== reel) return
          supply()
          wake()
        })
    }
  }

  // The camera ------------------------------------------------------------------------------------------
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const unit = (a) => a.map((v) => v / Math.hypot(...a))
  // Where the camera stands at a moment: exactly as rendered at a picture, on a smooth curve between two
  function camera(moment) {
    const { views, moments } = reel
    const place = placeOf(moment)
    const i = Math.min(Math.floor(place), views.length - 2)
    const t = place - i
    const at = (k) => clamp(k, 0, views.length - 1)
    const w = moments[i + 1] - moments[i]
    const curve = (n) => {
      const steep = (k) => (views[at(k + 1)][n] - views[at(k - 1)][n]) / (moments[at(k + 1)] - moments[at(k - 1)] || 1)
      return views[i][n] * (1 + 2 * t) * (1 - t) ** 2 + steep(i) * w * t * (1 - t) ** 2 + views[i + 1][n] * t * t * (3 - 2 * t) + steep(i + 1) * w * t * t * (t - 1)
    }
    const eye = [curve(4), curve(5), curve(6)]
    const ahead = unit([curve(7), curve(8), curve(9)])
    const right = unit(cross(ahead, [0, 0, 1]))
    return { eye, ahead, right, up: cross(right, ahead), lens: curve(10), roof: curve(11) }
  }
  // Where a point of the house is in the picture, 0 to 1 from the upper left corner
  function project({ eye, ahead, right, up, lens }, point) {
    const d = point.map((v, i) => v - eye[i])
    const far = dot(d, ahead) * lens
    return [0.5 + dot(d, right) / far / 2, 0.5 - dot(d, up) / far / 2]
  }

  // Drawing ---------------------------------------------------------------------------------------------
  // The page draws the shape of the house from exactly where the camera is, and takes the colour of each spot from the
  // two nearest pictures. So the view glides from one to the next, and near and far things move past each other as they
  // should. Where a graphics card cannot keep the distances this needs, the two pictures are only moved into line.
  const NEAR = 0.1
  const FAR = 150
  const VIEW = `struct View { vec3 eye, right, up, ahead; float lens, roof; };`
  const FINISH = `uniform vec3 paper; uniform vec4 sides; uniform float fade, deep, size, level; out vec4 color;
    float soft(float x) { return x > deep ? 0. : x < deep * .25 ? mix(1., .82, x / deep * 4.) : x < deep * .6 ? mix(.82, .3, (x / deep - .25) / .35) : mix(.3, 0., (x / deep - .6) / .4); }
    void finish(vec3 c) { // the pictures are stored on white: remove the last traces of compression from it, soften the edges, make it the page colour
      vec2 a = gl_FragCoord.xy / size, b = 1. - a; c = min(c + 2. / 255., 1.);
      if (fade > 0.) { c = 1. - (1. - c) * (1. - sides.x * fade * soft(a.x)) * (1. - sides.y * fade * soft(b.y)) * (1. - sides.z * fade * soft(b.x)) * (1. - sides.w * fade * soft(a.y)); }
      color = vec4(c * paper, 1); }`
  const HEAD = '#version 300 es\nprecision highp float; precision highp int;\n'
  const WHOLE = HEAD + 'const vec2 at[3] = vec2[3](vec2(-1), vec2(3, -1), vec2(-1, 3)); void main() { gl_Position = vec4(at[gl_VertexID], 0, 1); }'
  // The shape as numbers: how near each spot is (1 / distance), and whether it hangs with the roof
  const SHAPE = `${HEAD}${VIEW} in vec4 place; uniform View now; out float hung;
    void main() { hung = place.w == 1. ? 1. : 0.; vec3 d = place.xyz + vec3(0, 0, hung * now.roof) - now.eye; float w = dot(d, now.ahead);
      gl_Position = vec4(dot(d, now.right) / now.lens, dot(d, now.up) / now.lens, w * ${((FAR + NEAR) / (FAR - NEAR)).toFixed(7)} - ${((2 * FAR * NEAR) / (FAR - NEAR)).toFixed(7)}, w); }`
  const FIELD = `${HEAD}in float hung; out vec4 color; void main() { color = vec4(gl_FragCoord.w, hung, 0, 1); }`
  // Outlines and soft edges reach a little beyond an object. So the few pixels next to it count as part of it.
  const EDGE_OF = `uniform sampler2D field; uniform int reach;
    vec2 at(ivec2 p) { return texelFetch(field, clamp(p, ivec2(0), textureSize(field, 0) - 1), 0).xy; }
    vec2 nearest(ivec2 p) { vec2 c = at(p), best = c;
      for (int y = 0; y <= reach; y++) for (int x = y == 0 ? 1 : -reach; x <= reach; x++) { if (x * x + y * y > reach * reach + 1) continue;
        vec2 a = at(p + ivec2(x, y)), b = at(p - ivec2(x, y)); vec2 hi = a.x > b.x ? a : b; float lo = min(a.x, b.x);
        if (hi.x > best.x && hi.x - c.x > 2. * max(c.x - lo, 0.) + .012 * c.x) best = hi; }
      return best; }`
  const GROWN = `${HEAD}${EDGE_OF} out vec4 color; void main() { ivec2 p = ivec2(gl_FragCoord.xy); color = vec4(nearest(p).x, at(p).x, 0, 1); }`
  const INSIDE = `${HEAD}${VIEW}${FINISH}${EDGE_OF} uniform View now, from[2]; uniform sampler2D picture0, picture1, near0, near1; uniform float turn;
    // Fully seen in a picture; seen, but so close to an edge that its colour is mixed; or hidden there
    float seen(vec2 off) { return max(max(1. - smoothstep(.015, .04, off.x), .02 - .02 * smoothstep(.015, .04, off.y)), 2e-4); }
    vec4 look(sampler2D picture, sampler2D nears, View v, vec3 spot, float hung, float share) {
      vec3 d = spot + vec3(0, 0, hung * (v.roof - now.roof)) - v.eye; float w = dot(d, v.ahead); vec2 at = vec2(dot(d, v.right), dot(d, v.up)) / (w * v.lens);
      vec3 c = textureLod(picture, vec2(.5 + .5 * at.x, .5 - .5 * at.y), level).rgb; float rim = max(abs(at.x), abs(at.y)); if (w < .1 || rim > .999) return vec4(c, 1) * 1e-6;
      return vec4(c, 1) * (share + 1e-4) * (1.002 - smoothstep(.86, .999, rim)) * seen(abs(texture(nears, .5 + .5 * at).xy * w - 1.)); }
    void main() { vec2 f = nearest(ivec2(gl_FragCoord.xy)), a = gl_FragCoord.xy / size * 2. - 1.; vec3 spot = now.eye + (now.ahead + now.lens * (a.x * now.right + a.y * now.up)) / f.x;
      vec4 c = look(picture0, near0, from[0], spot, f.y, 1. - turn) + look(picture1, near1, from[1], spot, f.y, turn); finish(c.rgb / c.a); }`
  const FLAT = `${HEAD}${FINISH} uniform sampler2D picture0, picture1; uniform vec3 move; uniform float turn; // enlarged, shifted right, shifted down
    vec4 look(sampler2D picture, vec2 at, float share) { return vec4(textureLod(picture, .5 + .5 * at, level).rgb, 1) * (max(abs(at.x), abs(at.y)) > 1. ? 1e-5 : share + 1e-4); }
    void main() { vec2 at = gl_FragCoord.xy / size * 2. - 1.; at.y = -at.y; float zoom = pow(move.x, turn); vec2 way = move.yz * (abs(move.x - 1.) > .001 ? (zoom - 1.) / (move.x - 1.) : turn);
      vec2 a = (at - way) / zoom; vec4 c = look(picture0, a, 1. - turn) + look(picture1, a * move.x + move.yz, turn); finish(c.rgb / c.a); }`
  let gl = null
  let kit = null
  let shape = null // the parts of the house as triangles
  function program(vertex, pixel) {
    const made = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, pixel]]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(made, shader)
    }
    gl.linkProgram(made)
    const places = {}
    return { made, at: (name) => (places[name] ??= gl.getUniformLocation(made, name)) }
  }
  function start() {
    gl ??= canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' })
    if (!gl) throw new Error('This browser cannot draw the house')
    const maps = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float')
    kit = { empty: gl.createVertexArray(), spare: [], mesh: 0 }
    kit.quietly = gl.getExtension('KHR_parallel_shader_compile')
    if (maps) Object.assign(kit, { inside: program(WHOLE, INSIDE), shape: program(SHAPE, FIELD), grown: program(WHOLE, GROWN) })
    else kit.flat = program(WHOLE, FLAT)
  }
  // The browser translates the programs in the background. Asking for the result too early would hold up the page.
  function prepared() {
    if (kit.ready) return true
    const programs = [kit.inside, kit.shape, kit.grown, kit.flat].filter(Boolean)
    if (kit.quietly && programs.some(({ made }) => !gl.getProgramParameter(made, kit.quietly.COMPLETION_STATUS_KHR))) return false
    for (const { made } of programs)
      if (!gl.isContextLost() && !gl.getProgramParameter(made, gl.LINK_STATUS))
        throw new Error('The house cannot be drawn: ' + [...gl.getAttachedShaders(made).map((s) => gl.getShaderInfoLog(s)), gl.getProgramInfoLog(made)].join(' '))
    upload()
    return (kit.ready = true)
  }
  function texture(kind, side, levels, filter) {
    const made = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, made)
    gl.texStorage2D(gl.TEXTURE_2D, levels, kind, side, side)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return made
  }
  // The shape of the house. scripts/house/model.js describes the parts: 0 box, 1 cushion, 2 tube, 3 ball, 4 leaf, 5 roof.
  function build(numbers) {
    const out = [[], [], []] // the house, its roofs, the palms that grow while the visitor is inside
    for (let k = 0; k < numbers.length; k += 16) {
      const n = numbers.subarray(k, k + 16)
      const [kind, group] = n
      const three = (i, scale) => [n[i] / scale, n[i + 1] / scale, n[i + 2] / scale]
      const [c, h, u, v] = [three(2, 2000), three(5, 2000), three(8, 16384), three(11, 16384)]
      const wide = n[8] / 2000
      const to = out[group]
      const put = (...points) => points.forEach((p) => to.push(p[0], p[1], p[2], group))
      const face = (a, b, d, e) => put(a, b, d, a, d, e)
      const grid = (rows) => rows.slice(1).forEach((row, i) => row.slice(1).forEach((p, j) => face(rows[i][j], rows[i][j + 1], p, row[j])))
      const steps = (count) => Array.from({ length: count + 1 }, (_, i) => i / count)
      if (kind < 2) {
        const w = cross(u, v)
        const place = (p) => [0, 1, 2].map((i) => c[i] + u[i] * p[0] + v[i] * p[1] + w[i] * p[2])
        const round = n[14] / 2000
        const line = kind ? [-1, -0.62, -0.3, 0, 0, 0.3, 0.62, 1] : [-1, 1]
        for (let axis = 0; axis < 3; axis++)
          for (const side of [-1, 1])
            grid(line.map((a, i) => line.map((b, j) => {
              const way = []
              way[axis] = side
              way[(axis + 1) % 3] = a
              way[(axis + 2) % 3] = b
              if (!kind) return place(way.map((s, q) => s * h[q]))
              const signs = []
              signs[axis] = side
              signs[(axis + 1) % 3] = i < 4 ? -1 : 1
              signs[(axis + 2) % 3] = j < 4 ? -1 : 1
              const out = unit(way)
              return place(signs.map((s, q) => s * (h[q] - round) + out[q] * round))
            })))
      } else if (kind === 2) {
        const axis = unit(h.map((q, i) => q - c[i]))
        const p = unit(cross(axis, Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]))
        const q = cross(axis, p)
        const ring = (end) => steps(clamp(Math.round(8 + wide * 90), 8, 48)).map((t) => end.map((s, i) => s + (p[i] * Math.cos(t * 2 * Math.PI) + q[i] * Math.sin(t * 2 * Math.PI)) * wide))
        const [a, b] = [ring(c), ring(h)]
        grid([a, b])
        a.slice(1).forEach((s, i) => put(c, a[i], s, h, b[i], b[i + 1]))
      } else if (kind === 3) {
        grid(steps(10).map((t) => steps(18).map((s) => [c[0] + h[0] * Math.sin(t * Math.PI) * Math.cos(s * 2 * Math.PI), c[1] + h[1] * Math.sin(t * Math.PI) * Math.sin(s * 2 * Math.PI), c[2] + h[2] * Math.cos(t * Math.PI)])))
      } else if (kind === 4) {
        const rim = (side) => steps(5).map((t) => { const x = 2 * t - 1; const y = side * (1 - x * x) * (1 + 0.35 * x); return c.map((s, i) => s + u[i] * x * h[0] + v[i] * y * h[1]) })
        grid([rim(-1), rim(1)])
      } else {
        const ridge = Math.max(0, h[1] - h[0])
        for (const lift of [wide, 0]) {
          const at = (x, y) => [c[0] + x * h[0], c[1] + y * h[1], c[2] + lift]
          const top = [-1, 1].map((s) => [c[0], c[1] + s * ridge, c[2] + lift + h[2] * h[0]])
          face(at(-1, -1), at(-1, 1), top[1], top[0])
          face(at(1, -1), at(1, 1), top[1], top[0])
          put(at(-1, -1), at(1, -1), top[0], at(-1, 1), at(1, 1), top[1])
        }
        const rim = (z) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([x, y]) => [c[0] + x * h[0], c[1] + y * h[1], c[2] + z])
        grid([rim(0), rim(wide)])
      }
    }
    const ground = [[-90, -90], [90, -90], [90, 90], [-90, -90], [90, 90], [-90, 90]].flatMap(([x, y]) => [x, y, 0, 0])
    let end = 0
    out[0].unshift(...ground)
    shape = { data: new Float32Array(out.flat()), ends: out.map((group) => (end += group.length / 4)) }
    if (kit?.ready) upload()
  }
  function upload() {
    kit.mesh = gl.createVertexArray()
    gl.bindVertexArray(kit.mesh)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, shape.data, gl.STATIC_DRAW)
    if (!kit.shape) return
    const place = gl.getAttribLocation(kit.shape.made, 'place')
    gl.enableVertexAttribArray(place)
    gl.vertexAttribPointer(place, 4, gl.FLOAT, false, 0, 0)
  }
  const tell = ({ at }, name, view) => {
    for (const part of ['eye', 'right', 'up', 'ahead']) gl.uniform3fv(at(`${name}.${part}`), view[part])
    gl.uniform1f(at(`${name}.lens`), view.lens)
    gl.uniform1f(at(`${name}.roof`), view.roof)
  }
  // Draw the shape of the house as numbers into a sheet of its own
  function measureOut(sheet, view, moment) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, sheet.frame)
    gl.viewport(0, 0, sheet.side, sheet.side)
    gl.enable(gl.DEPTH_TEST)
    gl.clearBufferfv(gl.COLOR, 0, [1 / FAR, 0, 0, 0])
    gl.clearBufferfv(gl.DEPTH, 0, [1])
    gl.useProgram(kit.shape.made)
    tell(kit.shape, 'now', view)
    gl.bindVertexArray(kit.mesh)
    // The roofs are there until they have lifted off, and again from 95 on; the palms until then, and again from 108 on.
    gl.drawArrays(gl.TRIANGLES, 0, shape.ends[moment < 36.5 || moment > 108 ? 2 : moment > 95 ? 1 : 0])
    gl.disable(gl.DEPTH_TEST)
    gl.bindVertexArray(kit.empty)
  }
  function sheet(old, side) {
    if (old?.side === side) return old
    if (old) {
      gl.deleteTexture(old.field)
      gl.deleteRenderbuffer(old.far)
    }
    const made = { side, frame: old?.frame ?? gl.createFramebuffer(), field: texture(gl.RG16F, side, 1, gl.NEAREST), far: gl.createRenderbuffer() }
    gl.bindRenderbuffer(gl.RENDERBUFFER, made.far)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, side, side)
    gl.bindFramebuffer(gl.FRAMEBUFFER, made.frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made.field, 0)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, made.far)
    return made
  }
  function bind({ at }, slot, name, what) {
    gl.activeTexture(gl.TEXTURE0 + slot)
    gl.bindTexture(gl.TEXTURE_2D, what)
    gl.uniform1i(at(name), slot)
  }
  const free = (picture) => picture.skin && kit?.spare.push(picture)
  // Hand a picture that has just been unpacked to the graphics card, with its distances if it lies in the travel.
  function receive({ i, slot, bitmap }) {
    const side = bitmap.width
    const old = kit.spare.pop()
    const levels = Math.floor(Math.log2(side)) + 1
    slot.skin = old?.skin ?? texture(gl.RGBA8, side, levels, gl.LINEAR)
    slot.map = old?.map
    gl.bindTexture(gl.TEXTURE_2D, slot.skin)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, bitmap)
    gl.generateMipmap(gl.TEXTURE_2D)
    bitmap.close()
    const moment = reel.moments[i]
    if (!kit.inside) return
    const fine = reel.phone ? 640 : 1024
    slot.view = camera(moment)
    kit.fine = sheet(kit.fine, fine)
    measureOut(kit.fine, slot.view, moment)
    slot.map ??= texture(gl.RG16F, fine, 1, gl.LINEAR)
    kit.out ??= gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, kit.out)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, slot.map, 0)
    gl.useProgram(kit.grown.made)
    bind(kit.grown, 0, 'field', kit.fine.field)
    gl.uniform1i(kit.grown.at('reach'), moment < INKED ? 3 : 2)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }
  let now = 0 // the moment that shows
  let drawn = ''
  let edges = [0, 0, 0, 0]
  function size() {
    const pixel = Math.min(devicePixelRatio || 1, 3)
    const side = Math.min(Math.round(canvas.clientWidth * pixel), small.matches ? 800 : 1280)
    if (canvas.width !== side) {
      canvas.width = canvas.height = side
      drawn = ''
    }
    // Where the picture ends inside the section its content fades out; at the edge of the window it need not.
    const [x, y, w] = [canvas.offsetLeft, canvas.offsetTop, canvas.clientWidth]
    edges = [x > 1, y > 1, x + w < stage.clientWidth - 1, y + w < stage.clientHeight - 1].map(Number)
    Object.assign(notes.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: w + 'px' })
  }
  function draw() {
    if (!reel?.views || !kit) return true
    try {
      if (!prepared()) return false
    } catch (error) {
      console.warn(error)
      leave()
      return true
    }
    // Two pictures a frame at most, so that no frame has to wait
    for (const each of arrived.splice(0, 2)) if (reel.open.get(each.i) === each.slot) receive(each); else each.bitmap.close()
    const { open, moments, views } = reel
    const place = placeOf(now)
    const ready = [...open.keys()].filter((i) => open.get(i).skin)
    if (!ready.length) return
    let a = Math.floor(place)
    let b = Math.min(a + 1, moments.length - 1)
    if (kit.inside) {
      // From any two pictures the house can be seen from here, best from the nearest on either side.
      const some = ready.filter((i) => open.get(i).view)
      if (!some.length) return
      a = Math.max(...some.filter((i) => i <= place))
      b = Math.min(...some.filter((i) => i > place))
      if (!Number.isFinite(a)) a = b
      if (!Number.isFinite(b)) b = a
    } else if (!open.get(a)?.skin || !open.get(b)?.skin) {
      a = b = ready.sort((p, q) => Math.abs(p - place) - Math.abs(q - place))[0]
    }
    const turn = a === b ? 0 : span(now, moments[a], moments[b])
    const name = [now.toFixed(3), a, b, canvas.width, reel.phone].join()
    if (name === drawn) return
    drawn = name
    const use = kit.inside ?? kit.flat
    const view = camera(now)
    if (kit.inside) {
      kit.field = sheet(kit.field, canvas.width)
      measureOut(kit.field, view, now)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    }
    gl.viewport(0, 0, canvas.width, canvas.width)
    gl.bindVertexArray(kit.empty)
    gl.useProgram(use.made)
    bind(use, 0, 'picture0', open.get(a).skin)
    bind(use, 1, 'picture1', open.get(b).skin)
    gl.uniform1f(use.at('turn'), turn)
    gl.uniform1f(use.at('size'), canvas.width)
    gl.uniform1f(use.at('level'), Math.max(0, Math.log2((reel.phone ? 800 : 1280) / canvas.width) - 0.5))
    gl.uniform3fv(use.at('paper'), paper)
    gl.uniform4fv(use.at('sides'), edges)
    // Where the house runs out of the picture it fades into the page: while the roof lifts off and on the way in and
    // out. Inside the room the soft edge closes up, and the picture ends sharply.
    gl.uniform1f(use.at('fade'), Math.max(span(now, 29, 34) * (1 - span(now, 40, 45)), span(now, 92, 97.5) * (1 - span(now, 139, 147))))
    gl.uniform1f(use.at('deep'), 0.16 * (1 - ease(now, 104.5, 110) * (1 - ease(now, 120, 125))) + 1e-4)
    if (kit.inside) {
      bind(use, 2, 'near0', open.get(a).map)
      bind(use, 3, 'near1', open.get(b).map)
      bind(use, 4, 'field', kit.field.field)
      gl.uniform1i(use.at('reach'), now < INKED ? 2 : 1)
      tell(use, 'now', view)
      tell(use, 'from[0]', open.get(a).view)
      tell(use, 'from[1]', open.get(b).view)
    } else gl.uniform3fv(use.at('move'), a === b ? [1, 0, 0] : views[b].slice(1, 4))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    kit = null
  })
  canvas.addEventListener('webglcontextrestored', () => {
    drawn = ''
    arrived = []
    reel?.open.clear()
    try {
      start()
    } catch (error) {
      console.warn(error)
      return leave()
    }
    supply()
    wake()
  })

  let running = false
  let near = false
  let last = 0
  let moved = 0 // when the page last scrolled
  function tick(time) {
    if (!running) return
    const gap = Math.min(80, time - last || 16)
    last = time
    const { top } = hold.getBoundingClientRect()
    const y = clamp(-top / travel(), 0, LENGTH)
    say(y)
    // The drawing is made while the section comes up the screen.
    const aim = top > 0 ? PLOT[0][1] * span(-top / innerHeight, -0.72, -0.04) : momentAt(y)
    const resting = performance.now() - moved > 180
    let goal = aim
    if (resting && aim < DRAWING && reel?.views) {
      // At rest a drawing settles on a whole picture, never between two.
      const { moments } = reel
      const place = placeOf(aim)
      goal = moments[Math.min(Math.round(place), moments.length - 1)]
    }
    if (Math.abs(goal - now) > 0.02) heading = goal > now ? 1 : -1
    now = Math.abs(goal - now) > 45 ? goal : now + (goal - now) * (1 - Math.exp(-gap / (resting ? 140 : 90)))
    if (Math.abs(goal - now) < 0.004) now = clamp(goal, 0, LAST)
    letter(now)
    point(now)
    supply()
    const waiting = draw() === false
    if (waiting) return void requestAnimationFrame(tick)
    if (now === goal && resting && !reel?.busy && !arrived.length) running = false
    if (running) requestAnimationFrame(tick)
  }
  function wake() {
    if (running || !near) return
    running = true
    last = 0
    requestAnimationFrame(tick)
  }
  function leave() {
    running = near = false
    reel = null
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    gl = kit = null
    section.classList.remove('live')
    canvas.remove()
    notes.remove()
    measure.remove()
    stages.forEach((li, i) => {
      li.classList.remove('on')
      li.querySelector('h3').textContent = plain[i]
      li.removeAttribute('style')
    })
    watching.forEach((watch) => watch.disconnect())
    window.ScrollTrigger?.refresh()
  }

  addEventListener('scroll', () => {
    moved = performance.now()
    wake()
  }, { passive: true })
  const watching = [
    // Fetch the pictures one and a half screens before the section arrives.
    new IntersectionObserver(([seen]) => seen.isIntersecting && !reel && load(), { rootMargin: '150% 0px' }),
    new IntersectionObserver(([seen]) => {
      near = seen.isIntersecting
      wake()
    }),
  ]
  new ResizeObserver(() => {
    size()
    wake()
  }).observe(stage)
  small.addEventListener('change', () => {
    if (!reel) return
    // The other pictures have another size, so nothing can be used again.
    for (const { skin, map } of [...reel.open.values(), ...kit.spare]) {
      gl.deleteTexture(skin ?? null)
      gl.deleteTexture(map ?? null)
    }
    kit.spare = []
    arrived.splice(0).forEach(({ bitmap }) => bitmap.close())
    load()
  })
  watching.forEach((watch) => watch.observe(hold))
  say(0)
  letter(0)
  size()
})()
