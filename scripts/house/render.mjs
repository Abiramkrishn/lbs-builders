// Renders the pictures of the house with the graphics card of this computer, in Chrome or Edge.
//
//   node scripts/house/render.mjs <folder> [pictures]
//
// It writes <folder>/large, small and still as PNG and <folder>/scene.json; then run
//   python scripts/house/pack.py <folder>
// All of them take about half an hour. Pictures that are already in the folder are skipped, so it can be stopped
// and started again. "pictures" limits the job for a quick look, for example 10,57,121,161.
// render.html draws, model.js is the house, plot.js says what happens when.
import http from 'node:http'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { spawn } from 'node:child_process'

const [out, only] = process.argv.slice(2)
if (!out) throw new Error('Name a folder for the pictures')
for (const folder of ['large', 'small', 'still']) mkdirSync(join(out, folder), { recursive: true })

const chrome = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((path) => existsSync(path))
if (!chrome) throw new Error('Chrome or Edge is needed')

// Runs in the page. Rooms need fewer rays than their noise suggests, because the light is smoothed afterwards.
async function work(only) {
  const send = (name, body) => fetch('/' + name, { method: 'POST', body })
  try {
    const jobs = []
    const add = (folder, name, moment, size, bold) => jobs.push([`${folder}/${name}.png`, moment, size, bold])
    PICTURES.forEach((moment, i) => {
      if (only && !only.includes(i)) return
      const name = String(i).padStart(3, '0')
      add('large', name, moment, 1280, 1)
      // Phones get every second picture. Those with drawn lines are rendered for them, with bolder lines;
      // pack.py makes the others from the large ones.
      if (i % 2 === 0 && moment < 96) add('small', name, moment, 800, 1.7)
    })
    if (!only) for (const [name, moment] of [['drawing', 24], ['plan', 62]]) add('still', name, moment, 960, 1.35)
    await send('scene.json', JSON.stringify(scene()))
    for (const [file, moment, size, bold] of jobs) {
      if ((await fetch('/' + file)).ok) continue
      await send(file, await render(moment, size, moment > 101 && moment < 135 ? 144 : 224, bold))
    }
    await send('done')
  } catch (error) {
    await send('failed', String(error))
  }
}

const profile = mkdtempSync(join(tmpdir(), 'house-'))
let child
let count = 0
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
    if (!file) return response.end(here('render.html') + `<script>(${work})(${JSON.stringify(only?.split(',').map(Number))})</script>`)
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
      console.log(count + ' new pictures in ' + out)
      return finish(0)
    }
    if (file === 'failed') {
      console.error(data.toString())
      return finish(1)
    }
    const [folder, name] = file.split('/')
    writeFileSync(name ? join(out, basename(folder), basename(name)) : join(out, basename(folder)), data)
    if (name && ++count % 20 === 0) console.log(count)
  })
})
server.listen(0, '127.0.0.1', () => {
  // Chrome's usual Direct3D translation needs minutes for these shaders, OpenGL a second.
  const driver = process.platform === 'win32' ? ['--use-angle=gl'] : []
  child = spawn(chrome, ['--headless=new', ...driver, '--no-first-run', `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore', windowsHide: true })
})
