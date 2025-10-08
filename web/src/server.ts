import http from 'http'
import path from 'path'
import { fileURLToPath } from 'url'
import express from 'express'
import { WebSocketServer } from 'ws'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
app.use(express.json({ limit: '6mb' }))

// Keep the latest frame in memory { image: dataUrl, w, h }
let latestFrame: { image: string, w?: number, h?: number } | null = null

// Paths
const distDir = __dirname // compiled JS (index.js + server.js)
const webRoot = path.resolve(__dirname, '..')

// Serve the minimal HTML and compiled client script
app.get('/', (_req, res) => {
  res.sendFile(path.join(webRoot, 'index.html'))
})
app.use('/dist', express.static(distDir))

// Serve static files from web root (no index takeover)
app.use(express.static(webRoot, { index: false }))

// Convenience routes mentioned in README
app.get('/mac', (_req, res) => res.sendFile(path.join(webRoot, 'mac.html')))
app.get('/mac-opencv', (_req, res) => res.sendFile(path.join(webRoot, 'mac-opencv.html')))

// Accept frames as JSON: { image: "data:image/jpeg;base64,...", w, h }
app.post('/frame', (req, res) => {
  const { image, w, h } = req.body || {}
  if (typeof image !== 'string') {
    res.status(400).json({ ok: false, error: 'Missing image base64 data' })
    return
  }
  latestFrame = { image, w, h }
  broadcast({ type: 'frame', image, w, h })
  res.json({ ok: true })
})

// Serve last posted frame as JPEG for polling clients
app.get('/frame.jpg', (_req, res) => {
  if (!latestFrame) { res.status(404).json({ error: 'no frame' }); return }
  try {
    const base64 = latestFrame.image.replace(/^data:image\/\w+;base64,/, '')
    const buf = Buffer.from(base64, 'base64')
    res.set('Content-Type', 'image/jpeg')
    res.set('Cache-Control', 'no-cache')
    res.send(buf)
  } catch (e) {
    res.status(500).json({ error: 'bad frame' })
  }
})

// Minimal stats endpoint for web demo
let fps = 0
let frames = 0
let last = Date.now()
setInterval(() => {
  const now = Date.now()
  const dt = Math.max(1, now - last)
  fps = (frames * 1000) / dt
  frames = 0
  last = now
}, 1000)
app.get('/stats', (_req, res) => {
  res.set('Access-Control-Allow-Origin', '*')
  const width = latestFrame?.w || 0
  const height = latestFrame?.h || 0
  res.json({ fps: Number.isFinite(fps) ? Number(fps.toFixed(1)) : 0, width, height })
})

const server = http.createServer(app)
const wss = new WebSocketServer({ server, path: '/ws' })

function broadcast(data: any) {
  const msg = JSON.stringify(data)
  wss.clients.forEach(client => {
    if (client.readyState === client.OPEN) client.send(msg)
  })
}

wss.on('connection', ws => {
  if (latestFrame) ws.send(JSON.stringify({ type: 'frame', ...latestFrame }))
  ws.on('message', () => { /* ignore */ })
})

const PORT = Number(process.env.PORT || 8080)
server.listen(PORT, () => {
  console.log(`HTTP server listening on http://localhost:${PORT}`)
  console.log(`WebSocket server at ws://localhost:${PORT}/ws`)
})
