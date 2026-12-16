/* ------------------------------------------------------------------
   Welcome screen + background music
   The welcome shows on every load and refresh. The music is a small
   MP3 hosted with the site ("No Copyright Music" by Loksii, from
   Pixabay) played by the browser's own audio element: no third-party
   player and no outside requests. Browsers only allow sound after the
   visitor interacts, so it starts on the first click, tap or key
   press (the Welcome's Enter button or the Enter key count). It repeats
   from the start every time it ends, and the mute choice is remembered.
   ------------------------------------------------------------------ */
// Everything here lives for the whole visit, also while moving between pages (see nav.js)
((run) => run(() => {
(() => {
  const TRACK = 'assets/music/loksii-no-copyright-music.mp3';
  const VOLUME = 0.5;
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
  const progress = dock.querySelector('.music-progress');

  const audio = new Audio();
  audio.loop = true;
  audio.preload = 'none';
  audio.volume = VOLUME;
  audio.src = TRACK;

  let unlocked = false;          // the visitor has clicked, tapped or pressed a key
  let stopped = false;           // the visitor closed the player
  let wanted = false;            // the music should be playing (not paused or closed by the visitor)
  let failed = false;
  let muted = local.get(KEYS.muted) === '1';
  audio.muted = muted;

  // Moving from one page of the site to the other keeps the song going where it was.
  // A refresh or a fresh visit starts the song from the top.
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
    audio.addEventListener('loadedmetadata', () => {
      try { audio.currentTime = Math.min(resume.t, Math.max(0, (audio.duration || 0) - 1)); } catch { /* ignore */ }
    }, { once: true });
  }

  /* ---------- UI ---------- */
  function render() {
    const playing = !audio.paused;
    dock.classList.toggle('is-playing', playing && !muted);
    playBtn.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
    playBtn.querySelector('.music-icon').textContent = playing ? '❚❚' : '▶';
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.setAttribute('aria-label', muted ? 'Unmute music' : 'Mute music');
    muteBtn.querySelector('.music-icon').textContent = muted ? '🔇' : '🔊';
    if (failed) statusEl.textContent = 'Music unavailable';
    else if (playing) statusEl.textContent = muted ? 'Muted' : 'Now playing';
    else statusEl.textContent = unlocked ? 'Paused' : 'Starts on your first click';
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

  function play() {
    if (failed) return;
    wanted = true;
    audio.loop = true;
    const attempt = audio.play();
    if (attempt && typeof attempt.catch === 'function') attempt.catch(() => render());
  }

  audio.addEventListener('play', render);
  audio.addEventListener('pause', render);

  /* ---------- Keep repeating ----------
     loop = true is enough in most browsers, but some still stop at the
     end of the file. When that happens, start again from the top. */
  function restart() {
    if (!wanted || stopped || failed) return;
    try { audio.currentTime = 0; } catch { /* ignore */ }
    play();
  }
  const atEnd = () => audio.ended || (audio.duration > 0 && audio.currentTime >= audio.duration - 0.35);
  audio.addEventListener('ended', restart);
  audio.addEventListener('pause', () => { if (wanted && atEnd()) restart(); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && wanted && !stopped && audio.paused && atEnd()) restart();
  });
  audio.addEventListener('error', () => {
    failed = true;
    dock.classList.add('has-error');
    render();
  });
  if (progress) {
    audio.addEventListener('timeupdate', () => {
      const d = audio.duration;
      progress.style.setProperty('--p', d ? String(Math.min(1, audio.currentTime / d)) : '0');
    });
  }

  /* ---------- First interaction turns the music on ---------- */
  const UNLOCK_EVENTS = ['pointerdown', 'keydown', 'touchstart'];
  const QUIET_KEYS = new Set(['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'Escape', 'CapsLock']);
  function unlock(event) {
    if (unlocked) return;
    if (event && event.type === 'keydown' && QUIET_KEYS.has(event.key)) return;
    unlocked = true;
    UNLOCK_EVENTS.forEach((type) => window.removeEventListener(type, unlock, true));
    // A press on the player's own buttons is left to those buttons
    const target = event && event.target;
    if (target instanceof Node && (dock.contains(target) || pill.contains(target))) { render(); return; }
    if (!stopped) play();
    render();
  }
  UNLOCK_EVENTS.forEach((type) => window.addEventListener(type, unlock, { capture: true, passive: true }));

  /* ---------- Controls ---------- */
  playBtn.addEventListener('click', () => {
    unlocked = true;
    if (audio.paused) play(); else { wanted = false; audio.pause(); }
  });
  muteBtn.addEventListener('click', () => {
    muted = !muted;
    audio.muted = muted;
    local.set(KEYS.muted, muted ? '1' : '0');
    render();
  });
  closeBtn.addEventListener('click', () => {
    stopped = true;
    wanted = false;
    audio.pause();
    closeDock();
  });
  pill.addEventListener('click', () => {
    stopped = false;
    unlocked = true;
    openDock();
    play();
  });

  // Remember the position for the next page of the site
  window.addEventListener('pagehide', () => {
    session.set(KEYS.state, JSON.stringify({ t: audio.currentTime || 0, playing: !audio.paused }));
  });

  /* ---------- Start ---------- */
  openDock();
  render();
  // Coming from another page of the site while the song was playing: try to carry on.
  // Some browsers still want a click first; then it waits for one as usual.
  if (resume && resume.playing) {
    wanted = true;
    const attempt = audio.play();
    if (attempt && typeof attempt.then === 'function') {
      attempt.then(() => {
        unlocked = true;
        UNLOCK_EVENTS.forEach((type) => window.removeEventListener(type, unlock, true));
        render();
      }).catch(() => render());
    }
  }

  /* ---------- Welcome screen ----------
     It shows on a fresh open or a refresh (the small script in <head>
     decides), never when moving around inside the site. The "Back to
     welcome" button opens it again on demand. */
  /* A pixel rocket lifts off when the visitor presses Enter. It flies
     over the Welcome as it fades and is gone after about 1.3 s; the
     music has already started by then. */
  const ROCKET = [
    '.....W.....',
    '....WWW....',
    '....WPW....',
    '...WPPPW...',
    '...DPPPD...',
    '...DAAAD...',
    '...DAPAD...',
    '...DAAAD...',
    '...DPPPD...',
    '...DPPPD...',
    '..WDPPPDW..',
    '.WWDPPPDWW.',
    '.WWDMMMDWW.',
    '.W..DMD..W.',
  ];
  const FLAMES = [
    ['....WPW....', '....WPW....', '.....W.....', '...........'],
    ['...WWPWW...', '....WPW....', '....WPW....', '.....W.....'],
  ];
  const PIXEL_CLASS = { W: 'pi-warm', P: 'pi-paper', D: 'pi-dark', A: 'pi-accent', M: 'pi-metal' };
  const pixels = (rows, top = 0) => rows.map((row, y) => [...row].map((c, x) => (
    PIXEL_CLASS[c] ? `<rect x="${x}" y="${y + top}" width="1" height="1" class="${PIXEL_CLASS[c]}"/>` : ''
  )).join('')).join('');
  // Pixel smoke clouds that billow out sideways from the launch spot
  function launchSmoke() {
    const count = root.classList.contains('low-power') ? 6 : root.classList.contains('lite') ? 10 : 16;
    const burst = document.createElement('div');
    burst.className = 'rocket-burst';
    burst.setAttribute('aria-hidden', 'true');
    let clouds = '';
    for (let i = 0; i < count; i += 1) {
      const side = i % 2 ? 1 : -1;
      const reach = 0.25 + ((i * 37) % 100) / 100 * 0.75;            // 25%..100% of the way out
      const dx = Math.round(side * reach * 46);                     // in vw
      const dy = -Math.round(8 + ((i * 53) % 90));                  // px, a little upward
      const scale = (1.6 + ((i * 29) % 100) / 100 * 1.8).toFixed(2);
      const delay = (((i * 17) % 100) / 100 * 0.18).toFixed(2);
      clouds += `<i class="${i % 5 === 0 ? 'is-warm' : ''}" style="--dx:${dx}vw;--dy:${dy}px;--s:${scale};--d:${delay}s"></i>`;
    }
    burst.innerHTML = clouds;
    document.body.appendChild(burst);
    const remove = () => burst.remove();
    window.setTimeout(remove, 2200);
  }

  function launchRocket() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rocket = document.createElement('div');
    rocket.className = 'rocket-launch';
    rocket.setAttribute('aria-hidden', 'true');
    const puffs = root.classList.contains('low-power') ? 5 : 10;
    rocket.innerHTML = `<svg class="rocket-art" viewBox="0 0 11 18" shape-rendering="crispEdges">${pixels(ROCKET)}`
      + `<g class="rocket-flame rocket-flame-a">${pixels(FLAMES[0], ROCKET.length)}</g>`
      + `<g class="rocket-flame rocket-flame-b">${pixels(FLAMES[1], ROCKET.length)}</g></svg>`
      + `<span class="rocket-smoke">${Array.from({ length: puffs }, (_, i) => `<i style="--d:${(i * 0.09).toFixed(2)}s;--x:${(i % 2 ? 1 : -1) * (4 + (i % 3) * 5)}px"></i>`).join('')}</span>`;
    document.body.appendChild(rocket);
    launchSmoke();
    const remove = () => rocket.remove();
    rocket.addEventListener('animationend', (event) => { if (event.target === rocket) remove(); });
    window.setTimeout(remove, 2500);   // in case the animation never reports its end
  }

  let leaveWelcome = null;
  function wireWelcome() {
    if (!intro) return;
    intro.hidden = false;
    intro.classList.remove('is-leaving');
    const enter = intro.querySelector('[data-intro="enter"]');
    let left = false;
    const leave = () => {
      if (left) return;
      left = true;
      document.removeEventListener('keydown', onKey);
      enter?.removeEventListener('click', leave);
      leaveWelcome = null;
      unlock();
      launchRocket();
      intro.classList.add('is-leaving');
      const done = () => {
        root.classList.remove('show-intro');
        intro.hidden = true;
        intro.classList.remove('is-leaving');
        const target = document.querySelector('main');
        target?.setAttribute('tabindex', '-1');
        target?.focus({ preventScroll: true });
      };
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) done(); else window.setTimeout(done, 900);
    };
    const onKey = (event) => {
      if (event.key !== 'Enter' || event.target === enter) return;
      event.preventDefault();
      leave();
    };
    enter?.addEventListener('click', leave);
    document.addEventListener('keydown', onKey);
    leaveWelcome = leave;
    window.setTimeout(() => enter?.focus(), 60);
  }
  if (intro) {
    if (root.classList.contains('show-intro')) wireWelcome();
    else intro.hidden = true;
  }
  // One listener for every "Back to welcome" button, also those on a page opened later
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element) || !event.target.closest('[data-open-welcome]')) return;
    if (!intro || leaveWelcome) return;
    root.classList.add('show-intro');
    wireWelcome();
  });
})();

