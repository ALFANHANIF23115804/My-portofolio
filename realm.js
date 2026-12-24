/* ==================================================================
   ALFAN HANIF — DARKNESS THEME ENGINE (realm.js v5)
   1. WebGL GLSL Cosmic Eclipse Shader + Welcome Theme Gate (Darkness / Classic)
   2. Temple Fay Parametric Holographic Butterfly + 1px Red CV HUD
   3. Interactive 1-Bit Stipple <-> RGB CRT Phosphor Portrait Scanner
   4. Complete Classic-Synced Modals (Projects, Certificates, Languages,
      Bappeda Banners, CV Viewer) + Exposes window.openModal for game.js!
   5. Filter Tabs (Selected Work, GitHub Repos, Internship, Certificates),
      Click-to-Play Videos/YouTube, Active Navbar Scroll-Spy
   ================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = (n) => String(n).padStart(2, '0');
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smallScreen = window.matchMedia && window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;

  let activeRealm = document.documentElement.dataset.realm || 'crimson';
  const REALM_ID = { crimson: 0, mono: 1, phosphor: 2 };
  $$('[data-set-realm]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setRealm === activeRealm)));

  let isScrolling = false;
  let scrollTimer = 0;
  window.addEventListener('scroll', () => {
    isScrolling = true;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => { isScrolling = false; }, 140);
  }, { passive: true });

  /* ==================================================================
     1. SHARED WEBGL GLSL COSMIC ECLIPSE SHADER FACTORY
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
    uniform float u_mode;
    uniform float u_gate;
    uniform float u_lite;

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
        if (u_lite > 0.5 && i >= 3) break;
        v += amp * noise(p);
        p = rot * p * 2.04;
        amp *= 0.5;
      }
      return v;
    }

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

      vec2 cuv = vec2(uv.x * aspect, uv.y);
      vec2 q = vec2(fbm(cuv * 2.6 + vec2(t * 0.04, -t * 0.02)), fbm(cuv * 2.6 + vec2(4.1, 1.7) - t * 0.03));
      float cloud = fbm(cuv * 2.9 + q * 1.45);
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

      float ca = cos(-0.26), sa = sin(-0.26);
      vec2 rp = mat2(ca, -sa, sa, ca) * p;
      float diskR = length(vec2(rp.x * 0.52, rp.y * 2.55));
      float swirl = fbm(vec2(ang * 3.0 + t * 0.45, diskR * 12.0 - t * 0.35));
      float diskBand = exp(-abs(diskR - 0.21) * 26.0) * (0.55 + 0.65 * swirl);
      float photonRing = exp(-abs(r - 0.165) * 42.0) * 1.15;
      float outerGlow = exp(-abs(r - 0.18) * 9.5) * 0.38;

      float eventHorizon = smoothstep(0.158, 0.166, r);
      float frontDisk = smoothstep(-0.02, 0.03, rp.y);
      col *= eventHorizon;
      col += colRing * diskBand * mix(eventHorizon, 1.0, 1.0 - frontDisk) * 1.15;
      col += mix(colCrimson, colRing, 0.55) * outerGlow * eventHorizon;
      col += vec3(1.0, 0.96, 0.92) * photonRing * (0.75 + 0.25 * sin(ang * 2.0 + t));
      col *= smoothstep(0.148, 0.160, r);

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
        if (u_gate < 0.5) {
          float lx = uv.x;
          float spire = 0.0;
          spire = max(spire, (0.34 - abs(lx - 0.05) * 4.2));
          spire = max(spire, (0.44 - abs(lx - 0.11) * 7.8));
          spire = max(spire, (0.37 - abs(lx - 0.17) * 6.4));
          spire = max(spire, (0.30 - abs(lx - 0.23) * 5.8));
          spire = max(spire, (0.21 - abs(lx - 0.29) * 4.5));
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
        float depth = waterLine - uv.y;
        float horizonGlow = exp(-depth * 18.0);
        if (u_lite > 0.5) {
          // Fast single-pass mobile water shimmer (cuts GPU fragment cost by ~50% on phones!)
          float ripple = sin(uv.y * 160.0 - t * 2.4 + uv.x * 14.0) * 0.5 + 0.5;
          vec3 waterTone = u_mode > 1.5 ? vec3(0.45, 0.25, 0.72) : (u_mode > 0.5 ? vec3(0.42) : vec3(0.56, 0.14, 0.12));
          col = waterTone * (0.14 + 0.26 * ripple) * (1.0 - depth * 2.8) + vec3(0.85, 0.72, 0.66) * horizonGlow * 0.22;
        } else {
          float ripple = sin(uv.y * 190.0 - t * 2.8 + noise(uv * 22.0) * 6.0) * 0.008 * (0.4 + depth * 4.0);
          vec2 refUv = vec2(uv.x + ripple, waterLine + depth * 1.45);
          vec3 refl = renderSky(refUv, aspect, center, t);
          float glint = smoothstep(0.75, 0.98, sin(uv.y * 260.0 - t * 3.5 + uv.x * 18.0) * 0.5 + 0.5);
          col = refl * (0.48 + 0.35 * glint) * (1.0 - depth * 2.2) + vec3(0.9, 0.78, 0.7) * horizonGlow * 0.16;
        }
      }

      float pxSize = u_res.x > 800.0 ? 2.0 : 1.5;
      float th = bayer4(gl_FragCoord.xy / pxSize);
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      if (u_mode > 0.5 && u_mode < 1.5) {
        float bit = step(th, pow(clamp(lum * 1.25, 0.0, 1.0), 0.95));
        col = vec3(bit * 0.95);
      } else {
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
    const uLite = gl.getUniformLocation(prog, 'u_lite');
    const isLite = smallScreen || document.documentElement.classList.contains('lite');

    const state = { mx: 0.5, my: 0.5, tmx: 0.5, tmy: 0.5, pulse: 0, px: 0.5, py: 0.5, active: true };
    function resize() {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = isLite ? 0.55 : Math.min(window.devicePixelRatio || 1, 1.15);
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
        gl.uniform1f(uLite, isLite ? 1.0 : 0.0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
      triggerPulse(nx, ny) { state.pulse = 1.0; state.px = nx; state.py = 1.0 - ny; },
    };
  }

  /* ==================================================================
     1B. DARKNESS AUDIO ENGINE: "ECLIPSE NOCTURNE" OST + WEB AUDIO SFX
     ================================================================== */
  const AUDIO_KEYS = { muted: 'alfan-dark-muted', sfx: 'alfan-dark-sfx' };
  const storeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const storeSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

  let sfxEnabled = storeGet(AUDIO_KEYS.sfx) !== '0';
  let audioCtx = null;
  function getCtx() {
    if (!sfxEnabled) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  const darkSFX = {
    click() {
      const ac = getCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1080, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.032);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.038);
    },
    spark() {
      const ac = getCtx();
      if (!ac) return;
      const now = ac.currentTime;
      [587.33, 880, 1174.66].forEach((freq, i) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.025);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.015, now + 0.45);
        gain.gain.setValueAtTime(0.0001, now + i * 0.025);
        gain.gain.linearRampToValueAtTime(0.045 / (i + 1), now + i * 0.025 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
        osc.connect(gain).connect(ac.destination);
        osc.start(now + i * 0.025);
        osc.stop(now + 0.55);
      });
    },
    enter() {
      const ac = getCtx();
      if (!ac) return;
      const now = ac.currentTime;
      // Deep gothic sub swell + D-minor crystalline chord bloom
      const sub = ac.createOscillator();
      const subGain = ac.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(110, now);
      sub.frequency.exponentialRampToValueAtTime(36.71, now + 0.95);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.16, now + 0.08);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      sub.connect(subGain).connect(ac.destination);
      sub.start(now); sub.stop(now + 1.15);

      [293.66, 440.0, 523.25, 659.25].forEach((freq, idx) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);
        g.gain.setValueAtTime(0.0001, now + idx * 0.05);
        g.gain.linearRampToValueAtTime(0.042, now + idx * 0.05 + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
        osc.connect(g).connect(ac.destination);
        osc.start(now + idx * 0.05);
        osc.stop(now + 1.4);
      });
    },
    trade(side) {
      const ac = getCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const notes = side === 'buy' ? [440, 587.33, 880] : [440, 349.23, 293.66];
      notes.forEach((freq, i) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.045);
        g.gain.setValueAtTime(0.05, now + i * 0.045);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.045 + 0.28);
        osc.connect(g).connect(ac.destination);
        osc.start(now + i * 0.045);
        osc.stop(now + i * 0.045 + 0.3);
      });
    },
  };
  window.darkSFX = darkSFX;

  // Ambient Looping Darkness Backsound ("Eclipse Nocturne")
  const darkDock = $('#dark-audio-dock');
  const darkPill = $('#dark-audio-pill');
  const darkPlayBtn = $('#dark-play');
  const darkMuteBtn = $('#dark-mute');
  const darkSfxBtn = $('#dark-sfx');
  const darkCloseBtn = $('#dark-close');
  const darkStatusEl = $('#dark-audio-status');
  const darkBarEl = $('#dark-audio-bar');

  const bgAudio = new Audio('assets/music/darkness-ambient.mp3');
  bgAudio.loop = true;
  bgAudio.preload = 'none';
  bgAudio.volume = 0.48;
  let audioMuted = storeGet(AUDIO_KEYS.muted) === '1';
  let audioStopped = false;
  bgAudio.muted = audioMuted;

  function renderAudioUI() {
    const playing = !bgAudio.paused;
    darkDock?.classList.toggle('is-playing', playing && !audioMuted);
    darkPill?.classList.toggle('is-playing', playing && !audioMuted);
    if (darkPlayBtn) darkPlayBtn.textContent = playing ? '❚❚' : '▶';
    if (darkMuteBtn) {
      darkMuteBtn.textContent = audioMuted ? 'OFF' : 'VOL';
      darkMuteBtn.setAttribute('aria-pressed', String(audioMuted));
    }
    if (darkSfxBtn) darkSfxBtn.setAttribute('aria-pressed', String(sfxEnabled));
    if (darkStatusEl) darkStatusEl.textContent = playing ? (audioMuted ? 'MUTED' : 'NOW PLAYING') : 'PAUSED';
  }
  function startDarkMusic() {
    if (audioStopped) return;
    const p = bgAudio.play();
    if (p && p.catch) p.catch(() => renderAudioUI());
  }
  bgAudio.addEventListener('play', renderAudioUI);
  bgAudio.addEventListener('pause', renderAudioUI);
  bgAudio.addEventListener('timeupdate', () => {
    if (darkBarEl && bgAudio.duration) darkBarEl.style.width = `${Math.min(100, (bgAudio.currentTime / bgAudio.duration) * 100)}%`;
  });
  darkPlayBtn?.addEventListener('click', () => {
    darkSFX.click();
    if (bgAudio.paused) { audioStopped = false; startDarkMusic(); } else bgAudio.pause();
  });
  darkMuteBtn?.addEventListener('click', () => {
    audioMuted = !audioMuted;
    bgAudio.muted = audioMuted;
    storeSet(AUDIO_KEYS.muted, audioMuted ? '1' : '0');
    darkSFX.click();
    renderAudioUI();
  });
  darkSfxBtn?.addEventListener('click', () => {
    sfxEnabled = !sfxEnabled;
    storeSet(AUDIO_KEYS.sfx, sfxEnabled ? '1' : '0');
    if (sfxEnabled) darkSFX.click();
    renderAudioUI();
  });
  darkCloseBtn?.addEventListener('click', () => {
    darkSFX.click();
    if (darkDock) darkDock.hidden = true;
    if (darkPill) darkPill.hidden = false;
  });
  darkPill?.addEventListener('click', () => {
    darkSFX.click();
    if (darkDock) darkDock.hidden = false;
    if (darkPill) darkPill.hidden = true;
    if (bgAudio.paused && !audioStopped) startDarkMusic();
  });
  renderAudioUI();

  // Tactile click SFX on Darkness UI buttons & links
  document.addEventListener('click', (e) => {
    const el = e.target instanceof Element && e.target.closest('button, .project-card, .cert-card, .timeline-item, .tech-tile, .banner-tile');
    if (!el || el.id === 'gate-enter' || el.id === 'term-buy' || el.id === 'term-sell' || el.closest('#dark-audio-dock')) return;
    darkSFX.click();
  });

  /* ==================================================================
     2. WELCOME GATE: CREATION OF ADAM CRT PIXEL/ASCII MOSAIC (Pin 1!)
     ================================================================== */
  const gate = $('#gate');
  const gateCanvas = $('#gate-mosaic');
  const gateFill = $('#gate-fill');
  const gatePct = $('#gate-pct');
  const gateStep = $('#gate-step');
  const gateCoords = $('#gate-coords');
  const gateEnter = $('#gate-enter');
  const skippedGate = document.documentElement.dataset.skipGate === '1';
  let gateOpen = !!gate && !skippedGate;
  let gateProgress = skippedGate ? 1 : 0;

  if (skippedGate && gate) {
    gate.classList.add('is-gone');
    try { history.replaceState(null, '', location.pathname + location.hash); } catch { /* ignore */ }
  }

  // Load sculpted 3D SDF hands plates into lightweight pixel buffers
  const handBuf = { left: null, right: null, ready: 0 };
  function loadHandPlate(key, src) {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas');
      c.width = im.naturalWidth; c.height = im.naturalHeight;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(im, 0, 0);
      handBuf[key] = { w: c.width, h: c.height, data: g.getImageData(0, 0, c.width, c.height).data };
      handBuf.ready += 1;
    };
    im.src = src;
  }
  loadHandPlate('left', 'assets/hand-left.webp');
  loadHandPlate('right', 'assets/hand-right.webp');

  const gPointer = { x: 0.5, y: 0.36, active: false };
  const gRipples = [];
  let gW = 0, gH = 0, gLast = 0, gateRaf = 0;
  let gDotBg = null;
  const gctx = gateCanvas ? gateCanvas.getContext('2d') : null;
  function resizeGateCanvas() {
    if (!gateCanvas || !gctx) return;
    const r = gateCanvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    gW = Math.round(r.width); gH = Math.round(r.height);
    const dpr = Math.min(window.devicePixelRatio || 1, smallScreen ? 1 : 1.25);
    gateCanvas.width = Math.round(gW * dpr);
    gateCanvas.height = Math.round(gH * dpr);
    gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Pre-render static CRT dot-matrix grid ONCE on resize (zero per-frame dot loops!)
    const cell = gW < 620 ? 9 : 9;
    gDotBg = document.createElement('canvas');
    gDotBg.width = gW; gDotBg.height = gH;
    const dg = gDotBg.getContext('2d');
    dg.fillStyle = '#000000';
    dg.fillRect(0, 0, gW, gH);
    dg.fillStyle = 'rgba(46, 52, 72, 0.34)';
    for (let y = cell >> 1; y < gH; y += cell) {
      for (let x = cell >> 1; x < gW; x += cell) dg.fillRect(x, y, 1.5, 1.5);
    }
  }
  resizeGateCanvas();
  window.addEventListener('resize', resizeGateCanvas, { passive: true });

  const ASCII_GLYPHS = ['.', ':', '+', '#', '/'];
  function drawGateMosaic(now) {
    if (!gateOpen) { gateRaf = 0; return; }
    gateRaf = requestAnimationFrame(drawGateMosaic);
    if (!gctx || !gW || !gH || document.hidden) return;
    if (now - gLast < (smallScreen ? 58 : 34)) return;
    gLast = now;
    const t = now * 0.001;

    if (gDotBg) gctx.drawImage(gDotBg, 0, 0, gW, gH);
    else { gctx.fillStyle = '#000000'; gctx.fillRect(0, 0, gW, gH); }

    const cell = gW < 620 ? 9 : 9;
    const cols = Math.ceil(gW / cell);
    const rows = Math.ceil(gH / cell);

    // Hands approach each other smoothly as progress -> 100%, plus subtle breathing & cursor proximity!
    const handsY = gH * (gW < 620 ? 0.34 : 0.37);
    const handW = Math.min(gW * 0.48, gH * 0.72);
    const handH = handW * (220 / 340);
    const approach = 1.0 - Math.pow(1.0 - gateProgress, 2.2);
    const proxPull = gPointer.active ? Math.max(0, 1.0 - Math.hypot(gPointer.x - 0.5, gPointer.y - 0.37) * 2.4) * 16 : 0;
    const breathe = Math.sin(t * 1.35) * 4.5;
    const gap = Math.max(8, (1.0 - approach) * Math.min(110, gW * 0.14) + 22 - proxPull + breathe);
    const leftX0 = gW * 0.5 - gap * 0.5 - handW;
    const rightX0 = gW * 0.5 + gap * 0.5;
    const y0 = handsY - handH * 0.5;

    // Update ripples
    for (let i = gRipples.length - 1; i >= 0; i--) {
      gRipples[i].r += 8.5;
      gRipples[i].a *= 0.945;
      if (gRipples[i].a < 0.02) gRipples.splice(i, 1);
    }

    // Render sculpted 3D SDF hands sampled onto crisp CRT pixel + ASCII mosaic!
    if (handBuf.ready >= 2) {
      gctx.font = `${cell - 1}px "JetBrains Mono", monospace`;
      gctx.textAlign = 'center';
      gctx.textBaseline = 'middle';

      const drawHandMosaic = (buf, ox, side) => {
        const cStart = Math.max(0, Math.floor(ox / cell));
        const cEnd = Math.min(cols - 1, Math.ceil((ox + handW) / cell));
        const rStart = Math.max(0, Math.floor(y0 / cell));
        const rEnd = Math.min(rows - 1, Math.ceil((y0 + handH) / cell));
        for (let r = rStart; r <= rEnd; r++) {
          const py = r * cell + cell * 0.5;
          const sy = Math.floor(((py - y0) / handH) * buf.h);
          if (sy < 0 || sy >= buf.h) continue;
          for (let c = cStart; c <= cEnd; c++) {
            const px = c * cell + cell * 0.5;
            const sx = Math.floor(((px - ox) / handW) * buf.w);
            if (sx < 0 || sx >= buf.w) continue;
            const idx = (sy * buf.w + sx) * 4;
            const mask = buf.data[idx + 2] / 255;
            if (mask < 0.15) continue;
            let lum = buf.data[idx] / 255;
            const edge = buf.data[idx + 1] / 255;

            // Interactive ripple energy boost
            let wave = 0;
            for (const rp of gRipples) {
              const dist = Math.abs(Math.hypot(px - rp.x, py - rp.y) - rp.r);
              if (dist < 28) wave += (1 - dist / 28) * rp.a;
            }
            // Fingertip proximity glow
            const tipDist = Math.hypot(px - gW * 0.5, py - handsY);
            const tipGlow = Math.exp(-tipDist / Math.max(40, gW * 0.08)) * (0.45 + 0.35 * Math.sin(t * 4.2));
            lum = Math.min(1.0, lum + wave * 0.55 + tipGlow * 0.35);

            const hash = ((c * 73856093) ^ (r * 19349663)) & 255;
            const flicker = 0.92 + 0.08 * Math.sin(t * 5.0 + hash);

            // Pin 1 RGB chromatic edge fringing (cobalt blue / warm amber / silver-white)
            let fill;
            if (edge > 0.32 || wave > 0.18) {
              fill = (hash % 3 === 0)
                ? `rgba(245, 158, 11, ${(0.55 + lum * 0.45).toFixed(2)})`
                : `rgba(68, 138, 255, ${(0.55 + lum * 0.45).toFixed(2)})`;
            } else if (tipGlow > 0.22) {
              fill = `rgba(255, 232, 224, ${(0.65 + lum * 0.35).toFixed(2)})`;
            } else {
              const v = Math.round(185 + lum * 70);
              fill = `rgba(${v}, ${Math.min(255, v + 4)}, ${Math.min(255, v + 14)}, ${(lum * flicker).toFixed(2)})`;
            }

            gctx.fillStyle = fill;
            if (lum < 0.42 && (hash & 3) === 0) {
              // Crisp ASCII dot-matrix micro-glyph on mid-low contours (Pin 1 signature!)
              const gi = Math.floor(lum * ASCII_GLYPHS.length);
              gctx.fillText(ASCII_GLYPHS[Math.min(ASCII_GLYPHS.length - 1, gi)], px, py);
            } else {
              const sz = Math.max(1.5, Math.round(lum * (cell - 1.4)));
              gctx.fillRect(Math.round(px - sz * 0.5), Math.round(py - sz * 0.5), sz, sz);
            }
          }
        }
      };

      drawHandMosaic(handBuf.left, leftX0, -1);
      drawHandMosaic(handBuf.right, rightX0, 1);

      // Luminous Creation Spark Arc pulsing right between the two fingertips!
      const sx = gW * 0.5;
      const sy = handsY + handH * 0.03;
      const sparkStr = 0.45 + 0.55 * approach;
      const rad = gctx.createRadialGradient(sx, sy, 1, sx, sy, 34 + Math.sin(t * 5) * 6);
      rad.addColorStop(0, `rgba(255, 255, 255, ${(0.85 * sparkStr).toFixed(2)})`);
      rad.addColorStop(0.28, `rgba(96, 165, 250, ${(0.45 * sparkStr).toFixed(2)})`);
      rad.addColorStop(0.62, `rgba(225, 29, 72, ${(0.22 * sparkStr).toFixed(2)})`);
      rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      gctx.fillStyle = rad;
      gctx.beginPath(); gctx.arc(sx, sy, 40, 0, Math.PI * 2); gctx.fill();

      // Tiny pixel spark particles dancing in the fingertip gap
      for (let i = 0; i < 6; i++) {
        const ang = t * (2.2 + i * 0.4) + i * 1.1;
        const dr = 4 + ((t * 14 + i * 7) % 18);
        gctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(96,165,250,0.85)';
        gctx.fillRect(Math.round(sx + Math.cos(ang) * dr), Math.round(sy + Math.sin(ang) * dr * 0.7), 2, 2);
      }
    }

    // Draw expanding click wave rings on CRT grid
    for (const rp of gRipples) {
      gctx.strokeStyle = `rgba(96, 165, 250, ${(rp.a * 0.45).toFixed(2)})`;
      gctx.lineWidth = 1;
      gctx.beginPath(); gctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); gctx.stroke();
    }
  }

  function enterSite() {
    if (!gate || gate.classList.contains('is-gone')) return;
    darkSFX.enter();
    startDarkMusic();
    gate.classList.add('is-gone');
    document.documentElement.removeAttribute('data-skip-gate');
    document.documentElement.classList.remove('is-locked');
    gateOpen = false;
    if (gateRaf) { cancelAnimationFrame(gateRaf); gateRaf = 0; }
    // Free mobile GPU canvas memory immediately once gate closes!
    if (gateCanvas) { gateCanvas.width = 0; gateCanvas.height = 0; gDotBg = null; }
    heroGL?.resize();
    startWebpunkBG();
    if (typeof window.__startHeroLoop === 'function') window.__startHeroLoop();
  }

  function openGate() {
    if (!gate) return;
    document.documentElement.removeAttribute('data-skip-gate');
    gate.classList.remove('is-gone');
    document.documentElement.classList.add('is-locked');
    gateOpen = true;
    gateProgress = 1;
    if (gateFill) gateFill.style.width = '100%';
    if (gatePct) gatePct.textContent = '100%';
    if (gateStep) gateStep.textContent = 'CREATION SIGNAL LOCKED';
    resizeGateCanvas();
    if (!gateRaf) gateRaf = requestAnimationFrame(drawGateMosaic);
  }

  if (gate && gateOpen) {
    let pct = 0;
    const steps = [
      [0, 'CALIBRATING CRT DOT-MATRIX'],
      [35, 'RENDERING CREATION SILHOUETTE'],
      [70, 'TUNING ECLIPSE NOCTURNE OST'],
      [100, 'CREATION SIGNAL LOCKED'],
    ];
    const iv = setInterval(() => {
      pct = Math.min(100, pct + (reduceMotion ? 50 : 10));
      gateProgress = pct / 100;
      if (gateFill) gateFill.style.width = `${pct}%`;
      if (gatePct) gatePct.textContent = `${String(pct).padStart(3, '0')}%`;
      const s = [...steps].reverse().find(([at]) => pct >= at);
      if (gateStep && s) gateStep.textContent = s[1];
      if (pct >= 100) clearInterval(iv);
    }, 70);

    gate.addEventListener('pointermove', (e) => {
      gPointer.x = e.clientX / Math.max(1, window.innerWidth);
      gPointer.y = e.clientY / Math.max(1, window.innerHeight);
      gPointer.active = true;
      if (gateCoords) gateCoords.textContent = `X:${Math.round(e.clientX)} Y:${Math.round(e.clientY)}`;
    }, { passive: true });
    gate.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a')) return;
      gRipples.push({ x: e.clientX, y: e.clientY, r: 8, a: 0.95 });
      darkSFX.spark();
    });
    requestAnimationFrame(drawGateMosaic);
  }
  gateEnter?.addEventListener('click', enterSite);
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && gateOpen) enterSite(); });
  $('#replay-gate')?.addEventListener('click', openGate);
  $('#replay-gate-hero')?.addEventListener('click', openGate);

  /* ==================================================================
     2B. ATMOSPHERIC WEBPUNK LIVE PAGE BACKGROUND (Zero-Lag Offscreen Cache!)
     Static grid + crosshairs + center halftone pre-rendered ONCE on resize/theme.
     Mobile renders statically once (0% scroll CPU); desktop adds subtle 8fps scanline.
     ================================================================== */
  const wpCanvas = $('#webpunk-bg');
  const wpCtx = wpCanvas ? wpCanvas.getContext('2d') : null;
  let wpW = 0, wpH = 0, wpRunning = false, wpLast = 0, wpStatic = null;

  const ASCII_ROWS = [
    '#####   /   ##   ###',
    '######  /   #####  ##',
    '/#  /   /   #####  ###',
    '////   ####  /  ##  ///',
  ];
  const CRASH_LINES = [
    '*** STOP: 0x000000E1 // DARKNESS_KERNEL',
    'WEBPUNK // REALITY_SUBSYSTEM_MOUNTED',
    'BEGINNING DUMP OF PHYSICAL MEMORY...',
    '0x00007F0A  SIGNAL_LOCK  [OK]',
    'SYSTEM_GRID :: 44PX_ORTHO_LATTICE',
  ];

  function buildWebpunkStatic() {
    if (!wpW || !wpH) return;
    wpStatic = document.createElement('canvas');
    wpStatic.width = wpW; wpStatic.height = wpH;
    const c = wpStatic.getContext('2d');
    c.fillStyle = '#010103';
    c.fillRect(0, 0, wpW, wpH);

    const g1 = c.createRadialGradient(wpW * 0.5, wpH * 0.46, 20, wpW * 0.5, wpH * 0.46, Math.max(wpW, wpH) * 0.58);
    g1.addColorStop(0, activeRealm === 'mono' ? 'rgba(255,255,255,0.035)' : (activeRealm === 'phosphor' ? 'rgba(0, 240, 255, 0.06)' : 'rgba(37, 99, 235, 0.07)'));
    g1.addColorStop(0.55, activeRealm === 'mono' ? 'rgba(255,255,255,0.01)' : 'rgba(184, 34, 26, 0.03)');
    g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = g1;
    c.fillRect(0, 0, wpW, wpH);

    const step = smallScreen ? 38 : 44;
    c.strokeStyle = 'rgba(176, 198, 235, 0.06)';
    c.lineWidth = 1;
    c.beginPath();
    for (let x = 0.5; x < wpW; x += step) { c.moveTo(x, 0); c.lineTo(x, wpH); }
    for (let y = 0.5; y < wpH; y += step) { c.moveTo(0, y); c.lineTo(wpW, y); }
    c.stroke();

    c.fillStyle = 'rgba(200, 218, 255, 0.13)';
    for (let y = step * 2; y < wpH; y += step * 3) {
      for (let x = step * 2; x < wpW; x += step * 3) {
        c.fillRect(x - 3, y, 7, 1);
        c.fillRect(x, y - 3, 1, 7);
      }
    }

    const cx = Math.floor(wpW * 0.5);
    const cy = Math.floor(wpH * 0.52);
    const boxR = smallScreen ? 76 : 116;
    const dStep = 8;
    c.fillStyle = activeRealm === 'mono' ? 'rgba(240, 240, 245, 0.08)' : (activeRealm === 'phosphor' ? 'rgba(0, 240, 255, 0.09)' : 'rgba(147, 197, 253, 0.085)');
    for (let dy = -boxR; dy <= boxR; dy += dStep) {
      for (let dx = -boxR; dx <= boxR; dx += dStep) {
        if (Math.abs(dx) >= boxR * 0.42 && Math.abs(dy) >= boxR * 0.42) continue;
        if ((((dx * 19 + dy * 37) ^ 91) & 15) < 9) c.fillRect(cx + dx, cy + dy, 2, 2);
      }
    }

    c.font = '700 13px "JetBrains Mono", monospace';
    c.textBaseline = 'top';
    ASCII_ROWS.forEach((line, idx) => {
      c.fillStyle = 'rgba(220, 228, 245, 0.10)';
      c.fillText(line, 26 + ((idx * 17) % 42), 96 + idx * 20);
      if (!smallScreen) c.fillText(line, wpW - 260 - ((idx * 19) % 36), wpH - 190 + idx * 20);
    });
    if (!smallScreen) {
      c.font = '10px "JetBrains Mono", monospace';
      CRASH_LINES.forEach((txt, i) => {
        c.fillStyle = i === 0 ? 'rgba(59, 130, 246, 0.20)' : 'rgba(185, 198, 222, 0.085)';
        c.fillText(txt, 24, wpH - 132 + i * 16);
      });
    }
  }

  function resizeWebpunk() {
    if (!wpCanvas || !wpCtx) return;
    wpW = window.innerWidth;
    wpH = window.innerHeight;
    wpCanvas.width = wpW;
    wpCanvas.height = wpH;
    buildWebpunkStatic();
    drawWebpunkFrame(performance.now(), true);
  }

  function drawWebpunkFrame(now, force) {
    if (!wpCtx || !wpW || !wpH || !wpStatic) return;
    if (!force) {
      if (gateOpen || document.hidden || isScrolling || smallScreen) return;
      if (now - wpLast < 120) return;
    }
    wpLast = now;
    const t = now * 0.001;
    wpCtx.drawImage(wpStatic, 0, 0);
    if (smallScreen || reduceMotion) return;

    const scanY = Math.round((t * 36) % wpH);
    wpCtx.fillStyle = activeRealm === 'mono' ? 'rgba(255,255,255,0.06)' : (activeRealm === 'phosphor' ? 'rgba(0,240,255,0.11)' : 'rgba(225, 29, 72, 0.10)');
    wpCtx.fillRect(0, scanY, wpW, 1);
    if (Math.sin(t * 2.3) > 0.93) {
      const drift = (t * 8) % (wpW + 320);
      wpCtx.fillStyle = 'rgba(225, 29, 72, 0.16)';
      wpCtx.fillRect(Math.round(drift - 160), Math.round(wpH * 0.34), 140, 2);
      wpCtx.fillStyle = 'rgba(59, 130, 246, 0.16)';
      wpCtx.fillRect(Math.round(wpW - drift), Math.round(wpH * 0.68), 110, 1);
    }
  }

  function startWebpunkBG() {
    if (wpRunning || !wpCanvas) return;
    wpRunning = true;
    resizeWebpunk();
    if (reduceMotion || smallScreen) return;
    (function wpLoop(now) {
      requestAnimationFrame(wpLoop);
      drawWebpunkFrame(now, false);
    })(performance.now());
  }
  window.addEventListener('resize', resizeWebpunk, { passive: true });
  if (!gateOpen) startWebpunkBG();

  /* ==================================================================
     3. HERO GLSL ECLIPSE + PARAMETRIC HOLOGRAPHIC BUTTERFLY & CV HUD
     ================================================================== */
  const heroGL = mountEclipseGL($('#hero-gl'), false);
  const hudCanvas = $('#hero-hud-canvas');
  const heroCoordsEl = $('#hero-coords');

  const BFLY_PTS = [];
  for (let i = 0; i <= 220; i++) {
    const th = (i / 220) * Math.PI * 2;
    const rad = Math.exp(Math.cos(th)) - 2 * Math.cos(4 * th) - Math.pow(Math.sin(th / 12), 5);
    BFLY_PTS.push({ x: Math.sin(th) * rad, y: -Math.cos(th) * rad });
  }

  if (hudCanvas) {
    const hctx = hudCanvas.getContext('2d');
    let HW = 0, HH = 0;
    function resizeHud() {
      const r = hudCanvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      HW = r.width; HH = r.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      hudCanvas.width = Math.round(HW * dpr);
      hudCanvas.height = Math.round(HH * dpr);
      hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeHud();
    window.addEventListener('resize', resizeHud, { passive: true });

    const bfly = { x: 0, y: 0, tx: 0, ty: 0, trail: [], ready: false };
    const sparks = [];
    const pointer = { x: 0, y: 0, on: false };

    hudCanvas.addEventListener('pointermove', (e) => {
      const r = hudCanvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.on = true;
      if (heroGL) {
        heroGL.state.tmx = pointer.x / Math.max(1, r.width);
        heroGL.state.tmy = pointer.y / Math.max(1, r.height);
      }
    }, { passive: true });
    hudCanvas.addEventListener('pointerleave', () => { pointer.on = false; });
    hudCanvas.addEventListener('pointerdown', (e) => {
      const r = hudCanvas.getBoundingClientRect();
      const px = e.clientX - r.left; const py = e.clientY - r.top;
      heroGL?.triggerPulse(px / Math.max(1, r.width), py / Math.max(1, r.height));
      darkSFX.spark();
      bfly.tx = px; bfly.ty = py;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + Math.random() * 0.4;
        const sp = 1.4 + Math.random() * 3.4;
        sparks.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 });
      }
    });

    let heroInView = true;
    let heroRaf = 0;
    const startT = performance.now();
    let lastDraw = 0;

    function stopHeroLoop() {
      if (heroRaf) { cancelAnimationFrame(heroRaf); heroRaf = 0; }
    }
    function startHeroLoop() {
      if (heroRaf || !heroInView || document.hidden || gateOpen) return;
      heroRaf = requestAnimationFrame(drawHeroFrame);
    }
    window.__startHeroLoop = startHeroLoop;

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        heroInView = entries[0].isIntersecting;
        if (heroInView) startHeroLoop(); else stopHeroLoop();
      }, { threshold: 0.02 }).observe(hudCanvas);
    }
    document.addEventListener('visibilitychange', () => (document.hidden ? stopHeroLoop() : startHeroLoop()));

    function drawHeroFrame(now) {
      if (!heroInView || document.hidden || gateOpen) { heroRaf = 0; return; }
      heroRaf = requestAnimationFrame(drawHeroFrame);
      if (isScrolling) return;
      if (now - lastDraw < (smallScreen ? 52 : 26)) return;
      lastDraw = now;
      const t = (now - startT) * 0.001;

      heroGL?.render(t);
      if (!HW || !HH) return;
      hctx.clearRect(0, 0, HW, HH);

      if (!bfly.ready) { bfly.x = HW * 0.68; bfly.y = HH * 0.34; bfly.ready = true; }
      if (!pointer.on) {
        bfly.tx = HW * 0.64 + Math.sin(t * 0.55) * (HW * 0.16);
        bfly.ty = HH * 0.34 + Math.cos(t * 0.82) * (HH * 0.13);
      } else { bfly.tx = pointer.x; bfly.ty = pointer.y; }
      bfly.x += (bfly.tx - bfly.x) * 0.06;
      bfly.y += (bfly.ty - bfly.y) * 0.06;
      bfly.trail.push({ x: bfly.x, y: bfly.y });
      if (bfly.trail.length > 42) bfly.trail.shift();

      hctx.save();
      hctx.strokeStyle = 'rgba(242, 242, 242, 0.38)';
      hctx.lineWidth = 1;
      hctx.setLineDash([4, 5]);
      hctx.beginPath();
      bfly.trail.forEach((pt, i) => (i === 0 ? hctx.moveTo(pt.x, pt.y) : hctx.lineTo(pt.x, pt.y)));
      hctx.stroke();
      hctx.restore();

      const flap = 0.28 + 0.72 * Math.abs(Math.sin(t * 4.4));
      const scale = Math.min(HW, HH) * (smallScreen ? 0.036 : 0.028);
      const tiltAngle = Math.sin(t * 0.9) * 0.24 - 0.12;
      const hue = activeRealm === 'mono' ? null : (188 + Math.sin(t * 0.45) * 125 + 360) % 360;
      const wingOuter = hue === null ? 'rgba(242,242,242,0.55)' : `hsla(${hue}, 100%, 62%, 0.45)`;
      const wingMid = hue === null ? 'rgba(255,255,255,0.85)' : `hsla(${(hue + 24) % 360}, 100%, 74%, 0.85)`;
      const wingHalo = hue === null ? 'rgba(255,255,255,0.18)' : `hsla(${(hue - 20 + 360) % 360}, 100%, 56%, 0.18)`;

      hctx.save();
      hctx.translate(bfly.x, bfly.y);
      hctx.rotate(tiltAngle);
      hctx.globalCompositeOperation = 'lighter';
      const haloGrad = hctx.createRadialGradient(0, 0, 2, 0, 0, scale * 5.2);
      haloGrad.addColorStop(0, wingMid); haloGrad.addColorStop(0.45, wingHalo); haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
      hctx.fillStyle = haloGrad;
      hctx.beginPath(); hctx.arc(0, 0, scale * 5.2, 0, Math.PI * 2); hctx.fill();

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
        hctx.fillStyle = ps.fill; hctx.fill();
        hctx.strokeStyle = 'rgba(255,255,255,0.75)'; hctx.lineWidth = ps.lw; hctx.stroke();
      }
      hctx.fillStyle = '#ffffff';
      hctx.beginPath(); hctx.ellipse(0, 0, 2.2, scale * 1.15, 0, 0, Math.PI * 2); hctx.fill();
      hctx.restore();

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
        hctx.strokeStyle = redCol; hctx.lineWidth = 1;
        hctx.strokeRect(Math.round(b.x) + 0.5, Math.round(b.y) + 0.5, Math.round(b.w), Math.round(b.h));
        hctx.fillStyle = grnCol;
        hctx.fillRect(Math.round(b.x + b.w * 0.5) - 1.5, Math.round(b.y + b.h * 0.5) - 1.5, 3, 3);
        if (!smallScreen || i === 0) {
          hctx.fillStyle = 'rgba(242, 242, 242, 0.82)';
          hctx.fillText(b.label, Math.round(b.x), Math.round(b.y) - 4);
        }
      });

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx; s.y += s.vy; s.vx *= 0.96; s.vy *= 0.96; s.life -= 0.032;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        hctx.fillStyle = `rgba(255,255,255,${s.life.toFixed(2)})`;
        hctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
      }
      if (heroCoordsEl) heroCoordsEl.textContent = `X: ${Math.round(bfly.x)}  Y: ${Math.round(bfly.y)}`;
    }
    startHeroLoop();
  }

  /* ==================================================================
     4. INTERACTIVE 1-BIT STIPPLE <-> PHOSPHOR CRT PORTRAIT
     ================================================================== */
  const pCanvas = $('#portrait-canvas');
  const pCoords = $('#portrait-coords');
  const pModeBtns = $$('[data-p-mode]');
  if (pCanvas) {
    const pctx = pCanvas.getContext('2d');
    const PW = 540, PH = 720;
    pCanvas.width = PW; pCanvas.height = PH;
    const img1Bit = new Image(); const imgPhos = new Image();
    let loaded = 0;
    const onImgLoad = () => { loaded += 1; if (loaded >= 2) { pctx.drawImage(img1Bit, 0, 0, PW, PH); pLast = 0; } };
    img1Bit.onload = onImgLoad; imgPhos.onload = onImgLoad;
    img1Bit.src = 'assets/alfan-1bit.webp'; imgPhos.src = 'assets/alfan-phosphor.webp';

    let pMode = 'scan', px = PW * 0.5, py = PH * 0.42, pHover = false, pInView = false, pStaticDone = false, pRaf = 0;
    let pt = 0, pLast = 0;
    function stopPortraitLoop() { if (pRaf) { cancelAnimationFrame(pRaf); pRaf = 0; } }
    function startPortraitLoop() {
      if (pRaf || !pInView || document.hidden || loaded < 2) return;
      if (pMode === '1bit' && pStaticDone) return;
      pRaf = requestAnimationFrame(drawPortrait);
    }
    pModeBtns.forEach((b) => b.addEventListener('click', () => {
      pMode = b.dataset.pMode;
      pStaticDone = false;
      pModeBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      startPortraitLoop();
    }));
    pCanvas.addEventListener('pointermove', (e) => {
      const r = pCanvas.getBoundingClientRect();
      px = ((e.clientX - r.left) / r.width) * PW;
      py = ((e.clientY - r.top) / r.height) * PH;
      pHover = true;
      if (pCoords) pCoords.textContent = `X:${Math.round(px)} Y:${Math.round(py)}`;
      startPortraitLoop();
    }, { passive: true });
    pCanvas.addEventListener('pointerleave', () => { pHover = false; });
    pCanvas.addEventListener('click', () => {
      const order = ['scan', 'phosphor', '1bit'];
      pMode = order[(order.indexOf(pMode) + 1) % order.length];
      pStaticDone = false;
      pModeBtns.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.pMode === pMode)));
      startPortraitLoop();
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        pInView = entries[0].isIntersecting;
        if (pInView) startPortraitLoop(); else stopPortraitLoop();
      }, { threshold: 0.05 }).observe(pCanvas);
    }
    document.addEventListener('visibilitychange', () => (document.hidden ? stopPortraitLoop() : startPortraitLoop()));

    function drawPortrait(now) {
      if (loaded < 2 || !pInView || document.hidden) { pRaf = 0; return; }
      if (pMode === '1bit' && pStaticDone) { pRaf = 0; return; }
      pRaf = requestAnimationFrame(drawPortrait);
      if (isScrolling || now - pLast < (smallScreen ? 75 : 52)) return;
      pLast = now;
      pt += reduceMotion ? 0 : 0.06;
      pctx.clearRect(0, 0, PW, PH);
      if (pMode === '1bit') { pctx.drawImage(img1Bit, 0, 0, PW, PH); pStaticDone = true; stopPortraitLoop(); return; }
      if (pMode === 'phosphor') {
        pctx.drawImage(imgPhos, 0, 0, PW, PH);
        const sy = Math.floor((pt * 110) % PH);
        pctx.drawImage(imgPhos, 0, sy, PW, 18, Math.round(Math.sin(pt * 7) * 5), sy, PW, 18);
        return;
      }
      pctx.drawImage(img1Bit, 0, 0, PW, PH);
      const cx = pHover ? px : PW * 0.5 + Math.sin(pt * 0.8) * 95;
      const cy = pHover ? py : PH * 0.42 + Math.cos(pt * 0.65) * 110;
      const sw = 210, sh = 170;
      const sx = Math.max(8, Math.min(PW - sw - 8, Math.round(cx - sw * 0.5)));
      const sy = Math.max(8, Math.min(PH - sh - 8, Math.round(cy - sh * 0.5)));
      const jit = Math.round(Math.sin(pt * 11) * 2);
      pctx.save(); pctx.beginPath(); pctx.rect(sx, sy, sw, sh); pctx.clip();
      pctx.drawImage(imgPhos, jit, 0, PW, PH); pctx.restore();
      pctx.strokeStyle = activeRealm === 'mono' ? '#f2f2f2' : '#e11d48';
      pctx.lineWidth = 1.5; pctx.strokeRect(sx + 0.5, sy + 0.5, sw, sh);
      pctx.fillStyle = '#22c55e';
      pctx.fillRect(Math.round(sx + sw * 0.5) - 2, Math.round(sy + sh * 0.5) - 2, 4, 4);
      pctx.fillStyle = 'rgba(0,0,0,0.82)'; pctx.fillRect(sx, sy - 20, 126, 19);
      pctx.fillStyle = '#f2f2f2'; pctx.font = '11px "JetBrains Mono", monospace';
      pctx.fillText(`PHOSPHOR // ${Math.round(cx)},${Math.round(cy)}`, sx + 6, sy - 7);
    }
    img1Bit.addEventListener('load', () => { if (loaded >= 2) startPortraitLoop(); });
    imgPhos.addEventListener('load', () => { if (loaded >= 2) startPortraitLoop(); });
  }

  /* ==================================================================
     5. CLASSIC-SYNCED PROJECT / CERTIFICATE / LANGUAGE MODALS
     ================================================================== */
  const GITHUB = 'https://github.com/ALFANHANIF23115804/';
  const repo = (name, label) => ({ href: GITHUB + name, label: label || name });
  const LANG_LABELS = { role: 'Learned through', focus: 'Used for', year: 'First on GitHub' };

  const projectDetails = {
    getuk: {
      kicker: 'Project notes / 01', title: 'Getuk Gondok',
      description: 'A responsive souvenir e-commerce experience built for Getuk Gondok Hj. Sri Rahayu in Magelang, connecting an easy-to-navigate catalog with category filtering, an interactive shopping cart, pickup location selection, and a direct order flow.',
      role: 'Front-end developer', focus: 'E-commerce / UI systems', year: 'Jun–Jul 2026',
      quote: 'The best interface is the one that lets the owner focus on the business, not the dashboard.',
      images: [
        { src: 'Gambar2/2026-05-20.png', caption: '01 / Landing page & price list — Getuk Gondok Hj. Sri Rahayu' },
        { src: 'Gambar2/2026-05-20 (5).png', caption: '02 / Product catalog — search, 8 category filters & floating bar' },
        { src: 'getuk-gondok.jpg', caption: '03 / Brand identity — original Getuk Gondok Hj. Sri Rahayu mark' },
        { src: 'Gambar2/WhatsApp Image 2026-11-12 at 14.50.30.jpeg', caption: '04 / Hero section — Getuk Gondok tumpeng slider' },
        { src: 'Gambar2/WhatsApp Image 2026-11-12 at 14.50.29.jpeg', caption: '05 / Order summary & cart — automatic price calculation & pickup' },
        { src: 'Gambar2/WhatsApp Image 2026-11-12 at 14.50.31.jpeg', caption: '06 / Highlights section — quality standards' },
        { src: 'Gambar2/WhatsApp Image 2026-11-12 at 14.50.32.jpeg', caption: '07 / Customer testimonials — buyer reviews' },
        { src: 'Gambar2/WhatsApp Image 2026-11-12 at 14.50.33.jpeg', caption: '08 / FAQ & footer — interactive FAQ & WhatsApp integration' },
      ],
    },
    bengkel: {
      kicker: 'Project notes / 02', title: 'Bengkel Gamer',
      description: 'A full-stack website and database architecture supporting workshop operations, gaming gear sales, inventory monitoring, financial transactions, and employee payroll in real time.',
      role: 'Full-stack developer', focus: 'Database / operations', year: 'Aug–Sep 2026',
      quote: 'A useful system turns a pile of daily updates into one clear next move.',
      images: [
        { src: 'Gambar/Screenshot 2026-07-31 215621.png', caption: '01 / Owner dashboard — monthly summary, cash flow, stock & automatic recaps' },
        { src: 'Gambar/Screenshot 2026-07-31 215536.png', caption: '02 / Owner login — passwordless access through email link' },
        { src: 'Gambar/Screenshot 2026-07-31 215703.png', caption: '03 / Items — stock tracking & live inventory value' },
        { src: 'Gambar/Screenshot 2026-07-31 215719.png', caption: '04 / Finance — income, expenses & transaction ledger' },
        { src: 'Gambar/Screenshot 2026-07-31 215747.png', caption: '05 / Payroll — employees, salary payments & payroll logs' },
        { src: 'Gambar/Screenshot 2026-08-01 172221.png', caption: '06 / Live operational overview & owner control center' },
      ],
    },
    risol: {
      kicker: 'Project notes / 03', title: 'Risol Primadona',
      description: 'A sales website for a snack business, designed to improve conversion and visual appeal while making inventory tracking, daily financial recaps, and payment flow easier to manage.',
      role: 'Front-end developer', focus: 'Sales / payment flow', year: 'May–Jun 2025',
      quote: 'Good product thinking starts where a customer question meets an operational reality.',
      links: [repo('Web-Risol-Primadona', 'Web-Risol-Primadona (GitHub)')],
      images: [
        { type: 'video', src: 'assets/web-risol-primadona.mp4', poster: 'risol-primadona.jpeg', caption: '01 / Live demo video — Risol Primadona website walkthrough & ordering flow' },
        { src: 'risol-primadona.jpeg', caption: '02 / Risol Primadona — brand identity & culinary sales website' },
      ],
    },
    coffee: {
      kicker: 'Experience notes / 04', title: 'Garasi Kopi',
      description: 'Hands-on hospitality experience across Coffeeshop AADK and Garasi Kopi, covering customer service, bar operations, raw-material inventory, espresso calibration, cashier work, and daily sales support.',
      role: 'Barista', focus: 'Service / operations', year: 'Early 2021–late 2022',
      quote: 'Careful service is a system too — it just happens one person at a time.',
      images: [
        { src: 'garasi-kopi.jpeg', caption: '01 / Garasi Kopi — barista & daily operations' },
        { src: 'aadk-logo.jpeg', caption: '02 / Coffeeshop AADK — service, inventory & cashier operations' },
      ],
    },
    bappedaBanners: {
      kicker: 'Internship Project / Bappeda Sleman', title: 'Kreanova & Official Banners',
      description: 'Visual announcement banners and square social icons designed during my internship at Bappeda Kabupaten Sleman for Lomba Kreanova Sembada and administrative selection announcements.',
      role: 'Intern · Visual & Media Design', focus: 'Banner Design / Public Sector', year: 'Aug–Sep 2026',
      quote: 'Clear public-sector communication begins with visual clarity.',
      links: [{ label: 'Full Internship Drive Archive', href: 'https://drive.google.com/drive/folders/1WdChqT5TLv59hNEipws6oB3WuiMDE6E2' }],
      images: [
        { src: 'internship/banners/banner-kreanova-sembada.webp', caption: '01 / Lomba Kreanova Sembada 2026 — Futuristic Edition' },
        { src: 'internship/banners/banner-kreanova-2026-natural.webp', caption: '02 / Lomba Kreanova Sembada 2026 — Natural Botanical Edition' },
        { src: 'internship/banners/banner-seleksi-2026-natural.webp', caption: '03 / Pengumuman Seleksi Administrasi 2026 — Natural Edition' },
        { src: 'internship/banners/pengumuman-seleksi-1.webp', caption: '04 / Pengumuman Seleksi Administrasi — Concept 01' },
        { src: 'internship/banners/pengumuman-seleksi-2.webp', caption: '05 / Pengumuman Seleksi Administrasi — Concept 02' },
        { src: 'internship/banners/banner-kreanova-2025.webp', caption: '06 / Banner Pengumuman Lomba Kreanova Sembada 2025' },
        { src: 'internship/banners/banner-seleksi-admin.webp', caption: '07 / Banner Pengumuman Seleksi Administrasi — Header' },
        { src: 'internship/banners/icon-seleksi-2026-natural.webp', caption: '08 / Icon Pengumuman Seleksi Administrasi 2026 — Natural' },
        { src: 'internship/banners/icon-seleksi-admin.webp', caption: '09 / Icon Pengumuman Seleksi Administrasi — Square' },
      ],
    },
  };

  const certificateDetails = {
    cert0: { kicker: 'Certificate / 00', title: 'Internship at Bappeda Sleman', description: 'Certificate for completing an internship at Bappeda Kabupaten Sleman (1 Aug – 30 Sep 2026), electronically signed via BSrE (BSSN) No. 400.14.5.4/029/2026.', role: 'Bappeda Kab. Sleman', focus: 'Internship / Public sector', year: 'Aug–Sep 2026', quote: 'Good planning turns public needs into something people can actually use.', images: [{ src: 'sertifikat-magang-bappeda-sleman.jpg', caption: 'Internship certificate — No. 400.14.5.4/029/2026 · 30 September 2026' }] },
    cert4: { kicker: 'Certificate / 01', title: 'Hacktiv8 Technical Workshop', description: 'Certificate of Training from Hacktiv8 for technical workshop and digital marketing session. Signed by Riza Fahmi, Co-Founder of Hacktiv8.', role: 'Hacktiv8', focus: 'Technical workshop · Digital marketing', year: '12 Sep 2025', images: [{ src: 'certificates/hacktiv8-technical-workshop-2025.webp', caption: 'Certificate of Training — Hacktiv8 · 12 September 2025' }] },
    cert5: { kicker: 'Certificate / 02', title: 'DevCoach 197: Back-End Python', description: 'Training certificate (Sertifikat Pelatihan) for DevCoach 197: Back-End Python by Dicoding Event on 4 June 2025.', role: 'Dicoding Event', focus: 'Back-end / Python', year: '4 Jun 2025', images: [{ src: 'certificates/dicoding-devcoach-197-back-end-python.webp', caption: 'Sertifikat Pelatihan — Dicoding Event · 4 June 2025' }] },
    cert6: { kicker: 'Certificate / 03', title: 'Humanizing Artificial Intelligence', description: 'Competition participant certificate from STEI Institut Teknologi Bandung for "Humanizing Artificial Intelligence: Peta dan Masa Depan Ekosistem Kecerdasan Buatan Indonesia".', role: 'STEI ITB', focus: 'Competition / Artificial intelligence', year: '31 May 2025', images: [{ src: 'certificates/stei-itb-humanizing-ai-2025.webp', caption: 'Sertifikat Partisipan Lomba — No. 388.185/IT1.C12/DL.09/2025' }] },
    cert7: { kicker: 'Certificate / 04', title: 'Literasi Digital Perguruan Tinggi', description: 'Certificate from Kominfo (Direktorat Pemberdayaan Informatika) for Literasi Digital Perguruan Tinggi with Amikom Yogyakarta.', role: 'Kominfo', focus: 'Competition / Digital literacy', year: '28 Aug 2023', images: [{ src: 'certificates/kominfo-literasi-digital-2023.webp', caption: 'Sertifikat — No. 29043822/23-29256/LITDIG/2023' }] },
    cert8: { kicker: 'Certificate / 05', title: 'Show Your Creative Innovation', description: 'Certificate from Universitas Amikom Yogyakarta (Amikom Creative Economy Park) for "Show Your Creative Innovation", rated Sangat Baik.', role: 'Universitas Amikom Yogyakarta', focus: 'Creative innovation', year: 'Participant · Sangat Baik', images: [{ src: 'certificates/amikom-show-your-creative-innovation.webp', caption: 'Sertifikat — Universitas Amikom Yogyakarta · Sangat Baik' }] },
    cert1: { kicker: 'Certificate / 06', title: 'Front-End Web Development', description: 'Training in modern web interfaces: responsive layouts, CSS architecture, and JavaScript interactivity.', role: 'Dicoding / RevoU', focus: 'Front-end architecture', year: 'Oct 2025', quote: 'Clean interfaces bridge complex business logic with effortless user journeys.' },
    cert2: { kicker: 'Certificate / 07', title: 'SQL & Relational Database Design', description: 'Intensive training in relational database design, stock-in/out schemas, and query optimization.', role: 'Hacktiv8 / Coursera', focus: 'Database / SQL', year: 'Sep 2025', quote: 'Reliable operations start with a well-structured schema.' },
    cert3: { kicker: 'Certificate / 08', title: 'Full-Stack JavaScript & Web Systems', description: 'End-to-end web application development, from state management and payment integration to deployment.', role: 'RevoU Masterclass', focus: 'Full-stack web', year: 'Aug 2025', quote: 'Building end-to-end systems that solve real daily operational bottlenecks.' },
  };

  const languageDetails = {
    html: { kicker: 'Language / 01', title: 'HTML', labels: LANG_LABELS, description: 'The structure of every web page I build, including this dual-theme portfolio and the Risol Primadona website.', role: 'Front-End Web Development (Dicoding / RevoU)', focus: 'Page structure and accessible markup', year: 'May 2025', quote: 'Good structure makes everything else easier.', links: [repo('My-portofolio', 'My-portofolio: this site'), repo('Web-Risol-Primadona')] },
    css: { kicker: 'Language / 02', title: 'CSS', labels: LANG_LABELS, description: 'Layouts, themes and animation — both Classic and Darkness themes plus the AWX trading terminal are crafted in clean CSS.', role: 'Front-End Web Development (Dicoding / RevoU)', focus: 'Responsive layouts, themes and animation', year: 'May 2025', quote: 'Clean interfaces make complex work feel simple.', links: [repo('My-portofolio', 'My-portofolio: this site'), repo('Web-Risol-Primadona')] },
    js: { kicker: 'Language / 03', title: 'JavaScript', labels: LANG_LABELS, description: 'Interactivity on the web, from WebGL GLSL shaders and the stippled AWX trading terminal to client web stores.', role: 'Full-Stack JavaScript (RevoU Masterclass)', focus: 'Interactive web pages, WebGL & games', year: 'May 2025', quote: 'Building end-to-end systems that solve real daily problems.', links: [repo('Web-Risol-Primadona'), repo('My-portofolio', 'My-portofolio: this site')] },
    ts: { kicker: 'Language / 04', title: 'TypeScript', labels: LANG_LABELS, description: 'Typed full-stack web apps: a Supabase-backed to-do app and a vibe-coding platform, both live on Vercel.', role: 'Personal projects', focus: 'Full-stack web apps', year: 'May 2026', quote: 'Types catch mistakes before users do.', links: [repo('todo', 'todo: to-do app (Vercel)'), { label: 'todo live app', href: 'https://todo-silk-zeta-82.vercel.app' }, { label: 'vibe-coding-platform live', href: 'https://vibe-coding-platform-kappa-tawny-38.vercel.app' }] },
    php: { kicker: 'Language / 05', title: 'PHP', labels: LANG_LABELS, description: 'Server-side web programming practice, including SQL exercises written in PHP.', role: 'Web programming practice', focus: 'Server-side web pages', year: 'Jun 2025', quote: 'The server side is where the data becomes useful.', links: [repo('pemweb9'), repo('latihan-sql10')] },
    sql: { kicker: 'Language / 06', title: 'SQL', labels: LANG_LABELS, description: 'Relational database design and queries, from database design training to hands-on SQL practice.', role: 'SQL & Relational Database Design (Hacktiv8 / Coursera)', focus: 'Database design and queries', year: 'Jun 2025', quote: 'Reliable operations start with a well-structured schema.', links: [repo('latihan-sql10')] },
    python: {
      kicker: 'Language / 07', title: 'Python', labels: LANG_LABELS,
      description: 'My language for data and AI work: EdgeNeXt brain MRI thesis (96.9% acc), Multi-Agentic Pempek sales AI, PlantVillage MobileNetV2+CBAM, Telco Churn ML, and Big Data scrapers for YouTube, Yahoo Finance, and Reddit.',
      role: 'Data mining coursework and research', focus: 'Deep learning, AI agents & Big Data scraping', year: 'Jan 2026', quote: 'Data turns guesses into decisions.',
      links: [
        repo('Final_skripsi', 'Final_skripsi: final thesis'),
        repo('IMPLEMENTASI-MULTI-AGENTIC-MODEL-PADA-MANAJEMEN-PENJUALAN-PEMPEK-BANYUWANGI', 'Multi-agentic model for Pempek sales'),
        repo('PROJECT-UTS-DATA-MINING_PLANVILLAGE', 'PlantVillage leaf disease (CBAM)'),
        repo('UAS-BigDataMining-Telco-Churn-Prediction_Alfan-Hanif-Dwi-Putra_23.11.5804', 'Telco churn prediction'),
        repo('BigData-Scraping-YouTube-YahooFinance', 'YouTube & Yahoo Finance scraper'),
        repo('Scraping-Data-Reddit', 'Reddit scraper (PRAW)'),
      ],
    },
  };

  const groups = { project: projectDetails, cert: certificateDetails, lang: languageDetails };
  const modal = $('#project-modal');
  const modalCard = $('.modal-card', modal);
  const modalGallery = $('#modal-gallery');
  const modalActiveImg = $('#modal-active-img');
  const modalActiveVideo = $('#modal-active-video');
  const modalImgCaption = $('#modal-img-caption');
  const modalGalleryThumbs = $('#modal-gallery-thumbs');
  const galleryNavButtons = $$('[data-gallery-step]');
  const mState = { group: null, key: null, images: [], imageIndex: 0, returnFocus: null };

  function showImage(index) {
    const images = mState.images;
    if (!images.length) return;
    mState.imageIndex = (index + images.length) % images.length;
    const data = images[mState.imageIndex];
    modalImgCaption.textContent = data.caption;
    if (data.type === 'video' && modalActiveVideo) {
      modalActiveImg.hidden = true;
      modalActiveVideo.hidden = false;
      if (modalActiveVideo.dataset.src !== data.src) {
        modalActiveVideo.dataset.src = data.src;
        modalActiveVideo.src = encodeURI(data.src);
        if (data.poster) modalActiveVideo.poster = encodeURI(data.poster);
      }
    } else {
      if (modalActiveVideo) { modalActiveVideo.pause(); modalActiveVideo.hidden = true; }
      modalActiveImg.hidden = false;
      modalActiveImg.src = encodeURI(data.src);
      modalActiveImg.alt = data.caption;
    }
    $$('.modal-thumb-btn', modalGalleryThumbs).forEach((btn, i) => btn.classList.toggle('is-active', i === mState.imageIndex));
  }

  function renderGallery(images) {
    mState.images = images || [];
    modalGalleryThumbs.innerHTML = '';
    if (!mState.images.length) { modalGallery.hidden = true; return; }
    modalGallery.hidden = false;
    const several = mState.images.length > 1;
    galleryNavButtons.forEach((b) => { b.hidden = !several; });
    modalGalleryThumbs.hidden = !several;
    mState.images.forEach((data, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'modal-thumb-btn' + (data.type === 'video' ? ' is-video-thumb' : '');
      const img = document.createElement('img');
      img.alt = ''; img.loading = 'lazy';
      img.src = encodeURI(data.type === 'video' ? (data.poster || 'risol-primadona.jpeg') : data.src);
      btn.appendChild(img);
      btn.addEventListener('click', () => showImage(idx));
      modalGalleryThumbs.appendChild(btn);
    });
    showImage(0);
  }

  function fillModal(group, key) {
    const items = groups[group];
    const item = items?.[key];
    if (!item) return false;
    mState.group = group; mState.key = key;
    $('#modal-kicker').textContent = item.kicker;
    $('#modal-title').textContent = item.title;
    $('#modal-description').textContent = item.description;
    $('#modal-role').textContent = item.role;
    $('#modal-focus').textContent = item.focus;
    $('#modal-year').textContent = item.year;
    $('#modal-quote').textContent = item.quote || '';
    $('#modal-quote').hidden = !item.quote;
    const labels = item.labels || {};
    $('#modal-role-label').textContent = labels.role || 'Role / Issuer';
    $('#modal-focus-label').textContent = labels.focus || 'Focus';
    $('#modal-year-label').textContent = labels.year || 'Year';

    const linksBox = $('#modal-links'); const linksList = $('#modal-links-list');
    linksList.innerHTML = '';
    linksBox.hidden = !item.links || !item.links.length;
    (item.links || []).forEach((lnk) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = lnk.href; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = `${lnk.label} ↗`;
      li.appendChild(a); linksList.appendChild(li);
    });

    renderGallery(item.images);
    const keys = Object.keys(items);
    const pos = keys.indexOf(key);
    $('#modal-prev-label').textContent = items[keys[(pos - 1 + keys.length) % keys.length]].title;
    $('#modal-next-label').textContent = items[keys[(pos + 1) % keys.length]].title;
    $('#modal-position').textContent = `${pad(pos + 1)} / ${pad(keys.length)}`;
    return true;
  }

  function openModal(group, key) {
    if (!fillModal(group, key)) return;
    mState.returnFocus = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    modalCard.scrollTop = 0;
  }
  window.openModal = openModal;

  function closeModal() {
    if (!modal?.classList.contains('is-open')) return;
    modalActiveVideo?.pause();
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (mState.returnFocus?.focus) mState.returnFocus.focus({ preventScroll: true });
  }

  $$('[data-close-modal]').forEach((el) => el.addEventListener('click', closeModal));
  $$('[data-gallery-step]').forEach((b) => b.addEventListener('click', () => showImage(mState.imageIndex + Number(b.dataset.galleryStep))));
  modalActiveImg?.addEventListener('click', () => { if (mState.images.length > 1) showImage(mState.imageIndex + 1); });
  let touchStartX = null;
  modalActiveImg?.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
  modalActiveImg?.addEventListener('touchend', (e) => {
    if (touchStartX === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 40 && mState.images.length > 1) showImage(mState.imageIndex + (dx < 0 ? 1 : -1));
    touchStartX = null;
  });
  $$('[data-modal-step]').forEach((b) => b.addEventListener('click', () => {
    const keys = Object.keys(groups[mState.group] || {});
    if (!keys.length) return;
    fillModal(mState.group, keys[(keys.indexOf(mState.key) + Number(b.dataset.modalStep) + keys.length) % keys.length]);
    modalCard.scrollTop = 0;
  }));

  function bindOpeners(attr, group) {
    $$(`[${attr}]`).forEach((el) => {
      const key = el.getAttribute(attr);
      el.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openModal(group, key); });
      if (el.getAttribute('role') === 'button') {
        el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(group, key); } });
      }
    });
  }
  bindOpeners('data-open-project', 'project');
  bindOpeners('data-open-cert', 'cert');
  bindOpeners('data-open-lang', 'lang');

  $$('[data-open-intern-banner]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openModal('project', 'bappedaBanners');
      showImage(Number(btn.dataset.openInternBanner) || 0);
    });
  });

  // CV Modal
  const cvModal = $('#cv-modal');
  const cvFrame = $('#cv-frame');
  const CV_PDF = 'cv/CV-Alfan-Hanif-Dwi-Putra.pdf?v=10';
  function openCV() {
    if (!cvModal) return;
    if (cvFrame && !smallScreen && !cvFrame.getAttribute('src')) cvFrame.setAttribute('src', `${CV_PDF}#view=FitH`);
    cvModal.classList.add('is-open');
    cvModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeCV() {
    if (!cvModal?.classList.contains('is-open')) return;
    cvModal.classList.remove('is-open');
    cvModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  $$('[data-cv]').forEach((lnk) => lnk.addEventListener('click', (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openCV();
  }));
  $$('[data-close-cv]').forEach((el) => el.addEventListener('click', closeCV));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeModal(); closeCV(); setMenu(false); }
    if (modal?.classList.contains('is-open')) {
      if (e.key === 'ArrowRight' && mState.images.length > 1) showImage(mState.imageIndex + 1);
      if (e.key === 'ArrowLeft' && mState.images.length > 1) showImage(mState.imageIndex - 1);
    }
  });

  /* ==================================================================
     6. SPECTRUM, FILTERS, VIDEOS, MOBILE MENU, REVEALS & SCROLL-SPY
     ================================================================== */
  $$('[data-set-realm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeRealm = btn.dataset.setRealm;
      document.documentElement.dataset.realm = activeRealm;
      storeSet('alfan-dark-realm', activeRealm);
      $$('[data-set-realm]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      buildWebpunkStatic();
      drawWebpunkFrame(performance.now(), true);
      document.dispatchEvent(new CustomEvent('themechange', { detail: { realm: activeRealm } }));
    });
  });

  const menuBtn = $('#menu-btn');
  const navLinks = $('#nav-links');
  function setMenu(open) {
    navLinks?.classList.toggle('is-open', open);
    menuBtn?.setAttribute('aria-expanded', String(open));
    if (menuBtn) menuBtn.textContent = open ? '×' : '≡';
  }
  menuBtn?.addEventListener('click', () => setMenu(!navLinks.classList.contains('is-open')));
  $$('a', navLinks).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', (e) => {
    if (navLinks?.classList.contains('is-open') && !e.target.closest('.top-bar')) setMenu(false);
  });

  // Smooth fade/pop filter transition (Ported from Classic)
  function runFilter(cards, matches) {
    const leaving = cards.filter((c) => !c.classList.contains('is-hidden') && !matches(c));
    leaving.forEach((c) => c.classList.add('is-fading'));
    setTimeout(() => {
      let shown = 0;
      cards.forEach((c) => {
        const show = matches(c);
        const wasHidden = c.classList.contains('is-hidden');
        c.classList.remove('is-fading');
        c.classList.toggle('is-hidden', !show);
        if (show && (wasHidden || leaving.length)) {
          c.style.setProperty('--i', shown);
          c.classList.remove('is-popping');
          void c.offsetWidth;
          c.classList.add('is-popping');
        }
        if (show) shown += 1;
      });
    }, leaving.length && !reduceMotion ? 170 : 0);
  }

  // Selected Work Filter
  const workBtns = $$('[data-filter]');
  const workCards = $$('.project-card');
  function setProjectFilter(cat) {
    workBtns.forEach((b) => {
      const on = b.dataset.filter === cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    runFilter(workCards, (c) => cat === 'all' || c.dataset.category === cat);
  }
  workBtns.forEach((b) => b.addEventListener('click', () => setProjectFilter(b.dataset.filter)));
  $$('[data-filter-link]').forEach((el) => el.addEventListener('click', (e) => {
    e.preventDefault();
    if (!$('#work')) {
      window.location.href = 'realm.html?skip=1#work';
      return;
    }
    setProjectFilter(el.dataset.filterLink);
    $('#work')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }));

  // GitHub Archive Filter
  const ghBtns = $$('[data-gh-filter]');
  const ghRows = $$('[data-gh-cat]');
  ghBtns.forEach((btn) => btn.addEventListener('click', () => {
    const cat = btn.dataset.ghFilter;
    ghBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    ghRows.forEach((row) => { row.hidden = cat !== 'all' && row.dataset.ghCat !== cat; });
  }));

  // Internship Filter
  const intBtns = $$('[data-intern-filter]');
  const intGroups = $$('[data-intern-group]');
  intBtns.forEach((btn) => btn.addEventListener('click', () => {
    const k = btn.dataset.internFilter;
    intBtns.forEach((b) => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
    intGroups.forEach((g) => { g.hidden = k !== 'all' && g.dataset.internGroup !== k; });
  }));

  // Certificates Filter
  const certBtns = $$('[data-cert-filter]');
  const certCards = $$('.cert-card');
  certBtns.forEach((btn) => btn.addEventListener('click', () => {
    const k = btn.dataset.certFilter;
    certBtns.forEach((b) => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
    runFilter(certCards, (c) => k === 'all' || c.dataset.certCategory === k);
  }));
  $$('.project-card, .cert-card').forEach((c) => c.addEventListener('animationend', () => c.classList.remove('is-popping')));

  // Scroll Progress Bar + Floating Back-to-Top (Ported from Classic)
  const progressBar = $('#progress');
  const toTopBtn = $('#to-top');
  let pScrollQ = false;
  let scrollMax = -1;
  window.addEventListener('resize', () => { scrollMax = -1; }, { passive: true });
  function updateScrollHUD() {
    if (scrollMax < 0) scrollMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (progressBar) progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, window.scrollY / scrollMax))})`;
    toTopBtn?.classList.toggle('is-visible', window.scrollY > window.innerHeight * 0.75);
    pScrollQ = false;
  }
  window.addEventListener('scroll', () => {
    if (pScrollQ) return;
    pScrollQ = true;
    requestAnimationFrame(updateScrollHUD);
  }, { passive: true });
  updateScrollHUD();

  // GPU Scroll Reveal + Stagger + Count-Up Numbers (Ported from Classic)
  $$('.stagger').forEach((grp) => [...grp.children].forEach((ch, idx) => ch.style.setProperty('--i', idx)));
  function countUp(el) {
    const target = Number(el.dataset.countTarget);
    if (!target || reduceMotion) return;
    const t0 = performance.now();
    const stepCount = (now) => {
      const p = Math.min(1, (now - t0) / 900);
      el.textContent = pad(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(stepCount);
    };
    el.textContent = '00';
    requestAnimationFrame(stepCount);
  }
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revObs = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('is-visible');
          $$('[data-count-target]', en.target).forEach(countUp);
          revObs.unobserve(en.target);
        }
      });
    }, { threshold: 0.04, rootMargin: '0px 0px -4% 0px' });
    $$('.reveal').forEach((el) => revObs.observe(el));

    const strip = $('.signal-strip');
    if (strip) {
      new IntersectionObserver((en) => strip.classList.toggle('is-resting', !en[0].isIntersecting), { threshold: 0 }).observe(strip);
    }
  } else {
    $$('.reveal').forEach((el) => el.classList.add('is-visible'));
  }

  // Darkness Pixel Street Walkers above Footer (Ported from Classic, pauses offscreen!)
  const foot = $('.foot');
  if (foot && !reduceMotion) {
    const PERSON = '<svg class="person" viewBox="0 0 12 20" shape-rendering="crispEdges" aria-hidden="true"><rect x="4" y="0" width="4" height="1" class="px-hair"/><rect x="3" y="1" width="6" height="1" class="px-hair"/><rect x="3" y="2" width="1" height="1" class="px-hair"/><rect x="4" y="2" width="4" height="1" class="px-skin"/><rect x="8" y="2" width="1" height="1" class="px-hair"/><rect x="3" y="3" width="1" height="1" class="px-skin"/><rect x="4" y="3" width="1" height="1" class="px-eye"/><rect x="5" y="3" width="2" height="1" class="px-skin"/><rect x="7" y="3" width="1" height="1" class="px-eye"/><rect x="8" y="3" width="1" height="1" class="px-skin"/><rect x="3" y="4" width="6" height="1" class="px-skin"/><rect x="4" y="5" width="4" height="1" class="px-skin"/><rect x="2" y="6" width="8" height="1" class="px-shirt"/><rect x="1" y="7" width="10" height="1" class="px-shirt"/><rect x="1" y="8" width="1" height="1" class="px-skin"/><rect x="2" y="8" width="8" height="1" class="px-shirt"/><rect x="10" y="8" width="1" height="1" class="px-skin"/><rect x="1" y="9" width="1" height="1" class="px-skin"/><rect x="2" y="9" width="8" height="1" class="px-shirt"/><rect x="10" y="9" width="1" height="1" class="px-skin"/><rect x="2" y="10" width="8" height="1" class="px-shirt"/><rect x="3" y="11" width="6" height="1" class="px-pants"/><g class="legs-a"><rect x="3" y="12" width="2" height="5" class="px-pants"/><rect x="7" y="12" width="2" height="5" class="px-pants"/><rect x="2" y="17" width="3" height="1" class="px-shoe"/><rect x="7" y="17" width="3" height="1" class="px-shoe"/></g><g class="legs-b"><rect x="2" y="12" width="2" height="5" class="px-pants"/><rect x="8" y="12" width="2" height="5" class="px-pants"/><rect x="1" y="17" width="3" height="1" class="px-shoe"/><rect x="8" y="17" width="3" height="1" class="px-shoe"/></g></svg>';
    const street = document.createElement('div');
    street.className = 'pixel-street shell is-paused';
    street.setAttribute('aria-hidden', 'true');
    const walkers = [
      { tone: 'var(--accent)', dur: 28, delay: -6, left: false },
      { tone: '#f2f2f2', dur: 36, delay: -19, left: true },
      { tone: 'var(--starlight)', dur: 44, delay: -30, left: false },
    ];
    street.innerHTML = walkers.map((w) => `<span class="street-walker${w.left ? ' to-left' : ''}" style="--tone:${w.tone};--dur:${w.dur}s;--delay:${w.delay}s">${PERSON}</span>`).join('');
    foot.parentNode.insertBefore(street, foot);
    const setSW = () => street.style.setProperty('--street-w', `${street.clientWidth}px`);
    setSW();
    window.addEventListener('resize', setSW, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => street.classList.toggle('is-paused', !en[0].isIntersecting)).observe(street);
    }
  }

  // Click-to-Play Local MP4 & YouTube Embeds
  $$('[data-mp4]').forEach((el) => el.addEventListener('click', () => {
    if (el.classList.contains('is-playing')) return;
    $$('video').forEach((v) => v.pause());
    const v = document.createElement('video');
    v.controls = true; v.playsInline = true; v.autoplay = true;
    if (el.dataset.poster) v.poster = el.dataset.poster;
    const s = document.createElement('source'); s.src = el.dataset.mp4; s.type = 'video/mp4';
    v.appendChild(s); el.classList.add('is-playing'); el.innerHTML = ''; el.appendChild(v);
    v.play().catch(() => {});
  }));
  const activateYt = (el) => {
    if (!el || el.classList.contains('is-playing')) return;
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(el.dataset.yt)}?autoplay=1&rel=0`;
    f.title = el.dataset.title || 'YouTube presentation';
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    f.allowFullscreen = true;
    el.classList.add('is-playing'); el.innerHTML = ''; el.appendChild(f);
  };
  $$('[data-yt]').forEach((el) => el.addEventListener('click', () => activateYt(el)));
  $$('[data-yt-trigger]').forEach((b) => b.addEventListener('click', () => activateYt(b.closest('.work-card')?.querySelector('[data-yt]'))));

  // Active Navbar Scroll-Spy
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

  // Copy Email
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
  const yr = $('#year');
  if (yr) yr.textContent = String(new Date().getFullYear());
})();
