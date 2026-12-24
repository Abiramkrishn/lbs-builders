import { readFileSync } from 'node:fs'
import { company as c, projects, showcase, township, services, homeRooms, founders, figures, city } from './data.mjs'
import {
  btn,
  drawing,
  preload,
  mark,
  openingSizes,
  pic,
  icon,
  tag,
  cycle,
  wa,
  voices,
  brandFilm,
  reach,
  contactUs,
  plotOfServices,
  contactLine,
  address,
  imageSrc,
  ratio,
  VERSION,
  scenery,
} from './ui.mjs'

const by = (slug) => projects.find((p) => p.slug === slug)
// The opening slides: project, photograph, the words beside the sector, and which part of the photograph
// stays in view when it is cut to the screen (across, down; then the same for phones), from 0 to 1.
const slides = [
  ['markaz-knowledge-city', 'markaz-township', 'Eight interiors by LBS', [0.5, 0.2], [0.77, 0.5]],
  ['heritage-villa', 'heritage-villa', by('heritage-villa').location, [0.5, 0.61]],
  ['kuttiyadi-residence', 'kuttiyadi-residence', 'Concept visualisation', [0.5, 0.63]],
  ['tigris-valley', 'tigris-lobby', by('tigris-valley').location, [0.5, 0.47], [0.47, 0.55]],
  ['retailcloud-office', 'retailcloud', by('retailcloud-office').location, [0.5, 0.54]],
].map(([slug, photo, note, wide, tall = wide]) => ({
  ...by(slug),
  photo,
  note,
  focus: `--x:${wide[0]};--y:${wide[1]};--px:${tall[0]};--py:${tall[1]};--ratio:${ratio(photo)}`,
}))
// First visit of a session: the emblem is set out from the corners of the screen, and its centre opens onto the hero.
const intro = `<div class="opening-sheet" aria-hidden="true">${mark}<span class="opening-count">0</span></div>`
function hero() {
  return `<section class="hero" aria-label="Featured projects" aria-roledescription="carousel">
    <div class="stage">
     <div class="showcase">
      <div class="slides">${slides.map((p, i) => `<div class="slide ${i ? '' : 'current'}" style="${p.focus}" ${i ? 'hidden' : ''}>${pic(p.photo, openingSizes, !i)}${i ? '' : drawing(p.photo)}</div>`).join('')}</div>
      <div class="hero-foot">
       <div class="hero-copy">
        <h1><span><b>Interior design</b></span> <span><b>&amp; construction</b></span></h1>
        <p>Based in Kozhikode, Kerala, since ${c.since}. We design, fit out and build homes, hotels and workplaces across Kerala and South India, and have shipped furniture to the United States.</p>
        <div class="hero-actions">${btn('Explore projects', '/projects/', 'light')}<a class="btn on-photo" href="${wa}">${icon('whatsapp')} WhatsApp</a></div>
       </div>
      <div class="now"><div class="current-label" aria-live="off" aria-atomic="true">
      ${slides
        .map(
          (p, i) => `<a href="/projects/${p.slug}/" ${i ? 'hidden' : ''}>
        <small>${tag(p.type)} ${p.note}</small><strong>${p.title} ${icon('arrow')}</strong></a>`,
        )
        .join('')}
      </div>
      <div class="pager" role="group" aria-label="Choose a featured project"><button type="button" class="hold" aria-label="Pause slideshow">${icon('pause')}${icon('play')}</button>${slides
        .map(
          (p, i) =>
            `<button type="button" class="pick" aria-label="Show ${p.title}, ${p.note}, ${i + 1} of ${slides.length}"${i ? '' : ' aria-current="true"'}><img src="/assets/thumbs/${p.photo}.webp" width="264" height="176" alt="" fetchpriority="low" decoding="async"><span class="turn"><span></span></span></button>`,
        )
        .join('')}</div></div>
      </div>
      <noscript><style>.pager{display:none!important}</style></noscript>
     </div>
    </div>
  </section>`
}
// How LBS began: the three founders at their table, filling the window. On computers the photograph stands still while
// the town below climbs over it.
function companyStory() {
  return `<section class="story" id="studio" aria-labelledby="story-title"><div class="start"><h2 id="story-title"><span><b>It started in</b></span> <span><b>Kozhikode in <span class="year">${c.since}</span></b></span></h2>
  <p>Lalu, Baiju and Subeesh started LBS in ${c.since}. Today our work ranges from a timber screen in a studio apartment to the 13.5-metre interior dome at Markaz Knowledge City.</p>
  ${btn('Meet the founders', '/about/#founders', 'dark')}
  <div class="start-photo">${pic('founders-office', '100vw')}</div></div></section>`
}
// What came of it: the three figures, over a town with a building for each project. src/town.js lets the town grow with
// the scroll; without it, this is a list over a still picture of the finished town.
function town() {
  const still = (size) => `/assets/town/night${size}.webp?v=${VERSION}`
  return `<section class="town" aria-labelledby="town-title"><div class="town-hold"><div class="town-stage">
  <h2 id="town-title">Our work since ${c.since}</h2>
  <div class="town-room" aria-hidden="true"></div>
  <ul class="tally">${figures.map(([number, unit, name, line]) => `<li data-name="${name}"><h3><b>${number}</b> <span>${unit}</span></h3><p>${line}</p></li>`).join('')}</ul>
  <img class="town-still" src="${still('-s')}" srcset="${still('-s')} 1200w, ${still('')} 2400w" sizes="100vw" width="2400" height="1200" alt="Model of a town of 5,000 small buildings at night, with a river and lit windows" loading="lazy" decoding="async">
  </div></div></section>`
}
// The opening of the About page: the reception of LBS's office. src/room.js draws it and finishes it as the page opens.
// While the visitor scrolls, the room first tells about the company, and then goes through the hands of the five trades.
// Without it: a still picture, the texts and the list.
const made = (name) => `/assets/about/${name}.webp?v=${VERSION}`
const draft = (view) =>
  readFileSync(new URL(`../assets/about/lines-${view}.svg`, import.meta.url), 'utf8').replace('<svg xmlns="http://www.w3.org/2000/svg"', `<svg class="making-draft ${view}" aria-hidden="true"`)