/* ------------------------------------------------------------------
   While the Welcome screen is open the page behind it stays put:
   no wheel, touch or keyboard scrolling. The CSS pins the page; this
   remembers where the visitor was, so "Back to welcome" and Enter
   bring them back to the same spot.
   ------------------------------------------------------------------ */
(() => {
  const root = document.documentElement;
  const open = () => root.classList.contains('show-intro');
  const SCROLL_KEYS = new Set([' ', 'Spacebar', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  let savedY = 0;
  let lastY = 0;                 // kept while scrolling, read before the page gets pinned
  let locked = false;
  window.addEventListener('scroll', () => { if (!locked) lastY = window.scrollY || 0; }, { passive: true });

  function lock() {
    if (locked) return;
    locked = true;
    savedY = lastY;
    root.style.setProperty('--lock-top', `-${savedY}px`);
  }
  function release() {
    if (!locked) return;
    locked = false;
    root.style.removeProperty('--lock-top');
    window.scrollTo(0, savedY);
  }

  // A refresh lands at the top of the page behind the Welcome
  if (open() && 'scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (open()) lock();
  new MutationObserver(() => { if (open()) lock(); else release(); })
    .observe(root, { attributes: true, attributeFilter: ['class'] });

  const block = (event) => { if (open() && event.cancelable) event.preventDefault(); };
  window.addEventListener('wheel', block, { passive: false });
  window.addEventListener('touchmove', (event) => { if (event.touches && event.touches.length > 1) return; block(event); }, { passive: false });
  window.addEventListener('keydown', (event) => {
    if (!open() || !SCROLL_KEYS.has(event.key)) return;
    // Space still presses the focused button (like Enter)
    const t = event.target;
    if ((event.key === ' ' || event.key === 'Spacebar') && t instanceof Element && t.closest('button, a, [role="button"]')) return;
    event.preventDefault();
  });
})();
}))(window.SiteNav ? window.SiteNav.persist : (fn) => fn());
