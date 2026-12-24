import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
const root = 'dist'
const read = (f) => readFileSync(join(root, f), 'utf8')
const pages = readdirSync(root, { recursive: true }).filter((f) => f.endsWith('index.html'))
const unique = { title: new Set(), description: new Set(), canonical: new Set() }
const sitemap = read('sitemap.xml')
assert.equal(pages.length, [...sitemap.matchAll(/<loc>/g)].length)
for (const file of [...pages, '404.html']) {
  const html = read(file)
  assert.equal([...html.matchAll(/<h1\b/g)].length, 1, file)
  const idList = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
  assert.equal(new Set(idList).size, idList.length, file + ' duplicate ID')
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])
  const page = schema['@graph'][1]
  if (file !== '404.html') {
    const canonical = html.match(/rel="canonical" href="(.*?)"/)[1]
    assert.equal(page.url, canonical)
    assert(sitemap.includes('<loc>' + canonical + '</loc>'))
    for (const [key, value] of Object.entries({
      title: html.match(/<title>(.*?)<\/title>/)[1],
      description: page.description,
      canonical,
    })) {
      assert(value && !unique[key].has(value), file + ' duplicate ' + key)
      unique[key].add(value)
    }
  }
  const urls = [...html.matchAll(/(?:src|href|poster)="([^"]+)"/g)].map((m) => m[1])
  for (const m of html.matchAll(/srcset="(.*?)"/g))
    urls.push(...m[1].split(', ').map((s) => s.split(' ')[0]))
  urls.push(new URL(html.match(/property="og:image" content="(.*?)"/)[1]).pathname)
  for (const href of urls) {
    if (!href.startsWith('/') && !href.startsWith('#')) continue
    const u = new URL(href, page.url)
    const target = u.pathname + (u.pathname.endsWith('/') ? 'index.html' : '')
    assert(existsSync(join(root, target)), file + ' missing ' + target)
    if (u.hash)
      assert(
        read(target).includes('id="' + u.hash.slice(1) + '"'),
        file + ' missing anchor ' + href,
      )
  }
}
// The walk fetches its pictures itself, so no link in the page would show that one is missing.
const rooms = JSON.parse(readFileSync('src/walk.json', 'utf8'))
const weight = (name) => {
  const file = join(root, 'assets/walk', name + '.webp')
  assert(existsSync(file), 'missing ' + file + ' (run scripts/depth.py)')
  return statSync(file).size / 1024
}
for (const page of [undefined, 'services']) {
  const total = { computer: 0, phone: 0 }
  const own = rooms.filter((room) => room.page === page)
  own.forEach((room, i) => {
    const depth = weight(room.photo + '-map')
    total.computer += weight(room.photo) + depth
    if (own.findIndex((r) => r.service === room.service) === i) total.phone += weight(room.photo + '-s') + depth
  })
  assert(total.computer < 2200 && total.phone < 950, 'the pictures of the walk are too heavy: ' + JSON.stringify(total))
}
assert(existsSync(join(root, 'walk.js')) && read('index.html').includes('src="/walk.js'), 'the home page does not load walk.js')
// The building on the Projects page: every project has one room in it, on wide and on tall screens.
const list = read('projects/index.html')
const cells = [...list.matchAll(/<a class="pj-cell[^"]*" href="\/projects\/([^/]+)\//g)].map((m) => m[1])
const walls = readFileSync('src/building.js', 'utf8')
assert(list.includes('src="/building.js'), 'the Projects page does not load building.js')
assert.equal(cells.length, [...list.matchAll(/<article class="pj-show /g)].length, 'the building and the list below it do not show the same projects')
for (const plan of ['wide', 'tall']) {
  const slugs = [...walls.match(new RegExp(`const ${plan} = down\\((.*?)\\n  \\)\\n`, 's'))[1].matchAll(/room\('([^']+)'/g)].map((m) => m[1])
  assert(slugs.length === cells.length && cells.every((cell) => slugs.filter((slug) => cell.includes(slug)).length === 1), `src/building.js, ${plan}: every project needs one room`)
}
// The relief map: five scales and the southern states, for large and for small screens.
const maps = { '': 0, '-s': 0 }
for (const size in maps)
  for (const name of ['near', 'kerala', 'south', 'south-states', 'asia', 'world']) {
    const file = join(root, 'assets/map', name + size + '.webp')
    assert(existsSync(file), 'missing ' + file + ' (run scripts/map/relief.py)')
    maps[size] += statSync(file).size / 1024
  }
assert(maps[''] < 850 && maps['-s'] < 450, 'the pictures of the map are too heavy: ' + JSON.stringify(maps))
for (const page of ['index.html']) assert(existsSync(join(root, 'map.js')) && read(page).includes('src="/map.js'), page + ' does not load map.js')
// The ship on the sea of the Contact page, in both sizes.
for (const end of ['', '-s']) {
  const file = join(root, 'assets/map/uru' + end + '.webp')
  assert(existsSync(file), 'missing ' + file + ' (run scripts/uru/uru.py)')
  assert(statSync(file).size / 1024 < 400, file + ' is too heavy')
}
// The interviews: every clip in both sizes. The plot: a plan and both pictures for every service.
const clips = [...read('index.html').matchAll(/data-clip="\/([^"]+)"/g)].map((m) => m[1])
assert.equal(clips.length, 3, 'the home page should show three interviews')
for (const clip of clips) for (const end of ['.mp4', '-l.mp4', '-en.vtt']) assert(existsSync(join(root, clip + end)), clip + end + ' is missing')
for (const page of pages.filter((f) => read(f).includes('class="voices'))) assert(read(page).includes('src="/voices.js'), page + ' does not load voices.js')
const plots = [...read('services/index.html').matchAll(/name="kind" data-plot="([^"]+)"/g)].map((m) => m[1])
assert.equal(plots.length, 6, 'the plot on the Services page should offer six services')
for (const plot of plots) {
  assert(read('services/index.html').includes(`<template data-plot="${plot}"`), plot + ' has no lime plan on the Services page')
  for (const end of ['.webp', '-s.webp']) assert(existsSync(join(root, 'assets/plot', plot + end)), plot + end + ' is missing: run scripts/plot/pack.py')
}
// Contact: on every page with it, the form asks for the same four things.
for (const page of pages.filter((f) => read(f).includes('id="enquiry"'))) for (const name of ['name', 'phone', 'service', 'details']) assert(new RegExp(`<(input|select|textarea)[^>]* name="${name}"`).test(read(page)), page + ' has no field ' + name)
// The town has as many buildings as the figure says projects, and a still picture for visitors without movement.
const [, buildings] = readFileSync('src/town.js', 'utf8').match(/const COUNT = (\d+)/)
assert(read('index.html').includes(`<b>${(+buildings).toLocaleString('en-IN')}</b> <span>projects`), 'the town in src/town.js does not have a building for each project')
for (const name of ['night', 'night-s']) assert(existsSync(join(root, `assets/town/${name}.webp`)) && statSync(join(root, `assets/town/${name}.webp`)).size < 700_000, `assets/town/${name}.webp is missing or too heavy`)
assert(existsSync(join(root, 'town.js')) && read('index.html').includes('src="/town.js'), 'the home page does not load town.js')

// The page change is announced in the head, before the first script and the style sheet.
for (const page of ['index.html', 'about/index.html', 'services/index.html', 'projects/index.html', 'contact/index.html']) {
  const html = read(page)
  assert(html.includes('@view-transition') && html.indexOf('@view-transition') < html.indexOf('<script'), page + ' announces its page change too late')
}

// Auto scroll: the button waits in the page, hidden, until its script finds that movement is allowed.
assert(existsSync(join(root, 'tour.js')) && read('index.html').includes('src="/tour.js') && /class="tour" hidden/.test(read('index.html')), 'the home page has no auto scroll')

// The house: both files are whole, light enough, and hold the pictures src/house.js expects.
for (const [name, count, limit] of [['frames', 163, 4200], ['frames-s', 82, 1200]]) {
  const file = join(root, 'assets/house', name + '.bin')
  assert(existsSync(file), 'missing ' + file + ' (run scripts/house/pack.py)')
  const data = readFileSync(file)
  assert.equal(data.readUInt32LE(0), count, file)
  let end = 8 + count * 52 + data.readUInt32LE(4) * 32 // sizes and views of the pictures, parts of the house
  for (let i = 0; i < count; i++) end += data.readUInt32LE(8 + i * 4)
  assert.equal(end, data.length, file + ' is not whole')
  assert(data.length / 1024 < limit, file + ' is too heavy')
}
// The reception on the About page: every picture src/room.js can ask for is there, and the drawing is in the page.
for (const kind of ['wide', 'tall'])
  for (const name of [`depth-${kind}`, ...['finished', 'unlit', 'clay', 'frame'].flatMap((state) => [`${state}-${kind}`, `${state}-${kind}-s`])])
    assert(existsSync(join(root, 'assets/about', name + '.webp')), `missing picture of the reception: ${name}`)
assert(existsSync(join(root, 'room.js')) && read('about/index.html').includes('src="/room.js'), 'the About page does not load room.js')
assert((read('about/index.html').match(/class="making-draft/g) || []).length === 2, 'the About page has no drawing of the reception')
assert(existsSync(join(root, 'house.js')) && read('index.html').includes('src="/house.js'), 'the home page does not load house.js')
console.log(
  'Verified internal links, anchors, assets, JSON-LD, canonical URLs, sitemap and unique metadata for ' +
    pages.length +
    ' pages plus 404.',
)
