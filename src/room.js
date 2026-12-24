// The opening of the About page: the reception of LBS's office, made in front of the visitor.
// It is drawn, and as the page opens a level line rises through the room and leaves it finished behind, with the lamps
// coming on. Then the room tells about the company, one thought at a time: the lamps go out for the first, and come back
// part by part with the others, while the visitor walks past the painted wall and the letters. After that the line passes
// five more times, once for each trade in the team, and leaves what that trade makes: the drawing, the white model, the
// measured drawing, the frame with its wiring, and the room.
// The pictures are rendered by scripts/reception from one model and one point of view. `far` holds the distance of every
// pixel, so the line can run over the desk and along the wall at its true height, and the room has depth when the
// pointer moves. The list in the page is the real content: with reduced motion, data saving or no WebGL it stays as it
// is, with a still picture for every trade.
;(() => {
  const root = document.documentElement
  const section = document.querySelector('.making')
  if (!section || !root.classList.contains('motion')) return
  const head = document.querySelector('.site-head')
  const leave = () => {
    section.classList.add('plain')
    head.classList.remove('on-paper')
    window.ScrollTrigger?.refresh()
  }
  if (!window.WebGL2RenderingContext || !window.createImageBitmap || navigator.connection?.saveData) return leave()

  const $ = (query) => section.querySelector(query)
  const hold = $('.making-hold')
  const stage = $('.making-stage')
  const words = $('.making-words')
  const tales = [words, ...section.querySelectorAll('.tale')] // the motto, the texts about the company, and "One team, five trades"
  const trades = [...section.querySelectorAll('.trades > li')]
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))
  const mix = (a, b, t) => a + (b - a) * t
  const ease = (t) => t * t * (3 - 2 * t)
  const tall = matchMedia('(max-aspect-ratio: 9/10)')
  const large = matchMedia('(min-width: 1750px), (min-width: 1200px) and (min-resolution: 1.3dppx), (max-aspect-ratio: 9/10) and (min-width: 600px)')
  const mouse = matchMedia('(hover: hover) and (pointer: fine)')

  // The plot, in screen heights: where each text takes the place of the one before it, from where to where the line rises
  // for each trade, and when the lamps come on at the end
  const TURNS = [0.2, 1, 1.8, 2.6]
  const TOLD = 3.26 // the texts take this long
  const RISES = [[0.14, 0.95], [1.36, 2.12], [2.5, 3.2], [3.58, 4.34], [4.72, 5.44]].map((rise) => rise.map((y) => y + TOLD))
  const LAMPS = [5.36, 6].map((y) => y + TOLD)
  const LENGTH = 6.3 + TOLD // and one more, in which the founders climb over it: see .making-hold in style.css
  const RESTS = [1.16, 2.3, 3.38, 4.52, 6.1].map((y) => y + TOLD)
  // For the motto and each text: how much light there is in the meeting room and at the desk,
  const GLOW = [[1, 1], [0.04, 0.04], [1, 0.1], [0.22, 1], [1, 1]]
  // and where the visitor stands: how near, and towards which point of the window (from the top left)
  const STANDS = {
    wide: [[1, 0.5, 0.4], [1.05, 0.7, 0.3], [1.16, 0, 0.22], [1.24, 1, 0.24], [1, 0.5, 0.4]],
    tall: [[1, 0.5, 0.3], [1.05, 0.5, 0.25], [1.14, 0, 0.22], [1.16, 0.9, 0.2], [1, 0.5, 0.3]],
  }
  const LETTERS = { wide: 0.925, tall: 0.79 } // where the name on the wall ends in the picture; the window never cuts it
  const LIGHT = [false, true, true, true, false, false] // stages that stand on light ground, and take dark words
  const OVERSCAN = 1.04
  // How the room was seen: scripts/reception/model.js, VIEWS
  const VIEWS = {
    wide: { eye: [0, -5.7, 1.58], lens: [0.62, 0.34875], shift: [0.02, -0.055], ratio: 16 / 9, at: [0.84, 0.5] },
    tall: { eye: [1.55, -6.6, 1.6], lens: [0.36, 0.54], shift: [0.02, -0.155], ratio: 2 / 3, at: [0.6, 0.62] },
  }
  const HIGH = 2.92
  const BACK = 4.4
  let view

  const VERTEX = `#version 300 es
  void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(p * 4. - 1., 0, 1); }`
  const FRAGMENT = `#version 300 es
  precision highp float;
  uniform vec2 size;
  uniform vec4 fit;        // from the window to the picture: scale and offset, both from the top left
  uniform vec2 lens, shift, near; // near: where the floor and the ceiling come into the picture
  uniform vec3 eye, step_; // step_: how far the visitor has moved to the side and up, and the distance that stays still
  uniform sampler2D far, lines, clay, frame, finished, unlit;
  uniform int was, now;
  uniform float level, lamps, px, bar; // bar: the height of the header
  uniform vec2 glow;       // the light in the meeting room and at the desk while the texts are read
  uniform vec3 stand;      // the point the visitor walks towards, and how near it has come
  uniform vec4 quiet, names, top; // how far the words reach: the motto and the trades (across, up); the index; the heading
  out vec4 color;
  const vec3 PAPER = vec3(.9686, .9647, .9529), INK = vec3(.106, .102, .094), CLAY = vec3(.7255, .3843, .2353), DARK = vec3(.066, .062, .056);

  vec3 place(vec2 uv, float d) { vec2 v = vec2(uv.x * 2. - 1., 1. - uv.y * 2.) * lens + shift; return eye + vec3(v.x, 1., v.y) / d; }
  // When the line reaches a point: along the floor to the wall, up the wall, and back over the ceiling
  float order(vec3 p) {
    float wall = .30 * clamp((p.y - near.x) / (${BACK} - near.x), 0., 1.) + .52 * clamp(p.z / ${HIGH}, 0., 1.);
    float roof = .82 + .18 * (1. - clamp((p.y - near.y) / (${BACK} - near.y), 0., 1.));
    return mix(wall, roof, smoothstep(2.80, 2.90, p.z));
  }
  // The point of the picture that is seen here when the visitor steps aside: the nearest surface along the line of sight
  vec2 seen(vec2 uv) {
    vec2 k = vec2(step_.x, -step_.y) / (2. * lens);
    if (abs(k.x) + abs(k.y) < 1e-5) return uv;
    float a = .275; vec2 q = uv;
    for (int i = 0; i < 12; i++) {
      q = uv + k * (a - step_.z); float d = texture(far, q).r;
      if (d >= a) { float b = a + .016; for (int j = 0; j < 4; j++) { float m = (a + b) * .5; if (texture(far, uv + k * (m - step_.z)).r >= m) a = m; else b = m; } return uv + k * (a - step_.z); }
      a -= .016;
    }
    return q;
  }
  // Behind the words the picture steps back: to a shade in the finished room, to paper on the drawings
  float calm(int n, vec2 at) {
    vec2 far_ = n == 0 ? quiet.xy : quiet.zw; float up = 1. - at.y, k = n > 0 && n < 4 ? 1. : .68; // lines need more distance than shades
    float words = (1. - smoothstep(far_.x * k, far_.x * 1.3, at.x)) * (1. - smoothstep(far_.y * k * 1.02, far_.y * 1.42, up));
    if (n == 0) return words;
    if (n == 1) words = max(words, 1. - smoothstep(bar * .8, bar * 1.3, at.y));
    float index = smoothstep(names.x, names.y, at.x) * (1. - smoothstep(names.z, names.w, up)) * .9;
    float title = (1. - smoothstep(top.x, top.y, at.x)) * smoothstep(top.z, top.w, up) * .92;
    return max(words, max(index, title));
  }
  vec3 shade(int n, vec3 c, vec2 at) { float up = 1. - at.y; return mix(c, DARK, clamp(calm(n, at) * .68 + .26 * (1. - smoothstep(.0, .5, up)), 0., .84)); }
  vec3 pale(int n, vec3 c, vec2 at, float much) { return mix(c, PAPER, calm(n, at) * much); }
  vec3 stage(int n, vec2 uv, vec2 at, vec3 p) {
    if (n == 0 || n == 5) {
      float lit = clamp(lamps * 1.7 - clamp((4. - p.x) / 9.5, 0., 1.) * .7, 0., 1.); lit = lit * lit * (3. - 2. * lit);
      if (n == 0) lit *= mix(glow.x, glow.y, smoothstep(-.9, 1.1, p.x));
      vec3 c = lit <= 0. ? texture(unlit, uv).rgb : lit >= 1. ? texture(finished, uv).rgb : mix(texture(unlit, uv).rgb, texture(finished, uv).rgb, lit);
      return shade(n, c, at);
    }
    if (n == 4) return shade(n, texture(frame, uv).rgb, at);
    if (n == 2) return pale(n, texture(clay, uv).rgb * vec3(1., .996, .984), at, .86);
    vec4 l = texture(lines, (uv - fit.zw) / fit.xy);
    if (n == 1) return pale(n, mix(PAPER, INK, l.r), at, .96);
    vec3 c = mix(texture(clay, uv).rgb, PAPER, .42); c = mix(c, INK, l.r * .8); c = mix(c, CLAY, l.g); return pale(n, c, at, .94);
  }
  void main() {
    vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size, uv = seen(((at - stand.xy) / stand.z + stand.xy) * fit.xy + fit.zw);
    vec3 p = place(uv, texture(far, uv).r);
    if (level >= 1.) { color = vec4(stage(now, uv, at, p), 1); return; }
    if (level <= 0.) { color = vec4(stage(was, uv, at, p), 1); return; }
    float s = order(p), w = fwidth(s), g = clamp(w, 2e-4, .004), t = mix(-.03, 1.04, level), e = (t - s) / g;
    float k = clamp(e + .5, 0., 1.);
    vec3 a = k < 1. ? stage(was, uv, at, p) : vec3(0), b = k > 0. ? stage(now, uv, at, p) : vec3(0), c = mix(a, b, k);
    // the line itself, and the light it throws on what is near it
    float there = smoothstep(0., .05, level) * smoothstep(1., .94, level) * (1. - smoothstep(.006, .03, w));
    float core = exp(-e * e / (1.6 * px * px)), glow = exp(-abs(t - s) * 34.), dim = 1. - dot(c, vec3(.3, .59, .11));
    c = mix(c, mix(CLAY, vec3(1., .74, .50), dim * .8), core * there * .95);
    c = mix(c, c * vec3(1., .80, .68), glow * .30 * there * (1. - dim)) + vec3(1., .45, .20) * glow * there * dim * .20;
    color = vec4(c, 1);
  }`

  // Setting up ------------------------------------------------------------------------------------------
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })
  if (!gl) return leave()
  const NAMES = ['far', 'lines', 'clay', 'frame', 'finished', 'unlit']
  const at = {}
  let program
  const shader = (type, source) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    return s
  }
  const linking = gl.createProgram()
  gl.attachShader(linking, shader(gl.VERTEX_SHADER, VERTEX))
  gl.attachShader(linking, shader(gl.FRAGMENT_SHADER, FRAGMENT))
  gl.linkProgram(linking)
  const quietly = gl.getExtension('KHR_parallel_shader_compile')
  const pause = (ms) => new Promise((done) => setTimeout(done, ms))
  async function compiled() {
    while (quietly && !gl.getProgramParameter(linking, quietly.COMPLETION_STATUS_KHR)) await pause(12)
    if (!gl.getProgramParameter(linking, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(linking) || 'The room cannot be drawn')
    program = linking
    gl.useProgram(program)
    for (const name of ['size', 'fit', 'lens', 'shift', 'near', 'eye', 'step_', 'was', 'now', 'level', 'lamps', 'px', 'bar', 'quiet', 'names', 'top', 'glow', 'stand']) at[name] = gl.getUniformLocation(program, name)
    NAMES.forEach((name, i) => gl.uniform1i(gl.getUniformLocation(program, name), i))
  }
  const textures = {}
  function texture(name, smooth = true) {
    const t = (textures[name] ??= gl.createTexture())
    gl.activeTexture(gl.TEXTURE0 + NAMES.indexOf(name))
    gl.bindTexture(gl.TEXTURE_2D, t)
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  }
  const { pictures, version } = section.dataset
  const picture = async (name) => {
    const answer = await fetch(pictures + name + '.webp' + version)
    if (!answer.ok) throw new Error(name + ' is missing')
    return createImageBitmap(await answer.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  }
  let distances // on this side too, to know where the line crosses the words
  const loaded = {}
  let turn = 0 // rises when the window changes between wide and tall, so that late pictures of the other view are dropped
  async function load(name, full = large.matches) {
    const mine = turn
    const kind = tall.matches ? 'tall' : 'wide'
    const bitmap = await picture(`${name === 'far' ? 'depth' : name}-${kind}${name !== 'far' && !full ? '-s' : ''}`)
    if (mine !== turn || gl.isContextLost()) return
    if (name === 'far') {
      const { width: w, height: h } = bitmap
      const pen = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true })
      pen.drawImage(bitmap, 0, 0)
      const data = pen.getImageData(0, 0, w, h).data
      const all = new Float32Array(w * h)
      for (let i = 0; i < all.length; i++) all[i] = (data[i * 4] * 256 + data[i * 4 + 1]) / 65535
      distances = { w, h, all }
      texture('far', false)
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, all)
    } else {
      texture(name)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bitmap)
      gl.generateMipmap(gl.TEXTURE_2D)
    }
    bitmap.close()
    loaded[name] = performance.now()
    wake()
  }

  // The window ------------------------------------------------------------------------------------------
  let fit = [1, 1, 0, 0]
  let near = [0, 0]
  let columns // for the words on the left and the index on the right: how far the line has to rise for each height
  let sharp = 1
  let high = 1
  function size() {
    const pixel = Math.min(devicePixelRatio || 1, tall.matches ? 1.75 : 2) * sharp
    const w = Math.round(stage.clientWidth * pixel)
    const h = Math.round(stage.clientHeight * pixel)
    if (canvas.width === w && canvas.height === h && columns) return
    canvas.width = w
    canvas.height = h
    high = stage.clientHeight
    view = VIEWS[tall.matches ? 'tall' : 'wide']
    const ratio = w / h
    const part = [Math.min(1, ratio / view.ratio) / OVERSCAN, Math.min(1, view.ratio / ratio) / OVERSCAN]
    fit = [...part, (1 - part[0]) * view.at[0], (1 - part[1]) * view.at[1]]
    near = [view.eye[1] + view.eye[2] / (view.lens[1] - view.shift[1]), view.eye[1] + (HIGH - view.eye[2]) / (view.lens[1] + view.shift[1])]
    rule()
    measure()
    draft()
  }
  function order(x, y) {
    const u = x * fit[0] + fit[2]
    const v = y * fit[1] + fit[3]
    const d = distances.all[Math.min(distances.h - 1, (v * distances.h) | 0) * distances.w + Math.min(distances.w - 1, (u * distances.w) | 0)]
    const Y = view.eye[1] + 1 / d
    const Z = view.eye[2] + ((1 - v * 2) * view.lens[1] + view.shift[1]) / d
    const wall = 0.3 * clamp((Y - near[0]) / (BACK - near[0])) + 0.52 * clamp(Z / HIGH)
    const roof = 0.82 + 0.18 * (1 - clamp((Y - near[1]) / (BACK - near[1])))
    return mix(wall, roof, ease(clamp((Z - 2.8) / 0.1)))
  }
  // Where the words stand, as parts of the window, so that the picture is calm there and nowhere else
  let rests
  function measure() {
    const box = stage.getBoundingClientRect()
    const parts = (element) => {
      const range = document.createRange()
      range.selectNodeContents(element)
      const r = range.getBoundingClientRect()
      return [(r.left - box.left) / box.width, (r.right - box.left) / box.width, (box.bottom - r.bottom) / box.height, (box.bottom - r.top) / box.height]
    }
    const told = tales.map(parts)
    const all = trades.map(parts)
    const names = parts(index)
    const small = stage.clientWidth <= 940
    const title = getComputedStyle(trades[0], '::before')
    const line = 1 - (parseFloat(title.top) + 26) / box.height
    const end = (parseFloat(title.left) + parseFloat(title.fontSize) * 11.6) / box.width
    rests = {
      told: told.map((r) => [r[1], r[3]]),
      quiet: [Math.max(...all.map((r) => r[1])), Math.max(...all.map((r) => r[3]))],
      names: small ? [2, 3, 0, 1] : [names[0] - 0.09, names[0] + 0.02, names[3] + 0.01, names[3] + 0.1],
      top: [end + 0.02, end + 0.2, line - 0.1, line - 0.02],
    }
  }
  const ROWS = 240
  function rule() {
    if (!distances) return
    const edge = words.querySelector('h1').getBoundingClientRect().left - stage.getBoundingClientRect().left
    columns = [clamp((edge + 90) / stage.clientWidth), 1 - clamp((edge + 40) / stage.clientWidth)].map((x) => {
      let most = 0
      return Float32Array.from({ length: ROWS + 1 }, (_, i) => (most = Math.max(most, order(x, 1 - i / ROWS))))
    })
  }
  // Where the line stands at that side, in pixels from the top of the stage
  function cut(side, level) {
    if (level <= 0) return high
    if (level >= 1) return 0
    const t = mix(-0.03, 1.04, level)
    const i = columns[side].findIndex((s) => s > t)
    return i < 0 ? 0 : high * (1 - i / ROWS)
  }
  // The drawing, at exactly the size of the window: the room in red, the sizes in green
  function draft() {
    const source = $(`.making-draft.${tall.matches ? 'tall' : 'wide'}`)
    const [, , w] = source.getAttribute('viewBox').split(' ').map(Number)
    const sheet = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height })
    const pen = sheet.getContext('2d')
    const k = canvas.width / fit[0] / w
    pen.fillStyle = '#000'
    pen.fillRect(0, 0, sheet.width, sheet.height)
    pen.setTransform(k, 0, 0, k, -fit[2] * k * w, (-fit[3] * canvas.height) / fit[1])
    pen.globalCompositeOperation = 'lighter'
    pen.lineCap = 'round'
    for (const path of source.querySelectorAll('path')) {
      pen.strokeStyle = path.classList.contains('sizes') ? '#0f0' : '#f00'
      pen.globalAlpha = path.classList.contains('fine') ? 0.52 : 0.92
      pen.lineWidth = Math.max(path.getAttribute('stroke-width') * k, 0.9) / k
      pen.stroke(new Path2D(path.getAttribute('d')))
    }
    texture('lines', false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet)
  }

  // The words follow the line ---------------------------------------------------------------------------
  const ink = words.cloneNode(true) // the motto as it stands on the drawing, before the room is finished
  ink.classList.add('ink')
  ink.setAttribute('aria-hidden', 'true')
  ink.inert = true
  const index = document.createElement('nav')
  index.className = 'walk-index making-index'
  index.setAttribute('aria-label', 'The five trades')
  let going
  function go(i) {
    going?.kill()
    const from = { y: scrollY }
    const y = hold.getBoundingClientRect().top + scrollY + RESTS[i] * innerHeight
    if (!window.gsap) return scrollTo({ top: y, behavior: 'instant' })
    going = gsap.to(from, { y, duration: clamp(Math.abs(y - scrollY) / innerHeight / 0.8, 0.8, 3), ease: 'power1.inOut', onUpdate: () => scrollTo({ top: from.y, behavior: 'instant' }) })
  }
  for (const name of ['wheel', 'touchstart', 'keydown']) addEventListener(name, () => going?.kill(), { passive: true })
  const marks = trades.map((li, i) => {
    const button = document.createElement('button')
    const name = document.createElement('span')
    button.type = 'button'
    name.textContent = li.querySelector('h3').textContent
    button.append(name, document.createElement('i'))
    button.addEventListener('click', () => go(i))
    index.append(button)
    return button
  })
  const clip = (element, top, bottom) => {
    const value = top <= 0 && bottom <= 0 ? '' : `inset(${top.toFixed(1)}px 0 ${Math.max(0, bottom).toFixed(1)}px 0)`
    if (element.style.clipPath !== value) element.style.clipPath = value
  }
  let shown = ''
  const parts = [[-1, ink], ...tales.map((tale) => [0, tale]), ...trades.map((li, i) => [i + 1, li])]
  function say(was, now, level) {
    const y = cut(0, level)
    const y2 = cut(1, level)
    // One text leaves upwards as the next one comes from below, like the names on the map.
    tales.forEach((tale, i) => {
      tale.classList.toggle('past', i < text)
      tale.classList.toggle('next', i > text)
    })
    for (const [n, element] of parts) {
      const on = (n === was && level < 1) || (n === now && level > 0)
      element.classList.toggle('on', on)
      if (!on) element.style.clipPath = ''
      else clip(element, n === was || level >= 1 ? 0 : y, n === was && level > 0 ? high - y : 0)
    }
    const current = level > 0.45 ? now : was
    const key = [was, now, level >= 1 ? 1 : level <= 0 ? 0 : y2 | 0].join()
    if (key === shown) return
    shown = key
    index.classList.toggle('on', now > 0 && (was > 0 || level > 0.3))
    marks.forEach((button, i) => {
      button.classList.toggle('dark', now > 0 && LIGHT[button.offsetTop + 22 > y2 ? now : was])
      if (i === current - 1) button.setAttribute('aria-current', 'true')
      else button.removeAttribute('aria-current')
    })
    // The header stands at the top, where the line arrives last.
    head.classList.toggle('on-paper', was < 0 || now < 1 ? level < 0.93 && was < 0 : LIGHT[level > 0.93 ? now : was])
  }

  // Drawing ---------------------------------------------------------------------------------------------
  let place = 0
  let running = false
  let near_ = true
  let last = 0
  let text = 0 // the motto, or the text that stands in its place
  let mood // the light for it, and how far the shade behind it reaches; both follow in their own time
  let sway = [0, 0]
  let look = [0, 0]
  let begun = 0 // when the line rose for the first time
  let built = false
  const slow = []
  const late = (name) => (loaded[name] ? clamp((performance.now() - loaded[name]) / 700) : 0)
  function scene() {
    if (!built) {
      const time = performance.now() - begun
      const quick = place > 0.02 || scrollY > 30 ? 3 : 1 // a visitor who scrolls does not have to wait
      begun -= (quick - 1) * 16
      const t = clamp(time / 1350)
      const level = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
      const lamps = clamp((time - 980) / 1250)
      if (lamps >= 1) {
        built = true
        section.classList.add('built')
        later()
      }
      return { was: 1, now: 0, level, lamps, faces: [-1, 0], moving: true }
    }
    text = TURNS.filter((y) => place > y).length
    let n = 0
    while (n < RISES.length && place > RISES[n][0]) n++
    if (!n) return { was: 0, now: 0, level: 0, lamps: 1, faces: [0, 0] }
    const [from, to] = RISES[n - 1]
    const need = { 2: 'clay', 3: 'clay', 4: 'frame' }[n]
    const ready = need ? late(need) : 1
    const level = Math.min(clamp((place - from) / (to - from)), ready >= 1 ? 1 : ready * 0.999)
    return { was: n - 1, now: n, level, lamps: n < 5 ? 1 : clamp((place - LAMPS[0]) / (LAMPS[1] - LAMPS[0])), faces: [n - 1, n], moving: ready < 1 && ready > 0 }
  }
  // The visitor walks from one text to the next as the page moves, and stands still where each one is read.
  function stand() {
    const all = STANDS[tall.matches ? 'tall' : 'wide']
    const stops = [0, ...TURNS.map((y, i) => (y + (TURNS[i + 1] ?? RISES[0][0])) / 2)]
    const i = Math.max(0, stops.findLastIndex((y) => place >= y))
    if (i === stops.length - 1) return all[i]
    const t = ease((place - stops[i]) / (stops[i + 1] - stops[i]))
    // The nearer of the two gives the direction, so that the way out and the way in do not cross the room.
    const [a, b] = [all[i], all[i + 1]]
    const near = mix(a[0], b[0], t)
    const weight = (a[0] - 1) * (1 - t) + (b[0] - 1) * t
    const lean = weight > 1e-4 ? ((b[0] - 1) * t) / weight : t
    return whole([near, mix(a[1], b[1], lean), mix(a[2], b[2], lean)])
  }
  function whole([near, x, y]) {
    const end = (LETTERS[tall.matches ? 'tall' : 'wide'] - fit[2]) / fit[0]
    return [near, near > 1.001 ? clamp((end * near - 0.965) / (near - 1), x, 1) : x, y]
  }
  function settle(gap) {
    const goal = [...GLOW[text], ...rests.told[text]]
    mood = mood && gap ? mood.map((n, i) => mix(n, goal[i], 1 - Math.exp(-gap / (i < 2 ? 210 : 150)))) : goal
    if (mood.every((n, i) => Math.abs(n - goal[i]) < 0.002)) mood = goal
    return mood === goal
  }
  function draw(gap) {
    const { was, now, level, lamps, faces, moving } = scene()
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(at.size, canvas.width, canvas.height)
    gl.uniform4fv(at.fit, fit)
    gl.uniform2fv(at.lens, view.lens)
    gl.uniform2fv(at.shift, view.shift)
    gl.uniform2fv(at.near, near)
    gl.uniform3fv(at.eye, view.eye)
    const along = clamp(place / (LENGTH + 1)) // the visitor also walks slowly past while the page moves
    gl.uniform3f(at.step_, look[0] * 0.11 + along * (tall.matches ? 0.08 : 0.17), look[1] * 0.07, tall.matches ? 0.16 : 0.175)
    gl.uniform1i(at.was, was)
    gl.uniform1i(at.now, now)
    gl.uniform1f(at.level, was === now ? 1 : level)
    gl.uniform1f(at.lamps, lamps)
    gl.uniform1f(at.px, canvas.width / stage.clientWidth)
    gl.uniform1f(at.bar, head.offsetHeight / high)
    const still = settle(gap)
    const [a, b] = mood.slice(2)
    const [c, d] = rests.quiet
    gl.uniform4f(at.quiet, a, b, built ? c : a, built ? d : b)
    gl.uniform2f(at.glow, mood[0], mood[1])
    const [nearer, x, y] = stand()
    gl.uniform3f(at.stand, x, y, nearer)
    gl.uniform4f(at.names, ...(built ? rests.names : [2, 3, 0, 1]))
    gl.uniform4f(at.top, ...(built ? rests.top : [-2, -1, 2, 3]))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    say(...faces, was === now ? 0 : level)
    return moving || !still
  }
  function tick(time) {
    if (!running) return
    const gap = Math.min(80, time - last || 16)
    last = time
    if (gl.isContextLost()) return (running = false)
    const box = hold.getBoundingClientRect()
    const aim = clamp(-box.top / innerHeight, 0, LENGTH + 1)
    place = Math.abs(aim - place) > 3 && !going?.isActive() ? aim : mix(place, aim, 1 - Math.exp(-gap / 85))
    look = look.map((n, k) => mix(n, sway[k], 1 - Math.exp(-gap / 240)))
    if (Math.abs(aim - place) < 0.0004) place = aim
    size()
    const moving = draw(gap)
    judge(gap)
    if (!moving && place === aim && look.every((n, k) => Math.abs(n - sway[k]) < 0.002)) running = false
    else requestAnimationFrame(tick)
  }
  // If this computer cannot keep up, draw fewer pixels rather than fewer frames.
  function judge(gap) {
    slow.push(gap)
    if (slow.length < 40) return
    slow.sort((a, b) => a - b)
    if (slow[20] > 21 && sharp > 0.55) sharp *= 0.8
    slow.length = 0
  }
  function wake() {
    if (running || !near_ || !begun) return
    running = true
    last = 0
    slow.length = 0
    requestAnimationFrame(tick)
  }
  addEventListener('scroll', wake, { passive: true })
  addEventListener('resize', wake, { passive: true })
  stage.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || !mouse.matches) return
    sway = [(event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2]
    wake()
  })
  root.addEventListener('pointerleave', () => {
    sway = [0, 0]
    wake()
  })
  new IntersectionObserver(([seen]) => {
    near_ = seen.isIntersecting
    wake()
  }).observe(hold)
  canvas.addEventListener('webglcontextlost', leave)

  // The pictures of the other trades come when the opening is over. The visitor also goes nearer to the walls now, so the
  // larger pictures of the room take the place of the small ones first.
  async function later() {
    try {
      if (!large.matches && mouse.matches) for (const name of ['finished', 'unlit']) await load(name, true)
      for (const name of ['clay', 'frame']) {
        await pause(60)
        await load(name)
      }
    } catch (error) {
      console.error(error)
      leave()
    }
  }
  tall.addEventListener('change', async () => {
    turn++
    for (const name of Object.keys(loaded)) delete loaded[name]
    columns = distances = null
    begun = 0
    running = false
    try {
      await Promise.all(['far', 'finished', 'unlit'].map((name) => load(name)))
      begun = 1
      size()
      wake()
      if (built) later()
    } catch {
      leave()
    }
  })
  // A link or button in the motto brings its screen back when it is reached with the keyboard.
  words.addEventListener('focusin', () => place > 0.3 && scrollTo({ top: hold.getBoundingClientRect().top + scrollY, behavior: 'instant' }))

  const start = performance.now()
  stage.prepend(canvas)
  words.after(ink)
  stage.append(index)
  Promise.all([compiled(), ...['far', 'finished', 'unlit'].map((name) => load(name)), document.fonts.ready])
    .then(async () => {
      if (!root.classList.contains('motion')) return
      // The drawing takes about a second; the room waits for its last line.
      await pause(1000 - (performance.now() - (performance.getEntriesByName('first-contentful-paint')[0]?.startTime || start)))
      size()
      begun = performance.now()
      section.classList.add('live')
      wake()
    })
    .catch((error) => {
      console.error(error)
      leave()
    })
})()
