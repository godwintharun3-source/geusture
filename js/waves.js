/**
 * waves.js — Dynamic colour-shifting sea wave background
 * Canvas animation using sine-wave layers
 */

const WaveBackground = (() => {
  const canvas = document.getElementById('waveCanvas');
  const ctx = canvas.getContext('2d');

  let W, H, hue = 185, time = 0;
  let isLight = false;
  let raf;

  // Wave layer configs
  const LAYERS = [
    { amp: 55, freq: 0.006, speedMul: 0.4, yFactor: 0.55, alpha: 0.18, hueShift: 0   },
    { amp: 40, freq: 0.009, speedMul: 0.7, yFactor: 0.60, alpha: 0.14, hueShift: 25  },
    { amp: 60, freq: 0.005, speedMul: 0.5, yFactor: 0.65, alpha: 0.12, hueShift: 50  },
    { amp: 35, freq: 0.012, speedMul: 0.9, yFactor: 0.70, alpha: 0.10, hueShift: 75  },
    { amp: 50, freq: 0.007, speedMul: 0.6, yFactor: 0.78, alpha: 0.13, hueShift: 110 },
    { amp: 28, freq: 0.015, speedMul: 1.1, yFactor: 0.83, alpha: 0.08, hueShift: 140 },
    { amp: 70, freq: 0.004, speedMul: 0.3, yFactor: 0.90, alpha: 0.16, hueShift: 170 },
  ];

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, W, H);
    if (isLight) {
      g.addColorStop(0, `hsl(${hue},70%,88%)`);
      g.addColorStop(0.5, `hsl(${(hue+40)%360},60%,82%)`);
      g.addColorStop(1, `hsl(${(hue+80)%360},65%,86%)`);
    } else {
      g.addColorStop(0, `hsl(${hue},60%,4%)`);
      g.addColorStop(0.5, `hsl(${(hue+40)%360},50%,6%)`);
      g.addColorStop(1, `hsl(${(hue+80)%360},55%,4%)`);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawWaveLayer(layer) {
    const layerHue = (hue + layer.hueShift) % 360;
    const yBase    = H * layer.yFactor;
    const alpha    = isLight ? layer.alpha * 0.7 : layer.alpha;

    ctx.beginPath();
    ctx.moveTo(0, H);

    for (let x = 0; x <= W; x += 2) {
      const y = yBase
        + Math.sin(x * layer.freq + time * layer.speedMul) * layer.amp
        + Math.sin(x * layer.freq * 1.7 + time * layer.speedMul * 1.3) * (layer.amp * 0.4)
        + Math.cos(x * layer.freq * 0.6 + time * layer.speedMul * 0.8) * (layer.amp * 0.3);
      ctx.lineTo(x, y);
    }

    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();

    const sat  = isLight ? 55 : 75;
    const lig  = isLight ? 55 : 45;
    const grad = ctx.createLinearGradient(0, yBase - layer.amp, 0, H);
    grad.addColorStop(0, `hsla(${layerHue},${sat}%,${lig}%,${alpha})`);
    grad.addColorStop(0.6, `hsla(${layerHue},${sat}%,${lig - 10}%,${alpha * 0.5})`);
    grad.addColorStop(1, `hsla(${layerHue},${sat}%,${lig}%,0)`);

    ctx.fillStyle = grad;
    ctx.fill();
  }

  function drawFoam() {
    // Sparkling foam dots on top wave
    const topLayer  = LAYERS[0];
    const topHue    = (hue + topLayer.hueShift) % 360;
    const yBase     = H * topLayer.yFactor;

    ctx.save();
    for (let x = 0; x < W; x += 12) {
      const y = yBase
        + Math.sin(x * topLayer.freq + time * topLayer.speedMul) * topLayer.amp
        + Math.sin(x * topLayer.freq * 1.7 + time * topLayer.speedMul * 1.3) * (topLayer.amp * 0.4);

      // Only draw occasionally for shimmer effect
      if (Math.sin(x * 0.3 + time * 2) > 0.7) {
        const r = 1.5 + Math.random() * 2;
        const a = 0.2 + Math.random() * 0.3;
        ctx.beginPath();
        ctx.arc(x + Math.random() * 8 - 4, y - r, r, 0, Math.PI * 2);
        ctx.fillStyle = isLight
          ? `hsla(${topHue},60%,85%,${a})`
          : `hsla(200,80%,90%,${a})`;
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawGlowOrbs() {
    // Soft glowing orbs for depth
    const orbs = [
      { x: W * 0.15, y: H * 0.3, r: 200, hOffset: 0 },
      { x: W * 0.75, y: H * 0.4, r: 180, hOffset: 120 },
      { x: W * 0.5,  y: H * 0.6, r: 250, hOffset: 240 },
    ];
    orbs.forEach(o => {
      const oh  = (hue + o.hOffset) % 360;
      const g   = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
      const a   = isLight ? 0.04 : 0.06;
      g.addColorStop(0, `hsla(${oh},70%,60%,${a})`);
      g.addColorStop(1, `hsla(${oh},70%,60%,0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(o.x, o.y, o.r * 1.4, o.r, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function frame() {
    ctx.clearRect(0, 0, W, H);

    drawBackground();
    drawGlowOrbs();

    // Draw waves bottom to top
    for (let i = LAYERS.length - 1; i >= 0; i--) {
      drawWaveLayer(LAYERS[i]);
    }

    drawFoam();

    hue = (hue + 0.08) % 360;   // slow hue rotation
    time += 0.012;

    raf = requestAnimationFrame(frame);
  }

  function init() {
    resize();
    window.addEventListener('resize', resize);
    frame();
    spawnParticles();
  }

  function setTheme(theme) {
    isLight = theme === 'light';
  }

  // Floating particles (complementary to the wave)
  function spawnParticles() {
    const container = document.getElementById('particles');
    if (!container) return;

    for (let i = 0; i < 40; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      p.style.left = `${Math.random() * 100}%`;
      p.style.setProperty('--dur',   `${6 + Math.random() * 10}s`);
      p.style.setProperty('--delay', `${Math.random() * 10}s`);
      // Vary size & color
      const size = 2 + Math.random() * 4;
      p.style.width = p.style.height = `${size}px`;
      const colors = ['#22d3ee','#818cf8','#34d399','#fbbf24','#fb7185'];
      p.style.background = colors[Math.floor(Math.random() * colors.length)];
      container.appendChild(p);
    }
  }

  return { init, setTheme };
})();
