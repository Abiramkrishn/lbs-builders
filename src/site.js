const $ = (query, root = document) => root.querySelector(query)
const all = (query, root = document) => [...root.querySelectorAll(query)]
const head = $('.site-head')
const toggle = $('.toggle')
const motion = matchMedia('(prefers-reduced-motion: no-preference)')
const menu = $('#menu')
toggle.onclick = () => {
  menu.showModal()
  toggle.setAttribute('aria-expanded', 'true')
}
menu.addEventListener('close', () => toggle.setAttribute('aria-expanded', 'false'))
all('a', menu).forEach((a) => a.addEventListener('click', () => menu.close()))
const menuPhoto = $('.menu-aside img')
all('nav a', menu).forEach((link) => {
  link.onmouseenter = link.onfocus = () => {
    const path = link.dataset.image
    if (!path || !menuPhoto.offsetWidth) return
    menuPhoto.removeAttribute('srcset')
    menuPhoto.src = path
  }
})

// Ease desktop wheels only. Leave touch, keyboard and dialogs to the browser.
const desktopScroll = matchMedia(
  '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
)
let scrollEngine
function syncScroll() {
  scrollEngine?.destroy()
  scrollEngine = null
  if (!desktopScroll.matches) return
  if (!window.Lenis) {
    if (!document.querySelector('#scroll-module')) {
      const script = document.createElement('script')
      script.id = 'scroll-module'
      script.src = '/assets/vendor/lenis.min.js'
      script.onload = syncScroll
      document.head.append(script)
    }
    return
  }
  scrollEngine = new window.Lenis({
    autoRaf: true,
    lerp: 0.115,
    syncTouch: false,
    prevent: (node) =>
      node.matches?.('dialog,textarea,select,video') ||
      Boolean(document.querySelector('dialog[open]')),
  })
}
desktopScroll.addEventListener('change', syncScroll)
syncScroll()
// Auto scroll (src/tour.js) takes over the page: a wheel movement that is still running ends here.
document.addEventListener('tourstart', () => scrollEngine?.scrollTo(window.scrollY, { immediate: true, force: true }))
all('dialog').forEach((dialog) => {
  dialog.addEventListener('beforetoggle', (e) => {
    if (e.newState === 'open') scrollEngine?.scrollTo(window.scrollY, { immediate: true })
  })
})
// Compose each frame from actual scroll positions, even after history navigation.
const stage = $('.stage, .lead, .making, .cover')
head.classList.add('live')
let scheduled = false,
  lastY = 0
const clamp = (n) => Math.max(0, Math.min(1, n))
function measure() {
  scheduled = false
  const y = window.scrollY,
    height = window.innerHeight
  const hide = y > 130 && y > lastY
  if (Math.abs(y - lastY) > 6 || y < 100) {
    head.classList.toggle('away', hide)
    lastY = y
  }
  if (!stage) return head.classList.toggle('solid', y > 8)
  // Below the opening of the Services page it comes back as a bar.
  if (stage.matches('.cover')) return y <= 130 ? head.classList.remove('solid') : (motion.matches && head.classList.contains('away')) || head.classList.add('solid')
  // The header lies on the photograph until the headline, or the section that climbs over it, reaches it. Then it is a bar.
  const bottom = stage.getBoundingClientRect().bottom
  const still = stage.matches('.making') && (!motion.matches || stage.matches('.plain'))
  const next = still ? $('.tales', stage) : stage.matches('.lead, .making') ? stage.nextElementSibling || $('footer') : $('h1', stage)
  head.classList.toggle('solid', next.getBoundingClientRect().top < head.offsetHeight + 12)
  if (!motion.matches || bottom < 0) return
  stage.style.setProperty('--drift', clamp(y / height))
}
function queue() {
  if (!scheduled) {
    scheduled = true
    requestAnimationFrame(measure)
  }
}
for (const event of ['scroll', 'resize', 'load', 'pageshow'])
  window.addEventListener(event, queue, { passive: true })
motion.addEventListener('change', queue)
queue()

