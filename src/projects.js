// The Projects page and the pages of the projects. The pages are complete without this file: the rooms are links,
// every project has its own words, and every photograph stands in its place.
//   names    pointing at a name in the opening of a project brings up its photograph
//   kinds    the filter leaves the projects of one kind, in the building (src/building.js) and below it
//   sheets   photographs move a little slower than the page while one rises over another
//   steps    the arrows and the list of rooms go to a place in the stack
//   town     pointing at one of the eight interiors brings its building closer
//   large    a photograph on its own
// `scenery`, `carousel`, `scrollEngine` and the small helpers come from src/site.js.
;(() => {
  const lead = $('.pj-lead')
  if (!lead) return
  const LAY = 'cubic-bezier(0.19, 0.76, 0.26, 1)'

  // Names -----------------------------------------------------------------------------------------------
  const links = all('a[data-scene]', lead)
  const arrive = links.length > 1 && scenery($('.scene-pics', lead))
  let wait
  const show = (link) => {
    links.forEach((other) => other.classList.toggle('here', other === link))
    arrive(link.dataset.scene)
  }
  for (const link of arrive ? links : []) {
    link.addEventListener('pointerenter', ({ pointerType }) => {
      clearTimeout(wait)
      if (pointerType === 'mouse') wait = setTimeout(show, 90, link)
    })
    link.addEventListener('pointerleave', () => clearTimeout(wait))
    link.addEventListener('focus', () => link.matches(':focus-visible') && show(link))
  }
  // The photographs of the list are fetched when the page has settled, so that pointing answers at once.
  addEventListener('load', () => {
    if (navigator.connection?.saveData || !matchMedia('(hover: hover)').matches) return
    const waiting = all('template[data-scene]', lead)
    const next = () => {
      const template = waiting.shift()
      if (!template) return
      const image = $('.scene-photo img', document.importNode(template.content, true))
      image.loading = 'eager'
      image.decode().catch(() => {}).then(() => setTimeout(next, 60))
    }
    setTimeout(next, 900)
  })

  // Kinds -----------------------------------------------------------------------------------------------
  const kinds = $('.pj-kinds', lead)
  if (kinds) {
    kinds.hidden = false
    const buttons = all('button', kinds)
    const choose = (button) => {
      const { kind } = button.dataset
      buttons.forEach((other) => other.setAttribute('aria-pressed', String(other === button)))
      for (const part of all('.pj-spot, .pj-show')) part.hidden = Boolean(kind) && part.dataset.kind !== kind
      $('#result-count').textContent = `${kind || 'All'} projects shown: ${all('.pj-show').filter((sheet) => !sheet.hidden).length}`
      lead.dispatchEvent(new CustomEvent('kind', { detail: kind }))
      window.ScrollTrigger?.refresh()
      queue()
    }
    buttons.forEach((button) => (button.onclick = () => choose(button)))
  }

  // Sheets ----------------------------------------------------------------------------------------------
  const sheets = all('.pj-show')
  const pictures = sheets.map((sheet) => all('.pj-photos img', sheet))
  let scheduled = false
  function move() {
    scheduled = false
    const height = innerHeight
    const tops = sheets.map((sheet) => (sheet.hidden ? null : sheet.getBoundingClientRect().top))
    sheets.forEach((sheet, i) => {
      if (tops[i] === null) return
      const still = !motion.matches || getComputedStyle(sheet).position !== 'sticky'
      const after = sheets.findIndex((_, n) => n > i && tops[n] !== null)
      const rise = clamp(tops[i] / height) // 1 while it is still below the window
      const under = after < 0 ? 0 : clamp(1 - tops[after] / height) // 1 when the next one covers it
      const shift = still || tops[i] > height ? 0 : rise ? -rise * 11 : -under * 9
      const value = shift ? `translate3d(0,${shift.toFixed(2)}%,0)` : ''
      if (sheet.shift === value) return
      sheet.shift = value
      pictures[i].forEach((img) => (img.style.transform = value))
    })
  }
  const queue = () => {
    if (scheduled) return
    scheduled = true
    requestAnimationFrame(move)
  }
  for (const type of ['scroll', 'resize', 'load', 'pageshow']) addEventListener(type, queue, { passive: true })
  queue()

  // Steps -----------------------------------------------------------------------------------------------
  // The sheets stand still at the top of the window, so their own place in the page cannot be read from them. An empty
  // element stands at each place instead.
  const spotOf = (sheet) => sheet.previousElementSibling
  const go = (place, quick) => {
    const y = Math.round(place.getBoundingClientRect().top + scrollY + (place.matches('.pj-spot, .pj-brief, .pj-town') ? 0 : 1))
    if (scrollEngine && !quick) scrollEngine.scrollTo(y, { duration: 1.05, easing: (t) => 1 - Math.pow(1 - t, 3) })
    else scrollTo({ top: y, behavior: quick || !motion.matches ? 'instant' : 'smooth' })
  }
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[href^="#"]')
    if (!link || event.defaultPrevented) return
    let place = document.getElementById(link.hash.slice(1))
    if (link.dataset.step) {
      const shown = sheets.filter((sheet) => !sheet.hidden)
      const at = shown.indexOf(link.closest('.pj-show')) + Number(link.dataset.step)
      place = at < 0 ? lead : shown[at] ? spotOf(shown[at]) : $('.contact-sec')
    }
    if (!place || !place.closest('main')) return
    event.preventDefault()
    go(place)
  })
  // The Tab key also reaches sheets that lie under another one: bring them up first.
  document.addEventListener('focusin', ({ target }) => {
    const sheet = target.closest?.('.pj-show')
    if (sheet && target.matches(':focus-visible') && getComputedStyle(sheet).position === 'sticky' && Math.abs(spotOf(sheet).getBoundingClientRect().top) > 4) {
      const covered = spotOf(sheet).getBoundingClientRect().top < -innerHeight * 0.3
      if (covered || sheet.getBoundingClientRect().top > 4) go(spotOf(sheet), true)
    }
  })

  // Town ------------------------------------------------------------------------------------------------
  const town = $('.pj-town')
  if (town) {
    const view = $('.pj-view', town)
    const land = $('.pj-land', town)
    const tags = all('.pj-tag', land)
    const names = all('[data-at]', town)
    const small = matchMedia('(max-width: 940px)')
    let chosen = null
    const look = (name) => {
      chosen = name
      names.forEach((other, i) => {
        other.classList.toggle('on', other === name)
        tags[i].classList.toggle('on', other === name)
      })
      const zoom = name ? (small.matches ? 2 : 1.75) : 1
      const [x, y] = name ? name.dataset.at.split(' ').map(Number) : small.matches ? [0.63, 0.62] : [0.5, 0.43]
      const [w, h] = [land.offsetWidth, land.offsetHeight]
      const [vw, vh] = [view.clientWidth, view.clientHeight]
      // Where the building should come to stand in the window; never so far that an edge of the photograph shows
      const aim = name && !small.matches ? [0.68, 0.48] : [0.5, 0.5]
      const hold = (want, size, room) => Math.max(-(size * zoom - room) / 2, Math.min((size * zoom - room) / 2, want))
      const dx = hold((aim[0] - 0.5) * vw - (x - 0.5) * w * zoom, w, vw)
      const dy = hold((aim[1] - 0.5) * vh - (y - 0.5) * h * zoom, h, vh)
      land.style.setProperty('--dx', dx.toFixed(1) + 'px')
      land.style.setProperty('--dy', dy.toFixed(1) + 'px')
      // A name that would be cut by the edge of the window, or lie under the card, is left out.
      const card = $('.pj-eight', town).getBoundingClientRect()
      const top = view.getBoundingClientRect().top
      tags.forEach((tag, i) => {
        const [tx, ty] = names[i].dataset.at.split(' ').map(Number)
        const left = vw / 2 + dx + (tx - 0.5) * w * zoom
        const down = vh / 2 + dy + (ty - 0.5) * h * zoom
        tag.classList.toggle('cut', down < 26 || down > Math.min(vh, innerHeight) - 26 || left < 0 || left > vw || (!small.matches && left < card.right + tag.offsetWidth / 2 && down > card.top - top - 24))
      })
      land.style.setProperty('--zoom', zoom)
    }
    let leaving
    names.forEach((name) => {
      name.addEventListener('pointerenter', ({ pointerType }) => {
        if (pointerType !== 'mouse') return
        clearTimeout(leaving)
        leaving = setTimeout(look, 70, name)
      })
      name.addEventListener('focus', () => name.matches(':focus-visible') && look(name))
      if (name.matches('button')) name.addEventListener('click', () => look(name))
    })
    const list = $('.pj-eight ul', town)
    list.addEventListener('pointerleave', ({ pointerType }) => {
      if (pointerType !== 'mouse') return
      clearTimeout(leaving)
      leaving = setTimeout(look, 260, null)
    })
    // A phone has no pointer to move over the list, so one building is always chosen there.
    const settle = () => look(chosen || (small.matches ? names[0] : null))
    addEventListener('resize', settle)
    settle()
  }

  // Large -----------------------------------------------------------------------------------------------
  const large = $('.pj-large')
  const rooms = all('.pj-part')
  if (large && rooms.length) {
    const image = $('img', large)
    let index = 0
    const display = (i) => {
      index = (i + rooms.length) % rooms.length
      const source = $('.pj-photos img', rooms[index])
      image.style.background = `${getComputedStyle(source).backgroundImage} ${getComputedStyle(image).objectPosition} / contain no-repeat` // exactly behind the photograph
      image.style.backgroundOrigin = 'content-box'
      image.onload = () => (image.style.background = 'none')
      Object.assign(image, { sizes: '100vw', srcset: source.srcset, src: source.src, alt: source.alt, width: source.width, height: source.height })
      $('figcaption', large).textContent = $('h2', rooms[index]).textContent
      if (large.open && motion.matches) image.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 520, easing: LAY })
    }
    rooms.forEach((room, i) => {
      $('.pj-photos', room).onclick = () => {
        display(i)
        large.showModal()
      }
    })
    if (rooms.length > 1) carousel(large, (delta) => display(index + delta))
    large.addEventListener('click', ({ target }) => target.matches('figure') && large.close())
    // The page stands at the photograph that was looked at last.
    large.addEventListener('close', () => {
      const sheet = rooms[index].closest('.pj-show')
      if (!sheet) return Math.abs(rooms[index].getBoundingClientRect().top) > innerHeight * 0.8 && go(rooms[index], true)
      if (getComputedStyle(sheet).position === 'sticky' && Math.abs(spotOf(sheet).getBoundingClientRect().top) > innerHeight * 0.4) go(spotOf(sheet), true)
    })
  }

  // The photograph that is clicked travels to the page it opens -------------------------------------------
  let clicked
  document.addEventListener('click', ({ target }) => (clicked = target.closest?.('a[href]')), true)
  addEventListener('pageswap', (event) => {
    if (!event.viewTransition || !motion.matches || !event.activation?.entry || !clicked) return
    const path = new URL(event.activation.entry.url).pathname
    if (!/^\/projects\/[^/]+\/$/.test(path) || clicked.pathname !== path) return
    const media = $('.pj-photo', clicked) || $('.pj-photos > span', clicked.closest('.pj-show') || document.createElement('i'))
    if (!media) return
    const opening = $('.scene-pics', lead)
    if (opening) opening.style.viewTransitionName = 'none'
    media.style.viewTransitionName = 'project-image'
    const reset = () => {
      media.style.removeProperty('view-transition-name')
      if (lead.matches('.pj-page')) opening.style.viewTransitionName = 'project-image'
    }
    event.viewTransition.finished.then(reset, reset)
  })
})()
