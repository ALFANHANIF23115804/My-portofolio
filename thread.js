/* ==================================================================
   ALFAN HANIF — DIRECT CONVERSATION THREAD LOGIC (thread.js)
   Loads & continues a single private conversation via 32-hex ?t=<token>
   ================================================================== */
(() => {
  const THREAD_API = 'https://cyqvzlkavryvhaleptdf.supabase.co/functions/v1/thread';
  const $ = (s) => document.querySelector(s);

  const params = new URLSearchParams(location.search);
  const token = (params.get('t') || '').trim().toLowerCase();

  const stateCard = $('#thread-state');
  const stateTitle = $('#state-title');
  const stateDesc = $('#state-desc');
  const stateBack = $('#state-back');
  const chatPanel = $('#chat-panel');
  const chatStream = $('#chat-stream');
  const btnRefresh = $('#btn-refresh');
  const btnCopy = $('#btn-copy-link');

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
    stateBack.hidden = false;
  }

  function renderThread(t) {
    stateCard.hidden = true;
    chatPanel.hidden = false;
    btnRefresh.hidden = false;
    btnCopy.hidden = false;

    $('#chat-subject').textContent = t.subject || 'Portfolio Inquiry';
    $('#chat-meta').textContent = `Dimulai oleh ${t.sender_name} · ${fmtTime(t.created_at)} WIB`;
    const pill = $('#chat-status-pill');
    pill.textContent = t.status === 'replied' ? 'ALFAN REPLIED' : 'WAITING REPLY';
    pill.dataset.state = t.status === 'replied' ? 'replied' : 'waiting';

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

  const form = $('#thread-reply-form');
  const input = $('#reply-input');
  const submitBtn = $('#reply-submit');
  const statusEl = $('#composer-status');
  const setStatus = (txt, kind) => {
    statusEl.textContent = txt;
    statusEl.dataset.state = kind || '';
    statusEl.hidden = !txt;
  };

  input?.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      form?.requestSubmit();
    }
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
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
        return;
      }
      input.value = '';
      setStatus('Balasan terkirim! Alfan langsung menerima notifikasi di dashboard & email.', 'success');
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
