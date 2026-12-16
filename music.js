/* ------------------------------------------------------------------
   Welcome screen + background music
   The welcome shows on every load and refresh. The music is YouTube's
   own embedded player, small but visible in the corner. It starts
   muted as soon as the page loads (browsers allow that), and the sound
   comes on with the visitor's first click, tap or key press.
   ------------------------------------------------------------------ */
(() => {
  const SONG = { videoId: 'hS41EWTXtkE', list: 'RDhS41EWTXtkE' };
  const KEYS = { muted: 'alfan-music-muted', state: 'alfan-music-state' };

  const safe = (storage) => ({
    get(k) { try { return window[storage].getItem(k); } catch { return null; } },
    set(k, v) { try { window[storage].setItem(k, v); } catch { /* not saved */ } },
  });
  const local = safe('localStorage');
  const session = safe('sessionStorage');

  const root = document.documentElement;
  const intro = document.getElementById('intro');
  const dock = document.getElementById('music-dock');
  const pill = document.getElementById('music-pill');
  if (!dock || !pill) return;

  const playBtn = dock.querySelector('[data-music="play"]');
  const muteBtn = dock.querySelector('[data-music="mute"]');
  const closeBtn = dock.querySelector('[data-music="close"]');
  const statusEl = dock.querySelector('.music-status');

  let player = null;
  let ready = false;
  let usedList = true;
  let unlocked = false;          // the visitor has clicked, tapped or pressed a key
  let stopped = false;           // the visitor closed the player
  let muted = local.get(KEYS.muted) === '1';
  let resumeAt = 0;
  let resumeIndex = 0;

  // Moving from one page of the site to the other keeps the song going where it was.
  // A refresh or a fresh visit starts the song from the top.
  const navEntry = (typeof performance.getEntriesByType === 'function' && performance.getEntriesByType('navigation')[0]) || {};
  let cameFromSite = false;
  try { cameFromSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch { /* ignore */ }
  if (navEntry.type !== 'reload' && cameFromSite) {
    try {
      const saved = JSON.parse(session.get(KEYS.state) || 'null');
      if (saved && typeof saved.t === 'number') resumeAt = Math.max(0, Math.floor(saved.t));
      if (saved && typeof saved.i === 'number') resumeIndex = Math.max(0, Math.floor(saved.i));
    } catch { /* ignore */ }
  }

  /* ---------- UI ---------- */
  const isSilent = () => muted || !unlocked;
  function setPlayingUI(playing) {
    const audible = playing && !isSilent();
    dock.classList.toggle('is-playing', audible);
    playBtn.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
    playBtn.querySelector('.music-icon').textContent = playing ? '❚❚' : '▶';
    statusEl.textContent = !playing ? 'Paused' : (audible ? 'Now playing' : 'Muted');
  }
  function setMutedUI() {
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.setAttribute('aria-label', muted ? 'Unmute music' : 'Mute music');
    muteBtn.querySelector('.music-icon').textContent = muted ? '🔇' : '🔊';
  }
  function openDock() {
    dock.hidden = false;
    pill.hidden = true;
    requestAnimationFrame(() => dock.classList.add('is-open'));
  }
  function closeDock() {
    dock.classList.remove('is-open');
    dock.hidden = true;
    pill.hidden = false;
  }
  setMutedUI();

  /* ---------- YouTube player ---------- */
  function loadApi() {
    if (window.YT && window.YT.Player) { createPlayer(); return; }
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (typeof previous === 'function') previous(); createPlayer(); };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = () => showUnavailable();
    document.head.appendChild(tag);
  }

  function playerVars() {
    const vars = { autoplay: 1, mute: 1, playsinline: 1, rel: 0, modestbranding: 1, controls: 1, start: resumeAt };
    if (usedList) { vars.listType = 'playlist'; vars.list = SONG.list; vars.index = resumeIndex; }
    return vars;
  }

  function applySound() {
    if (!ready || !player) return;
    if (isSilent()) player.mute();
    else { player.unMute(); player.setVolume(60); }
  }

  function createPlayer() {
    if (player) return;
    player = new window.YT.Player('yt-player', {
      host: 'https://www.youtube-nocookie.com',
      width: '200',
      height: '200',
      videoId: SONG.videoId,
      playerVars: playerVars(),
      events: {
        onReady: () => {
          ready = true;
          applySound();
          if (!stopped) player.playVideo();
        },
        onStateChange: (event) => {
          const S = window.YT.PlayerState;
          if (event.data === S.PLAYING) setPlayingUI(true);
          if (event.data === S.PAUSED || event.data === S.CUED) setPlayingUI(false);
          if (event.data === S.ENDED) {
            // At the end of the list (or of the single song), start again
            try { player.seekTo(0, true); player.playVideo(); } catch { setPlayingUI(false); }
          }
        },
        onError: () => {
          if (usedList) {
            // The mix may not open in an embed; play the one song on a loop instead
            usedList = false;
            try { player.destroy(); } catch { /* ignore */ }
            player = null;
            ready = false;
            dock.querySelector('.music-frame').innerHTML = '<div id="yt-player"></div>';
            createPlayer();
            return;
          }
          showUnavailable();
        },
      },
    });
  }

  function showUnavailable() {
    dock.classList.add('has-error');
    setPlayingUI(false);
    statusEl.textContent = 'Music unavailable';
  }

  /* ---------- First interaction turns the sound on ---------- */
  const UNLOCK_EVENTS = ['pointerdown', 'keydown', 'touchstart'];
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    UNLOCK_EVENTS.forEach((type) => window.removeEventListener(type, unlock, true));
    if (stopped) return;
    requestApi();
    applySound();
    if (ready && player) {
      player.playVideo();
      setPlayingUI(player.getPlayerState() === window.YT.PlayerState.PLAYING);
    }
  }
  UNLOCK_EVENTS.forEach((type) => window.addEventListener(type, unlock, { capture: true, passive: true }));

  /* ---------- Controls ---------- */
  playBtn.addEventListener('click', () => {
    if (!ready || !player) return;
    if (player.getPlayerState() === window.YT.PlayerState.PLAYING) player.pauseVideo();
    else { applySound(); player.playVideo(); }
  });
  muteBtn.addEventListener('click', () => {
    muted = !muted;
    local.set(KEYS.muted, muted ? '1' : '0');
    setMutedUI();
    applySound();
    if (ready && player) setPlayingUI(player.getPlayerState() === window.YT.PlayerState.PLAYING);
  });
  closeBtn.addEventListener('click', () => {
    stopped = true;
    if (ready && player) { try { player.pauseVideo(); } catch { /* ignore */ } }
    setPlayingUI(false);
    closeDock();
  });
  pill.addEventListener('click', () => {
    stopped = false;
    openDock();
    if (ready && player) { applySound(); player.playVideo(); } else requestApi();
  });

  // Remember the song and position for the next page of the site
  window.addEventListener('pagehide', () => {
    if (!ready || !player) return;
    try {
      const i = typeof player.getPlaylistIndex === 'function' ? player.getPlaylistIndex() : 0;
      session.set(KEYS.state, JSON.stringify({ t: Math.floor(player.getCurrentTime() || 0), i: i > 0 ? i : 0 }));
    } catch { /* ignore */ }
  });

  /* ---------- Start ----------
     The player loads once the page itself has finished loading and the
     browser is idle, so it never competes with the first paint. A click
     before that loads it straight away. */
  let apiRequested = false;
  function requestApi() {
    if (apiRequested) return;
    apiRequested = true;
    loadApi();
  }
  openDock();
  statusEl.textContent = 'Loading';
  const whenIdle = (fn) => ('requestIdleCallback' in window ? window.requestIdleCallback(fn, { timeout: 2500 }) : window.setTimeout(fn, 900));
  if (document.readyState === 'complete') whenIdle(requestApi);
  else window.addEventListener('load', () => whenIdle(requestApi), { once: true });

  /* ---------- Welcome screen, on every load ---------- */
  if (intro && root.classList.contains('show-intro')) {
    intro.hidden = false;
    const enter = intro.querySelector('[data-intro="enter"]');
    const leave = () => {
      unlock();
      intro.classList.add('is-leaving');
      const done = () => {
        root.classList.remove('show-intro');
        intro.hidden = true;
        const target = document.querySelector('main');
        target?.setAttribute('tabindex', '-1');
        target?.focus({ preventScroll: true });
      };
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) done(); else window.setTimeout(done, 900);
    };
    let left = false;
    const leaveOnce = () => { if (left) return; left = true; document.removeEventListener('keydown', onKey); leave(); };
    const onKey = (event) => {
      if (event.key !== 'Enter' || event.target === enter) return;
      event.preventDefault();
      leaveOnce();
    };
    enter?.addEventListener('click', leaveOnce);
    document.addEventListener('keydown', onKey);
    window.setTimeout(() => enter?.focus(), 60);
  }
})();
