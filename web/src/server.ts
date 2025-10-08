import http from 'http'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import express from 'express'
import { WebSocketServer } from 'ws'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
app.use(express.json({ limit: '6mb' }))

// Serve index.html and bundled client from the web root/dist
const distDir = path.resolve(__dirname, 'client') // Vite builds to dist/client
const webRoot = path.resolve(__dirname, '..')

// Serve the React app built by Vite
app.use('/assets', express.static(path.join(distDir, 'assets')))

app.get('/', (_req, res) => {
  // Check if the Vite build exists, otherwise fall back to old index.html
  const reactIndexPath = path.join(distDir, 'index.html')
  const fallbackIndexPath = path.join(webRoot, 'index.html')
  
  if (fs.existsSync(reactIndexPath)) {
    res.sendFile(reactIndexPath)
  } else {
    res.sendFile(fallbackIndexPath)
  }
})
app.use('/dist', express.static(distDir))

// Convenience routes for camera demo pages
app.get('/mac', (_req, res) => {
  res.sendFile(path.join(webRoot, 'mac-camera.html'))
})
app.get('/mac-opencv', (_req, res) => {
  res.sendFile(path.join(webRoot, 'mac-camera-opencv.html'))
})

// Finally, serve other static files from web root (but do not auto-serve index for '/')
app.use(express.static(webRoot, { index: false }))

// In-memory cache for latest frame (optional)
let latestFrame: { image: string; w: number; h: number; ts: number } | null = null

// Accept frames as JSON: { image: "data:image/jpeg;base64,...", w, h }
app.post('/frame', (req, res) => {
  try {
    const { image, w, h } = req.body || {}
    if (typeof image !== 'string') {
      res.status(400).json({ ok: false, error: 'Missing image base64 data' })
      return
    }
    const payload = { image, w: Number(w) || 0, h: Number(h) || 0, ts: Date.now() }
    latestFrame = payload
    broadcast(JSON.stringify({ type: 'frame', ...payload }))
    res.json({ ok: true })
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e) })
  }
})

const server = http.createServer(app)
const wss = new WebSocketServer({ server, path: '/ws' })

function broadcast(msg: string) {
  wss.clients.forEach((client: any) => {
    if (client.readyState === 1 /* OPEN */) client.send(msg)
  })
}

wss.on('connection', (ws) => {
  // Send the latest frame immediately on new connection
  if (latestFrame) ws.send(JSON.stringify({ type: 'frame', ...latestFrame }))
})

const PORT = Number(process.env.PORT || 8080)
server.listen(PORT, () => {
  console.log(`HTTP server listening on http://localhost:${PORT}`)
  console.log(`WebSocket endpoint ws://localhost:${PORT}/ws`)
})
