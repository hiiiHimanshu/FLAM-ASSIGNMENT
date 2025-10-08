// Simple viewer that supports two modes:
// 1) mode=poll — Poll Android NanoHTTPD endpoints (/stats, /frame.jpg)
// 2) mode=ws   — Connect to local server WebSocket (/ws) that broadcasts base64 frames

const STATS_URL = "http://localhost:8081/stats";
const FRAME_URL = "http://localhost:8081/frame.jpg";

const fpsEl = document.getElementById("fps")!;
const resEl = document.getElementById("res")!;
const imgEl = document.getElementById("preview") as HTMLImageElement;

const params = new URLSearchParams(location.search);
const mode = params.get("mode") || "poll";
const demo = params.get("demo") === "1"; // demo=1 shows a static base64 image

if (mode === "ws") {
  const wsUrl = `ws://${location.host}/ws`;
  const ws = new WebSocket(wsUrl);
  ws.onopen = () => console.log("WS connected");
  ws.onmessage = (ev) => {
    try {
      const msg = JSON.parse(String(ev.data));
      if (msg.type === 'frame' && typeof msg.image === 'string') {
        imgEl.src = msg.image; // data:image/jpeg;base64,...
        if (msg.w && msg.h) resEl.textContent = `${msg.w}x${msg.h}`;
      }
    } catch (e) {
      console.warn("WS message parse error", e);
    }
  };
  ws.onclose = () => console.warn("WS disconnected");
} else {
  async function tick() {
    try {
      const r = await fetch(STATS_URL, { cache: "no-store" });
      if (r.ok) {
        const { fps, width, height } = await r.json();
        fpsEl.textContent = (isFinite(fps) ? Number(fps).toFixed(1) : "0.0");
        resEl.textContent = (width > 0 && height > 0) ? `${width}x${height}` : "0x0";
      } else {
        fpsEl.textContent = "0.0";
        resEl.textContent = "0x0";
      }
    } catch (error) {
      console.warn("Failed to fetch stats:", error);
    }
    imgEl.src = `${FRAME_URL}?t=${Date.now()}`;
  }
  setInterval(tick, 300);
  tick();
}

if (demo) {
  // 1x1 black pixel PNG (as a placeholder) — replace with any base64 image
  const dummy = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO8cWxEAAAAASUVORK5CYII=";
  imgEl.src = dummy;
}

imgEl.onerror = () => console.warn("Image load error");
imgEl.onload = () => console.log("Frame loaded");
