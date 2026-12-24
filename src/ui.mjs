import { company as c, services, projects, presence, atlas, voices as clientVoices, film, alt, founders, photoCredits, mapCredit, cityCredit } from './data.mjs'
import { existsSync, readFileSync } from 'node:fs'
import images from './images.json' with { type: 'json' }
import blur from './blur.json' with { type: 'json' }
import plot from './plot.json' with { type: 'json' }

export const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
export const openingSizes = '(max-width:740px) 160vh, 100vw'
export const num = (n) => String(n).padStart(2, '0')
export const tag = (type) => `<span class="tag">${type}</span>`
export const wa =
  'https://wa.me/' +
  c.whatsApp +
  '?text=' +
  encodeURIComponent('Hello LBS, I’d like to discuss a project.')
const paths = {
  arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  up: '<path d="M5 19 19 5M5 5h14v14"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  plus: '<path d="M3 12h18M12 3v18"/>',
  menu: '<path d="M1 9h22M1 16h22"/>',
  play: '<path fill="currentColor" stroke="none" d="M6 3v18l15-9z"/>',
  pause: '<path fill="currentColor" stroke="none" d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
  mute: '<path d="M11 5 6.5 9H3v6h3.5l4.5 4z"/><path d="m16 9.5 5 5m0-5-5 5"/>',
  expand: '<path d="M4 10V4h6m10 10v6h-6M4 4l6 6m4 4 6 6"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
  whatsapp:
    '<path d="M3.6 17.2A9.8 9.8 0 1 1 7 20.6L2 22z"/><path stroke="none" fill="currentColor" d="M8.6 6.7c-.5 0-1 .1-1.5.8-.6.8-.9 1.7-.5 3.1.7 2.5 3.7 5.7 6.9 6.6 1.5.4 2.8.2 3.5-.7.4-.5.6-1.6.4-1.9-.2-.2-2.6-1.4-2.9-1.3l-1.3 1.4c-1.5-.5-3.2-2-3.9-3.5.6-.8 1.2-1.2 1.1-1.7l-1-2.5c-.1-.2-.4-.3-.8-.3Z"/>',
}
const UPRIGHT = '(max-width: 940px) and (max-aspect-ratio: 1/1)' // windows that get the tall pictures
export const icon = (name = 'up', cls = '') =>
  `<svg class="icon ${cls}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
export const ratio = (key) => +(images[key][0] / images[key][1]).toFixed(4)
export const imageSrc = (key) => `/assets/images/${key}-${images[key][0]}.webp`
const set = (key, ext) => images[key][2].map((w) => `/assets/images/${key}-${w}.${ext} ${w}w`).join(', ')
// A photograph over its own 20-pixel blur, in AVIF where it was exported, WebP otherwise.
export function pic(
  key,
  sizes = '100vw',
  eager = false,
  cls = '',
  decorative = false,
  description = alt[key],
) {
  const [width, height, , avif] = images[key]
  const img = `<img class="${cls}" style="background-image:url(${blur[key]})" src="${imageSrc(key)}" srcset="${set(key, 'webp')}" sizes="${sizes}" width="${width}" height="${height}" alt="${decorative ? '' : esc(description)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
  return avif
    ? `<picture><source type="image/avif" srcset="${set(key, 'avif')}" sizes="${sizes}">${img}</picture>`
    : img
}
export const preload = (key, sizes) =>
  `<link rel="preload" as="image" type="image/avif" fetchpriority="high" imagesrcset="${set(key, 'avif')}" imagesizes="${sizes}">`
// The line drawing of a photograph (scripts/drawings.py), if one was kept. Decoration only.
export function drawing(key) {
  try {
    const svg = readFileSync(new URL(`../assets/drawings/${key}.svg`, import.meta.url), 'utf8')
    return svg.replace('<svg xmlns="http://www.w3.org/2000/svg"', '<svg class="draft" aria-hidden="true"')
  } catch {
    return ''
  }
}
export const btn = (label, url, cls = '') =>
  `<a class="btn ${cls}" href="${url}">${label} ${icon('arrow')}</a>`
