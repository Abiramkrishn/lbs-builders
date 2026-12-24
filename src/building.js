// The opening of the Projects page: one building with a room for every project. The page starts on the first project;
// then the walls and floors come in and the other rooms appear. The room that is pointed at opens and the walls beside
// it move over. The filter closes the rooms of the other kinds, and the building closes up around the ones that stay.
// Without this file the rooms stand in a plain grid and are ordinary links.
;(() => {
  const house = $('.pj-house')
  if (!house) return
  const lead = house.closest('.pj-lead')
  const cells = all('.pj-cell', house)
  const images = cells.map((cell) => $('img', cell))
  const ratios = images.map((image) => image.getAttribute('width') / image.getAttribute('height')) // of the photograph itself
  const views = cells.map((cell) => cell.dataset.at.split(' ').map((n) => n / 100)) // what stays in view when it is cut
  const small = matchMedia('(max-width: 740px), (max-aspect-ratio: 1/1)')

  // The plan of the building: rooms beside one another (`across`) and floors under one another (`down`).
  const room = (slug, size = 1) => ({ cell: cells.findIndex((cell) => cell.pathname.includes(slug)), size })
  const across = (size, ...parts) => ({ across: parts, size })
  const down = (size, ...parts) => ({ down: parts, size })
  const wide = down(
    1,
    across(1.05, room('markaz', 1.5), room('kuttiyadi', 1.15), room('fezinn', 1.25)),
    across(
      1.9,
      down(2.5, across(1.05, room('tigris', 1.3), room('villa', 1)), across(1, room('studio', 1), room('retailcloud', 1.3))),
      room('tirur', 0.72),
      down(1.1, room('xylem', 1), room('sacred', 1)),
    ),
  )
  const tall = down(
    1,
    across(1.25, room('markaz', 1)),
    across(1, room('tigris', 1.15), room('villa', 1)),
    across(1.9, room('tirur', 0.85), down(1.15, room('fezinn', 1), room('kuttiyadi', 1))),
    across(1, room('studio', 1), room('retailcloud', 1.15)),
    across(0.95, room('xylem', 1.1), room('sacred', 1)),
  )
  const inside = (part) => part.across || part.down
  const some = (part, test) => (part.cell === undefined ? inside(part).some((one) => some(one, test)) : test(part.cell))

  let built = false
  let open = 0
  let lives = cells.map((_, i) => i === 0)
  let [width, height] = [0, 0]
  const goal = cells.map(() => [0, 0, 0, 0])
  const now = cells.map(() => [0, 0, 0, 0])
  const speed = cells.map(() => [0, 0, 0, 0])

  // Where every wall stands when one room is open. All edges move by the same rule, so the rooms always fit together.
  function layout(chosen) {
    const narrow = small.matches
    const rects = []
    const walls = { across: narrow ? 4 : 6, down: narrow ? 4 : 8 }
    const share = narrow ? { across: 0.68, down: 0.42 } : { across: 0.56, down: 0.54 }
    const alive = (part) => some(part, (cell) => lives[cell])
    const holds = (part) => some(part, (cell) => cell === chosen)
    const splits = (part, way) => {
      if (part.cell !== undefined) return 0
      const next = inside(part).find(holds)
      return (part[way] && inside(part).filter(alive).length > 1 ? 1 : 0) + (next ? splits(next, way) : 0)
    }
    const whole = narrow ? tall : wide
    const steps = { across: splits(whole, 'across'), down: splits(whole, 'down') }
    const place = (part, x, y, w, h) => {
      if (part.cell !== undefined) return void (rects[part.cell] = [x, y, w, h])
      const way = part.across ? 'across' : 'down'
      const parts = inside(part)
      let there = parts.map(alive)
      if (!there.some(Boolean)) there = parts.map(() => true)
      const count = there.filter(Boolean).length
      const length = Math.max(0, (part.across ? w : h) - walls[way] * (count - 1))
      const total = parts.reduce((sum, one, i) => sum + (there[i] ? one.size : 0), 0)
      let sizes = parts.map((one, i) => (there[i] ? one.size / total : 0))
      const main = parts.findIndex((one, i) => there[i] && holds(one))
      if (main >= 0 && count > 1) {
        const size = Math.max(sizes[main], share[way] ** (1 / steps[way]))
        sizes = sizes.map((one, i) => (i === main ? size : (one * (1 - size)) / (1 - sizes[main])))
      }
      // The top floor lies under the header and keeps room for its names.
      const least = part === whole && there[0] && count > 1 ? 122 / length : 0
      if (sizes[0] < least) sizes = sizes.map((one, i) => (i ? (one * (1 - least)) / (1 - sizes[0]) : least))
      let at = 0
      let started = false
      parts.forEach((one, i) => {
        if (there[i] && started) at += walls[way]
        started ||= there[i]
        const size = sizes[i] * length
        part.across ? place(one, x + at, y, size, h) : place(one, x, y + at, w, size)
        at += size
      })
    }
    place(whole, 0, 0, width, height)
    return rects
  }
  function plan() {
    const narrow = small.matches
    layout(open).forEach((edges, i) => (goal[i] = edges))
    cells.forEach((cell, i) => {
      const [, , w, h] = goal[i]
      if (i === open) {
        // Before the walls come in, the name already has the size it will have beside them.
        const [wide, high] = built ? [w, h] : narrow ? [w, h * 0.42] : [w * 0.56, h * 0.54]
        cell.style.setProperty('--w', wide.toFixed(1) + 'px')
        cell.style.setProperty('--name', Math.min(130, wide * (narrow ? 0.1 : 0.112), high * 0.2).toFixed(1) + 'px')
        const sizes = Math.max(w, h * ratios[i]) > width * 0.7 ? '100vw' : narrow ? '90vw' : '60vw'
        for (const source of [images[i], $('source', cell)]) if (source && source.sizes !== '100vw' && source.sizes !== sizes) source.sizes = sizes
      }
      cell.classList.toggle('open', i === open)
      cell.inert = !lives[i]
    })
  }

  // The photograph stays where it is while the walls move; it only draws nearer when the opening would become larger
  // than the picture. A little of it follows the pointer, as when one looks into a room through its window.
  const pointer = { x: 0, y: 0, toX: 0, toY: 0 }
  function draw() {
    cells.forEach((cell, i) => {
      const [x, y, w, h] = now[i]
      const gone = w < 0.6 || h < 0.6
      cell.style.visibility = gone ? 'hidden' : ''
      if (gone) return
      cell.style.width = w.toFixed(2) + 'px'
      cell.style.height = h.toFixed(2) + 'px'
      cell.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`
      const full = width / ratios[i]
      const scale = Math.max(w / width, h / full) * 1.05
      const [spareX, spareY] = [w - width * scale, h - full * scale]
      const [atX, atY] = [clamp(views[i][0] + pointer.x * 0.12), clamp(views[i][1] + pointer.y * 0.12)]
      images[i].style.transform = `translate3d(${(spareX * atX).toFixed(2)}px,${(spareY * atY).toFixed(2)}px,0) scale(${scale.toFixed(4)})`
    })
  }
  let last = 0
  let running = false
  let pace = 8.5
  function step(time) {
    const passed = Math.min(0.04, (time - last) / 1000 || 0.016)
    last = time
    let still = true
    now.forEach((edges, i) =>
      edges.forEach((edge, k) => {
        const off = edge - goal[i][k]
        const push = (speed[i][k] + pace * off) * passed
        const fade = Math.exp(-pace * passed)
        edges[k] = goal[i][k] + (off + push) * fade
        speed[i][k] = (speed[i][k] - pace * push) * fade
        if (Math.abs(edges[k] - goal[i][k]) > 0.05 || Math.abs(speed[i][k]) > 1) still = false
        else [edges[k], speed[i][k]] = [goal[i][k], 0]
      }),
    )
    for (const way of ['x', 'y']) {
      const to = pointer['to' + way.toUpperCase()]
      pointer[way] += (to - pointer[way]) * (1 - Math.exp(-6 * passed))
      if (Math.abs(to - pointer[way]) > 0.002) still = false
    }
    draw()
    running = !still
    if (running) requestAnimationFrame(step)
  }
  function settle(quick) {
    plan()
    if (quick || !motion.matches) {
      goal.forEach((edges, i) => {
        now[i] = [...edges]
        speed[i].fill(0)
      })
      return draw()
    }
    run()
  }
  function run() {
    if (running) return
    running = true
    last = performance.now()
    requestAnimationFrame(step)
  }
  function enter(i) {
    if (i === open || !lives[i]) return
    open = i
    pace = 8.5
    settle()
  }

  // Pointing --------------------------------------------------------------------------------------------
  // The walls move under the pointer, so the choice is made from where they are going to stand, not from where they are.
  // A wall belongs to the room nearest to the pointer.
  const near = (rects, x, y) => {
    let found = -1
    let nearest = 14
    rects.forEach(([left, top, w, h], i) => {
      const away = lives[i] ? Math.hypot(Math.max(left - x, 0, x - left - w), Math.max(top - y, 0, y - top - h)) : nearest
      if (away >= nearest) return
      found = i
      nearest = away
    })
    return found
  }
  // Close to a wall, opening one room can bring the room beside it under the pointer. That one is opened at once then.
  const under = (x, y) => {
    const i = near(goal, x, y)
    if (i < 0 || i === open) return i
    const beside = near(layout(i), x, y)
    return beside === i || beside < 0 || near(layout(beside), x, y) !== beside ? i : beside
  }
  let touched = false
  let wait
  let from = [0, 0]
  let since = 0
  house.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || !built) return
    touched = true
    const box = house.getBoundingClientRect()
    const [x, y] = [event.clientX - box.left, event.clientY - box.top]
    pointer.toX = x / width - 0.5
    pointer.toY = y / height - 0.5
    if (motion.matches) run()
    clearTimeout(wait)
    const i = under(x, y)
    if (i < 0 || i === open) return
    const choose = () => {
      from = [x, y]
      since = performance.now()
      enter(i)
    }
    const early = since + 320 - performance.now()
    if (Math.hypot(x - from[0], y - from[1]) < (early > 0 ? 26 : 5)) return // the walls moved, not the pointer
    wait = setTimeout(choose, Math.max(70, early))
  })
  house.addEventListener('pointerleave', () => {
    clearTimeout(wait)
    pointer.toX = pointer.toY = 0
    if (motion.matches && built) run()
  })
  // With a finger, the first touch opens a room and the second goes in.
  let finger = false
  house.addEventListener('pointerdown', ({ pointerType }) => {
    finger = pointerType !== 'mouse'
    touched = true
  })
  house.addEventListener('click', ({ target, clientX, clientY }) => {
    if (target !== house || !built) return
    const box = house.getBoundingClientRect()
    cells[under(clientX - box.left, clientY - box.top)]?.click()
  })
  cells.forEach((cell, i) => {
    cell.addEventListener('focus', () => {
      if (!cell.matches(':focus-visible')) return
      touched = true
      enter(i)
    })
    cell.addEventListener('click', (event) => {
      if (!finger || i === open) return
      event.preventDefault()
      enter(i)
    })
  })

  // Kinds -----------------------------------------------------------------------------------------------
  lead.addEventListener('kind', ({ detail }) => {
    touched = true
    lives = cells.map((cell) => !detail || cell.dataset.kind === detail)
    if (!lives[open] || !detail) open = lives.indexOf(true)
    pace = 6.5
    settle()
  })

  // Until somebody points at a room, they open one after another ------------------------------------------
  const tour = setInterval(() => {
    if (touched || scrollY > innerHeight * 0.4) return void (touched && clearInterval(tour))
    if (!built || document.hidden || !motion.matches) return
    pace = 5.5
    open = (open + 1) % cells.length
    settle()
  }, 3800)

  const measure = () => {
    ;[width, height] = [house.clientWidth, house.clientHeight]
    images.forEach((image, i) => {
      image.style.width = width + 'px'
      image.style.height = width / ratios[i] + 'px'
    })
    settle(true)
  }
  house.classList.add('set')
  measure()
  addEventListener('resize', measure)
  small.addEventListener('change', measure)
  const build = () => {
    if (built) return
    built = true
    house.classList.add('built')
    lives = cells.map(() => true)
    pace = 4.6
    settle()
  }
  if (!motion.matches) build()
  else {
    // The walls wait for the photographs behind them, but never for long.
    const loaded = Promise.all(images.map((image) => image.decode().catch(() => {})))
    const pause = (time) => new Promise((done) => setTimeout(done, time))
    images[0].decode().catch(() => {}).then(() => Promise.all([pause(document.documentElement.classList.contains('arrived') ? 750 : 520), Promise.race([loaded, pause(1300)])])).then(build)
  }
})()
