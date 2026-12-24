// "Our services" on the home page and the services on their own page, shown by moving through the projects.
// Each room is a photograph pushed into depth, seen from where the camera stood. It moves the way the page does:
// the next room rises from below as a sheet over the one before it. Inside every room the camera moves on, so near
// things pass faster than far ones. Scrolling is the only control. Until a photograph has arrived, its colours stand
// there softly (the small picture that every photograph of the page carries with it), so the stage is never empty.
// The list in the page is the real content. This file lays the walk over it, and without WebGL, with reduced
// motion or with data saving on, the list stays as it is. Depth pictures come from scripts/depth.py.
;(() => {
  const root = document.documentElement
  const section = document.querySelector('.walk')
  if (!section || !root.classList.contains('motion') || !window.WebGL2RenderingContext || navigator.connection?.saveData) return

  const small = matchMedia('(max-width: 940px), (pointer: coarse)')
  const mouse = matchMedia('(hover: hover) and (pointer: fine)')
  const $ = (query, scope = section) => scope.querySelector(query)
  const all = (query, scope = section) => [...scope.querySelectorAll(query)]
  const hold = $('.walk-hold')
  const stage = $('.walk-stage')
  const stops = all('.stop')
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))
  const mix = (a, b, t) => a + (b - a) * t
  const span = (t, a, b) => clamp((t - a) / (b - a))
  const ease = (t) => t * t * (3 - 2 * t)

  // The route ------------------------------------------------------------------------------------------
  // Lengths are in screen heights: every room stands still for a moment, then the next one climbs over it.
  // Phones pass one room per service.
  const REST = 0.22
  const CLIMB = 0.75
  // On the Services page more photographs of a service (.tall) come in from the right beside its words while its room
  // stands. They start at a place of the scroll and finish by themselves, so nobody sees them half way. Upright screens
  // show them above the words, one after the other. `first`, `step` and `stay` are screen heights too.
  const upright = matchMedia('(max-width: 940px) and (max-aspect-ratio: 1/1)')
  let pace
  let rooms = []
  let length = 0
  function lay() {
    rooms = all('[data-room]')
      .map((item) => {
        const stop = item.closest('.stop')
        const own = all('[data-room]', stop).indexOf(item)
        const img = all('.stop-photos img', stop)[own]
        const tint = img?.style.backgroundImage.match(/url\("?(data:[^"]+)"?\)/)?.[1]
        const shape = img?.getAttribute('width') / img?.getAttribute('height')
        return { item, stop: stops.indexOf(stop), more: all('.tall', stop), tint, shape, ...JSON.parse(item.dataset.room) }
      })
      .filter((room, i, list) => !small.matches || list.findIndex((r) => r.stop === room.stop) === i)
    // A project left out on phones has no room of its own, so its link goes too.
    all('[data-room]').forEach((item) => (item.hidden = !rooms.some((room) => room.item === item)))
    pace = upright.matches ? { first: 0.14, step: 0.42, stay: 0.5 } : { first: 0.16, step: 0, stay: 0.66 }
    let at = 0
    rooms.forEach((room) => {
      room.at = at
      room.rest = REST * (room.long || 1)
      room.still = room.rest * 0.4
      if (room.more.length) room.rest = pace.first + (room.more.length - 1) * pace.step + pace.stay
      at += room.rest + CLIMB
    })
    // The last room stays under the page, which climbs over it in the same way.
    length = at - CLIMB + 1
    hold.style.height = `calc(${(length + 1).toFixed(3)} * 100svh)`
    // A link to a service (/services/#...) needs a place on the page; the services themselves all fill the same stage.
    rooms.forEach((room) => {
      const stop = stops[room.stop]
      if (stop.id) {
        const id = (stop.dataset.id = stop.id)
        stop.removeAttribute('id')
        hold.append(Object.assign(document.createElement('i'), { className: 'stop-sign', id }))
      }
      const anchor = stop.dataset.id && document.getElementById(stop.dataset.id)
      if (anchor) anchor.style.top = `calc(${(room.at + room.still).toFixed(3)} * 100svh)`
    })
  }
  section.classList.add('live')
  lay()

  // Service index ---------------------------------------------------------------------------------------
  const index = document.createElement('nav')
  index.className = 'walk-index'
  index.setAttribute('aria-label', 'Go to a service')
  index.innerHTML = stops
    .map((stop) => `<button type="button"><span>${$('h2, h3', stop).textContent}</span><i></i></button>`)
    .join('')
  stage.append(index)
  const marks = all('button', index)
  const top = () => hold.getBoundingClientRect().top + scrollY
  const roomOf = (stop) => rooms.find((room) => room.stop === stop)
  let going
  function go(room, quick, later = room.still) {
    going?.kill()
    const from = { y: scrollY }
    const y = top() + (room.at + later) * innerHeight
    if (quick || !window.gsap) return scrollTo({ top: y, behavior: 'instant' })
    going = gsap.to(from, {
      y,
      duration: clamp(Math.abs(y - scrollY) / innerHeight / 2.4, 0.9, 2.6),
      ease: 'power2.inOut',
      onUpdate: () => scrollTo({ top: from.y, behavior: 'instant' }),
    })
  }
  for (const name of ['wheel', 'touchstart', 'keydown']) addEventListener(name, () => going?.kill(), { passive: true })
  // Where auto scroll slows down, and for how many seconds (src/tour.js)
  hold.calm = () => rooms.map((room) => [top() + (room.at + room.rest * 0.5) * innerHeight, 1.3])
  marks.forEach((mark, i) => mark.addEventListener('click', () => go(roomOf(i))))
  // A link reached with the keyboard brings its room into view.
  stops.forEach((stop, i) =>
    stop.addEventListener('focusin', ({ target }) => {
      if (!target.matches(':focus-visible')) return
      const beside = rooms.find((r) => r.stop === i && r.more.includes(target))
      if (beside) return go(beside, true, pace.first + beside.more.indexOf(target) * pace.step + 0.06)
      const room = rooms.find((r) => r.item.contains(target))
      if (room ? !room.item.classList.contains('here') : !stop.classList.contains('on')) go(room || roomOf(i), true)
    }),
  )

  // Text ------------------------------------------------------------------------------------------------
  // The words of a room belong to its photograph: the rising one wipes the old words away and uncovers its own in the
  // same place. `edge` is its top, in pixels from the top of the stage; `up` is how far it has come, from 0 to 1.
  let shown = ''
  let clipped = []
  function say(i, up, edge) {
    const room = rooms[i]
    const next = up > 0 ? rooms[i + 1] : null
    const same = next?.stop === room.stop
    const turn = room.more.length ? 0.15 : 0.46
    const main = next && up > turn ? next : room
    const link = next && up > (same ? 0.2 : turn) ? next : room
    const state = [i, main.stop, link.item === room.item, Boolean(next)].join()
    if (state !== shown) {
      shown = state
      stops.forEach((stop, n) => {
        stop.classList.toggle('on', n === main.stop)
        stop.classList.toggle('part', n === room.stop || n === next?.stop)
      })
      for (const r of rooms) r.item.classList.toggle('here', same || !next ? r === link : r === room || r === next)
      marks.forEach((mark, n) => (n === main.stop ? mark.setAttribute('aria-current', 'true') : mark.removeAttribute('aria-current')))
    }
    raise(i, up)
    const high = stage.clientHeight
    const e = Math.round(clamp(edge, 0, high) * 10) / 10
    const now = []
    const cut = (element, path, shift = 0) => {
      element.style.clipPath = path
      element.lastElementChild.style.transform = shift ? `translate3d(0,${shift.toFixed(1)}px,0)` : ''
      now.push(element)
    }
    if (next && !same) {
      // Photographs beside the words are cut along the round corners of the rising sheet as well.
      const [w, r, y] = [stage.clientWidth, round, edge.toFixed(1)]
      const along = `path("M0 0H${w}V${(edge + r).toFixed(1)}A${r} ${r} 0 0 0 ${w - r} ${y}H${r}A${r} ${r} 0 0 0 0 ${(edge + r).toFixed(1)}Z")`
      cut(stops[room.stop], room.more.length ? along : `inset(0 0 ${(high - e).toFixed(1)}px 0)`, -0.09 * high * up)
      // on phones the marks of the index lie right below the words
      cut(stops[next.stop], `inset(${e}px 0 0 0)`, small.matches ? 0 : (next.more.length ? 0.3 : 0.12) * high * (1 - up))
    }
    for (const element of clipped)
      if (!now.includes(element)) {
        element.style.clipPath = ''
        element.lastElementChild.style.transform = ''
      }
    clipped = now
  }

  // The photographs beside the words (style.css moves them), and the words, which make room for the next ones: those come
  // only when the place is free, never two names at once. The list of services gives way to the photographs.
  function raise(i, up) {
    rooms.forEach((room, n) => {
      if (!room.more.length) return
      const stop = stops[room.stop]
      room.more.forEach((one, k) => one.classList.toggle('in', n === i ? place - room.at > pace.first + k * pace.step : n < i))
      stop.classList.toggle('shown', room.more[0].matches('.in'))
      if (n === i) stop.style.setProperty('--dim', (0.3 * up).toFixed(3))
      if (n === i || n === i + 1) stop.style.setProperty('--gone', (n === i ? span(up, 0.01, 0.15) : 1 - span(up, 0.15, 0.32)).toFixed(3))
    })
    index.classList.toggle('away', !upright.matches && up < 0.15 && Boolean(rooms[i].more[0]?.matches('.in')))
  }

  // Drawing ---------------------------------------------------------------------------------------------
  const NEAR = 0.04
  const DEEP = 40
  const deep = `float deep(float w){return ${((DEEP + NEAR) / (DEEP - NEAR)).toFixed(6)}*w-${((2 * DEEP * NEAR) / (DEEP - NEAR)).toFixed(6)};}`
  const ROOM_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec2 at;
