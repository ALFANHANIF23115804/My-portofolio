/* ==================================================================
   ALFAN HANIF — OWNER COMMAND CENTER LOGIC (owner-console.js v4)
   - Enforces owner-only authentication (Supabase Auth + Postgres RLS)
   - Live Supabase Realtime feed for visits, messages, replies & /admin probes
   - Inline Reply Composer with automatic HTML email notification (Resend/Brevo)
   - WIB-aligned 14-day traffic chart, inbox management & CSV export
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

  const state = {
    visits: [],
    messages: [],
    repliesByMsg: new Map(),
    probes: [],
    msgFilter: 'all',
    msgQuery: '',
    actFilter: 'all',
    actQuery: '',
    openReplyIds: new Set(),
    emailEngine: { configured: false, provider: 'none', from: null },
    rtChannel: null,
    bootedUserId: null,
    booting: false,
  };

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
        second: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso || '';
    }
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
    el.innerHTML = `<i class="dot ${ok ? 'dot-green' : 'dot-red'}" aria-hidden="true"></i>${esc(label)}`;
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

  /* ---------- Auth UI Tabs ---------- */
  $$('[data-auth-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.authTab;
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

  // Password login
  $('#login-password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = ($('#pw-email').value || '').trim().toLowerCase();
    const password = $('#pw-pass').value || '';
    if (email !== OWNER_EMAIL) {
      logUnauthorizedEmail(email);
      setAuthStatus('Access Denied — Email bukan akun owner. Percobaan ini dicatat di log keamanan.', 'error');
      return;
    }
    if (!password) {
      setAuthStatus('Masukkan password owner Anda.', 'error');
      return;
    }
    const btn = $('#pw-submit');
    btn.disabled = true;
    setAuthStatus('Memverifikasi kredensial owner...', 'info');
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    btn.disabled = false;
    if (error || !data?.user) {
      setAuthStatus(error?.message || 'Login gagal. Periksa kembali email & password owner Anda.', 'error');
      return;
    }
    await handleVerifiedSession(data.session);
  });

  // Send OTP / Magic Link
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
    setAuthStatus('Mengirim kode verifikasi (OTP) & Magic Link ke email owner...', 'info');
    const redirectTo = `${location.origin}${location.pathname}`;
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo },
    });
    btn.disabled = false;
    if (error) {
      setAuthStatus(`Gagal mengirim OTP: ${error.message}`, 'error');
      return;
    }
    $('#otp-verify-form').hidden = false;
    setAuthStatus('Kode OTP & Magic Link sudah terkirim ke alfanhanifdwiputra@students.amikom.ac.id. Cek Inbox/Spam lalu masukkan kodenya di bawah.', 'success');
    $('#otp-code')?.focus();
  });

  // Verify OTP code
  $('#otp-verify-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = ($('#otp-email').value || OWNER_EMAIL).trim().toLowerCase();
    const token = ($('#otp-code').value || '').trim().replace(/\s+/g, '');
    if (email !== OWNER_EMAIL) {
      logUnauthorizedEmail(email);
      setAuthStatus('Access Denied.', 'error');
      return;
    }
    if (token.length < 6) {
      setAuthStatus('Masukkan kode verifikasi dari email Anda.', 'error');
      return;
    }
    const btn = $('#otp-verify-btn');
    btn.disabled = true;
    setAuthStatus('Memverifikasi kode OTP...', 'info');
    const { data, error } = await sb.auth.verifyOtp({ email, token, type: 'email' });
    btn.disabled = false;
    if (error || !data?.session) {
      setAuthStatus(error?.message || 'Kode OTP tidak valid atau sudah kedaluwarsa.', 'error');
      return;
    }
    await handleVerifiedSession(data.session);
  });

  /* ---------- Session Verification & Gate Unlock (Single-Boot Guarded) ---------- */
  async function handleVerifiedSession(session) {
    if (!session?.user) {
      lockConsole();
      return;
    }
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

      await Promise.all([loadAllData(), checkEmailEngineStatus()]);
      subscribeRealtime();
    } finally {
      state.booting = false;
    }
  }

  function lockConsole(errMsg) {
    if (state.rtChannel) {
      sb.removeChannel(state.rtChannel);
      state.rtChannel = null;
    }
    state.bootedUserId = null;
    state.booting = false;
    state.visits = [];
    state.messages = [];
    state.repliesByMsg.clear();
    state.probes = [];
    state.openReplyIds.clear();
    $('#dashboard-app').hidden = true;
    $('#auth-gate').hidden = false;
    if (errMsg) setAuthStatus(errMsg, 'error');
  }

  /* ---------- Data Fetching (RLS-Protected Owner Queries) ---------- */
  function indexReplies(rows) {
    const map = new Map();
    (rows || []).forEach((r) => {
      if (!map.has(r.message_id)) map.set(r.message_id, []);
      map.get(r.message_id).push(r);
    });
    state.repliesByMsg = map;
  }

  async function loadAllData() {
    const [vRes, mRes, rRes, pRes] = await Promise.all([
      sb.from('site_visits').select('*').order('created_at', { ascending: false }).limit(500),
      sb.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(200),
      sb.from('message_replies').select('*').order('created_at', { ascending: true }).limit(500),
      sb.from('admin_probes').select('*').order('created_at', { ascending: false }).limit(200),
    ]);

    const err = vRes.error || mRes.error || rRes.error || pRes.error;
    if (err) {
      showToast(`Load error: ${err.message}`);
      return;
    }

    state.visits = vRes.data || [];
    state.messages = mRes.data || [];
    indexReplies(rRes.data || []);
    state.probes = pRes.data || [];
    renderAll();
  }

  async function checkEmailEngineStatus() {
    const badge = $('#email-engine-badge');
    const txt = $('#email-engine-text');
    const note = $('#email-setup-note');
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(REPLY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ mode: 'status' }),
      });
      const data = await res.json().catch(() => ({}));
      state.emailEngine = {
        configured: Boolean(data.email_configured),
        provider: data.provider || 'none',
        from: data.from || null,
      };
      if (badge && txt) {
        if (state.emailEngine.configured) {
          badge.className = 'chk-ok';
          badge.textContent = 'ACTIVE';
          txt.textContent = `Auto-email aktif via ${String(state.emailEngine.provider).toUpperCase()} (${state.emailEngine.from || 'configured'}). Balasan langsung masuk ke email pengirim.`;
          if (note) note.hidden = true;
        } else {
          badge.className = 'chk-warn';
          badge.textContent = 'SETUP NEEDED';
          txt.textContent = 'Balasan tersimpan di database, tetapi BREVO_API_KEY / RESEND_API_KEY belum dipasang untuk pengiriman email otomatis.';
          if (note) note.hidden = false;
        }
      }
    } catch {
      if (badge && txt) {
        badge.className = 'chk-warn';
        badge.textContent = 'OFFLINE';
        txt.textContent = 'Could not check reply-message Edge Function status.';
      }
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
        renderKPIs();
        renderTrafficChart();
        renderBreakdowns();
        renderActivity();
        showToast(`New visitor: ${payload.new.page_path} (${payload.new.country || 'Unknown'})`);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'contact_messages' }, (payload) => {
        if (!payload.new || state.messages.some((m) => m.id === payload.new.id)) return;
        state.messages.unshift(payload.new);
        renderKPIs();
        renderTrafficChart();
        renderMessages();
        showToast(`New message from ${payload.new.sender_name}!`);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'message_replies' }, (payload) => {
        const rep = payload.new;
        if (!rep) return;
        const list = state.repliesByMsg.get(rep.message_id) || [];
        if (!list.some((x) => x.id === rep.id)) {
          list.push(rep);
          state.repliesByMsg.set(rep.message_id, list);
          renderMessages();
        }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'admin_probes' }, (payload) => {
        if (!payload.new || state.probes.some((p) => p.id === payload.new.id)) return;
        state.probes.unshift(payload.new);
        renderKPIs();
        renderProbes();
        showToast(`Blocked /admin probe from ${payload.new.ip_address || 'unknown'}`);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setRealtimePill('LIVE', true);
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setRealtimePill('RECONNECTING', false);
      });
  }

  /* ---------- Rendering ---------- */
  function renderAll() {
    renderKPIs();
    renderTrafficChart();
    renderBreakdowns();
    renderMessages();
    renderActivity();
    renderProbes();
  }

  function renderKPIs() {
    const pageviews = state.visits.filter((v) => v.event_type === 'pageview');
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

    $('#kpi-visits').textContent = String(pageviews.length);
    $('#kpi-events-sub').textContent = `${state.visits.length} total tracked events`;
    $('#kpi-unique').textContent = String(uniqueVisitors);
    $('#kpi-sessions-sub').textContent = `${uniqueSessions} distinct sessions`;
    $('#kpi-today').textContent = String(todayCount);
    $('#kpi-unread').textContent = String(unread);
    $('#kpi-unread-card').classList.toggle('has-unread', unread > 0);
    $('#kpi-msg-total-sub').textContent = `${state.messages.length} total inbox messages`;
    $('#kpi-theme-ratio').textContent = totalTheme ? `${darkPct}% / ${100 - darkPct}%` : '—';
    $('#kpi-device-sub').textContent = `${mobCnt} mobile · ${deskCnt} desktop`;
    $('#kpi-probes').textContent = String(state.probes.length);

    $('#tab-badge-msg').textContent = unread > 0 ? `${unread} new` : String(state.messages.length);
    $('#tab-badge-act').textContent = String(state.visits.length);
    $('#tab-badge-sec').textContent = String(state.probes.length);
  }

  function renderTrafficChart() {
    const canvas = $('#traffic-chart');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const W = Math.max(300, Math.round(rect.width || 620));
    const H = 195;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Exact 14-day WIB (Asia/Jakarta) buckets
    const days = [];
    const now = Date.now();
    for (let i = 13; i >= 0; i--) {
      const ts = now - i * 86_400_000;
      const key = toWibDay(ts);
      const parts = key.split('-');
      const label = parts.length === 3 ? `${parts[2]}/${parts[1]}` : key;
      days.push({ key, label, visits: 0, msgs: 0 });
    }
    const byKey = Object.fromEntries(days.map((d) => [d.key, d]));
    state.visits.forEach((v) => {
      const k = toWibDay(v.created_at);
      if (byKey[k]) byKey[k].visits += 1;
    });
    state.messages.forEach((m) => {
      const k = toWibDay(m.created_at);
      if (byKey[k]) byKey[k].msgs += 1;
    });

    const maxV = Math.max(4, ...days.map((d) => d.visits));
    const padL = 32;
    const padR = 12;
    const padT = 16;
    const padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    ctx.strokeStyle = 'rgba(242, 242, 242, 0.08)';
    ctx.lineWidth = 1;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#6e6a7a';
    for (let g = 0; g <= 4; g++) {
      const y = padT + (plotH * g) / 4;
      ctx.beginPath();
      ctx.moveTo(padL, Math.round(y) + 0.5);
      ctx.lineTo(W - padR, Math.round(y) + 0.5);
      ctx.stroke();
      const val = Math.round(maxV * (1 - g / 4));
      ctx.fillText(String(val), 2, y + 3);
    }

    const slot = plotW / days.length;
    const barW = Math.max(6, Math.min(24, slot * 0.54));

    days.forEach((d, idx) => {
      const cx = padL + slot * idx + slot * 0.5;
      const bh = (d.visits / maxV) * plotH;
      const x = Math.round(cx - barW * 0.5);
      const y = Math.round(padT + plotH - bh);

      const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
      grad.addColorStop(0, '#e11d48');
      grad.addColorStop(1, 'rgba(59, 130, 246, 0.35)');
      ctx.fillStyle = d.visits > 0 ? grad : 'rgba(255,255,255,0.06)';
      ctx.fillRect(x, y, barW, Math.max(2, bh));

      if (d.msgs > 0) {
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(cx, Math.max(padT + 4, y - 6), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (idx % 2 === 0 || idx === days.length - 1) {
        ctx.fillStyle = '#8b8798';
        ctx.textAlign = 'center';
        ctx.fillText(d.label, cx, H - 8);
      }
    });
    ctx.textAlign = 'left';
  }

  function renderBarList(el, mapObj) {
    if (!el) return;
    const rows = Object.entries(mapObj).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (!rows.length) {
      el.innerHTML = '<li><span class="bar-name" style="color:var(--dim)">No data yet</span></li>';
      return;
    }
    const max = rows[0][1] || 1;
    el.innerHTML = rows.map(([name, cnt]) => `
      <li>
        <div class="bar-row"><span class="bar-name" title="${esc(name)}">${esc(name)}</span><span class="bar-cnt">${cnt}</span></div>
        <div class="bar-track"><i style="width:${Math.max(6, Math.round((cnt / max) * 100))}%"></i></div>
      </li>
    `).join('');
  }

  function renderBreakdowns() {
    const pages = {};
    const devices = {};
    const interactions = {};
    state.visits.forEach((v) => {
      if (v.event_type === 'pageview') pages[v.page_path || '/'] = (pages[v.page_path || '/'] || 0) + 1;
      const dev = `${v.device_type || 'desktop'} · ${v.browser || 'Other'}`;
      devices[dev] = (devices[dev] || 0) + 1;
      if (v.event_type !== 'pageview') {
        const lbl = `${v.event_type}: ${v.event_detail || v.page_path}`;
        interactions[lbl] = (interactions[lbl] || 0) + 1;
      }
    });
    renderBarList($('#top-pages-list'), pages);
    renderBarList($('#top-devices-list'), devices);
    renderBarList($('#top-events-list'), interactions);
  }

  function renderRepliesHtml(messageId) {
    const replies = state.repliesByMsg.get(messageId) || [];
    if (!replies.length) return '';
    return `
      <div class="msg-reply-thread">
        <div class="reply-thread-title">Reply History (${replies.length})</div>
        ${replies.map((r) => {
          const badgeLabel = r.delivery_status === 'sent'
            ? `EMAIL SENT ✓ (${(r.provider || 'email').toUpperCase()})`
            : (r.delivery_status === 'saved_only' ? 'SAVED ONLY · ADD EMAIL KEY' : 'EMAIL FAILED');
          return `
            <div class="reply-bubble">
              <div class="reply-bubble-head">
                <span><strong>${esc(r.subject)}</strong> · ${esc(fmtTime(r.created_at))}</span>
                <span class="delivery-pill delivery-${esc(r.delivery_status)}" title="${esc(r.delivery_error || '')}">${esc(badgeLabel)}</span>
              </div>
              <p class="reply-bubble-body">${esc(r.reply_body)}</p>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderMessages() {
    const box = $('#msg-list');
    if (!box) return;
    const q = state.msgQuery.toLowerCase();
    const list = state.messages.filter((m) => {
      if (state.msgFilter === 'unread' && m.is_read) return false;
      if (state.msgFilter === 'starred' && !m.is_starred) return false;
      if (state.msgFilter === 'replied' && m.status !== 'replied') return false;
      if (!q) return true;
      return [m.sender_name, m.sender_email, m.subject, m.message, m.source_page, m.country]
        .some((x) => String(x || '').toLowerCase().includes(q));
    });

    if (!list.length) {
      box.innerHTML = '<div class="empty-state">No messages match this filter yet. Messages sent via "Send a Message" on alfanhanif.my.id appear here live.</div>';
      return;
    }

    box.innerHTML = list.map((m) => {
      const defSubject = `Re: ${m.subject || 'Portfolio Inquiry'}`;
      const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(m.sender_email)}&su=${encodeURIComponent(defSubject)}`;
      const isOpen = state.openReplyIds.has(m.id);
      return `
        <article class="msg-item ${m.is_read ? '' : 'is-unread'}" data-msg-id="${m.id}">
          <div class="msg-item-head">
            <div class="msg-sender">
              <strong>${esc(m.sender_name)}</strong>
              <a href="${gmailHref}" target="_blank" rel="noopener">${esc(m.sender_email)}</a>
              <span class="status-chip ${m.status === 'replied' ? 'is-replied' : (!m.is_read ? 'is-new' : '')}">${esc(!m.is_read ? 'UNREAD' : m.status.toUpperCase())}</span>
            </div>
            <div class="msg-meta">
              <span>${esc(fmtTime(m.created_at))}</span>
              <span>${esc(m.source_page || '/')}</span>
              <span>${esc(m.country || 'Unknown')} · ${esc(m.ip_address || '-')}</span>
            </div>
          </div>
          <h3 class="msg-subject">${esc(m.subject || 'Portfolio Inquiry')}</h3>
          <p class="msg-body">${esc(m.message)}</p>

          ${renderRepliesHtml(m.id)}

          <div class="msg-actions">
            <button class="btn btn-sm btn-primary" type="button" data-msg-act="toggle-reply" data-id="${m.id}">${isOpen ? 'Close Reply ×' : 'Reply & Notify Email ✉'}</button>
            <button class="btn btn-sm" type="button" data-msg-act="toggle-read" data-id="${m.id}">${m.is_read ? 'Mark Unread' : 'Mark Read ✓'}</button>
            <button class="btn btn-sm" type="button" data-msg-act="toggle-star" data-id="${m.id}">${m.is_starred ? '★ Starred' : '☆ Star'}</button>
            <a class="btn btn-sm" href="${gmailHref}" target="_blank" rel="noopener">Gmail Web ↗</a>
            <button class="btn btn-sm btn-danger" type="button" data-msg-act="delete" data-id="${m.id}">Delete</button>
            <div class="msg-note-row">
              <input type="text" placeholder="Private owner note..." value="${esc(m.owner_note || '')}" data-note-input="${m.id}" />
              <button class="btn btn-sm" type="button" data-msg-act="save-note" data-id="${m.id}">Save Note</button>
            </div>
          </div>

          <form class="reply-composer" data-reply-form="${m.id}" ${isOpen ? '' : 'hidden'} novalidate>
            <div class="reply-composer-head">
              <span>DIRECT EMAIL REPLY → ${esc(m.sender_name)} &lt;${esc(m.sender_email)}&gt;</span>
              <span>AUTO-NOTIF TO SENDER INBOX</span>
            </div>
            <input type="text" name="subject" value="${esc(defSubject)}" maxlength="200" placeholder="Email subject" required />
            <textarea name="reply_body" rows="4" maxlength="5000" placeholder="Tulis balasan Anda untuk ${esc(m.sender_name)} — akan langsung dikirim sebagai notifikasi email ke ${esc(m.sender_email)}..." required></textarea>
            <div class="reply-composer-foot">
              <button class="btn btn-sm btn-accent" type="submit">Send Reply &amp; Email Now →</button>
              <a class="btn btn-sm" href="${gmailHref}" target="_blank" rel="noopener" data-gmail-fallback="${m.id}" hidden>Send via Gmail Web ↗</a>
              <p class="reply-status" data-reply-status="${m.id}" role="status" aria-live="polite" hidden></p>
            </div>
          </form>
        </article>
      `;
    }).join('');
  }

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
      tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state">No visitor events recorded for this filter yet.</div></td></tr>';
      return;
    }

    tbody.innerHTML = list.slice(0, 200).map((v) => `
      <tr>
        <td>${esc(fmtTime(v.created_at))}<span class="cell-sub">SID: ${esc((v.session_id || '').slice(0, 10))}</span></td>
        <td><span class="ev-badge ev-${esc(v.event_type)}">${esc(v.event_type)}</span></td>
        <td><strong>${esc(v.page_path)}</strong>${v.event_detail ? `<span class="cell-sub">${esc(v.event_detail)}</span>` : ''}</td>
        <td>${esc(v.theme)}</td>
        <td>${esc(v.device_type)} · ${esc(v.os || '-')} / ${esc(v.browser || '-')}<span class="cell-sub">${esc(v.screen_size || '')}</span></td>
        <td><strong>${esc(v.country || 'Unknown')}</strong><span class="cell-sub">${esc(v.ip_address || '-')}</span></td>
        <td>${esc(v.referrer || 'Direct')}<span class="cell-sub">${esc(v.timezone || '')}</span></td>
      </tr>
    `).join('');
  }

  function renderProbes() {
    const tbody = $('#probes-tbody');
    if (!tbody) return;
    if (!state.probes.length) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state">Zero unauthorized /admin attempts logged so far. Anyone visiting alfanhanif.my.id/admin will be blocked and recorded here.</div></td></tr>';
      return;
    }
    tbody.innerHTML = state.probes.map((p) => `
      <tr>
        <td>${esc(fmtTime(p.created_at))}</td>
        <td><span class="ev-badge ev-probe">${esc(p.attempted_path)}</span></td>
        <td>${esc(p.attempted_email || '—')}</td>
        <td><strong>${esc(p.country || 'Unknown')}</strong><span class="cell-sub">${esc(p.ip_address || '-')}</span></td>
        <td>${esc(p.device_type || '-')} · ${esc(p.os || '-')} / ${esc(p.browser || '-')}</td>
        <td>${esc(p.referrer || 'Direct')}</td>
        <td><button class="btn btn-sm btn-danger" type="button" data-del-probe="${p.id}">Delete</button></td>
      </tr>
    `).join('');
  }

  /* ---------- Interactive Controls ---------- */
  $$('[data-dash-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.dashTab;
      $$('[data-dash-tab]').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      ['messages', 'activity', 'security', 'account'].forEach((k) => {
        const p = $(`#panel-${k}`);
        if (p) p.hidden = k !== tab;
      });
    });
  });

  $$('[data-msg-filter]').forEach((btn) => btn.addEventListener('click', () => {
    state.msgFilter = btn.dataset.msgFilter;
    $$('[data-msg-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
    renderMessages();
  }));
  $('#msg-search')?.addEventListener('input', (e) => { state.msgQuery = e.target.value || ''; renderMessages(); });

  $$('[data-act-filter]').forEach((btn) => btn.addEventListener('click', () => {
    state.actFilter = btn.dataset.actFilter;
    $$('[data-act-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
    renderActivity();
  }));
  $('#act-search')?.addEventListener('input', (e) => { state.actQuery = e.target.value || ''; renderActivity(); });

  // Message actions (toggle reply composer, read/unread, star, save note, delete)
  $('#msg-list')?.addEventListener('click', async (e) => {
    const el = e.target instanceof Element ? e.target.closest('[data-msg-act]') : null;
    if (!el) return;
    const id = Number(el.dataset.id);
    const act = el.dataset.msgAct;
    const msg = state.messages.find((m) => m.id === id);
    if (!msg) return;

    if (act === 'toggle-reply') {
      if (state.openReplyIds.has(id)) state.openReplyIds.delete(id);
      else state.openReplyIds.add(id);
      renderMessages();
      if (state.openReplyIds.has(id)) {
        const ta = $(`[data-reply-form="${id}"] textarea`);
        ta?.focus();
      }
      return;
    }

    if (act === 'toggle-read') {
      const nextRead = !msg.is_read;
      const nextStatus = nextRead ? (msg.status === 'new' ? 'read' : msg.status) : 'new';
      const { error } = await sb.from('contact_messages').update({ is_read: nextRead, status: nextStatus }).eq('id', id);
      if (error) { showToast(error.message); return; }
      msg.is_read = nextRead; msg.status = nextStatus;
      renderKPIs(); renderMessages();
      showToast(nextRead ? 'Marked as read.' : 'Marked as unread.');
    } else if (act === 'toggle-star') {
      const nextStar = !msg.is_starred;
      const { error } = await sb.from('contact_messages').update({ is_starred: nextStar }).eq('id', id);
      if (error) { showToast(error.message); return; }
      msg.is_starred = nextStar;
      renderMessages();
    } else if (act === 'save-note') {
      const inp = $(`[data-note-input="${id}"]`);
      const note = inp ? inp.value.trim() : '';
      const { error } = await sb.from('contact_messages').update({ owner_note: note || null }).eq('id', id);
      if (error) { showToast(error.message); return; }
      msg.owner_note = note || null;
      showToast('Private note saved.');
    } else if (act === 'delete') {
      if (!confirm(`Delete message from ${msg.sender_name}?`)) return;
      const { error } = await sb.from('contact_messages').delete().eq('id', id);
      if (error) { showToast(error.message); return; }
      state.messages = state.messages.filter((m) => m.id !== id);
      state.repliesByMsg.delete(id);
      state.openReplyIds.delete(id);
      renderKPIs(); renderMessages();
      showToast('Message deleted.');
    }
  });

  // Inline Reply Form Submit -> Owner-verified reply-message Edge Function (auto email notif!)
  $('#msg-list')?.addEventListener('submit', async (e) => {
    const form = e.target instanceof HTMLFormElement && e.target.matches('[data-reply-form]') ? e.target : null;
    if (!form) return;
    e.preventDefault();

    const id = Number(form.dataset.replyForm);
    const msg = state.messages.find((m) => m.id === id);
    if (!msg) return;

    const fd = new FormData(form);
    const subject = String(fd.get('subject') || '').trim() || `Re: ${msg.subject || 'Portfolio Inquiry'}`;
    const replyBody = String(fd.get('reply_body') || '').trim();
    const submitBtn = form.querySelector('[type="submit"]');
    const st = $(`[data-reply-status="${id}"]`);
    const gmLink = $(`[data-gmail-fallback="${id}"]`);
    const setSt = (text, kind) => {
      if (!st) return;
      st.textContent = text;
      st.dataset.state = kind || '';
      st.hidden = !text;
    };

    if (replyBody.length < 2) {
      setSt('Tulis isi balasan terlebih dahulu.', 'error');
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      setSt('Sesi login kedaluwarsa. Silakan sign in ulang.', 'error');
      return;
    }

    const origText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending Email...';
    setSt(`Mengirim balasan & notifikasi email ke ${msg.sender_email}...`, 'info');

    try {
      const res = await fetch(REPLY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          message_id: id,
          subject,
          reply_body: replyBody,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setSt(json.error || `Gagal mengirim balasan (HTTP ${res.status}).`, 'error');
        return;
      }

      // Update local state immediately
      msg.is_read = true;
      msg.status = 'replied';
      if (json.reply) {
        const list = state.repliesByMsg.get(id) || [];
        if (!list.some((x) => x.id === json.reply.id)) list.push(json.reply);
        state.repliesByMsg.set(id, list);
      }

      if (json.email_sent) {
        state.openReplyIds.delete(id);
        renderKPIs();
        renderMessages();
        showToast(`Balasan & notifikasi email terkirim ke ${msg.sender_email}!`);
      } else {
        // Reply was saved to DB, but provider key is missing or returned an error
        renderKPIs();
        if (gmLink) {
          gmLink.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(msg.sender_email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(replyBody)}`;
          gmLink.hidden = false;
        }
        const warnMsg = json.needs_email_secret
          ? 'Balasan tersimpan di riwayat dashboard! Untuk kirim notifikasi email otomatis, pasang BREVO_API_KEY atau RESEND_API_KEY di Supabase Edge Function Secrets (tab Settings), atau klik "Send via Gmail Web ↗".'
          : `Balasan tersimpan di dashboard, tapi email gagal terkirim: ${json.delivery_error || 'Provider error'}.`;
        setSt(warnMsg, 'warn');
        showToast('Balasan tersimpan (pasang email API key untuk auto-email).');
      }
    } catch {
      setSt('Koneksi gagal saat menghubungi server balasan.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
  });

  // Delete single probe or clear all probes
  $('#probes-tbody')?.addEventListener('click', async (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-del-probe]') : null;
    if (!btn) return;
    const id = Number(btn.dataset.delProbe);
    const { error } = await sb.from('admin_probes').delete().eq('id', id);
    if (error) { showToast(error.message); return; }
    state.probes = state.probes.filter((p) => p.id !== id);
    renderKPIs(); renderProbes();
    showToast('Probe entry removed.');
  });

  $('#btn-clear-probes')?.addEventListener('click', async () => {
    if (!state.probes.length || !confirm('Clear all blocked /admin log entries?')) return;
    const { error } = await sb.from('admin_probes').delete().gt('id', 0);
    if (error) { showToast(error.message); return; }
    state.probes = [];
    renderKPIs(); renderProbes();
    showToast('All probe logs cleared.');
  });

  // Export visitor activity to CSV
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
    showToast('Exported CSV.');
  });

  // Set / update owner password
  $('#set-password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const p1 = $('#new-pass-1').value || '';
    const p2 = $('#new-pass-2').value || '';
    const st = $('#pass-status');
    const setPStatus = (txt, kind) => { st.textContent = txt; st.dataset.state = kind; st.hidden = !txt; };
    if (p1.length < 8) { setPStatus('Password minimal 8 karakter.', 'error'); return; }
    if (p1 !== p2) { setPStatus('Konfirmasi password tidak cocok.', 'error'); return; }
    const btn = $('#btn-save-pass');
    btn.disabled = true;
    setPStatus('Menyimpan password owner...', 'info');
    const { error } = await sb.auth.updateUser({ password: p1 });
    btn.disabled = false;
    if (error) { setPStatus(error.message, 'error'); return; }
    $('#new-pass-1').value = '';
    $('#new-pass-2').value = '';
    setPStatus('Password owner berhasil disimpan! Mulai sekarang Anda bisa login langsung pakai Email + Password.', 'success');
    showToast('Owner password updated.');
  });

  $('#toggle-ignore-self')?.addEventListener('change', (e) => {
    try { localStorage.setItem(IGNORE_KEY, e.target.checked ? '1' : '0'); } catch { /* ignore */ }
    showToast(e.target.checked ? 'Your own visits on this browser will be ignored.' : 'Tracking enabled on this browser.');
  });

  $('#btn-refresh')?.addEventListener('click', async () => {
    await Promise.all([loadAllData(), checkEmailEngineStatus()]);
    showToast('Dashboard refreshed.');
  });

  $('#btn-logout')?.addEventListener('click', async () => {
    await sb.auth.signOut();
    lockConsole('Signed out cleanly.');
  });

  window.addEventListener('resize', () => {
    if (!$('#dashboard-app').hidden) renderTrafficChart();
  }, { passive: true });

  /* ---------- Bootstrap Existing Session ---------- */
  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') lockConsole();
    else if (session?.user) handleVerifiedSession(session);
  });
  sb.auth.getSession().then(({ data }) => {
    if (data?.session?.user) handleVerifiedSession(data.session);
  });
})();
