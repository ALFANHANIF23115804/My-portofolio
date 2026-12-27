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
    messages: { crumb: '02 // DIRECT CONVERSATIONS', title: 'Inbox' },
    activity: { crumb: '03 // LIVE ACCESS STREAM', title: 'Visitor Activity' },
    security: { crumb: '04 // INTRUSION DEFENSE', title: 'Security Log' },
    account: { crumb: '05 // OWNER CREDENTIALS', title: 'Settings' },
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
    msgFilter: 'all',
    msgQuery: '',
    emailModeByMsg: new Map(),
    noteOpenByMsg: new Set(),
    actFilter: 'all',
    actQuery: '',
    kpiPrev: {},
    chartDays: [],
    chartHoverIdx: -1,
    emailEngine: { configured: false, provider: 'none', from: null },
    rtChannel: null,
    bootedUserId: null,
    booting: false,
  };

  /* ---------- Subtle Editorial Dot-Matrix Canvas (Zero Lag, Static on Mobile) ---------- */
  (() => {
    const cv = $('#ambient-matrix');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, base = null, mx = -999, my = -999, raf = 0;

    function buildBase() {
      w = window.innerWidth;
      h = window.innerHeight;
      cv.width = w;
      cv.height = h;
      base = document.createElement('canvas');
      base.width = w;
      base.height = h;
      const g = base.getContext('2d');
      g.fillStyle = '#070708';
      g.fillRect(0, 0, w, h);
      const step = isTouch ? 28 : 26;
      g.fillStyle = 'rgba(255, 255, 255, 0.065)';
      for (let y = step >> 1; y < h; y += step) {
        for (let x = step >> 1; x < w; x += step) {
          g.fillRect(x, y, 1, 1);
        }
      }
      ctx.drawImage(base, 0, 0);
    }

    function drawPointerHalo() {
      raf = 0;
      if (!base) return;
      ctx.drawImage(base, 0, 0);
      if (mx < 0 || my < 0 || isTouch || reduceMotion) return;
      const step = 26;
      const r = 135;
      const x0 = Math.max(step >> 1, Math.floor((mx - r) / step) * step + (step >> 1));
      const x1 = Math.min(w, mx + r);
      const y0 = Math.max(step >> 1, Math.floor((my - r) / step) * step + (step >> 1));
      const y1 = Math.min(h, my + r);
      for (let y = y0; y <= y1; y += step) {
        for (let x = x0; x <= x1; x += step) {
          const d = Math.hypot(x - mx, y - my);
          if (d >= r) continue;
          const a = (1 - d / r) * 0.28;
          ctx.fillStyle = `rgba(244, 243, 240, ${a.toFixed(3)})`;
          ctx.fillRect(x - 0.5, y - 0.5, 2, 2);
        }
      }
    }

    buildBase();
    window.addEventListener('resize', buildBase, { passive: true });
    if (!isTouch && !reduceMotion) {
      window.addEventListener('pointermove', (e) => {
        mx = e.clientX;
        my = e.clientY;
        if (!raf) raf = requestAnimationFrame(drawPointerHalo);
      }, { passive: true });
      window.addEventListener('pointerleave', () => {
        mx = -999; my = -999;
        if (!raf) raf = requestAnimationFrame(drawPointerHalo);
      });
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
    state.selectedMsgId = null;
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
    if (viewName === 'messages' && !state.selectedMsgId && state.messages.length) {
      state.selectedMsgId = state.messages[0].id;
      renderInbox();
    }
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
    renderAll();
  }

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
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'contact_messages' }, (payload) => {
        if (!payload.new || state.messages.some((m) => m.id === payload.new.id)) return;
        state.messages.unshift(payload.new);
        if (!state.selectedMsgId) state.selectedMsgId = payload.new.id;
        playIncomingChime();
        renderOverview();
        renderInbox();
        showToast(`Pesan baru dari ${payload.new.sender_name}`);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'contact_messages' }, (payload) => {
        if (!payload.new) return;
        const idx = state.messages.findIndex((m) => m.id === payload.new.id);
        if (idx > -1) state.messages[idx] = payload.new;
        renderOverview();
        renderInboxListOnly();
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
          renderInboxListOnly();
          if (state.selectedMsgId === rep.message_id) {
            renderWaStream(rep.message_id, true);
            syncWaModePill(rep.message_id);
          }
          if (rep.sender_role === 'visitor') {
            playIncomingChime();
            showToast(`Chat masuk dari ${rep.sender_name || 'visitor'}!`);
          }
        }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'admin_probes' }, (payload) => {
        if (!payload.new || state.probes.some((p) => p.id === payload.new.id)) return;
        state.probes.unshift(payload.new);
        renderOverview();
        renderProbes();
        showToast(`Blocked /admin probe from ${payload.new.ip_address || 'unknown'}`);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setRealtimePill('LIVE', true);
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setRealtimePill('RETRYING', false);
      });
  }

  /* ---------- Render All ---------- */
  function renderAll() {
    renderOverview();
    renderInbox();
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

      if (idx % 2 === 0 || idx === days.length - 1) {
        ctx.fillStyle = isHover ? '#f4f3f0' : '#73717f';
        ctx.textAlign = 'center';
        ctx.fillText(d.label, cx, H - 9);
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

  function renderInbox() {
    renderInboxListOnly();
    renderMessageDetail();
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

  function renderMessageDetail() {
    const pane = $('#msg-detail-pane');
    if (!pane) return;
    const m = state.messages.find((x) => x.id === state.selectedMsgId);
    if (!m) {
      pane.innerHTML = `
        <div class="empty-detail">
          <span class="empty-glyph" aria-hidden="true">💬</span>
          <h3>Pilih percakapan</h3>
          <p>Pesan dari "Send a Message" di alfanhanif.my.id langsung muncul di sini untuk chat live seperti WhatsApp.</p>
        </div>
      `;
      return;
    }

    const defSubject = `Re: ${m.subject || 'Portfolio Inquiry'}`;
    const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(m.sender_email)}&su=${encodeURIComponent(defSubject)}`;
    const threadHref = m.thread_token ? `${location.origin}/thread.html?t=${encodeURIComponent(m.thread_token)}` : '';
    const noteOpen = state.noteOpenByMsg.has(m.id);

    // Preserve any in-progress draft if switching back / re-rendering same chat
    const existingForm = pane.querySelector(`[data-reply-form="${m.id}"]`);
    const draftBody = existingForm?.querySelector('textarea[name="reply_body"]')?.value || '';
    const focusedReply = document.activeElement === existingForm?.querySelector('textarea[name="reply_body"]');

    pane.innerHTML = `
      <div class="wa-chat-shell">
        <header class="wa-head">
          <div class="wa-head-left">
            <button class="btn btn-ghost btn-sm wa-back-btn" type="button" data-wa-back>← Chats</button>
            <span class="wa-avatar" aria-hidden="true">${esc(getInitials(m.sender_name))}</span>
            <div class="wa-head-info">
              <div class="wa-head-title">
                <strong>${esc(m.sender_name)}</strong>
                <span class="wa-topic">// ${esc(m.subject || 'Portfolio Inquiry')}</span>
                ${m.is_locked ? '<span class="tag tag-warn">LOCKED</span>' : '<span class="tag tag-ok">LIVE CHAT</span>'}
              </div>
              <div class="wa-head-sub">
                <a href="${gmailHref}" target="_blank" rel="noopener">${esc(m.sender_email)}</a>
                <span>· ${esc(m.country || 'ID')} · ${esc(m.ip_address || '-')}</span>
              </div>
            </div>
          </div>

          <div class="wa-head-actions">
            ${threadHref ? `<a class="btn btn-ghost btn-sm" href="${threadHref}" target="_blank" rel="noopener" title="Buka ruang chat pengunjung">Chat ↗</a><button class="btn btn-ghost btn-sm" type="button" data-msg-act="copy-thread" data-id="${m.id}" title="Salin link chat">Copy</button>` : ''}
            <button class="btn btn-ghost btn-sm" type="button" data-msg-act="toggle-note" data-id="${m.id}">${m.owner_note ? 'Note ●' : 'Note'}</button>
            <button class="btn btn-ghost btn-sm" type="button" data-msg-act="toggle-star" data-id="${m.id}" title="Star">${m.is_starred ? '★' : '☆'}</button>
            <button class="btn btn-ghost btn-sm" type="button" data-msg-act="toggle-lock" data-id="${m.id}">${m.is_locked ? 'Unlock' : 'Lock'}</button>
            <button class="btn btn-ghost btn-sm btn-danger-soft" type="button" data-msg-act="block-sender" data-id="${m.id}">Block</button>
            <button class="btn btn-ghost btn-sm btn-danger-soft" type="button" data-msg-act="delete" data-id="${m.id}">Del</button>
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
            <button class="wa-send-btn" type="submit">
              <span>Kirim</span>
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
      tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state">No visitor events for this filter yet.</div></td></tr>';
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
        spBody.innerHTML = '<tr><td colspan="5"><div class="empty-state">Zero spam attempts intercepted so far. All 6 anti-spam layers are armed and active.</div></td></tr>';
      } else {
        spBody.innerHTML = state.spamEvents.map((s) => `
          <tr>
            <td>${esc(fmtTime(s.created_at))}</td>
            <td><span class="tag">${esc(s.source)}</span></td>
            <td><span class="tag tag-new">${esc(s.reason)}</span></td>
            <td><strong>${esc(s.ip_address || '-')}</strong>${s.sender_email ? `<span class="cell-sub">${esc(s.sender_email)}</span>` : ''}</td>
            <td>${esc(s.snippet || '—')}</td>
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

  $('#msg-list')?.addEventListener('click', async (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-select-msg]') : null;
    if (!btn) return;
    const id = Number(btn.dataset.selectMsg);
    state.selectedMsgId = id;
    $('#inbox-shell')?.classList.add('is-mobile-chat');
    const msg = state.messages.find((m) => m.id === id);
    if (msg && !msg.is_read) {
      msg.is_read = true;
      if (msg.status === 'new') msg.status = 'read';
      sb.from('contact_messages').update({ is_read: true, status: msg.status }).eq('id', id).then(() => renderKPIs());
    }
    renderInbox();
    const ta = $(`[data-reply-form="${id}"] textarea[name="reply_body"]`);
    if (ta && !isTouch) ta.focus();
  });

  // Auto-grow WhatsApp textarea + Enter-to-send (Shift+Enter for newline)
  $('#msg-detail-pane')?.addEventListener('input', (e) => {
    const ta = e.target instanceof HTMLTextAreaElement && e.target.name === 'reply_body' ? e.target : null;
    if (ta) autoResizeWaInput(ta);
  });

  $('#msg-detail-pane')?.addEventListener('keydown', (e) => {
    const ta = e.target instanceof HTMLTextAreaElement && e.target.name === 'reply_body' ? e.target : null;
    if (!ta) return;
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !isTouch) {
      e.preventDefault();
      ta.closest('form')?.requestSubmit();
    }
  });

  $('#msg-detail-pane')?.addEventListener('click', async (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;

    // Mobile back button to chat list
    if (t.closest('[data-wa-back]')) {
      $('#inbox-shell')?.classList.remove('is-mobile-chat');
      return;
    }

    // Smart Email + Chat vs Instant Chat Only toggle pill
    const modeBtn = t.closest('[data-toggle-email-mode]');
    if (modeBtn) {
      const mId = Number(modeBtn.dataset.toggleEmailMode);
      const next = !shouldSendEmailDefault(mId);
      state.emailModeByMsg.set(mId, next);
      syncWaModePill(mId);
      showToast(next ? 'Mode: Live Chat + Notif Email' : 'Mode: Instant Live Chat (tanpa email)');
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
      renderKPIs(); renderInbox();
      showToast(nextRead ? 'Marked as read' : 'Marked as unread');
    } else if (act === 'toggle-star') {
      const nextStar = !msg.is_starred;
      const { error } = await sb.from('contact_messages').update({ is_starred: nextStar }).eq('id', id);
      if (error) { showToast(error.message); return; }
      msg.is_starred = nextStar;
      renderInbox();
    } else if (act === 'toggle-lock') {
      const nextLocked = !msg.is_locked;
      const { error } = await sb.from('contact_messages').update({ is_locked: nextLocked }).eq('id', id);
      if (error) { showToast(error.message); return; }
      msg.is_locked = nextLocked;
      renderInbox();
      showToast(nextLocked ? 'Thread locked (visitor cannot reply)' : 'Thread unlocked');
    } else if (act === 'block-sender') {
      if (!confirm(`Block ${msg.sender_email}${msg.ip_address && msg.ip_address !== 'unknown' ? ` + IP ${msg.ip_address}` : ''} and lock this thread?`)) return;
      const rows = [];
      if (msg.sender_email) rows.push({ kind: 'email', value: msg.sender_email.toLowerCase().trim(), reason: `Blocked from inbox (#${msg.id})` });
      if (msg.ip_address && msg.ip_address !== 'unknown') rows.push({ kind: 'ip', value: msg.ip_address.toLowerCase().trim(), reason: `Blocked from inbox (#${msg.id})` });
      if (rows.length) {
        const { error: blErr } = await sb.from('spam_blocklist').upsert(rows, { onConflict: 'kind,value' });
        if (blErr) { showToast(blErr.message); return; }
      }
      await sb.from('contact_messages').update({ is_locked: true, is_spam: true, is_read: true }).eq('id', id);
      msg.is_locked = true; msg.is_spam = true; msg.is_read = true;
      const { data: blData } = await sb.from('spam_blocklist').select('*').order('created_at', { ascending: false }).limit(200);
      if (blData) state.blocklist = blData;
      renderKPIs(); renderInbox(); renderSpamShield();
      showToast('Sender IP & Email blocked + thread locked!');
    } else if (act === 'copy-thread') {
      if (!msg.thread_token) return;
      const link = `${location.origin}/thread.html?t=${encodeURIComponent(msg.thread_token)}`;
      try {
        await navigator.clipboard.writeText(link);
        showToast('Chat thread link copied!');
      } catch { showToast(link); }
    } else if (act === 'save-note') {
      const inp = $(`[data-note-input="${id}"]`);
      const note = inp ? inp.value.trim() : '';
      const { error } = await sb.from('contact_messages').update({ owner_note: note || null }).eq('id', id);
      if (error) { showToast(error.message); return; }
      msg.owner_note = note || null;
      showToast('Private note saved');
    } else if (act === 'delete') {
      if (!confirm(`Delete message from ${msg.sender_name}?`)) return;
      const { error } = await sb.from('contact_messages').delete().eq('id', id);
      if (error) { showToast(error.message); return; }
      state.messages = state.messages.filter((m) => m.id !== id);
      state.repliesByMsg.delete(id);
      state.selectedMsgId = state.messages[0]?.id || null;
      renderOverview(); renderInbox();
      showToast('Message deleted');
    }
  });

  // WhatsApp-style Optimistic Instant Send -> reply-message v6 (email+chat OR instant live_chat)
  $('#msg-detail-pane')?.addEventListener('submit', async (e) => {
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
      renderWaStream(id, true);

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
    renderKPIs(); renderSpamShield();
    showToast('Spam logs cleared');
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
    if (!$('#dashboard-app').hidden && state.view === 'overview') renderTrafficChart();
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
