/* ==================================================================
   ALFAN HANIF — THE CHRONICLE v2 ENGINE (realm.js)
   1. REAL WebGL GLSL Fragment Shader: Cosmic Crimson Eclipse, FBM
      Storm Nebula, Gravitational-Lensed Accretion Ring, Jagged
      Obsidian Cathedral Cliffs, Rippled Starlight Water & Ordered
      Pixel-Dither Grain (Pin 1!)
   2. REAL Parametric Mathematical Butterfly Curve (Temple Fay's
      Butterfly) in Layered Additive Phosphor Bloom + Live 1px Red
      CV Tracking Boxes, Green Anchor Dots, Dashed Flight Vector &
      Live x:/y: Telemetry Overlay (Pin 3!)
   3. Interactive 1-Bit Floyd-Steinberg <-> Haunted RGB Phosphor CRT
      Portrait Scanner Canvas with Live Horizontal Scanline Glitch
      (Pin 2 + Pin 4!)
   4. Editorial Journal Reader Drawer, Lightbox, Click-to-Play Media
   ================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smallScreen = window.matchMedia && window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;

  let activeRealm = 'crimson';
  const REALM_ID = { crimson: 0, mono: 1, phosphor: 2 };

  let isScrolling = false;
  let scrollTimer = 0;
  window.addEventListener('scroll', () => {
    isScrolling = true;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => { isScrolling = false; }, 140);
  }, { passive: true });

  /* ==================================================================
     1. SHARED WEBGL GLSL COSMIC ECLIPSE SHADER FACTORY (Pin 1!)
     ================================================================== */
  const VERT_SRC = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FRAG_ECLIPSE = `
    precision highp float;
    varying vec2 v_uv;
    uniform vec2 u_res;
    uniform float u_time;
    uniform vec2 u_mouse;
    uniform float u_pulse;
    uniform vec2 u_pulsePos;
    uniform float u_mode; // 0 = crimson, 1 = 1-bit mono, 2 = phosphor
    uniform float u_gate; // 1.0 = centered eclipse gate, 0.0 = full hero landscape

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash(i);
      float b = hash(i + vec2(1.0, 0.0));
      float c = hash(i + vec2(0.0, 1.0));
      float d = hash(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float amp = 0.52;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 5; i++) {
        v += amp * noise(p);
        p = rot * p * 2.04;
        amp *= 0.5;
      }
      return v;
    }

    // 4x4 Ordered Bayer dither threshold for authentic fine stippled engraving texture
    float bayer4(vec2 p) {
      vec2 c = mod(floor(p), 4.0);
      int idx = int(c.x) + int(c.y) * 4;
      float m = 0.0;
      if (idx == 0) m = 0.0; else if (idx == 1) m = 8.0; else if (idx == 2) m = 2.0; else if (idx == 3) m = 10.0;
      else if (idx == 4) m = 12.0; else if (idx == 5) m = 4.0; else if (idx == 6) m = 14.0; else if (idx == 7) m = 6.0;
      else if (idx == 8) m = 3.0; else if (idx == 9) m = 11.0; else if (idx == 10) m = 1.0; else if (idx == 11) m = 9.0;
      else if (idx == 12) m = 15.0; else if (idx == 13) m = 7.0; else if (idx == 14) m = 13.0; else m = 5.0;
      return (m + 0.5) / 16.0;
    }

    vec3 renderSky(vec2 uv, float aspect, vec2 center, float t) {
      vec2 p = (uv - center) * vec2(aspect, 1.0);
      vec2 tilt = (u_mouse - 0.5) * 0.06;
      p += tilt;

      float r = length(p);
      float ang = atan(p.y, p.x);

      // 1. Multi-octave billowing crimson / gothic storm clouds (Pin 1!)
      vec2 cuv = vec2(uv.x * aspect, uv.y);
      vec2 q = vec2(fbm(cuv * 2.6 + vec2(t * 0.04, -t * 0.02)), fbm(cuv * 2.6 + vec2(4.1, 1.7) - t * 0.03));
      float cloud = fbm(cuv * 2.9 + q * 1.45);
      // Frame clouds heavily near upper sky & mid-horizon, open dark void near eclipse center
      float horizonMask = smoothstep(0.08, 0.42, r) * (smoothstep(0.18, 0.92, uv.y) * 0.85 + smoothstep(0.55, 0.2, uv.y) * 0.65);
      float cVal = smoothstep(0.32, 0.82, cloud * horizonMask * 1.35);

      vec3 colDark = vec3(0.0, 0.0, 0.0);
      vec3 colOxblood = vec3(0.24, 0.025, 0.035);
      vec3 colCrimson = vec3(0.74, 0.13, 0.10);
      vec3 colRing = vec3(0.88, 0.81, 0.73);
      vec3 colStar = vec3(0.76, 0.86, 1.0);

      if (u_mode > 1.5) {
        colOxblood = vec3(0.10, 0.02, 0.18);
        colCrimson = vec3(0.56, 0.12, 0.72);
        colRing = vec3(0.45, 0.95, 1.0);
        colStar = vec3(0.95, 0.55, 1.0);
      } else if (u_mode > 0.5) {
        colOxblood = vec3(0.08);
        colCrimson = vec3(0.38);
        colRing = vec3(0.95);
        colStar = vec3(1.0);
      }

      vec3 col = mix(colDark, colOxblood, smoothstep(0.05, 0.48, cVal));
      col = mix(col, colCrimson, smoothstep(0.45, 0.92, cVal) * 0.9);

      // 2. Crisp twinkling 4-point starfield across deep space
      vec2 sg = uv * vec2(aspect, 1.0) * 34.0;
      vec2 sid = floor(sg);
      vec2 sf = fract(sg) - 0.5;
      float sr = hash(sid);
      if (sr > 0.935 && r > 0.19) {
        float tw = 0.55 + 0.45 * sin(t * (2.0 + sr * 4.0) + sr * 50.0);
        float core = exp(-length(sf) * 18.0);
        float spike = (exp(-abs(sf.x) * 42.0) * exp(-abs(sf.y) * 9.0) + exp(-abs(sf.y) * 42.0) * exp(-abs(sf.x) * 9.0)) * step(0.975, sr);
        col += mix(vec3(1.0), colStar, fract(sr * 17.0)) * (core + spike * 0.85) * tw;
      }

      // 3. Tilted swirling silver-gold accretion disk + gravitational lensing halo (Pin 1!)
      float ca = cos(-0.26), sa = sin(-0.26);
      vec2 rp = mat2(ca, -sa, sa, ca) * p;
      float diskR = length(vec2(rp.x * 0.52, rp.y * 2.55));
      float swirl = fbm(vec2(ang * 3.0 + t * 0.45, diskR * 12.0 - t * 0.35));
      float diskBand = exp(-abs(diskR - 0.21) * 26.0) * (0.55 + 0.65 * swirl);
      // Gravitational-lensed upper & lower photon arc around black hole
      float photonRing = exp(-abs(r - 0.165) * 42.0) * 1.15;
      float outerGlow = exp(-abs(r - 0.18) * 9.5) * 0.38;

      // Back accretion disk occluded behind event horizon
      float eventHorizon = smoothstep(0.158, 0.166, r);
      float frontDisk = smoothstep(-0.02, 0.03, rp.y);
      col *= eventHorizon;
      col += colRing * diskBand * mix(eventHorizon, 1.0, 1.0 - frontDisk) * 1.15;
      col += mix(colCrimson, colRing, 0.55) * outerGlow * eventHorizon;
      col += vec3(1.0, 0.96, 0.92) * photonRing * (0.75 + 0.25 * sin(ang * 2.0 + t));
      // Pure pitch-black singularity core
      col *= smoothstep(0.148, 0.160, r);

      // Click shockwave ring
      if (u_pulse > 0.001) {
        vec2 dp = (uv - u_pulsePos) * vec2(aspect, 1.0);
        float pr = (1.0 - u_pulse) * 0.95;
        float wave = exp(-abs(length(dp) - pr) * 42.0) * u_pulse;
        col += colStar * wave * 1.2;
      }

      return col;
    }

    void main() {
      vec2 uv = v_uv;
      float aspect = u_res.x / max(1.0, u_res.y);
      float t = u_time;

      vec2 center = u_gate > 0.5 ? vec2(0.5, 0.52) : vec2(0.54, 0.62);
      float waterLine = u_gate > 0.5 ? -1.0 : 0.24;

      vec3 col = vec3(0.0);

      if (uv.y >= waterLine) {
        col = renderSky(uv, aspect, center, t);

        // Towering jagged gothic cathedral cliffs on lower-left (Pin 1 silhouette!)
        if (u_gate < 0.5) {
          float lx = uv.x;
          float spire = 0.0;
          spire = max(spire, (0.34 - abs(lx - 0.05) * 4.2));
          spire = max(spire, (0.44 - abs(lx - 0.11) * 7.8));
          spire = max(spire, (0.37 - abs(lx - 0.17) * 6.4));
          spire = max(spire, (0.30 - abs(lx - 0.23) * 5.8));
          spire = max(spire, (0.21 - abs(lx - 0.29) * 4.5));
          // Fine craggy rock noise along silhouette edge
          float crag = (noise(vec2(lx * 48.0, 2.0)) - 0.5) * 0.025;
          float cliffH = waterLine + max(0.0, spire + crag) * step(lx, 0.36);
          if (uv.y < cliffH) {
            float edgeDist = cliffH - uv.y;
            float rim = exp(-edgeDist * 140.0);
            vec3 rockRim = u_mode > 1.5 ? vec3(0.85, 0.3, 1.0) : (u_mode > 0.5 ? vec3(0.95) : vec3(0.86, 0.24, 0.18));
            col = vec3(0.02, 0.015, 0.02) + rockRim * rim * 0.85;
          }
        }
      } else {
        // Calm rippled dark water reflecting inverted starlight & eclipse shimmer (Pin 1!)
        float depth = waterLine - uv.y;
        float ripple = sin(uv.y * 190.0 - t * 2.8 + noise(uv * 22.0) * 6.0) * 0.008 * (0.4 + depth * 4.0);
        vec2 refUv = vec2(uv.x + ripple, waterLine + depth * 1.45);
        vec3 refl = renderSky(refUv, aspect, center, t);
        float glint = smoothstep(0.75, 0.98, sin(uv.y * 260.0 - t * 3.5 + uv.x * 18.0) * 0.5 + 0.5);
        float horizonGlow = exp(-depth * 18.0);
        col = refl * (0.48 + 0.35 * glint) * (1.0 - depth * 2.2) + vec3(0.9, 0.78, 0.7) * horizonGlow * 0.16;
      }

      // Subtle fine engraved pixel-dither & CRT scanline texture
      float pxSize = u_res.x > 800.0 ? 2.0 : 1.5;
      float th = bayer4(gl_FragCoord.xy / pxSize);
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      if (u_mode > 0.5 && u_mode < 1.5) {
        // Strict 1-bit monochrome stippled mode (Pin 2!)
        float bit = step(th, pow(clamp(lum * 1.25, 0.0, 1.0), 0.95));
        col = vec3(bit * 0.95);
      } else {
        // Subtle stippled print grain + delicate CRT scanlines
        float grain = (th - 0.5) * 0.065;
        float scan = 0.94 + 0.06 * sin(gl_FragCoord.y * 2.1);
        col = clamp((col + grain) * scan, 0.0, 1.0);
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function mountEclipseGL(canvas, isGate) {
    if (!canvas) return null;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return null;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT_SRC));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG_ECLIPSE));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');
    const uPulse = gl.getUniformLocation(prog, 'u_pulse');
    const uPulsePos = gl.getUniformLocation(prog, 'u_pulsePos');
    const uMode = gl.getUniformLocation(prog, 'u_mode');
    const uGate = gl.getUniformLocation(prog, 'u_gate');

    const state = {
      mx: 0.5, my: 0.5, tmx: 0.5, tmy: 0.5,
      pulse: 0, px: 0.5, py: 0.5,
      active: true,
    };

    function resize() {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, smallScreen ? 1 : 1.35);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    return {
      state,
      resize,
      render(t) {
        if (!state.active) return;
        state.mx += (state.tmx - state.mx) * 0.06;
        state.my += (state.tmy - state.my) * 0.06;
        state.pulse = Math.max(0, state.pulse - 0.025);
        gl.useProgram(prog);
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uTime, reduceMotion ? 1.2 : t);
        gl.uniform2f(uMouse, state.mx, state.my);
        gl.uniform1f(uPulse, state.pulse);
        gl.uniform2f(uPulsePos, state.px, state.py);
        gl.uniform1f(uMode, REALM_ID[activeRealm] || 0);
        gl.uniform1f(uGate, isGate ? 1.0 : 0.0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
      triggerPulse(nx, ny) {
        state.pulse = 1.0;
        state.px = nx;
        state.py = 1.0 - ny;
      },
    };
  }

  /* ==================================================================
     2. WELCOME / LOADING GATE
     ================================================================== */
  const gate = $('#gate');
  const gateGL = mountEclipseGL($('#gate-gl'), true);
  const gateFill = $('#gate-fill');
  const gatePct = $('#gate-pct');
  const gateStep = $('#gate-step');
  const gateCoords = $('#gate-coords');
  const gateEnter = $('#gate-enter');
  let gateOpen = !!gate;

  function enterSite() {
    if (!gate || gate.classList.contains('is-gone')) return;
    gate.classList.add('is-gone');
    document.documentElement.classList.remove('is-locked');
    gateOpen = false;
    if (gateGL) gateGL.state.active = false;
    heroGL?.resize();
  }

  if (gate) {
    let pct = 0;
    const steps = [
      [0, 'CALIBRATING ECLIPSE SHADER'],
      [35, 'COMPILING 1-BIT STIPPLE MATRIX'],
      [70, 'LOCKING TELEMETRY VECTORS'],
      [100, 'SIGNAL LOCKED'],
    ];
    const iv = setInterval(() => {
      pct = Math.min(100, pct + (reduceMotion ? 50 : 12));
      if (gateFill) gateFill.style.width = `${pct}%`;
      if (gatePct) gatePct.textContent = `${String(pct).padStart(3, '0')}%`;
      const s = [...steps].reverse().find(([at]) => pct >= at);
      if (gateStep && s) gateStep.textContent = s[1];
      if (pct >= 100) {
        clearInterval(iv);
        if (gateEnter) {
          gateEnter.disabled = false;
          gateEnter.textContent = 'ENTER CHRONICLE →';
        }
      }
    }, 85);

    gate.addEventListener('pointermove', (e) => {
      if (!gateGL) return;
      gateGL.state.tmx = e.clientX / window.innerWidth;
      gateGL.state.tmy = e.clientY / window.innerHeight;
      if (gateCoords) gateCoords.textContent = `X:${Math.round(e.clientX)} Y:${Math.round(e.clientY)}`;
    }, { passive: true });
    gate.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      gateGL?.triggerPulse(e.clientX / window.innerWidth, e.clientY / window.innerHeight);
    });

    const t0 = performance.now();
    (function gateLoop(now) {
      if (!gateOpen) return;
      requestAnimationFrame(gateLoop);
      gateGL?.render((now - t0) * 0.001);
    })(t0);
  }
  gateEnter?.addEventListener('click', enterSite);
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && gateOpen) enterSite(); });
  $('#replay-gate')?.addEventListener('click', () => {
    if (!gate) return;
    gate.classList.remove('is-gone');
    document.documentElement.classList.add('is-locked');
    gateOpen = true;
    if (gateGL) {
      gateGL.state.active = true;
      gateGL.resize();
      const t0 = performance.now();
      (function loop(now) {
        if (!gateOpen) return;
        requestAnimationFrame(loop);
        gateGL.render((now - t0) * 0.001);
      })(t0);
    }
  });

  /* ==================================================================
     3. HERO GLSL ECLIPSE + PARAMETRIC HOLOGRAPHIC BUTTERFLY & CV HUD
     ================================================================== */
  const heroGL = mountEclipseGL($('#hero-gl'), false);
  const hudCanvas = $('#hero-hud-canvas');
  const heroCoordsEl = $('#hero-coords');

  // Precompute Temple Fay's famous mathematical Butterfly Curve (220 smooth points!)
  const BFLY_PTS = [];
  for (let i = 0; i <= 220; i++) {
    const th = (i / 220) * Math.PI * 2;
    const rad = Math.exp(Math.cos(th)) - 2 * Math.cos(4 * th) - Math.pow(Math.sin(th / 12), 5);
    // Rotate so wings spread horizontally along X and body aligns along Y
    BFLY_PTS.push({ x: Math.sin(th) * rad, y: -Math.cos(th) * rad });
  }

  if (hudCanvas) {
    const hctx = hudCanvas.getContext('2d');
    let HW = 0, HH = 0;
    function resizeHud() {
      const r = hudCanvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      HW = r.width;
      HH = r.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      hudCanvas.width = Math.round(HW * dpr);
      hudCanvas.height = Math.round(HH * dpr);
      hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeHud();
    window.addEventListener('resize', resizeHud, { passive: true });

    const bfly = { x: 0, y: 0, tx: 0, ty: 0, trail: [], ready: false };
    const sparks = [];
    let pointer = { x: 0, y: 0, on: false };

    hudCanvas.addEventListener('pointermove', (e) => {
      const r = hudCanvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.on = true;
      if (heroGL) {
        heroGL.state.tmx = pointer.x / Math.max(1, r.width);
        heroGL.state.tmy = pointer.y / Math.max(1, r.height);
      }
    }, { passive: true });
    hudCanvas.addEventListener('pointerleave', () => { pointer.on = false; });
    hudCanvas.addEventListener('pointerdown', (e) => {
      const r = hudCanvas.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      heroGL?.triggerPulse(px / Math.max(1, r.width), py / Math.max(1, r.height));
      bfly.tx = px;
      bfly.ty = py;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + Math.random() * 0.4;
        const sp = 1.4 + Math.random() * 3.4;
        sparks.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 });
      }
    });

    let heroInView = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        heroInView = entries[0].isIntersecting;
      }, { threshold: 0.02 }).observe(hudCanvas);
    }

    const startT = performance.now();
    let lastDraw = 0;

    function drawHeroFrame(now) {
      requestAnimationFrame(drawHeroFrame);
      if (!heroInView || document.hidden || isScrolling || gateOpen) return;
      if (now - lastDraw < (smallScreen ? 36 : 22)) return;
      lastDraw = now;
      const t = (now - startT) * 0.001;

      heroGL?.render(t);
      if (!HW || !HH) return;
      hctx.clearRect(0, 0, HW, HH);

      if (!bfly.ready) {
        bfly.x = HW * 0.68;
        bfly.y = HH * 0.34;
        bfly.ready = true;
      }
      if (!pointer.on) {
        bfly.tx = HW * 0.64 + Math.sin(t * 0.55) * (HW * 0.16);
        bfly.ty = HH * 0.34 + Math.cos(t * 0.82) * (HH * 0.13);
      } else {
        bfly.tx = pointer.x;
        bfly.ty = pointer.y;
      }
      bfly.x += (bfly.tx - bfly.x) * 0.06;
      bfly.y += (bfly.ty - bfly.y) * 0.06;
      bfly.trail.push({ x: bfly.x, y: bfly.y });
      if (bfly.trail.length > 42) bfly.trail.shift();

      // 1. Pin 3 Dashed White Curved Flight Vector
      hctx.save();
      hctx.strokeStyle = 'rgba(242, 242, 242, 0.38)';
      hctx.lineWidth = 1;
      hctx.setLineDash([4, 5]);
      hctx.beginPath();
      bfly.trail.forEach((pt, i) => (i === 0 ? hctx.moveTo(pt.x, pt.y) : hctx.lineTo(pt.x, pt.y)));
      hctx.stroke();
      hctx.restore();

      // 2. Pin 3 Parametric Holographic Butterfly with Multi-Layer Phosphor Bloom
      const flap = 0.28 + 0.72 * Math.abs(Math.sin(t * 4.4));
      const scale = Math.min(HW, HH) * (smallScreen ? 0.036 : 0.028);
      const tiltAngle = Math.sin(t * 0.9) * 0.24 - 0.12;
      const hue = activeRealm === 'mono'
        ? null
        : (188 + Math.sin(t * 0.45) * 125 + 360) % 360; // electric cyan <-> cobalt <-> neon magenta!

      const wingOuter = hue === null ? 'rgba(242,242,242,0.55)' : `hsla(${hue}, 100%, 62%, 0.45)`;
      const wingMid   = hue === null ? 'rgba(255,255,255,0.85)' : `hsla(${(hue + 24) % 360}, 100%, 74%, 0.85)`;
      const wingHalo  = hue === null ? 'rgba(255,255,255,0.18)' : `hsla(${(hue - 20 + 360) % 360}, 100%, 56%, 0.18)`;

      hctx.save();
      hctx.translate(bfly.x, bfly.y);
      hctx.rotate(tiltAngle);
      hctx.globalCompositeOperation = 'lighter';

      // Soft outer bloom halo
      const haloGrad = hctx.createRadialGradient(0, 0, 2, 0, 0, scale * 5.2);
      haloGrad.addColorStop(0, wingMid);
      haloGrad.addColorStop(0.45, wingHalo);
      haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
      hctx.fillStyle = haloGrad;
      hctx.beginPath();
      hctx.arc(0, 0, scale * 5.2, 0, Math.PI * 2);
      hctx.fill();

      // 3 layered translucent wing passes (chromatic offset for Pin 3 CRT aberration!)
      const passes = [
        { ox: -2.2, oy: 0, fill: wingOuter, lw: 2.2 },
        { ox: 2.2, oy: 0.6, fill: wingHalo, lw: 1.6 },
        { ox: 0, oy: 0, fill: wingMid, lw: 1.2 },
      ];
      for (const ps of passes) {
        hctx.beginPath();
        BFLY_PTS.forEach((pt, idx) => {
          const wx = pt.x * scale * flap + ps.ox;
          const wy = pt.y * scale + ps.oy;
          if (idx === 0) hctx.moveTo(wx, wy); else hctx.lineTo(wx, wy);
        });
        hctx.closePath();
        hctx.fillStyle = ps.fill;
        hctx.fill();
        hctx.strokeStyle = 'rgba(255,255,255,0.75)';
        hctx.lineWidth = ps.lw;
        hctx.stroke();
      }
      // White-hot thorax bloom core
      hctx.fillStyle = '#ffffff';
      hctx.beginPath();
      hctx.ellipse(0, 0, 2.2, scale * 1.15, 0, 0, Math.PI * 2);
      hctx.fill();
      hctx.restore();

      // 3. Pin 3 Crisp 1px Red Computer-Vision Tracking Rectangles + Green Dots + Coordinates!
      const redCol = activeRealm === 'mono' ? '#f2f2f2' : (activeRealm === 'phosphor' ? '#ff3cac' : '#e11d48');
      const grnCol = activeRealm === 'mono' ? '#ffffff' : '#22c55e';
      const bw = Math.max(36, scale * 6.8 * flap);
      const bh = scale * 5.6;

      const boxes = [
        { x: bfly.x - bw * 0.5, y: bfly.y - bh * 0.5, w: bw, h: bh, label: `x: ${Math.round(bfly.x)}  y: ${Math.round(bfly.y)}` },
        { x: bfly.x + bw * 0.22, y: bfly.y - bh * 0.54, w: 30, h: 24, label: `x: ${Math.round(bfly.x + bw * 0.35)}  y: ${Math.round(bfly.y - bh * 0.42)}` },
        { x: bfly.x - bw * 0.56, y: bfly.y + bh * 0.14, w: 26, h: 22, label: `x: ${Math.round(bfly.x - bw * 0.44)}  y: ${Math.round(bfly.y + bh * 0.26)}` },
      ];

      hctx.font = '10px "JetBrains Mono", monospace';
      hctx.textBaseline = 'bottom';
      boxes.forEach((b, i) => {
        hctx.strokeStyle = redCol;
        hctx.lineWidth = 1;
        hctx.strokeRect(Math.round(b.x) + 0.5, Math.round(b.y) + 0.5, Math.round(b.w), Math.round(b.h));
        // Tiny green center anchor dot
        hctx.fillStyle = grnCol;
        hctx.fillRect(Math.round(b.x + b.w * 0.5) - 1.5, Math.round(b.y + b.h * 0.5) - 1.5, 3, 3);
        // Clean telemetry coordinate label
        if (!smallScreen || i === 0) {
          hctx.fillStyle = 'rgba(242, 242, 242, 0.82)';
          hctx.fillText(b.label, Math.round(b.x), Math.round(b.y) - 4);
        }
      });

      // Click starlight sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx; s.y += s.vy; s.vx *= 0.96; s.vy *= 0.96; s.life -= 0.032;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        hctx.fillStyle = `rgba(255,255,255,${s.life.toFixed(2)})`;
        hctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
      }

      if (heroCoordsEl) {
        heroCoordsEl.textContent = `X: ${Math.round(bfly.x)}  Y: ${Math.round(bfly.y)}`;
      }
    }
    requestAnimationFrame(drawHeroFrame);
  }

  /* ==================================================================
     4. INTERACTIVE 1-BIT STIPPLE <-> PHOSPHOR CRT PORTRAIT (Pin 2 + 4)
     ================================================================== */
  const pCanvas = $('#portrait-canvas');
  const pCoords = $('#portrait-coords');
  const pModeBtns = $$('[data-p-mode]');
  if (pCanvas) {
    const pctx = pCanvas.getContext('2d');
    const PW = 540, PH = 720;
    pCanvas.width = PW;
    pCanvas.height = PH;

    const img1Bit = new Image();
    const imgPhos = new Image();
    let loaded = 0;
    const onImgLoad = () => {
      loaded += 1;
      if (loaded >= 2) {
        pctx.drawImage(img1Bit, 0, 0, PW, PH);
        pLast = 0;
      }
    };
    img1Bit.onload = onImgLoad;
    imgPhos.onload = onImgLoad;
    img1Bit.src = 'assets/alfan-1bit.webp';
    imgPhos.src = 'assets/alfan-phosphor.webp';

    let pMode = 'scan'; // 'scan' | '1bit' | 'phosphor'
    let px = PW * 0.5, py = PH * 0.42, pHover = false;
    let pInView = false;

    pModeBtns.forEach((b) => {
      b.addEventListener('click', () => {
        pMode = b.dataset.pMode;
        pModeBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      });
    });

    pCanvas.addEventListener('pointermove', (e) => {
      const r = pCanvas.getBoundingClientRect();
      px = ((e.clientX - r.left) / r.width) * PW;
      py = ((e.clientY - r.top) / r.height) * PH;
      pHover = true;
      if (pCoords) pCoords.textContent = `X:${Math.round(px)} Y:${Math.round(py)}`;
    }, { passive: true });
    pCanvas.addEventListener('pointerleave', () => { pHover = false; });
    pCanvas.addEventListener('click', () => {
      const order = ['scan', 'phosphor', '1bit'];
      pMode = order[(order.indexOf(pMode) + 1) % order.length];
      pModeBtns.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.pMode === pMode)));
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        pInView = entries[0].isIntersecting;
      }, { threshold: 0.05 }).observe(pCanvas);
    }

    let pt = 0, pLast = 0;
    function drawPortrait(now) {
      requestAnimationFrame(drawPortrait);
      if (loaded < 2) return;
      if (!pInView && now > 0) return;
      if (document.hidden || isScrolling) return;
      if (now - pLast < 48) return;
      pLast = now;
      pt += reduceMotion ? 0 : 0.06;

      pctx.clearRect(0, 0, PW, PH);

      if (pMode === '1bit') {
        pctx.drawImage(img1Bit, 0, 0, PW, PH);
        return;
      }
      if (pMode === 'phosphor') {
        pctx.drawImage(imgPhos, 0, 0, PW, PH);
        // Subtle haunted CRT horizontal scanline jitter slice (Pin 4!)
        const sy = Math.floor((pt * 110) % PH);
        const shift = Math.round(Math.sin(pt * 7) * 5);
        pctx.drawImage(imgPhos, 0, sy, PW, 18, shift, sy, PW, 18);
        return;
      }

      // Default 'scan' mode: 1-bit stippled base + moving Pin 3/4 CRT Phosphor Scanner Box!
      pctx.drawImage(img1Bit, 0, 0, PW, PH);
      const cx = pHover ? px : PW * 0.5 + Math.sin(pt * 0.8) * 95;
      const cy = pHover ? py : PH * 0.42 + Math.cos(pt * 0.65) * 110;
      const sw = 210, sh = 170;
      const sx = Math.max(8, Math.min(PW - sw - 8, Math.round(cx - sw * 0.5)));
      const sy = Math.max(8, Math.min(PH - sh - 8, Math.round(cy - sh * 0.5)));

      // Draw Phosphor CRT slice inside scanner rectangle with micro horizontal shimmer
      const jit = Math.round(Math.sin(pt * 11) * 2);
      pctx.save();
      pctx.beginPath();
      pctx.rect(sx, sy, sw, sh);
      pctx.clip();
      pctx.drawImage(imgPhos, jit, 0, PW, PH);
      pctx.restore();

      // 1px Red CV tracking rectangle + green center pixel + coordinate readout
      pctx.strokeStyle = activeRealm === 'mono' ? '#f2f2f2' : '#e11d48';
      pctx.lineWidth = 1.5;
      pctx.strokeRect(sx + 0.5, sy + 0.5, sw, sh);
      pctx.fillStyle = '#22c55e';
      pctx.fillRect(Math.round(sx + sw * 0.5) - 2, Math.round(sy + sh * 0.5) - 2, 4, 4);
      pctx.fillStyle = 'rgba(0,0,0,0.82)';
      pctx.fillRect(sx, sy - 20, 126, 19);
      pctx.fillStyle = '#f2f2f2';
      pctx.font = '11px "JetBrains Mono", monospace';
      pctx.fillText(`PHOSPHOR // ${Math.round(cx)},${Math.round(cy)}`, sx + 6, sy - 7);
    }
    requestAnimationFrame(drawPortrait);
  }

  /* ==================================================================
     5. EDITORIAL JOURNAL READER DRAWER, SPECTRUM, FILTERS & LIGHTBOX
     ================================================================== */
  const ARTICLES = {
    origin: {
      meta: 'FIELD NOTE 01 // ORIGIN · 2021–2026',
      title: 'From the Coffee Bar to the Code Editor',
      html: `
        <p>Before writing production software, I spent nearly two years behind the counter at <strong>Garasi Kopi</strong> and <strong>Coffeeshop AADK</strong> — calibrating espresso, monitoring raw-material stock, serving customers during peak hours, and balancing daily cashier logs.</p>
        <blockquote>"Technology should make the next step feel obvious."</blockquote>
        <p>Working hospitality taught me to look past surface-level aesthetics. When a small business is busy, nobody has patience for cluttered menus or ambiguous buttons. Every interface I build today starts from the real human workflow on both sides of the counter.</p>
      `,
    },
    shipping: {
      meta: 'FIELD NOTE 02 // PRODUCT ENGINEERING · 2025–2026',
      title: 'Why Owners Shouldn’t Enter Income by Hand',
      html: `
        <p>Across three client builds — <strong>Bengkel Gamer</strong>, <strong>Getuk Gondok Hj. Sri Rahayu</strong>, and <strong>Risol Primadona</strong> — the hardest problem was never writing CSS. It was unifying scattered WhatsApp orders, handwritten stock books, and end-of-day cash tallies into one calm system.</p>
        <p>For Bengkel Gamer, I architected a relational database covering repairs, gear retail, live inventory value, cash flow, and staff payroll with one-click Excel recaps. For Getuk Gondok, I built a fast 8-category catalog with automatic cart calculation and pickup selection.</p>
        <blockquote>"The best compliment wasn't about colors — it was hearing clients say they no longer calculate daily income by hand."</blockquote>
      `,
    },
    bappeda: {
      meta: 'FIELD NOTE 03 // PUBLIC SECTOR · AUG–SEP 2026',
      title: '60 Days Inside Regional Innovation at Bappeda Sleman',
      html: `
        <p>During my two-month internship at <strong>Badan Perencanaan Pembangunan Daerah (Bappeda) Kabupaten Sleman</strong>, I worked inside the Research &amp; Regional Innovation division turning community programs into public-facing stories and structured documentation.</p>
        <p>In eight weeks I produced and edited <strong>22+ innovation videos</strong> (spanning puskesmas healthcare outreach, smart education, and assistive mobility), designed <strong>9 visual banners</strong> for Lomba Kreanova Sembada 2026, and helped compile <strong>4 RKA-SKPD 2026 budget recaps</strong> totaling Rp 81,03 million.</p>
      `,
    },
    ai: {
      meta: 'FIELD NOTE 04 // APPLIED AI · 2025–2026',
      title: 'Audit the Data Before Trusting 96.9% Accuracy',
      html: `
        <p>In my undergraduate thesis classifying 6,000 BRISC2025 brain-tumour MRI scans with <strong>EdgeNeXt (PyTorch)</strong>, reaching <strong>96.9% accuracy, 97.1% macro F1, and 0.998 ROC-AUC</strong> only became trustworthy after SHA-256 hashing every file to prove zero train/test leakage.</p>
        <p>Equally valuable was my 20-class <strong>Batik CNN</strong> experiment: seeing ~83% training accuracy diverge from 15.50% test accuracy forced me to study confusion matrices, class balance, and domain generalization honestly instead of cherry-picking metrics.</p>
      `,
    },
  };

  const readerOverlay = $('#reader-overlay');
  const readerMeta = $('#reader-meta');
  const readerTitle = $('#reader-title');
  const readerBody = $('#reader-body');

  function openArticle(key) {
    const a = ARTICLES[key];
    if (!a || !readerOverlay) return;
    readerMeta.textContent = a.meta;
    readerTitle.textContent = a.title;
    readerBody.innerHTML = a.html;
    readerOverlay.classList.add('is-open');
    readerOverlay.setAttribute('aria-hidden', 'false');
  }
  function closeArticle() {
    readerOverlay?.classList.remove('is-open');
    readerOverlay?.setAttribute('aria-hidden', 'true');
  }
  $$('[data-open-article]').forEach((btn) => btn.addEventListener('click', () => openArticle(btn.dataset.openArticle)));
  $('#reader-close')?.addEventListener('click', closeArticle);
  readerOverlay?.addEventListener('click', (e) => { if (e.target === readerOverlay) closeArticle(); });

  // Spectrum Switcher
  $$('[data-set-realm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeRealm = btn.dataset.setRealm;
      document.documentElement.dataset.realm = activeRealm;
      $$('[data-set-realm]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    });
  });

  // Mobile Menu
  const menuBtn = $('#menu-btn');
  const navLinks = $('#nav-links');
  const setMenu = (open) => {
    navLinks?.classList.toggle('is-open', open);
    menuBtn?.setAttribute('aria-expanded', String(open));
    if (menuBtn) menuBtn.textContent = open ? '×' : '≡';
  };
  menuBtn?.addEventListener('click', () => setMenu(!navLinks.classList.contains('is-open')));
  $$('a', navLinks).forEach((a) => a.addEventListener('click', () => setMenu(false)));

  // GitHub Archive Filter Tabs
  const ghBtns = $$('[data-gh-filter]');
  const ghRows = $$('[data-gh-cat]');
  ghBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.ghFilter;
      ghBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      ghRows.forEach((row) => { row.hidden = cat !== 'all' && row.dataset.ghCat !== cat; });
    });
  });

  // Active Navbar Section Spy
  const navSectionLinks = $$('#nav-links a[href^="#"]');
  if ('IntersectionObserver' in window && navSectionLinks.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const href = `#${entry.target.id}`;
          navSectionLinks.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === href));
        }
      });
    }, { rootMargin: '-32% 0px -58% 0px' });
    $$('main section[id]').forEach((sec) => spy.observe(sec));
  }

  // Internship Filter Tabs
  const tabBtns = $$('[data-tab]');
  const tabBlocks = $$('[data-block]');
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.tab;
      tabBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      tabBlocks.forEach((blk) => { blk.hidden = k !== 'all' && blk.dataset.block !== k; });
    });
  });

  // Click-to-Play Local MP4 & YouTube Facades
  $$('[data-mp4]').forEach((el) => {
    el.addEventListener('click', () => {
      if (el.classList.contains('is-playing')) return;
      $$('video').forEach((v) => v.pause());
      const v = document.createElement('video');
      v.controls = true; v.playsInline = true; v.autoplay = true;
      if (el.dataset.poster) v.poster = el.dataset.poster;
      const s = document.createElement('source');
      s.src = el.dataset.mp4; s.type = 'video/mp4';
      v.appendChild(s);
      el.classList.add('is-playing');
      el.innerHTML = '';
      el.appendChild(v);
      v.play().catch(() => {});
    });
  });
  $$('[data-yt]').forEach((el) => {
    el.addEventListener('click', () => {
      if (el.classList.contains('is-playing')) return;
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(el.dataset.yt)}?autoplay=1&rel=0`;
      f.title = el.dataset.title || 'YouTube presentation';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      f.allowFullscreen = true;
      el.classList.add('is-playing');
      el.innerHTML = '';
      el.appendChild(f);
    });
  });

  // Lightbox Modal
  const GALLERIES = {
    bengkel: {
      title: 'Bengkel Gamer — Full-Stack Architecture',
      items: [
        { src: 'Gambar/Screenshot 2026-07-31 215621.png', cap: '01 / Owner dashboard — live cash flow, stock alerts & auto recaps' },
        { src: 'Gambar/Screenshot 2026-07-31 215536.png', cap: '02 / Passwordless email-link owner sign-in' },
        { src: 'Gambar/Screenshot 2026-07-31 215703.png', cap: '03 / Real-time stock & inventory valuation' },
        { src: 'Gambar/Screenshot 2026-07-31 215719.png', cap: '04 / Income, expense & transaction ledger' },
        { src: 'Gambar/Screenshot 2026-07-31 215747.png', cap: '05 / Staff payroll tracking & payment logs' },
      ],
    },
    getuk: {
      title: 'Getuk Gondok Hj. Sri Rahayu — E-Commerce',
      items: [
        { src: 'Gambar2/2026-05-20.png', cap: '01 / Landing page & transparent price list' },
        { src: 'Gambar2/2026-05-20 (5).png', cap: '02 / Live search & 8-category catalog filter' },
        { src: 'Gambar2/WhatsApp Image 2026-11-12 at 14.50.29.jpeg', cap: '03 / Cart summary, auto total & pickup choice' },
        { src: 'Gambar2/WhatsApp Image 2026-11-12 at 14.50.33.jpeg', cap: '04 / Interactive FAQ, hours & WhatsApp ordering' },
      ],
    },
    risol: {
      title: 'Risol Primadona — Live Demo Video',
      items: [
        { type: 'video', src: 'assets/web-risol-primadona.mp4', poster: 'risol-primadona.jpeg', cap: '01 / Live demo walkthrough — sales website & ordering flow' },
        { src: 'risol-primadona.jpeg', cap: '02 / Risol Primadona original brand mark' },
      ],
    },
    banners: {
      title: 'Bappeda Sleman — Kreanova & Official Banners',
      items: [
        { src: 'internship/banners/banner-kreanova-sembada.webp', cap: '01 / Lomba Kreanova Sembada 2026 — Futuristic Edition' },
        { src: 'internship/banners/banner-kreanova-2026-natural.webp', cap: '02 / Lomba Kreanova Sembada 2026 — Natural Botanical' },
        { src: 'internship/banners/banner-seleksi-2026-natural.webp', cap: '03 / Pengumuman Seleksi Administrasi 2026 — Natural' },
        { src: 'internship/banners/pengumuman-seleksi-1.webp', cap: '04 / Pengumuman Seleksi Administrasi — Concept 01' },
        { src: 'internship/banners/pengumuman-seleksi-2.webp', cap: '05 / Pengumuman Seleksi Administrasi — Concept 02' },
        { src: 'internship/banners/banner-kreanova-2025.webp', cap: '06 / Lomba Kreanova Sembada 2025' },
        { src: 'internship/banners/banner-seleksi-admin.webp', cap: '07 / Pengumuman Seleksi Administrasi — Header' },
        { src: 'internship/banners/icon-seleksi-2026-natural.webp', cap: '08 / Icon Seleksi Administrasi 2026 — Natural' },
        { src: 'internship/banners/icon-seleksi-admin.webp', cap: '09 / Icon Pengumuman Seleksi Administrasi' },
      ],
    },
    certs: {
      title: 'Verified Credentials & Certificates',
      items: [
        { src: 'sertifikat-magang-bappeda-sleman.jpg', cap: '01 / Bappeda Kabupaten Sleman Internship (BSrE BSSN)' },
        { src: 'certificates/hacktiv8-technical-workshop-2025.webp', cap: '02 / Hacktiv8 Technical Workshop & Digital Marketing' },
        { src: 'certificates/dicoding-devcoach-197-back-end-python.webp', cap: '03 / Dicoding DevCoach 197: Back-End Python' },
        { src: 'certificates/stei-itb-humanizing-ai-2025.webp', cap: '04 / STEI ITB — Humanizing Artificial Intelligence' },
        { src: 'certificates/kominfo-literasi-digital-2023.webp', cap: '05 / Kominfo — Literasi Digital Perguruan Tinggi' },
        { src: 'certificates/amikom-show-your-creative-innovation.webp', cap: '06 / AMIKOM — Show Your Creative Innovation (Sangat Baik)' },
      ],
    },
  };

  const lbOverlay = $('#lightbox-overlay');
  const lbTitle = $('#lb-title');
  const lbImg = $('#lb-img');
  const lbVid = $('#lb-vid');
  const lbCap = $('#lb-cap');
  const lbPos = $('#lb-pos');
  let curG = null, curI = 0;

  function showSlide() {
    if (!curG) return;
    curI = (curI + curG.items.length) % curG.items.length;
    const it = curG.items[curI];
    lbCap.textContent = it.cap;
    lbPos.textContent = `${String(curI + 1).padStart(2, '0')} / ${String(curG.items.length).padStart(2, '0')}`;
    if (it.type === 'video') {
      lbImg.hidden = true; lbVid.hidden = false;
      lbVid.src = encodeURI(it.src);
      if (it.poster) lbVid.poster = encodeURI(it.poster);
    } else {
      lbVid.pause(); lbVid.hidden = true; lbImg.hidden = false;
      lbImg.src = encodeURI(it.src); lbImg.alt = it.cap;
    }
  }
  function openGal(key, idx = 0) {
    if (!GALLERIES[key]) return;
    curG = GALLERIES[key]; curI = idx;
    lbTitle.textContent = curG.title;
    showSlide();
    lbOverlay.classList.add('is-open');
    lbOverlay.setAttribute('aria-hidden', 'false');
  }
  function closeGal() {
    lbVid?.pause();
    lbOverlay?.classList.remove('is-open');
    lbOverlay?.setAttribute('aria-hidden', 'true');
  }

  $$('[data-gal]').forEach((el) => el.addEventListener('click', () => openGal(el.dataset.gal, Number(el.dataset.idx || 0))));
  $('#lb-close')?.addEventListener('click', closeGal);
  $('#lb-prev')?.addEventListener('click', () => { curI -= 1; showSlide(); });
  $('#lb-next')?.addEventListener('click', () => { curI += 1; showSlide(); });
  lbOverlay?.addEventListener('click', (e) => { if (e.target === lbOverlay) closeGal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeArticle(); closeGal(); }
    if (lbOverlay?.classList.contains('is-open')) {
      if (e.key === 'ArrowRight') { curI += 1; showSlide(); }
      if (e.key === 'ArrowLeft') { curI -= 1; showSlide(); }
    }
  });

  // Copy email
  const toast = $('#toast');
  let tTimer = 0;
  $('#copy-email')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('alfanhanifff@gmail.com');
      toast.textContent = 'COPIED — alfanhanifff@gmail.com';
      toast.classList.add('is-visible');
      clearTimeout(tTimer);
      tTimer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
    } catch { window.location.href = 'mailto:alfanhanifff@gmail.com'; }
  });
})();