uniform highp sampler2D depth;
uniform float far;
uniform vec3 eye;
uniform vec4 frame;
out vec2 v; out float n; out float ratio;
${deep}
void main(){
  ivec2 size=textureSize(depth,0);
  n=texelFetch(depth,min(ivec2(at*vec2(size)),size-1),0).r;
  float z=1./mix(1./far,1.,n), w=z-eye.z;
  ratio=w/z; v=at;
  vec2 p=vec2(at.x*2.-1.,1.-at.y*2.)*z-eye.xy;
  gl_Position=vec4(frame.xy*w+frame.zw*p,deep(w),w);
}`
  const ROOM_PIXEL = `#version 300 es
precision highp float;
in vec2 v; in float n; in float ratio;
uniform sampler2D photo, soft;
uniform float light, clear, over;
uniform vec2 size, sheet, shade;
uniform vec3 quiet;
out vec4 color;
// a sheet of the page: everything below sheet.x (in pixels from the bottom), with corners of radius sheet.y
float corner(){
  vec2 q=vec2(abs(gl_FragCoord.x-size.x*.5)-size.x*.5+sheet.y,gl_FragCoord.y-sheet.x+sheet.y);
  return clamp(.5-(length(max(q,0.))+min(max(q.x,q.y),0.)-sheet.y),0.,1.);
}
void main(){
  if(ratio<=.02) discard;
  vec2 ndc=gl_FragCoord.xy/size*2.-1.;
  // darker where the text stands (bottom left) and behind the index (bottom right, not on phones)
  float under=.78*smoothstep(quiet.z+shade.x,quiet.z-.64,ndc.y)*(quiet.x>1.?1.:mix(1.,.55,smoothstep(-.4,.7,ndc.x)));
  float aside=.6*smoothstep(quiet.x-.5,quiet.x,ndc.x)*smoothstep(quiet.y+.5,quiet.y,ndc.y);
  // and behind the name of the section (top left), where it has one
  float above=shade.y*smoothstep(.5,1.,ndc.y)*smoothstep(.5,-.7,ndc.x);
  float lit=.9-max(max(under,aside),above);
  // the next sheet throws a little shade on this one; its top is at over
  if(over>0.) lit*=1.-.5*exp(-max(gl_FragCoord.y-over,0.)/(size.y*.045));
  vec3 paint=clear<1.?texture(soft,v).rgb:vec3(0.);
  if(clear>0.) paint=mix(paint,texture(photo,v).rgb,clear);
  color=vec4(paint*lit*light,corner());
}`
  let canvas, gl, roomProgram, mesh, plain
  function program(vertex, pixel) {
    const p = gl.createProgram()
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, pixel],
    ]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(p, shader)
    }
    gl.linkProgram(p)
    return { p, u: {} }
  }
  // The browser translates the programs in the background. Asking for the result too early would hold up the page.
  let prepared = false
  function prepare() {
    if (prepared) return true
    const { p, u } = roomProgram
    const quietly = gl.getExtension('KHR_parallel_shader_compile')
    if (quietly && !gl.getProgramParameter(p, quietly.COMPLETION_STATUS_KHR)) return false
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join(' '))
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i)
      u[name] = gl.getUniformLocation(p, name)
    }
    return (prepared = true)
  }
  function grid(columns, rows) {
    const points = new Float32Array((columns + 1) * (rows + 1) * 2)
    for (let y = 0, i = 0; y <= rows; y++) for (let x = 0; x <= columns; x++) (points[i++] = x / columns), (points[i++] = y / rows)
    const faces = new Uint32Array(columns * rows * 6)
    for (let y = 0, i = 0; y < rows; y++)
      for (let x = 0; x < columns; x++) {
        const a = y * (columns + 1) + x
        const b = a + columns + 1
        faces[i] = a
        faces[i + 1] = faces[i + 4] = b
        faces[i + 2] = faces[i + 3] = a + 1
        faces[i + 5] = b + 1
        i += 6
      }
    return { ...shape(points, faces), columns, rows }
  }
  function shape(points, faces) {
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW)
    gl.bindVertexArray(null)
    return { vao, count: faces.length }
  }
  function open() {
    canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    gl = canvas.getContext('webgl2', { alpha: false, antialias: true, failIfMajorPerformanceCaveat: true, powerPreference: 'high-performance' })
    if (!gl) return false
    canvas.style.visibility = 'hidden' // black until something is drawn
    stage.prepend(canvas)
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault()
      rooms.forEach((room) => (room.ready = room.asked = room.failed = room.hint = null))
      lost = setTimeout(leave, 4000)
    })
    canvas.addEventListener('webglcontextrestored', () => {
      clearTimeout(lost)
      set()
      supply()
      wake()
    })
    set()
    return true
  }
  let lost
  function set() {
    prepared = false
    roomProgram = program(ROOM_VERTEX, ROOM_PIXEL)
    mesh = small.matches ? grid(200, 150) : grid(320, 240)
    // An even depth, for the time before a photograph has its own
    plain = texture(4)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([128]))
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    rooms.forEach(hint)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    gl.clearColor(0.106, 0.102, 0.094, 1)
    size()
  }
  // Give the page back its list.
  function leave() {
    running = false
    section.classList.remove('live')
    hold.style.height = ''
    say(0, 0, 0)
    stops.forEach((stop) => stop.classList.remove('on', 'part'))
    all('[data-room]').forEach((item) => (item.hidden = false))
    all('.stop-sign').forEach((sign) => sign.remove())
    stops.forEach((stop) => stop.dataset.id && (stop.id = stop.dataset.id))
    canvas?.remove()
    index.remove()
    window.ScrollTrigger?.refresh()
  }

  // Rooms are fetched one after another, starting with the nearest ---------------------------------------
  const picture = async (name) => {
    const answer = await fetch(`${section.dataset.pictures}${name}.webp${section.dataset.version}`)
    if (!answer.ok) throw new Error(name)
    return createImageBitmap(await answer.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  }
  // 256 levels are too few for a long floor, so the steps are smoothed within half a level. Real edges stay.
  async function smooth(source, w, h) {
    let from = new Float32Array(w * h)
    for (let i = 0; i < from.length; i++) from[i] = source[i * 4 + 1] / 255
    const HALF = 0.5 / 255
    const first = from.slice()
    let to = from.slice()
    for (let pass = 0; pass < 7; pass++) {
      for (let y = 1; y < h - 1; y++)
        for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
          const m = (from[i - 1] + from[i + 1] + from[i - w] + from[i + w]) / 4
          const f = first[i]
          to[i] = m > f + HALF ? f + HALF : m < f - HALF ? f - HALF : m
        }
      ;[from, to] = [to, from]
      await pause()
    }
    return from
  }
  // Work that keeps the graphics card busy waits for a moment in which nobody scrolls, or until the section is close.
  let scrolled = 0
  addEventListener('scroll', () => (scrolled = performance.now()), { passive: true })
  const calm = (close = 0.6) =>
    new Promise((done) => {
      const look = () => {
        if (performance.now() - scrolled > 180 || hold.getBoundingClientRect().top < innerHeight * close) done()
        else setTimeout(look, 50)
      }
      look()
    })
  const pause = () => new Promise((done) => (window.requestIdleCallback ? requestIdleCallback(done, { timeout: 120 }) : setTimeout(done, 16)))
  function texture(unit) {
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return t
  }
  function paint(bitmap) {
    const t = texture(4)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bitmap)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    const fine = gl.getExtension('EXT_texture_filter_anisotropic')
    if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 4)
    bitmap.close()
    return t
  }
  // The colours of a photograph, from the small picture in the page
  async function hint(room) {
    if (room.hint || !room.tint) return
    const small = Object.assign(new Image(), { src: room.tint })
    await small.decode().catch(() => {})
    if (!small.naturalWidth || room.hint || gl.isContextLost()) return
    const sheet = Object.assign(document.createElement('canvas'), { width: 96, height: Math.round((96 * small.naturalHeight) / small.naturalWidth) })
    const pen = sheet.getContext('2d')
    pen.imageSmoothingQuality = 'high'
    pen.filter = 'blur(3px)'
    pen.drawImage(small, -3, -3, sheet.width + 6, sheet.height + 6)
    const t = texture(4)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    room.hint = { photo: t, ratio: room.shape }
    wake()
  }
  async function load(room) {
    room.asked = true
    const [photo, map] = await Promise.all([picture(room.photo + (small.matches ? '-s' : '')), picture(room.photo + '-map')])
    const { width: w, height: h } = map
    const sheet = window.OffscreenCanvas ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h })
    const pen = sheet.getContext('2d', { willReadFrequently: true })
    pen.drawImage(map, 0, 0)
    map.close()
    const data = pen.getImageData(0, 0, w, h).data
    await pause()
    const depth = await smooth(data, w, h)
    await calm()
    if (gl.isContextLost()) return
    const ready = { ratio: photo.width / photo.height }
    ready.depth = texture(4)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, depth)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    await pause()
    ready.photo = paint(photo)
    ready.since = performance.now()
    room.ready = ready
    wake()
  }
  let loading = 0
  async function supply() {
    if (loading > 1 || !gl || gl.isContextLost()) return
    const here = clamp(now(), 0, rooms.length - 1)
    const next = rooms.map((room, i) => [room, i]).filter(([room]) => !room.asked).sort((a, b) => cost(a[1]) - cost(b[1]))[0]
    function cost(i) { return i >= here - 0.5 ? i - here : 20 + here - i }
    if (!next) return
    loading++
    supply() // two at a time
    try {
      await load(next[0])
    } catch (error) {
      next[0].failed = true
    }
    loading--
    if (rooms.every((room) => room.failed || !room.asked) && rooms.some((room) => room.failed)) return leave()
    supply()
  }

  // One frame --------------------------------------------------------------------------------------------
  let place = 0 // where the visitor is, in screen heights along the route
  let aim = 0
  let below = 1 // how far the stage still has to rise to fill the window, from 1 to 0
  let sway = [0, 0]
  let look = [0, 0]
  let sharp = 1
  let running = false
  let near = false
  let last = 0
  const slow = []
  const now = () => {
    let i = rooms.length - 1
    while (i > 0 && place < rooms[i].at) i--
    return i
  }
  function size() {
    if (!canvas) return
    const pixel = Math.min(devicePixelRatio || 1, small.matches ? 1.5 : 2) * sharp
    const w = Math.round(stage.clientWidth * pixel)
    const h = Math.round(stage.clientHeight * pixel)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      // Where the text begins, from -1 to 1: left and top of the index, top of the tallest service text
      const x = (n) => (n / stage.clientWidth) * 2 - 1
      const y = (n) => 1 - (n / stage.clientHeight) * 2
      tops = stops.map((stop) => y(stop.lastElementChild.offsetTop))
      quiet = [
        small.matches ? 2 : x(Math.min(...marks.map((mark) => mark.offsetLeft))),
        y(marks[0].offsetTop),
        Math.max(...tops),
      ]
      round = clamp(innerWidth * 0.028, 22, 48) // as --sheet in style.css
    }
  }
  let quiet = [0.5, -0.4, -0.35]
  let tops = []
  let round = 0
  // How a room is seen. `arrive` and `leave` go from 0 to 1 while its own sheet and the next one climb, `lived`
  // from 0 to 1 over all of it. The camera moves on through the room and comes down, so everything in it travels upwards with
  // the page: far things slowly, near things faster, and the sheet itself fastest.
  const OVER = 1.07
  const SLIDE = 0.22
  const LIFT = 0.2
  function view(room, arrive, leave, lived) {
    // The first room comes with the page and has no sheet of its own to hide behind, so it fills the stage from the
    // start: it does not slide, and the camera comes down only as far as the spare edge of the photograph allows.
    const first = room === rooms[0]
    const slide = first ? leave : leave + arrive - 1
    const lift = first ? 0.05 * (1 - arrive) - LIFT * leave : LIFT * (1 - arrive - leave)
    const wide = canvas.width / canvas.height
    const { ratio } = room.ready || room.hint
    const hx = Math.max(1, ratio / wide) * OVER
    const hy = (hx * wide) / ratio
    const [fx, fy] = (small.matches && room.tall) || room.focus || [0.5, 0.5]
    const down = clamp(fy + (lived - 0.5) * (room.drift ?? 0.3))
    const step = room.walk * lived
    const door = [room.aim[0] * 2 - 1, 1 - room.aim[1] * 2]
    const eye = [door[0] * step, door[1] * step + lift, step]
    const f = [(hx / OVER - 1) * (1 - 2 * fx), (1 - hy / OVER) * (1 - 2 * down) + 2 * SLIDE * slide, hx, hy]
    for (const k of [0, 1]) {
      const move = look[k] * 0.07
      eye[k] += move
      f[k] += (f[k + 2] * move) / Math.max(1, 3 - step)
    }
    return { f, eye }
  }
  function draw(room, { f, eye }, sheet, light, over = 0) {
    const { p, u } = roomProgram
    const { ready, hint } = room
    const clear = ready ? (hint ? late(room) : 1) : 0
    if (ready && clear < 1) settling = true
    gl.useProgram(p)
    gl.bindVertexArray(mesh.vao)
    gl.uniform1f(u.far, room.far)
    gl.uniform3fv(u.eye, eye)
    gl.uniform4fv(u.frame, f)
    gl.uniform2fv(u.sheet, sheet)
    // The words of a service on its own page stand higher, so their shade begins closer to them.
    const alone = room.more.length > 0
    gl.uniform3f(u.quiet, quiet[0], quiet[1], alone ? tops[room.stop] : quiet[2])
    gl.uniform2f(u.shade, alone && !small.matches ? 0.16 : 0.6, alone ? 0 : 0.5)
    gl.uniform1f(u.light, light)
    gl.uniform1f(u.clear, clear)
    gl.uniform1f(u.over, over)
    gl.uniform2f(u.size, canvas.width, canvas.height)
    gl.uniform1i(u.depth, 0)
    gl.uniform1i(u.photo, 1)
    gl.uniform1i(u.soft, 2)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, ready ? ready.depth : plain)
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D, (hint || ready).photo)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, (ready || hint).photo)
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0)
  }
  // A photograph that arrives late comes up out of its soft colours.
  const late = (room) => ease(clamp((performance.now() - room.ready.since) / 500))
  // From the moment a room appears to the moment the next one has covered it
  const life = (i, at) => clamp((at - rooms[i].at + CLIMB) / (CLIMB + rooms[i].rest + (rooms[i + 1] ? CLIMB : 1)))
  let settling = false
  function frame() {
    const { width: w, height: h } = canvas
    const px = w / stage.clientWidth
    const high = stage.clientHeight
    const corners = round * px
    gl.viewport(0, 0, w, h)
    gl.disable(gl.SCISSOR_TEST)
    gl.disable(gl.BLEND)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    const i = now()
    const room = rooms[i]
    const next = rooms[i + 1]
    const up = span(place, room.at + room.rest, next ? next.at : length)
    settling = false

    // The first room arrives with the page: its sheet is the section itself.
    const seen = (one) => one?.ready || one?.hint
    const edge = seen(next) ? up * (h + corners) : 0
    if (seen(room)) draw(room, view(room, i ? 1 : 1 - below, up, life(i, place - (i ? 0 : below * CLIMB))), [h + 1, 0], 1 - 0.3 * up, edge)
    if (!next || !up) return say(i, 0, 0)

    // The next room climbs over it. Its corners leave the window at the top.
    if (edge) {
      gl.enable(gl.BLEND)
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(0, 0, w, Math.min(h, Math.ceil(edge) + 1))
      gl.clear(gl.DEPTH_BUFFER_BIT)
      draw(next, view(next, up, 0, life(i + 1, place)), [edge, corners], 1)
    }
    say(i, up, high - (up * (h + corners)) / px)
  }

  // Frames are drawn only while the section is on screen and something moves.
  function tick(time) {
    if (!running) return
    const gap = Math.min(80, time - last || 16)
    last = time
    const box = hold.getBoundingClientRect()
    aim = clamp(-box.top / innerHeight, 0, length)
    below = clamp(box.top / innerHeight)
    const along = 1 - Math.exp(-gap / 85)
    place = Math.abs(aim - place) > 3 && !going?.isActive() ? aim : mix(place, aim, along)
    look = look.map((n, k) => mix(n, sway[k], 1 - Math.exp(-gap / 240)))
    if (Math.abs(aim - place) < 0.0004) place = aim
    size()
    if (gl.isContextLost()) running = false
    else if (built()) {
      frame()
      canvas.style.visibility = ''
      judge(gap)
      if (place === aim && look.every((n, k) => Math.abs(n - sway[k]) < 0.002) && below === was && !settling) running = false
      was = below
    }
    if (running) requestAnimationFrame(tick)
  }
  function built() {
    try {
      return prepare()
    } catch (error) {
      console.error(error)
      leave()
    }
  }
  let was = -1
  let opening = false
  // If this computer cannot keep up, draw fewer pixels rather than fewer frames.
  function judge(gap) {
    slow.push(gap)
    if (slow.length < 40) return
    slow.sort((a, b) => a - b)
    if (slow[20] > 21 && sharp > 0.55) sharp *= 0.8
    slow.length = 0
  }
  function wake() {
    if (running || !near || !gl) return
    running = true
    last = 0
    slow.length = 0
    requestAnimationFrame(tick)
  }

  addEventListener('scroll', wake, { passive: true })
  addEventListener('resize', wake, { passive: true })
  for (const one of [small, upright])
    one.addEventListener('change', () => {
      lay()
      window.ScrollTrigger?.refresh()
      supply()
      wake()
    })
  stage.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || !mouse.matches) return
    sway = [(event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2]
    wake()
  })
  stage.addEventListener('pointerleave', () => {
    sway = [0, 0]
    wake()
  })
  // Start four screens before the section arrives, while the map above it is being read.
  new IntersectionObserver(
    async ([seen]) => {
      if (!seen.isIntersecting || gl || opening) return
      opening = true
      await calm(1.2)
      try {
        if (!open()) return leave()
      } catch (error) {
        console.error(error)
        return leave()
      }
      supply()
    },
    { rootMargin: '400% 0px' },
  ).observe(hold)
  new IntersectionObserver(([seen]) => {
    near = seen.isIntersecting
    wake()
  }).observe(hold)
})()