export const label = (s) => `<span class="tag">${s}</span>`
export const cycle = (prev, next) =>
  `<div class="controls"><button type="button" class="circle prev" aria-label="${prev}">${icon('arrow')}</button><button type="button" class="circle next" aria-label="${next}">${icon('arrow')}</button></div>`
// The emblem is inline so its centre square follows the text colour on light and dark grounds.
export const mark = `<svg class="mark" viewBox="0 0 100 100" width="45" height="45" aria-hidden="true"><g fill="none" stroke-width="8"><path stroke="#fe0005" d="M39 0v32h18"/><path stroke="#0094fb" d="M100 39H68v18"/><path stroke="#6fcb00" d="M61 100V68H43"/><path stroke="#ff7802" d="M0 61h32V43"/></g><path class="core" fill="currentColor" d="M44 44h12v12H44z"/></svg>`
const brand = `<a href="/" class="brand" aria-label="LBS Builders and Interiors, home">${mark}<span>LBS</span><b>Builders &amp;<br>Interiors</b></a>`
const navItems = [
  ['Home', '/'],
  ['Projects', '/projects/'],
  ['Services', '/services/'],
  ['About', '/about/'],
  ['Contact', '/contact/'],
]
// The home page can scroll by itself (src/tour.js). Without that file, and with reduced motion, the button is not shown.
const autoScroll = `<button type="button" class="tour" hidden><svg class="tour-line" aria-hidden="true"><rect x="1" y="1" rx="5" pathLength="1"/></svg><span class="tour-icons">${icon('play')}${icon('pause')}</span><span class="tour-word">Auto scroll</span></button>`
function header(url, over) {
  const links = navItems.map(
      ([name, path], i) =>
        `<a href="${path}" data-image="${imageSrc(['tigris-lobby', 'markaz-dome', 'studio-lounge', 'nadumuttam', 'fezinn-lounge'][i])}" ${url === path ? 'aria-current="page"' : path != '/' && url.startsWith(path) ? 'aria-current="location"' : ''}>${name}</a>`,
    )
  return `<a class="skip" href="#main">Skip to content</a>
  <header class="site-head${over ? ' over' : ''}${over === 'paper' ? ' on-paper' : ''}"><div class="wrap head-row">${brand}
    <nav class="primary" aria-label="Main navigation">${links.slice(1).join('')}</nav>
    <div class="actions">
      <a class="circle chat" aria-label="WhatsApp" href="${wa}">${icon('whatsapp')}</a>
      ${btn('Start a project', '/contact/#enquiry', 'dark')}
      <button type="button" class="circle toggle" aria-controls="menu" aria-expanded="false" aria-label="Open menu">${icon('menu')}</button>
      ${url === '/' ? autoScroll : ''}
    </div>
  </div></header>
  <dialog id="menu" aria-label="Site menu">
    <div class="wrap head-row">${brand}<button class="circle dismiss" aria-label="Close menu">${icon('close')}</button></div>
    <div class="wrap menu-content"><nav aria-label="Explore">${links.join('')}</nav>
    <div class="menu-aside">${pic('nadumuttam', '26vw', false, '', true)}
    <div>${contactLinks}${btn('Start a project', '/contact/#enquiry', 'light')}</div></div></div>
  </dialog>`
}
export const contactLinks = `<a href="tel:${c.phone.replaceAll(' ', '')}">${c.phone}</a><a href="mailto:${c.email}">${c.email}</a><a href="${wa}" class="inline">${icon('whatsapp')} WhatsApp</a>`
export const address = (office) =>
  `<address>${office.lines.join('<br>')}<br>${c.city}, ${c.region} ${office.postalCode}</address><a class="inline" aria-label="Get directions to the ${office.name.toLowerCase()}" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(office.map)}" target="_blank" rel="noopener">Get directions ${icon()}</a>`
