(function(){
  let video, canvas, ctx, model;
  let running = false;
  let raf = 0;
  let lastTs = 0, frames = 0;

  function qs(id){ return document.getElementById(id); }
  function setErr(msg){ const el = qs('err'); if (el){ el.textContent = msg||''; } }
  function setStats(s){ const el = qs('stats'); if (el){ el.textContent = s; } }

  async function start(){
    setErr('');
    if (!navigator.mediaDevices?.getUserMedia){
      setErr('getUserMedia not supported');
      return;
    }
    try{
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: {ideal:1280}, height:{ideal:720}, facingMode:'user' },
        audio: false
      });
      video.srcObject = stream;
      await video.play();
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      running = true;
      loop();
      qs('btnStart').disabled = true;
      qs('btnStop').disabled = false;
    }catch(e){ setErr('Camera error: '+e.message); }
  }

  function stop(){
    running = false;
    cancelAnimationFrame(raf);
    const s = video.srcObject; if (s) s.getTracks().forEach(t=>t.stop());
    qs('btnStart').disabled = false;
    qs('btnStop').disabled = true;
  }

  async function loop(){
    if (!running){ return; }
    raf = requestAnimationFrame(loop);
    if (!model || video.readyState < 2){ return; }
    const predictions = await model.detect(video);
    draw(predictions);
    frames++; const now = performance.now(); if (lastTs===0) lastTs = now;
    const dt = now - lastTs; if (dt >= 1000){ setStats(`FPS: ${(frames*1000/dt).toFixed(1)} | ${canvas.width}x${canvas.height} | ${predictions.length} objects`); frames=0; lastTs = now; }
  }

  function draw(preds){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const showLabels = qs('chkLabels').checked;
    const showBoxes = qs('chkBoxes').checked;
    const thres = Math.max(0, Math.min(1, parseFloat(qs('thres').value)||0.5));
    ctx.lineWidth = 2; ctx.font = '14px system-ui, sans-serif';
    preds.filter(p=>p.score>=thres).forEach(p=>{
      const [x,y,w,h] = p.bbox;
      if (showBoxes){ ctx.strokeStyle = '#22c55e'; ctx.strokeRect(x,y,w,h); }
      if (showLabels){ ctx.fillStyle = 'rgba(34,197,94,0.9)'; const label = `${p.class} ${(p.score*100|0)}%`; ctx.fillText(label, x+6, y+18); }
    });
  }

  async function boot(){
    video = qs('video'); canvas = qs('overlay'); ctx = canvas.getContext('2d');
    qs('btnStart').addEventListener('click', start);
    qs('btnStop').addEventListener('click', stop);
    setStats('Model: loading...');
    try{
      // cocoSsd from CDN exposes global cocoSsd
      model = await window.cocoSsd.load({ base: 'lite_mobilenet_v2' });
      setStats('Model: ready');
    }catch(e){ setErr('Failed to load model: '+e.message); }
  }

  window.addEventListener('DOMContentLoaded', boot);
})();

