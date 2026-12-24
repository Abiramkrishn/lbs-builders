import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { createGzip } from 'node:zlib'
import { extname, resolve, sep } from 'node:path'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.xml': 'application/xml',
  '.vtt': 'text/vtt',
  '.txt': 'text/plain',
  '.bin': 'application/octet-stream',
}
const root = resolve('dist')
const port = Number(process.env.PORT || 4173)
createServer((req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    const file = resolve(
      root,
      '.' + decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : ''),
    )
    if (!file.startsWith(root + sep)) throw Error()
    const { size } = statSync(file)
    if (!types[extname(file)]) throw Error()
    res.setHeader('Content-Type', types[extname(file)])
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Accept-Ranges', 'bytes')
    let start = 0,
      end = size - 1
    const match = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
    if (match) {
      start = Number(match[1])
      if (match[2]) end = Math.min(end, Number(match[2]))
      if (start > end) {
        res.writeHead(416, { 'Content-Range': 'bytes */' + size }).end()
        return
      }
      res.statusCode = 206
      res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`)
    }
    const text = /\.(?:css|js|html|svg|xml|txt|vtt)$/.test(file)
    if (text) res.setHeader('Vary', 'Accept-Encoding')
    if (text && !match && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      res.setHeader('Content-Encoding', 'gzip')
      if (req.method === 'HEAD') res.end()
      else createReadStream(file).pipe(createGzip()).pipe(res)
      return
    }
    res.setHeader('Content-Length', end - start + 1)
    if (req.method === 'HEAD') res.end()
    else createReadStream(file, { start, end }).pipe(res)
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
    createReadStream('dist/404.html').pipe(res)
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
