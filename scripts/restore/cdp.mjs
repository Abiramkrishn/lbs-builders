// small CDP driver: launch chrome, open page, helpers
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
export async function open({ width = 1440, height = 900, dpr = 1, mobile = false, reduced = false } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'lbs-cdp-'))
  const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--use-angle=gl', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true })
  const ws = await new Promise((ok) => { let s = ''; chrome.stderr.on('data', (d) => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) ok(m[0]) }) })
  const port = new URL(ws).port
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
  const sock = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((ok) => (sock.onopen = ok))
  let id = 0; const wait = new Map(); const logs = []
  sock.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w[1](new Error(JSON.stringify(m.error))) : w[0](m.result) } else if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)); else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) logs.push(m.params.type + ' ' + m.params.args.map((a) => a.value ?? a.description).join(' ')); else if (m.method === 'Log.entryAdded') logs.push('LOG ' + m.params.entry.text + ' ' + (m.params.entry.url || '')) }
  const send = (method, params = {}) => new Promise((a, b) => { wait.set(++id, [a, b]); sock.send(JSON.stringify({ id, method, params })) })
  for (const d of ['Page', 'Runtime', 'Log', 'Network']) await send(d + '.enable')
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile })
  if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true })
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }, ...(mobile ? [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] : [{ name: 'hover', value: 'hover' }, { name: 'pointer', value: 'fine' }])] })
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value }
  const shot = async (file, { q = 82 } = {}) => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: q }); writeFileSync(file, Buffer.from(r.data, 'base64')) }
  const go = async (url, ms = 2500) => { await send('Page.navigate', { url }); await sleep(ms) }
  const wheel = async (dy, steps = 1, gap = 16) => { for (let i = 0; i < steps; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: width / 2, y: height / 2, deltaX: 0, deltaY: dy }); await sleep(gap) } }
  const mouse = (x, y, type = 'mouseMoved', extra = {}) => send('Input.dispatchMouseEvent', { type, x, y, ...extra })
  const click = async (x, y) => { await mouse(x, y); await mouse(x, y, 'mousePressed', { button: 'left', clickCount: 1 }); await mouse(x, y, 'mouseReleased', { button: 'left', clickCount: 1 }) }
  const key = async (key, code = key, vk = 0) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk }) }
  const close = async () => { try { await send('Browser.close') } catch {} ; await sleep(400); chrome.kill(); try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }) } catch {} }
  return { sock, send, ev, shot, go, wheel, mouse, click, key, sleep, close, logs, width, height }
}