function carousel(root, move) {
  const next = $('.next', root)
  if (next) {
    next.onclick = () => move(1)
    $('.prev', root).onclick = () => move(-1)
  }
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') move(-1)
    if (e.key === 'ArrowRight') move(1)
  })
  let x, y
  root.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return
      x = e.touches[0].clientX
      y = e.touches[0].clientY
    },
    { passive: true },
  )
  root.addEventListener(
    'touchend',
    (e) => {
      const dx = e.changedTouches[0].clientX - x
      const dy = e.changedTouches[0].clientY - y
      if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy)) move(dx < 0 ? 1 : -1)
      x = y = undefined
    },
    { passive: true },
  )
}
const hero = $('.hero')
if (hero) {
  const slides = all('.slide')
  const label = $('.current-label')
  const captions = all('a', label)
  const pager = $('.pager')
  const picks = all('.pick', pager)
  const hold = $('.hold', pager)
  let active = 0,
    revision = 0
  const warm = (i) => {
    const img = $('img', slides[i])
    img.loading = 'eager'
    return img.decode().catch(() => {})
  }

  // Each photograph has a turn. The line under its small picture is the clock: when it is full, the next
  // photograph opens. The clock stands still while anything below gives it a reason to.
  const TURN = 6000
  const reasons = new Set(['loading', 'opening', ...(document.hidden ? ['tab'] : [])])
  let clock
  const run = () => (reasons.size ? clock?.pause() : clock ? clock.play() : wind())
  const wait = (reason, on) => {
    reasons[on ? 'add' : 'delete'](reason)
    run()
  }
  function wind() {
    clock?.cancel()
    clock = $('.turn span', picks[active]).animate({ transform: ['scaleX(0)', 'scaleX(1)'] }, { duration: TURN })
    clock.onfinish = () => show(active + 1, false)
    if (reasons.size) clock.pause()
    warm((active + 1) % slides.length)
  }
  async function show(i, asked = true) {
    active = (i + slides.length) % slides.length
    const id = ++revision
    await warm(active)
    if (id !== revision) return
    // Screen readers hear the change only when the visitor made it.
    label.setAttribute('aria-live', asked ? 'polite' : 'off')
    hero.classList.add('changed')
    slides.forEach((s, n) => {
      if (n === active) s.hidden = false
      s.classList.toggle('current', active === n)
      s.setAttribute('aria-hidden', String(active !== n))
      captions[n].hidden = active !== n
      if (active === n) picks[n].setAttribute('aria-current', 'true')
      else picks[n].removeAttribute('aria-current')
    })
    if (clock) wind()
  }
  const step = (delta) => show(active + delta)
  carousel(hero, step)
  picks.forEach((pick, i) => (pick.onclick = () => i !== active && show(i)))

  const stop = (on) => {
    pager.classList.toggle('stopped', on)
    hold.setAttribute('aria-label', on ? 'Play slideshow' : 'Pause slideshow')
    wait('visitor', on)
  }
  hold.onclick = () => stop(!reasons.has('visitor'))
  // Reduced motion starts stopped; the visitor can still press play.
  if (!motion.matches) stop(true)
  motion.addEventListener('change', () => stop(!motion.matches))
  const now = $('.now')
  now.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && wait('pointer', true))
  now.addEventListener('pointerleave', () => wait('pointer', false))
  hero.addEventListener('focusin', (e) => wait('focus', e.target !== hold && e.target.matches(':focus-visible')))
  hero.addEventListener('focusout', () => wait('focus', false))
  document.addEventListener('visibilitychange', () => wait('tab', document.hidden))
  new IntersectionObserver(([entry]) => wait('away', entry.intersectionRatio < 0.35), { threshold: 0.35 }).observe(hero)
  if (document.readyState === 'complete') wait('loading', false)
  else addEventListener('load', () => wait('loading', false), { once: true })
  const opened = () => !document.documentElement.classList.contains('opening')
  if (opened()) wait('opening', false)
  else
    new MutationObserver((_, watch) => {
      if (!opened()) return
      watch.disconnect()
      wait('opening', false)
    }).observe(document.documentElement, { attributeFilter: ['class'] })

  slides.forEach((s) =>
    s.addEventListener('animationend', (event) => {
      if (event.target === s && !s.classList.contains('current')) s.hidden = true
    }),
  )
  const display = $('.showcase')
  let origin
  display.addEventListener('pointerdown', (event) => {
    if (
      event.pointerType !== 'mouse' ||
      event.target.closest('a,button,.now,.hero-copy') ||
      event.button !== 0
    )
      return
    origin = event.clientX
    display.setPointerCapture(event.pointerId)
  })
  display.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || !motion.matches) return
    if (origin !== undefined && Math.abs(event.clientX - origin) > 15)
      display.classList.add('dragging')
  })
  display.addEventListener('click', (event) => {
    if (event.target.closest('a,.now,.hero-copy')) return
    const distance = event.clientX - origin
    origin = undefined
    if (Math.abs(distance) > 42) step(distance < 0 ? 1 : -1)
    else if (!display.classList.contains('dragging')) $('.current-label a:not([hidden])').click()
    display.classList.remove('dragging')
  })
  display.addEventListener('pointercancel', () => {
    origin = undefined
    display.classList.remove('dragging')
  })
}
// The round corners of a sheet straighten as it meets the top of the window.
const sheets = all('.sheet, .story, .town, .town + .reach, .walk-end').map((element) => ({ element }))
let rounding = 0
const straighten = () => {
  rounding = 0
  const reach = Math.max(48, innerWidth * 0.045)
  for (const sheet of sheets) {
    const round = Math.round(Math.min(1, Math.max(0, sheet.element.getBoundingClientRect().top / reach)) * 50) / 50
    if (round !== sheet.round) sheet.element.style.setProperty('--round', (sheet.round = round))
  }
}
for (const type of ['scroll', 'resize']) addEventListener(type, () => (rounding ||= requestAnimationFrame(straighten)), { passive: true })
straighten()
// Link the chosen image to the destination image during native page transitions.
window.addEventListener('pageswap', (event) => {
  if (!event.viewTransition || !motion.matches || !event.activation?.entry) return
  const path = new URL(event.activation.entry.url).pathname
  if (!/^\/projects\/[^/]+\/$/.test(path) || $('.pj-lead')) return // src/projects.js
  const target = all('a[href="' + path + '"]').find(
    (a) => a.getBoundingClientRect().top < innerHeight && a.getBoundingClientRect().bottom > 0,
  )
  const media =
    target?.querySelector('.scene-photo') ||
    target?.closest('.walk-stage')?.querySelector('canvas') ||
    target?.closest('.showcase')
  if (!media) return
  media.style.viewTransitionName = 'project-image'
  const reset = () => media.style.removeProperty('view-transition-name')
  event.viewTransition.finished.then(reset, reset)
})
// Photographs that take one another's place: the new one rises over the old, first its line drawing, then the
// photograph itself, as in "Our services". `box` holds the one on show; the others wait in templates of the section.
function scenery(box) {
  const section = box.closest('section')
  const first = document.createElement('template')
  first.dataset.scene = box.firstElementChild.dataset.scene
  first.content.append(box.firstElementChild.cloneNode(true))
  section.append(first)
  const pause = (ms) => new Promise((done) => setTimeout(done, ms))
  const ready = (img, ms) => Promise.race([img.decode().catch(() => {}), pause(ms)])
  const hidden = 'inset(100% 0 0 0)'
  const EASE = 'cubic-bezier(0.4, 0, 0.1, 1)'
  const rise = (part) => part.animate([{ clipPath: hidden }, { clipPath: 'inset(0 0 0 0)' }], { duration: 950, easing: EASE, fill: 'forwards' }).finished
  return async function arrive(key, quick) {
    if (box.lastElementChild.dataset.scene === key) return
    const fresh = $(`template[data-scene="${key}"]`, section).content.firstElementChild.cloneNode(true)
    const lines = $('.scene-lines', fresh)
    const photo = $('.scene-photo', fresh)
    const image = $('.scene-photo img', fresh)
    all('img', fresh).forEach((img) => (img.loading = 'eager'))
    for (const part of [lines, photo]) part?.style.removeProperty('clip-path')
    box.append(fresh)
    const clear = () => {
      while (box.contains(fresh) && box.firstElementChild !== fresh) box.firstElementChild.remove()
    }
    if (quick || !motion.matches) return clear()
    for (const part of [lines, photo]) if (part) part.style.clipPath = hidden
    fresh.style.background = 'none'
    if (lines) {
      await ready(lines, 800)
      rise(lines).catch(() => {})
      await Promise.all([ready(image, 6000), pause(170)])
    } else await ready(image, 1500)
    image.animate([{ transform: 'translateY(14%)' }, { transform: 'none' }], { duration: 1150, easing: EASE })
    await rise(photo).catch(() => {})
    clear()
  }
}
// The plot on the Services page. A choice answers at once: the building on the plot sinks while the next one rises out of its
// lime plan. All the pictures are fetched and unpacked before anybody chooses.
function plot(stage) {
  const section = stage.closest('section')
  const now = $('.plot-now', stage)
  const paths = { wide: $('.level path', stage), tall: $('.upright path', stage) }
  const template = (key) => $(`template[data-plot="${key}"]`, section)
  const [down, up] = ['82%', '-12%']
  const pause = (ms) => new Promise((done) => setTimeout(done, ms))
  const unpack = (img) => img.decode().catch(() => {})
  const layers = new Map()
  // The picture of a building, made once and kept
  const layer = (key) => {
    if (!layers.has(key)) {
      const copy = document.importNode(template(key).content.firstElementChild, true)
      $('img', copy).loading = 'eager'
      layers.set(key, copy)
    }
    return layers.get(key)
  }
  const buildings = all('template[data-plot]', section).map((t) => t.dataset.plot)
  new IntersectionObserver(
    async ([entry], observer) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      await Promise.all(all('img', stage).map((img) => ((img.loading = 'eager'), unpack(img))))
      if (navigator.connection?.saveData) return
      for (const key of buildings) await unpack($('img', layer(key)))
    },
    { rootMargin: '150% 0px' },
  ).observe(section)
  // The browser may have packed a picture away again: pointing at a name, or touching it, gets it ready.
  $('.kinds', section).addEventListener('pointerover', ({ target }) => {
    const key = target.closest('label')?.firstElementChild.dataset.plot
    if (key) unpack($('img', layer(key)))
  })
  // How far down the edge of a building stands now, also in the middle of a movement
  const edge = (building, still) => (building.matches('.rising, .leaving') ? getComputedStyle(building).getPropertyValue('--cut') : still)
  const move = (building, from, to, duration, easing) => {
    building.getAnimations().forEach((animation) => animation.cancel())
    return building.animate({ '--cut': [from, to] }, { duration, easing, fill: 'forwards' }).finished
  }
  const rest = (building) => {
    building.getAnimations().forEach((animation) => animation.cancel())
    building.classList.remove('rising', 'leaving')
    building.removeAttribute('style')
  }
  let shown = 'home'
  let turn = 0
  return async function build(key, quick) {
    if (key === shown) return
    shown = key
    const mine = ++turn
    const fresh = layer(key)
    const { dataset } = template(key)
    const lime = (from, to, options) => Object.values(paths).map((path) => path.animate({ strokeDashoffset: [from, to] }, { fill: 'forwards', ...options }))
    all('path', stage).forEach((path) => path.getAnimations().forEach((animation) => animation.cancel()))
    for (const view of ['wide', 'tall']) paths[view].setAttribute('d', dataset[view])
    if (quick || !motion.matches) {
      lime(1, 1, { duration: 0 })
      rest(fresh)
      return now.replaceChildren(fresh)
    }
    lime(1, 0, { duration: 340, easing: 'cubic-bezier(0.3, 0.4, 0.3, 1)' })
    for (const old of [...now.children]) {
      if (old === fresh) continue
      const from = edge(old, up)
      old.classList.add('leaving')
      move(old, from, down, 260, 'cubic-bezier(0.4, 0.2, 0.9, 0.7)').then(
        () => (old.remove(), rest(old)),
        () => {},
      )
    }
    const from = fresh.isConnected ? edge(fresh, up) : down
    await Promise.race([unpack($('img', fresh)), pause(5000)])
    if (mine !== turn) return
    fresh.style.setProperty('--cut', from)
    fresh.classList.remove('leaving')
    fresh.classList.add('rising')
    now.append(fresh)
    await move(fresh, from, up, 620, 'cubic-bezier(0.2, 0.55, 0.25, 1)').catch(() => {})
    if (mine !== turn) return
    rest(fresh) // whole now: the edge is taken away, and the lime lines under the building too
    lime(1, 1, { duration: 1 })
  }
}
// The tall photographs on the Services page: the one that is pointed at opens.
for (const row of all('.strips, .talls, .panes')) {
  const strips = [...row.children]
  const beside = row.matches('.talls')
  const moved = beside || row.matches('.panes') // not under a mouse that rests while the page scrolls
  for (const strip of strips) {
    const open = () => strips.forEach((other) => other.classList.toggle('on', other === strip))
    // Beside the words they glide in under a pointer that rests: they open when it really moves, and not before they stand.
    strip.addEventListener(moved ? 'pointermove' : 'pointerenter', ({ pointerType, movementX, movementY }) => {
      if (pointerType !== 'mouse' || strip.matches('.on')) return
      if (!moved || ((movementX || movementY) && getComputedStyle(strip).transform === 'none')) open()
    })
    strip.addEventListener('focusin', open)
    if (row.matches('.panes')) strip.addEventListener('click', open)
  }
  // The opening keeps its choice; beside the words all of them stand equal again.
  if (beside) row.addEventListener('pointerleave', () => strips.forEach((strip) => strip.classList.remove('on')))
}
all('dialog').forEach((d) => {
  $('.dismiss', d).onclick = () => d.close()
  d.onclick = (e) => {
    if (e.target === d) d.close()
  }
})
// The brand film: swap the cover for YouTube's privacy-enhanced player on request.
const cover = $('[data-youtube]')
if (cover)
  cover.onclick = () => {
    const frame = document.createElement('iframe')
    frame.src =
      'https://www.youtube-nocookie.com/embed/' + cover.dataset.youtube + '?autoplay=1&rel=0'
    frame.title = cover.getAttribute('aria-label').replace(/^Play /, '')
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
    frame.allowFullscreen = true
    cover.closest('.film').classList.add('playing')
    cover.replaceWith(frame)
    frame.focus()
  }