// LBS's own words, from "About Us" in its portfolio (slide 2)
const tales = [
  [['Every great space', 'begins with a dream.'], `Since ${c.since}, LBS Builders & Interiors has been turning dreams into timeless spaces, with passion, precision and purpose.`],
  [['Every project', 'tells a story.'], 'A story of trust, craftsmanship and excellence: in sacred mosques, schools, luxury villas, star hotels and commercial spaces, across India and overseas.'],
  [['We don’t just', 'build buildings.'], 'We build places where life happens, memories are made and dreams come alive.'],
]
const trades = [
  ['Architects', 'The first lines: where the walls stand, where the light falls and how people move through.', 'Line drawing of the reception at LBS: a desk, a ribbed wall with the letters LBS and a glass meeting room'],
  ['Visualisers', 'They model the room, so you can look around it before anything is built.', 'The same view as a plain white model'],
  ['Draughtsmen', 'Every panel, joint and fitting gets its exact size, so nothing is left to guess on site.', 'The model with drawn outlines and measuring lines over it'],
  ['Technicians', 'The part nobody sees later: framing, wiring and lighting, fixed before the panels close.', 'The room under construction: timber frames, orange cable pipes, bare lamps and a ladder'],
  ['Contractors', 'Panels, stone and glass go in, the lamps come on, and the room is ready to be used.', 'The finished reception: a charcoal ribbed wall with steel letters, a blue-grey desk with roses, and a painted wall of arches behind glass'],
]
function room() {
  return `<section class="making" aria-labelledby="making-title" data-pictures="/assets/about/" data-version="?v=${VERSION}"><div class="making-hold"><div class="making-stage">
  <div class="making-open"><div class="making-view"><picture><source media="(max-aspect-ratio: 9/10)" srcset="${made('finished-tall-s')} 800w, ${made('finished-tall')} 1200w" sizes="100vw"><img src="${made('finished-wide-s')}" srcset="${made('finished-wide-s')} 1600w, ${made('finished-wide')} 2560w" sizes="100vw" width="2560" height="1440" alt="${trades[4][2]}" loading="lazy" decoding="async"></picture>${draft('wide')}${draft('tall')}</div>
  <div class="making-words"><div><h1 id="making-title"><span><b>Build with</b> <b>honesty.</b></span> <span><b>Create with</b> <b>heart.</b></span></h1>
  <p>Lalu, Baiju and Subeesh founded LBS on this belief in ${c.since}, and it has guided our work ever since.</p></div></div></div>
  <div class="tales">${tales.map(([lines, text]) => `<div class="tale"><div><h2>${lines.map((line) => `<span>${line}</span>`).join(' ')}</h2><p>${text}</p></div></div>`).join('')}</div>
  <div class="team"><div class="tale team-tale"><div><h2><span>One team,</span> <span>five trades</span></h2><p>Architects, visualisers, draughtsmen, technicians and contractors work together at LBS. Watch one room, our own reception, pass through their hands.</p></div></div><ol class="trades">${trades
    .map(
      ([name, line, alt]) =>
        `<li data-head="One team, five trades"><img src="${made(name.toLowerCase())}" width="1280" height="720" alt="${alt}" loading="lazy" decoding="async"><div><h3>${name}</h3><p>${line}</p></div></li>`,
    )
    .join('')}</ol></div></div></div></section>`
}
// The same choice as in src/room.js: tall or wide, and the larger pictures for large or sharp screens
const roomPictures = [
  ['wide-s', '(min-aspect-ratio: 9001/10000) and (max-width: 1199.9px), (min-aspect-ratio: 9001/10000) and (max-width: 1749.9px) and (max-resolution: 1.29dppx)'],
  ['wide', '(min-aspect-ratio: 9001/10000) and (min-width: 1750px), (min-aspect-ratio: 9001/10000) and (min-width: 1200px) and (min-resolution: 1.3dppx)'],
  ['tall-s', '(max-aspect-ratio: 9/10) and (max-width: 599.9px)'],
  ['tall', '(max-aspect-ratio: 9/10) and (min-width: 600px)'],
]
  .map(([kind, media]) => ['finished', 'unlit', 'depth'].map((name) => `<link rel="preload" as="fetch" crossorigin href="${made(`${name}-${name === 'depth' ? kind.replace('-s', '') : kind}`)}" media="(prefers-reduced-motion: no-preference) and ${media.replaceAll(', ', ', (prefers-reduced-motion: no-preference) and ')}">`).join(''))
  .join('')
