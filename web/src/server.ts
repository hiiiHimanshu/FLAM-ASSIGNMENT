import http from 'http'
import path from 'path'
import { fileURLToPath } from 'url'
import express from 'express'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
app.use(express.json({ limit: '6mb' }))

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

// Optional webcam object-detection demo
app.get('/webcam', (_req, res) => {
  res.sendFile(path.join(webRoot, 'webcam-detect.html'))
})

// Accept frames as JSON: { image: "data:image/jpeg;base64,...", w, h }
app.post('/frame', (req, res) => {
  const { image } = req.body || {}
  if (typeof image !== 'string') {
    res.status(400).json({ ok: false, error: 'Missing image base64 data' })
    return
  }
  res.json({ ok: true })
})

const server = http.createServer(app)
const PORT = Number(process.env.PORT || 8080)
server.listen(PORT, () => {
  console.log(`HTTP server listening on http://localhost:${PORT}`)
})
