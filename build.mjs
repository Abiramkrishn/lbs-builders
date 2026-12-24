import { cpSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { company, projects } from './src/data.mjs'
import { layout } from './src/ui.mjs'
import { home, portfolio, servicePage, projectPage, about, contact, missing } from './src/pages.mjs'

const pages = [home, portfolio, ...projects.map(projectPage), servicePage, about, contact]
function save(path, data) {
  mkdirSync(dirname('dist/' + path), { recursive: true })
  writeFileSync('dist/' + path, data)
}
for (const page of [...pages, missing]) {
  const path = page.url.slice(1)
  save(path + (page.missing ? '' : 'index.html'), layout(page))
}
cpSync('assets', 'dist/assets', { recursive: true })
for (const file of ['style.css', 'projects.css', 'site.js', 'projects.js', 'building.js', 'motion.js', 'map.js', 'town.js', 'tour.js', 'voices.js', 'room.js', 'walk.js', 'house-words.js', 'house.js']) copyFileSync('src/' + file, 'dist/' + file)
save('robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + company.origin + '/sitemap.xml\n')
save(
  'sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    pages.map((p) => '  <url><loc>' + company.origin + p.url + '</loc></url>').join('\n') +
    '\n</urlset>\n',
)
console.log('Built ' + pages.length + ' pages in dist/ for ' + company.origin)
