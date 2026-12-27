/* ==================================================================
   ALFAN HANIF — DIRECT CONVERSATION THREAD LOGIC (thread.js v3)
   - Loads & continues private thread via 32-hex ?t=<token>
   - Live Darkness / Classic theme toggle + URL ?theme= sync
   - Locked-thread handling + client-side anti-spam cooldown
   ================================================================== */
(() => {
  const THREAD_API = 'https://cyqvzlkavryvhaleptdf.supabase.co/functions/v1/thread';
  const THEME_KEY = 'alfan-thread-theme';
  const COOLDOWN_MS = 5000;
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

  /* ---------- Live Theme Switcher (Darkness <-> Classic) ---------- */
  function applyTheme(theme) {
    const next = theme === 'classic' ? 'classic' : 'darkness';
    document.documentElement.dataset.theme = next;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', next === 'classic' ? '#f3f1ea' : '#050507');
    $$('[data-set-theme]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.setTheme === next));
    });
    try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
  }

  $$('[data-set-theme]').forEach((btn) => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.setTheme));
  });
  applyTheme(document.documentElement.dataset.theme || 'darkness');

  /* ---------- Helpers ---------- */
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
    } catch { return ''; }
  };

  function showError(titleHtml, desc) {
    chatPanel.hidden = true;
    stateCard.hidden = false;
    stateTitle.innerHTML = titleHtml;
    stateDesc.textContent = desc;
    if (stateActions) stateActions.hidden = false;
  }

  function renderThread(t) {
    stateCard.hidden = true;
    chatPanel.hidden = false;
    btnRefresh.hidden = false;
    btnCopy.hidden = false;

    $('#chat-subject').textContent = t.subject || 'Portfolio Inquiry';
    $('#chat-meta').textContent = `Dimulai oleh ${t.sender_name} · ${fmtTime(t.created_at)} WIB`;

    const pill = $('#chat-status-pill');
    if (t.is_locked) {
      pill.textContent = 'THREAD LOCKED';
      pill.dataset.state = 'locked';
      if (form) form.hidden = true;
      if (lockedNotice) lockedNotice.hidden = false;
    } else {
      pill.textContent = t.status === 'replied' ? 'ALFAN REPLIED' : 'WAITING REPLY';
      pill.dataset.state = t.status === 'replied' ? 'replied' : 'waiting';
      if (form) form.hidden = false;
      if (lockedNotice) lockedNotice.hidden = true;
    }

    const items = [
      {
        role: 'visitor',
        name: `${t.sender_name} (Anda)`,
        time: t.created_at,
        body: t.message,
      },
      ...(t.replies || []).map((r) => ({
        role: r.sender_role === 'visitor' ? 'visitor' : 'owner',
        name: r.sender_role === 'visitor' ? `${r.sender_name || t.sender_name} (Anda)` : 'Alfan Hanif',
        time: r.created_at,
        body: r.reply_body,
      })),
    ];

    const countEl = $('#chat-count-pill');
    if (countEl) countEl.textContent = `${items.length} pesan`;

    chatStream.innerHTML = items.map((item) => `
      <article class="bubble bubble-${item.role}">
        <div class="bubble-head">
          <strong>${esc(item.name)}</strong>
          <span>${esc(fmtTime(item.time))} WIB</span>
        </div>
        <p class="bubble-text">${esc(item.body)}</p>
      </article>
    `).join('');

    chatStream.scrollTop = chatStream.scrollHeight;
  }

  async function loadThread() {
    if (!/^[a-f0-9]{24,64}$/.test(token)) {
      showError('Link tidak <em>valid.</em>', 'Tautan percakapan tidak lengkap atau tidak ditemukan. Anda dapat mengirim pesan baru melalui halaman portfolio.');
      return;
    }
    try {
      const res = await fetch(`${THREAD_API}?t=${encodeURIComponent(token)}`, { method: 'GET', mode: 'cors' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.thread) {
        showError('Percakapan tidak <em>ditemukan.</em>', 'Percakapan mungkin sudah dihapus atau tautan salah. Anda dapat memulai pesan baru di halaman utama.');
        return;
      }
      renderThread(data.thread);
    } catch {
      showError('Koneksi <em>terputus.</em>', 'Gagal terhubung ke server percakapan. Periksa internet Anda lalu muat ulang halaman.');
    }
  }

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
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      form?.requestSubmit();
    }
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const waitLeft = COOLDOWN_MS - (Date.now() - lastReplySentAt);
    if (waitLeft > 0) {
      setStatus(`Mohon tunggu ${Math.ceil(waitLeft / 1000)} detik sebelum mengirim balasan berikutnya.`, 'error');
      return;
    }

    const fd = new FormData(form);
    const replyBody = String(fd.get('reply_body') || '').trim();
    const website = String(fd.get('website') || '').trim();
    if (!replyBody) { setStatus('Tulis balasan Anda terlebih dahulu.', 'error'); return; }

    const origHtml = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Mengirim…';
    setStatus('Mengirim balasan ke Alfan Hanif…', 'info');

    try {
      const res = await fetch(THREAD_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, reply_body: replyBody, website }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setStatus(json.error || 'Gagal mengirim balasan. Coba lagi sebentar.', 'error');
        if (res.status === 403) await loadThread();
        return;
      }
      lastReplySentAt = Date.now();
      input.value = '';
      if (counter) counter.textContent = '0 / 4000';
      setStatus('Balasan terkirim! Alfan menerima notifikasi langsung di Owner Console.', 'success');
      await loadThread();
    } catch {
      setStatus('Koneksi bermasalah. Silakan coba lagi.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;
    }
  });

  btnRefresh?.addEventListener('click', () => loadThread());
  btnCopy?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      btnCopy.textContent = 'Copied ✓';
      setTimeout(() => { btnCopy.textContent = 'Copy Link'; }, 1800);
    } catch { /* ignore */ }
  });

  loadThread();
})();