function footer(content) {
  const credits = Object.keys(photoCredits).filter((key) => content.includes(`/images/${key}-`)).map((key) => photoCredits[key])
  if (content.includes('data-map=')) credits.push(mapCredit)
  if (content.includes('/map/kozhikode')) credits.push(cityCredit)
  return `<footer class="sheet"><div class="wrap">
    <div class="foot-sign" aria-hidden="true">${mark}<span class="foot-name"><b>LBS</b><span>Builders &amp;<br>Interiors</span></span></div>
    <div class="foot-grid"><p><strong>${c.slogan.replace('. ', '.<br>')}</strong>Interior design &amp; construction<br>Kozhikode, Kerala, since ${c.since}</p>
    ${c.offices.map((office) => `<div><h2>${office.name}</h2>${address(office)}</div>`).join('')}
    <div><h2>Contact</h2>${contactLinks}</div>
    <div><h2>Follow</h2>${c.social.map((url, i) => `<a href="${url}" target="_blank" rel="noopener">${['Instagram', 'Facebook', 'YouTube'][i]} ${icon()}</a>`).join('')}</div></div>
    <div class="foot-base"><span>© ${new Date().getFullYear()} LBS Builders and Interiors LLP, <span class="nowrap">LLPIN ${c.llpin}</span></span><a href="#top">Back to top ${icon('arrow', 'top')}</a></div>${credits.length ? `<p class="foot-credit">${credits.join('. ')}</p>` : ''}
  </div></footer>`
}
// Where LBS works, on a relief map that draws back from the office (src/map.js). Without it: a list and a still map.
export function reach(cls = '') {
  const steps = [
    {
      name: 'Olavanna',
      body: 'Our head office is near Vandana Bus Stop, with a branch at Vanji Arcade, Nethaji Nagar.',
      places: [],
    },
    ...presence,
  ]
  const still = (name) =>
    `<img src="/assets/map/${name}-s.webp?v=${VERSION}" srcset="/assets/map/${name}-s.webp?v=${VERSION} 1448w, /assets/map/${name}.webp?v=${VERSION} 2496w" sizes="(max-width:940px) 130vw, 90vw" width="2496" height="1995" alt="${name === 'south' ? 'Relief map of southern India with Kerala, Karnataka, Tamil Nadu and Telangana marked' : ''}" loading="lazy" decoding="async">`
  return `<section class="reach${cls}" aria-labelledby="reach-title" data-map="/assets/map/" data-version="?v=${VERSION}"><div class="reach-hold"><div class="reach-stage">
    <h2 id="reach-title">From Olavanna outward</h2>
    <div class="relief"><span class="still">${still('south')}${still('south-states')}</span></div>
    <div class="room" aria-hidden="true"></div>
    <div class="prints">${atlas.prints
      .map(([slug, photo, place, wide, phone]) => {
        const p = projects.find((each) => each.slug === slug)
        return `<a class="print" href="/projects/${slug}/" data-pin="${place}" data-wide="${wide}" data-phone="${phone}">${pic(photo, '(max-width:940px) 200px, 400px', false, '', true)}<span>${p.title}</span></a>`
      })
      .join('')}</div>
    <div class="spots" aria-hidden="true">${atlas.names.map(([name, at, on, look]) => `<span class="spot ${look}" data-at="${at}" data-on="${on.join(' ')}"><b>${name}</b></span>`).join('')}</div>
    <ol class="rings">${steps
      .map(
        (r) => `<li><h3>${r.name}</h3><div><p>${r.body}</p>${r.places.length ? `<ul aria-label="${r.name}: places">${r.places.map((p) => `<li>${p}</li>`).join('')}</ul>` : ''}</div></li>`,
      )
      .join('')}</ol></div></div></section>`
}
const credit = (v) => (v.person ? v.person + ', ' : '') + v.org
const clip = (slug) => '/assets/voices/' + slug
// Client voices: three interviews, each with every word of its English captions as text. src/voices.js turns the list
// into one screen, on which the words move along with the film; without it, this is the list with links to the clips.
// The words come from the caption files that scripts/voices.py writes. `quote` in data.mjs marks the lines that stand
// there before the film starts.
const seconds = (stamp) => stamp.split(':').reduce((sum, part) => sum * 60 + Number(part), 0)
const cues = (slug) =>
  readFileSync(new URL(`../assets/voices/${slug}-en.vtt`, import.meta.url), 'utf8')
    .trim()
    .split(/\r?\n\r?\n/)
    .slice(1)
    .map((cue) => {
      const [time, ...text] = cue.split(/\r?\n/)
      const [from, to] = time.split(' --> ').map(seconds)
      return { from, to, text: text.join(' ') }
    })
