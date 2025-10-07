// Live WS-driven viewer with fallback to static sample.

const imgEl = document.getElementById('frame') as HTMLImageElement
const statsEl = document.getElementById('stats') as HTMLDivElement

let frames = 0
let lastSec = Date.now()
let fps = 0

function updateStats(w?: number, h?: number) {
  const res = `${w ?? imgEl.naturalWidth || 0}x${h ?? imgEl.naturalHeight || 0}`
  statsEl.textContent = `FPS: ${fps} | Resolution: ${res}`
}

function connectWS() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws'
  const url = `${proto}://${location.host}/ws`
  let ws: WebSocket | null = null
  try {
    ws = new WebSocket(url)
  } catch (e) {
    console.warn('WebSocket unavailable, falling back to static sample', e)
    loadStaticSample()
    return
  }

  ws.onopen = () => {
    console.log('WS connected:', url)
  }

  ws.onmessage = (ev) => {
    try {
      const msg = JSON.parse(String(ev.data))
      if (msg.type === 'frame' && typeof msg.image === 'string') {
        frames++
        imgEl.src = msg.image
        updateStats(msg.w, msg.h)
      }
    } catch (e) {
      // If non-JSON, assume raw base64 data URL
      const s = String(ev.data || '')
      if (s.startsWith('data:image/')) {
        frames++
        imgEl.src = s
        updateStats()
      }
    }
  }

  ws.onerror = () => {
    console.warn('WS error, fallback to static sample')
    loadStaticSample()
  }

  setInterval(() => {
    const now = Date.now()
    if (now - lastSec >= 1000) {
      fps = frames
      frames = 0
      lastSec = now
      updateStats()
    }
  }, 250)
}

function loadStaticSample() {
  // 16x16 PNG tiny placeholder
  const SAMPLE_BASE64 =
    'iVBORw0KGgoAAAANSUhEUgAAAA4AAAASCAYAAABX7jzsAAAAP0lEQVQ4T2P4//8/AyWYmRmGQYyBgYGBgQkYh0GQ' +
    'YgQwYgCGRjQYwA0wQK8wQwA2mWDG2kJQWQkQ2GgYGBgaGjIAAJ1g2a9i8tfdAAAAAElFTkSuQmCC'
  imgEl.src = `data:image/png;base64,${SAMPLE_BASE64}`
  fps = 0
  updateStats()
}

connectWS()