function people() {
  return `<section class="people sheet" id="founders" aria-labelledby="founders-title"><div class="wrap"><h2 id="founders-title">The founders</h2>
  <p class="promise">Every wall we raise, every detail we craft and every space we shape carries our promise of quality, beauty and lasting value.</p>
  <ul class="desks">${founders
    .map((f) => `<li><div class="desk-name"><h3>${f.name}</h3><p>${f.role}</p></div><div class="desk-photo">${pic(f.photo, '(max-width:740px) 100vw, 33vw', false, '', true)}</div></li>`)
    .join('')}</ul></div></section>`
}
// Six services, each with the projects that show it. src/walk.js lays the walk over this list; without it the
// list is the section. Which photograph is a room, and how the visitor moves through it, is in walk.json.
const rooms = JSON.parse(readFileSync(new URL('./walk.json', import.meta.url), 'utf8'))
function walk() {
  const stop = (s) => {
    const inside = rooms.filter((room) => !room.page && room.service === s.slug)
    const also = s.projects.map((i) => projects[i]).filter((p) => !rooms.some((room) => !room.page && room.project === p.slug))
    const link = (p, note) =>
      `<a href="/projects/${p.slug}/"><strong>${p.title}</strong><span>${note || p.location}</span>${icon('arrow')}</a>`
    return `<li class="stop"><div class="stop-photos">${inside.map((room) => `<div class="frame">${pic(room.photo, '(max-width:740px) 92vw, 44vw', false, '', true)}</div>`).join('')}</div>
    <div class="stop-text"><h3><a href="/services/#${s.slug}">${s.title}</a></h3><p>${s.line}</p>
    <ul class="stop-projects">${inside
      .map(({ project, service, note, ...room }) => `<li data-room='${JSON.stringify(room)}'>${link(by(project), note)}</li>`)
      .join('')}${also.map((p) => `<li>${link(p)}</li>`).join('')}</ul></div></li>`
  }
  return `<section class="walk sheet" id="work" aria-labelledby="services-title" data-pictures="/assets/walk/" data-version="?v=${VERSION}">
  <div class="walk-hold"><div class="walk-stage"><div class="wrap walk-head"><h2 id="services-title">Our services</h2></div><ul class="stops">${services.map(stop).join('')}</ul></div></div>
  <div class="walk-end"><div><a href="/projects/">All projects ${icon('arrow')}</a><a href="/services/">All services ${icon('arrow')}</a></div></div></section>`
}
// The four stages named in the company film, shown by one table: drawn, marked out, joined and finished.
// src/house.js plays the scene over this list; without it the list is the section, with four still pictures.
function house() {
  const stages = [
    ['Visualise', 'We start from your site, plan and brief, and picture the finished space with you.', 'drawing', 'Line drawing of a Kerala house with two tiled roofs and a small courtyard between them'],
    ['Design', 'We work out the layout, materials, joinery and lighting, and agree them with you.', 'plan', 'The drawing with its roofs taken off: rooms, furniture and floor materials seen from above'],
    ['Build on site', 'We supervise and carry out the work on site, finish every detail and hand over on time.', 'room', 'The finished living room under a timber ceiling, with a slatted screen, a round wall light and a pale sofa'],
    ['Support', 'After handover, we stay available for <span class="nowrap">after-sales</span> support.', 'house', 'The finished house in the evening with its lights on'],
  ]
  return `<section class="house" aria-labelledby="process-title" data-pictures="/assets/house/" data-version="?v=${VERSION}">
  <div class="house-hold"><div class="house-stage"><h2 id="process-title">How a project runs</h2>
  <ol class="stages">${stages
    .map(
      ([title, body, picture, alt]) =>
        `<li><img src="/assets/house/${picture}.webp?v=${VERSION}" width="960" height="960" alt="${alt}" loading="lazy" decoding="async"><h3>${title}</h3><div><p>${body}</p></div></li>`,
    )
    .join('')}</ol></div></div></section>`
}

