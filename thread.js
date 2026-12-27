/* ==================================================================
   ALFAN HANIF — LIVE TWO-WAY CONVERSATION THREAD (thread.js v4)
   - WhatsApp-style continuous live chat synced automatically every 4s
   - Zero-flicker signature diffing (never interrupts typing!)
   - Live Darkness / Classic theme toggle + Date Dividers + Enter send
   ================================================================== */
(() => {
  const THREAD_API = 'https://cyqvzlkavryvhaleptdf.supabase.co/functions/v1/thread';
  const THEME_KEY = 'alfan-thread-theme';
  const COOLDOWN_MS = 3500;
  const POLL_MS = 2500;
  const MAX_POLL_MS = 60 * 60_000;
  const isTouch = window.matchMedia && window.matchMedia('(pointer: coarse), (max-width: 760px)').matches;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  const params = new URLSearchParams(location.search);
  const token = (params.get('t') || '').trim().toLowerCase();

  const stateCard = $('#thread-state');
  const stateTitle = $('#state-title');
  const stateDesc = $('#state-desc');
  const stateActions = $('#state-actions');
  const chatPanel = $('#chat-panel');
  const chatStream = $('#chat-stream');
  const lockedNotice = $('#locked-notice');
  const form = $('#thread-reply-form');
  const input = $('#reply-input');
  const counter = $('#char-counter');
  const submitBtn = $('#reply-submit');
  const statusEl = $('#composer-status');
  const btnRefresh = $('#btn-refresh');
  const btnCopy = $('#btn-copy-link');

  let lastReplySentAt = 0;
  let lastRenderSig = '';
  let pollTimer = 0;
  let pollStartedAt = Date.now();
  let threadLocked = false;

  /* ---------- Live Theme Switcher (Darkness <-> Classic) ---------- */
  function applyTheme(theme, syncUrl = false) {
    const next = theme === 'classic' ? 'classic' : 'darkness';
    document.documentElement.dataset.theme = next;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', next === 'classic' ? '#f3f1ea' : '#050507');
    $$('[data-set-theme]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.setTheme === next));
    });
    try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
    if (syncUrl) {
      try {
        const u = new URL(location.href);
        u.searchParams.set('theme', next);
        history.replaceState(null, '', u.href);
      } catch { /* ignore */ }
    }
  }

  $$('[data-set-theme]').forEach((btn) => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.setTheme, true));
  });
  applyTheme(document.documentElement.dataset.theme || 'darkness', false);

  /* ---------- Helpers ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  const wibDayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' });
  const wibClockFmt = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false });
  const wibDateLabelFmt = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric' });
  const wibFullFmt = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  const fmtTime = (iso) => { try { return wibFullFmt.format(new Date(iso)); } catch { return ''; } };
  const fmtClock = (iso) => { try { return wibClockFmt.format(new Date(iso)).replace('.', ':'); } catch { return ''; } };
  const fmtDay = (iso) => {
    try {
      const k = wibDayFmt.format(new Date(iso));
      if (k === wibDayFmt.format(new Date())) return 'Hari ini';
      if (k === wibDayFmt.format(new Date(Date.now() - 86_400_000))) return 'Kemarin';
      return wibDateLabelFmt.format(new Date(iso));
    } catch { return ''; }
  };

  function showError(titleHtml, desc) {
    stopPolling();
    chatPanel.hidden = true;
    stateCard.hidden = false;
    stateTitle.innerHTML = titleHtml;
    stateDesc.textContent = desc;
    if (stateActions) stateActions.hidden = false;
  }

  function renderThread(t, isBackgroundPoll = false) {
    const replies = t.replies || [];
    const lastId = replies.length ? replies[replies.length - 1].id : 0;
    const sig = `${replies.length}:${lastId}:${t.status}:${Boolean(t.is_locked)}`;
    if (isBackgroundPoll && sig === lastRenderSig) return;
    const hadPrevious = Boolean(lastRenderSig);
    lastRenderSig = sig;
    threadLocked = Boolean(t.is_locked);

    stateCard.hidden = true;
    chatPanel.hidden = false;
    btnRefresh.hidden = false;
    btnCopy.hidden = false;

    $('#chat-subject').textContent = t.subject || 'Portfolio Inquiry';
    $('#chat-meta').textContent = `Dimulai oleh ${t.sender_name} · ${fmtTime(t.created_at)} WIB`;

    const pill = $('#chat-status-pill');
    if (threadLocked) {
      pill.textContent = 'THREAD LOCKED';
      pill.dataset.state = 'locked';
      if (form) form.hidden = true;
      if (lockedNotice) lockedNotice.hidden = false;
      stopPolling();
    } else {
      pill.textContent = t.status === 'replied' ? 'ALFAN REPLIED' : 'WAITING REPLY';
      pill.dataset.state = t.status === 'replied' ? 'replied' : 'waiting';
      if (form) form.hidden = false;
      if (lockedNotice) lockedNotice.hidden = true;
    }

    const items = [
      { role: 'visitor', name: `${t.sender_name} (Anda)`, time: t.created_at, body: t.message },
      ...replies.map((r) => ({
        role: r.sender_role === 'visitor' ? 'visitor' : 'owner',
        name: r.sender_role === 'visitor' ? `${r.sender_name || t.sender_name} (Anda)` : 'Alfan Hanif',
        time: r.created_at,
        body: r.reply_body,
      })),
    ];

    const countEl = $('#chat-count-pill');
    if (countEl) countEl.textContent = `${items.length} pesan`;

    const wasNearBottom = !hadPrevious || (chatStream.scrollHeight - chatStream.scrollTop - chatStream.clientHeight < 120);
    let lastDay = '';
    chatStream.innerHTML = items.map((item) => {
      const dayKey = wibDayFmt.format(new Date(item.time));
      const div = dayKey !== lastDay ? `<div class="chat-date-chip">${esc(fmtDay(item.time))}</div>` : '';
      lastDay = dayKey;
      return `${div}
        <article class="bubble bubble-${item.role}">
          <div class="bubble-head">
            <strong>${esc(item.name)}</strong>
            <span>${esc(fmtClock(item.time))} WIB</span>
          </div>
          <p class="bubble-text">${esc(item.body)}</p>
        </article>`;
    }).join('');

    if (wasNearBottom) {
      chatStream.scrollTop = chatStream.scrollHeight;
    }
  }

  async function loadThread(isBackgroundPoll = false) {
    if (!/^[a-f0-9]{24,64}$/.test(token)) {
      if (!isBackgroundPoll) {
        showError('Link tidak <em>valid.</em>', 'Tautan percakapan tidak lengkap atau tidak ditemukan. Anda dapat mengirim pesan baru melalui halaman portfolio.');
      }
      return;
    }
    try {
      const res = await fetch(`${THREAD_API}?t=${encodeURIComponent(token)}`, { method: 'GET', mode: 'cors', cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.thread) {
        if (!isBackgroundPoll) {
          showError('Percakapan tidak <em>ditemukan.</em>', 'Percakapan mungkin sudah dihapus atau tautan salah. Anda dapat memulai pesan baru di halaman utama.');
        }
        return;
      }
      renderThread(data.thread, isBackgroundPoll);
      if (!isBackgroundPoll && !threadLocked) startPolling();
    } catch {
      if (!isBackgroundPoll) {
        showError('Koneksi <em>terputus.</em>', 'Gagal terhubung ke server percakapan. Periksa internet Anda lalu muat ulang halaman.');
      }
    }
  }

  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = 0; }
  }

  function startPolling() {
    if (pollTimer || threadLocked) return;
    pollStartedAt = Date.now();
    pollTimer = window.setInterval(() => {
      if (document.hidden || threadLocked) return;
      if (Date.now() - pollStartedAt > MAX_POLL_MS) { stopPolling(); return; }
      loadThread(true);
    }, POLL_MS);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !threadLocked && lastRenderSig) {
      pollStartedAt = Date.now();
      loadThread(true);
      startPolling();
    }
  });
  window.addEventListener('focus', () => {
    if (!threadLocked && lastRenderSig) {
      pollStartedAt = Date.now();
      loadThread(true);
    }
  });
  window.addEventListener('online', () => {
    if (!threadLocked && lastRenderSig) {
      pollStartedAt = Date.now();
      loadThread(true);
      startPolling();
    }
  });

  const setStatus = (txt, kind) => {
    if (!statusEl) return;
    statusEl.textContent = txt;
    statusEl.dataset.state = kind || '';
    statusEl.hidden = !txt;
  };

  input?.addEventListener('input', () => {
    if (counter) counter.textContent = `${input.value.length} / 4000`;
  });

  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !isTouch) {
      e.preventDefault();
      form?.requestSubmit();
    }
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const waitLeft = COOLDOWN_MS - (Date.now() - lastReplySentAt);
    if (waitLeft > 0) {
      setStatus(`Mohon tunggu ${Math.ceil(waitLeft / 1000)} detik sebelum mengirim pesan berikutnya.`, 'error');
      return;
    }

    const fd = new FormData(form);
    const replyBody = String(fd.get('reply_body') || '').trim();
    const website = String(fd.get('website') || '').trim();
    if (!replyBody) { setStatus('Tulis pesan Anda terlebih dahulu.', 'error'); return; }

    const origHtml = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Mengirim…';
    setStatus('Mengirim pesan ke Alfan Hanif…', 'info');

    try {
      const res = await fetch(THREAD_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, reply_body: replyBody, website }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setStatus(json.error || 'Gagal mengirim pesan. Coba lagi sebentar.', 'error');
        if (res.status === 403) await loadThread(false);
        return;
      }
      lastReplySentAt = Date.now();
      pollStartedAt = Date.now();
      input.value = '';
      if (counter) counter.textContent = '0 / 4000';
      setStatus('Terkirim live ke Alfan Hanif ✓', 'success');
      await loadThread(false);
      if (!isTouch) input.focus();
    } catch {
      setStatus('Koneksi bermasalah. Silakan coba lagi.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;
    }
  });

  btnRefresh?.addEventListener('click', () => {
    pollStartedAt = Date.now();
    loadThread(false);
  });
  btnCopy?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      btnCopy.textContent = 'Copied ✓';
      setTimeout(() => { btnCopy.textContent = 'Copy Link'; }, 1800);
    } catch { /* ignore */ }
  });

  loadThread(false);
})();
