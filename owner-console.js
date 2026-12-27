/* ==================================================================
   ALFAN HANIF — OWNER COMMAND CENTER (owner-console.js v5)
   - Swiss Darkroom Editorial workspace with tactile non-AI animations
   - Rolling KPI counters, interactive stipple 14-day WIB chart
   - Split Master-Detail Inbox + Inline Auto-Email Reply (Resend/Brevo)
   - Live Supabase Realtime feed + strict owner-only JWT/RLS enforcement
   ================================================================== */
(() => {
  const SUPABASE_URL = 'https://cyqvzlkavryvhaleptdf.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_krG9Zct7QWnFfP5qUuiWNA_u1sHbQ2w';
  const INGEST_URL = `${SUPABASE_URL}/functions/v1/ingest`;
  const REPLY_URL = `${SUPABASE_URL}/functions/v1/reply-message`;
  const OWNER_EMAIL = 'alfanhanifdwiputra@students.amikom.ac.id';
  const IGNORE_KEY = 'alfan-owner-ignore-tracking';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia && window.matchMedia('(pointer: coarse), (max-width: 760px)').matches;

  /* ---------- Real-Time Adaptive Viewport Engine (Mobile / Tablet / Laptop / PC) ---------- */
  function syncResponsiveRuntime() {
    const vv = window.visualViewport;
    const vw = Math.round(vv ? vv.width : window.innerWidth);
    const vh = Math.round(vv ? vv.height : window.innerHeight);
    document.documentElement.style.setProperty('--vvh', `${vh}px`);
    const tier = vw < 640 ? 'mobile' : (vw < 1024 ? 'tablet' : (vw < 1520 ? 'laptop' : 'desktop'));
    document.documentElement.dataset.device = tier;
    const pill = $('#live-viewport-pill');
    if (pill) pill.textContent = `${tier.toUpperCase()} · ${vw}×${vh}`;
    // Keep active WA chat pinned cleanly above mobile virtual keyboard on resize
    if (state?.activeChatId) {
      const stream = $(`[data-wa-stream="${state.activeChatId}"]`);
      if (stream && document.activeElement?.name === 'reply_body') {
        stream.scrollTop = stream.scrollHeight;
      }
    }
  }

  /* ---------- Cinematic Hacker Boot Intro (2.8s, 60fps, Zero Idle CPU) ---------- */
  const INTRO_KEY = 'alfan-owner-intro-v11';
  let introCleanup = null;

  function playHackerIntro(force = false) {
    const overlay = $('#hacker-intro');
    if (!overlay) return;
    if (!force) {
      if (reduceMotion) return;
      try { if (sessionStorage.getItem(INTRO_KEY) === '1') return; } catch { /* ignore */ }
    }
    if (introCleanup) introCleanup();

    overlay.hidden = false;
    overlay.classList.remove('is-leaving');
    const logEl = $('#intro-log');
    const headEl = $('#intro-headline');
    const barEl = $('#intro-bar-fill');
    const pctEl = $('#intro-pct');
    const canvas = $('#intro-canvas');
    if (logEl) logEl.innerHTML = '';
    if (barEl) barEl.style.width = '0%';
    if (pctEl) pctEl.textContent = '0%';

    // Lightweight hex/binary rain canvas
    let rafId = 0;
    const timers = [];
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const cw = window.innerWidth;
      const ch = window.innerHeight;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const colW = cw < 640 ? 20 : 24;
      const cols = Math.ceil(cw / colW);
      const drops = Array.from({ length: cols }, () => Math.floor(Math.random() * -24));
      const glyphs = '0123456789ABCDEF#@/\\:*';
      let lastTick = 0;

      const frame = (ts) => {
        rafId = requestAnimationFrame(frame);
        if (ts - lastTick < 42) return;
        lastTick = ts;
        ctx.fillStyle = 'rgba(4, 4, 6, 0.22)';
        ctx.fillRect(0, 0, cw, ch);
        ctx.font = '12px JetBrains Mono, monospace';
        for (let i = 0; i < cols; i += 1) {
          const chChar = glyphs[Math.floor(Math.random() * glyphs.length)];
          ctx.fillStyle = Math.random() > 0.84 ? 'rgba(225, 29, 72, 0.85)' : 'rgba(244, 243, 240, 0.34)';
          ctx.fillText(chChar, i * colW, drops[i] * 16);
          if (drops[i] * 16 > ch && Math.random() > 0.96) drops[i] = 0;
          drops[i] += 1;
        }
      };
      rafId = requestAnimationFrame(frame);
    }

    const lines = [
      { t: 110, left: '> INIT ALFAN.OS // OWNER COMMAND KERNEL v11', right: 'BOOT', cls: 'warn' },
      { t: 380, left: '> TLS 1.3 HANDSHAKE :: ALFANHANIF.MY.ID', right: '[ OK ]', cls: 'ok' },
      { t: 720, left: '> MOUNT SUPABASE REALTIME STREAM', right: '[ LIVE ]', cls: 'ok' },
      { t: 1080, left: '> ARM 6-LAYER ANTI-SPAM & /ADMIN DECOY', right: '[ ARMED ]', cls: 'warn' },
      { t: 1460, left: '> VERIFY FORCED RLS :: OWNER ACCESS ONLY', right: '[ LOCKED ]', cls: 'ok' },
    ];
    lines.forEach((l) => {
      timers.push(setTimeout(() => {
        if (!logEl) return;
        const row = document.createElement('div');
        row.className = 'intro-line';
        row.innerHTML = `<span>${l.left}</span><span class="${l.cls}">${l.right}</span>`;
        logEl.appendChild(row);
      }, l.t));
    });

    // Glitch decode headline + progress ramp
    const targetText = 'ALFAN HANIF // OWNER VAULT';
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*';
    const startMs = performance.now();
    const totalMs = 2450;
    const progInterval = setInterval(() => {
      const p = Math.min(1, (performance.now() - startMs) / totalMs);
      const pct = Math.round(p * 100);
      if (barEl) barEl.style.width = `${pct}%`;
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (headEl) {
        const locked = Math.floor(p * targetText.length);
        let out = '';
        for (let i = 0; i < targetText.length; i += 1) {
          if (targetText[i] === ' ') out += ' ';
          else if (i < locked) out += targetText[i];
          else out += charset[Math.floor(Math.random() * charset.length)];
        }
        headEl.textContent = p >= 0.99 ? targetText : out;
      }
      if (p >= 1) clearInterval(progInterval);
    }, 45);

    const closeIntro = () => {
      try { sessionStorage.setItem(INTRO_KEY, '1'); } catch { /* ignore */ }
      clearInterval(progInterval);
      timers.forEach((id) => clearTimeout(id));
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      overlay.classList.add('is-leaving');
      setTimeout(() => { overlay.hidden = true; overlay.classList.remove('is-leaving'); }, 430);
      document.removeEventListener('keydown', onKey);
      introCleanup = null;
    };

    const onKey = (ev) => {
      if (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ') closeIntro();
    };
    document.addEventListener('keydown', onKey);
    $('#btn-skip-intro')?.addEventListener('click', closeIntro, { once: true });
    timers.push(setTimeout(closeIntro, 2850));

    introCleanup = () => {
      clearInterval(progInterval);
      timers.forEach((id) => clearTimeout(id));
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', onKey);
    };
  }

  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    const st = $('#auth-status');
    if (st) {
      st.hidden = false;
      st.dataset.state = 'error';
      st.textContent = 'Supabase SDK failed to load. Check internet connection and reload.';
    }
    return;
  }

  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });

  const VIEW_META = {
    overview: { crumb: '01 // TELEMETRY & PULSE', title: 'Overview' },
    messages: { crumb: '02 // INCOMING MESSAGES', title: 'Inbox' },
    chat: { crumb: '03 // PRIVATE WHATSAPP ROOM', title: 'Live Chat' },
    activity: { crumb: '04 // LIVE ACCESS STREAM', title: 'Visitor Activity' },
    security: { crumb: '05 // INTRUSION & SPAM DEFENSE', title: 'Security Log' },
    account: { crumb: '06 // OWNER CREDENTIALS', title: 'Settings' },
  };

  const state = {
    view: 'overview',
    visits: [],
    messages: [],
    repliesByMsg: new Map(),
    probes: [],
    blocklist: [],
    spamEvents: [],
    selectedMsgId: null,
    activeChatId: null,
    msgFilter: 'all',
    msgQuery: '',
    chatQuery: '',
    emailModeByMsg: new Map(),
    noteOpenByMsg: new Set(),
    actFilter: 'all',
    actQuery: '',
    kpiPrev: {},
    chartDays: [],
    chartHoverIdx: -1,
    emailEngine: { configured: false, provider: 'none', from: null },
    rtChannel: null,
    syncTimer: 0,
    relTimer: 0,
    lastDataSig: '',
    syncingSilent: false,
    bootedUserId: null,
    booting: false,
  };

  /* ---------- Live 18fps 1-Bit Monochrome Dither-Shard Canvas Engine ---------- */
  const MOTION_KEY = 'alfan-console-bg-motion';
  let setBgMotionEnabled = () => {};

  (() => {
    const cv = $('#ambient-matrix');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let w = 0, h = 0, dpr = 1;
    let drawX = 0, drawY = 0, drawW = 1600, drawH = 900;
    let mx = -999, my = -999;
    let rafId = 0, lastFrameTs = 0;
    let motionOn = !reduceMotion;
    try {
      const saved = localStorage.getItem(MOTION_KEY);
      if (saved === '0') motionOn = false;
      else if (saved === '1') motionOn = true;
    } catch { /* ignore */ }

    const bustImg = new Image();
    let imgReady = false;
    bustImg.onload = () => { imgReady = true; computeLayout(); drawFrame(performance.now()); };
    bustImg.src = 'assets/console-dither-bg.png';

    // Convert normalized image coords (0..1) on assets/console-dither-bg.png into live viewport pixels
    const imgPt = (nx, ny) => ({ x: drawX + nx * drawW, y: drawY + ny * drawH });

    const SHARD_COUNT = isTouch ? 150 : 280;
    const DUST_COUNT = isTouch ? 36 : 72;
    const shards = [];
    const dust = [];

    function spawnShard(seedRandomT = false) {
      const goingUp = Math.random() < 0.42;
      return {
        t: seedRandomT ? Math.random() : (goingUp ? Math.random() * 0.14 : Math.random() * 0.14),
        dir: goingUp ? -1 : 1,
        speed: 0.011 + Math.random() * 0.024,
        lane: (Math.random() - 0.5) * 2.0,
        curve: (Math.random() - 0.5) * 0.09,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleFreq: 3.5 + Math.random() * 5.0,
        size: Math.random() < 0.62 ? 2 : (Math.random() < 0.78 ? 4 : 6),
        shape: Math.floor(Math.random() * 3), // 0 = jagged sliver, 1 = square pixel, 2 = angular shard
        tone: Math.random() < 0.56 ? 1 : (Math.random() < 0.94 ? 0 : 2), // 1 = stark white, 0 = pitch black, 2 = rare crimson micro-spark
        jitter: 0.5 + Math.random() * 1.4,
      };
    }

    function spawnDust() {
      return {
        x: Math.random(),
        y: Math.random(),
        vx: -0.00025 - Math.random() * 0.00045,
        vy: (Math.random() - 0.5) * 0.00025,
        size: Math.random() < 0.75 ? 2 : 3,
        alpha: 0.10 + Math.random() * 0.24,
      };
    }

    for (let i = 0; i < SHARD_COUNT; i += 1) shards.push(spawnShard(true));
    for (let i = 0; i < DUST_COUNT; i += 1) dust.push(spawnDust());

    function computeLayout() {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;

      const aspect = 1600 / 900;
      if (w / h >= aspect) {
        drawW = w;
        drawH = w / aspect;
        drawX = 0;
        drawY = h - drawH;
      } else {
        // Portrait mobile / narrow tablet: anchor the fractured bust & white tablet visibly on right-bottom
        drawH = h * (w < 640 ? 0.86 : 1.0);
        drawW = drawH * aspect;
        drawX = w - drawW * (w < 640 ? 0.96 : 0.98);
        drawY = h - drawH;
      }
    }

    function snap2(v) { return Math.round(v * 0.5) * 2; }

    function drawFrame(nowTs) {
      ctx.fillStyle = '#050507';
      ctx.fillRect(0, 0, w, h);

      // 1. Subtle 1-bit monochrome ambient void dust across left/center darkroom
      for (let i = 0; i < dust.length; i += 1) {
        const d = dust[i];
        if (motionOn) {
          d.x += d.vx;
          d.y += d.vy;
          if (d.x < -0.02) { d.x = 1.02; d.y = Math.random(); }
          if (d.y < -0.02) d.y = 1.02;
          if (d.y > 1.02) d.y = -0.02;
        }
        let px = d.x * w;
        let py = d.y * h;
        if (!isTouch && mx > 0) {
          const dx = px - mx;
          const dy = py - my;
          const dist = Math.hypot(dx, dy);
          if (dist < 130 && dist > 1) {
            const push = (1 - dist / 130) * 14;
            px += (dx / dist) * push;
            py += (dy / dist) * push;
          }
        }
        ctx.fillStyle = `rgba(244, 243, 240, ${d.alpha.toFixed(2)})`;
        ctx.fillRect(snap2(px), snap2(py), d.size, d.size);
      }

      // 2. Anchored 1-bit Bayer-dithered fractured bust + angled glowing white tablet
      if (imgReady) {
        ctx.save();
        ctx.globalAlpha = w < 640 ? 0.42 : 0.62;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(bustImg, Math.round(drawX), Math.round(drawY), Math.round(drawW), Math.round(drawH));
        ctx.restore();
      }

      // 3. Hypnotic 18fps pixel-art churning shard plume between hollowed face cavity & glowing white screen
      const cav = imgPt(0.742, 0.435);
      const scrA = imgPt(0.628, 0.682);
      const scrB = imgPt(0.790, 0.798);
      const timeSec = nowTs * 0.001;
      const spreadScale = Math.max(drawW, 900) * 0.048;

      for (let i = 0; i < shards.length; i += 1) {
        const s = shards[i];
        if (motionOn) {
          s.t += s.speed;
          if (s.t >= 1) {
            shards[i] = spawnShard(false);
            continue;
          }
        }
        // Parameter u runs from face cavity (0) -> white tablet screen (1)
        const u = s.dir === 1 ? s.t : (1 - s.t);
        const scrFrac = 0.14 + ((s.lane + 1) * 0.38);
        const tx = scrA.x + (scrB.x - scrA.x) * scrFrac;
        const ty = scrA.y + (scrB.y - scrA.y) * scrFrac;

        // Swirl plume expands dramatically in mid-air like "Endless Mindless"
        const envelope = Math.sin(u * Math.PI);
        const swirl = Math.sin(timeSec * s.wobbleFreq + s.wobblePhase + u * 6.0) * spreadScale * envelope;
        const spreadX = s.lane * spreadScale * (0.35 + envelope * 1.18) + swirl * 0.55;
        const spreadY = s.curve * drawH * envelope + Math.cos(timeSec * 4.2 + s.wobblePhase) * 3.5;

        let sx = cav.x + (tx - cav.x) * u + spreadX;
        let sy = cav.y + (ty - cav.y) * u + spreadY;

        if (!isTouch && mx > 0) {
          const dx = sx - mx;
          const dy = sy - my;
          const dist = Math.hypot(dx, dy);
          if (dist < 140 && dist > 1) {
            const f = (1 - dist / 140) * 20;
            sx += (dx / dist) * f;
            sy += (dy / dist) * f;
          }
        }

        const ix = snap2(sx);
        const iy = snap2(sy);

        if (s.tone === 1) ctx.fillStyle = '#f4f3f0';
        else if (s.tone === 0) ctx.fillStyle = '#050507';
        else ctx.fillStyle = '#e11d48';

        if (s.shape === 0) {
          ctx.fillRect(ix, iy, s.size + 2, Math.max(2, s.size - 2));
        } else if (s.shape === 1) {
          ctx.fillRect(ix, iy, s.size, s.size);
        } else {
          ctx.beginPath();
          ctx.moveTo(ix, iy);
          ctx.lineTo(ix + s.size + 1, iy + 2);
          ctx.lineTo(ix + 1, iy + s.size + 1);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 4. Rapid 1-bit pixel flecks shimmering along the glowing white tablet screen edge
      if (imgReady) {
        const fleckCount = isTouch ? 14 : 26;
        for (let f = 0; f < fleckCount; f += 1) {
          const k = ((f * 0.371 + Math.floor(timeSec * 14) * 0.137) % 1);
          const fx = snap2(scrA.x + (scrB.x - scrA.x) * k + (Math.random() - 0.5) * 6);
          const fy = snap2(scrA.y + (scrB.y - scrA.y) * k - 2 - Math.random() * 12);
          ctx.fillStyle = f % 3 === 0 ? '#050507' : '#ffffff';
          ctx.fillRect(fx, fy, f % 2 === 0 ? 4 : 2, 2);
        }
      }

      // Soft left-side darkroom readability vignette so text/cards on left remain ultra-crisp
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, 'rgba(5, 5, 7, 0.72)');
      grad.addColorStop(0.55, 'rgba(5, 5, 7, 0.28)');
      grad.addColorStop(1, 'rgba(5, 5, 7, 0.08)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    function loop(ts) {
      rafId = requestAnimationFrame(loop);
      if (document.hidden) return;
      // Authentic 18fps pixel-art GIF cadence (~55ms/frame) — razor crisp & ultra-low CPU
      if (ts - lastFrameTs < 55) return;
      lastFrameTs = ts;
      drawFrame(ts);
    }

    function startLoop() {
      if (!rafId && motionOn) rafId = requestAnimationFrame(loop);
      else if (!motionOn) drawFrame(performance.now());
    }

    function stopLoop() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }

    setBgMotionEnabled = (enabled) => {
      motionOn = Boolean(enabled);
      try { localStorage.setItem(MOTION_KEY, motionOn ? '1' : '0'); } catch { /* ignore */ }
      if (motionOn) startLoop();
      else { stopLoop(); drawFrame(performance.now()); }
    };

    computeLayout();
    startLoop();
    window.addEventListener('resize', () => { computeLayout(); drawFrame(performance.now()); }, { passive: true });
    if (!isTouch) {
      window.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
      window.addEventListener('pointerleave', () => { mx = -999; my = -999; });
    }
  })();

  /* ---------- Utilities ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  const fmtTime = (iso) => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch { return iso || ''; }
  };

  const fmtTimeShort = (iso) => {
    try {
      const d = new Date(iso);
      const now = Date.now();
      const diff = Math.max(0, Math.floor((now - d.getTime()) / 1000));
      if (diff < 60) return `${diff}s ago`;
      if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
      if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
      return new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short' }).format(d);
    } catch { return ''; }
  };

  const wibDayFmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const toWibDay = (dateOrIso) => {
    try { return wibDayFmt.format(new Date(dateOrIso)); } catch { return ''; }
  };

  // Live WIB Clock in left rail
  const clockFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  function tickClock() {
    const el = $('#wib-clock');
    if (el && !document.hidden) el.textContent = `${clockFmt.format(new Date())} WIB`;
  }
  setInterval(tickClock, 1000);
  tickClock();

  // Smooth rolling number transition (natural cubic-out, never bouncy)
  function rollNumber(id, target) {
    const el = $(`#${id}`);
    if (!el) return;
    const prev = typeof state.kpiPrev[id] === 'number' ? state.kpiPrev[id] : 0;
    state.kpiPrev[id] = target;
    if (reduceMotion || prev === target) {
      el.textContent = String(target);
      return;
    }
    const t0 = performance.now();
    const dur = 420;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(prev + (target - prev) * eased));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  let toastTimer = 0;
  function showToast(msg) {
    const el = $('#console-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3400);
  }

  function setAuthStatus(msg, kind) {
    const el = $('#auth-status');
    if (!el) return;
    el.textContent = msg;
    el.dataset.state = kind || '';
    el.hidden = !msg;
  }

  function setRealtimePill(label, ok) {
    const el = $('#rt-status');
    if (!el) return;
    el.innerHTML = `<i class="status-dot ${ok ? 'dot-emerald' : 'dot-muted'}" aria-hidden="true"></i>${esc(label)}`;
  }

  function logUnauthorizedEmail(emailTried) {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      fetch(INGEST_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          kind: 'admin_probe',
          attempted_path: 'owner-console-unauthorized-email',
          attempted_email: String(emailTried || '').slice(0, 160),
          referrer: document.referrer || 'Direct',
          timezone: tz,
        }),
      }).catch(() => {});
    } catch { /* ignore */ }
  }

  async function getAccessToken() {
    const { data } = await sb.auth.getSession();
    return data?.session?.access_token || null;
  }

  /* ---------- Auth Vault Interactions ---------- */
  const segWrap = $('.seg-tabs');
  $$('[data-auth-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.authTab;
      if (segWrap) segWrap.dataset.active = tab;
      $$('[data-auth-tab]').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      $('#login-password-form').hidden = tab !== 'password';
      $('#login-otp-panel').hidden = tab !== 'otp';
      setAuthStatus('', '');
    });
  });

  $('#login-password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = ($('#pw-email').value || '').trim().toLowerCase();
    const password = $('#pw-pass').value || '';
    if (email !== OWNER_EMAIL) {
      logUnauthorizedEmail(email);
      setAuthStatus('Access Denied — Email bukan akun owner. Percobaan ini dicatat di log keamanan.', 'error');
      return;
    }
    if (!password) { setAuthStatus('Masukkan password owner Anda.', 'error'); return; }
    const btn = $('#pw-submit');
    btn.disabled = true;
    setAuthStatus('Memverifikasi kredensial owner…', 'info');
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    btn.disabled = false;
    if (error || !data?.user) {
      setAuthStatus(error?.message || 'Login gagal. Periksa kembali email & password Anda.', 'error');
      return;
    }
    await handleVerifiedSession(data.session);
  });

  $('#otp-send-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = ($('#otp-email').value || '').trim().toLowerCase();
    if (email !== OWNER_EMAIL) {
      logUnauthorizedEmail(email);
      setAuthStatus('Access Denied — Hanya email owner terverifikasi yang diizinkan.', 'error');
      return;
    }
    const btn = $('#otp-send-btn');
    btn.disabled = true;
    setAuthStatus('Mengirim kode verifikasi (OTP) ke email owner…', 'info');
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${location.origin}${location.pathname}` },
    });
    btn.disabled = false;
    if (error) { setAuthStatus(`Gagal mengirim OTP: ${error.message}`, 'error'); return; }
    $('#otp-verify-form').hidden = false;
    setAuthStatus('Kode OTP terkirim ke alfanhanifdwiputra@students.amikom.ac.id. Masukkan kodenya di bawah.', 'success');
    $('#otp-code')?.focus();
  });

  $('#otp-verify-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = ($('#otp-email').value || OWNER_EMAIL).trim().toLowerCase();
    const token = ($('#otp-code').value || '').trim().replace(/\s+/g, '');
    if (email !== OWNER_EMAIL) { logUnauthorizedEmail(email); setAuthStatus('Access Denied.', 'error'); return; }
    if (token.length < 6) { setAuthStatus('Masukkan kode verifikasi dari email Anda.', 'error'); return; }
    const btn = $('#otp-verify-btn');
    btn.disabled = true;
    setAuthStatus('Memverifikasi kode OTP…', 'info');
    const { data, error } = await sb.auth.verifyOtp({ email, token, type: 'email' });
    btn.disabled = false;
    if (error || !data?.session) {
      setAuthStatus(error?.message || 'Kode OTP tidak valid atau sudah kedaluwarsa.', 'error');
      return;
    }
    await handleVerifiedSession(data.session);
  });

  /* ---------- Session Verification & Single-Boot Guard ---------- */
  async function handleVerifiedSession(session) {
    if (!session?.user) { lockConsole(); return; }
    if (state.bootedUserId === session.user.id || state.booting) return;
    state.booting = true;

    try {
      const { data: userRes, error: userErr } = await sb.auth.getUser();
      const user = userRes?.user;
      if (userErr || !user || (user.email || '').toLowerCase() !== OWNER_EMAIL) {
        if (user?.email) logUnauthorizedEmail(user.email);
        await sb.auth.signOut();
        lockConsole('Access Denied — Session rejected by owner policy.');
        return;
      }

      state.bootedUserId = user.id;
      $('#auth-gate').hidden = true;
      $('#dashboard-app').hidden = false;
      $('#owner-email-label').textContent = user.email;
      const tog = $('#toggle-ignore-self');
      if (tog) {
        try { tog.checked = localStorage.getItem(IGNORE_KEY) === '1'; } catch { /* ignore */ }
      }
      const mTog = $('#toggle-bg-motion');
      if (mTog) {
        try {
          const savedM = localStorage.getItem(MOTION_KEY);
          mTog.checked = savedM === null ? !reduceMotion : savedM === '1';
        } catch { mTog.checked = !reduceMotion; }
      }

      await Promise.all([loadAllData(), checkEmailEngineStatus()]);
      subscribeRealtime();
      startAutoLiveSync();
    } finally {
      state.booting = false;
    }
  }

  function lockConsole(errMsg) {
    if (state.rtChannel) {
      sb.removeChannel(state.rtChannel);
      state.rtChannel = null;
    }
    if (state.syncTimer) { clearInterval(state.syncTimer); state.syncTimer = 0; }
    if (state.relTimer) { clearInterval(state.relTimer); state.relTimer = 0; }
    state.bootedUserId = null;
    state.booting = false;
    state.visits = [];
    state.messages = [];
    state.repliesByMsg.clear();
    state.probes = [];
    state.blocklist = [];
    state.spamEvents = [];
    state.selectedMsgId = null;
    state.activeChatId = null;
    $('#dashboard-app').hidden = true;
    $('#auth-gate').hidden = false;
    if (errMsg) setAuthStatus(errMsg, 'error');
  }

  /* ---------- Navigation & Mobile Drawer ---------- */
  function setRailOpen(open) {
    $('#rail')?.classList.toggle('is-open', open);
    const scrim = $('#rail-scrim');
    if (scrim) scrim.hidden = !open;
  }
  $('#btn-rail-open')?.addEventListener('click', () => setRailOpen(true));
  $('#btn-rail-close')?.addEventListener('click', () => setRailOpen(false));
  $('#rail-scrim')?.addEventListener('click', () => setRailOpen(false));

  function switchView(viewName) {
    if (!VIEW_META[viewName]) return;
    state.view = viewName;
    $$('[data-view]').forEach((b) => {
      const on = b.dataset.view === viewName;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    Object.keys(VIEW_META).forEach((k) => {
      const el = $(`#view-${k}`);
      if (!el) return;
      el.hidden = k !== viewName;
      if (k === viewName) {
        el.classList.remove('is-active');
        void el.offsetWidth;
        el.classList.add('is-active');
      }
    });
    $('#stage-crumb').textContent = VIEW_META[viewName].crumb;
    $('#stage-title').textContent = VIEW_META[viewName].title;
    setRailOpen(false);
    if (viewName === 'overview') requestAnimationFrame(() => renderTrafficChart());
    if (viewName === 'messages') {
      if (!state.selectedMsgId && state.messages.length) state.selectedMsgId = state.messages[0].id;
      renderInbox();
    }
    if (viewName === 'chat') {
      if (!state.activeChatId && state.messages.length && !isTouch) {
        const sorted = getSortedChats('');
        state.activeChatId = sorted[0]?.id || state.messages[0].id;
      }
      renderLiveChatContacts();
      renderLiveChatRoom();
    }
  }

  function openPrivateChat(msgId) {
    const msg = state.messages.find((m) => m.id === msgId);
    if (!msg) return;
    state.selectedMsgId = msgId;
    state.activeChatId = msgId;
    if (!msg.is_read) {
      msg.is_read = true;
      if (msg.status === 'new') msg.status = 'read';
      sb.from('contact_messages').update({ is_read: true, status: msg.status }).eq('id', msgId).then(() => renderKPIs());
    }
    switchView('chat');
    $('#wa-app-shell')?.classList.add('is-mobile-room');
    renderLiveChatContacts();
    renderLiveChatRoom();
    const ta = $(`[data-reply-form="${msgId}"] textarea[name="reply_body"]`);
    if (ta && !isTouch) ta.focus();
  }

  $$('[data-view]').forEach((b) => b.addEventListener('click', () => switchView(b.dataset.view)));
  $$('[data-jump-view]').forEach((el) => {
    const go = () => switchView(el.dataset.jumpView);
    el.addEventListener('click', go);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  /* ---------- Data Fetching ---------- */
  function indexReplies(rows) {
    const map = new Map();
    (rows || []).forEach((r) => {
      if (!map.has(r.message_id)) map.set(r.message_id, []);
      map.get(r.message_id).push(r);
    });
    state.repliesByMsg = map;
  }

  async function loadAllData() {
    const [vRes, mRes, rRes, pRes, bRes, sRes] = await Promise.all([
      sb.from('site_visits').select('*').order('created_at', { ascending: false }).limit(500),
      sb.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(200),
      sb.from('message_replies').select('*').order('created_at', { ascending: true }).limit(500),
      sb.from('admin_probes').select('*').order('created_at', { ascending: false }).limit(200),
      sb.from('spam_blocklist').select('*').order('created_at', { ascending: false }).limit(200),
      sb.from('spam_events').select('*').order('created_at', { ascending: false }).limit(200),
    ]);

    const err = vRes.error || mRes.error || rRes.error || pRes.error;
    if (err) { showToast(`Sync error: ${err.message}`); return; }

    state.visits = vRes.data || [];
    state.messages = mRes.data || [];
    indexReplies(rRes.data || []);
    state.probes = pRes.data || [];
    state.blocklist = bRes.data || [];
    state.spamEvents = sRes.data || [];

    if (!state.selectedMsgId && state.messages.length) state.selectedMsgId = state.messages[0].id;
    if (!state.activeChatId && state.messages.length && !isTouch) state.activeChatId = state.messages[0].id;
    state.lastDataSig = computeDataSig();
    renderAll();
  }

  function computeDataSig() {
    let repTotal = 0;
    let maxRepId = 0;
    state.repliesByMsg.forEach((arr) => {
      repTotal += arr.length;
      arr.forEach((r) => { if (typeof r.id === 'number' && r.id > maxRepId) maxRepId = r.id; });
    });
    const unread = state.messages.filter((m) => !m.is_read).length;
    const locked = state.messages.filter((m) => m.is_locked).length;
    return [
      state.visits.length, state.visits[0]?.id || 0,
      state.messages.length, state.messages[0]?.id || 0, unread, locked,
      repTotal, maxRepId,
      state.probes.length, state.probes[0]?.id || 0,
      state.blocklist.length, state.spamEvents.length, state.spamEvents[0]?.id || 0,
    ].join(':');
  }

  // Zero-refresh resilient silent background sync (catches anything missed when mobile sleeps or on non-WAL tables)
  async function silentDeltaSync() {
    if (!state.bootedUserId || state.syncingSilent || document.hidden) return;
    state.syncingSilent = true;
    try {
      const [vRes, mRes, rRes, pRes, bRes, sRes] = await Promise.all([
        sb.from('site_visits').select('*').order('created_at', { ascending: false }).limit(500),
        sb.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(200),
        sb.from('message_replies').select('*').order('created_at', { ascending: true }).limit(500),
        sb.from('admin_probes').select('*').order('created_at', { ascending: false }).limit(200),
        sb.from('spam_blocklist').select('*').order('created_at', { ascending: false }).limit(200),
        sb.from('spam_events').select('*').order('created_at', { ascending: false }).limit(200),
      ]);
      if (vRes.error || mRes.error || rRes.error) return;

      const prevRepIds = new Set();
      state.repliesByMsg.forEach((arr) => arr.forEach((r) => { if (typeof r.id === 'number') prevRepIds.add(r.id); }));
      const pendingByMsg = new Map();
      state.repliesByMsg.forEach((arr, mid) => {
        const pend = arr.filter((r) => r._pending);
        if (pend.length) pendingByMsg.set(mid, pend);
      });

      const prevMsgIds = new Set(state.messages.map((m) => m.id));
      state.visits = vRes.data || [];
      state.messages = mRes.data || [];
      indexReplies(rRes.data || []);
      // Keep any in-flight optimistic bubbles intact
      pendingByMsg.forEach((pend, mid) => {
        const cur = state.repliesByMsg.get(mid) || [];
        pend.forEach((p) => {
          if (!cur.some((x) => x.sender_role !== 'visitor' && x.reply_body === p.reply_body)) cur.push(p);
        });
        state.repliesByMsg.set(mid, cur);
      });
      state.probes = pRes.data || [];
      state.blocklist = bRes.data || [];
      state.spamEvents = sRes.data || [];

      const nextSig = computeDataSig();
      if (nextSig === state.lastDataSig) return;
      state.lastDataSig = nextSig;

      // Detect brand-new incoming visitor message or reply for subtle chime
      const hasNewMsg = state.messages.some((m) => !prevMsgIds.has(m.id));
      const hasNewVisitorRep = (rRes.data || []).some((r) => r.sender_role === 'visitor' && !prevRepIds.has(r.id));
      if (hasNewMsg || hasNewVisitorRep) playIncomingChime();

      renderOverview();
      renderInboxListOnly();
      renderInboxInspector();
      renderLiveChatContacts();
      if (state.activeChatId) {
        renderWaStream(state.activeChatId, false);
        syncWaModePill(state.activeChatId);
      }
      renderActivity();
      renderProbes();
      renderSpamShield();
    } catch { /* ignore transient offline */ } finally {
      state.syncingSilent = false;
    }
  }

  function startAutoLiveSync() {
    if (state.syncTimer) clearInterval(state.syncTimer);
    if (state.relTimer) clearInterval(state.relTimer);
    // Silent full-state freshness sync every 6s while visible (zero flicker, never resets typed input)
    state.syncTimer = window.setInterval(silentDeltaSync, 6000);
    // Keep relative timestamps ('1m ago' -> '2m ago') ticking live
    state.relTimer = window.setInterval(() => {
      if (!document.hidden && state.bootedUserId) {
        renderInboxListOnly();
        renderLiveChatContacts();
        renderRecentPulse();
      }
    }, 30000);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.bootedUserId) {
      silentDeltaSync();
      if (!state.rtChannel) subscribeRealtime();
    }
  });
  window.addEventListener('online', () => {
    if (state.bootedUserId) {
      setRealtimePill('RECONNECTING', false);
      if (state.rtChannel) { sb.removeChannel(state.rtChannel); state.rtChannel = null; }
      subscribeRealtime();
      silentDeltaSync();
    }
  });

  async function checkEmailEngineStatus() {
    const badge = $('#email-engine-badge');
    const txt = $('#email-engine-text');
    const note = $('#email-setup-note');
    const pill = $('#header-email-pill');
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(REPLY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ mode: 'status' }),
      });
      const data = await res.json().catch(() => ({}));
      state.emailEngine = {
        configured: Boolean(data.email_configured),
        provider: data.provider || 'none',
        from: data.from || null,
      };
      if (state.emailEngine.configured) {
        if (badge) { badge.className = 'tag tag-ok'; badge.textContent = 'ACTIVE'; }
        if (txt) txt.textContent = `Auto-email via ${String(state.emailEngine.provider).toUpperCase()} (${state.emailEngine.from || 'hello@alfanhanif.my.id'})`;
        if (note) note.hidden = true;
        if (pill) { pill.className = 'email-pill is-active'; pill.textContent = `Auto-Email: ${String(state.emailEngine.provider).toUpperCase()} ✓`; }
      } else {
        if (badge) { badge.className = 'tag tag-warn'; badge.textContent = 'SETUP NEEDED'; }
        if (txt) txt.textContent = 'RESEND_API_KEY belum dipasang di Supabase Edge Function Secrets.';
        if (note) note.hidden = false;
        if (pill) { pill.className = 'email-pill is-warn'; pill.textContent = 'Auto-Email: Needs Key'; }
      }
    } catch {
      if (pill) { pill.className = 'email-pill is-warn'; pill.textContent = 'Auto-Email: Offline'; }
    }
  }

  function subscribeRealtime() {
    if (state.rtChannel) return;
    setRealtimePill('CONNECTING', false);
    state.rtChannel = sb
      .channel('owner-live-feed')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'site_visits' }, (payload) => {
        if (!payload.new || state.visits.some((v) => v.id === payload.new.id)) return;
        state.visits.unshift(payload.new);
        if (state.visits.length > 500) state.visits.pop();
        renderOverview();
        renderActivity();
        showToast(`Visitor: ${payload.new.page_path} (${payload.new.country || 'Unknown'})`);
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'site_visits' }, (payload) => {
        const oldId = payload.old?.id;
        if (!oldId) return;
        state.visits = state.visits.filter((v) => v.id !== oldId);
        state.lastDataSig = computeDataSig();
        renderOverview();
        renderActivity();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'contact_messages' }, (payload) => {
        if (!payload.new || state.messages.some((m) => m.id === payload.new.id)) return;
        state.messages.unshift(payload.new);
        if (!state.selectedMsgId) state.selectedMsgId = payload.new.id;
        state.lastDataSig = computeDataSig();
        playIncomingChime();
        renderOverview();
        renderInbox();
        renderLiveChatContacts();
        showToast(`Pesan baru dari ${payload.new.sender_name}`);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'contact_messages' }, (payload) => {
        if (!payload.new) return;
        const idx = state.messages.findIndex((m) => m.id === payload.new.id);
        if (idx > -1) state.messages[idx] = payload.new;
        state.lastDataSig = computeDataSig();
        renderOverview();
        renderInboxListOnly();
        renderInboxInspector();
        renderLiveChatContacts();
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'contact_messages' }, (payload) => {
        const oldId = payload.old?.id;
        if (!oldId) return;
        state.messages = state.messages.filter((m) => m.id !== oldId);
        state.repliesByMsg.delete(oldId);
        state.lastDataSig = computeDataSig();
        renderOverview();
        renderInbox();
        renderLiveChatContacts();
        if (state.activeChatId === oldId) { state.activeChatId = null; renderLiveChatRoom(); }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'message_replies' }, (payload) => {
        const rep = payload.new;
        if (!rep) return;
        const list = state.repliesByMsg.get(rep.message_id) || [];
        if (!list.some((x) => x.id === rep.id)) {
          const pendingIdx = rep.sender_role !== 'visitor'
            ? list.findIndex((x) => x._pending && x.reply_body === rep.reply_body)
            : -1;
          if (pendingIdx > -1) list[pendingIdx] = rep;
          else list.push(rep);
          state.repliesByMsg.set(rep.message_id, list);
          state.lastDataSig = computeDataSig();
          renderInboxListOnly();
          renderInboxInspector();
          renderLiveChatContacts();
          if (state.activeChatId === rep.message_id) {
            renderWaStream(rep.message_id, true);
            syncWaModePill(rep.message_id);
          }
          if (rep.sender_role === 'visitor') {
            playIncomingChime();
            showToast(`Chat masuk dari ${rep.sender_name || 'visitor'}!`);
          }
        }
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'message_replies' }, (payload) => {
        const oldId = payload.old?.id;
        if (!oldId) return;
        let touchedMsgId = null;
        state.repliesByMsg.forEach((arr, mid) => {
          const next = arr.filter((r) => r.id !== oldId);
          if (next.length !== arr.length) {
            state.repliesByMsg.set(mid, next);
            touchedMsgId = mid;
          }
        });
        if (touchedMsgId !== null) {
          state.lastDataSig = computeDataSig();
          renderInboxListOnly();
          renderInboxInspector();
          renderLiveChatContacts();
          if (state.activeChatId === touchedMsgId) renderWaStream(touchedMsgId, false);
        }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'admin_probes' }, (payload) => {
        if (!payload.new || state.probes.some((p) => p.id === payload.new.id)) return;
        state.probes.unshift(payload.new);
        state.lastDataSig = computeDataSig();
        renderOverview();
        renderProbes();
        showToast(`Blocked /admin probe from ${payload.new.ip_address || 'unknown'}`);
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'admin_probes' }, (payload) => {
        const oldId = payload.old?.id;
        if (!oldId) return;
        state.probes = state.probes.filter((p) => p.id !== oldId);
        state.lastDataSig = computeDataSig();
        renderOverview();
        renderProbes();
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setRealtimePill('LIVE', true);
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setRealtimePill('AUTO-SYNC', false);
          if (state.bootedUserId) {
            setTimeout(() => {
              if (state.bootedUserId && state.rtChannel) {
                sb.removeChannel(state.rtChannel);
                state.rtChannel = null;
                subscribeRealtime();
              }
            }, 6000);
          }
        }
      });
  }

  /* ---------- Render All ---------- */
  function renderAll() {
    renderOverview();
    renderInbox();
    renderLiveChatContacts();
    renderLiveChatRoom();
    renderActivity();
    renderProbes();
    renderSpamShield();
  }

  function renderOverview() {
    renderKPIs();
    renderTrafficChart();
    renderRecentPulse();
    renderBreakdowns();
  }

  function renderKPIs() {
    const pageviews = state.visits.filter((v) => v.event_type === 'pageview').length;
    const uniqueVisitors = new Set(state.visits.map((v) => v.visitor_hash)).size;
    const uniqueSessions = new Set(state.visits.map((v) => v.session_id)).size;
    const dayAgo = Date.now() - 86_400_000;
    const todayCount = state.visits.filter((v) => new Date(v.created_at).getTime() >= dayAgo).length;
    const unread = state.messages.filter((m) => !m.is_read).length;

    const darkCnt = state.visits.filter((v) => v.theme === 'darkness').length;
    const classicCnt = state.visits.filter((v) => v.theme === 'classic').length;
    const totalTheme = darkCnt + classicCnt;
    const darkPct = totalTheme ? Math.round((darkCnt / totalTheme) * 100) : 0;

    const mobCnt = state.visits.filter((v) => v.device_type === 'mobile').length;
    const deskCnt = state.visits.filter((v) => v.device_type === 'desktop').length;

    rollNumber('kpi-visits', pageviews);
    rollNumber('kpi-unique', uniqueVisitors);
    rollNumber('kpi-today', todayCount);
    rollNumber('kpi-unread', unread);
    rollNumber('kpi-probes', state.probes.length);

    $('#kpi-events-sub').textContent = `${state.visits.length} tracked events`;
    $('#kpi-sessions-sub').textContent = `${uniqueSessions} sessions`;
    $('#kpi-theme-sub').textContent = totalTheme ? `${darkPct}% Darkness · ${100 - darkPct}% Classic` : 'No theme data yet';
    $('#kpi-msg-total-sub').textContent = `${state.messages.length} total messages`;
    $('#kpi-device-sub').textContent = `${mobCnt} mobile · ${deskCnt} desktop`;
    $('#kpi-unread-card').classList.toggle('has-unread', unread > 0);

    const msgBadge = $('#nav-badge-msg');
    if (msgBadge) {
      msgBadge.textContent = unread > 0 ? String(unread) : String(state.messages.length);
      msgBadge.classList.toggle('has-alert', unread > 0);
    }
    const chatBadge = $('#nav-badge-chat');
    if (chatBadge) {
      chatBadge.textContent = unread > 0 ? String(unread) : String(state.messages.length);
      chatBadge.classList.toggle('has-alert', unread > 0);
    }
    $('#nav-badge-act').textContent = String(state.visits.length);
    $('#nav-badge-sec').textContent = String(state.probes.length + state.spamEvents.length);
  }

  /* ---------- Interactive Stipple Editorial 14-Day WIB Chart ---------- */
  function renderTrafficChart() {
    const canvas = $('#traffic-chart');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    const W = Math.round(rect.width);
    const H = 220;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const days = [];
    const now = Date.now();
    for (let i = 13; i >= 0; i--) {
      const ts = now - i * 86_400_000;
      const key = toWibDay(ts);
      const parts = key.split('-');
      const label = parts.length === 3 ? `${parts[2]}/${parts[1]}` : key;
      days.push({ key, label, visits: 0, msgs: 0, cx: 0 });
    }
    const byKey = Object.fromEntries(days.map((d) => [d.key, d]));
    state.visits.forEach((v) => { const k = toWibDay(v.created_at); if (byKey[k]) byKey[k].visits += 1; });
    state.messages.forEach((m) => { const k = toWibDay(m.created_at); if (byKey[k]) byKey[k].msgs += 1; });

    const maxV = Math.max(4, ...days.map((d) => d.visits));
    const padL = 34, padR = 14, padT = 22, padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const slot = plotW / days.length;
    const barW = Math.max(8, Math.min(26, slot * 0.56));

    // Hairline horizontal guides
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#62606e';
    for (let g = 0; g <= 4; g++) {
      const y = Math.round(padT + (plotH * g) / 4) + 0.5;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(W - padR, y);
      ctx.stroke();
      ctx.fillText(String(Math.round(maxV * (1 - g / 4))), 2, y + 3);
    }

    // Stippled monochrome bars with crisp top cap + ember message marker
    const lastCx = padL + slot * (days.length - 1) + slot * 0.5;
    const minLabelGap = W < 440 ? 44 : 38;
    let lastDrawnLabelX = -999;

    days.forEach((d, idx) => {
      const cx = padL + slot * idx + slot * 0.5;
      d.cx = cx;
      const isHover = state.chartHoverIdx === idx;
      const bh = d.visits > 0 ? Math.max(5, (d.visits / maxV) * plotH) : 2;
      const x = Math.round(cx - barW * 0.5);
      const y = Math.round(padT + plotH - bh);

      if (isHover) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.fillRect(Math.round(padL + slot * idx), padT, Math.round(slot), plotH);
      }

      if (d.visits > 0) {
        // Subtle editorial fill + micro-stipple texture matching Darkness aesthetic
        ctx.fillStyle = isHover ? 'rgba(244, 243, 240, 0.28)' : 'rgba(244, 243, 240, 0.14)';
        ctx.fillRect(x, y, Math.round(barW), Math.round(bh));

        ctx.fillStyle = isHover ? '#ffffff' : 'rgba(244, 243, 240, 0.72)';
        for (let py = y + 3; py < padT + plotH - 1; py += 4) {
          for (let px = x + 2; px < x + barW - 2; px += 4) {
            if (((px * 7 + py * 13) & 3) !== 0) ctx.fillRect(px, py, 1.4, 1.4);
          }
        }
        // Crisp 2px top ruler cap
        ctx.fillStyle = isHover ? '#e11d48' : '#f4f3f0';
        ctx.fillRect(x, y, Math.round(barW), 2);
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(x, padT + plotH - 2, Math.round(barW), 2);
      }

      if (d.msgs > 0) {
        ctx.fillStyle = '#e11d48';
        ctx.beginPath();
        ctx.arc(cx, Math.max(padT + 5, y - 7), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      const isLast = idx === days.length - 1;
      const canDrawMid = (cx - lastDrawnLabelX >= minLabelGap) && (lastCx - cx >= minLabelGap);
      if (idx === 0 || isLast || canDrawMid) {
        ctx.fillStyle = isHover ? '#f4f3f0' : '#73717f';
        ctx.textAlign = isLast ? 'right' : (idx === 0 ? 'left' : 'center');
        ctx.fillText(d.label, isLast ? W - padR : (idx === 0 ? padL : cx), H - 9);
        lastDrawnLabelX = cx;
      }
    });
    ctx.textAlign = 'left';
    state.chartDays = days;
  }

  // Chart interactive hover crosshair + tooltip
  const chartCanvas = $('#traffic-chart');
  const chartTip = $('#chart-tip');
  if (chartCanvas && chartTip) {
    chartCanvas.addEventListener('pointermove', (e) => {
      if (!state.chartDays.length) return;
      const r = chartCanvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      let best = -1, bestDist = 9999;
      state.chartDays.forEach((d, i) => {
        const dist = Math.abs(d.cx - x);
        if (dist < bestDist) { bestDist = dist; best = i; }
      });
      if (best !== state.chartHoverIdx) {
        state.chartHoverIdx = best;
        renderTrafficChart();
      }
      const d = state.chartDays[best];
      if (d) {
        chartTip.hidden = false;
        chartTip.innerHTML = `<strong>${esc(d.key)}</strong><br/>${d.visits} events · ${d.msgs} msg`;
        const clampedX = Math.max(66, Math.min(r.width - 66, d.cx));
        chartTip.style.left = `${clampedX}px`;
      }
    }, { passive: true });
    chartCanvas.addEventListener('pointerleave', () => {
      state.chartHoverIdx = -1;
      chartTip.hidden = true;
      renderTrafficChart();
    });
  }

  function renderRecentPulse() {
    const ul = $('#recent-pulse-list');
    if (!ul) return;
    const items = state.visits.slice(0, 7);
    if (!items.length) {
      ul.innerHTML = '<li class="empty-state">Waiting for live visitors on alfanhanif.my.id…</li>';
      return;
    }
    ul.innerHTML = items.map((v) => `
      <li class="pulse-item">
        <span class="tag ${v.event_type === 'message_sent' ? 'tag-ok' : (v.event_type === 'pageview' ? 'tag-info' : '')}">${esc(v.event_type.replace('_', ' '))}</span>
        <div class="pulse-main">
          <strong>${esc(v.event_detail || v.page_path)}</strong>
          <span>${esc(v.country || 'Unknown')} · ${esc(v.device_type)} · ${esc(v.browser || '-')}</span>
        </div>
        <span class="pulse-time">${esc(fmtTimeShort(v.created_at))}</span>
        <button class="pulse-del-btn" type="button" data-del-visit="${v.id}" title="Hapus log ini" aria-label="Hapus log">×</button>
      </li>
    `).join('');
  }

  function renderMeterList(el, mapObj) {
    if (!el) return;
    const rows = Object.entries(mapObj).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (!rows.length) {
      el.innerHTML = '<li><span class="meter-name" style="color:var(--dim)">No data yet</span></li>';
      return;
    }
    const max = rows[0][1] || 1;
    el.innerHTML = rows.map(([name, cnt]) => `
      <li>
        <div class="meter-row"><span class="meter-name" title="${esc(name)}">${esc(name)}</span><span class="meter-val">${cnt}</span></div>
        <div class="meter-bar"><i style="width:${Math.max(5, Math.round((cnt / max) * 100))}%"></i></div>
      </li>
    `).join('');
  }

  function renderBreakdowns() {
    const pages = {}, devices = {}, interactions = {};
    state.visits.forEach((v) => {
      if (v.event_type === 'pageview') pages[v.page_path || '/'] = (pages[v.page_path || '/'] || 0) + 1;
      const dev = `${v.device_type || 'desktop'} · ${v.browser || 'Other'}`;
      devices[dev] = (devices[dev] || 0) + 1;
      if (v.event_type !== 'pageview') {
        const lbl = `${v.event_type}: ${v.event_detail || v.page_path}`;
        interactions[lbl] = (interactions[lbl] || 0) + 1;
      }
    });
    renderMeterList($('#top-pages-list'), pages);
    renderMeterList($('#top-devices-list'), devices);
    renderMeterList($('#top-events-list'), interactions);
  }

  /* ---------- WhatsApp-Style Live Chat Inbox ---------- */
  const wibClockFmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const wibDateLabelFmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  function fmtClock(iso) {
    try { return wibClockFmt.format(new Date(iso)).replace('.', ':'); } catch { return ''; }
  }

  function fmtDateDivider(iso) {
    try {
      const dayKey = toWibDay(iso);
      const todayKey = toWibDay(Date.now());
      const yestKey = toWibDay(Date.now() - 86_400_000);
      if (dayKey === todayKey) return 'Hari ini';
      if (dayKey === yestKey) return 'Kemarin';
      return wibDateLabelFmt.format(new Date(iso));
    } catch { return ''; }
  }

  function getInitials(name) {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function getLastActivityIso(m) {
    const reps = state.repliesByMsg.get(m.id) || [];
    return reps.length ? reps[reps.length - 1].created_at : m.created_at;
  }

  function shouldSendEmailDefault(msgId) {
    if (state.emailModeByMsg.has(msgId)) return state.emailModeByMsg.get(msgId);
    const reps = state.repliesByMsg.get(msgId) || [];
    const lastEmailRep = [...reps].reverse().find(
      (r) => r.sender_role !== 'visitor' && (r.provider === 'resend' || r.provider === 'brevo') && r.delivery_status === 'sent',
    );
    if (!lastEmailRep) return true;
    // Smart WhatsApp mode: if an email was already sent within 10 min, default rapid follow-ups to instant Live Chat
    return (Date.now() - new Date(lastEmailRep.created_at).getTime()) >= 600_000;
  }

  function playIncomingChime() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const now = ctx.currentTime;
      [660, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.001, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.045, now + i * 0.08 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.18);
      });
      setTimeout(() => ctx.close().catch(() => {}), 500);
    } catch { /* ignore autoplay restriction */ }
  }

  function getFilteredMessages() {
    const q = state.msgQuery.toLowerCase();
    return state.messages
      .filter((m) => {
        if (state.msgFilter === 'unread' && m.is_read) return false;
        if (state.msgFilter === 'starred' && !m.is_starred) return false;
        if (state.msgFilter === 'replied' && m.status !== 'replied') return false;
        if (!q) return true;
        return [m.sender_name, m.sender_email, m.subject, m.message, m.source_page, m.country]
          .some((x) => String(x || '').toLowerCase().includes(q));
      })
      .sort((a, b) => new Date(getLastActivityIso(b)).getTime() - new Date(getLastActivityIso(a)).getTime());
  }

  function renderInboxListOnly() {
    const listBox = $('#msg-list');
    if (!listBox) return;
    const list = getFilteredMessages();

    if (!list.length) {
      listBox.innerHTML = '<div class="empty-state">Belum ada percakapan untuk filter ini.</div>';
      return;
    }

    if (!list.some((m) => m.id === state.selectedMsgId)) {
      state.selectedMsgId = list[0].id;
    }

    listBox.innerHTML = list.map((m) => {
      const sel = m.id === state.selectedMsgId;
      const reps = state.repliesByMsg.get(m.id) || [];
      const lastRep = reps.length ? reps[reps.length - 1] : null;
      const latestText = lastRep ? lastRep.reply_body : m.message;
      const latestTime = lastRep ? lastRep.created_at : m.created_at;
      const lastIsOwner = lastRep && lastRep.sender_role !== 'visitor';
      const ownerPrefix = lastIsOwner
        ? (lastRep.provider === 'live_chat'
          ? '<span class="tick-inline is-chat">✓</span>'
          : '<span class="tick-inline">✓✓</span>')
        : '';

      return `
        <button class="thread-row ${m.is_read ? '' : 'is-unread'} ${sel ? 'is-selected' : ''}" type="button" data-select-msg="${m.id}">
          <span class="wa-avatar ${m.is_read ? '' : 'has-unread'}" aria-hidden="true">${esc(getInitials(m.sender_name))}</span>
          <div class="thread-main">
            <div class="thread-top">
              <span class="thread-sender">${m.is_starred ? '★ ' : ''}${esc(m.sender_name)}</span>
              <span class="thread-time">${esc(fmtTimeShort(latestTime))}</span>
            </div>
            <span class="thread-subject">${esc(m.subject || 'Portfolio Inquiry')}</span>
            <span class="thread-snippet">${ownerPrefix}${esc(latestText)}</span>
            <div class="thread-tags">
              ${!m.is_read ? '<span class="tag tag-new">Unread</span>' : ''}
              ${m.is_locked ? '<span class="tag tag-warn">Locked</span>' : ''}
              <span class="tag">${reps.length + 1} chat</span>
              <span class="tag">${esc(m.country || 'ID')}</span>
            </div>
          </div>
        </button>
      `;
    }).join('');
  }

  function getSortedChats(queryStr) {
    const q = String(queryStr || '').toLowerCase();
    return state.messages
      .filter((m) => {
        if (!q) return true;
        return [m.sender_name, m.sender_email, m.subject, m.message, m.country]
          .some((x) => String(x || '').toLowerCase().includes(q));
      })
      .sort((a, b) => new Date(getLastActivityIso(b)).getTime() - new Date(getLastActivityIso(a)).getTime());
  }

  function renderInbox() {
    renderInboxListOnly();
    renderInboxInspector();
  }

  function renderInboxInspector() {
    const pane = $('#msg-detail-pane');
    if (!pane) return;
    const m = state.messages.find((x) => x.id === state.selectedMsgId);
    if (!m) {
      pane.innerHTML = `
        <div class="empty-detail">
          <span class="empty-glyph" aria-hidden="true">✉</span>
          <h3>Pilih pesan masuk</h3>
          <p>Klik nama pengirim di sebelah kiri lalu tekan <strong>Chat Pribadi (WA)</strong> untuk mulai chat berkelanjutan.</p>
        </div>
      `;
      return;
    }

    const replies = state.repliesByMsg.get(m.id) || [];
    const defSubject = `Re: ${m.subject || 'Portfolio Inquiry'}`;
    const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(m.sender_email)}&su=${encodeURIComponent(defSubject)}`;
    const threadHref = m.thread_token ? `${location.origin}/thread.html?t=${encodeURIComponent(m.thread_token)}` : '';
    const recentReps = replies.slice(-3);

    pane.innerHTML = `
      <div class="inspector-card">
        <div class="inspector-hero-banner">
          <img src="assets/email-hero-strip.jpg" alt="" />
        </div>

        <div class="inspector-user-row">
          <button class="inspector-user-btn" type="button" data-open-wa="${m.id}" title="Klik untuk langsung masuk ke ruang Chat WA dengan ${esc(m.sender_name)}">
            <span class="wa-avatar ${m.is_read ? '' : 'has-unread'}" aria-hidden="true">${esc(getInitials(m.sender_name))}</span>
            <div>
              <strong>${esc(m.sender_name)} →</strong>
              <span>${esc(m.sender_email)} · ${esc(m.subject || 'Portfolio Inquiry')}</span>
            </div>
          </button>
          <div class="inspector-actions">
            <button class="btn btn-ghost btn-sm" type="button" data-msg-act="toggle-read" data-id="${m.id}">${m.is_read ? 'Unread' : 'Read ✓'}</button>
            <button class="btn btn-ghost btn-sm" type="button" data-msg-act="toggle-star" data-id="${m.id}">${m.is_starred ? '★' : '☆'}</button>
            <button class="btn btn-ghost btn-sm" type="button" data-msg-act="toggle-lock" data-id="${m.id}">${m.is_locked ? 'Unlock' : 'Lock'}</button>
            <button class="btn btn-ghost btn-sm btn-danger-soft" type="button" data-msg-act="block-sender" data-id="${m.id}">Block</button>
            <button class="btn btn-ghost btn-sm btn-danger-soft" type="button" data-msg-act="delete" data-id="${m.id}">Del</button>
          </div>
        </div>

        <div class="inspector-cta-strip">
          <div>
            <strong>Chat Pribadi Berkelanjutan (Mode WA)</strong>
            <p>Ngobrol langsung dengan ${esc(m.sender_name)} secara realtime tanpa harus mengisi form reply berulang-ulang.</p>
          </div>
          <button class="btn btn-ember" type="button" data-open-wa="${m.id}">
            <span>💬 Buka Chat Pribadi</span>
            <span class="btn-arrow" aria-hidden="true">→</span>
          </button>
        </div>

        <div>
          <p class="surface-kicker" style="margin-bottom:8px;">PESAN AWAL · ${esc(fmtTime(m.created_at))} WIB · ${esc(m.country || 'ID')} (${esc(m.ip_address || '-')})</p>
          <div class="inspector-msg-box">${esc(m.message)}</div>
        </div>

        ${recentReps.length ? `
          <div class="inspector-preview-list">
            <p class="surface-kicker">CHAT TERBARU (${replies.length} BALASAN)</p>
            ${recentReps.map((r) => `
              <div class="inspector-preview-item">
                <div class="ip-meta">
                  <strong>${esc(r.sender_role === 'visitor' ? (r.sender_name || m.sender_name) : 'Alfan Hanif (Anda)')}</strong>
                  <span>${esc(fmtTime(r.created_at))} WIB</span>
                </div>
                <div>${esc(r.reply_body)}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div class="wa-note-drawer" style="padding:10px 12px;border:1px solid var(--line);">
          <input type="text" placeholder="Catatan pribadi owner…" value="${esc(m.owner_note || '')}" data-note-input="${m.id}" />
          <button class="btn btn-ghost btn-sm" type="button" data-msg-act="save-note" data-id="${m.id}">Simpan Note</button>
          ${threadHref ? `<button class="btn btn-ghost btn-sm" type="button" data-msg-act="copy-thread" data-id="${m.id}">Copy Link</button>` : ''}
          <a class="btn btn-ghost btn-sm" href="${gmailHref}" target="_blank" rel="noopener">Gmail ↗</a>
        </div>
      </div>
    `;
  }

  function renderLiveChatContacts() {
    const listBox = $('#wa-contact-list');
    if (!listBox) return;
    const list = getSortedChats(state.chatQuery);
    if (!list.length) {
      listBox.innerHTML = '<div class="empty-state">Belum ada kontak chat.</div>';
      return;
    }
    listBox.innerHTML = list.map((m) => {
      const sel = m.id === state.activeChatId;
      const reps = state.repliesByMsg.get(m.id) || [];
      const lastRep = reps.length ? reps[reps.length - 1] : null;
      const latestText = lastRep ? lastRep.reply_body : m.message;
      const latestTime = lastRep ? lastRep.created_at : m.created_at;
      const lastIsOwner = lastRep && lastRep.sender_role !== 'visitor';
      const ownerPrefix = lastIsOwner
        ? (lastRep.provider === 'live_chat'
          ? '<span class="tick-inline is-chat">✓</span>'
          : '<span class="tick-inline">✓✓</span>')
        : '';
      return `
        <button class="thread-row ${m.is_read ? '' : 'is-unread'} ${sel ? 'is-selected' : ''}" type="button" data-open-wa="${m.id}">
          <span class="wa-avatar ${m.is_read ? '' : 'has-unread'}" aria-hidden="true">${esc(getInitials(m.sender_name))}</span>
          <div class="thread-main">
            <div class="thread-top">
              <span class="thread-sender">${m.is_starred ? '★ ' : ''}${esc(m.sender_name)}</span>
              <span class="thread-time">${esc(fmtTimeShort(latestTime))}</span>
            </div>
            <span class="thread-subject">${esc(m.subject || 'Portfolio Inquiry')}</span>
            <span class="thread-snippet">${ownerPrefix}${esc(latestText)}</span>
            <div class="thread-tags">
              ${!m.is_read ? '<span class="tag tag-new">Baru</span>' : ''}
              ${m.is_locked ? '<span class="tag tag-warn">Locked</span>' : ''}
              <span class="tag">${reps.length + 1} pesan</span>
            </div>
          </div>
        </button>
      `;
    }).join('');
  }

  function renderLiveChatRoom() {
    const pane = $('#wa-room-pane');
    if (!pane) return;
    const m = state.messages.find((x) => x.id === state.activeChatId);
    if (!m) {
      pane.innerHTML = `
        <div class="empty-detail">
          <span class="empty-glyph" aria-hidden="true">💬</span>
          <h3>Pilih kontak untuk mulai chat</h3>
          <p>Klik salah satu nama di sebelah kiri untuk membuka ruang chat pribadi bergaya WhatsApp secara realtime.</p>
        </div>
      `;
      return;
    }

    const defSubject = `Re: ${m.subject || 'Portfolio Inquiry'}`;
    const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(m.sender_email)}&su=${encodeURIComponent(defSubject)}`;
    const threadHref = m.thread_token ? `${location.origin}/thread.html?t=${encodeURIComponent(m.thread_token)}` : '';
    const noteOpen = state.noteOpenByMsg.has(m.id);

    const existingForm = pane.querySelector(`[data-reply-form="${m.id}"]`);
    const draftBody = existingForm?.querySelector('textarea[name="reply_body"]')?.value || '';
    const focusedReply = document.activeElement === existingForm?.querySelector('textarea[name="reply_body"]');

    pane.innerHTML = `
      <div class="wa-chat-shell">
        <div class="wa-room-banner">
          <img src="assets/email-hero-strip.jpg" alt="" />
          <div class="wa-room-banner-bar">
            <span class="wa-live-tag"><i aria-hidden="true"></i>PRIVATE WA CHAT · ALFANHANIF.MY.ID</span>
            ${m.is_locked ? '<span class="tag tag-warn">THREAD LOCKED</span>' : '<span class="tag tag-ok">REALTIME ACTIVE</span>'}
          </div>
        </div>

        <header class="wa-head">
          <div class="wa-head-left">
            <button class="btn btn-ghost btn-sm wa-back-btn" type="button" data-wa-back aria-label="Kembali ke daftar kontak">←</button>
            <span class="wa-avatar" aria-hidden="true">${esc(getInitials(m.sender_name))}</span>
            <div class="wa-head-info">
              <div class="wa-head-title">
                <strong>${esc(m.sender_name)}</strong>
                <span class="wa-topic">// ${esc(m.subject || 'Portfolio Inquiry')}</span>
              </div>
              <div class="wa-head-sub">
                <span>${esc(m.subject || 'Inquiry')}</span>
                <span>·</span>
                <a href="${gmailHref}" target="_blank" rel="noopener">${esc(m.sender_email)}</a>
              </div>
            </div>
          </div>

          <!-- Desktop / Laptop Inline Actions -->
          <div class="wa-head-actions">
            ${threadHref ? `<a class="btn btn-ghost btn-sm" href="${threadHref}" target="_blank" rel="noopener" title="Lihat tampilan chat pengunjung">Link ↗</a><button class="btn btn-ghost btn-sm" type="button" data-msg-act="copy-thread" data-id="${m.id}">Copy</button>` : ''}
            <button class="btn btn-ghost btn-sm" type="button" data-msg-act="toggle-note" data-id="${m.id}">${m.owner_note ? 'Note ●' : 'Note'}</button>
            <button class="btn btn-ghost btn-sm" type="button" data-msg-act="toggle-lock" data-id="${m.id}">${m.is_locked ? 'Unlock' : 'Lock'}</button>
            <button class="btn btn-ghost btn-sm btn-danger-soft" type="button" data-msg-act="block-sender" data-id="${m.id}">Block</button>
            <button class="btn btn-ghost btn-sm btn-danger-soft" type="button" data-msg-act="delete" data-id="${m.id}">Del</button>
          </div>

          <!-- Mobile Compact Overflow Menu Button -->
          <button class="btn btn-ghost btn-sm wa-menu-btn" type="button" data-wa-menu-toggle="${m.id}" aria-label="Menu chat" aria-expanded="false">⋯</button>
          <div class="wa-menu-pop" data-wa-menu="${m.id}" hidden>
            ${threadHref ? `<a href="${threadHref}" target="_blank" rel="noopener">↗ Buka Link Chat</a><button type="button" data-msg-act="copy-thread" data-id="${m.id}">⧉ Salin Link Chat</button>` : ''}
            <button type="button" data-msg-act="toggle-note" data-id="${m.id}">✎ Catatan Pribadi ${m.owner_note ? '●' : ''}</button>
            <button type="button" data-msg-act="toggle-star" data-id="${m.id}">${m.is_starred ? '★ Hapus Bintang' : '☆ Tandai Bintang'}</button>
            <button type="button" data-msg-act="toggle-lock" data-id="${m.id}">${m.is_locked ? '🔓 Buka Kunci Thread' : '🔒 Kunci Thread'}</button>
            <button class="is-danger" type="button" data-msg-act="block-sender" data-id="${m.id}">⊘ Blokir Pengirim</button>
            <button class="is-danger" type="button" data-msg-act="delete" data-id="${m.id}">✕ Hapus Chat</button>
          </div>
        </header>

        <div class="wa-note-drawer" data-note-drawer="${m.id}" ${noteOpen ? '' : 'hidden'}>
          <input type="text" placeholder="Catatan pribadi owner (hanya Anda yang lihat)…" value="${esc(m.owner_note || '')}" data-note-input="${m.id}" />
          <button class="btn btn-ghost btn-sm" type="button" data-msg-act="save-note" data-id="${m.id}">Simpan</button>
        </div>

        <div class="wa-stream" data-wa-stream="${m.id}" aria-live="polite">
          ${buildWaStreamHtml(m)}
        </div>

        <form class="wa-composer" data-reply-form="${m.id}" novalidate>
          <input type="hidden" name="subject" value="${esc(defSubject)}" />
          <div class="wa-composer-bar">
            <button class="wa-mode-pill" type="button" data-toggle-email-mode="${m.id}" data-send-email="true">✉ Live Chat + Email</button>
            <span class="wa-composer-hint">Enter kirim · Shift+Enter baris baru</span>
          </div>
          <div class="wa-input-row">
            <textarea name="reply_body" rows="1" maxlength="5000" placeholder="Ketik pesan ke ${esc(m.sender_name)}…" required></textarea>
            <button class="wa-send-btn" type="submit" aria-label="Kirim pesan">
              <span class="wa-send-lbl">Kirim</span>
              <span aria-hidden="true">➤</span>
            </button>
          </div>
          <p class="wa-composer-status" data-reply-status="${m.id}" role="status" aria-live="polite" hidden></p>
        </form>
      </div>
    `;

    syncWaModePill(m.id);
    const stream = $(`[data-wa-stream="${m.id}"]`);
    if (stream) stream.scrollTop = stream.scrollHeight;

    const nextBody = pane.querySelector(`[data-reply-form="${m.id}"] textarea[name="reply_body"]`);
    if (nextBody && draftBody) {
      nextBody.value = draftBody;
      autoResizeWaInput(nextBody);
    }
    if (focusedReply && nextBody) nextBody.focus();
  }

  function buildWaStreamHtml(m) {
    const replies = state.repliesByMsg.get(m.id) || [];
    const items = [
      {
        role: 'visitor',
        name: m.sender_name,
        time: m.created_at,
        body: m.message,
        isInitial: true,
      },
      ...replies.map((r) => ({
        id: r.id,
        role: r.sender_role === 'visitor' ? 'visitor' : 'owner',
        name: r.sender_role === 'visitor' ? (r.sender_name || m.sender_name) : 'Alfan Hanif',
        time: r.created_at,
        body: r.reply_body,
        delivery_status: r.delivery_status,
        provider: r.provider,
        delivery_error: r.delivery_error,
        pending: Boolean(r._pending),
      })),
    ];

    let lastDay = '';
    let prevRole = '';
    return items.map((it) => {
      const dayKey = toWibDay(it.time);
      const divider = dayKey !== lastDay
        ? `<div class="wa-date-chip">${esc(fmtDateDivider(it.time))}</div>`
        : '';
      if (dayKey !== lastDay) prevRole = '';
      lastDay = dayKey;

      const showSender = it.role === 'visitor' && prevRole !== 'visitor';
      prevRole = it.role;

      let tickHtml = '';
      if (it.role === 'owner') {
        if (it.pending) {
          tickHtml = '<span class="wa-tick wa-tick-pending" title="Mengirim...">⏳</span>';
        } else if (it.provider === 'live_chat') {
          tickHtml = '<span class="wa-via">chat</span><span class="wa-tick wa-tick-chat" title="Terkirim di Live Chat">✓</span>';
        } else if (it.delivery_status === 'sent') {
          tickHtml = '<span class="wa-via">email</span><span class="wa-tick wa-tick-email" title="Live Chat + Email terkirim via Resend">✓✓</span>';
        } else {
          tickHtml = `<span class="wa-tick wa-tick-warn" title="${esc(it.delivery_error || 'Email gagal dikirim, tersimpan di chat')}">⚠</span>`;
        }
      }

      return `${divider}
        <article class="wa-row wa-row-${it.role} ${it.pending ? 'is-sending' : ''}">
          <div class="wa-bubble">
            ${showSender ? `<span class="wa-sender-tag">${esc(it.name)}${it.isInitial ? ' · pesan awal' : ''}</span>` : ''}
            <p class="wa-text">${esc(it.body)}</p>
            <div class="wa-meta">
              <span>${esc(fmtClock(it.time))}</span>
              ${tickHtml}
              ${!it.isInitial && !it.pending && typeof it.id === 'number' ? `<button class="wa-del-msg" type="button" data-del-reply="${it.id}" data-msg-id="${m.id}" title="Hapus pesan ini" aria-label="Hapus pesan">×</button>` : ''}
            </div>
          </div>
        </article>`;
    }).join('');
  }

  function renderWaStream(msgId, forceBottom = false) {
    const stream = $(`[data-wa-stream="${msgId}"]`);
    const m = state.messages.find((x) => x.id === msgId);
    if (!stream || !m) return;
    const nearBottom = stream.scrollHeight - stream.scrollTop - stream.clientHeight < 120;
    stream.innerHTML = buildWaStreamHtml(m);
    if (forceBottom || nearBottom) {
      stream.scrollTop = stream.scrollHeight;
    }
  }

  function syncWaModePill(msgId) {
    const pill = $(`[data-toggle-email-mode="${msgId}"]`);
    if (!pill) return;
    const sendEmail = shouldSendEmailDefault(msgId);
    pill.dataset.sendEmail = String(sendEmail);
    pill.textContent = sendEmail ? '✉ Live Chat + Email' : '⚡ Live Chat Only';
    pill.title = sendEmail
      ? 'Pesan masuk ke Live Chat DAN mengirim notifikasi email artwork ke inbox pengirim (klik untuk ubah)'
      : 'Chat cepat langsung muncul live di ruang chat pengirim tanpa kirim email tambahan (klik untuk aktifkan email)';
  }

  function autoResizeWaInput(el) {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }

  /* ---------- Tables ---------- */
  function renderActivity() {
    const tbody = $('#activity-tbody');
    if (!tbody) return;
    const q = state.actQuery.toLowerCase();
    const list = state.visits.filter((v) => {
      if (state.actFilter !== 'all' && v.event_type !== state.actFilter) return false;
      if (!q) return true;
      return [v.page_path, v.event_detail, v.ip_address, v.country, v.browser, v.os, v.referrer, v.session_id]
        .some((x) => String(x || '').toLowerCase().includes(q));
    });
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state">No visitor events for this filter yet.</div></td></tr>';
      return;
    }
    tbody.innerHTML = list.slice(0, 200).map((v) => `
      <tr>
        <td>${esc(fmtTime(v.created_at))}<span class="cell-sub">SID: ${esc((v.session_id || '').slice(0, 10))}</span></td>
        <td><span class="tag ${v.event_type === 'message_sent' ? 'tag-ok' : (v.event_type === 'pageview' ? 'tag-info' : '')}">${esc(v.event_type)}</span></td>
        <td><strong>${esc(v.page_path)}</strong>${v.event_detail ? `<span class="cell-sub">${esc(v.event_detail)}</span>` : ''}</td>
        <td>${esc(v.theme)}</td>
        <td>${esc(v.device_type)} · ${esc(v.os || '-')} / ${esc(v.browser || '-')}<span class="cell-sub">${esc(v.screen_size || '')}</span></td>
        <td><strong>${esc(v.country || 'Unknown')}</strong><span class="cell-sub">${esc(v.ip_address || '-')}</span></td>
        <td>${esc(v.referrer || 'Direct')}<span class="cell-sub">${esc(v.timezone || '')}</span></td>
        <td><button class="btn btn-ghost btn-sm btn-danger-soft" type="button" data-del-visit="${v.id}">Delete</button></td>
      </tr>
    `).join('');
  }

  function renderProbes() {
    const tbody = $('#probes-tbody');
    if (!tbody) return;
    if (!state.probes.length) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state">Zero unauthorized /admin probes logged. Anyone probing alfanhanif.my.id/admin is blocked 403 and recorded here.</div></td></tr>';
      return;
    }
    tbody.innerHTML = state.probes.map((p) => `
      <tr>
        <td>${esc(fmtTime(p.created_at))}</td>
        <td><span class="tag tag-new">${esc(p.attempted_path)}</span></td>
        <td>${esc(p.attempted_email || '—')}</td>
        <td><strong>${esc(p.country || 'Unknown')}</strong><span class="cell-sub">${esc(p.ip_address || '-')}</span></td>
        <td>${esc(p.device_type || '-')} · ${esc(p.os || '-')} / ${esc(p.browser || '-')}</td>
        <td>${esc(p.referrer || 'Direct')}</td>
        <td><button class="btn btn-ghost btn-sm btn-danger-soft" type="button" data-del-probe="${p.id}">Delete</button></td>
      </tr>
    `).join('');
  }

  function renderSpamShield() {
    const badge = $('#spam-shield-count');
    if (badge) badge.textContent = `${state.blocklist.length} blocked`;

    const blBody = $('#blocklist-tbody');
    if (blBody) {
      if (!state.blocklist.length) {
        blBody.innerHTML = '<tr><td colspan="5"><div class="empty-state">No senders blocked yet. Use "Block Sender" inside Inbox or add an IP/email/domain above.</div></td></tr>';
      } else {
        blBody.innerHTML = state.blocklist.map((b) => `
          <tr>
            <td>${esc(fmtTime(b.created_at))}</td>
            <td><span class="tag tag-warn">${esc(String(b.kind || '').toUpperCase())}</span></td>
            <td><code>${esc(b.value)}</code></td>
            <td>${esc(b.reason || 'Manual block')}</td>
            <td><button class="btn btn-ghost btn-sm" type="button" data-unblock="${b.id}">Unblock</button></td>
          </tr>
        `).join('');
      }
    }

    const spBody = $('#spam-tbody');
    if (spBody) {
      if (!state.spamEvents.length) {
        spBody.innerHTML = '<tr><td colspan="6"><div class="empty-state">Zero spam attempts intercepted so far. All 6 anti-spam layers are armed and active.</div></td></tr>';
      } else {
        spBody.innerHTML = state.spamEvents.map((s) => `
          <tr>
            <td>${esc(fmtTime(s.created_at))}</td>
            <td><span class="tag">${esc(s.source)}</span></td>
            <td><span class="tag tag-new">${esc(s.reason)}</span></td>
            <td><strong>${esc(s.ip_address || '-')}</strong>${s.sender_email ? `<span class="cell-sub">${esc(s.sender_email)}</span>` : ''}</td>
            <td>${esc(s.snippet || '—')}</td>
            <td><button class="btn btn-ghost btn-sm btn-danger-soft" type="button" data-del-spam="${s.id}">Delete</button></td>
          </tr>
        `).join('');
      }
    }
  }

  /* ---------- Interactive Event Handlers ---------- */
  $$('[data-msg-filter]').forEach((btn) => btn.addEventListener('click', () => {
    state.msgFilter = btn.dataset.msgFilter;
    $$('[data-msg-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
    renderInbox();
  }));
  $('#msg-search')?.addEventListener('input', (e) => { state.msgQuery = e.target.value || ''; renderInbox(); });
  $('#chat-search')?.addEventListener('input', (e) => { state.chatQuery = e.target.value || ''; renderLiveChatContacts(); });

  $('#msg-list')?.addEventListener('click', async (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-select-msg]') : null;
    if (!btn) return;
    const id = Number(btn.dataset.selectMsg);
    state.selectedMsgId = id;
    const msg = state.messages.find((m) => m.id === id);
    if (msg && !msg.is_read) {
      msg.is_read = true;
      if (msg.status === 'new') msg.status = 'read';
      sb.from('contact_messages').update({ is_read: true, status: msg.status }).eq('id', id).then(() => renderKPIs());
    }
    renderInbox();
  });

  // Clicking user name or "Buka Chat Pribadi" in Inbox OR clicking any contact in 03 Live Chat opens the WA room!
  document.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (t && !t.closest('[data-wa-menu-toggle]') && !t.closest('.wa-menu-pop')) {
      $$('.wa-menu-pop').forEach((p) => { p.hidden = true; });
      $$('[data-wa-menu-toggle]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    }
    const openBtn = t ? t.closest('[data-open-wa]') : null;
    if (!openBtn) return;
    const id = Number(openBtn.dataset.openWa);
    if (id) openPrivateChat(id);
  });

  // Auto-grow WhatsApp textarea + Enter-to-send inside Live Chat Room
  $('#wa-room-pane')?.addEventListener('input', (e) => {
    const ta = e.target instanceof HTMLTextAreaElement && e.target.name === 'reply_body' ? e.target : null;
    if (ta) autoResizeWaInput(ta);
  });

  $('#wa-room-pane')?.addEventListener('keydown', (e) => {
    const ta = e.target instanceof HTMLTextAreaElement && e.target.name === 'reply_body' ? e.target : null;
    if (!ta) return;
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !isTouch) {
      e.preventDefault();
      ta.closest('form')?.requestSubmit();
    }
  });

  async function handleMessageActionClick(e) {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;

    if (t.closest('[data-wa-back]')) {
      $('#wa-app-shell')?.classList.remove('is-mobile-room');
      return;
    }

    const menuBtn = t.closest('[data-wa-menu-toggle]');
    if (menuBtn) {
      const mId = menuBtn.dataset.waMenuToggle;
      const pop = $(`[data-wa-menu="${mId}"]`);
      if (pop) {
        const nextOpen = pop.hidden;
        pop.hidden = !nextOpen;
        menuBtn.setAttribute('aria-expanded', String(nextOpen));
      }
      return;
    }

    // Close open mobile menu popover when clicking any item inside it
    $$('.wa-menu-pop').forEach((p) => { p.hidden = true; });
    $$('[data-wa-menu-toggle]').forEach((b) => b.setAttribute('aria-expanded', 'false'));

    const modeBtn = t.closest('[data-toggle-email-mode]');
    if (modeBtn) {
      const mId = Number(modeBtn.dataset.toggleEmailMode);
      const next = !shouldSendEmailDefault(mId);
      state.emailModeByMsg.set(mId, next);
      syncWaModePill(mId);
      showToast(next ? 'Mode: Live Chat + Notif Email' : 'Mode: Instant WA Chat (tanpa email)');
      return;
    }

    // Delete a single chat bubble inside Live Chat
    const delRepBtn = t.closest('[data-del-reply]');
    if (delRepBtn) {
      const repId = Number(delRepBtn.dataset.delReply);
      const msgId = Number(delRepBtn.dataset.msgId);
      if (!confirm('Hapus pesan chat ini?')) return;
      const { error } = await sb.from('message_replies').delete().eq('id', repId);
      if (error) { showToast(error.message); return; }
      const list = (state.repliesByMsg.get(msgId) || []).filter((r) => r.id !== repId);
      state.repliesByMsg.set(msgId, list);
      state.lastDataSig = computeDataSig();
      renderInboxListOnly();
      renderInboxInspector();
      renderLiveChatContacts();
      renderWaStream(msgId, false);
      showToast('Pesan chat dihapus');
      return;
    }

    const el = t.closest('[data-msg-act]');
    if (!el) return;
    const id = Number(el.dataset.id);
    const act = el.dataset.msgAct;
    const msg = state.messages.find((m) => m.id === id);
    if (!msg) return;

    if (act === 'toggle-note') {
      if (state.noteOpenByMsg.has(id)) state.noteOpenByMsg.delete(id);
      else state.noteOpenByMsg.add(id);
      const drawer = $(`[data-note-drawer="${id}"]`);
      if (drawer) drawer.hidden = !state.noteOpenByMsg.has(id);
    } else if (act === 'toggle-read') {
      const nextRead = !msg.is_read;
      const nextStatus = nextRead ? (msg.status === 'new' ? 'read' : msg.status) : 'new';
      const { error } = await sb.from('contact_messages').update({ is_read: nextRead, status: nextStatus }).eq('id', id);
      if (error) { showToast(error.message); return; }
      msg.is_read = nextRead; msg.status = nextStatus;
      renderKPIs(); renderInbox(); renderLiveChatContacts();
      showToast(nextRead ? 'Marked as read' : 'Marked as unread');
    } else if (act === 'toggle-star') {
      const nextStar = !msg.is_starred;
      const { error } = await sb.from('contact_messages').update({ is_starred: nextStar }).eq('id', id);
      if (error) { showToast(error.message); return; }
      msg.is_starred = nextStar;
      renderInbox(); renderLiveChatContacts();
    } else if (act === 'toggle-lock') {
      const nextLocked = !msg.is_locked;
      const { error } = await sb.from('contact_messages').update({ is_locked: nextLocked }).eq('id', id);
      if (error) { showToast(error.message); return; }
      msg.is_locked = nextLocked;
      renderInbox(); renderLiveChatContacts();
      if (state.activeChatId === id) renderLiveChatRoom();
      showToast(nextLocked ? 'Thread dikunci' : 'Thread dibuka kembali');
    } else if (act === 'block-sender') {
      if (!confirm(`Block ${msg.sender_email}${msg.ip_address && msg.ip_address !== 'unknown' ? ` + IP ${msg.ip_address}` : ''} dan kunci percakapan ini?`)) return;
      const rows = [];
      if (msg.sender_email) rows.push({ kind: 'email', value: msg.sender_email.toLowerCase().trim(), reason: `Blocked from console (#${msg.id})` });
      if (msg.ip_address && msg.ip_address !== 'unknown') rows.push({ kind: 'ip', value: msg.ip_address.toLowerCase().trim(), reason: `Blocked from console (#${msg.id})` });
      if (rows.length) {
        const { error: blErr } = await sb.from('spam_blocklist').upsert(rows, { onConflict: 'kind,value' });
        if (blErr) { showToast(blErr.message); return; }
      }
      await sb.from('contact_messages').update({ is_locked: true, is_spam: true, is_read: true }).eq('id', id);
      msg.is_locked = true; msg.is_spam = true; msg.is_read = true;
      const { data: blData } = await sb.from('spam_blocklist').select('*').order('created_at', { ascending: false }).limit(200);
      if (blData) state.blocklist = blData;
      renderKPIs(); renderInbox(); renderLiveChatContacts(); renderSpamShield();
      if (state.activeChatId === id) renderLiveChatRoom();
      showToast('Pengirim diblokir & thread dikunci!');
    } else if (act === 'copy-thread') {
      if (!msg.thread_token) return;
      const link = `${location.origin}/thread.html?t=${encodeURIComponent(msg.thread_token)}`;
      try {
        await navigator.clipboard.writeText(link);
        showToast('Link chat berhasil disalin!');
      } catch { showToast(link); }
    } else if (act === 'save-note') {
      const inp = e.currentTarget.querySelector(`[data-note-input="${id}"]`) || $(`[data-note-input="${id}"]`);
      const note = inp ? inp.value.trim() : '';
      const { error } = await sb.from('contact_messages').update({ owner_note: note || null }).eq('id', id);
      if (error) { showToast(error.message); return; }
      msg.owner_note = note || null;
      showToast('Catatan pribadi tersimpan');
    } else if (act === 'delete') {
      if (!confirm(`Hapus percakapan dari ${msg.sender_name}?`)) return;
      const { error } = await sb.from('contact_messages').delete().eq('id', id);
      if (error) { showToast(error.message); return; }
      state.messages = state.messages.filter((m) => m.id !== id);
      state.repliesByMsg.delete(id);
      if (state.selectedMsgId === id) state.selectedMsgId = state.messages[0]?.id || null;
      if (state.activeChatId === id) { state.activeChatId = null; $('#wa-app-shell')?.classList.remove('is-mobile-room'); }
      renderOverview(); renderInbox(); renderLiveChatContacts(); renderLiveChatRoom();
      showToast('Percakapan dihapus');
    }
  }

  $('#msg-detail-pane')?.addEventListener('click', handleMessageActionClick);
  $('#wa-room-pane')?.addEventListener('click', handleMessageActionClick);

  // WhatsApp-style Optimistic Instant Send inside 03 Live Chat Room
  $('#wa-room-pane')?.addEventListener('submit', async (e) => {
    const form = e.target instanceof HTMLFormElement && e.target.matches('[data-reply-form]') ? e.target : null;
    if (!form) return;
    e.preventDefault();

    const id = Number(form.dataset.replyForm);
    const msg = state.messages.find((m) => m.id === id);
    if (!msg) return;

    const textarea = form.querySelector('textarea[name="reply_body"]');
    const subjectInput = form.querySelector('input[name="subject"]');
    const subject = String(subjectInput?.value || '').trim() || `Re: ${msg.subject || 'Portfolio Inquiry'}`;
    const replyBody = String(textarea?.value || '').trim();
    const st = $(`[data-reply-status="${id}"]`);
    const setSt = (text, kind) => { if (st) { st.textContent = text; st.dataset.state = kind || ''; st.hidden = !text; } };

    if (!replyBody) return;
    const token = await getAccessToken();
    if (!token) { setSt('Sesi login kedaluwarsa. Silakan sign in ulang.', 'error'); return; }

    const sendEmail = shouldSendEmailDefault(id);

    // Clear input immediately & append optimistic WhatsApp bubble for zero-lag continuous chatting!
    if (textarea) {
      textarea.value = '';
      autoResizeWaInput(textarea);
      textarea.focus();
    }
    setSt('', '');

    const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const optimistic = {
      id: tempId,
      message_id: id,
      created_at: new Date().toISOString(),
      sender_role: 'owner',
      sender_name: 'Alfan Hanif',
      subject,
      reply_body: replyBody,
      provider: sendEmail ? 'resend' : 'live_chat',
      delivery_status: 'pending',
      _pending: true,
    };
    const list = state.repliesByMsg.get(id) || [];
    list.push(optimistic);
    state.repliesByMsg.set(id, list);
    renderWaStream(id, true);
    renderInboxListOnly();

    try {
      const res = await fetch(REPLY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ message_id: id, subject, reply_body: replyBody, send_email: sendEmail }),
      });
      const json = await res.json().catch(() => ({}));
      const curList = state.repliesByMsg.get(id) || [];
      const tmpIdx = curList.findIndex((x) => x.id === tempId);

      if (!res.ok || !json.ok) {
        if (tmpIdx > -1) curList.splice(tmpIdx, 1);
        renderWaStream(id, false);
        if (textarea && !textarea.value) { textarea.value = replyBody; autoResizeWaInput(textarea); }
        setSt(json.error || `Gagal mengirim chat (HTTP ${res.status}).`, 'error');
        return;
      }

      msg.is_read = true;
      msg.status = 'replied';
      if (json.reply) {
        // Deduplicate against Realtime insert that may have arrived slightly earlier
        const alreadyIdx = curList.findIndex((x) => x.id === json.reply.id);
        if (alreadyIdx > -1) {
          if (tmpIdx > -1) curList.splice(tmpIdx, 1);
        } else if (tmpIdx > -1) {
          curList[tmpIdx] = json.reply;
        } else {
          curList.push(json.reply);
        }
        state.repliesByMsg.set(id, curList);
      }

      // After first email succeeds, release manual override so smart mode switches rapid follow-ups to Live Chat Only
      if (json.email_sent && !state.emailModeByMsg.has(id)) {
        syncWaModePill(id);
      } else {
        syncWaModePill(id);
      }

      renderKPIs();
      renderInboxListOnly();
      renderInboxInspector();
      renderLiveChatContacts();
      renderWaStream(id, true);
      state.lastDataSig = computeDataSig();

      if (sendEmail && !json.email_sent) {
        setSt(
          json.needs_email_secret
            ? 'Terkirim di Live Chat! Pasang RESEND_API_KEY di Supabase agar notif email juga terkirim.'
            : `Terkirim di Live Chat, namun notif email gagal: ${json.delivery_error || 'Provider error'}.`,
          'warn',
        );
      } else if (json.email_sent) {
        showToast(`Chat + Email terkirim ke ${msg.sender_email} ✓✓`);
      }
    } catch {
      const curList = state.repliesByMsg.get(id) || [];
      const tmpIdx = curList.findIndex((x) => x.id === tempId);
      if (tmpIdx > -1) curList.splice(tmpIdx, 1);
      renderWaStream(id, false);
      if (textarea && !textarea.value) { textarea.value = replyBody; autoResizeWaInput(textarea); }
      setSt('Koneksi gagal saat mengirim pesan.', 'error');
    }
  });

  $$('[data-act-filter]').forEach((btn) => btn.addEventListener('click', () => {
    state.actFilter = btn.dataset.actFilter;
    $$('[data-act-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
    renderActivity();
  }));
  $('#act-search')?.addEventListener('input', (e) => { state.actQuery = e.target.value || ''; renderActivity(); });

  $('#probes-tbody')?.addEventListener('click', async (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-del-probe]') : null;
    if (!btn) return;
    const id = Number(btn.dataset.delProbe);
    const { error } = await sb.from('admin_probes').delete().eq('id', id);
    if (error) { showToast(error.message); return; }
    state.probes = state.probes.filter((p) => p.id !== id);
    renderOverview(); renderProbes();
    showToast('Probe removed');
  });

  $('#btn-clear-probes')?.addEventListener('click', async () => {
    if (!state.probes.length || !confirm('Clear all blocked /admin probe logs?')) return;
    const { error } = await sb.from('admin_probes').delete().gt('id', 0);
    if (error) { showToast(error.message); return; }
    state.probes = [];
    renderOverview(); renderProbes();
    showToast('All probe logs cleared');
  });

  $('#blocklist-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const kind = String(fd.get('kind') || 'ip');
    const value = String(fd.get('value') || '').trim().toLowerCase().replace(/^@/, '');
    const reason = String(fd.get('reason') || '').trim() || 'Manual block';
    if (value.length < 3) { showToast('Masukkan IP, email, atau domain yang valid.'); return; }
    const { error } = await sb.from('spam_blocklist').upsert({ kind, value, reason }, { onConflict: 'kind,value' });
    if (error) { showToast(error.message); return; }
    form.reset();
    const { data } = await sb.from('spam_blocklist').select('*').order('created_at', { ascending: false }).limit(200);
    state.blocklist = data || [];
    renderSpamShield();
    showToast(`Blocked ${kind.toUpperCase()}: ${value}`);
  });

  $('#blocklist-tbody')?.addEventListener('click', async (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-unblock]') : null;
    if (!btn) return;
    const id = Number(btn.dataset.unblock);
    const { error } = await sb.from('spam_blocklist').delete().eq('id', id);
    if (error) { showToast(error.message); return; }
    state.blocklist = state.blocklist.filter((b) => b.id !== id);
    renderSpamShield();
    showToast('Unblocked');
  });

  $('#btn-clear-spam')?.addEventListener('click', async () => {
    if (!state.spamEvents.length || !confirm('Clear intercepted spam logs?')) return;
    const { error } = await sb.from('spam_events').delete().gt('id', 0);
    if (error) { showToast(error.message); return; }
    state.spamEvents = [];
    state.lastDataSig = computeDataSig();
    renderKPIs(); renderSpamShield();
    showToast('Spam logs cleared');
  });

  // Delete single spam event row in 05 Security
  $('#spam-tbody')?.addEventListener('click', async (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-del-spam]') : null;
    if (!btn) return;
    const id = Number(btn.dataset.delSpam);
    const { error } = await sb.from('spam_events').delete().eq('id', id);
    if (error) { showToast(error.message); return; }
    state.spamEvents = state.spamEvents.filter((s) => s.id !== id);
    state.lastDataSig = computeDataSig();
    renderKPIs(); renderSpamShield();
    showToast('Spam log dihapus');
  });

  // Delete single visitor event (works from BOTH 01 Overview Latest Pulse & 04 Visitors table)
  async function deleteSingleVisit(id) {
    const { error } = await sb.from('site_visits').delete().eq('id', id);
    if (error) { showToast(error.message); return; }
    state.visits = state.visits.filter((v) => v.id !== id);
    state.lastDataSig = computeDataSig();
    renderOverview();
    renderActivity();
    showToast('Log visitor dihapus');
  }

  $('#recent-pulse-list')?.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-del-visit]') : null;
    if (btn) deleteSingleVisit(Number(btn.dataset.delVisit));
  });
  $('#activity-tbody')?.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-del-visit]') : null;
    if (btn) deleteSingleVisit(Number(btn.dataset.delVisit));
  });

  // Clear all visitor logs (from 01 Overview OR 04 Visitors)
  async function clearAllVisits() {
    if (!state.visits.length || !confirm(`Hapus semua ${state.visits.length} log aktivitas visitor?`)) return;
    const { error } = await sb.from('site_visits').delete().gt('id', 0);
    if (error) { showToast(error.message); return; }
    state.visits = [];
    state.lastDataSig = computeDataSig();
    renderOverview();
    renderActivity();
    showToast('Semua log visitor berhasil dihapus');
  }
  $('#btn-clear-visits')?.addEventListener('click', clearAllVisits);
  $('#btn-clear-overview-visits')?.addEventListener('click', clearAllVisits);

  // Clear all inbox messages (cascades message_replies via FK)
  $('#btn-clear-inbox')?.addEventListener('click', async () => {
    if (!state.messages.length || !confirm(`Hapus semua ${state.messages.length} percakapan Inbox & Live Chat?`)) return;
    const { error } = await sb.from('contact_messages').delete().gt('id', 0);
    if (error) { showToast(error.message); return; }
    state.messages = [];
    state.repliesByMsg.clear();
    state.selectedMsgId = null;
    state.activeChatId = null;
    $('#wa-app-shell')?.classList.remove('is-mobile-room');
    state.lastDataSig = computeDataSig();
    renderOverview();
    renderInbox();
    renderLiveChatContacts();
    renderLiveChatRoom();
    showToast('Semua pesan Inbox & Live Chat berhasil dihapus');
  });

  $('#btn-export-csv')?.addEventListener('click', () => {
    if (!state.visits.length) { showToast('No activity data to export.'); return; }
    const cols = ['created_at', 'event_type', 'page_path', 'theme', 'event_detail', 'device_type', 'os', 'browser', 'screen_size', 'country', 'ip_address', 'referrer', 'timezone', 'session_id'];
    const csv = [cols.join(',')].concat(
      state.visits.map((row) => cols.map((c) => `"${String(row[c] ?? '').replace(/"/g, '""')}"`).join(',')),
    ).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alfanhanif-visitor-activity-${toWibDay(Date.now())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV exported');
  });

  $('#set-password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const p1 = $('#new-pass-1').value || '';
    const p2 = $('#new-pass-2').value || '';
    const st = $('#pass-status');
    const setP = (txt, kind) => { st.textContent = txt; st.dataset.state = kind; st.hidden = !txt; };
    if (p1.length < 8) { setP('Password minimal 8 karakter.', 'error'); return; }
    if (p1 !== p2) { setP('Konfirmasi password tidak cocok.', 'error'); return; }
    const btn = $('#btn-save-pass');
    btn.disabled = true;
    setP('Menyimpan password owner…', 'info');
    const { error } = await sb.auth.updateUser({ password: p1 });
    btn.disabled = false;
    if (error) { setP(error.message, 'error'); return; }
    $('#new-pass-1').value = '';
    $('#new-pass-2').value = '';
    setP('Password owner berhasil diperbarui.', 'success');
    showToast('Owner password updated');
  });

  // Live Password Strength Meter in 06 Settings
  $('#new-pass-1')?.addEventListener('input', (e) => {
    const val = e.target.value || '';
    const rules = {
      len: val.length >= 8,
      upper: /[A-Z]/.test(val),
      num: /[0-9]/.test(val),
      sym: /[^A-Za-z0-9]/.test(val),
    };
    let score = 0;
    Object.entries(rules).forEach(([k, ok]) => {
      if (ok) score += 1;
      const chip = $(`[data-pw-rule="${k}"]`);
      if (chip) chip.classList.toggle('is-met', ok);
    });
    const bars = $('#pw-meter-bars');
    const lbl = $('#pw-strength-lbl');
    if (bars) bars.dataset.score = val ? String(score) : '0';
    if (lbl) lbl.textContent = !val ? 'ENTER PASSWORD' : (['WEAK', 'WEAK', 'FAIR', 'STRONG', 'FORTRESS'][score] || 'WEAK');
  });

  $('#toggle-bg-motion')?.addEventListener('change', (e) => {
    setBgMotionEnabled(e.target.checked);
    showToast(e.target.checked ? 'Animated dither background ON' : 'Animated background paused (static)');
  });

  $('#toggle-ignore-self')?.addEventListener('change', (e) => {
    try { localStorage.setItem(IGNORE_KEY, e.target.checked ? '1' : '0'); } catch { /* ignore */ }
    showToast(e.target.checked ? 'Self-visits ignored on this browser' : 'Tracking active on this browser');
  });

  $('#btn-refresh')?.addEventListener('click', async () => {
    const btn = $('#btn-refresh');
    btn.classList.add('is-syncing');
    await Promise.all([loadAllData(), checkEmailEngineStatus()]);
    setTimeout(() => btn.classList.remove('is-syncing'), 450);
    showToast('Synced with Supabase');
  });

  $('#btn-logout')?.addEventListener('click', async () => {
    await sb.auth.signOut();
    lockConsole('Signed out cleanly.');
  });

  window.addEventListener('resize', () => {
    syncResponsiveRuntime();
    if (!$('#dashboard-app').hidden && state.view === 'overview') renderTrafficChart();
  }, { passive: true });
  window.addEventListener('orientationchange', syncResponsiveRuntime, { passive: true });
  window.visualViewport?.addEventListener('resize', syncResponsiveRuntime, { passive: true });
  $$('[data-replay-intro]').forEach((btn) => btn.addEventListener('click', () => playHackerIntro(true)));
  syncResponsiveRuntime();
  playHackerIntro(false);

  /* ---------- Bootstrap Existing Session ---------- */
  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') lockConsole();
    else if (session?.user) handleVerifiedSession(session);
  });
  sb.auth.getSession().then(({ data }) => {
    if (data?.session?.user) handleVerifiedSession(data.session);
  });
})();