export const home = {
  url: '/',
  title: 'LBS Builders & Interiors | Interior Designers & Builders in Kozhikode',
  description:
    'Explore LBS interiors and construction in Kozhikode, Kerala. Discover courtyard homes, offices, Fezinn Hotel and Markaz Knowledge City. Book a consultation.',
  image: 'tigris-lobby',
  over: true,
  head: preload(slides[0].photo, openingSizes),
  intro,
  content: hero() + companyStory() + town() + reach() + walk() + house() + voices() + contactUs(),
}
// How wide a photograph has to be to fill the window, also when the window is tall
const full = (key, share = 100) => `max(${share}vw, ${Math.ceil(ratio(key) * 100)}vh)`
// What has to stay in view when a photograph is cut to a tall window (across, down)
const focus = { 'markaz-aerial': '61% 50%', 'alif-front': '27% 50%', 'tigris-lounge': '46% 50%', 'tigris-herbs': '24% 50%', 'tigris-dining': '30% 50%', 'tigris-treatment': '58% 50%', 'tigris-rest': '62% 50%', 'markaz-boardroom': '56% 50%', 'fezinn-breakfast': '72% 50%', 'fezinn-restaurant': '36% 50%', 'kuttiyadi-garden': '46% 50%', 'retail-ceiling': '44% 50%', 'villa-living': '58% 50%', 'tigris-hall': '36% 50%', 'tigris-columns': '8% 50%', 'fezinn-waiting': '70% 30%', 'xylem-hall': '42% 50%', 'retail-floor': '46% 50%' }
const at = (key) => (focus[key] ? ` style="--at:${focus[key]}"` : '')
const view = (key, eager) => scenery(key, full(key), eager).replace(/<img class="scene-lines"[^>]*>/, '') // the photograph alone
const on = showcase.map(by)
const kinds = ['All', ...new Set(on.map((p) => p.type))]
const filter = `<div class="pj-kinds" role="group" aria-label="Filter by project type" hidden>${kinds
  .map((kind, i) => `<button type="button" data-kind="${i ? kind : ''}" aria-pressed="${!i}">${kind}<sup>${i ? on.filter((p) => p.type === kind).length : on.length}</sup></button>`)
  .join('')}</div><p class="sr-only" aria-live="polite" id="result-count"></p>`