export function voices(filmLink = true, only) {
  const clients = only ? clientVoices.filter((v) => only.includes(v.slug)) : clientVoices
  return `<section class="voices sheet" aria-labelledby="voices-title"><div class="voice-room">
    <h2 id="voices-title">${only?.length === 1 ? 'In our client’s words' : 'In our clients’ words'}</h2>
    <div class="clients">${clients
      .map((v, i) => {
        const lines = cues(v.slug)
        if (!lines.some((line) => v.quote.includes(line.text))) throw new Error('The quote of ' + v.slug + ' is not in its captions')
        return `<article class="client${i ? '' : ' on'}" data-clip="${clip(v.slug)}" style="--x:${v.focus}">
      <div class="client-view"><img src="${clip(v.slug)}-1600.webp" srcset="${clip(v.slug)}-960.webp 960w,${clip(v.slug)}-1600.webp 1600w" sizes="(max-width:940px) 100vw, 85vw" width="1600" height="900" alt="${esc(credit(v))}, in the interview" loading="lazy" decoding="async"></div>
      <blockquote><div>${lines.map((line) => `<p data-from="${line.from}" data-to="${line.to}"${v.quote.includes(line.text) ? ' class="said"' : ''}>${line.text}</p>`).join('')}</div></blockquote>
      <p class="client-name"><strong>${credit(v)}</strong><span>${v.topic}</span></p>
      <a class="client-link btn light" href="${clip(v.slug)}.mp4">${icon('play')} Watch the interview, ${v.length}</a></article>`
      })
      .join('')}</div>
    <div class="voice-bar"><div class="voice-buttons" hidden><button type="button" class="btn light voice-play"><span class="voice-icons">${icon('play')}${icon('pause')}</span><span class="voice-word">Play with sound</span><span class="voice-time">${clients[0].length}</span></button><button type="button" class="voice-hold" hidden aria-label="Pause the silent preview">${icon('pause')}${icon('play')}</button></div>${filmLink ? `<a class="inline" href="/about/#film">Watch the LBS story ${icon('arrow')}</a>` : ''}</div>
    <nav class="walk-index voice-index" aria-label="Choose an interview" hidden>${clients.map((v, i) => `<button type="button" data-length="${v.length}" aria-label="${esc(credit(v))}: ${v.topic}"${i ? '' : ' aria-current="true"'}><span>${v.topic}</span><i><b></b></i></button>`).join('')}</nav>
    </div></section>`
}
// The brand film loads from YouTube only when a visitor presses play.
export function brandFilm() {
  return `<section class="film sheet" id="film" aria-labelledby="film-title"><div class="film-panel"><button type="button" class="film-cover" data-youtube="${film.youtube}" aria-label="Play ${film.title}, ${film.length}, on YouTube">
    ${pic('founders-work', '(max-width:940px) 110vw, 105vw', false, '', true)}</button>
    <p class="film-belief">We don’t measure our success by the number of projects we complete. We measure it by the smiles we create, the relationships we build and the confidence our clients place in us.</p>
    <div class="scene-copy"><h2 id="film-title">${film.title}</h2><p>How the company works, with the founders and three clients.</p><span class="btn light film-play">${icon('play')} Play the film <span>${film.length}</span></span></div>
    <noscript><a class="inline" href="https://youtu.be/${film.youtube}">Watch ${film.title} on YouTube ${icon()}</a></noscript></div></section>`
}
// A photograph with its line drawing under it (scripts/sketches.py), for the places where the one is built over the other.
export const scenery = (key, sizes = '(max-width:940px) 130vw, 66vw', eager = false) =>
  `<div class="scene-pic" data-scene="${key}">${existsSync(new URL(`../assets/sketches/${key}.svg`, import.meta.url)) ? `<img class="scene-lines" src="/assets/sketches/${key}.svg" width="${images[key][0]}" height="${images[key][1]}" alt="" ${eager ? '' : 'loading="lazy" '}decoding="async">` : ''}<div class="scene-photo">${pic(key, sizes, eager, '', true)}</div></div>`
