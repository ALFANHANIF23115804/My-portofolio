/* ==================================================================
   Welcome screen sea: pixel-art waves, a setting sun, stars, and tiny
   pixel people swimming and drifting like plankton.

   Drawn on a small canvas (one canvas pixel = 4 or 5 screen pixels)
   and scaled up with crisp edges, so it looks like pixel art and costs
   very little. Runs at 30 fps, stops in a hidden tab and as soon as the
   visitor enters the site, and draws a single still frame for people
   who prefer reduced motion.
   ================================================================== */
(() => {
  const root = document.documentElement;
  const intro = document.getElementById('intro');
  if (!intro) return;
  const canvas = intro.querySelector('.intro-sea');
  const ctx = canvas && canvas.getContext ? canvas.getContext('2d', { alpha: false }) : null;
  if (!ctx) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  const lowPower = root.classList.contains('low-power');
  // Bigger canvas pixels and fewer frames on phones and low-power devices
  const PX = (small ? 5 : 4) + (lowPower ? 1 : 0);
  const FRAME_MS = 1000 / (lowPower ? 24 : 30);

  /* ---------- Colours, mixed from the site palette ---------- */
  const css = getComputedStyle(document.body);
  const read = (name, fallback) => (css.getPropertyValue(name).trim() || fallback);
  const toRgb = (value) => {
    const hex = value.replace('#', '');
    if (/^[0-9a-f]{6}$/i.test(hex)) return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
    if (/^[0-9a-f]{3}$/i.test(hex)) return [0, 1, 2].map((i) => parseInt(hex[i] + hex[i], 16));
    const m = value.match(/\d+(\.\d+)?/g);
    return m && m.length >= 3 ? m.slice(0, 3).map(Number) : [0, 0, 0];
  };
  const mix = (a, b, t) => {
    const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  };
  const light = document.body.classList.contains('light-theme');
  const deep = toRgb(read('--bg-deep', '#050605'));
  const accent = toRgb(read('--accent', '#c8ff3c'));
  const warm = toRgb(read('--warm', '#ff7a59'));
  const text = toRgb(read('--text', '#f5f2ea'));
  const muted = toRgb(read('--muted', '#a3a99c'));
  const tint = light ? [.10, .17, .25, .34] : [.07, .12, .18, .25];
  const C = {
    sky: mix(deep, deep, 0),
    star: mix(deep, text, light ? .35 : .8),
    sun: mix(deep, warm, light ? .55 : .85),
    sunLow: mix(deep, warm, light ? .35 : .5),
    layers: tint.map((t) => mix(deep, accent, t)),
    foam: [mix(deep, accent, .3), mix(deep, accent, .42), mix(deep, accent, .55), mix(deep, accent, .7)],
    glint: mix(deep, warm, .7),
    plankton: mix(deep, accent, .9),
    bubble: mix(deep, text, .45),
    skin: mix(warm, text, .6),
    hair: mix(deep, warm, .3),
    pants: mix(deep, muted, .55),
    shirts: [mix(deep, accent, .95), mix(deep, warm, .95), mix(deep, text, .85)],
    board: mix(deep, warm, .9),
  };

  /* ---------- Pixel sprites ---------- */
  // Swimmer, facing right: legs kick and arms stroke between two frames
  const SWIM = [
    ['......hh.', 'pppssssKK', 'p.....K..'],
    ['......hh.', 'pppssssKK', '.p...K...'],
  ];
  // Plankton people: tiny figures that drift and kick
  const TINY = [
    ['.K.', 'sss', '.s.', 'p.p'],
    ['.K.', 's.s', '.s.', '.p.'],
  ];
  // Surfer on a board
  const SURF = ['.h.', '.K.', 'sss', '.s.', 'p.p', 'BBBBB'];

  function sprite(rows, x, y, shirt, flip) {
    for (let r = 0; r < rows.length; r += 1) {
      const row = rows[r];
      for (let c = 0; c < row.length; c += 1) {
        const ch = row[c];
        if (ch === '.') continue;
        ctx.fillStyle = ch === 'h' ? C.hair : ch === 'K' ? C.skin : ch === 'p' ? C.pants : ch === 'B' ? C.board : shirt;
        ctx.fillRect(Math.round(flip ? x + row.length - 1 - c : x + c), Math.round(y + r), 1, 1);
      }
    }
  }

  /* ---------- Scene ---------- */
  let W = 0;
  let H = 0;
  let seaTop = 0;
  let stars = [];
  let swimmers = [];
  let tinies = [];
  let dots = [];
  let bubbles = [];
  let surfer = null;

  const rand = (a, b) => a + Math.random() * (b - a);
  const layers = [
    { base: 0, amp: 1.6, k: .16, k2: .05, speed: .9, speed2: .5 },
    { base: .16, amp: 2.2, k: .12, k2: .045, speed: -1.1, speed2: .6 },
    { base: .34, amp: 2.8, k: .095, k2: .035, speed: 1.4, speed2: -.7 },
    { base: .55, amp: 3.4, k: .075, k2: .028, speed: -1.7, speed2: .8 },
  ];
  const surface = (layer, x, t) => {
    const L = layers[layer];
    return seaTop + L.base * (H - seaTop) + Math.sin(x * L.k + t * L.speed) * L.amp + Math.sin(x * L.k2 + t * L.speed2) * L.amp * .6;
  };

  function build() {
    W = Math.max(40, Math.ceil(window.innerWidth / PX));
    H = Math.max(40, Math.ceil(window.innerHeight / PX));
    canvas.width = W;
    canvas.height = H;
    seaTop = Math.round(H * (small ? .6 : .58));
    stars = Array.from({ length: Math.round(W * seaTop / 180) }, () => ({ x: Math.floor(rand(0, W)), y: Math.floor(rand(0, seaTop - 4)), p: rand(0, 6.28), s: rand(.6, 1.8) }));
    const deepTop = () => seaTop + layers[3].base * (H - seaTop) + 6;
    swimmers = Array.from({ length: small ? 3 : 5 }, (_, i) => ({ x: rand(-10, W), y: rand(deepTop(), H - 6), v: rand(4, 9) * (i % 2 ? -1 : 1), shirt: C.shirts[i % 3], p: rand(0, 6.28) }));
    tinies = Array.from({ length: small ? 6 : 11 }, (_, i) => ({ x: rand(0, W), y: rand(seaTop + (H - seaTop) * .25, H - 5), vx: rand(-2.5, 2.5), p: rand(0, 6.28), shirt: C.shirts[(i + 1) % 3] }));
    dots = Array.from({ length: small ? 18 : 34 }, () => ({ x: rand(0, W), y: rand(seaTop + 4, H), p: rand(0, 6.28) }));
    bubbles = [];
    surfer = { x: W * .2, v: small ? 5 : 7 };
  }

  function draw(t, dt) {
    // Sky
    ctx.fillStyle = C.sky;
    ctx.fillRect(0, 0, W, H);
    for (const s of stars) {
      if (Math.sin(t * s.s + s.p) > -.2) {
        ctx.fillStyle = C.star;
        ctx.fillRect(s.x, s.y, 1, 1);
      }
    }

    // Setting sun with retro stripes, sitting on the horizon
    const sunR = Math.max(8, Math.round(Math.min(W, H) * (small ? .16 : .13)));
    const sunX = Math.round(W * (small ? .7 : .72));
    const sunY = seaTop + 1;
    for (let dy = -sunR; dy <= 0; dy += 1) {
      const band = -dy;
      if (band < sunR * .45 && band % 3 === 1) continue;
      const half = Math.floor(Math.sqrt(sunR * sunR - dy * dy));
      ctx.fillStyle = band < sunR * .45 ? C.sunLow : C.sun;
      ctx.fillRect(sunX - half, sunY + dy, half * 2 + 1, 1);
    }

    // Waves, back to front, with a foam line on top of each
    for (let li = 0; li < layers.length; li += 1) {
      ctx.fillStyle = C.layers[li];
      for (let x = 0; x < W; x += 1) {
        const y = Math.round(surface(li, x, t));
        ctx.fillRect(x, y, 1, H - y);
      }
      ctx.fillStyle = C.foam[li];
      for (let x = 0; x < W; x += 1) {
        const y = Math.round(surface(li, x, t));
        const y2 = Math.round(surface(li, x + 1, t));
        if (y2 < y || (x + Math.floor(t * 6 * (li + 1))) % 9 === 0) ctx.fillRect(x, y, 1, 1);
      }
      // Sun glints on the first two layers
      if (li < 2) {
        ctx.fillStyle = C.glint;
        for (let g = 0; g < 6; g += 1) {
          const gx = sunX - sunR + ((g * 7 + Math.floor(t * 4)) % (sunR * 2));
          if (Math.sin(t * 3 + g) > 0) ctx.fillRect(gx, Math.round(surface(li, gx, t)) + 2 + li * 2, 2 + (g % 2), 1);
        }
      }
      // The surfer rides the second wave
      if (li === 1 && surfer) {
        surfer.x += surfer.v * dt;
        if (surfer.x > W + 6) surfer.x = -6;
        const sy = Math.round(surface(1, surfer.x + 2, t)) - SURF.length + 1;
        sprite(SURF, surfer.x, sy, C.shirts[1], false);
      }
    }

    // Glowing plankton dots
    ctx.fillStyle = C.plankton;
    for (const d of dots) {
      d.y -= dt * 1.2;
      d.x += Math.sin(t + d.p) * dt * 1.5;
      if (d.y < surface(3, d.x, t) + 2) { d.y = H + rand(0, 10); d.x = rand(0, W); }
      if (Math.sin(t * 2 + d.p) > 0) ctx.fillRect(Math.round(d.x), Math.round(d.y), 1, 1);
    }

    // Swimmers
    const frame = Math.floor(t * 4) % 2;
    for (const s of swimmers) {
      s.x += s.v * dt;
      if (s.v > 0 && s.x > W + 10) { s.x = -12; s.y = rand(surface(3, 0, t) + 6, H - 6); }
      if (s.v < 0 && s.x < -12) { s.x = W + 10; s.y = rand(surface(3, 0, t) + 6, H - 6); }
      const y = s.y + Math.sin(t * 1.6 + s.p) * 1.2;
      sprite(SWIM[frame], s.x, y, s.shirt, s.v < 0);
      if (!reduce && Math.random() < dt * .9) bubbles.push({ x: s.v > 0 ? s.x + 8 : s.x, y: y - 1, p: rand(0, 6.28) });
    }

    // Plankton people drifting and kicking
    for (const p of tinies) {
      p.x += p.vx * dt;
      if (p.x < -4) p.x = W + 2;
      if (p.x > W + 4) p.x = -2;
      const y = p.y + Math.sin(t * 1.3 + p.p) * 2.2;
      sprite(TINY[(Math.floor(t * 3 + p.p) % 2 + 2) % 2], p.x, y, p.shirt, p.vx < 0);
    }

    // Bubbles
    ctx.fillStyle = C.bubble;
    for (let i = bubbles.length - 1; i >= 0; i -= 1) {
      const b = bubbles[i];
      b.y -= dt * 7;
      b.x += Math.sin(t * 4 + b.p) * dt * 2;
      if (b.y < surface(3, b.x, t) + 1) { bubbles.splice(i, 1); continue; }
      ctx.fillRect(Math.round(b.x), Math.round(b.y), 1, 1);
    }
    if (bubbles.length > 60) bubbles.splice(0, bubbles.length - 60);
  }

  /* ---------- Loop ---------- */
  let raf = 0;
  let last = 0;
  let clock = 0;
  let released = false;
  function release() {
    // Once the visitor is in, the sea stops and frees its memory
    stop();
    canvas.width = 0;
    canvas.height = 0;
    released = true;
  }
  function revive() {
    if (!released) return;
    released = false;
    build();
    draw(clock || 4, 0);
    start();
  }
  function loop(now) {
    if (!root.classList.contains('show-intro')) { release(); return; }
    raf = window.requestAnimationFrame(loop);
    if (now - last < FRAME_MS) return;
    const dt = Math.min((now - last) / 1000, .1);
    last = now;
    clock += dt;
    draw(clock, dt);
  }
  function start() {
    if (raf || reduce || document.hidden || !root.classList.contains('show-intro')) return;
    last = performance.now();
    raf = window.requestAnimationFrame(loop);
  }
  function stop() {
    window.cancelAnimationFrame(raf);
    raf = 0;
  }

  if (root.classList.contains('show-intro')) {
    build();
    draw(4, 0);
    start();
  } else {
    release();
  }
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!root.classList.contains('show-intro')) return;
      build();
      draw(clock || 4, 0);
    }, 150);
  }, { passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  // Follow the Welcome screen: stop and free the sea when it closes, draw it again if it reopens
  new MutationObserver(() => {
    if (root.classList.contains('show-intro')) revive();
    else if (!released) release();
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
})();
