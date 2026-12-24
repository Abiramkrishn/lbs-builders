// Renders the pictures of the reception with the graphics card of this computer, in Chrome or Edge.
//
//   node scripts/reception/render.mjs <folder> [quick]          the opening of the About page
//   node scripts/reception/render.mjs <folder> desk[-quick]     the contact section: the same room, seen from the desk
//
// It writes the pictures as PNG and the drawings as JSON; then run
//   python scripts/reception/pack.py <folder>
// All of them take about ten minutes. Pictures that are already in the folder are skipped. "quick" makes small,
// rough ones in under a minute, in <folder>/quick; name some to limit it: quick=finished-wide,clay-wide. quick-sharp=… gives them their full size
import http from 'node:http'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { spawn } from 'node:child_process'

const [folder, mode = ''] = process.argv.slice(2)
if (!folder) throw new Error('Name a folder for the pictures')
const desk = mode.startsWith('desk')
const quick = mode.includes('quick')
const only = mode.includes('=') ? mode.split('=')[1].split(',') : null
const out = quick ? join(folder, 'quick') : folder
mkdirSync(out, { recursive: true })
const chrome = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((path) => existsSync(path))
if (!chrome) throw new Error('Chrome or Edge is needed')

// Runs in the page
async function work(quick, only, sharp, desk) {
  const send = (name, body) => fetch('/' + name, { method: 'POST', body })
  try {
    await document.fonts.load('650 100px Archivo', 'LBS')
    addEventListener('error', (e) => send('failed', e.message))
    for (const view of desk ? ['desk', 'desk-tall'] : ['wide', 'tall']) {
      for (const [state, rays] of desk ? [['day', 900], ['dim', 420]] : [['finished', 1000], ['unlit', 480], ['clay', 320], ['frame', 640]]) {
        const name = `${state}-${view}`
        if (only && !only.includes(name)) continue
        if (!quick && (await fetch('/' + name + '.png')).ok) continue
        const begun = performance.now()
        const picture = await render(state, view, quick ? (sharp ? 1 : 0.5) : 1, quick ? 110 : rays)
        await send(name + '.png', picture)
        await send('note', `${name} ${Math.round((performance.now() - begun) / 1000)} s`)
      }
      if (desk || (only && !only.includes('lines-' + view))) continue
      await send(`depth-${view}.png`, await depthPicture(view, view === 'wide' ? 0.75 : 0.8))
      const kept = pieces(view, shown('finished'))
      await send(`lines-${view}.json`, JSON.stringify(drawing(view, kept)))
      await send(`sizes-${view}.json`, JSON.stringify(drawing(view, SIZES.map(([a, b]) => ({ a, b, weight: 1 })), 'finished', 0.03)))
    }
    await send('done')
  } catch (error) {
    await send('failed', String(error?.stack || error))
  }
}

const profile = mkdtempSync(join(tmpdir(), 'reception-'))
let child
function finish(code) {
  child?.once('exit', () => {
    server.close()
    server.closeAllConnections()
    rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 })
    process.exit(code)
  })
  child?.kill()
}
if (quick) setTimeout(() => { console.error('Stopped after 55 seconds'); finish(1) }, 55000).unref()
const here = (file) => readFileSync(new URL('./' + file, import.meta.url))
const server = http.createServer((request, response) => {
  const file = request.url.slice(1)
  if (request.method === 'GET') {
    response.setHeader('content-type', file.endsWith('.js') ? 'text/javascript' : file.endsWith('.woff2') ? 'font/woff2' : 'text/html; charset=utf-8')
    if (!file) return response.end(here('render.html') + `<script>(${work})(${quick}, ${JSON.stringify(only)}, ${mode.startsWith('quick-sharp')}, ${desk})</script>`)
    if (file === 'model.js') return response.end(here(file))
    if (file === 'archivo.woff2') return response.end(here('../../assets/fonts/archivo-latin-wdth-wght-normal.woff2'))
    response.statusCode = file.endsWith('.png') && existsSync(join(out, file)) ? 200 : 404
    return response.end()
  }
  const parts = []
  request.on('data', (part) => parts.push(part))
  request.on('end', () => {
    response.end()
    const data = Buffer.concat(parts)
    if (file === 'done') return finish(0)
    if (file === 'note') return console.log(data.toString())
    if (file === 'failed') {
      console.error(data.toString())
      return finish(1)
    }
    writeFileSync(join(out, basename(file)), data)
  })
})
server.listen(0, '127.0.0.1', () => {
  // Chrome's usual Direct3D translation needs minutes for these shaders, OpenGL a second.
  const driver = process.platform === 'win32' ? ['--use-angle=gl'] : []
  child = spawn(chrome, ['--headless=new', ...driver, '--no-first-run', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore', windowsHide: true })
})
