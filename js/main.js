/**
 * main.js — App coordinator
 * Connects WaveBackground, Car3D, GestureDetector, UI state.
 */

const App = (() => {
  let currentDirection = 'STOP';
  let gestureCount = 0;
  let cameraRunning = false;

  const SPEEDS = { FORWARD: 45, BACKWARD: 30, LEFT: 35, RIGHT: 35, STOP: 0 };
  const ARROWS = { FORWARD: '↑', BACKWARD: '↓', LEFT: '←', RIGHT: '→', STOP: '●' };
  const EMOJIS = { FORWARD: '🖐️', BACKWARD: '✊', LEFT: '✌️', RIGHT: '🤟', STOP: '✋', 'NO HAND': '🤚' };

  /* ════ INIT ════ */
  function init() {
    WaveBackground.init();
    Car3D.init();
    setupThemeToggle();
    setupCameraButton();
    setupClearLog();
    onGestureDetected('STOP', 0);
    updateSystemStatus('READY', 'blue');
    log('System initialized. Click "Start Camera" to begin.', 'info');
  }

  /* ════ THEME ════ */
  function setupThemeToggle() {
    const btn   = document.getElementById('themeToggle');
    const icon  = document.getElementById('themeIcon');
    const label = document.getElementById('themeLabel');

    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next    = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      icon.textContent  = next === 'dark' ? '🌙' : '☀️';
      label.textContent = next === 'dark' ? 'Dark' : 'Light';

      WaveBackground.setTheme(next);
      Car3D.updateTheme(next);
      log(`Switched to ${next} mode.`, 'info');
    });
  }

  /* ════ CAMERA BUTTON ════ */
  function setupCameraButton() {
    const btn = document.getElementById('startCameraBtn');
    btn.addEventListener('click', () => {
      if (!cameraRunning) {
        GestureDetector.start();
        cameraRunning = true;
        btn.innerHTML = '<span class="btn-icon">⏹</span> Stop Camera';
        btn.classList.add('active');
        updateSystemStatus('ACTIVE', 'green');
        log('Camera started. Show your hand!', 'success');
      } else {
        GestureDetector.stop();
        cameraRunning = false;
        btn.innerHTML = '<span class="btn-icon">▶</span> Start Camera';
        btn.classList.remove('active');
        updateSystemStatus('READY', 'blue');
      }
    });
  }

  /* ════ GESTURE HANDLER ════ */
  function onGestureDetected(gesture, confidence) {
    currentDirection = gesture;
    if (gesture !== 'STOP' && gesture !== 'NO HAND') gestureCount++;

    /* — Car — */
    Car3D.setDirection(gesture);

    /* — UI — */
    updateGestureLabel(gesture, confidence);
    updateHUD(gesture, confidence);
    updateStatsPanel(gesture, confidence);
    highlightGestureCard(gesture);
  }

  function updateGestureLabel(gesture, confidence) {
    const lbl = document.getElementById('gestureLabel');
    const emo = document.getElementById('labelEmoji');
    const txt = document.getElementById('labelText');
    const bar = document.getElementById('confFill');
    const pct = document.getElementById('confPct');

    emo.textContent = EMOJIS[gesture] || '🤚';
    txt.textContent = gesture;

    const confPct = Math.round((confidence || 0) * 100);
    if (bar) { bar.style.width = confPct + '%'; }
    if (pct) { pct.textContent = confPct + '%'; }

    // Colour the badge
    const colours = {
      FORWARD:  '#34d399', BACKWARD: '#fb7185',
      LEFT:     '#22d3ee', RIGHT:    '#818cf8',
      STOP:     '#fbbf24', 'NO HAND':'#94a3b8',
    };
    if (lbl) lbl.style.borderColor = colours[gesture] || '#94a3b8';
  }

  function updateHUD(gesture, confidence) {
    const dir   = document.getElementById('hudDirection');
    const spd   = document.getElementById('hudSpeed');
    const arrow = document.getElementById('compassArrow');
    const lInd  = document.getElementById('leftInd');
    const rInd  = document.getElementById('rightInd');

    if (dir)   dir.textContent   = gesture;
    if (spd)   spd.textContent   = SPEEDS[gesture] + ' km/h';
    if (arrow) arrow.textContent = ARROWS[gesture] || '●';

    if (lInd) lInd.classList.toggle('active', gesture === 'LEFT');
    if (rInd) rInd.classList.toggle('active', gesture === 'RIGHT');

    // Direction colour
    const clrs = {
      FORWARD:  '#34d399', BACKWARD: '#fb7185',
      LEFT:     '#22d3ee', RIGHT:    '#818cf8',
      STOP:     '#fbbf24',
    };
    if (dir)   dir.style.color       = clrs[gesture] || '#e2e8f0';
    if (arrow) arrow.style.color     = clrs[gesture] || '#22d3ee';
    if (arrow) arrow.style.textShadow = `0 0 12px ${clrs[gesture] || '#22d3ee'}`;
  }

  function updateStatsPanel(gesture, confidence) {
    setText('sDirection', gesture);
    setText('sSpeed',     SPEEDS[gesture] + ' km/h');
    setText('sConf',      Math.round((confidence || 0) * 100) + '%');
    setText('sCount',     gestureCount);
  }

  function highlightGestureCard(gesture) {
    document.querySelectorAll('.gesture-card').forEach(c => c.classList.remove('active'));
    const card = document.querySelector(`.gesture-card[data-cmd="${gesture}"]`);
    if (card) card.classList.add('active');
  }

  /* ════ LOG ════ */
  function setupClearLog() {
    const btn = document.getElementById('clearLog');
    if (btn) btn.addEventListener('click', () => {
      const el = document.getElementById('logEntries');
      if (el) el.innerHTML = '<div class="log-entry info">[ Log cleared ]</div>';
    });
  }

  function log(msg, type = '') {
    const container = document.getElementById('logEntries');
    if (!container) return;

    const entry = document.createElement('div');
    entry.className = 'log-entry ' + type;
    const t = new Date().toLocaleTimeString('en', { hour12: false });
    const prefix = type === 'error'   ? '[ ERROR ]'
                 : type === 'success' ? '[  OK   ]'
                 : type === 'warning' ? '[ WARN  ]'
                 : '[  SYS  ]';
    entry.textContent = `${t} ${prefix} ${msg}`;
    container.prepend(entry);

    // Keep max 20 entries
    while (container.children.length > 20) {
      container.removeChild(container.lastChild);
    }
  }

  /* ════ SYSTEM STATUS ════ */
  function updateSystemStatus(label, colour = 'blue') {
    const statusEl = document.getElementById('systemStatus');
    const dotEl    = document.getElementById('systemDot');
    if (statusEl) statusEl.textContent = label;
    if (dotEl) {
      dotEl.className = 'status-dot ' + colour;
    }
  }

  /* ════ UTILITY ════ */
  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  /* Public */
  return { init, onGestureDetected, log, updateSystemStatus };
})();

/* ── Bootstrap on load ── */
window.addEventListener('load', () => App.init());
