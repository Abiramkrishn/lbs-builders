// Renders the pictures of the plot with the graphics card of this computer, in Chrome or Edge.
//
//   node scripts/plot/render.mjs <folder> [quick] [home,hall]
//
// It writes one PNG for each building and view, and plans.json with the lime lines; then run
//   python scripts/plot/pack.py <folder>
// Pictures that are already in the folder are skipped. "quick" makes small, rough ones in <folder>/quick.
import http from 'node:http'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { spawn } from 'node:child_process'

const [folder, ...more] = process.argv.slice(2)
if (!folder) throw new Error('Name a folder for the pictures')
const quick = more.includes('quick'), only = more.find((word) => word !== 'quick')?.split(',')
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
async function work(quick, only) {
  const send = (name, body) => fetch('/' + name, { method: 'POST', body })
  try {
    addEventListener('error', (e) => send('failed', e.message))
    await send('plans.json', JSON.stringify(Object.fromEntries(Object.keys(VIEWS).map((view) => [view, { size: VIEWS[view].size, ...Object.fromEntries(SCENES.map((scene) => [scene, plan(scene, view)])) }]))))
    for (const view of Object.keys(VIEWS)) for (const scene of SCENES) {
      const name = `${scene}-${view}`
      if (only && !only.some((word) => name.includes(word))) continue
      if (!quick && (await fetch('/' + name + '.png')).ok) continue
      const begun = performance.now()
      await send(name + '.png', await render(scene, view, quick ? 0.5 : 1, quick ? 56 : 220))
      await send('note', `${name} ${Math.round((performance.now() - begun) / 1000)} s`)
    }
    await send('done')
  } catch (error) {
    await send('failed', String(error?.stack || error))
  }
}

const profile = mkdtempSync(join(tmpdir(), 'plot-'))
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
const here = (file) => readFileSync(new URL('./' + file, import.meta.url), 'utf8')
const server = http.createServer((request, response) => {
  const file = request.url.slice(1)
  if (request.method === 'GET') {
    response.setHeader('content-type', file.endsWith('.js') ? 'text/javascript' : 'text/html')
    if (!file) return response.end(here('render.html') + `<script>(${work})(${JSON.stringify(quick)}, ${JSON.stringify(only)})</script>`)
    if (file === 'house.js') return response.end(here('../house/model.js'))
    if (['model.js', 'plot.js'].includes(file)) return response.end(here(file))
    response.statusCode = file.endsWith('.png') && existsSync(join(out, file)) ? 200 : 404
    return response.end()
  }
  const parts = []
  request.on('data', (part) => parts.push(part))
  request.on('end', () => {
    response.end()
    const data = Buffer.concat(parts)
    if (file === 'done') {
      return finish(0)
    }
    if (file === 'failed') {
      console.error(data.toString())
      return finish(1)
    }
    if (file === 'note') return console.log(data.toString())
    writeFileSync(join(out, basename(file)), data)
  })
})
server.listen(0, '127.0.0.1', () => {
  // Chrome's usual Direct3D translation needs minutes for these shaders, OpenGL a second.
  const driver = process.platform === 'win32' ? ['--use-angle=gl'] : []
  child = spawn(chrome, ['--headless=new', ...driver, '--no-first-run', `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore', windowsHide: true })
})