// The services as a plot of earth. The chosen one is marked on it in lime and then rises from it. Each building is a
// picture over the empty plot; the ones not chosen wait in templates (src/site.js).
export function plotOfServices() {
  const picture = (key) => `<picture><source media="${UPRIGHT}" srcset="/assets/plot/${key}-s.webp"><img src="/assets/plot/${key}.webp" width="2560" height="1340" alt="" loading="lazy" decoding="async"></picture>`
  const lines = (view, name) => `<svg class="${name}" viewBox="0 0 ${plot[view].size.join(' ')}"><path pathLength="1" d="${plot[view].home}"/></svg>`
  return `<section class="ground-sec sheet" aria-labelledby="ground-title">
   <div class="plot" aria-hidden="true"><div class="plot-stage">${picture('open')}${lines('wide', 'level')}${lines('tall', 'upright')}<div class="plot-now">${picture('home')}</div></div></div>
   ${services.map(({ plot: key }) => `<template data-plot="${key}" data-wide="${plot.wide[key]}" data-tall="${plot.tall[key]}">${picture(key)}</template>`).join('')}
   <div class="ground"><h2 id="ground-title">What would you like to build?</h2>
    <fieldset class="kinds" hidden><legend class="sr-only">Choose a service</legend>${services.map((s, i) => `<label><input type="radio" name="kind" data-plot="${s.plot}"${i ? '' : ' checked'}>${s.title}</label>`).join('')}</fieldset>
    <div class="slip facts" aria-live="polite">${services
      .map(
        (s, i) => `<div class="fact${i ? '' : ' on'}" data-plot="${s.plot}"><div class="cell"><span>${s.title}</span><p>${s.line}</p></div><div class="cell"><span>Projects</span><p>${s.projects.map((n) => `<a href="/projects/${projects[n].slug}/">${projects[n].title}</a>`).join(', ')}</p></div><a class="see" href="#${s.slug}">See photographs ${icon('arrow')}</a><a class="go" href="#enquiry" data-service="${s.slug}">Enquire</a></div>`,
      )
      .join('')}</div></div></section>`
}
// Contact: the desk in LBS's reception, with everything a visitor needs to reach the company, and a form. On the Contact
// page the phone number and the offices already stand above, so there `direct` is off and only the form is left.
export function contactUs(direct = true) {
  const picture = (state) => `<picture class="desk-${state}"><source media="${UPRIGHT}" srcset="/assets/contact/${state}-s.webp"><img src="/assets/contact/${state}.webp" width="2560" height="1340" alt="" loading="lazy" decoding="async"></picture>`
  const cell = (label, field) => `<label><span>${label}</span>${field}</label>`
  const choices = [...services.map((s) => [s.title, s.ask, s.slug]), ['Not sure yet', 'help choosing a service', '']]
  return `<section class="contact-sec sheet" id="enquiry" aria-labelledby="enquiry-title">
   <div class="desk" aria-hidden="true">${picture('dim')}${picture('day')}</div>
   <div class="contact-in"><div class="contact-copy">${
     direct
       ? `<h2 id="enquiry-title">Contact us</h2><a class="big-phone" href="tel:${c.phone.replaceAll(' ', '')}">${c.phone}</a>
    <div class="contact-ways"><a class="btn light" href="${wa}">${icon('whatsapp')} WhatsApp</a><a class="btn light" href="mailto:${c.email}">${icon('mail')} ${c.email}</a></div>
    <ul class="contact-offices">${c.offices.map((office) => `<li><h3>${office.name}</h3>${address(office)}</li>`).join('')}</ul>`
       : `<h2 id="enquiry-title">Send an enquiry</h2><p>Tell us what you need. Your message opens in WhatsApp or email, ready to send.</p>`
   }</div>
   <form class="slip" hidden aria-label="Send an enquiry" action="https://wa.me/${c.whatsApp}" method="get" target="_blank" rel="noopener" data-email="${c.email}">
    ${cell('Your name', '<input name="name" placeholder="Full name" autocomplete="name" maxlength="80" required pattern=".*[^\\s].*">')}${cell('Phone number', '<input type="tel" name="phone" placeholder="+91" autocomplete="tel" maxlength="25" pattern="\\+?[0-9 \\(\\)\\-]{7,24}" required>')}${cell('What do you need?', `<select name="service" required><option value="">Choose a service</option>${choices.map(([title, ask, slug]) => `<option value="${ask}" data-slug="${slug}">${title}</option>`).join('')}</select>`)}${cell('Your message', '<textarea name="details" maxlength="650" rows="1" placeholder="Place, size, budget, start date"></textarea>')}<button type="submit" value="wa">${icon('whatsapp')} Send on WhatsApp</button>
    <div class="under"><p>WhatsApp opens with your message. Nothing is sent until you press send there.</p><button type="submit" class="inline" value="email">Send by email instead ${icon('arrow')}</button><p class="status" role="status"></p></div>
   </form></div></section>`
}
export const contactLine = `<div class="direct"><a class="big-phone" href="tel:${c.phone.replaceAll(' ', '')}">${c.phone}</a><a href="mailto:${c.email}">${c.email}</a><a href="${wa}">${icon('whatsapp')} WhatsApp</a></div>`
export const VERSION = 81
// In the page itself and before the first script: from the style sheet it often came too late, and the browser then
// dropped the page change and showed the new page another way each time.
const pageChange = '@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}'
// Runs before the first paint. "motion" allows movement, "held" the two sections that hold the page (large
// screens with a mouse), "opening" the intro, once per session, "arrived" marks a page reached by a page
// transition. If motion.js has not started within 3.5 seconds, all of it is dropped and everything shows.
const boot = (intro) =>
  `(d=>{let c=d.classList,q=s=>matchMedia(s).matches,n=1;if(q('(prefers-reduced-motion:reduce)'))return;c.add('motion');q('(min-width:1024px) and (min-height:620px) and (hover:hover) and (pointer:fine)')&&c.add('held');try{n=sessionStorage.lbsOpened;sessionStorage.lbsOpened=1}catch(e){}${intro ? `n||location.hash||c.add('opening');` : ''}addEventListener('pagereveal',e=>{c.add('seen');e.viewTransition&&c.add('arrived')});setTimeout(()=>{c.contains('ready')||c.remove('motion','held','opening')},3500)})(document.documentElement)`