const ground = $('.plot-stage')
if (ground) {
  const section = ground.closest('section')
  const list = $('.kinds', section)
  const kinds = all('input', list)
  const facts = all('.fact', section)
  const build = plot(ground)
  const show = (quick) => {
    const { plot: key } = kinds.find((kind) => kind.checked).dataset
    build(key, quick)
    facts.forEach((fact) => fact.classList.toggle('on', fact.dataset.plot === key))
  }
  list.hidden = false
  kinds.forEach((kind) => kind.addEventListener('change', () => show()))
  addEventListener('pageshow', () => show(true)) // the browser may bring back an earlier choice
}
const form = $('.contact-sec form')
if (form) {
  form.hidden = false
  const { phone, service } = form.elements
  const choose = (slug) => {
    const option = slug && all('option', service).find((o) => o.dataset.slug === slug)
    if (option) service.value = option.value
  }
  choose(new URLSearchParams(location.search).get('service'))
  all('a[data-service]').forEach((link) => link.addEventListener('click', () => choose(link.dataset.service)))
  phone.oninput = () => {
    const digits = phone.value.replace(/\D/g, '')
    phone.setCustomValidity(
      digits.length >= 7 && digits.length <= 15 ? '' : 'Enter a phone number with 7 to 15 digits.',
    )
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    const data = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]))
    const letter = `Hello LBS, I am ${data.name}. I need ${data.service}. Please call me on ${data.phone}.`
    const message = [letter, data.details].filter(Boolean).join('\n\n')
    const email = e.submitter?.value === 'email'
    const link = email
      ? 'mailto:' + form.dataset.email + '?subject=Project%20enquiry&body='
      : form.action + '?text='
    const href = link + encodeURIComponent(message)
    const retry = document.createElement('a')
    retry.href = href
    retry.textContent = email ? 'Open email draft' : 'Open WhatsApp draft'
    retry.target = email ? '_self' : '_blank'
    retry.rel = 'noopener'
    $('.status', form).replaceChildren('Finish sending in your app. ', retry)
    retry.click()
  }
}