// One project with the window to itself: its photographs, and a strip at the foot that says which project it is. On the
// page of a project the next one stands in the same way.
const projectSheet = (p, steps = '', word = '') => `<a class="pj-photos of-${p.show.length}" href="/projects/${p.slug}/" tabindex="-1" aria-hidden="true">${p.show.map((key) => `<span${at(key)}>${pic(key, full(key, p.show.length > 1 ? 62 : 100), false, '', true)}</span>`).join('')}</a>
    <div class="pj-plate"><h2>${word && `<small>${word}</small> `}<a href="/projects/${p.slug}/">${p.title}</a></h2><p><span>Place</span>${p.location}</p><p><span>Work</span>${p.scope}</p>
    ${steps}<a class="go" href="/projects/${p.slug}/">View project ${icon('arrow')}</a></div>`
const inRoom = { ...focus, 'markaz-central-dome': '50% 21%' } // the dome keeps its centre in a low room
// The Projects page. It opens on a building with a room for every project; the room pointed at opens (src/building.js).
// Below, every project has the window to itself and rises over the one before it.
export const portfolio = {
  url: '/projects/',
  over: true,
  head: preload(on[0].front[0], full(on[0].front[0])),
  title: 'Interior Design & Building Projects in Kerala | LBS Builders & Interiors',
  description:
    'Explore LBS residential, hotel, office, education and cultural projects across Kerala, including Markaz Knowledge City and homes in Tirur and Kuttiyadi.',
  image: on[0].front[0],
  content: `<div class="rise"><section class="lead pj-lead pj-rooms"><nav class="pj-house" aria-label="All projects">${on
      .map(
        (p, i) => `<a class="pj-cell${i ? '' : ' open'}" href="/projects/${p.slug}/" data-kind="${p.type}" data-at="${(inRoom[p.front[0]] || '50 50').replaceAll('%', '')}"><span class="pj-photo">${pic(p.front[0], i ? '(max-width:740px) 90vw, 60vw' : full(p.front[0]), !i, '', true).replace('loading="lazy"', 'fetchpriority="low"')}</span>
    <strong class="pj-small">${p.title}</strong><span class="pj-inside" aria-hidden="true"><span class="pj-big"><b>${p.title}</b></span><span class="pj-where"><b>${p.location}</b>${p.scope}</span><span class="pj-enter">View project ${icon('arrow')}</span></span></a>`,
      )
      .join('')}</nav>
    <div class="pj-ground"><h1>Projects</h1>${filter}<a class="circle" href="#${on[0].slug}" aria-label="See the projects one by one">${icon('arrow', 'down')}</a></div></section>
    ${on
      .map(
        (p, i) => `<span class="pj-spot" id="${p.slug}" data-kind="${p.type}"></span><article class="pj-show sheet" data-kind="${p.type}">${projectSheet(
          p,
          `<div class="pj-steps"><a class="circle" href="#${i ? on[i - 1].slug : 'top'}" data-step="-1" aria-label="Previous project">${icon('arrow', 'top')}</a><a class="circle" href="#${on[i + 1]?.slug || 'enquiry'}" data-step="1" aria-label="Next project">${icon('arrow', 'down')}</a></div>
    `,
        )}</article>`,
      )
      .join('')}
    ${contactUs()}</div>`,
}
// A project: it opens on one photograph, with the list of its rooms. Then a few words, and every room in its own window.
export function projectPage(p, i) {
  const next = by(showcase[(showcase.indexOf(p.slug) + 1) % showcase.length])
  const [front, frontName] = p.front
  const service = serviceFor(i)
  const place = (name) => name.toLowerCase().replace(/[^a-z]+/g, '-')
  const spoken = { 'markaz-knowledge-city': ['markaz-ceo'], 'tigris-valley': ['tigris-valley-1', 'tigris-valley-2'] }[p.slug]
  const name = p.title.length > 18 ? 'long' : /\w{11}/.test(p.title) ? 'word' : '' // a long name, or one long word
  // Two tall photographs that follow one another share a window,
  const tall = ([key]) => ratio(key) < 1.02 || key === 'tigris-columns'
  const sheets = p.rooms.reduceRight((all, room) => (all[0]?.length === 1 && tall(room) && tall(all[0][0]) ? [[room, ...all[0]], ...all.slice(1)] : [[room], ...all]), [])
  // and a single one at the start stands beside the words about the project.
  const beside = sheets[0]?.length === 1 && tall(sheets[0][0]) ? sheets.shift() : []
  const part = ([key, title, words, side], sizes, id = '') =>
    `<div class="pj-part${side ? ' ' + side : ''}"${id}><button type="button" class="pj-photos" aria-label="Enlarge photograph: ${title}"><span${at(key)}>${pic(key, `(max-width:940px) 100vw, ${sizes}`)}</span><span class="circle">${icon('expand')}</span></button>
    <div class="pj-card"><h2>${title}</h2><p>${words}</p></div></div>`
  const seen = [p.front, ...p.rooms.filter(([key]) => key !== front)]
  return {
    url: '/projects/' + p.slug + '/',
    over: true,
    head: preload(front, full(front)),
    title: p.title + ' – ' + p.scope + ' | LBS Builders & Interiors',
    description: p.summary + ' ' + p.location + '.',
    image: front,
    extra: {
      mainEntity: {
        '@type': 'CreativeWork',
        name: p.title,
        description: p.summary,
        image: seen.map(([key]) => c.origin + imageSrc(key)),
        locationCreated: { '@type': 'Place', name: p.location },
      },
    },
    content: `<div class="rise"><section class="lead pj-lead pj-page"${at(front)}><div class="scene-pics" style="view-transition-name:project-image">${view(front, true)}</div>
    <a class="pj-back" href="/projects/">${icon('arrow', 'left')} All projects</a>
    <div class="scene-copy"><h1${name && ` class="${name}"`}>${p.title}</h1><p>${p.location}</p></div>
    ${
      seen.length > 1
        ? `<nav class="walk-index lead-index" aria-label="Photographs of ${p.title}">${seen
            .map(([key, title], n) => `<a href="#${n ? place(title) : 'about-project'}" data-scene="${key}"${n ? '' : ' class="here"'}><span>${title}</span></a>`)
            .join('')}${p.slug === 'markaz-knowledge-city' ? '<a href="#township"><span>Eight interiors</span></a>' : ''}</nav>${seen
            .slice(1)
            .map(([key]) => `<template data-scene="${key}">${view(key)}</template>`)
            .join('')}`
        : ''
    }</section>
    <section class="pj-brief${beside.length ? ' pj-room pj-beside' : ''} sheet" id="about-project"><p class="pj-summary">${p.summary.replace(/\d\S*-\w+/, '<span>$&</span>')}</p>
    <div class="pj-more"><dl><div><dt>Place</dt><dd>${p.location}</dd></div><div><dt>Type</dt><dd>${p.type}</dd></div><div><dt>Work</dt><dd>${p.scope}</dd></div></dl>
    <div><p>${p.text}</p>${btn('Discuss a similar project', '#enquiry" data-service="' + service, 'dark')}</div></div>${beside.map((room) => part(room, full(room[0], 42), ` id="${place(room[1])}"`)).join('')}</section>
    ${sheets
      .map((rooms) => {
        const kind = rooms.length > 1 ? 'pj-pair' : 'pj-wide'
        return `${rooms.map(([, title]) => `<span class="pj-spot" id="${place(title)}"></span>`).join('')}<article class="pj-show pj-room ${kind} sheet">${rooms
          .map((room) => part(room, full(room[0], kind === 'pj-pair' ? 50 : 100)))
          .join('')}</article>`
      })
      .join('')}
    ${p.slug === 'markaz-knowledge-city' ? townshipView() : ''}
    ${spoken ? voices(false, spoken) : ''}
    <span class="pj-spot"></span><article class="pj-show pj-next sheet">${projectSheet(next, '', 'Next project')}</article>
    ${contactUs()}</div>${
      p.rooms.length ? `<dialog class="pj-large" aria-label="Photographs of ${p.title}"><button type="button" class="circle dismiss" aria-label="Close">${icon('close')}</button>
    <figure><img alt=""><figcaption aria-live="polite"></figcaption></figure>${p.rooms.length > 1 ? cycle('Previous photograph', 'Next photograph') : ''}</dialog>` : ''
    }`,
  }
}
// Markaz Knowledge City from above, with the eight interiors by LBS. Pointing at a name brings its building closer.
function townshipView() {
  return `<section class="pj-town sheet" id="township" aria-labelledby="township-title"><div class="pj-view"><div class="pj-land" style="--ratio:${ratio('markaz-above')}">${pic('markaz-above', full('markaz-above'))}
    ${township.map(([name, x, y]) => `<span class="pj-tag${x < 0.09 ? ' from-left' : x > 0.9 ? ' from-right' : ''}" style="--x:${x};--y:${y}" aria-hidden="true">${name}</span>`).join('')}</div></div>
    <div class="pj-eight"><h2 id="township-title">Eight interiors <span>in one township</span></h2><p>LBS designed and carried out all eight.</p><ul>${township
      .map(([name, x, y, slug]) => `<li>${slug ? `<a href="/projects/${slug}/" data-at="${x} ${y}">${name}${icon('arrow')}</a>` : `<button type="button" data-at="${x} ${y}">${name}</button>`}</li>`)
      .join('')}</ul></div></section>`
}
function serviceFor(index) {
  return services.find((s) => s.projects.includes(index)).slug
}
// Each service is one room of the walk, as on the home page. More of its photographs (`tall` in data.mjs) rise beside the
// words, as tall as the window. Without the walk the finished picture stands there from the start.
function serviceRoom(s) {
  const { page, project, service, note, ...room } = rooms.find((r) => r.page === 'services' && r.service === s.slug)
  const more = s.tall.map(([key, of, name]) => {
    const inner = `${pic(key, '(max-width:940px) 100vw, 36vw')}<strong>${name || by(of).title}</strong>`
    return of ? `<a class="tall" href="/projects/${of}/">${inner}</a>` : `<div class="tall">${inner}</div>`
  })
  return `<li class="stop with-${more.length}" id="${s.slug}"><div class="stop-photos"><div class="frame">${pic(room.photo, '100vw', false, '', true)}</div></div>
    <div class="talls">${more.join('')}</div>
    <div class="stop-text"><h2>${s.title.replace('& woodwork', '&amp;&nbsp;woodwork')}</h2><p class="made">${s.line}</p><p class="how">${s.body}</p>
    <div class="stop-do">${btn('Enquire', '#enquiry" data-service="' + s.slug, 'light')}<ul class="stop-projects"><li data-room='${JSON.stringify(room)}'><a href="/projects/${project}/"><strong>${by(project).title}</strong><span>${note || by(project).location}</span>${icon('arrow')}</a></li></ul></div></div></li>`
}
// Rooms for a home, side by side: the one that is pointed at opens (src/site.js).
function homes() {
  return `<section class="homes sheet" aria-labelledby="homes-title"><div class="wrap"><h2 id="homes-title">Rooms we design for homes</h2>
  <p><strong>Crafting spaces, building dreams.</strong> These are our design views, drawn before the work starts. We can take your home turnkey, from the first view to handover.</p>
  <ul class="panes">${homeRooms
    .map((r, i) => `<li${i ? '' : ' class="on"'} style="--at:${r.at}"><button type="button">${pic(r.photo, '(max-width:940px) 100vw, 40vw', false, '', true)}<strong>${r.name}</strong><span>${r.line}</span></button></li>`)
    .join('')}</ul></div></section>`
}
export const servicePage = {
  url: '/services/',
  title: 'Turnkey Interiors & Construction Services in Kerala | LBS',
  description:
    'Residential interiors, commercial fit-outs, hotel and institutional interiors, custom woodwork and building construction from our team in Olavanna, Kozhikode.',
  image: 'fezinn-lobby',
  over: true,
  content: `<div class="services"><section class="opener"><div class="cover"><h1>Interiors, woodwork and building construction</h1>
     <ul class="strips">${services.map((s, i) => `<li${i ? '' : ' class="on"'}><a href="#${s.slug}">${pic(s.strip, '(max-width:940px) 100vw, 44vw', i === 0, '', true)}<strong>${s.title.replace(/& (?=\w{1,8}\b)/, '&amp;&nbsp;')}</strong><span>${s.line}</span></a></li>`).join('')}</ul></div></section>
    <section class="walk serve sheet" aria-label="Our services" data-pictures="/assets/walk/" data-version="?v=${VERSION}"><div class="walk-hold"><div class="walk-stage"><ul class="stops">${services.map(serviceRoom).join('')}</ul></div></div></section>
    ${homes()}${plotOfServices()}${contactUs()}</div>`,
}
export const about = {
  url: '/about/',
  over: 'paper',
  head: roomPictures,
  title: 'Our Story | LBS Builders & Interiors, Kozhikode, Kerala',
  image: 'founders-office',
  description:
    'See how the LBS team makes a room, meet the three founders, hear from three clients and watch the company film. Interiors and construction from Olavanna, Kozhikode.',
  content: room() + people() + voices(false) + brandFilm() + contactUs(),
}
// The opening of the Contact page: Kozhikode as a white model, with the two offices on it and the way between them. The
// ink plan stands there first and the model rises over it, like every photograph that opens a page. On the sea sails an uru,
// the timber ship that is built by hand at Beypore, not far from the head office (scripts/uru).
function offices() {
  const at = ([x, y]) => `--x:${x};--y:${y}`
  const model = (size) => `/assets/map/kozhikode${size}.webp?v=${VERSION}`
  return `<section class="lead city" aria-labelledby="contact-title"><div class="city-plan">
    <img class="scene-lines" src="${model('-lines')}" width="1800" height="1024" alt="" decoding="async" fetchpriority="high">
    <div class="scene-photo"><img src="${model('-s')}" srcset="${model('-s')} 1800w, ${model('')} 3600w" sizes="max(288vh, 1950px)" width="3600" height="2047" alt="Relief plan of Kozhikode with the two LBS offices, in Olavanna and Nethaji Nagar" decoding="async"></div>
    <div class="uru" aria-hidden="true"><img src="/assets/map/uru-s.webp?v=${VERSION}" srcset="/assets/map/uru-s.webp?v=${VERSION} 740w, /assets/map/uru.webp?v=${VERSION} 1480w" sizes="max(26vw, 360px)" width="1480" height="1040" alt="" loading="lazy" decoding="async"></div>
    <svg class="city-way" viewBox="0 0 1000 568.5" aria-hidden="true"><path pathLength="1" d="${city.way}"/></svg>
    <div class="city-names" aria-hidden="true">${city.names.map(([name, ...spot]) => `<span style="${at(spot)}">${name}</span>`).join('')}</div>
    <ul class="places">${c.offices.map((office, i) => `<li style="${at(city.offices[i])}"><div class="place"><h2>${office.name}</h2>${address(office)}</div></li>`).join('')}</ul></div>
    <div class="city-copy"><h1 id="contact-title">Contact us</h1>${contactLine}</div></section>`
}
export const contact = {
  url: '/contact/',
  title: 'Contact LBS Builders & Interiors | Book a Kozhikode Consultation',
  image: 'villa-armchair',
  description:
    'Visit LBS in Olavanna or at Nethaji Nagar, Kozhikode. Call ' +
    c.phone +
    ' or share your interior design, fit-out or building enquiry by WhatsApp or email.',
  content: `<div class="rise">${offices()}${contactUs(false)}</div>`,
  over: 'paper',
}
export const missing = {
  url: '/404.html',
  title: 'Page not found | LBS Builders & Interiors',
  missing: true,
  description: 'Return to the LBS project portfolio.',
  over: true,
  content: `<section class="lead pj-lead pj-page"${at('villa-living')}><div class="scene-pics">${view('villa-living', true)}</div>
    <div class="scene-copy"><h1>Page not found</h1><p>This page has moved or no longer exists.</p>${btn('Explore projects', '/projects/', 'light')}</div></section>`,
}
