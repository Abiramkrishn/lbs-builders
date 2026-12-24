// Drawn, then built.
// A building is drawn before it is built. Every movement on the site follows from that, and the emblem moves
// only where it is the logo itself: the opening and the footer.
//   build    a line drawing traces in where there is one, and the photograph rises from below over it
//   course   a guide line is drawn and the heading is laid on it, line by line
//   story    the founders stand still while the town climbs over them (src/town.js)
//   opening  the emblem is set out from the corners of the screen and its centre opens onto the hero
//   route    one line from the Olavanna office climbs a step at every place LBS works
//   sign     the emblem assembles in the footer
// Start states are set here, never in the markup, and only below the fold. Without this file, or with reduced
// motion, the page is complete as it stands.
;(() => {
  const root = document.documentElement
  if (!root.classList.contains('motion')) return
  const $ = (query, scope = document) => scope.querySelector(query)
  const all = (query, scope = document) => [...scope.querySelectorAll(query)]
  const drop = () => {
    root.classList.remove('motion', 'opening')
    $('.opening-sheet')?.remove()
  }
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText || !window.CustomEase) return drop()

  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase)
  CustomEase.create('lay', '0.19,0.76,0.26,1')
  CustomEase.create('open', '0.76,0,0.16,1')
  gsap.defaults({ ease: 'lay', duration: 0.8 })
  gsap.config({ nullTargetWarn: false }) // most photographs carry no label, and that is fine
  ScrollTrigger.config({ ignoreMobileResize: true })

  const MOUSE = '(hover: hover) and (pointer: fine)'
  const below = (el) => el.getBoundingClientRect().top > innerHeight * 0.9
  const once = (trigger, run, start = 'top 82%') => ScrollTrigger.create({ trigger, start, once: true, onEnter: run })
  const wait = (ms) => new Promise((done) => setTimeout(done, ms))

  // Build -----------------------------------------------------------------------------------------------
  const passes = (draft) => all('.pass', draft)
  const undrawn = (draft) => gsap.set(passes(draft), { strokeDashoffset: 1 })
  const ready = (img) => {
    img.loading = 'eager'
    return Promise.race([img.decode().catch(() => {}), wait(1500)])
  }
  // Labels and buttons that sit on a photograph wait for it.
  const overlays = (frame) => all(':scope > .circle', frame)
  const BELOW = 'inset(100% 0% 0% 0%)' // photographs rise from below, the way the page moves
  // On a project the name lies on the photograph and rises with it.
  const picture = (frame) => $('.photo, .scene-photo', frame) || $('img', frame)
  function prepare(frame, media = picture(frame)) {
    gsap.set(media, { clipPath: BELOW })
    gsap.set(overlays(frame), { autoAlpha: 0 })
    const draft = $('.draft', frame)
    if (draft) undrawn(draft)
  }
  async function build(frame, { media = picture(frame), delay = 0 } = {}) {
    if (delay) await wait(delay * 1000)
    const draft = $('.draft', frame)
    const loaded = ready(media.matches('img') ? media : $('img', media))
    const drawn =
      draft &&
      gsap
        .timeline()
        .set(draft, { opacity: 1 })
        .to(passes(draft), { strokeDashoffset: 0, duration: 0.65, ease: 'power2.inOut', stagger: 0.1 }, 0)
    await Promise.all([drawn, loaded])
    const finish = gsap
      .timeline()
      .fromTo(
        media,
        { clipPath: BELOW },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: draft ? 1 : 0.95, ease: draft ? 'open' : 'lay', clearProps: 'clipPath' },
      )
      .to(overlays(frame), { autoAlpha: 1, duration: 0.3, ease: 'none', clearProps: 'opacity,visibility' }, '-=0.35')
    if (draft) finish.to(draft, { opacity: 0, duration: 0.4, ease: 'none' }, 0.55)
    return finish
  }

  // Course ----------------------------------------------------------------------------------------------
  function course(el, { now = false, delay = 0, guide = true, start = 'top 86%' } = {}) {
    if (!el || (!now && !below(el))) return
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'course',
      aria: 'none',
      autoSplit: true,
      onSplit(split) {
        split.masks.forEach((mask) => mask.classList.add('course-mask'))
        const laid = gsap.timeline({
          delay,
          scrollTrigger: now ? null : { trigger: el, start, once: true },
          onComplete: () => {
            line?.remove()
            split.revert()
            el.style.removeProperty('position')
          },
        })
        let line
        if (guide) {
          line = document.createElement('span')
          line.className = 'guide'
          line.setAttribute('aria-hidden', 'true')
          if (getComputedStyle(el).position === 'static') el.style.position = 'relative'
          el.append(line)
          laid.from(line, { scaleX: 0, duration: 0.55, ease: 'open' })
        }
        laid.from(split.lines, { yPercent: 112, duration: 0.95, stagger: 0.09 }, guide ? 0.22 : 0)
        if (line) laid.to(line, { opacity: 0, duration: 0.35, ease: 'none' }, '-=0.5')
        return laid
      },
    })
  }
  const settle = (els, trigger, vars = {}) => {
    const list = els.filter(Boolean)
    if (!list.length || !below(trigger)) return
    gsap.from(list, {
      y: 18,
      opacity: 0,
      duration: 0.8,
      stagger: 0.07,
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger, start: 'top 84%', once: true },
      ...vars,
    })
  }

  // Story -----------------------------------------------------------------------------------------------
  // What starts here ends by itself or follows the scroll, so nothing wrong is left standing half way.
  function story() {
    const section = $('.story')
    if (!section) return
    if (below(section)) {
      gsap.from('#story-title b', { yPercent: 112, duration: 0.95, stagger: 0.09, clearProps: 'transform', scrollTrigger: { trigger: section, start: 'top 84%', once: true } })
      settle(all('.start > :is(p, .btn)'), section, { delay: 0.25 })
      // The year goes back from this one to the first while the heading comes in. It runs to its end by itself: bound to
      // the scroll, it stood at a wrong year when a visitor stopped half way.
      const year = $('.year', section)
      const [first, last] = [+year.textContent, new Date().getFullYear()]
      const count = { year: last }
      gsap.to(count, {
        year: first,
        duration: 1.2,
        ease: 'power2.out',
        onUpdate: () => (year.textContent = String(Math.round(count.year))),
        scrollTrigger: { trigger: section, start: 'top 84%', once: true },
      })
    }
    // While the town climbs over the founders, they go on a little with the page.
    gsap.matchMedia().add('(min-width: 941px) and (min-height: 560px) and (min-aspect-ratio: 5/4)', () => {
      gsap.fromTo('.start', { y: 0 }, { y: () => -0.12 * innerHeight, ease: 'none', scrollTrigger: { trigger: section, start: () => 'top+=' + innerHeight * 0.15 + ' top', end: () => '+=' + innerHeight, scrub: true } })
    })
  }

  // Opening ---------------------------------------------------------------------------------------------
  function opening() {
    const sheet = $('.opening-sheet')
    if (!sheet) return
    if (!root.classList.contains('opening')) return sheet.remove()
    const show = $('.showcase')
    const photo = $('.slide img', show)
    const draft = $('.draft', show)
    const count = $('.opening-count', sheet)
    const emblem = $('.mark', sheet)
    const strokes = all('g path', emblem)
    const unit = emblem.getBoundingClientRect().width / 100
    const events = ['wheel', 'keydown', 'pointerdown', 'touchstart']
    let over = false
    const finish = () => {
      if (over) return
      over = true
      events.forEach((name) => removeEventListener(name, finish))
      // The sheet stays until there is a photograph under it.
      ready(photo).then(() => {
        root.classList.replace('opening', 'opened')
        show.classList.remove('drafting')
        gsap.killTweensOf([sheet, count, photo, draft, ...strokes, ...passes(draft)])
        gsap.set([photo, draft, ...passes(draft)], { clearProps: 'all' })
        gsap.to(sheet, { opacity: 0, duration: 0.2, ease: 'none', onComplete: () => sheet.remove() })
      })
    }
    if (document.hidden || scrollY > 40) return finish()
    // Any input ends the intro at once.
    events.forEach((name) => addEventListener(name, finish, { passive: true }))

    show.classList.add('drafting')
    prepare(show, photo)
    const seen = { n: 0 }
    const tick = () => (count.textContent = Math.round(seen.n))
    const x = innerWidth / 2 / unit
    const y = innerHeight / 2 / unit
    // red top, blue right, green bottom, orange left: each comes from the screen corner it turns towards
    const from = [
      [-x, -y],
      [x, -y],
      [x, y],
      [-x, y],
    ]
    gsap.set(emblem, { opacity: 1 })
    const locked = gsap
      .timeline()
      .from(strokes, { x: (i) => from[i][0], y: (i) => from[i][1], duration: 0.46, stagger: 0.03, ease: 'lay' })
      .from($('.core', emblem), { scale: 0, transformOrigin: '50% 50%', duration: 0.22 }, 0.27)
      .to(seen, { n: 70, duration: 0.5, ease: 'none', onUpdate: tick }, 0)
    const loaded = Promise.race([Promise.all([document.fonts.ready, photo.decode().catch(() => {})]), wait(1100)])
    Promise.all([locked, loaded]).then(async () => {
      if (over) return
      await gsap.to(seen, { n: 100, duration: 0.08, ease: 'none', onUpdate: tick })
      if (over) return
      const to = show.getBoundingClientRect()
      const core = $('.core', emblem).getBoundingClientRect()
      const radius = parseFloat(getComputedStyle(show).borderTopLeftRadius) || 0
      const hole = { t: 0 }
      const mix = (a, b) => a + (b - a) * hole.t
      const cut = () => {
        const l = mix(core.left, to.left)
        const t = mix(core.top, to.top)
        const r = mix(core.right, to.right)
        const b = mix(core.bottom, to.bottom)
        const q = radius * hole.t
        sheet.style.clipPath = `path(evenodd, "M0 0H${innerWidth}V${innerHeight}H0Z M${l + q} ${t}H${r - q}Q${r} ${t} ${r} ${t + q}V${b - q}Q${r} ${b} ${r - q} ${b}H${l + q}Q${l} ${b} ${l} ${b - q}V${t + q}Q${l} ${t} ${l + q} ${t}Z")`
      }
      const cx = (core.left + core.right) / 2
      const cy = (core.top + core.bottom) / 2
      const reach = [
        [0, to.top - cy],
        [to.right - cx, 0],
        [0, to.bottom - cy],
        [to.left - cx, 0],
      ]
      gsap
        .timeline()
        .to(count, { opacity: 0, duration: 0.15 }, 0)
        .to(hole, { t: 1, duration: 0.64, ease: 'open', onUpdate: cut }, 0)
        .to(strokes, { x: (i) => reach[i][0] / unit, y: (i) => reach[i][1] / unit, duration: 0.64, ease: 'open' }, 0)
        .to(passes(draft), { strokeDashoffset: 0, duration: 0.55, ease: 'power2.out', stagger: 0.08 }, 0.2)
        .to(sheet, { opacity: 0, duration: 0.2, ease: 'none' }, 0.6)
        .to(photo, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'open' }, 0.52) // four values, as in BELOW, or it opens from the middle
        .call(
          () => {
            if (over) return
            over = true
            events.forEach((name) => removeEventListener(name, finish))
            root.classList.replace('opening', 'opened')
            show.classList.remove('drafting')
            sheet.remove()
          },
          null,
          0.95,
        )
        .fromTo(draft, { opacity: 1 }, { opacity: 0, duration: 0.35, ease: 'none', immediateRender: false }, 0.95)
        .set([photo, draft], { clearProps: 'all' })
    })
  }

  // A label beside the pointer, saying what a photograph opens -------------------------------------------
  function pointerLabel() {
    const targets = '.showcase'
    if (!$(targets)) return
    const label = document.createElement('span')
    label.className = 'pointer-label'
    label.setAttribute('aria-hidden', 'true')
    document.body.append(label)
    let target = null
    let mouse = { x: 0, y: 0 }
    const spot = { x: 0, y: 0 }
    const follow = (_, delta) => {
      const k = 1 - Math.exp(-delta / 70)
      spot.x += (mouse.x + 18 - spot.x) * k
      spot.y += (mouse.y + 20 - spot.y) * k
      label.style.transform = `translate(${spot.x}px,${spot.y}px)`
    }
    const leave = () => {
      if (!target) return
      target = null
      gsap.to(label, { opacity: 0, duration: 0.18, ease: 'none', overwrite: true, onComplete: () => gsap.ticker.remove(follow) })
    }
    const enter = (next) => {
      if (next === target) return
      if (!target) Object.assign(spot, { x: mouse.x + 18, y: mouse.y + 20 })
      target = next
      label.textContent = next.dataset.view || 'View project'
      gsap.ticker.add(follow)
      gsap.to(label, { opacity: 1, duration: 0.2, ease: 'none', overwrite: true })
    }
    document.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return
      mouse = { x: event.clientX, y: event.clientY }
      const over = event.target
      const frame = over.closest?.(targets)
      // On the hero, its own buttons and words keep the ordinary cursor.
      const own = frame?.matches('.showcase') && over.closest('a, button, .now, .hero-copy')
      if (frame && !own && !frame.classList.contains('drafting')) enter(frame)
      else leave()
    })
    document.addEventListener('pointerleave', leave)
    addEventListener('blur', leave)
    // While the page scrolls the pointer rests, so check what is under it now.
    addEventListener(
      'scroll',
      () => {
        if (!target) return
        const box = target.getBoundingClientRect()
        if (mouse.x < box.left || mouse.x > box.right || mouse.y < box.top || mouse.y > box.bottom) leave()
      },
      { passive: true },
    )
  }

  // Footer: the emblem assembles as the sheet comes up --------------------------------------------------
  const rising = { yPercent: 100, clipPath: 'inset(0% 0% 110% 0%)' }
  const risen = { yPercent: 0, clipPath: 'inset(-10% -5% -12% -5%)', duration: 0.5, ease: 'lay' }
  function sign() {
    const foot = $('footer')
    const strokes = all('.foot-sign .mark g path', foot)
    if (!strokes.length || !below(foot)) return
    const away = [
      [-26, -60],
      [70, -26],
      [26, 60],
      [-70, 26],
    ]
    gsap
      .timeline({
        defaults: { ease: 'power2.out' },
        scrollTrigger: { trigger: foot, start: 'top 88%', end: () => `top ${Math.max(35, 100 - (foot.offsetHeight / innerHeight) * 100 + 8)}%`, scrub: 0.6 },
      })
      .from(strokes, { x: (i) => away[i][0], y: (i) => away[i][1], opacity: 0, duration: 1, stagger: 0.12 })
      .from($('.foot-sign .core', foot), { scale: 0, transformOrigin: '50% 50%', duration: 0.5 }, 0.7)
      .fromTo($('.foot-name b', foot), rising, { ...risen, duration: 1, ease: 'power2.out' }, 0.35)
      .from($('.foot-name > span', foot), { opacity: 0, y: 24, duration: 0.6 }, 0.95)
  }

  // Everything on the page ------------------------------------------------------------------------------
  function start() {
    opening()

    // First headings on the inner pages, and the lead photograph of a project. A photograph that has just
    // travelled here from the page before is already built.
    const first = $('.lead .scene-copy h1, .cover h1')
    const begin = () => {
      const arrived = root.classList.contains('arrived')
      if (first) course(first, { now: true, delay: arrived ? 0.25 : 0.05 })
      // The photograph of a page opening climbs over its line drawing; the six services follow one another.
      const opener = $('.lead .scene-photo')
      if (opener && !arrived) gsap.fromTo(opener, { clipPath: BELOW }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.15, delay: 0.1, ease: 'open', clearProps: 'clipPath' })
      // On the plan of Kozhikode, the way between the offices is drawn when the model stands, and then the two addresses.
      const way = $('.city-way path')
      if (way && !arrived)
        gsap
          .timeline({ delay: 1.05 })
          .from('.city-names span', { opacity: 0, duration: 0.5, stagger: 0.04, clearProps: 'opacity' })
          .fromTo(way, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: 'open' }, 0)
          .from('.places li', { opacity: 0, y: 16, duration: 0.6, stagger: 0.55, ease: 'lay', clearProps: 'transform,opacity' }, 0.1)
      // The uru sails in from the open sea while that happens. After that it moves on with the scroll.
      const uru = $('.uru')
      if (uru && getComputedStyle(uru).display !== 'none') {
        const sail = { in: arrived ? 0 : -0.95, on: 0 }
        const steer = () => uru.style.setProperty('--sail', (sail.in + sail.on).toFixed(4))
        steer()
        ready($('img', uru)).then(() => sail.in && gsap.to(sail, { in: 0, duration: 2.6, delay: 0.7, ease: 'power2.out', onUpdate: steer }))
        gsap.to(sail, { on: 0.18, ease: 'none', onUpdate: steer, scrollTrigger: { trigger: '.city', start: 'top top', end: () => '+=' + innerHeight, scrub: 0.6 } })
      }
      const strips = all('.strips a').filter((one) => !below(one))
      if (strips.length) gsap.fromTo(strips, { clipPath: BELOW }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.95, delay: 0.1, stagger: 0.07, ease: 'open', clearProps: 'clipPath' })
    }
    if (!('onpagereveal' in window) || root.classList.contains('seen')) begin()
    else addEventListener('pagereveal', begin, { once: true })
    root.classList.add('ready')

    all(
      '.section-head h2, #founders-title, #reach-title, #process-title, #ground-title, #enquiry-title, .foot-grid h2',
    )
      .filter((h) => !h.closest('.foot-grid'))
      .forEach((h) => course(h))

    const frames = all('.desk-photo')
    frames.forEach((frame) => {
      if (!below(frame)) return
      prepare(frame)
      const person = innerWidth > 740 && frame.closest('.desks li')
      const delay = person ? [...person.parentNode.children].indexOf(person) * 0.12 : 0
      once(frame, () => build(frame, { delay }), 'top 94%')
    })
    all('.film-belief').forEach((el) => course(el, { guide: false }))
    story()
    all('.walk:not(.live) .stop').forEach((stop) => settle([...$('.stop-text', stop).children], stop))
    all('.house:not(.live) .stages li').forEach((li) => settle([...li.children], li))
    // The first line of an interview is laid when its screen has risen far enough.
    const room = $('.voices.live .voice-room')
    if (room && below(room)) {
      gsap.set('.client.on blockquote > div', { opacity: 0 })
      gsap.set('.voice-bar, .voice-index, .client.on .client-name', { autoAlpha: 0 })
      once(
        room,
        () => {
          gsap.fromTo('.client.on blockquote', { y: 90 }, { y: 0, duration: 1.1, ease: 'lay', clearProps: 'transform' })
          gsap.to('.client.on blockquote > div', { opacity: 1, duration: 0.6, ease: 'none', clearProps: 'opacity' })
          gsap.to('.voice-bar, .voice-index, .client.on .client-name', { autoAlpha: 1, duration: 0.5, delay: 0.25, ease: 'none', clearProps: 'opacity,visibility' })
        },
        'top 45%',
      )
    }
    const lift = (strip) => below(strip) && gsap.from(strip, { y: 70, opacity: 0, duration: 1, ease: 'lay', clearProps: 'transform,opacity', scrollTrigger: { trigger: strip, start: 'top 98%', once: true } })
    // The plot on the Services page: the plan is drawn in lime as it arrives, and the building rises from it with the scroll.
    const stage = $('.plot-stage')
    const home = $('.plot-now > picture', stage || document)
    if (home && below(stage)) {
      const pictures = all('img', stage)
      ScrollTrigger.create({
        trigger: stage,
        start: 'top 250%',
        once: true,
        onEnter: () => pictures.forEach((img) => ((img.loading = 'eager'), img.decode().catch(() => {}))),
      })
      const top = matchMedia('(max-width: 940px) and (max-aspect-ratio: 1/1)').matches ? ['top 96%', 'top 34%'] : ['top 88%', 'top 26%']
      const rise = gsap.timeline({ scrollTrigger: { trigger: stage, start: top[0], end: top[1], scrub: true, onUpdate: ({ progress }) => home.classList.toggle('rising', progress < 1) } })
      rise.fromTo(stage, { '--lime': 0 }, { '--lime': 1, duration: 0.5, ease: 'none' }, 0)
      home.classList.add('rising')
      rise.fromTo(home, { '--cut': '82%' }, { '--cut': '-12%', duration: 0.62, ease: 'none' }, 0.36)
      rise.set(stage, { '--lime': 0 }, 0.98)
      const kinds = $('.kinds')
      settle(all('.kinds label'), kinds, { stagger: 0.05 })
      lift($('.facts'))
    }
    // Contact: daylight in the reception, then the lamps go on along the desk, up to the name on the wall.
    const desk = $('.desk')
    if (desk && below(desk)) {
      const lit = $('.desk-day', desk)
      const pictures = all('img', desk)
      ScrollTrigger.create({ trigger: desk, start: 'top 250%', once: true, onEnter: () => pictures.forEach((img) => ((img.loading = 'eager'), img.decode().catch(() => {}))) })
      lit.classList.add('coming')
      ScrollTrigger.create({
        trigger: desk,
        start: 'top 52%',
        once: true,
        onEnter: () => gsap.fromTo(lit, { '--on': '0%' }, { '--on': '130%', duration: 1.5, ease: 'power1.inOut', onComplete: () => (lit.classList.remove('coming'), lit.removeAttribute('style')) }),
      })
      settle([...$('.contact-copy').children].slice(1), $('.contact-copy'), { stagger: 0.08 })
      lift($('.contact-sec .slip'))
    }
    sign()

    all('.reach:not(.live) .rings > li').forEach((li) => settle([...li.children], li))
    let hovering = false
    const pointer = matchMedia(MOUSE)
    const hover = () => {
      if (hovering || !pointer.matches) return
      hovering = true
      pointerLabel()
    }
    hover()
    pointer.addEventListener('change', hover)

    // If a visitor turns on reduced motion while the page is open, show everything finished.
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (event) => event.matches && location.reload())
    // ScrollTrigger measures from the top. If it does so before the browser has gone to the place in the address
    // (/about/#film), the page would stay at the top: go there once more.
    const land = () => {
      const place = location.hash.length > 1 && document.getElementById(location.hash.slice(1))
      if (place && scrollY < 5 && performance.getEntriesByType('navigation')[0]?.type === 'navigate') place.scrollIntoView({ behavior: 'instant' })
    }
    document.fonts.ready.then(() => {
      ScrollTrigger.refresh()
      land()
      document.readyState === 'complete' ? land() : addEventListener('load', () => requestAnimationFrame(land), { once: true })
    })
  }
  try {
    start()
  } catch (error) {
    // Never leave a page half built.
    ScrollTrigger.getAll().forEach((t) => t.kill())
    gsap.globalTimeline.clear()
    all('main [style], footer [style]').forEach((el) => gsap.set(el, { clearProps: 'clipPath,transform,opacity,visibility' }))
    drop()
    console.error(error)
  }
})()