const postal = (office) => ({
  '@type': 'PostalAddress',
  streetAddress: office.lines.join(', '),
  addressLocality: c.city,
  addressRegion: c.region,
  postalCode: office.postalCode,
  addressCountry: 'IN',
})
export function layout({
  url,
  title,
  description,
  content,
  image = 'heritage-villa',
  extra,
  missing = false,
  head = '',
  over = false, // the header lies on the photograph at the top; 'paper': the photograph starts as a drawing
  intro = '',
  scripts = [],
}) {
  const canonical = c.origin + url
  const og = c.origin + '/assets/images/' + image + '-og.jpg'
  const business = {
    '@type': ['GeneralContractor', 'HomeAndConstructionBusiness'],
    '@id': c.origin + '/#business',
    name: c.name,
    legalName: 'LBS Builders and Interiors LLP',
    slogan: c.slogan,
    identifier: { '@type': 'PropertyValue', propertyID: 'LLPIN', value: c.llpin },
    url: c.origin + '/',
    image: og,
    email: c.email,
    telephone: c.phone.replaceAll(' ', ''),
    sameAs: c.social,
    founder: founders.map((f) => ({ '@type': 'Person', name: f.name, jobTitle: f.role })),
    address: postal(c.offices[0]),
    location: c.offices.map((office) => ({ '@type': 'Place', name: office.name, address: postal(office) })),
    areaServed: presence.flatMap((r) => (r.name === 'Kerala' ? ['Kerala'] : r.places)),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Design and construction',
      itemListElement: services.map((s) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: s.title, url: c.origin + '/services/#' + s.slug },
      })),
    },
  }
  const page = {
    '@type':
      url === '/contact/'
        ? 'ContactPage'
        : url === '/about/'
          ? 'AboutPage'
          : url === '/projects/'
            ? 'CollectionPage'
            : 'WebPage',
    url: canonical,
    name: title,
    description,
    about: { '@id': business['@id'] },
    inLanguage: 'en-IN',
    ...extra,
  }
  const gsap = ['gsap', 'ScrollTrigger', 'SplitText', 'CustomEase', ...scripts]
  return `<!doctype html><html lang="en-IN" id="top"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <style>${pageChange}</style><script>${boot(intro)}</script>
  ${head}
  <title>${esc(title)}</title><meta name="description" content="${esc(description)}">
  ${missing ? '<meta name="robots" content="noindex">' : '<link rel="canonical" href="' + canonical + '">'}
  <meta name="theme-color" content="#f7f6f3"><link rel="icon" href="/assets/mark.svg?v=2" type="image/svg+xml">
  <meta property="og:title" content="${esc(title)}"><meta property="og:site_name" content="${esc(c.name)}"><meta property="og:type" content="website"><meta property="og:url" content="${canonical}"><meta property="og:locale" content="en_IN">
  <meta property="og:description" content="${esc(description)}"><meta property="og:image" content="${og}"><meta property="og:image:alt" content="${esc(alt[image])}"><meta name="twitter:card" content="summary_large_image">
  <link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/fonts/archivo-latin-wdth-wght-normal.woff2">
  <link rel="stylesheet" href="/style.css?v=${VERSION}">${url.startsWith('/projects/') || missing ? `<link rel="stylesheet" href="/projects.css?v=${VERSION}">` : ''}${gsap.map((s) => `<script src="/assets/vendor/gsap/${s}.min.js" defer></script>`).join('')}<script src="/site.js?v=${VERSION}" defer></script>${[...(content.includes('data-map=') ? ['map'] : []), ...(content.includes('class="making"') ? ['room'] : []), ...(url.startsWith('/projects/') ? ['projects'] : []), ...(content.includes('pj-house') ? ['building'] : []), ...(content.includes('class="voices') ? ['voices'] : []), ...(content.includes('class="walk serve') ? ['walk'] : []), ...(url === '/' ? ['town', 'walk', 'house-words', 'house', 'tour'] : [])].map((s) => `<script src="/${s}.js?v=${VERSION}" defer></script>`).join('')}<script src="/motion.js?v=${VERSION}" defer></script>
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [business, page] }).replaceAll('<', '\\u003c')}</script>
  </head><body>${intro}${header(url, over)}<main id="main">${content}</main>${footer(content)}</body></html>`
}
