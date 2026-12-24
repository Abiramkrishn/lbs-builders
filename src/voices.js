// "In our clients' words": three interviews on one screen, and what is said in very large type beside them.
// The words are the English captions of the films. They move up line by line as the client speaks, and a click on a
// line plays the film from there. On computers a silent preview runs while the section is in view. The next client
// rises over the one before, as the photographs in "Our services" do. The list in the page is the real content;
// this file turns it into the screen. Auto scroll (src/tour.js) lets all three clients be heard while the page stands here.
;(() => {
  const section = document.querySelector('.voices')
  if (!section) return
  const $ = (query, scope = section) => scope.querySelector(query)
  const all = (query, scope = section) => [...scope.querySelectorAll(query)]
  const small = matchMedia('(max-width: 940px)')
  const moving = matchMedia('(prefers-reduced-motion: no-preference)')
  const mouse = matchMedia('(hover: hover) and (pointer: fine)')
  const mayPreview = () => mouse.matches && moving.matches && !navigator.connection?.saveData
  const clients = all('.client').map((element) => ({
    element,
    view: $('.client-view', element),
    text: $('blockquote', element),
    track: $('blockquote > div', element),
    lines: all('blockquote p', element).map((p) => ({ p, from: Number(p.dataset.from), to: Number(p.dataset.to), quote: p.classList.contains('said') })),
  }))
  const play = $('.voice-play')
  const hold = $('.voice-hold')
  const word = $('.voice-word')
  const time = $('.voice-time')
  const index = $('.voice-index')
  const marks = all('button', index)
  const EASE = 'cubic-bezier(0.19, 0.76, 0.26, 1)'

  let current = 0
  let sound = false // the visitor asked to hear it
  let held = false // the visitor stopped the silent preview
  let seen = false // the section is in view and nothing has climbed over it
  const video = () => clients[current].video

  section.classList.add('live')
  $('.voice-buttons').hidden = index.hidden = false

  // The words -------------------------------------------------------------------------------------------
  // Without a time, the lines of the quote are lit; with one, the line that is being said.
  function light(client, at = null) {
    const { lines, text, track } = client
    const last = lines.findLastIndex((line) => at !== null && at >= line.from - 0.05)
    const on = at === null ? lines.filter((line) => line.quote) : [lines[Math.max(0, last)]]
    const key = lines.indexOf(on[0]) + ':' + on.length
    if (client.key === key && client.high === text.clientHeight) return
    client.key = key
    client.high = text.clientHeight
    for (const line of lines) line.p.classList.toggle('said', on.includes(line))
    const top = on[0].p.offsetTop
    const bottom = on.at(-1).p.offsetTop + on.at(-1).p.offsetHeight
    // The lit lines stand in the lower half, so that what has been said stays above them; a long quote is centred.
    // One that is too long for a small screen begins at its first word.
    const rest = Math.max(client.high * 0.05, client.high - (bottom - top))
    track.style.transform = `translate3d(0,${Math.round(rest * (at === null ? 0.5 : 0.55) - top)}px,0)`
  }

  // The film --------------------------------------------------------------------------------------------
  // The still picture always lies underneath, and the film covers it only once it has a frame to show.
  function film(client) {
    if (client.video) return client.video
    const v = document.createElement('video')
    Object.assign(v, { muted: true, playsInline: true, preload: 'auto', disablePictureInPicture: true })
    v.setAttribute('aria-hidden', 'true')
    v.tabIndex = -1
    v.src = client.element.dataset.clip + (small.matches ? '' : '-l') + '.mp4'
    const uncover = () => v.classList.add('shown')
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(uncover)
    else v.addEventListener('timeupdate', uncover, { once: true })
    v.addEventListener('ended', () => ended(client))
    for (const name of ['play', 'pause']) v.addEventListener(name, () => client === clients[current] && buttons())
    client.view.append(v)
    return (client.video = v)
  }
  function start(from) {
    const v = film(clients[current])
    cancelAnimationFrame(fading)
    v.volume = 1
    v.muted = !sound
    if (from !== undefined) v.currentTime = from
    v.play().catch(() => {}) // a refusal leaves the still picture and the quote
    follow()
  }
  let following = 0
  function follow() {
    cancelAnimationFrame(following)
    const v = video()
    if (!v) return
    if (!v.paused || v.seeking) light(clients[current], v.currentTime)
    if (talk && !v.seeking && v.currentTime >= talk.until) talk.over()
    marks[current].style.setProperty('--done', v.duration ? (v.currentTime / v.duration).toFixed(4) : 0)
    if (!v.paused && !v.ended) following = requestAnimationFrame(follow)
  }
  // The silent preview starts with the quote, which is already lit.
  const opening = (client = clients[current]) => client.lines.find((line) => line.quote).from
  function preview() {
    if (sound || held || !seen || !mayPreview() || guided() || (video() && !video().paused)) return
    start(video()?.currentTime || opening())
  }
  function ended(client) {
    if (client !== clients[current]) return
    if (talk) return talk.over()
    if (current < clients.length - 1) return show(current + 1)
    if (sound) {
      sound = false
      light(client)
      marks[current].style.setProperty('--done', 0)
      buttons()
    } else show(0)
  }
  function buttons() {
    const v = video()
    const on = sound && v && !v.paused
    play.classList.toggle('playing', Boolean(on))
    word.textContent = on ? 'Pause' : sound ? 'Continue' : 'Play with sound'
    time.hidden = sound
    time.textContent = marks[current].dataset.length
    hold.hidden = sound || !mayPreview()
    hold.classList.toggle('stopped', !v || v.paused)
    hold.setAttribute('aria-label', !v || v.paused ? 'Play the silent preview' : 'Pause the silent preview')
  }

  // Auto scroll -------------------------------------------------------------------------------------------
  // It stands here while the three clients speak one after another, with sound: each says the quote and what follows it,
  // about a quarter of a minute.
  let talk = null // what is being said to its visitor: {until, over}
  let fading = 0
  const guided = () => Boolean(document.querySelector('.tour.playing'))
  // Called in the click that starts it: some browsers only give sound to a film that a click has started once.
  section.ready = () => {
    if (navigator.connection?.saveData) return
    // What was stopped here goes on; what was stopped somewhere else is over, and the first client begins again.
    if (!seen) section.broken = sound = false
    if (section.broken) return void video()?.play().catch(() => {})
    if (!seen) show(0)
    for (const client of clients) {
      const v = film(client)
      if (!v.paused) continue
      ;[v.muted, v.currentTime] = [true, opening(client)]
      v.play().then(() => !(client === clients[current] && (talk || sound)) && v.pause(), () => {})
    }
  }
  // Resolves when the last client has said it, or cannot.
  section.speak = () =>
    new Promise((resolve) => {
      let silent = false // this browser refuses the sound
      const say = (going) => {
        const from = opening()
        const { lines } = clients[current]
        const until = (lines.find((line) => line.to >= from + 15) ?? lines.at(-1)).to + 0.5
        const v = film(clients[current])
        const at = going && v.currentTime > from && v.currentTime < until - 1 ? undefined : from
        const over = () => {
          if (talk !== mine) return
          if (current === clients.length - 1) return (talk = null), resolve()
          show(current + 1, opening(clients[current + 1]))
          say()
        }
        const mine = (talk = { until, over })
        if (silent) start(at)
        else hear(at)
        // Sound is refused: the film runs silently, and the words beside it are lit as they are said.
        setTimeout(() => {
          if (talk !== mine || !v.paused || document.hidden) return
          silent = true
          sound = false
          v.muted = true
          v.play().then(follow, over)
          buttons()
        }, 700)
        // No film at all, or a line that does not carry it: nobody has to wait.
        let before = from + 1
        const check = () => {
          if (talk !== mine) return
          if (!document.hidden && v.currentTime <= before) return over()
          before = v.currentTime
          setTimeout(check, 5000)
        }
        setTimeout(check, 6000)
      }
      const going = section.broken
      section.broken = false
      if (!going && current) show(0, opening(clients[0]))
      say(going)
    })
  // The page goes on: the voice fades, and the film runs on silently until the section has gone.
  section.hush = () => {
    talk = null
    const v = video()
    if (!v || !sound) return
    const begin = performance.now()
    const step = () => {
      v.volume = Math.max(0, 1 - (performance.now() - begin) / 420)
      if (v.volume > 0) return void (fading = requestAnimationFrame(step))
      sound = false
      v.muted = true
      v.volume = 1
      buttons()
    }
    step()
  }
  // Auto scroll was stopped. With its own button the voice stops too, and goes on with it; with anything else the
  // visitor has the page, and the voice has its button here.
  document.addEventListener('tourstop', (event) => {
    if (talk && event.detail) {
      section.broken = true
      video().pause()
    } else setTimeout(preview, 900)
    talk = null
  })

  // From one client to the next ---------------------------------------------------------------------------
  let layer = 1
  function show(i, from = 0) {
    if (i === current) return
    const old = clients[current]
    const to = clients[i]
    old.video?.pause()
    marks[current].style.setProperty('--done', 0)
    current = i
    marks.forEach((mark, n) => (n === i ? mark.setAttribute('aria-current', 'true') : mark.removeAttribute('aria-current')))
    to.key = null
    to.element.classList.add('on')
    to.element.style.zIndex = ++layer
    light(to, sound || from ? from : null)
    const done = () => {
      // only the one on top stays; quick clicks may have brought several
      if (clients[current] !== to) return
      for (const client of clients) if (client !== to) client.element.classList.remove('on')
    }
    if (moving.matches && to.element.animate) {
      const timing = { duration: 1050, easing: EASE }
      to.element.animate([{ transform: 'translateY(100%)', borderRadius: 'var(--sheet) var(--sheet) 0 0' }, { transform: 'none', borderRadius: '0' }], timing).finished.then(done, done)
      to.view.animate([{ transform: 'translateY(-34%)' }, { transform: 'none' }], timing)
      // the words come in once the sheet has passed the buttons
      for (const words of [to.text, $('.client-name', to.element)]) words.animate([{ opacity: 0 }, { opacity: 0, offset: 0.55 }, { opacity: 1 }], timing.duration)
      old.element.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-9%)', opacity: 0.5 }], timing)
    } else done()
    const v = to.video
    if (sound) start(from)
    else if (v) v.currentTime = opening()
    if (!sound) setTimeout(() => clients[current] === to && preview(), moving.matches ? 1400 : 0)
    buttons()
  }

  // Controls ----------------------------------------------------------------------------------------------
  function hear(from) {
    sound = true
    held = false
    start(from)
    buttons()
  }
  play.onclick = () => {
    const v = video()
    if (!sound) hear(0)
    else if (v.paused) hear()
    else v.pause()
  }
  hold.onclick = () => {
    const v = video()
    held = Boolean(v && !v.paused)
    if (held) v.pause()
    else preview()
    buttons()
  }
  marks.forEach((mark, i) => (mark.onclick = () => (i === current ? hear(0) : (show(i), !sound && !mayPreview() && buttons()))))
  clients.forEach((client) => {
    client.view.onclick = () => play.click()
    for (const line of client.lines) line.p.onclick = () => hear(line.from + 0.01)
  })

  // The enquiry climbs over this section while it stands still, so a control reached with the keyboard could be
  // underneath it. The page then goes back to where the whole section is free.
  section.addEventListener('focusin', () => {
    const next = section.nextElementSibling
    const over = innerHeight - (next?.getBoundingClientRect().top ?? Infinity)
    if (over > 40 && getComputedStyle(section).position === 'sticky') scrollBy({ top: -over, behavior: 'instant' })
  })

  // In view, and out of it ----------------------------------------------------------------------------------
  function look() {
    const box = section.getBoundingClientRect()
    const next = section.nextElementSibling?.getBoundingClientRect().top ?? Infinity
    const free = Math.min(box.bottom, next, innerHeight) - Math.max(box.top, 0)
    const now = free > Math.min(box.height, innerHeight) * 0.55
    if (now === seen) return
    seen = now
    if (seen) setTimeout(() => seen && preview(), 900)
    else video()?.pause()
  }
  let waiting = 0
  const soon = () => (waiting ||= requestAnimationFrame(() => ((waiting = 0), look())))
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      addEventListener('scroll', soon, { passive: true })
      if (mayPreview()) film(clients[current])
    } else removeEventListener('scroll', soon)
    look()
  }, { rootMargin: '30% 0px' }).observe(section)
  // The stills come well before, so that there is always a picture when the section arrives.
  const stills = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    stills.disconnect()
    for (const img of all('.client-view img')) img.loading = 'eager'
  }, { rootMargin: '250% 0px' })
  stills.observe(section)
  document.addEventListener('visibilitychange', () => (document.hidden ? video()?.pause() : talk ? start() : preview()))
  new ResizeObserver(() => {
    const v = video()
    clients[current].key = null
    light(clients[current], v && (sound || !v.paused) ? v.currentTime : null)
  }).observe(section)
  document.fonts.ready.then(() => {
    clients.forEach((client) => ((client.key = null), light(client)))
    look()
  })
  buttons()
})()
