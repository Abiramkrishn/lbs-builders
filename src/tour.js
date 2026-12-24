// Auto scroll: the small button under the header of the home page. It scrolls the page from where the visitor is to its end,
// and slows down where there is something to read. Any wheel, touch, click or key gives the page back at once, and the
// next press goes on from there. The button is only for visitors who allow movement; without this file it stays hidden.
;(() => {
  const root = document.documentElement
  const button = document.querySelector('.tour')
  if (!button || !root.classList.contains('motion')) return
  const $ = (query) => document.querySelector(query)
  const word = button.querySelector('.tour-word')
  const line = button.querySelector('rect')
  // What passes under the button, each with the heading or link whose colour suits its ground
  const grounds = [...document.querySelectorAll('.hero, .story, .town, .reach, .walk, .walk-end, .house, .voices, .contact-sec, footer')].map((element) => [element, element.querySelector('h1, h2') ?? element.querySelector('a')])
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))

  // In windows and seconds
  const SPEED = 0.6 // windows a second
  const GAIN = 0.62 // how quickly it starts and brakes
  const AROUND = 0.24 // how long before and after a place it is slower

  // Places to look at: [pixels from the top, seconds more than the plain way takes, the section if it stands still there].
  // The scenes know their own (`hold.calm` in map.js, town.js, walk.js and house.js).
  const at = (element, more = 0) => element.getBoundingClientRect().top + scrollY + more * innerHeight
  let places = []
  let end = 0
  function plan() {
    end = root.scrollHeight - innerHeight
    const own = [...document.querySelectorAll('.town-hold, .reach-hold, .walk-hold, .house-hold')].flatMap((hold) => hold.calm?.() ?? [[at(hold), 2]])
    const [story, voices, contact] = ['.story', '.voices', '.contact-sec'].map($)
    places = [...own, story && [at(story, 0.05), 1.8], voices && [at(voices), 6, voices], contact && [at(contact), 3.5, contact]]
      .filter((place) => place && place[0] > 0 && place[0] < end)
      .sort((a, b) => a[0] - b[0])
  }

  let playing = false
  let y = 0 // exact place; the page itself rounds
  let pace = 0 // windows a second, now
  let stand = 0 // seconds left to stand still
  let stood = null // the last section where it stood
  let voice = null // the section whose client is speaking (voices.js)
  let last = 0
  function tick(time) {
    if (!playing) return
    const gap = Math.min(0.05, (time - last) / 1000 || 0.016)
    last = time
    // Someone or something else moved the page: a link, the scroll bar, a swipe that was still running.
    if (Math.abs(scrollY - y) > 60) return stop()
    if (stand > 0) {
      stand -= gap
      pace = 0
      if (stand <= 0) hush()
      return void requestAnimationFrame(tick)
    }
    const high = innerHeight
    let slow = 1 / SPEED // seconds for one window
    let brake = end - y
    let next = null
    for (const place of places) {
      const [where, seconds, still] = place
      const away = (where - y) / high
      if (still) {
        if (still !== stood && away > -0.02 && where - y < brake) [brake, next] = [where - y, place]
      } else if (Math.abs(away) < AROUND) slow += ((1 + Math.cos((away / AROUND) * Math.PI)) / (2 * AROUND)) * seconds
    }
    const room = Math.max(0, brake) / high
    pace = Math.min(1 / slow, pace + GAIN * gap, Math.sqrt(2 * GAIN * room) + 0.012)
    y = Math.min(y + pace * high * gap, y + Math.max(0, brake))
    scrollTo({ top: y, behavior: 'instant' })
    if (next?.[2].speak && !voice && room < 0.22) speak(next[2])
    if (next && next[0] - y < 0.6) [stood, stand] = [next[2], voice ? 150 : next[1]]
    if (y >= end - 0.6) return stop()
    requestAnimationFrame(tick)
  }

  // The three clients are heard, and the page waits until the last one has finished.
  function speak(section) {
    voice = section
    section.speak().then(() => voice === section && playing && (stand = Math.min(stand, 0.05)))
  }
  function hush() {
    voice?.hush()
    voice = null
  }

  function start() {
    $('.voices')?.ready?.()
    // From the end it begins again at the top, with a short cross-fade and not a rush through the whole page.
    if (scrollY > root.scrollHeight - innerHeight - 8) {
      const top = () => scrollTo({ top: 0, behavior: 'instant' })
      if (document.startViewTransition) return void document.startViewTransition(top).finished.finally(run)
      top()
    }
    run()
  }
  function run() {
    document.dispatchEvent(new Event('tourstart')) // site.js ends a wheel movement that is still running
    plan()
    y = scrollY
    pace = stand = 0
    stood = places.findLast(([where, , still]) => still && !still.broken && Math.abs(where - y) < 4)?.[2] ?? null
    playing = true
    last = performance.now()
    show()
    requestAnimationFrame(tick)
  }
  let held = null // where it was stopped: the button stays out of the header near that place, so that it can go on
  function stop(own = false) {
    if (!playing) return
    playing = false
    voice = null
    held = scrollY
    show()
    document.dispatchEvent(new CustomEvent('tourstop', { detail: own === true }))
  }

  // The button ------------------------------------------------------------------------------------------
  function show() {
    const over = scrollY > root.scrollHeight - innerHeight - 8
    const name = playing ? 'Pause' : over ? 'Play again' : 'Auto scroll'
    button.classList.toggle('playing', playing)
    if (held !== null && Math.abs(scrollY - held) > innerHeight * 0.6) held = null
    button.classList.toggle('out', playing || held !== null) // otherwise it comes and goes with the header
    if (word.textContent !== name) word.textContent = name
    button.setAttribute('aria-label', playing ? 'Pause auto scroll' : over ? 'Play the page again from the top' : 'Auto scroll through the page')
    const box = button.getBoundingClientRect()
    const under = grounds.findLast(([element]) => element.getBoundingClientRect().top <= box.top + box.height / 2)
    if (under) button.classList.toggle('ink', parseFloat(getComputedStyle(under[1]).color.slice(4)) < 128)
    line.style.strokeDashoffset = 1 - clamp(scrollY / (root.scrollHeight - innerHeight || 1))
  }
  button.addEventListener('click', () => {
    if (playing) stop(true)
    else start()
    if (!button.matches(':focus-visible')) button.blur() // or the header would stay for it
  })
  const others = (event) => playing && !button.contains(event.target) && stop()
  addEventListener('wheel', stop, { passive: true })
  addEventListener('touchstart', others, { passive: true })
  addEventListener('pointerdown', others)
  addEventListener('hashchange', stop)
  addEventListener('keydown', (event) => {
    if (!playing || (button.contains(event.target) && [' ', 'Enter'].includes(event.key))) return
    if (event.key === ' ') event.preventDefault() // only a pause, as with a film
    if (!['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) stop([' ', 'Escape'].includes(event.key))
  })
  let waiting = 0
  let later = 0
  for (const type of ['scroll', 'resize'])
    addEventListener(
      type,
      () => {
        waiting ||= requestAnimationFrame(() => ((waiting = 0), show()))
        // once more when the header and the evening of the town have come to rest
        clearTimeout(later)
        later = setTimeout(show, 600)
      },
      { passive: true },
    )
  new ResizeObserver(() => playing && plan()).observe(document.body)
  button.hidden = false
  show()
})()
