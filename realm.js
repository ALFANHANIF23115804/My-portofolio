/* ==================================================================
   ALFAN HANIF — DARK FANTASY PIXELATED INTERACTIVE ENGINE (realm.js)
   1. Welcome Loading Gate: Pixel Crimson Eclipse + Motion-Tracking HUD
   2. Hero Live Canvas: Cosmic Gothic Eclipse + Rippled Starlight Water
      + Interactive Fluttering Holographic Butterfly with 1px Red CV
      Tracking Boxes, Green Anchor Dots, Dashed Vectors & Live x:/y:
   3. 1-Bit Monochrome Stippled Workstation (Pin 2 + Pin 4):
      Interactive Hooded Developer + 3 Stacked CRT Monitors + Glitch Orb
   4. Journal Reader, Click-to-Play Media, Lightbox & Optional 8-bit SFX
   ================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smallScreen = window.matchMedia && window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;

  // Ordered 4x4 Bayer threshold matrix for authentic stippled pixel dithering
  const BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];
  const bayerHit = (x, y, val) => val > (BAYER[y & 3][x & 3] + 0.5) / 16;

  // Active spectrum palette for pixel canvases
  const PALETTES = {
    crimson: {
      nebulaA: '#3a0608',
      nebulaB: '#7a1010',
      nebulaC: '#b8221a',
      ring: '#d6c8b8',
      star: '#ffffff',
      starBlue: '#8cb4ff',
      spire: '#09060a',
      spireRim: '#b8221a',
      waterTint: '#e8c6b0',
      wingCols: ['#00f0ff', '#e11d48', '#d946ef', '#8cb4ff'],
      hudBox: '#e11d48',
      hudDot: '#22c55e',
    },
    mono: {
      nebulaA: '#111111',
      nebulaB: '#262626',
      nebulaC: '#525252',
      ring: '#f2f2f2',
      star: '#ffffff',
      starBlue: '#d4d4d4',
      spire: '#000000',
      spireRim: '#f2f2f2',
      waterTint: '#cccccc',
      wingCols: ['#ffffff', '#d4d4d4', '#f2f2f2', '#a3a3a3'],
      hudBox: '#f2f2f2',
      hudDot: '#ffffff',
    },
    phosphor: {
      nebulaA: '#160624',
      nebulaB: '#380e58',
      nebulaC: '#7e22ce',
      ring: '#00f0ff',
      star: '#ffffff',
      starBlue: '#00f0ff',
      spire: '#06030d',
      spireRim: '#d946ef',
      waterTint: '#a5f3fc',
      wingCols: ['#00f0ff', '#22ff88', '#ff3cac', '#d946ef'],
      hudBox: '#ff3cac',
      hudDot: '#39ff14',
    },
  };
  let activeRealm = 'crimson';
  const pal = () => PALETTES[activeRealm] || PALETTES.crimson;

  // Pause canvas loops briefly during scroll for locked 60fps scrolling
  let isScrolling = false;
  let scrollTimer = 0;
  window.addEventListener('scroll', () => {
    isScrolling = true;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => { isScrolling = false; }, 140);
  }, { passive: true });

  /* ==================================================================
     OPTIONAL 8-BIT DARK FANTASY WEB AUDIO SYNTH (0 KB external audio!)
     ================================================================== */
  let sfxOn = false;
  let audioCtx = null;
  function playTone(freq, dur = 0.08, type = 'square', vol = 0.035) {
    if (!sfxOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, audioCtx.currentTime + dur);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch { /* audio blocked */ }
  }

  const sfxBtn = $('#df-sfx-toggle');
  sfxBtn?.addEventListener('click', () => {
    sfxOn = !sfxOn;
    sfxBtn.setAttribute('aria-pressed', String(sfxOn));
    sfxBtn.textContent = sfxOn ? 'SFX: ON' : 'SFX: OFF';
    if (sfxOn) playTone(520, 0.14, 'triangle', 0.05);
  });

  /* ==================================================================
     1. INTERACTIVE WELCOME / LOADING GATE (#df-loader)
     ================================================================== */
  const loader = $('#df-loader');
  const loaderCanvas = $('#df-loader-canvas');
  const barFill = $('#df-bar-fill');
  const pctEl = $('#df-loader-pct');
  const stepEl = $('#df-loader-step');
  const enterBtn = $('#df-enter-btn');
  const loaderCoords = $('#df-loader-coords');

  let loaderRunning = !!loader;

  function dismissLoader() {
    if (!loader || loader.classList.contains('is-dismissed')) return;
    playTone(660, 0.16, 'triangle', 0.05);
    loader.classList.add('is-dismissed');
    document.documentElement.classList.remove('is-locked');
    loaderRunning = false;
  }

  if (loader && loaderCanvas) {
    const lctx = loaderCanvas.getContext('2d', { alpha: false });
    const LW = smallScreen ? 160 : 240;
    const LH = smallScreen ? 120 : 140;
    loaderCanvas.width = LW;
    loaderCanvas.height = LH;

    const lStars = Array.from({ length: 58 }, () => ({
      x: Math.floor(Math.random() * LW),
      y: Math.floor(Math.random() * LH),
      p: Math.random() * 6.28,
      big: Math.random() > 0.8,
    }));
    const shocks = [];
    let progress = 0;
    const stages = [
      [0, 'CALIBRATING 1-BIT DITHER MATRIX'],
      [30, 'ALIGNING CRIMSON ECLIPSE RING'],
      [62, 'INDEXING PERSONAL FIELD NOTES'],
      [88, 'UNLOCKING CHRONICLE GATE'],
      [100, 'SIGNAL LOCKED — READY TO ENTER'],
    ];

    const progTimer = setInterval(() => {
      progress = Math.min(100, progress + (reduceMotion ? 50 : 9));
      if (barFill) barFill.style.width = `${progress}%`;
      if (pctEl) pctEl.textContent = `${progress}%`;
      const curStage = [...stages].reverse().find(([at]) => progress >= at);
      if (stepEl && curStage) stepEl.textContent = curStage[1];
      if (progress >= 100) {
        clearInterval(progTimer);
        if (enterBtn) {
          enterBtn.disabled = false;
          enterBtn.textContent = 'ENTER CHRONICLE ↵';
        }
      }
    }, 95);

    loaderCanvas.addEventListener('pointerdown', (e) => {
      const r = loaderCanvas.getBoundingClientRect();
      shocks.push({
        x: ((e.clientX - r.left) / r.width) * LW,
        y: ((e.clientY - r.top) / r.height) * LH,
        rad: 2,
      });
      playTone(340, 0.12, 'square', 0.03);
    });

    let lt = 0;
    let lLast = 0;
    function drawLoader(now) {
      if (!loaderRunning) return;
      requestAnimationFrame(drawLoader);
      if (now - lLast < 42) return;
      lLast = now;
      lt += 0.05;
      const P = pal();

      lctx.fillStyle = '#000000';
      lctx.fillRect(0, 0, LW, LH);

      // Dithered crimson nebula band across upper horizon
      for (let y = 0; y < LH; y += 2) {
        for (let x = 0; x < LW; x += 2) {
          const dx = (x - LW * 0.5) / (LW * 0.45);
          const dy = (y - LH * 0.45) / (LH * 0.42);
          const wave = Math.sin(x * 0.06 + lt) * 0.14 + Math.cos(y * 0.09 - lt * 0.7) * 0.12;
          const intensity = Math.max(0, 0.72 - Math.hypot(dx, dy) + wave);
          if (intensity > 0.15 && bayerHit(x >> 1, y >> 1, intensity * 0.85)) {
            lctx.fillStyle = intensity > 0.48 ? P.nebulaC : P.nebulaA;
            lctx.fillRect(x, y, 2, 2);
          }
        }
      }

      // Twinkling 4-point pixel stars
      for (const s of lStars) {
        const tw = Math.sin(lt * 2.2 + s.p);
        if (tw > -0.25) {
          lctx.fillStyle = s.big ? P.starBlue : P.star;
          lctx.fillRect(s.x, s.y, 1, 1);
          if (s.big && tw > 0.55) {
            lctx.fillRect(s.x - 1, s.y, 3, 1);
            lctx.fillRect(s.x, s.y - 1, 1, 3);
          }
        }
      }

      // Center cosmic black hole + tilted swirling accretion ring
      const cx = Math.round(LW * 0.5);
      const cy = Math.round(LH * 0.44);
      const r = Math.round(Math.min(LW, LH) * 0.2);

      // Back half of ring
      lctx.fillStyle = P.ring;
      for (let a = 0; a < 42; a++) {
        const ang = (a / 42) * Math.PI * 2 + lt * 0.6;
        const rx = cx + Math.cos(ang) * r * 1.95;
        const ry = cy + Math.sin(ang) * r * 0.48 + Math.cos(ang) * 4;
        if (Math.sin(ang) < 0) lctx.fillRect(Math.round(rx), Math.round(ry), 2, 1);
      }
      // Pitch black event horizon + silver rim
      lctx.fillStyle = P.ring;
      lctx.beginPath();
      lctx.arc(cx, cy, r + 1, 0, Math.PI * 2);
      lctx.fill();
      lctx.fillStyle = '#000000';
      lctx.beginPath();
      lctx.arc(cx, cy, r, 0, Math.PI * 2);
      lctx.fill();
      // Front half of ring
      lctx.fillStyle = P.star;
      for (let a = 0; a < 48; a++) {
        const ang = (a / 48) * Math.PI * 2 + lt * 0.6;
        const rx = cx + Math.cos(ang) * r * 1.95;
        const ry = cy + Math.sin(ang) * r * 0.48 + Math.cos(ang) * 4;
        if (Math.sin(ang) >= 0) lctx.fillRect(Math.round(rx), Math.round(ry), 2, 1);
      }

      // Red 1px CV tracking box locking onto the eclipse (Pin 3 homage)
      const bx = cx - r - 6 + Math.round(Math.sin(lt * 1.3) * 2);
      const by = cy - r - 6 + Math.round(Math.cos(lt * 1.1) * 2);
      const bw = (r + 6) * 2;
      lctx.strokeStyle = P.hudBox;
      lctx.lineWidth = 1;
      lctx.strokeRect(bx + 0.5, by + 0.5, bw, bw);
      lctx.fillStyle = P.hudDot;
      lctx.fillRect(cx - 1, cy - 1, 2, 2);

      // Shockwaves on click
      for (let i = shocks.length - 1; i >= 0; i--) {
        const s = shocks[i];
        s.rad += 3.2;
        lctx.strokeStyle = P.starBlue;
        lctx.beginPath();
        lctx.arc(s.x, s.y, s.rad, 0, Math.PI * 2);
        lctx.stroke();
        if (s.rad > LW * 0.6) shocks.splice(i, 1);
      }

      if (loaderCoords) {
        loaderCoords.textContent = `X:${Math.round(bx * 4)} Y:${Math.round(by * 4)}`;
      }
    }
    requestAnimationFrame(drawLoader);
  }

  enterBtn?.addEventListener('click', dismissLoader);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && loader && !loader.classList.contains('is-dismissed')) dismissLoader();
  });
  $('#df-replay-gate')?.addEventListener('click', () => {
    if (!loader) return;
    loader.classList.remove('is-dismissed');
    document.documentElement.classList.add('is-locked');
    loaderRunning = true;
    playTone(440, 0.12, 'triangle', 0.04);
  });

  /* ==================================================================
     2. HERO COSMIC ECLIPSE + MOTION-TRACKED BUTTERFLY (Pin 1 + Pin 3)
     ================================================================== */
  const heroCanvas = $('#df-hero-canvas');
  const heroHudCoords = $('#df-hero-coords');
  if (heroCanvas) {
    const ctx = heroCanvas.getContext('2d', { alpha: false });
    const W = smallScreen ? 180 : 320;
    const H = smallScreen ? 140 : 185;
    heroCanvas.width = W;
    heroCanvas.height = H;

    const stars = Array.from({ length: 84 }, () => ({
      x: Math.floor(Math.random() * W),
      y: Math.floor(Math.random() * H * 0.72),
      p: Math.random() * 6.28,
      sparkle: Math.random() > 0.84,
    }));

    // Jagged gothic cathedral cliffs on left side (Pin 1 silhouette)
    const spires = [
      { x: 0, w: 22, h: 62 },
      { x: 18, w: 14, h: 86 },
      { x: 29, w: 18, h: 52 },
      { x: 42, w: 10, h: 74 },
      { x: 50, w: 20, h: 42 },
      { x: 66, w: 12, h: 58 },
      { x: 75, w: 26, h: 30 },
    ];

    // Holographic butterfly entity with live CV tracking trail
    const bfly = { x: W * 0.66, y: H * 0.42, vx: 0.4, vy: 0.2, tx: W * 0.66, ty: H * 0.42, trail: [] };
    const embers = [];
    let pointer = { x: W * 0.66, y: H * 0.42, active: false };

    heroCanvas.addEventListener('pointermove', (e) => {
      const r = heroCanvas.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * W;
      pointer.y = ((e.clientY - r.top) / r.height) * H;
      pointer.active = true;
    }, { passive: true });
    heroCanvas.addEventListener('pointerleave', () => { pointer.active = false; });
    heroCanvas.addEventListener('pointerdown', (e) => {
      const r = heroCanvas.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * W;
      const py = ((e.clientY - r.top) / r.height) * H;
      bfly.tx = px;
      bfly.ty = py;
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + Math.random() * 0.4;
        const sp = 0.7 + Math.random() * 1.8;
        embers.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 28 + Math.random() * 18 });
      }
      playTone(580, 0.09, 'square', 0.03);
    });

    let inView = true;
    let t = 0;
    let last = 0;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        inView = entries[0].isIntersecting;
      }, { threshold: 0.02 }).observe(heroCanvas);
    }

    function drawHero(now) {
      requestAnimationFrame(drawHero);
      if (!inView || document.hidden || isScrolling || loaderRunning) return;
      const gap = smallScreen ? 55 : 38;
      if (now - last < gap) return;
      last = now;
      t += reduceMotion ? 0 : 0.06;

      const P = pal();
      const waterY = Math.round(H * 0.76);
      const ex = Math.round(W * 0.56);
      const ey = Math.round(H * 0.34);
      const er = Math.round(H * 0.16);

      // 1. Pitch void sky
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, W, H);

      // 2. Billowing crimson / dithered storm nebula clouds (Pin 1)
      for (let y = 0; y < waterY; y += 2) {
        for (let x = 0; x < W; x += 2) {
          const n1 = Math.sin(x * 0.032 + t * 0.3) * Math.cos(y * 0.055 - t * 0.15);
          const n2 = Math.sin((x + y) * 0.024 - t * 0.2);
          const topEdge = y < H * 0.24 ? (1 - y / (H * 0.24)) * 0.55 : 0;
          const midBand = Math.max(0, 1 - Math.abs(y - waterY * 0.76) / 34) * 0.42;
          const val = (n1 * 0.3 + n2 * 0.25 + 0.3) * (topEdge + midBand + 0.22);
          if (val > 0.16 && bayerHit(x >> 1, y >> 1, val * 1.1)) {
            ctx.fillStyle = val > 0.45 ? P.nebulaC : (val > 0.3 ? P.nebulaB : P.nebulaA);
            ctx.fillRect(x, y, 2, 2);
          }
        }
      }

      // 3. Stars
      for (const s of stars) {
        const tw = Math.sin(t * 2 + s.p);
        if (tw > -0.2) {
          ctx.fillStyle = s.sparkle ? P.starBlue : P.star;
          ctx.fillRect(s.x, s.y, 1, 1);
          if (s.sparkle && tw > 0.65) {
            ctx.fillRect(s.x - 2, s.y, 5, 1);
            ctx.fillRect(s.x, s.y - 2, 1, 5);
          }
        }
      }

      // 4. Massive Black Hole Eclipse + Swirling Accretion Ring (Pin 1)
      ctx.fillStyle = P.ring;
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2 + t * 0.35;
        if (Math.sin(a) < 0) {
          const rx = ex + Math.cos(a) * er * 2.15;
          const ry = ey + Math.sin(a) * er * 0.45 + Math.cos(a) * 6;
          ctx.fillRect(Math.round(rx), Math.round(ry), 2, 1);
        }
      }
      ctx.fillStyle = P.ring;
      ctx.beginPath();
      ctx.arc(ex, ey, er + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = P.star;
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2 + t * 0.35;
        if (Math.sin(a) >= 0) {
          const rx = ex + Math.cos(a) * er * 2.15;
          const ry = ey + Math.sin(a) * er * 0.45 + Math.cos(a) * 6;
          ctx.fillRect(Math.round(rx), Math.round(ry), 2, 1);
        }
      }

      // 5. Jagged Gothic Cathedral Cliffs on lower-left (Pin 1)
      spires.forEach((sp, idx) => {
        const baseY = waterY;
        const peakX = sp.x + Math.round(sp.w * 0.5);
        const peakY = baseY - sp.h;
        ctx.fillStyle = P.spire;
        ctx.beginPath();
        ctx.moveTo(sp.x, baseY);
        ctx.lineTo(peakX, peakY);
        ctx.lineTo(sp.x + sp.w, baseY);
        ctx.closePath();
        ctx.fill();
        // Crimson rim light along right facing cliff edge
        ctx.fillStyle = idx % 2 === 0 ? P.spireRim : P.ring;
        for (let y = peakY; y < baseY; y += 2) {
          const frac = (y - peakY) / sp.h;
          const rx = Math.round(peakX + frac * (sp.w * 0.5));
          ctx.fillRect(rx, y, 1, 1);
        }
      });

      // 6. Calm Rippled Dark Water with Starlight Reflection (Pin 1)
      ctx.fillStyle = '#040306';
      ctx.fillRect(0, waterY, W, H - waterY);
      ctx.fillStyle = P.nebulaB;
      ctx.fillRect(0, waterY, W, 1);
      for (let y = waterY + 2; y < H; y += 2) {
        const spread = (y - waterY) * 0.7;
        const shimmerX = ex + Math.round(Math.sin(t * 2.2 + y * 0.5) * 4);
        const len = Math.max(4, Math.round(er * 1.4 - spread * 0.35));
        ctx.fillStyle = (y % 4 === 0) ? P.waterTint : P.nebulaC;
        ctx.fillRect(shimmerX - (len >> 1), y, len, 1);
      }

      // 7. Interactive Holographic Butterfly + CV Motion-Tracking HUD (Pin 3)
      if (!pointer.active) {
        bfly.tx = W * 0.68 + Math.sin(t * 0.7) * (W * 0.16);
        bfly.ty = H * 0.42 + Math.cos(t * 1.05) * (H * 0.16);
      } else {
        bfly.tx = pointer.x;
        bfly.ty = pointer.y;
      }
      bfly.x += (bfly.tx - bfly.x) * 0.07;
      bfly.y += (bfly.ty - bfly.y) * 0.07;
      bfly.trail.push({ x: bfly.x, y: bfly.y });
      if (bfly.trail.length > 26) bfly.trail.shift();

      // Dashed white curved motion trajectory vector (Pin 3)
      ctx.strokeStyle = 'rgba(242,242,242,0.42)';
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      bfly.trail.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.setLineDash([]);

      // Fluttering holographic pixel wings cycling cyan -> crimson -> magenta
      const flap = Math.abs(Math.sin(t * 5.2));
      const wingW = Math.max(3, Math.round(13 * flap));
      const colIdx = Math.floor(t * 0.5) % P.wingCols.length;
      const wCol = P.wingCols[colIdx];
      const bx = Math.round(bfly.x);
      const by = Math.round(bfly.y);

      // Wing glow & scanline pixel wings
      ctx.fillStyle = wCol;
      // Upper left & right wings
      ctx.fillRect(bx - wingW - 1, by - 7, wingW, 6);
      ctx.fillRect(bx + 2, by - 7, wingW, 6);
      // Lower left & right wings
      ctx.fillRect(bx - Math.max(2, wingW - 3) - 1, by, Math.max(2, wingW - 3), 5);
      ctx.fillRect(bx + 2, by, Math.max(2, wingW - 3), 5);
      // Hot white bloom core
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 1, by - 5, 3, 9);
      ctx.fillRect(bx - Math.max(1, wingW >> 1), by - 5, 2, 2);
      ctx.fillRect(bx + Math.max(1, wingW >> 1), by - 5, 2, 2);

      // Sharp 1px Red CV Motion-Tracking Bounding Boxes + Green Center Dots (Pin 3!)
      ctx.strokeStyle = P.hudBox;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - wingW - 4.5, by - 10.5, (wingW + 4) * 2 + 1, 20);
      // Secondary wingtip micro-box
      ctx.strokeRect(bx + wingW - 1.5, by - 9.5, 7, 7);
      ctx.fillStyle = P.hudDot;
      ctx.fillRect(bx, by - 1, 2, 2);
      ctx.fillRect(bx + wingW + 1, by - 7, 2, 2);

      // Click embers
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.x += e.vx;
        e.y += e.vy;
        e.life -= 1;
        ctx.fillStyle = e.life % 2 === 0 ? wCol : '#ffffff';
        ctx.fillRect(Math.round(e.x), Math.round(e.y), 2, 2);
        if (e.life <= 0) embers.splice(i, 1);
      }

      if (heroHudCoords) {
        heroHudCoords.textContent = `X:${Math.round(bx * 4)} Y:${Math.round(by * 4)}`;
      }
    }
    requestAnimationFrame(drawHero);
  }

  /* ==================================================================
     3. 1-BIT MONOCHROME STIPPLED WORKSTATION CANVAS (Pin 2 + Pin 4)
     ================================================================== */
  const wsCanvas = $('#df-ws-canvas');
  const wsLore = $('#df-ws-lore');
  const wsChBtns = $$('[data-ws-ch]');
  if (wsCanvas) {
    const wctx = wsCanvas.getContext('2d', { alpha: false });
    const WW = 180;
    const WH = 135;
    wsCanvas.width = WW;
    wsCanvas.height = WH;

    let channel = 0; // 0: 1-Bit Code, 1: Orb Radar, 2: Phosphor Glitch (Pin 4)
    const LORES = [
      'CH-01 // 1-BIT WORKSTATION: Hooded builder shipping full-stack web apps, inventory flows & AI models in Yogyakarta.',
      'CH-02 // ORB TELEMETRY: EdgeNeXt MRI 96.9% acc · Telco Churn 78.61% · 12,156 YT comments & 7,250 stock rows scraped.',
      'CH-03 // PHOSPHOR SIGNAL: Haunted CRT scanline mode active — tap canvas to pulse RGB phosphor glitch.',
    ];

    function setChannel(ch) {
      channel = ch % 3;
      wsChBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === channel)));
      if (wsLore) wsLore.textContent = LORES[channel];
      playTone(320 + channel * 110, 0.08, 'square', 0.03);
    }
    wsChBtns.forEach((b, i) => b.addEventListener('click', () => setChannel(i)));
    wsCanvas.addEventListener('click', () => setChannel((channel + 1) % 3));

    let wsInView = false;
    let wt = 0;
    let wLast = 0;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        wsInView = entries[0].isIntersecting;
      }, { threshold: 0.05 }).observe(wsCanvas);
    }

    function drawWorkstation(now) {
      requestAnimationFrame(drawWorkstation);
      if (!wsInView || document.hidden || isScrolling) return;
      if (now - wLast < 55) return;
      wLast = now;
      wt += reduceMotion ? 0 : 0.08;

      const glitch = channel === 2;
      const ink = '#f2f2f2';

      wctx.fillStyle = '#000000';
      wctx.fillRect(0, 0, WW, WH);

      // Isometric stippled floor tiles (Pin 2)
      for (let y = 78; y < WH; y += 2) {
        for (let x = 0; x < WW; x += 2) {
          const tile = (((x + y) >> 4) + ((x - y + 200) >> 4)) & 1;
          const lum = tile ? 0.24 : 0.1;
          if (bayerHit(x >> 1, y >> 1, lum)) {
            wctx.fillStyle = glitch ? '#3a0608' : ink;
            wctx.fillRect(x, y, 1, 1);
          }
        }
      }

      // Cluttered isometric desk
      wctx.fillStyle = '#0a0a0a';
      wctx.fillRect(18, 56, 144, 34);
      wctx.strokeStyle = glitch ? '#dc143c' : ink;
      wctx.strokeRect(18.5, 56.5, 143, 33);

      // Left stacked boxy CRT monitors with live scrolling 1-bit code lines
      const drawCRT = (x, y, w, h, scrollOff) => {
        wctx.fillStyle = '#121212';
        wctx.fillRect(x, y, w, h);
        wctx.strokeStyle = ink;
        wctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
        wctx.fillStyle = '#000000';
        wctx.fillRect(x + 3, y + 3, w - 6, h - 7);
        for (let ly = 0; ly < h - 11; ly += 3) {
          const lw = 6 + (((ly * 7 + Math.floor(wt * 3 + scrollOff)) * 13) % Math.max(8, w - 14));
          wctx.fillStyle = glitch && ly % 6 === 0 ? '#39ff14' : ink;
          wctx.fillRect(x + 5, y + 5 + ly, lw, 1);
        }
        // Tiny status LED
        wctx.fillStyle = glitch ? '#39ff14' : (channel === 1 ? '#00f0ff' : '#e11d48');
        wctx.fillRect(x + w - 6, y + h - 3, 2, 1);
      };
      drawCRT(22, 18, 42, 34, 0);
      drawCRT(68, 22, 38, 32, 9);

      // Right large CRT displaying glowing dithered celestial orb / radar (Pin 2!)
      wctx.fillStyle = '#121212';
      wctx.fillRect(112, 14, 48, 42);
      wctx.strokeStyle = glitch ? '#e879f9' : ink;
      wctx.strokeRect(112.5, 14.5, 47, 41);
      wctx.fillStyle = '#000000';
      wctx.fillRect(115, 17, 42, 35);
      const ox = 136;
      const oy = 34;
      for (let y = 18; y < 51; y++) {
        for (let x = 116; x < 156; x++) {
          const d = Math.hypot(x - ox, y - oy);
          const pulse = 12 + Math.sin(wt * 1.4) * 1.6;
          const lum = Math.max(0, 1 - d / pulse);
          if (lum > 0.08 && bayerHit(x, y, lum)) {
            wctx.fillStyle = glitch ? (y % 2 === 0 ? '#e879f9' : '#39ff14') : (channel === 1 ? '#00f0ff' : '#ffffff');
            wctx.fillRect(x, y, 1, 1);
          }
        }
      }

      // Tangled pixel cables draping off desk
      wctx.strokeStyle = glitch ? '#dc143c' : '#888888';
      wctx.beginPath();
      wctx.moveTo(28, 90); wctx.quadraticCurveTo(22, 114, 46, 122);
      wctx.moveTo(148, 90); wctx.quadraticCurveTo(162, 112, 134, 128);
      wctx.stroke();

      // Mechanical keyboard on desk
      wctx.fillStyle = ink;
      for (let kx = 64; kx < 110; kx += 4) {
        wctx.fillRect(kx, 64, 2, 2);
        wctx.fillRect(kx + 1, 68, 2, 2);
      }

      // Faceless hooded developer silhouette seated on round stool (Pin 2 + Pin 4!)
      const gx = glitch ? Math.round(Math.sin(wt * 9) * 1.5) : 0;
      // Stool
      wctx.fillStyle = '#181818';
      wctx.fillRect(76, 108, 28, 6);
      wctx.fillRect(88, 114, 4, 16);
      // Hooded cloak body (pitch black silhouette with dithered rim highlight!)
      wctx.fillStyle = '#000000';
      wctx.beginPath();
      wctx.moveTo(64 + gx, 110);
      wctx.lineTo(74 + gx, 74);
      wctx.lineTo(90 + gx, 56);
      wctx.lineTo(106 + gx, 74);
      wctx.lineTo(116 + gx, 110);
      wctx.closePath();
      wctx.fill();

      // Rim lighting on hood & shoulders (Pin 2 white dither / Pin 4 crimson + neon green!)
      wctx.strokeStyle = glitch ? '#39ff14' : ink;
      wctx.beginPath();
      wctx.moveTo(65 + gx, 108);
      wctx.lineTo(75 + gx, 74);
      wctx.lineTo(90 + gx, 56);
      wctx.lineTo(105 + gx, 74);
      wctx.stroke();

      if (glitch) {
        // Horizontal CRT RGB phosphor scanline bands (Pin 4)
        for (let y = 0; y < WH; y += 3) {
          wctx.fillStyle = 'rgba(0,0,0,0.45)';
          wctx.fillRect(0, y, WW, 1);
        }
        wctx.fillStyle = 'rgba(220, 20, 60, 0.25)';
        const bandY = Math.floor((wt * 22) % WH);
        wctx.fillRect(0, bandY, WW, 4);
      }
    }
    requestAnimationFrame(drawWorkstation);
  }

  /* ==================================================================
     4. SPECTRUM SWITCHER, MOBILE MENU, JOURNAL READER, FILTERS & MEDIA
     ================================================================== */
  $$('[data-set-realm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeRealm = btn.dataset.setRealm;
      document.documentElement.dataset.realm = activeRealm;
      $$('[data-set-realm]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      playTone(460, 0.08, 'triangle', 0.035);
    });
  });

  // Mobile Menu
  const menuBtn = $('#df-menu-btn');
  const navLinks = $('#df-nav-links');
  function setNav(open) {
    if (!navLinks || !menuBtn) return;
    navLinks.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? '×' : '≡';
  }
  menuBtn?.addEventListener('click', () => setNav(!navLinks.classList.contains('is-open')));
  $$('a', navLinks).forEach((a) => a.addEventListener('click', () => setNav(false)));

  // Expandable Personal Blog Journal Entries
  $$('[data-toggle-post]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.df-post');
      if (!card) return;
      const open = card.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Collapse Entry ↑' : 'Read Full Entry ↓';
      playTone(open ? 520 : 340, 0.07, 'square', 0.025);
    });
  });

  // Internship Filter Tabs
  const internBtns = $$('[data-df-intern]');
  const internGroups = $$('[data-df-group]');
  internBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.dfIntern;
      internBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      internGroups.forEach((g) => { g.hidden = t !== 'all' && g.dataset.dfGroup !== t; });
      playTone(420, 0.06, 'square', 0.025);
    });
  });

  // Click-to-Play Local MP4 Video Cards (Internship + Risol)
  $$('[data-mp4-play]').forEach((box) => {
    box.addEventListener('click', () => {
      if (box.classList.contains('is-playing')) return;
      const src = box.dataset.mp4Play;
      const poster = box.dataset.mp4Poster || '';
      $$('video').forEach((v) => v.pause());
      const v = document.createElement('video');
      v.controls = true;
      v.playsInline = true;
      v.autoplay = true;
      if (poster) v.poster = poster;
      const s = document.createElement('source');
      s.src = src;
      s.type = 'video/mp4';
      v.appendChild(s);
      box.classList.add('is-playing');
      box.innerHTML = '';
      box.appendChild(v);
      v.play().catch(() => {});
      playTone(540, 0.08, 'triangle', 0.03);
    });
  });

  // Click-to-Play YouTube Video Cards
  $$('[data-yt-play]').forEach((box) => {
    box.addEventListener('click', () => {
      if (box.classList.contains('is-playing')) return;
      const id = box.dataset.ytPlay;
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
      f.title = box.dataset.ytTitle || 'YouTube presentation';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      f.allowFullscreen = true;
      box.classList.add('is-playing');
      box.innerHTML = '';
      box.appendChild(f);
      playTone(540, 0.08, 'triangle', 0.03);
    });
  });

  /* ==================================================================
     5. PIXEL LIGHTBOX MODAL (Project Screenshots, Banners & Certs)
     ================================================================== */
  const GALLERIES = {
    bengkel: {
      title: 'Bengkel Gamer — Full-Stack System',
      items: [
        { src: 'Gambar/Screenshot 2026-07-31 215621.png', cap: '01 / Owner dashboard — monthly cash flow, stock alerts & auto recaps' },
        { src: 'Gambar/Screenshot 2026-07-31 215536.png', cap: '02 / Passwordless email-link owner sign-in' },
        { src: 'Gambar/Screenshot 2026-07-31 215703.png', cap: '03 / Real-time stock & inventory valuation module' },
        { src: 'Gambar/Screenshot 2026-07-31 215719.png', cap: '04 / Income, expense & transaction history ledger' },
        { src: 'Gambar/Screenshot 2026-07-31 215747.png', cap: '05 / Staff payroll tracking & payment history' },
      ],
    },
    getuk: {
      title: 'Getuk Gondok Hj. Sri Rahayu — E-Commerce UI',
      items: [
        { src: 'Gambar2/2026-05-20.png', cap: '01 / Landing page & transparent price list' },
        { src: 'Gambar2/2026-05-20 (5).png', cap: '02 / Live search & 8-category product catalog filter' },
        { src: 'Gambar2/WhatsApp Image 2026-11-12 at 14.50.29.jpeg', cap: '03 / Cart summary, auto price calculation & pickup selection' },
        { src: 'Gambar2/WhatsApp Image 2026-11-12 at 14.50.33.jpeg', cap: '04 / Interactive FAQ, store hours & WhatsApp checkout' },
      ],
    },
    risol: {
      title: 'Risol Primadona — Live Demo Video & Brand',
      items: [
        { type: 'video', src: 'assets/web-risol-primadona.mp4', poster: 'risol-primadona.jpeg', cap: '01 / Live demo walkthrough — sales website & ordering flow' },
        { src: 'risol-primadona.jpeg', cap: '02 / Original Risol Primadona brand mark' },
      ],
    },
    banners: {
      title: 'Bappeda Sleman — Kreanova & Official Banner Designs',
      items: [
        { src: 'internship/banners/banner-kreanova-sembada.webp', cap: '01 / Lomba Kreanova Sembada 2026 — Futuristic Edition' },
        { src: 'internship/banners/banner-kreanova-2026-natural.webp', cap: '02 / Lomba Kreanova Sembada 2026 — Natural Botanical Edition' },
        { src: 'internship/banners/banner-seleksi-2026-natural.webp', cap: '03 / Pengumuman Seleksi Administrasi 2026 — Natural' },
        { src: 'internship/banners/pengumuman-seleksi-1.webp', cap: '04 / Pengumuman Seleksi Administrasi — Concept 01' },
        { src: 'internship/banners/pengumuman-seleksi-2.webp', cap: '05 / Pengumuman Seleksi Administrasi — Concept 02' },
        { src: 'internship/banners/banner-kreanova-2025.webp', cap: '06 / Lomba Kreanova Sembada 2025' },
        { src: 'internship/banners/banner-seleksi-admin.webp', cap: '07 / Banner Pengumuman Seleksi Administrasi' },
        { src: 'internship/banners/icon-seleksi-2026-natural.webp', cap: '08 / Icon Seleksi Administrasi 2026 — Natural' },
        { src: 'internship/banners/icon-seleksi-admin.webp', cap: '09 / Icon Pengumuman Seleksi Administrasi' },
      ],
    },
    certs: {
      title: 'Verified Credentials & Certificates',
      items: [
        { src: 'sertifikat-magang-bappeda-sleman.jpg', cap: '01 / Internship Certificate — Bappeda Kabupaten Sleman (BSrE BSSN)' },
        { src: 'certificates/hacktiv8-technical-workshop-2025.webp', cap: '02 / Hacktiv8 Technical Workshop & Digital Marketing' },
        { src: 'certificates/dicoding-devcoach-197-back-end-python.webp', cap: '03 / Dicoding DevCoach 197: Back-End Python' },
        { src: 'certificates/stei-itb-humanizing-ai-2025.webp', cap: '04 / STEI ITB — Humanizing Artificial Intelligence' },
        { src: 'certificates/kominfo-literasi-digital-2023.webp', cap: '05 / Kominfo — Literasi Digital Perguruan Tinggi' },
        { src: 'certificates/amikom-show-your-creative-innovation.webp', cap: '06 / Universitas AMIKOM — Show Your Creative Innovation (Sangat Baik)' },
      ],
    },
  };

  const modal = $('#df-modal');
  const mTitle = $('#df-modal-title');
  const mImg = $('#df-modal-img');
  const mVid = $('#df-modal-vid');
  const mCap = $('#df-modal-cap');
  const mPos = $('#df-modal-pos');
  let curGal = null;
  let curIdx = 0;

  function renderSlide() {
    if (!curGal) return;
    const items = curGal.items;
    curIdx = (curIdx + items.length) % items.length;
    const it = items[curIdx];
    mCap.textContent = it.cap;
    mPos.textContent = `${String(curIdx + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    if (it.type === 'video') {
      mImg.hidden = true;
      mVid.hidden = false;
      mVid.src = encodeURI(it.src);
      if (it.poster) mVid.poster = encodeURI(it.poster);
    } else {
      mVid.pause();
      mVid.hidden = true;
      mImg.hidden = false;
      mImg.src = encodeURI(it.src);
      mImg.alt = it.cap;
    }
  }

  function openGal(key, idx = 0) {
    const g = GALLERIES[key];
    if (!g || !modal) return;
    curGal = g;
    curIdx = idx;
    mTitle.textContent = g.title;
    renderSlide();
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    playTone(480, 0.08, 'triangle', 0.03);
  }

  function closeGal() {
    if (!modal) return;
    mVid?.pause();
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }

  $$('[data-open-gal]').forEach((el) => {
    el.addEventListener('click', () => openGal(el.dataset.openGal, Number(el.dataset.galIdx || 0)));
  });
  $('#df-modal-close')?.addEventListener('click', closeGal);
  $('#df-modal-prev')?.addEventListener('click', () => { curIdx -= 1; renderSlide(); });
  $('#df-modal-next')?.addEventListener('click', () => { curIdx += 1; renderSlide(); });
  modal?.addEventListener('click', (e) => { if (e.target === modal) closeGal(); });
  document.addEventListener('keydown', (e) => {
    if (!modal?.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeGal();
    if (e.key === 'ArrowRight') { curIdx += 1; renderSlide(); }
    if (e.key === 'ArrowLeft') { curIdx -= 1; renderSlide(); }
  });

  // Copy email toast
  const toast = $('#df-toast');
  let toastT = 0;
  $('#df-copy-email')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('alfanhanifff@gmail.com');
      if (toast) {
        toast.textContent = 'EMAIL COPIED: alfanhanifff@gmail.com';
        toast.classList.add('is-visible');
        clearTimeout(toastT);
        toastT = setTimeout(() => toast.classList.remove('is-visible'), 2200);
      }
      playTone(620, 0.09, 'triangle', 0.035);
    } catch {
      window.location.href = 'mailto:alfanhanifff@gmail.com';
    }
  });
})();
