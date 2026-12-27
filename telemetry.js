/* ==================================================================
   ALFAN HANIF — LIVE VISITOR TELEMETRY & SEND-A-MESSAGE ENGINE
   Sends lightweight visitor activity & contact messages to the
   validated Supabase Edge Function (`ingest`). Zero direct DB keys
   or read access exposed to visitors; zero UI blocking.
   ================================================================== */
((run) => run(() => {
  if (window.__ALFAN_TELEMETRY_INIT) return;
  window.__ALFAN_TELEMETRY_INIT = true;

  const INGEST_URL = 'https://cyqvzlkavryvhaleptdf.supabase.co/functions/v1/ingest';
  const SESS_KEY = 'alfan-visit-sid';
  const IGNORE_KEY = 'alfan-owner-ignore-tracking';
  const COOLDOWN_KEY = 'alfan-msg-last-sent';
  const MSG_COOLDOWN_MS = 30000;
  let formReadyMono = typeof performance !== 'undefined' ? performance.now() : Date.now();

  function getSessionId() {
    try {
      let sid = sessionStorage.getItem(SESS_KEY);
      if (!sid) {
        sid = (typeof crypto !== 'undefined' && crypto.randomUUID)
          ? crypto.randomUUID().replace(/-/g, '').slice(0, 20)
          : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
        sessionStorage.setItem(SESS_KEY, sid);
      }
      return sid;
    } catch {
      return `s${Date.now().toString(36)}`;
    }
  }

  function isIgnoredOwner() {
    try { return localStorage.getItem(IGNORE_KEY) === '1'; } catch { return false; }
  }

  function detectTheme() {
    const p = location.pathname.toLowerCase();
    if (p.includes('classic.html') || p.includes('profile.html') && !p.includes('realm-profile.html')) return 'classic';
    return 'darkness';
  }

  function getTimezone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; }
  }

  function getScreen() {
    return `${window.innerWidth}x${window.innerHeight}`;
  }

  function getReferrer() {
    if (!document.referrer) return 'Direct';
    try {
      const ref = new URL(document.referrer);
      if (ref.origin === location.origin) return `Internal (${ref.pathname || '/'})`;
      return ref.hostname + (ref.pathname && ref.pathname !== '/' ? ref.pathname.slice(0, 80) : '');
    } catch {
      return document.referrer.slice(0, 160);
    }
  }

  let lastPageTrack = '';
  let lastPageTime = 0;

  function sendEvent(eventType, detail, extra = {}) {
    if (isIgnoredOwner()) return;
    const path = extra.page_path || (location.pathname || '/');
    const now = Date.now();
    if (eventType === 'pageview' && path === lastPageTrack && now - lastPageTime < 2500) return;
    if (eventType === 'pageview') {
      lastPageTrack = path;
      lastPageTime = now;
    }
    const payload = {
      kind: 'visit',
      event_type: eventType,
      page_path: path,
      theme: extra.theme || detectTheme(),
      event_detail: detail ? String(detail).slice(0, 220) : null,
      referrer: getReferrer(),
      session_id: getSessionId(),
      screen_size: getScreen(),
      timezone: getTimezone(),
    };
    try {
      fetch(INGEST_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
        mode: 'cors',
      }).catch(() => {});
    } catch { /* ignore */ }
  }

  // 1. Track initial pageview (deferred slightly so critical rendering stays 100% instant)
  const trackNow = () => sendEvent('pageview', document.title);
  if ('requestIdleCallback' in window) window.requestIdleCallback(trackNow, { timeout: 1500 });
  else setTimeout(trackNow, 400);

  // 2. Track SPA route swaps (Darkness & Classic)
  window.addEventListener('realm:navigated', () => sendEvent('pageview', document.title));
  window.addEventListener('site:navigated', () => sendEvent('pageview', document.title));

  // 3. Track high-signal portfolio interactions (projects, CV, videos, AWX game, theme switch, outbound links)
  document.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;

    const proj = t.closest('[data-open-project], [data-open-cert], [data-open-lang], [data-open-intern-banner]');
    if (proj) {
      const label = proj.getAttribute('data-open-project')
        || proj.getAttribute('data-open-cert')
        || proj.getAttribute('data-open-lang')
        || `bappeda-banner-${proj.getAttribute('data-open-intern-banner')}`;
      sendEvent('project_open', label);
      return;
    }

    if (t.closest('[data-cv]')) {
      sendEvent('cv_open', 'CV Viewer Modal');
      return;
    }

    if (t.closest('#term-start')) {
      sendEvent('trade_start', 'AWX Trading Session');
      return;
    }

    const vid = t.closest('[data-mp4], [data-yt], [data-yt-trigger]');
    if (vid) {
      const vLabel = vid.getAttribute('data-title') || vid.getAttribute('data-mp4') || vid.getAttribute('data-yt') || 'Video';
      sendEvent('video_play', vLabel);
      return;
    }

    const link = t.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (href.includes('classic.html') || (href === 'index.html' && detectTheme() === 'classic')) {
      sendEvent('theme_switch', href.includes('classic') ? 'To Classic' : 'To Darkness');
      return;
    }
    if (/^https?:\/\//i.test(href) && !href.includes(location.hostname)) {
      sendEvent('outbound_click', href.slice(0, 180));
    }
  }, { passive: true });

  // 4. Delegated "Send a Message" Form Handler (works across Darkness, Classic & SPA swaps!)
  document.addEventListener('submit', async (e) => {
    const form = e.target instanceof HTMLFormElement && e.target.matches('[data-contact-form]') ? e.target : null;
    if (!form) return;
    e.preventDefault();

    const submitBtn = form.querySelector('[type="submit"]');
    const statusEl = form.querySelector('[data-msg-status]');
    const setStatus = (text, kind) => {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.dataset.state = kind || '';
      statusEl.hidden = !text;
    };

    const fd = new FormData(form);
    const senderName = String(fd.get('sender_name') || '').trim();
    const senderEmail = String(fd.get('sender_email') || '').trim();
    const subject = String(fd.get('subject') || '').trim() || 'Portfolio Inquiry';
    const message = String(fd.get('message') || '').trim();
    const website = String(fd.get('website') || '').trim();

    // Anti-spam client-side cooldown (30s between new contact messages)
    try {
      const lastSent = Number(localStorage.getItem(COOLDOWN_KEY) || '0');
      const left = MSG_COOLDOWN_MS - (Date.now() - lastSent);
      if (left > 0) {
        setStatus(`Mohon tunggu ${Math.ceil(left / 1000)} detik sebelum mengirim pesan baru.`, 'error');
        return;
      }
    } catch { /* ignore */ }

    if (senderName.length < 2) {
      setStatus('Mohon masukkan nama Anda (minimal 2 karakter).', 'error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(senderEmail)) {
      setStatus('Format email belum valid. Periksa kembali alamat email Anda.', 'error');
      return;
    }
    if (message.length < 3) {
      setStatus('Mohon tulis pesan Anda terlebih dahulu.', 'error');
      return;
    }

    const origLabel = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';
    }
    setStatus('Mengirim pesan langsung ke inbox Alfan...', 'pending');

    try {
      const res = await fetch(INGEST_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'message',
          sender_name: senderName,
          sender_email: senderEmail,
          subject,
          message,
          website,
          fill_ms: Math.max(0, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - formReadyMono)),
          source_page: form.dataset.sourcePage || `${detectTheme()} (${location.pathname || '/'})`,
          session_id: getSessionId(),
          referrer: getReferrer(),
          screen_size: getScreen(),
          timezone: getTimezone(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setStatus(json.error || 'Gagal mengirim pesan. Coba lagi beberapa saat.', 'error');
      } else {
        form.reset();
        formReadyMono = typeof performance !== 'undefined' ? performance.now() : Date.now();
        try { localStorage.setItem(COOLDOWN_KEY, String(Date.now())); } catch { /* ignore */ }
        if (json.thread_token && statusEl) {
          const curTheme = detectTheme();
          const tUrl = `thread.html?t=${encodeURIComponent(json.thread_token)}&theme=${curTheme}`;
          statusEl.dataset.state = 'success';
          statusEl.hidden = false;
          statusEl.innerHTML = `Pesan terkirim! <a href="${tUrl}" style="color:inherit;text-decoration:underline;font-weight:700;">Buka Ruang Chat &amp; Lanjutkan Balasan →</a>`;
        } else {
          setStatus('Pesan berhasil terkirim langsung ke dashboard Alfan! Terima kasih sudah menghubungi.', 'success');
        }
        window.darkSFX?.enter();
      }
    } catch {
      setStatus('Koneksi bermasalah. Silakan coba lagi atau kirim via email langsung.', 'error');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origLabel;
      }
    }
  });
}))(window.RealmNav ? window.RealmNav.persist : (window.SiteNav ? window.SiteNav.persist : (fn) => fn()));
