/* ------------------------------------------------------------------
   Welcome screen + background music
   The music plays through YouTube's own embedded player, which stays
   visible in the corner while it plays. Closing the player stops it.
   ------------------------------------------------------------------ */
(() => {
  const SONG = { videoId: 'hS41EWTXtkE', list: 'RDhS41EWTXtkE' };
  const SONG_URL = 'https://youtu.be/hS41EWTXtkE?list=RDhS41EWTXtkE';
  const KEYS = { seen: 'alfan-intro-seen', muted: 'alfan-music-muted', state: 'alfan-music-state' };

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
  const fallback = dock.querySelector('.music-fallback');

  let player = null;
  let ready = false;
  let wantPlay = false;
  let usedList = true;
  let muted = local.get(KEYS.muted) === '1';
  let resumeAt = 0;
  let resumeIndex = 0;

  // Where the music was when the visitor moved to another page of the site
  try {
    const saved = JSON.parse(session.get(KEYS.state) || 'null');
    if (saved && typeof saved.t === 'number') resumeAt = Math.max(0, Math.floor(saved.t));
    if (saved && typeof saved.i === 'number') resumeIndex = Math.max(0, Math.floor(saved.i));
  } catch { /* ignore */ }

  /* ---------- UI state ---------- */
  function setPlayingUI(playing) {
    dock.classList.toggle('is-playing', playing);
    playBtn.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
    playBtn.querySelector('.music-icon').textContent = playing ? '❚❚' : '▶';
    statusEl.textContent = playing ? 'Now playing' : 'Paused';
    pill.classList.toggle('is-playing', playing);
  }
  function setMutedUI() {
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.setAttribute('aria-label', muted ? 'Unmute music' : 'Mute music');
    muteBtn.querySelector('.music-icon').textContent = muted ? '🔇' : '🔊';
    dock.classList.toggle('is-muted', muted);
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
  let apiRequested = false;
  function loadApi() {
    if (window.YT && window.YT.Player) { createPlayer(); return; }
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (typeof previous === 'function') previous(); createPlayer(); };
    if (apiRequested) return;
    apiRequested = true;
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = () => showFallback();
    document.head.appendChild(tag);
  }

  function playerVars() {
    const vars = { playsinline: 1, rel: 0, modestbranding: 1, controls: 1, start: resumeAt };
    if (usedList) { vars.listType = 'playlist'; vars.list = SONG.list; vars.index = resumeIndex; }
    return vars;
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
          if (muted) player.mute(); else player.unMute();
          player.setVolume(60);
          if (wantPlay) player.playVideo();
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
            // The mix may not open in an embed; fall back to the one song on a loop
            usedList = false;
            try { player.destroy(); } catch { /* ignore */ }
            player = null;
            ready = false;
            resetMount();
            createPlayer();
            return;
          }
          showFallback();
        },
      },
    });
  }

  function resetMount() {
    const frameBox = dock.querySelector('.music-frame');
    frameBox.innerHTML = '<div id="yt-player"></div>';
  }

  function showFallback() {
    dock.classList.add('has-error');
    fallback.hidden = false;
    setPlayingUI(false);
    statusEl.textContent = 'Can’t play here';
  }

  /* ---------- Actions ---------- */
  function startMusic() {
    wantPlay = true;
    openDock();
    if (ready && player) player.playVideo();
    else loadApi();
    session.set(KEYS.state, JSON.stringify({ on: true, t: resumeAt, i: resumeIndex }));
  }

  function stopMusic() {
    wantPlay = false;
    if (ready && player) {
      try { resumeAt = Math.floor(player.getCurrentTime() || 0); player.pauseVideo(); } catch { /* ignore */ }
    }
    setPlayingUI(false);
    closeDock();
    session.set(KEYS.state, JSON.stringify({ on: false, t: resumeAt, i: resumeIndex }));
  }

  playBtn.addEventListener('click', () => {
    if (!ready || !player) { startMusic(); return; }
    const S = window.YT.PlayerState;
    if (player.getPlayerState() === S.PLAYING) { wantPlay = false; player.pauseVideo(); }
    else { wantPlay = true; player.playVideo(); }
  });
  muteBtn.addEventListener('click', () => {
    muted = !muted;
    local.set(KEYS.muted, muted ? '1' : '0');
    if (ready && player) { if (muted) player.mute(); else player.unMute(); }
    setMutedUI();
  });
  closeBtn.addEventListener('click', stopMusic);
  pill.addEventListener('click', startMusic);
  fallback.querySelector('a').href = SONG_URL;

  // Carry the position over when moving between pages of the site
  window.addEventListener('pagehide', () => {
    if (!ready || !player) return;
    try {
      const playing = player.getPlayerState() === window.YT.PlayerState.PLAYING;
      const i = typeof player.getPlaylistIndex === 'function' ? player.getPlaylistIndex() : 0;
      session.set(KEYS.state, JSON.stringify({ on: playing, t: Math.floor(player.getCurrentTime() || 0), i: i > 0 ? i : 0 }));
    } catch { /* ignore */ }
  });

  /* ---------- Welcome screen ---------- */
  function leaveIntro(withMusic) {
    session.set(KEYS.seen, '1');
    if (withMusic) startMusic();
    else pill.hidden = false;
    if (!intro) { root.classList.remove('show-intro'); return; }
    intro.classList.add('is-leaving');
    const done = () => {
      root.classList.remove('show-intro');
      intro.hidden = true;
      const target = document.getElementById('main-start') || document.querySelector('main');
      target?.setAttribute('tabindex', '-1');
      target?.focus({ preventScroll: true });
    };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) done(); else window.setTimeout(done, 900);
  }

  if (intro && root.classList.contains('show-intro')) {
    intro.hidden = false;
    // Get the player loading while the visitor reads, so Enter can start it at once
    loadApi();
    intro.querySelector('[data-intro="music"]')?.addEventListener('click', () => leaveIntro(true));
    intro.querySelector('[data-intro="quiet"]')?.addEventListener('click', () => leaveIntro(false));
    window.setTimeout(() => intro.querySelector('[data-intro="music"]')?.focus(), 60);
  } else {
    if (intro) intro.hidden = true;
    root.classList.remove('show-intro');
    let wasOn = false;
    try { wasOn = !!JSON.parse(session.get(KEYS.state) || 'null')?.on; } catch { /* ignore */ }
    if (wasOn) {
      // The visitor had music on a page ago: show the player and try to carry on.
      // Browsers may still ask for a tap first; the play button is right there.
      startMusic();
    } else {
      pill.hidden = false;
    }
  }
})();
