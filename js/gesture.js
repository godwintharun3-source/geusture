/**
 * gesture.js — MediaPipe Hands gesture detector
 * Detects hand landmarks → maps to FORWARD / BACKWARD / LEFT / RIGHT / STOP
 */

const GestureDetector = (() => {
  let hands = null;
  let mpCamera = null;
  let overlayCtx = null;
  let isRunning = false;
  let frameTimer = 0;
  let lastFrameTime = performance.now();

  const videoEl  = document.getElementById('videoInput');
  const canvasEl = document.getElementById('gestureCanvas');

  function start() {
    overlayCtx = canvasEl.getContext('2d');
    initMediaPipe();
  }

  function stop() {
    isRunning = false;
    if (mpCamera) { mpCamera.stop(); mpCamera = null; }
    if (hands) { hands.close(); hands = null; }

    // Blank overlay
    if (overlayCtx) {
      overlayCtx.clearRect(0, 0, canvasEl.width, canvasEl.height);
    }

    document.getElementById('camPill').textContent = 'OFFLINE';
    document.getElementById('camPill').classList.remove('online');

    App.onGestureDetected('STOP', 0);
    App.log('Camera stopped.');
  }

  function initMediaPipe() {
    // Show loading state
    document.getElementById('camPill').textContent = 'LOADING…';

    try {
      hands = new Hands({
        locateFile: file =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
      });

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.7,
      });

      hands.onResults(onResults);

      mpCamera = new Camera(videoEl, {
        onFrame: async () => {
          syncCanvas();
          await hands.send({ image: videoEl });
          calcFPS();
        },
        width: 640,
        height: 480,
      });

      mpCamera.start().then(() => {
        isRunning = true;
        document.getElementById('camPill').textContent = 'LIVE';
        document.getElementById('camPill').classList.add('online');
        App.log('Camera & MediaPipe initialized.', 'success');
      }).catch(err => {
        handleError(err);
      });

    } catch (e) {
      handleError(e);
    }
  }

  function syncCanvas() {
    if (videoEl.videoWidth > 0) {
      canvasEl.width  = videoEl.videoWidth;
      canvasEl.height = videoEl.videoHeight;
    }
  }

  function calcFPS() {
    frameTimer++;
    const now = performance.now();
    if (now - lastFrameTime >= 1000) {
      const fps = Math.round(frameTimer * 1000 / (now - lastFrameTime));
      const el  = document.getElementById('statFPS');
      if (el) el.textContent = fps;
      frameTimer   = 0;
      lastFrameTime = now;
    }
  }

  /* ── Result handler ── */
  function onResults(results) {
    overlayCtx.save();
    overlayCtx.clearRect(0, 0, canvasEl.width, canvasEl.height);
    overlayCtx.drawImage(results.image, 0, 0, canvasEl.width, canvasEl.height);

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      const landmarks = results.multiHandLandmarks[0];

      // Draw landmarks
      drawConnectors(overlayCtx, landmarks, HAND_CONNECTIONS, { color: '#22d3ee', lineWidth: 2 });
      drawLandmarks(overlayCtx, landmarks, {
        color: '#818cf8', fillColor: '#22d3ee', lineWidth: 1, radius: 4
      });

      const gesture    = detectGesture(landmarks);
      const confidence = results.multiHandWorldLandmarks
        ? estimateConfidence(results.multiHandWorldLandmarks[0])
        : 0.85;

      App.onGestureDetected(gesture, confidence);

    } else {
      // No hand
      App.onGestureDetected('STOP', 0);
      document.getElementById('labelText').textContent  = 'NO HAND';
      document.getElementById('labelEmoji').textContent = '🤚';
    }

    overlayCtx.restore();
  }

  /* ── Gesture classification ── */
  function detectGesture(lm) {
    const TIP_IDS = [4, 8, 12, 16, 20];
    const fingers = [];

    // Thumb — compare x (mirrored)
    fingers.push(lm[TIP_IDS[0]].x < lm[TIP_IDS[0] - 1].x ? 1 : 0);

    // Other four — compare y with second joint
    for (let i = 1; i < 5; i++) {
      fingers.push(lm[TIP_IDS[i]].y < lm[TIP_IDS[i] - 2].y ? 1 : 0);
    }

    const total = fingers.reduce((s, f) => s + f, 0);

    if (total === 5)  return 'FORWARD';
    if (total === 0)  return 'BACKWARD';
    if (total === 2)  return 'LEFT';
    if (total === 3)  return 'RIGHT';
    return 'STOP';
  }

  /* Rough confidence from world landmarks depth variance */
  function estimateConfidence(worldLm) {
    if (!worldLm || worldLm.length === 0) return 0.8;
    const zVals = worldLm.map(l => l.z);
    const mean  = zVals.reduce((a, b) => a + b) / zVals.length;
    const variance = zVals.reduce((a, b) => a + (b - mean) ** 2, 0) / zVals.length;
    // Higher spread → more confident 3D pose
    return Math.min(0.99, 0.6 + variance * 60);
  }

  function handleError(err) {
    console.error('GestureDetector error:', err);
    document.getElementById('camPill').textContent = 'ERROR';
    document.getElementById('camPill').classList.remove('online');

    App.log('Camera error: ' + (err.message || err), 'error');
    App.log('Tip: use a local server (e.g. Live Server) or HTTPS.', 'warning');

    // Reset button
    const btn = document.getElementById('startCameraBtn');
    btn.innerHTML = '<span class="btn-icon">▶</span> Start Camera';
    btn.classList.remove('active');

    // Fallback: activate keyboard/mouse demo mode
    activateDemoMode();
  }

  /* ── Demo mode (keyboard fallback when camera unavailable) ── */
  function activateDemoMode() {
    App.log('Demo mode activated — use arrow keys or WASD!', 'info');
    App.updateSystemStatus('DEMO');

    document.getElementById('camPill').textContent = 'DEMO MODE';

    const KEY_MAP = {
      ArrowUp:    'FORWARD', w: 'FORWARD', W: 'FORWARD',
      ArrowDown:  'BACKWARD', s: 'BACKWARD', S: 'BACKWARD',
      ArrowLeft:  'LEFT',  a: 'LEFT',  A: 'LEFT',
      ArrowRight: 'RIGHT', d: 'RIGHT', D: 'RIGHT',
    };

    document.addEventListener('keydown', e => {
      const g = KEY_MAP[e.key];
      if (g) { e.preventDefault(); App.onGestureDetected(g, 0.95); }
    });
    document.addEventListener('keyup', e => {
      if (KEY_MAP[e.key]) App.onGestureDetected('STOP', 0);
    });

    // On-screen demo buttons
    createDemoButtons();
  }

  function createDemoButtons() {
    const cw = document.querySelector('.camera-wrapper');
    if (!cw) return;

    const overlay = document.createElement('div');
    overlay.style.cssText = `
      position:absolute; inset:0; display:flex; flex-direction:column;
      align-items:center; justify-content:center; gap:8px;
      background:rgba(2,6,23,0.75); backdrop-filter:blur(6px);
      border-radius:inherit; z-index:5; padding:20px;
    `;
    overlay.innerHTML = `
      <div style="color:#22d3ee;font-family:'Orbitron',sans-serif;font-size:.8rem;letter-spacing:.12em;margin-bottom:8px;">DEMO MODE — Use keys or buttons</div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;width:180px;">
        <div></div>
        <button class="demo-btn glass-btn" data-dir="FORWARD"  style="grid-column:2;">▲</button>
        <div></div>
        <button class="demo-btn glass-btn" data-dir="LEFT">◄</button>
        <button class="demo-btn glass-btn" data-dir="STOP"    >■</button>
        <button class="demo-btn glass-btn" data-dir="RIGHT">►</button>
        <div></div>
        <button class="demo-btn glass-btn" data-dir="BACKWARD" style="grid-column:2;">▼</button>
        <div></div>
      </div>
      <p style="font-size:.7rem;color:#94a3b8;margin-top:8px;">Keyboard: WASD / Arrow Keys</p>
    `;
    cw.appendChild(overlay);

    overlay.querySelectorAll('.demo-btn').forEach(btn => {
      btn.addEventListener('pointerdown', () => App.onGestureDetected(btn.dataset.dir, 0.9));
      btn.addEventListener('pointerup',   () => {
        if (btn.dataset.dir !== 'STOP') App.onGestureDetected('STOP', 0);
      });
    });
  }

  return { start, stop };
})();
