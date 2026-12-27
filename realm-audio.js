/* ==================================================================
   DARKNESS PERSISTENT AUDIO ENGINE (realm-audio.js)
   Lives for the ENTIRE Darkness visit across realm.html <-> realm-profile.html:
   - Ambient looping "Eclipse Nocturne" OST (never drops on SPA nav or clicks)
   - Mobile-proof loop watchdogs (ended, near-end pause, visibilitychange, stall)
   - Global first-interaction unlock on direct loads (realm-profile.html / ?skip=1)
   - sessionStorage fallback resume if browser ever triggers full reload
   - Tactile Web Audio UI SFX (click, spark, enter, trade) isolated from OST
   ================================================================== */
((run) => run(() => {
  if (window.__DARK_AUDIO_MOUNTED) return;
  window.__DARK_AUDIO_MOUNTED = true;

  const TRACK = 'assets/music/darkness-ambient.mp3';
  const VOLUME = 0.48;
  const KEYS = { muted: 'alfan-dark-muted', sfx: 'alfan-dark-sfx', state: 'alfan-dark-audio-state' };

  const store = (which) => ({
    get(k) { try { return window[which].getItem(k); } catch { return null; } },
    set(k, v) { try { window[which].setItem(k, v); } catch { /* ignore */ } },
  });
  const local = store('localStorage');
  const session = store('sessionStorage');

  /* ---------- 1. Tactile Web Audio SFX (fully isolated from HTML5 OST) ---------- */
  let sfxEnabled = local.get(KEYS.sfx) !== '0';
  let audioCtx = null;

  function getCtx() {
    if (!sfxEnabled) return null;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch {
      return null;
    }
  }

  const darkSFX = {
    click() {
      try {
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
      } catch { /* ignore */ }
    },
    spark() {
      try {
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
      } catch { /* ignore */ }
    },
    enter() {
      try {
        const ac = getCtx();
        if (!ac) return;
        const now = ac.currentTime;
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
      } catch { /* ignore */ }
    },
    trade(side) {
      try {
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
      } catch { /* ignore */ }
    },
  };
  window.darkSFX = darkSFX;

  /* ---------- 2. Persistent Ambient OST ("Eclipse Nocturne") ---------- */
  const darkDock = document.getElementById('dark-audio-dock');
  const darkPill = document.getElementById('dark-audio-pill');
  const darkPlayBtn = document.getElementById('dark-play');
  const darkMuteBtn = document.getElementById('dark-mute');
  const darkSfxBtn = document.getElementById('dark-sfx');
  const darkCloseBtn = document.getElementById('dark-close');
  const darkStatusEl = document.getElementById('dark-audio-status');
  const darkBarEl = document.getElementById('dark-audio-bar');

  const bgAudio = new Audio(TRACK);
  bgAudio.loop = true;
  bgAudio.preload = 'auto';
  bgAudio.volume = VOLUME;

  let audioMuted = local.get(KEYS.muted) === '1';
  let userPaused = false;
  let wanted = false;
  let unlocked = false;
  let failed = false;
  let recoverTimer = 0;
  bgAudio.muted = audioMuted;

  // Fallback resume from sessionStorage if a full page reload occurred inside Darkness
  const navEntry = (typeof performance.getEntriesByType === 'function' && performance.getEntriesByType('navigation')[0]) || {};
  let cameFromSite = false;
  try { cameFromSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch { /* ignore */ }
  let resume = null;
  if (navEntry.type !== 'reload' && cameFromSite) {
    try {
      const saved = JSON.parse(session.get(KEYS.state) || 'null');
      if (saved && typeof saved.t === 'number') resume = { t: Math.max(0, saved.t), playing: !!saved.playing };
    } catch { /* ignore */ }
  }
  if (resume && resume.t > 0) {
    bgAudio.addEventListener('loadedmetadata', () => {
      try { bgAudio.currentTime = Math.min(resume.t, Math.max(0, (bgAudio.duration || 0) - 0.8)); } catch { /* ignore */ }
    }, { once: true });
  }

  const anyVideoPlaying = () => [...document.querySelectorAll('video')].some((v) => !v.paused && !v.ended);
  const atEnd = () => bgAudio.ended || (bgAudio.duration > 0 && bgAudio.currentTime >= bgAudio.duration - 0.35);

  function renderAudioUI() {
    const playing = !bgAudio.paused;
    darkDock?.classList.toggle('is-playing', playing && !audioMuted);
    darkPill?.classList.toggle('is-playing', playing && !audioMuted);
    if (darkPlayBtn) {
      darkPlayBtn.textContent = playing ? '❚❚' : '▶';
      darkPlayBtn.setAttribute('aria-label', playing ? 'Pause Darkness backsound' : 'Play Darkness backsound');
    }
    if (darkMuteBtn) {
      darkMuteBtn.textContent = audioMuted ? 'OFF' : 'VOL';
      darkMuteBtn.setAttribute('aria-pressed', String(audioMuted));
    }
    if (darkSfxBtn) darkSfxBtn.setAttribute('aria-pressed', String(sfxEnabled));
    if (darkStatusEl) {
      if (failed) darkStatusEl.textContent = 'UNAVAILABLE';
      else if (playing) darkStatusEl.textContent = audioMuted ? 'MUTED' : 'NOW PLAYING';
      else darkStatusEl.textContent = userPaused ? 'PAUSED' : 'READY';
    }
  }

  function startDarkMusic(forceUser) {
    if (failed) return;
    if (forceUser) userPaused = false;
    if (userPaused) return;
    wanted = true;
    bgAudio.loop = true;
    const p = bgAudio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        unlocked = true;
        removeUnlockListeners();
        renderAudioUI();
      }).catch(() => renderAudioUI());
    } else {
      renderAudioUI();
    }
  }

  function restartLoop() {
    if (!wanted || userPaused || failed) return;
    try { bgAudio.currentTime = 0; } catch { /* ignore */ }
    startDarkMusic(false);
  }

  bgAudio.addEventListener('play', renderAudioUI);
  bgAudio.addEventListener('ended', restartLoop);
  bgAudio.addEventListener('pause', () => {
    renderAudioUI();
    if (!wanted || userPaused || failed) return;
    if (atEnd()) {
      restartLoop();
      return;
    }
    // Recover from transient browser/OS hiccups if no video is playing
    clearTimeout(recoverTimer);
    recoverTimer = setTimeout(() => {
      if (wanted && !userPaused && bgAudio.paused && !document.hidden && !anyVideoPlaying()) {
        startDarkMusic(false);
      }
    }, 280);
  });
  bgAudio.addEventListener('stalled', () => {
    if (wanted && !userPaused && !document.hidden && !anyVideoPlaying()) {
      setTimeout(() => { if (wanted && !userPaused && bgAudio.paused) startDarkMusic(false); }, 400);
    }
  });
  bgAudio.addEventListener('error', () => { failed = true; renderAudioUI(); });
  bgAudio.addEventListener('timeupdate', () => {
    if (darkBarEl && bgAudio.duration) {
      darkBarEl.style.width = `${Math.min(100, (bgAudio.currentTime / bgAudio.duration) * 100)}%`;
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && wanted && !userPaused && bgAudio.paused && !anyVideoPlaying()) {
      if (atEnd()) restartLoop();
      else startDarkMusic(false);
    }
  });

  /* ---------- First-interaction auto-unlock (handles direct profile / ?skip=1 visits!) ---------- */
  const UNLOCK_EVENTS = ['pointerdown', 'keydown', 'touchstart'];
  const QUIET_KEYS = new Set(['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'Escape', 'CapsLock']);
  function removeUnlockListeners() {
    UNLOCK_EVENTS.forEach((type) => window.removeEventListener(type, onFirstInteract, true));
  }
  function onFirstInteract(event) {
    if (unlocked) return;
    if (event && event.type === 'keydown' && QUIET_KEYS.has(event.key)) return;
    const target = event && event.target instanceof Element ? event.target : null;
    // Ignore clicking Classic exit links so audio does not flash before leaving Darkness
    if (target && target.closest('a[href*="classic.html"], a[href*="profile.html"]:not([href*="realm-profile.html"])')) return;
    // Let the dock's own controls handle themselves
    if (target && (darkDock?.contains(target) || darkPill?.contains(target))) {
      unlocked = true;
      removeUnlockListeners();
      return;
    }
    unlocked = true;
    removeUnlockListeners();
    if (!userPaused) startDarkMusic(false);
  }
  UNLOCK_EVENTS.forEach((type) => window.addEventListener(type, onFirstInteract, { capture: true, passive: true }));

  /* ---------- Persistent dock controls ---------- */
  darkPlayBtn?.addEventListener('click', () => {
    darkSFX.click();
    unlocked = true;
    removeUnlockListeners();
    if (bgAudio.paused) {
      startDarkMusic(true);
    } else {
      userPaused = true;
      wanted = false;
      bgAudio.pause();
      renderAudioUI();
    }
  });
  darkMuteBtn?.addEventListener('click', () => {
    audioMuted = !audioMuted;
    bgAudio.muted = audioMuted;
    local.set(KEYS.muted, audioMuted ? '1' : '0');
    darkSFX.click();
    renderAudioUI();
  });
  darkSfxBtn?.addEventListener('click', () => {
    sfxEnabled = !sfxEnabled;
    local.set(KEYS.sfx, sfxEnabled ? '1' : '0');
    if (sfxEnabled) darkSFX.click();
    renderAudioUI();
  });
  darkCloseBtn?.addEventListener('click', () => {
    darkSFX.click();
    // Minimize to pill WITHOUT stopping the music!
    if (darkDock) darkDock.hidden = true;
    if (darkPill) darkPill.hidden = false;
  });
  darkPill?.addEventListener('click', () => {
    darkSFX.click();
    if (darkDock) darkDock.hidden = false;
    if (darkPill) darkPill.hidden = true;
    if (bgAudio.paused && !userPaused) startDarkMusic(true);
  });

  // Tactile click SFX across all Darkness interactive elements (persistent across SPA swaps)
  document.addEventListener('click', (e) => {
    const el = e.target instanceof Element && e.target.closest('button, a.num-card, a.profile-link-box, a.repo-card, .project-card, .cert-card, .timeline-item, .tech-tile, .banner-tile');
    if (!el || el.id === 'gate-enter' || el.id === 'term-buy' || el.id === 'term-sell' || el.closest('#dark-audio-dock') || el.id === 'dark-audio-pill') return;
    darkSFX.click();
  });

  // Save position on real browser unload as fallback
  window.addEventListener('pagehide', () => {
    session.set(KEYS.state, JSON.stringify({ t: bgAudio.currentTime || 0, playing: !bgAudio.paused }));
  });

  // Attempt resume if arrived via full load while playing
  renderAudioUI();
  if (resume && resume.playing) startDarkMusic(false);

  // Public handle for realm.js & automated checks
  window.DarkAudio = {
    audio: bgAudio,
    start: () => startDarkMusic(true),
    ensurePlaying: () => { if (!userPaused && wanted && bgAudio.paused) startDarkMusic(false); },
    pause: () => { userPaused = true; wanted = false; bgAudio.pause(); renderAudioUI(); },
    isPlaying: () => !bgAudio.paused,
  };
}))(window.RealmNav ? window.RealmNav.persist : (fn) => fn());
