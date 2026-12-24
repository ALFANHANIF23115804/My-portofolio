/* ------------------------------------------------------------------
   Trade my work: the Alfan Works Exchange (AWX).
   A small trading terminal. Every symbol is a real project or skill
   from this portfolio. Prices move on their own, headlines push them,
   and the visitor trades long or short with play money, draws levels
   on the chart and can open the work behind any ticker.
   ------------------------------------------------------------------ */
(() => {
  const term = document.getElementById('game');
  if (!term || !term.classList.contains('term')) return;

  const $ = (sel) => term.querySelector(sel);
  const $$ = (sel) => [...term.querySelectorAll(sel)];
  const root = document.documentElement;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lite = root.classList.contains('lite') || root.classList.contains('low-power');
  const isStipple = term.dataset.chartStyle === 'stipple';

  // Fast deterministic 0..1 PRNG so cosmic stipple dots stay rock-solid per candle (zero flicker)
  const hash32 = (a, b, s = 0) => {
    let h = ((a | 0) * 374761393) ^ ((b | 0) * 668265263) ^ ((s | 0) * 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };

  const GOODS = [
    { id: 'risol', sym: 'RISOL', name: 'Risol Primadona site', base: 48000, vol: 0.0062, icon: 'px-risol', open: ['project', 'risol'] },
    { id: 'getuk', sym: 'GETUK', name: 'Getuk Gondok store', base: 61000, vol: 0.0058, icon: 'px-getuk', open: ['project', 'getuk'] },
    { id: 'bengkel', sym: 'BNGKL', name: 'Bengkel Gamer system', base: 82000, vol: 0.0071, icon: 'px-bengkel', open: ['project', 'bengkel'] },
    { id: 'html', sym: 'HTML', name: 'HTML layout', base: 15500, vol: 0.0038, icon: 'i-html', open: ['lang', 'html'] },
    { id: 'css', sym: 'CSS', name: 'CSS styling', base: 16800, vol: 0.0042, icon: 'i-css', open: ['lang', 'css'] },
    { id: 'js', sym: 'JS', name: 'JavaScript feature', base: 25400, vol: 0.0055, icon: 'i-js', open: ['lang', 'js'] },
    { id: 'sql', sym: 'SQL', name: 'SQL database', base: 20200, vol: 0.0045, icon: 'i-sql', open: ['lang', 'sql'] },
    { id: 'php', sym: 'PHP', name: 'PHP backend', base: 22100, vol: 0.005, icon: 'i-php', open: ['lang', 'php'] },
    { id: 'ts', sym: 'TS', name: 'TypeScript app', base: 30300, vol: 0.006, icon: 'i-ts', open: ['lang', 'ts'] },
    { id: 'python', sym: 'PY', name: 'Python data model', base: 35600, vol: 0.0066, icon: 'i-python', open: ['lang', 'python'] },
  ];
  const byId = Object.fromEntries(GOODS.map((g) => [g.id, g]));

  const NEWS_UP = [
    (g) => `A new client asks for ${g.name}. Demand is rising.`,
    (g) => `${g.sym} gets featured on a developer forum. Buyers step in.`,
    (g) => `Students are hunting for ${g.name} examples. Volume is climbing.`,
    (g) => `A recruiter shares ${g.name} with a hiring team. Bids firm up.`,
  ];
  const NEWS_DOWN = [
    (g) => `Too many ${g.sym} templates on the market. Price is easing.`,
    (g) => `A cheaper copy of ${g.name} appears. Sellers take over.`,
    (g) => `Traders take profit on ${g.sym} after the last run.`,
  ];

  const SESSION_MIN = 420;            // 09:00 to 16:00
  const OPEN_MIN = 9 * 60;
  const HISTORY_SESSIONS = 20;        // sessions already on the chart, enough for 4h candles
  const KEEP_MIN = SESSION_MIN * 26;  // older 1m candles are dropped
  const TICK_MS = 250;
  const STEPS_PER_MIN = 12;           // one market minute takes 3 seconds at 1x
  const SEED_STEPS = 2;               // coarser steps for the history, so the first load stays quick
  const MIN_VOL = 0.45;               // share of g.vol that moves the price per minute
  const PUSH_DECAY = 0.93;            // how much of a headline's push is left after a minute
  const START_CASH = 1000000;
  const GOAL = 0.05;
  const MA_LEN = 20;

  const els = {
    sym: $('#term-symbol'), symName: $('#term-symbol-name'), symIcon: $('#term-symbol-icon use'),
    pause: $('#term-pause'), live: $('#term-live'),
    legend: $('#term-legend-name'), ohlc: $('#term-ohlc'), sell: $('#term-sell'), buy: $('#term-buy'), bid: $('#term-bid'), ask: $('#term-ask'), qty: $('#term-qty'),
    canvas: $('#term-canvas'), clock: $('#term-clock'), watch: $('#term-watch'),
    infoIcon: $('#term-info-icon use'), infoSym: $('#term-info-sym'), infoName: $('#term-info-name'), open: $('#term-open'),
    price: $('#term-price'), change: $('#term-change'), status: $('#term-status'),
    dayDot: $('#term-day-dot'), dayLo: $('#term-day-lo'), dayHi: $('#term-day-hi'), allDot: $('#term-all-dot'), allLo: $('#term-all-lo'), allHi: $('#term-all-hi'),
    perf: $('#term-perf'), news: $('#term-news'),
    cash: $('#term-cash'), equity: $('#term-equity'), upl: $('#term-upl'), power: $('#term-power'), goal: $('#term-goal'), goalBar: $('#term-goal-bar'),
    posCount: $('#term-pos-count'), histCount: $('#term-hist-count'), worksCount: $('#term-works-count'),
    positions: $('#term-positions'), history: $('#term-history'), works: $('#term-works'),
    toast: $('#term-toast'), overlay: $('#term-overlay'), oKicker: $('#term-overlay-kicker'), oTitle: $('#term-overlay-title'), oText: $('#term-overlay-text'),
    results: $('#term-results'), start: $('#term-start'),
  };

  /* ---------- helpers ---------- */
  const idr = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const fmt = (n) => idr.format(Math.round(n));
  const rupiah = (n) => (n < 0 ? '-Rp ' : 'Rp ') + fmt(Math.abs(n));
  const signed = (n) => (Math.round(n) > 0 ? '+' : Math.round(n) < 0 ? '-' : '') + fmt(Math.abs(n));
  const pct = (n) => (n > 0.00005 ? '+' : '') + (n * 100).toFixed(2).replace('.', ',') + '%';
  const dirOf = (n) => (n > 0 ? 'up' : n < 0 ? 'down' : '');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const gauss = () => { let u = 0; let v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const clockOf = (time) => { const m = OPEN_MIN + (((Math.floor(time) % SESSION_MIN) + SESSION_MIN) % SESSION_MIN); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const sessionOf = (time) => Math.floor(time / SESSION_MIN);
  const tfLabel = (n) => (n >= 60 ? `${n / 60}h` : `${n}m`);
  const spreadOf = (p) => Math.max(10, p * 0.0016);
  const bidOf = (g) => g.price - spreadOf(g.price) / 2;
  const askOf = (g) => g.price + spreadOf(g.price) / 2;
  const iconUse = (id) => `<svg aria-hidden="true"><use href="#${id}"></use></svg>`;
  const setText = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
  const setDir = (el, n) => { if (!el) return; const d = dirOf(n); if (d) el.dataset.dir = d; else delete el.dataset.dir; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- market ---------- */
  let t = SESSION_MIN * HISTORY_SESSIONS;   // current minute, the first bell of session 1
  let step = 0;                             // sub-steps inside the current minute

  function newCandle(g, time) {
    g.candles.push({ t: time, o: g.price, h: g.price, l: g.price, c: g.price, v: 0 });
    if (g.candles.length > KEEP_MIN) g.candles.splice(0, g.candles.length - KEEP_MIN);
  }

  // One step of the price. n is the number of steps in a market minute, so
  // a minute moves the same amount however finely it is cut. g.push is a
  // headline's pull per minute and fades by PUSH_DECAY each minute.
  function move(g, n = STEPS_PER_MIN) {
    const sd = g.vol * MIN_VOL;
    g.anchor = clamp(g.anchor * Math.exp((gauss() * sd * 0.15) / Math.sqrt(n)), g.base * 0.55, g.base * 1.8);
    g.push *= Math.pow(PUSH_DECAY, 1 / n);
    const pull = ((Math.log(g.anchor) - Math.log(g.price)) * 0.02) / n;
    const r = g.push / n + pull + (gauss() * sd) / Math.sqrt(n);
    g.price = Math.max(g.base * 0.2, g.price * Math.exp(r));
    const c = g.candles[g.candles.length - 1];
    c.c = g.price;
    if (g.price > c.h) c.h = g.price;
    if (g.price < c.l) c.l = g.price;
    c.v += Math.round(((60 + Math.random() * 120) / n) * (1 + (Math.abs(r) * Math.sqrt(n)) / sd) * (1 + Math.abs(g.push) * 150));
  }

  function seed() {
    GOODS.forEach((g) => {
      g.price = g.base * (0.92 + Math.random() * 0.16);
      g.anchor = g.base;
      g.push = 0;
      g.candles = [];
      for (let m = 0; m < t; m++) {
        newCandle(g, m);
        if (Math.random() < 0.01) g.push = (Math.random() < 0.5 ? -1 : 1) * g.vol * MIN_VOL * (0.4 + Math.random() * 0.4);
        for (let k = 0; k < SEED_STEPS; k++) move(g, SEED_STEPS);
      }
      newCandle(g, t);
    });
  }

  function advanceMinute() {
    t += 1;
    GOODS.forEach((g) => newCandle(g, t));
  }

  /* ---------- account ---------- */
  const acct = {
    cash: START_CASH, positions: {}, history: [], works: new Set(), marks: {}, drawings: {},
    session: 1, sessionStart: START_CASH, wins: 0, losses: 0, best: null, trades: 0,
  };

  const markOf = (id, qty) => (qty > 0 ? bidOf(byId[id]) : askOf(byId[id]));
  const openPL = () => Object.entries(acct.positions).reduce((sum, [id, p]) => sum + p.qty * (markOf(id, p.qty) - p.avg), 0);
  const usedMargin = () => Object.values(acct.positions).reduce((sum, p) => sum + Math.abs(p.qty) * p.avg, 0);
  const equity = () => acct.cash + openPL();
  const power = () => Math.max(0, equity() - usedMargin());

  function trade(id, side, wanted, why) {
    const g = byId[id];
    const price = side === 'buy' ? askOf(g) : bidOf(g);
    const sign = side === 'buy' ? 1 : -1;
    const pos = acct.positions[id] || { qty: 0, avg: price };
    let qty = Math.floor(wanted);
    if (!(qty > 0)) { toast('Type how many units you want to trade.'); return false; }
    let realized = 0;
    let closing = 0;
    if (pos.qty && Math.sign(pos.qty) !== sign) closing = Math.min(qty, Math.abs(pos.qty));
    if (closing) {
      realized = closing * (price - pos.avg) * Math.sign(pos.qty);
      acct.cash += realized;
      pos.qty += sign * closing;
    }
    let opening = qty - closing;
    if (opening > 0) {
      const can = Math.floor(power() / price);
      if (can <= 0 && !closing) { toast(`Not enough buying power for ${g.sym}. Close a position or trade fewer units.`, 'down'); return false; }
      if (opening > can) { opening = can; qty = closing + opening; toast(`Buying power fits ${opening || 'no'} more ${g.sym}, so the order was trimmed.`); }
      if (opening > 0) {
        const held = Math.abs(pos.qty);
        pos.avg = held ? (pos.avg * held + price * opening) / (held + opening) : price;
        pos.qty += sign * opening;
      }
    }
    if (pos.qty === 0) delete acct.positions[id]; else acct.positions[id] = pos;

    acct.trades += 1;
    acct.works.add(id);
    acct.history.unshift({ time: t, id, side, qty, price, pl: closing ? realized : null, why: why || '' });
    if (acct.history.length > 60) acct.history.length = 60;
    (acct.marks[id] = acct.marks[id] || []).push({ t: t + (step + 0.5) / STEPS_PER_MIN, price, side });
    if (closing) {
      if (realized >= 0) acct.wins += 1; else acct.losses += 1;
      if (!acct.best || realized > acct.best.pl) acct.best = { id, pl: realized };
    }
    if (!why && qty === Math.floor(wanted)) {
      const verb = side === 'buy' ? 'Bought' : 'Sold';
      const extra = closing ? ` Closed ${closing} for ${signed(realized)}.` : '';
      toast(`${verb} ${qty} ${g.sym} at ${fmt(price)}.${extra}`, closing ? dirOf(realized) : (side === 'buy' ? 'up' : 'down'));
      if (isStipple && window.darkSFX?.trade) window.darkSFX.trade(side);
    }
    renderAccount();
    renderWatch();
    paint();
    return true;
  }

  function closePosition(id, why) {
    const p = acct.positions[id];
    if (p) trade(id, p.qty > 0 ? 'sell' : 'buy', Math.abs(p.qty), why);
  }

  /* ---------- view state ---------- */
  let selected = 'js';
  let tf = 5;
  let range = 80;
  let offset = 0;           // candles scrolled back from the latest
  let showMA = true;
  let showVol = true;
  let tool = 'cursor';
  let speed = 1;
  let state = 'idle';       // idle | running | paused | closed
  let inView = false;
  let pending = true;
  let raf = 0;
  let hover = null;
  let draft = null;
  let sel = null;           // the drawing picked with the cursor
  const undoStack = [];     // drawing changes that can be undone
  let timer = null;
  let frame = 0;
  let newsCountdown = 18;
  let toastTimer = 0;
  let isPageScrolling = false;
  let pageScrollTimer = 0;
  window.addEventListener('scroll', () => {
    isPageScrolling = true;
    clearTimeout(pageScrollTimer);
    pageScrollTimer = setTimeout(() => { isPageScrolling = false; }, 140);
  }, { passive: true });

  /* ---------- watchlist ---------- */
  function buildWatch() {
    els.watch.innerHTML = GOODS.map((g) => `
      <button class="watch-row" type="button" data-sym="${g.id}" aria-pressed="${g.id === selected}" aria-label="${esc(g.sym)}, ${esc(g.name)}">
        <span class="watch-sym">${iconUse(g.icon)}<b>${g.sym}</b><em hidden></em></span>
        <span class="watch-last"></span><span class="watch-chg"></span><span class="watch-pct"></span>
      </button>`).join('');
  }

  const sessionStartOf = () => sessionOf(t) * SESSION_MIN;
  // 1m candles are kept one per minute with no gaps, so a time maps to an index
  const candleAt = (g, time) => g.candles[clamp(Math.ceil(time) - g.candles[0].t, 0, g.candles.length - 1)];
  const sessionOpenPrice = (g) => candleAt(g, sessionStartOf()).o;
  const prevClose = (g) => { const s0 = sessionStartOf(); return s0 - 1 >= g.candles[0].t ? candleAt(g, s0 - 1).c : sessionOpenPrice(g); };

  function renderWatch(flash) {
    els.watch.querySelectorAll('.watch-row').forEach((row) => {
      const g = byId[row.dataset.sym];
      const ref = prevClose(g);
      const chg = g.price - ref;
      const last = row.querySelector('.watch-last');
      const before = Number(last.dataset.v || 0);
      setText(last, fmt(g.price));
      last.dataset.v = String(Math.round(g.price));
      const c = row.querySelector('.watch-chg'); setText(c, signed(chg)); setDir(c, chg);
      const p = row.querySelector('.watch-pct'); setText(p, pct(chg / ref)); setDir(p, chg);
      row.setAttribute('aria-pressed', String(g.id === selected));
      const dot = row.querySelector('em');
      const pos = acct.positions[g.id];
      dot.hidden = !pos;
      if (pos) dot.dataset.side = pos.qty > 0 ? 'long' : 'short';
      if (flash && !reduceMotion && before && Math.round(g.price) !== before) {
        last.classList.remove('tick-up', 'tick-down');
        void last.offsetWidth;
        last.classList.add(g.price > before ? 'tick-up' : 'tick-down');
      }
    });
  }

  /* ---------- symbol panel ---------- */
  function renderSymbol() {
    const g = byId[selected];
    setText(els.sym, g.sym); setText(els.symName, g.name);
    if (els.symIcon) els.symIcon.setAttribute('href', `#${g.icon}`);
    if (els.infoIcon) els.infoIcon.setAttribute('href', `#${g.icon}`);
    setText(els.infoSym, g.sym); setText(els.infoName, g.name);
    setText(els.legend, `${g.sym} · ${tfLabel(tf)} · AWX`);
    els.open.setAttribute('aria-label', `Open the work: ${g.name}`);
    renderQuote();
  }

  function renderQuote() {
    const g = byId[selected];
    const ref = prevClose(g);
    const chg = g.price - ref;
    setText(els.price, fmt(g.price));
    setText(els.change, `${signed(chg)} (${pct(chg / ref)})`); setDir(els.change, chg);
    setText(els.bid, fmt(bidOf(g))); setText(els.ask, fmt(askOf(g)));
    const s0 = sessionStartOf();
    let lo = Infinity; let hi = -Infinity;
    for (let i = Math.max(0, s0 - g.candles[0].t); i < g.candles.length; i++) { const c = g.candles[i]; if (c.l < lo) lo = c.l; if (c.h > hi) hi = c.h; }
    // the all-time range only needs a full pass when a candle is added
    if (g.rangeN !== g.candles.length || g.rangeFirst !== g.candles[0].t) {
      g.alo = Infinity; g.ahi = -Infinity;
      for (const c of g.candles) { if (c.l < g.alo) g.alo = c.l; if (c.h > g.ahi) g.ahi = c.h; }
      g.rangeN = g.candles.length; g.rangeFirst = g.candles[0].t;
    }
    const alo = Math.min(g.alo, g.price); const ahi = Math.max(g.ahi, g.price);
    if (!Number.isFinite(lo)) { lo = g.price; hi = g.price; }
    setText(els.dayLo, fmt(lo)); setText(els.dayHi, fmt(hi)); setText(els.allLo, fmt(alo)); setText(els.allHi, fmt(ahi));
    els.dayDot.style.left = `${hi > lo ? ((g.price - lo) / (hi - lo)) * 100 : 50}%`;
    els.allDot.style.left = `${ahi > alo ? ((g.price - alo) / (ahi - alo)) * 100 : 50}%`;
    const cells = [['15m', candleAt(g, t - 15).o], ['1h', candleAt(g, t - 60).o], ['3h', candleAt(g, t - 180).o], ['Session', sessionOpenPrice(g)], ['Last close', prevClose(g)], ['All', g.candles[0].o]];
    const html = cells.map(([label, r0]) => { const r = g.price / r0 - 1; return `<div class="perf-cell" data-dir="${dirOf(r)}"><b>${pct(r)}</b><span>${label}</span></div>`; }).join('');
    if (els.perf.innerHTML !== html) els.perf.innerHTML = html;
  }

  function select(id) {
    if (!byId[id]) return;
    selected = id;
    offset = 0;
    setSel(null);
    renderSymbol();
    renderWatch();
    renderOrderButtons();
    paint();
  }

  /* ---------- news ---------- */
  const newsItems = [];
  function makeNews() {
    const g = pick(GOODS);
    const up = Math.random() < 0.55;
    const text = (up ? pick(NEWS_UP) : pick(NEWS_DOWN))(g);
    g.push = (up ? 1 : -1) * g.vol * MIN_VOL * (0.65 + Math.random() * 0.35);
    g.anchor *= up ? 1.015 + Math.random() * 0.015 : 0.97 + Math.random() * 0.015;
    newsItems.unshift({ id: g.id, text, time: t, dir: up ? 'up' : 'down', fresh: true });
    if (newsItems.length > 6) newsItems.length = 6;
    renderNews();
    if (g.id === selected || acct.positions[g.id]) toast(`${g.sym}: ${text}`, up ? 'up' : 'down');
  }

  function renderNews() {
    if (!newsItems.length) return;
    els.news.innerHTML = newsItems.map((n) => `<li data-dir="${n.dir}"${n.fresh ? ' class="news-new"' : ''}><small>${clockOf(n.time)} · ${byId[n.id].sym}</small>${esc(n.text)}</li>`).join('');
    newsItems.forEach((n) => { n.fresh = false; });
  }

  /* ---------- account panel ---------- */
  function renderAccount() {
    const eq = equity();
    const upl = openPL();
    setText(els.cash, rupiah(acct.cash));
    setText(els.equity, rupiah(eq)); setDir(els.equity, Math.round(eq - acct.sessionStart));
    setText(els.upl, (Math.round(upl) > 0 ? '+' : '') + rupiah(upl)); setDir(els.upl, Math.round(upl));
    setText(els.power, rupiah(power()));
    const ret = eq / acct.sessionStart - 1;
    setText(els.goal, `${pct(ret)} of +${GOAL * 100}%`);
    els.goalBar.style.width = `${clamp(Math.abs(ret) / GOAL, 0, 1) * 100}%`;
    setDir(els.goalBar, ret);

    const ids = Object.keys(acct.positions);
    setText(els.posCount, String(ids.length));
    setText(els.histCount, String(acct.history.length));
    setText(els.worksCount, String(acct.works.size));

    const html = ids.length ? '<div class="acct-head" aria-hidden="true"><span>Symbol</span><span>Side</span><span>Qty</span><span>Avg</span><span>Last</span><span>P/L</span><span></span></div>' + ids.map((id) => {
      const p = acct.positions[id];
      const g = byId[id];
      const pl = p.qty * (markOf(id, p.qty) - p.avg);
      return `<div class="acct-row" data-dir="${dirOf(Math.round(pl))}"><span><b>${g.sym}</b></span><span><i class="acct-side" data-side="${p.qty > 0 ? 'long' : 'short'}">${p.qty > 0 ? 'Long' : 'Short'}</i></span><span>${Math.abs(p.qty)}</span><span>${fmt(p.avg)}</span><span>${fmt(g.price)}</span><span class="acct-pl">${signed(pl)}</span><button class="pos-close" type="button" data-close="${id}" aria-label="Close ${g.sym} position">Close</button></div>`;
    }).join('') : '<p class="acct-empty">No open positions. Pick a work in the watchlist, set a quantity, then press Buy or Sell on the chart.</p>';
    if (els.positions.innerHTML !== html) els.positions.innerHTML = html;
  }

  function renderHistory() {
    const html = acct.history.length ? '<div class="acct-head" aria-hidden="true"><span>Symbol</span><span>Side</span><span>Qty</span><span>Price</span><span>Time</span><span>Result</span><span></span></div>' + acct.history.map((h) => `<div class="acct-row"${h.pl !== null ? ` data-dir="${dirOf(Math.round(h.pl))}"` : ''}><span><b>${byId[h.id].sym}</b></span><span><i class="acct-side" data-side="${h.side === 'buy' ? 'long' : 'short'}">${h.side}</i></span><span>${h.qty}</span><span>${fmt(h.price)}</span><span>${clockOf(h.time)}</span><span class="acct-pl">${h.pl !== null ? signed(h.pl) : 'Opened'}</span><span></span></div>`).join('') : '<p class="acct-empty">Your trades will show here.</p>';
    if (els.history.innerHTML !== html) els.history.innerHTML = html;
  }

  const worksChips = () => [...acct.works].map((id) => `<button class="works-chip" type="button" data-work="${id}">${iconUse(byId[id].icon)}${esc(byId[id].name)}</button>`).join('');
  function renderWorks() {
    const html = acct.works.size ? `<div class="works-list">${worksChips()}</div>` : '<p class="acct-empty">Every work you trade is collected here. Tap one to open the real project or skill.</p>';
    if (els.works.innerHTML !== html) els.works.innerHTML = html;
  }

  function renderOrderButtons() {
    const live = state === 'running';
    els.buy.disabled = !live;
    els.sell.disabled = !live;
    const g = byId[selected];
    els.buy.setAttribute('aria-label', `Buy ${g.sym} at ${fmt(askOf(g))}`);
    els.sell.setAttribute('aria-label', `Sell ${g.sym} at ${fmt(bidOf(g))}`);
  }

  function renderClock() {
    if (state === 'idle') { setText(els.clock, 'Market closed · opens 09:00'); return; }
    if (state === 'closed') { setText(els.clock, `Session ${acct.session} closed at 16:00`); return; }
    const left = SESSION_MIN - (t % SESSION_MIN);
    setText(els.clock, `S${acct.session} · ${clockOf(t)} · ${left}m to close${state === 'paused' ? ' · paused' : ''}`);
  }

  function setStatus() {
    const open = state === 'running';
    els.status.dataset.open = String(open);
    setText(els.status.querySelector('span'), open ? 'Market open' : state === 'paused' ? 'Paused' : 'Market closed');
  }

  function toast(text, dir) {
    els.toast.textContent = text;
    if (dir) els.toast.dataset.dir = dir; else delete els.toast.dataset.dir;
    els.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('is-visible'), 2600);
  }

  /* ---------- session flow ---------- */
  function setState(next) {
    state = next;
    term.dataset.state = state;
    setStatus();
    renderOrderButtons();
    renderClock();
  }

  function startSession() {
    if (state === 'closed') { advanceMinute(); acct.session += 1; }
    if (equity() < 50000) { acct.cash = START_CASH; toast('Your account ran low, so it was refilled with Rp 1.000.000 of play money.'); }
    acct.sessionStart = equity();
    acct.wins = 0; acct.losses = 0; acct.best = null; acct.trades = 0;
    els.overlay.hidden = true;
    els.pause.disabled = false;
    els.pause.setAttribute('aria-pressed', 'false');
    setText(els.pause, '❚❚ Pause');
    setState('running');
    renderAccount();
    renderSymbol();
    renderWatch();
    if (!newsItems.length) makeNews();
    run();
    try { els.buy.focus({ preventScroll: true }); } catch { /* ignore */ }
  }

  function endSession() {
    Object.keys(acct.positions).forEach((id) => closePosition(id, 'bell'));
    stop();
    setState('closed');
    els.pause.disabled = true;
    renderAccount(); renderHistory(); renderWorks();
    const eq = equity();
    const pl = eq - acct.sessionStart;
    const ret = pl / acct.sessionStart;
    const beat = ret >= GOAL;
    const closed = acct.wins + acct.losses;
    els.oKicker.textContent = `Session ${acct.session} · closing bell`;
    els.oTitle.textContent = beat ? 'Goal reached. Session beaten.' : Math.round(pl) > 0 ? 'Closed in profit.' : Math.round(pl) < 0 ? 'A red session. Try again.' : 'A flat session.';
    els.oText.textContent = beat
      ? `You grew the account by ${pct(ret)}. Open positions were closed at the bell, and every work you traded is below.`
      : `The goal was +${GOAL * 100}%. Open positions were closed at the bell and your balance carries over. Open any work you traded to see the real thing.`;
    els.results.innerHTML = `
      <div><span>Session P/L</span><strong data-dir="${dirOf(Math.round(pl))}">${signed(pl)}</strong></div>
      <div><span>Return</span><strong data-dir="${dirOf(Math.round(pl))}">${pct(ret)}</strong></div>
      <div><span>Win rate</span><strong>${closed ? Math.round((acct.wins / closed) * 100) + '%' : '-'}</strong></div>
      <div><span>Trades</span><strong>${acct.trades}</strong></div>
      <div><span>Best trade</span><strong data-dir="${acct.best ? dirOf(Math.round(acct.best.pl)) : ''}">${acct.best ? `${byId[acct.best.id].sym} ${signed(acct.best.pl)}` : '-'}</strong></div>
      <div><span>Balance</span><strong>${rupiah(eq)}</strong></div>
      ${acct.works.size ? `<div class="works-list">${worksChips()}</div>` : ''}`;
    els.results.hidden = false;
    els.start.innerHTML = `Open session ${acct.session + 1} <span aria-hidden="true">→</span>`;
    els.overlay.hidden = false;
    paint();
  }

  function togglePause() {
    if (state === 'running') { stop(); setState('paused'); }
    else if (state === 'paused') { setState('running'); run(); }
    else return;
    els.pause.setAttribute('aria-pressed', String(state === 'paused'));
    setText(els.pause, state === 'paused' ? '▶ Resume' : '❚❚ Pause');
  }

  /* ---------- clock ---------- */
  function tick() {
    if (state !== 'running' || !inView || document.hidden || isPageScrolling) return;
    let minuteClosed = false;
    for (let s = 0; s < speed; s++) {
      GOODS.forEach((g) => move(g));
      step += 1;
      if (step < STEPS_PER_MIN) continue;
      step = 0;
      minuteClosed = true;
      if ((t + 1) % SESSION_MIN === 0) { renderQuote(); renderWatch(true); endSession(); return; }
      advanceMinute();
      if (SESSION_MIN - (t % SESSION_MIN) === 15) toast('15 minutes to the closing bell. Open positions close at 16:00.');
      newsCountdown -= 1;
      if (newsCountdown <= 0) { makeNews(); newsCountdown = 18 + Math.floor(Math.random() * 24); }
    }
    frame += 1;
    renderQuote();
    renderAccount();
    renderOrderButtons();
    if (minuteClosed) { renderWatch(true); renderClock(); if (!els.history.hidden) renderHistory(); }
    else if (frame % 2 === 0) renderWatch(false);
    paint();
  }

  function run() { if (!timer) timer = setInterval(tick, TICK_MS); }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }

  /* ---------- chart ---------- */
  const cv = els.canvas;
  let ctx = null;
  try { ctx = cv && cv.getContext ? cv.getContext('2d') : null; } catch { ctx = null; }
  let W = 0; let H = 0; let dpr = 1;
  const cssVar = (name, fallback) => (getComputedStyle(term).getPropertyValue(name).trim() || fallback);
  const C = {};
  // Chart colours come from the CSS, so the cream theme gets its own paper-coloured desk
  function readColors() {
    Object.assign(C, {
      up: cssVar('--c-up', '#c8ff3c'), down: cssVar('--c-down', '#ff7a59'), grid: cssVar('--c-grid', 'rgba(255,255,255,.05)'), axis: cssVar('--c-axis', '#6b7266'),
      text: cssVar('--c-text', '#a3a99c'), strong: cssVar('--c-strong', '#f5f2ea'), ma: cssVar('--c-ma', 'rgba(245,242,234,.6)'), zone: cssVar('--c-zone', '#c8ff3c'),
      level: cssVar('--c-level', '#e6c35c'), trend: cssVar('--c-trend', '#f5f2ea'), bg: cssVar('--c-bg', '#0a0b0a'), tip: cssVar('--c-tip', '#2a2f27'),
    });
  }
  readColors();
  const AXIS_W = 66;
  const TIME_H = 22;
  let geo = null;
  let top = 84;           // first pixel row below the legend and the order box
  const legendEl = term.querySelector('.term-legend');
  const orderEl = term.querySelector('.term-order');

  function resize() {
    if (!cv) return;
    const rect = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.2 : 1.5);
    W = Math.max(1, Math.round(rect.width));
    H = Math.max(1, Math.round(rect.height));
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const floating = orderEl && getComputedStyle(orderEl).position === 'absolute';
    const under = floating ? orderEl : legendEl;
    top = under ? Math.min(H * 0.4, Math.max(36, under.offsetTop + under.offsetHeight + 10 - cv.offsetTop)) : 84;
    paint();
  }

  // Candles start again at every opening bell, so a 4h chart shows 09:00 and
  // 13:00 candles each day. A "key" counts candles, with ceil(SESSION/tf) per session.
  const perSession = () => Math.ceil(SESSION_MIN / tf);
  const keyOf = (time) => { const sn = Math.floor(time / SESSION_MIN); return sn * perSession() + (time - sn * SESSION_MIN) / tf; };
  const timeOfKey = (k) => { const n = perSession(); const sn = Math.floor(k / n); return sn * SESSION_MIN + Math.min((k - sn * n) * tf, SESSION_MIN - 0.001); };

  function aggregate(g) {
    const out = [];
    let cur = null;
    for (const c of g.candles) {
      const key = Math.floor(keyOf(c.t));
      if (!cur || cur.k !== key) { cur = { k: key, o: c.o, h: c.h, l: c.l, c: c.c, v: c.v }; out.push(cur); }
      else { if (c.h > cur.h) cur.h = c.h; if (c.l < cur.l) cur.l = c.l; cur.c = c.c; cur.v += c.v; }
    }
    return out;
  }

  function niceStep(span, count) {
    const raw = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / mag;
    return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
  }

  function layout() {
    const g = byId[selected];
    const all = aggregate(g);
    const plotL = 0; const plotR = W - AXIS_W; const plotT = top; const plotB = H - TIME_H;
    // "All" shows as many candles as fit, at least a pixel and a bit each
    const count = Math.max(1, Math.min(range || Infinity, all.length, Math.floor((plotR - plotL - 10) / 1.2)));
    offset = clamp(offset, 0, Math.max(0, all.length - count));
    const end = all.length - Math.round(offset);
    const vis = all.slice(Math.max(0, end - count), end);
    const volH = showVol ? Math.round((plotB - plotT) * 0.16) : 0;
    const priceB = plotB - volH - (showVol ? 6 : 0);
    const stepX = (plotR - plotL - 10) / Math.max(count, 1);
    const firstKey = vis.length ? vis[0].k : 0;
    let lo = Infinity; let hi = -Infinity; let vmax = 0;
    vis.forEach((c) => { if (c.l < lo) lo = c.l; if (c.h > hi) hi = c.h; if (c.v > vmax) vmax = c.v; });
    if (!Number.isFinite(lo)) { lo = g.price * 0.98; hi = g.price * 1.02; }
    const pad = (hi - lo) * 0.08 || g.price * 0.01;
    lo -= pad; hi += pad;
    const y = (p) => priceB - ((p - lo) / (hi - lo)) * (priceB - plotT);
    const pOf = (py) => lo + ((priceB - py) / (priceB - plotT)) * (hi - lo);
    const xKey = (k) => plotL + (k - firstKey + 0.5) * stepX;
    const xT = (time) => plotL + (keyOf(time) - firstKey) * stepX;
    const tOf = (px) => timeOfKey((px - plotL) / stepX + firstKey);
    geo = { g, all, vis, count, plotL, plotR, plotT, plotB, priceB, volH, stepX, firstKey, lo, hi, vmax, y, pOf, xKey, xT, tOf };
    return geo;
  }

  /* ---------- drawings ---------- */
  const NAMES = { trend: 'Trend line', ray: 'Ray', arrow: 'Arrow', hline: 'Price line', vline: 'Time line', fib: 'Fibonacci retracement', zone: 'Zone', measure: 'Measure' };
  const BOXES = new Set(['zone', 'measure', 'fib']);
  const ONE_TAP = new Set(['hline', 'vline']);
  const FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
  const fibPrice = (d, lvl) => d.p2 + (d.p1 - d.p2) * lvl;

  // a ray's far end: the same direction, carried well past the chart edge
  function farEnd(x1, y1, x2, y2) {
    const dx = x2 - x1; const dy = y2 - y1; const len = Math.hypot(dx, dy);
    if (len < 1) return [x2, y2];
    return [x1 + (dx / len) * 5000, y1 + (dy / len) * 5000];
  }

  function shape(d, L, mode) {
    const { plotL, plotR, plotT, plotB, priceB, y, xT } = L;
    const lw = mode === 'sel' ? 2.4 : 1.5;
    ctx.save();
    ctx.lineWidth = lw;
    if (mode === 'draft') ctx.setLineDash([5, 4]);
    switch (d.type) {
      case 'trend': case 'ray': case 'arrow': {
        const x1 = xT(d.t1); const y1 = y(d.p1); const x2 = xT(d.t2); const y2 = y(d.p2);
        const [ex, ey] = d.type === 'ray' ? farEnd(x1, y1, x2, y2) : [x2, y2];
        ctx.strokeStyle = C.trend; ctx.fillStyle = C.trend;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(ex, ey); ctx.stroke();
        if (d.type === 'arrow' && Math.hypot(x2 - x1, y2 - y1) > 4) {
          const a = Math.atan2(y2 - y1, x2 - x1); const len = 11;
          ctx.setLineDash([]);
          ctx.beginPath(); ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - len * Math.cos(a - 0.45), y2 - len * Math.sin(a - 0.45));
          ctx.lineTo(x2 - len * Math.cos(a + 0.45), y2 - len * Math.sin(a + 0.45));
          ctx.closePath(); ctx.fill();
        } else if (mode !== 'sel') {
          ctx.beginPath(); ctx.arc(x1, y1, 2.5, 0, Math.PI * 2); ctx.fill();
          if (d.type === 'trend') { ctx.beginPath(); ctx.arc(x2, y2, 2.5, 0, Math.PI * 2); ctx.fill(); }
        }
        break;
      }
      case 'hline': {
        const yy = Math.round(y(d.p)) + 0.5;
        ctx.strokeStyle = C.level; ctx.beginPath(); ctx.moveTo(plotL, yy); ctx.lineTo(plotR, yy); ctx.stroke();
        break;
      }
      case 'vline': {
        const xx = Math.round(xT(d.t)) + 0.5;
        ctx.strokeStyle = C.trend; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.moveTo(xx, plotT); ctx.lineTo(xx, plotB); ctx.stroke();
        break;
      }
      case 'zone': {
        const x1 = xT(Math.min(d.t1, d.t2)); const x2 = xT(Math.max(d.t1, d.t2));
        const y1 = y(Math.max(d.p1, d.p2)); const y2 = y(Math.min(d.p1, d.p2));
        if (isStipple) {
          drawStippleBox(x1, y1, x2 - x1, y2 - y1, 901, mode === 'sel' ? 0.24 : 0.16, mode === 'sel' ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.65)');
        } else {
          ctx.globalAlpha = mode === 'sel' ? 0.2 : 0.13; ctx.fillStyle = C.zone; ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
          ctx.globalAlpha = mode === 'sel' ? 0.95 : 0.6; ctx.strokeStyle = C.zone; ctx.strokeRect(Math.round(x1) + 0.5, Math.round(y1) + 0.5, Math.round(x2 - x1), Math.round(y2 - y1));
        }
        break;
      }
      case 'measure': {
        const x1 = xT(d.t1); const x2 = xT(d.t2); const y1 = y(d.p1); const y2 = y(d.p2);
        const col = d.p2 >= d.p1 ? C.up : C.down;
        ctx.globalAlpha = 0.14; ctx.fillStyle = col; ctx.fillRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
        ctx.globalAlpha = 0.9; ctx.strokeStyle = col; ctx.setLineDash([]);
        const mx = (x1 + x2) / 2;
        ctx.beginPath(); ctx.moveTo(mx, y1); ctx.lineTo(mx, y2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x1, y2); ctx.lineTo(x2, y2); ctx.stroke();
        const dp = d.p2 - d.p1;
        const bars = Math.round(Math.abs(keyOfSpan(d.t1, d.t2)));
        const text = `${signed(dp)} (${pct(dp / d.p1)}) · ${bars} bar${bars === 1 ? '' : 's'}`;
        ctx.globalAlpha = 1; ctx.font = '11px "JetBrains Mono", ui-monospace, monospace';
        const m = ctx.measureText && ctx.measureText(text);
        const tw = (m && m.width) || text.length * 6.6;
        const bx = clamp(mx - tw / 2 - 8, plotL + 4, plotR - tw - 20);
        const by = clamp(d.p2 >= d.p1 ? y2 - 30 : y2 + 8, plotT + 2, priceB - 24);
        ctx.fillStyle = col; ctx.fillRect(bx, by, tw + 16, 22);
        ctx.fillStyle = C.bg; ctx.textAlign = 'left'; ctx.fillText(text, bx + 8, by + 11.5);
        break;
      }
      case 'fib': {
        let x1 = Math.min(xT(d.t1), xT(d.t2)); let x2 = Math.max(xT(d.t1), xT(d.t2));
        if (x2 - x1 < 60) x2 = x1 + 60;
        ctx.font = '10px "JetBrains Mono", ui-monospace, monospace'; ctx.textAlign = 'left';
        FIB.forEach((lvl, i) => {
          const pp = fibPrice(d, lvl); const yy = Math.round(y(pp)) + 0.5;
          if (i < FIB.length - 1) {
            const yn = y(fibPrice(d, FIB[i + 1]));
            ctx.globalAlpha = i % 2 ? 0.05 : 0.09; ctx.fillStyle = C.level; ctx.fillRect(x1, Math.min(yy, yn), x2 - x1, Math.abs(yn - yy));
          }
          ctx.globalAlpha = lvl === 0.5 || lvl === 0.618 ? 0.95 : 0.6;
          ctx.strokeStyle = C.level; ctx.beginPath(); ctx.moveTo(x1, yy); ctx.lineTo(x2, yy); ctx.stroke();
          ctx.globalAlpha = 0.9; ctx.fillStyle = C.level; ctx.fillText(`${lvl} (${fmt(pp)})`, x1 + 4, yy - 7);
        });
        ctx.globalAlpha = 0.5; ctx.setLineDash([3, 4]); ctx.strokeStyle = C.level;
        ctx.beginPath(); ctx.moveTo(xT(d.t1), y(d.p1)); ctx.lineTo(xT(d.t2), y(d.p2)); ctx.stroke();
        break;
      }
      default: break;
    }
    ctx.restore();
  }
  const keyOfSpan = (a, b) => keyOf(b) - keyOf(a);

  function handlesOf(d, L) {
    const { plotL, plotR, plotT, priceB, y, xT } = L;
    if (d.type === 'hline') return [[plotL + (plotR - plotL) * 0.5, y(d.p), 1]];
    if (d.type === 'vline') return [[xT(d.t), (plotT + priceB) / 2, 1]];
    return [[xT(d.t1), y(d.p1), 1], [xT(d.t2), y(d.p2), 2]];
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1; const dy = y2 - y1; const l2 = dx * dx + dy * dy;
    const u = l2 ? clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1) : 0;
    return Math.hypot(px - (x1 + u * dx), py - (y1 + u * dy));
  }

  function hits(d, pt, L, tol) {
    const { y, xT } = L;
    switch (d.type) {
      case 'trend': case 'arrow': return distToSegment(pt.x, pt.y, xT(d.t1), y(d.p1), xT(d.t2), y(d.p2)) <= tol;
      case 'ray': { const x1 = xT(d.t1); const y1 = y(d.p1); const [ex, ey] = farEnd(x1, y1, xT(d.t2), y(d.p2)); return distToSegment(pt.x, pt.y, x1, y1, ex, ey) <= tol; }
      case 'hline': return Math.abs(pt.y - y(d.p)) <= tol;
      case 'vline': return Math.abs(pt.x - xT(d.t)) <= tol;
      case 'zone': case 'measure': case 'fib': {
        let x1 = Math.min(xT(d.t1), xT(d.t2)); let x2 = Math.max(xT(d.t1), xT(d.t2));
        if (d.type === 'fib' && x2 - x1 < 60) x2 = x1 + 60;
        const ya = y(d.p1); const yb = y(d.p2);
        return pt.x >= x1 - tol && pt.x <= x2 + tol && pt.y >= Math.min(ya, yb) - tol && pt.y <= Math.max(ya, yb) + tol;
      }
      default: return false;
    }
  }

  /* ---------- Darkness stippled particle drawing helpers ---------- */
  function drawStippleBox(x, y0, w, h, seed, density = 0.14, borderColor = 'rgba(255,255,255,0.58)') {
    if (w < 2 || h < 2) return;
    const rx = Math.round(x); const ry = Math.round(y0);
    const rw = Math.round(w); const rh = Math.round(h);
    const step = (lite || W < 540) ? 5 : 3;
    ctx.save();
    ctx.fillStyle = C.up || '#ffffff';
    for (let py = ry + 1; py < ry + rh - 1; py += step) {
      for (let px = rx + 1; px < rx + rw - 1; px += step) {
        const edgeDist = Math.min(px - rx, rx + rw - px, py - ry, ry + rh - py);
        const boost = edgeDist < 10 ? 1.85 : 1.0;
        const r = hash32(px, py, seed);
        if (r < density * boost) {
          ctx.globalAlpha = 0.16 + hash32(py, px, seed + 7) * 0.44;
          const jx = (hash32(px, py, seed + 13) - 0.5) * 1.6;
          const jy = (hash32(py, px, seed + 29) - 0.5) * 1.6;
          ctx.fillRect(Math.round(px + jx), Math.round(py + jy), 1, 1);
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]);
    ctx.strokeRect(rx + 0.5, ry + 0.5, rw, rh);
    ctx.restore();
  }

  function drawStippleChart(L) {
    const { g, all, vis, plotL, plotR, plotT, plotB, priceB, volH, stepX, firstKey, lo, hi, vmax, y, pOf, xKey, xT } = L;
    const drawings = acct.drawings[selected] || [];
    const symSeed = selected.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17);
    const realmMode = root.dataset.realm || 'crimson';
    const upCol = C.up || '#ffffff';
    const downCol = C.down || '#e11d48';
    const pulsePhase = 0.5 + 0.5 * Math.sin(performance.now() * 0.005);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = C.bg || '#000000';
    ctx.fillRect(0, 0, W, H);
    ctx.font = '11px "JetBrains Mono", ui-monospace, monospace';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 1;

    // 1. Subtle cosmic stardust background (stationary, synced to active Darkness spectrum)
    const starCount = (lite || W < 540) ? 54 : 150;
    for (let i = 0; i < starCount; i++) {
      const sx = Math.floor(hash32(i, 1, symSeed) * (plotR - 4)) + 2;
      const sy = Math.floor(hash32(i, 2, symSeed) * (plotB - 8)) + 4;
      const isAccent = i % 17 === 0;
      ctx.globalAlpha = isAccent ? 0.62 : (0.12 + hash32(i, 3, symSeed) * 0.28);
      ctx.fillStyle = isAccent ? downCol : upCol;
      ctx.fillRect(sx, sy, isAccent && i % 34 === 0 ? 2 : 1, isAccent && i % 34 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;

    // 2. Crisp right price axis & bottom time axis hairlines + tick marks (exact reference look)
    const ps = niceStep(hi - lo, Math.max(4, Math.round((priceB - plotT) / 48)));
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.moveTo(plotR + 0.5, 0); ctx.lineTo(plotR + 0.5, plotB + 6);
    ctx.moveTo(plotL, plotB + 0.5); ctx.lineTo(plotR + 6, plotB + 0.5);
    ctx.stroke();

    ctx.textAlign = 'left';
    for (let p = Math.ceil(lo / ps) * ps; p <= hi; p += ps) {
      const yy = Math.round(y(p)) + 0.5;
      if (yy < plotT - 12 || yy > priceB + 4) continue;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.beginPath(); ctx.moveTo(plotR - 3, yy); ctx.lineTo(plotR + 4, yy); ctx.stroke();
      ctx.fillStyle = '#d8d8e0';
      ctx.fillText(fmt(p), plotR + 9, yy);
    }

    const every = Math.max(1, Math.ceil(84 / stepX));
    ctx.textAlign = 'center';
    vis.forEach((c) => {
      const time = Math.round(timeOfKey(c.k));
      const xx = Math.round(xKey(c.k)) + 0.5;
      if (c.k % every !== 0) return;
      if (xx > 26 && xx < plotR - 24) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.beginPath(); ctx.moveTo(xx, plotB - 3); ctx.lineTo(xx, plotB + 4); ctx.stroke();
        ctx.fillStyle = '#c4c4cc';
        const n = sessionOf(time) - HISTORY_SESSIONS + 1;
        ctx.fillText(time % SESSION_MIN === 0 && n >= 1 ? `S${n}` : clockOf(time), xx, plotB + TIME_H / 2 + 2);
      }
    });

    // 3. Minimalist editorial mantra in top-left open void (only on desktop widths)
    if (W >= 540 && plotB - plotT > 260) {
      ctx.save();
      const mx = 16; const my = plotT + 12;
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + 26, my); ctx.stroke();
      ctx.fillStyle = 'rgba(242,242,246,0.58)';
      ctx.font = '9.5px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('D I S C I P L I N E', mx, my + 16);
      ctx.fillText('P A T I E N C E', mx, my + 30);
      ctx.fillText('P R O F I T', mx, my + 44);
      ctx.beginPath(); ctx.moveTo(mx, my + 58); ctx.lineTo(mx + 26, my + 58); ctx.stroke();
      ctx.restore();
    }

    // Clip plot area
    ctx.save();
    ctx.beginPath(); ctx.rect(plotL, plotT - 6, plotR - plotL, plotB - plotT + 6); ctx.clip();

    // 4. Automatic Stippled Structure & Liquidity Range Boxes (Signature reference aesthetic!)
    let structHi = null; let structLo = null;
    if (vis.length >= 16) {
      const i0 = Math.floor(vis.length * 0.56);
      const i1 = vis.length - 1;
      let zHi = -Infinity; let zLo = Infinity;
      for (let i = i0; i <= i1; i++) {
        if (vis[i].h > zHi) zHi = vis[i].h;
        if (vis[i].l < zLo) zLo = vis[i].l;
      }
      structHi = zHi; structLo = zLo;
      const xA = xKey(vis[i0].k) - stepX * 0.4;
      const xB = xKey(vis[i1].k) + stepX * 0.4;
      const yTop = y(zHi); const yBot = y(zLo);
      // Main vertical stippled range cloud (like right-side box in reference)
      drawStippleBox(xA, yTop, xB - xA, yBot - yTop, symSeed + 41, lite ? 0.11 : 0.15, 'rgba(255,255,255,0.52)');
      // Upper supply strip at top 14% of box
      const capH = Math.max(12, (yBot - yTop) * 0.14);
      drawStippleBox(xA, yTop, xB - xA, capH, symSeed + 83, lite ? 0.18 : 0.24, 'rgba(255,255,255,0.72)');

      // Secondary mid-structure equilibrium dotted level extending leftward
      const midP = (zHi + zLo) * 0.5;
      const yMid = Math.round(y(midP)) + 0.5;
      const iPrev = Math.floor(vis.length * 0.26);
      const xPrev = xKey(vis[iPrev].k);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(xPrev, Math.round(yTop + capH) + 0.5); ctx.lineTo(xB, Math.round(yTop + capH) + 0.5);
      ctx.moveTo(xPrev, yMid); ctx.lineTo(xB, yMid);
      ctx.moveTo(xPrev + 40, Math.round(yBot) + 0.5); ctx.lineTo(xB, Math.round(yBot) + 0.5);
      ctx.stroke();
      ctx.restore();
    }

    // User box drawings sit beneath candles
    drawings.forEach((d) => { if (BOXES.has(d.type)) shape(d, L, d === sel ? 'sel' : ''); });
    if (draft && BOXES.has(draft.type)) shape(draft, L, 'draft');

    // 5. Stippled Volume dust columns
    const bw = Math.max(2, Math.floor(stepX * 0.66));
    if (showVol && vmax) {
      ctx.fillStyle = '#ffffff';
      vis.forEach((c) => {
        const h = Math.max(2, Math.round((c.v / vmax) * volH));
        const cx = Math.round(xKey(c.k));
        const half = Math.max(1, Math.floor(bw / 2));
        for (let dy = 0; dy < h; dy += 2) {
          for (let dx = -half; dx <= half; dx += 2) {
            if (hash32(c.k * 7 + dx, dy, 31) < 0.42) {
              ctx.globalAlpha = 0.14 + (1 - dy / Math.max(1, h)) * 0.18;
              ctx.fillRect(cx + dx, plotB - dy - 1, 1, 1);
            }
          }
        }
      });
      ctx.globalAlpha = 1;
    }

    // 6. Stippled Particle Candlesticks (Engraved 1-Bit Monochrome + Subtle Dust Dispersion)
    vis.forEach((c) => {
      const xx = Math.round(xKey(c.k));
      const yH = Math.round(y(c.h));
      const yL = Math.round(y(c.l));
      const yO = y(c.o); const yC = y(c.c);
      const topY = Math.round(Math.min(yO, yC));
      const botY = Math.round(Math.max(yO, yC));
      const bh = Math.max(2, botY - topY);
      const isUp = c.c >= c.o;
      const leftX = xx - Math.floor(bw / 2);

      // Soft stippled atmospheric dust halo around candle
      const spread = Math.min(7, Math.max(2, Math.round(stepX * 0.55)));
      const haloDots = (lite || W < 540) ? 4 : 10;
      ctx.fillStyle = upCol;
      for (let d = 0; d < haloDots; d++) {
        const hx = xx + Math.round((hash32(c.k, d, 5) - 0.5) * 2 * (bw * 0.7 + spread));
        const hy = yH + Math.round(hash32(c.k, d, 9) * Math.max(4, yL - yH));
        ctx.globalAlpha = 0.12 + hash32(c.k, d, 11) * 0.28;
        ctx.fillRect(hx, hy, 1, 1);
      }

      // Stippled Wick
      for (let wy = yH; wy <= yL; wy++) {
        const r = hash32(c.k, wy, 19);
        if (r < 0.84) {
          ctx.globalAlpha = 0.55 + r * 0.45;
          ctx.fillStyle = upCol;
          ctx.fillRect(xx, wy, 1, 1);
          if (r > 0.66) ctx.fillRect(xx + (r > 0.75 ? 1 : -1), wy, 1, 1);
        }
      }

      // Body
      if (isUp) {
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = upCol;
        ctx.fillRect(leftX, topY, 1, bh);
        ctx.fillRect(leftX + bw - 1, topY, 1, bh);
        ctx.fillRect(leftX, topY, bw, 1);
        ctx.fillRect(leftX, topY + bh - 1, bw, 1);
        const stepP = bw > 6 ? 2 : 1;
        for (let py = topY + 1; py < topY + bh - 1; py += stepP) {
          for (let px = leftX + 1; px < leftX + bw - 1; px += 1) {
            const rv = hash32(c.k * 13 + px, py, 23);
            if (rv < 0.72) {
              ctx.globalAlpha = 0.5 + rv * 0.65;
              ctx.fillRect(px, py, 1, 1);
            }
          }
        }
      } else {
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = '#040406';
        ctx.fillRect(leftX, topY, bw, bh);
        for (let py = topY; py < topY + bh; py++) {
          const rL = hash32(c.k, py, 37);
          if (rL < 0.82) {
            ctx.fillStyle = rL < 0.28 ? downCol : upCol;
            ctx.globalAlpha = 0.78;
            ctx.fillRect(leftX, py, 1, 1);
            ctx.fillRect(leftX + bw - 1, py, 1, 1);
          }
        }
        ctx.fillStyle = downCol;
        ctx.globalAlpha = 0.82;
        ctx.fillRect(leftX, topY, bw, 1);
        ctx.fillRect(leftX, topY + bh - 1, bw, 1);
        ctx.fillStyle = upCol;
        for (let py = topY + 1; py < topY + bh - 1; py += 2) {
          for (let px = leftX + 1; px < leftX + bw - 1; px += 2) {
            if (hash32(c.k * 17 + px, py, 43) < 0.28) {
              ctx.globalAlpha = 0.42;
              ctx.fillRect(px, py, 1, 1);
            }
          }
        }
      }
      ctx.globalAlpha = 1;
    });

    // 7. Moving Average 20 — razor-thin dotted starlight trace
    if (showMA && vis.length) {
      const start = all.indexOf(vis[0]);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.setLineDash([2, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < vis.length; i++) {
        const j = start + i;
        if (j < MA_LEN - 1) continue;
        let sum = 0;
        for (let k = j - MA_LEN + 1; k <= j; k++) sum += all[k].c;
        const px = xKey(vis[i].k); const py = y(sum / MA_LEN);
        if (started) ctx.lineTo(px, py); else { ctx.moveTo(px, py); started = true; }
      }
      ctx.stroke();
      ctx.restore();
    }

    // 8. Glowing Ember-Orange Swing-High Liquidity Orbs (Exact signature from reference!)
    if (vis.length >= 12) {
      const peaks = [];
      const win = Math.max(3, Math.min(6, Math.floor(vis.length / 14)));
      for (let i = win; i < vis.length - 2; i++) {
        let isPeak = true;
        for (let j = i - win; j <= Math.min(vis.length - 1, i + win); j++) {
          if (j !== i && vis[j].h >= vis[i].h) { isPeak = false; break; }
        }
        if (isPeak) peaks.push(vis[i]);
      }
      peaks.sort((a, b) => b.h - a.h);
      const topPeaks = [];
      for (const pk of peaks) {
        if (topPeaks.every((t) => Math.abs(xKey(t.k) - xKey(pk.k)) > 48)) topPeaks.push(pk);
        if (topPeaks.length >= 2) break;
      }
      topPeaks.forEach((pk) => {
        const px = Math.round(xKey(pk.k));
        const py = Math.max(plotT + 12, Math.round(y(pk.h)) - 11);
        const orbRad = 10 + pulsePhase * 4;
        ctx.save();
        ctx.strokeStyle = downCol;
        ctx.globalAlpha = 0.55;
        ctx.setLineDash([1, 2]);
        ctx.beginPath(); ctx.moveTo(px + 0.5, py + 4); ctx.lineTo(px + 0.5, Math.round(y(pk.h)) - 1); ctx.stroke();
        ctx.restore();
        const grd = ctx.createRadialGradient(px, py, 0.5, px, py, orbRad);
        if (realmMode === 'mono') {
          grd.addColorStop(0, 'rgba(255, 255, 255, 1)');
          grd.addColorStop(0.32, 'rgba(240, 240, 245, 0.72)');
          grd.addColorStop(1, 'rgba(255, 255, 255, 0)');
        } else if (realmMode === 'phosphor') {
          grd.addColorStop(0, 'rgba(255, 240, 255, 1)');
          grd.addColorStop(0.28, 'rgba(255, 60, 172, 0.9)');
          grd.addColorStop(0.62, 'rgba(0, 240, 255, 0.35)');
          grd.addColorStop(1, 'rgba(0, 240, 255, 0)');
        } else {
          grd.addColorStop(0, 'rgba(255, 240, 224, 1)');
          grd.addColorStop(0.26, 'rgba(225, 29, 72, 0.94)');
          grd.addColorStop(0.58, 'rgba(255, 90, 54, 0.36)');
          grd.addColorStop(1, 'rgba(225, 29, 72, 0)');
        }
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(px, py, orbRad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
      });
    }

    // User line drawings & trade markers
    drawings.forEach((d) => { if (!BOXES.has(d.type)) shape(d, L, d === sel ? 'sel' : ''); });
    if (draft && !BOXES.has(draft.type)) shape(draft, L, 'draft');

    (acct.marks[selected] || []).forEach((m) => {
      const px = xT(m.t); const py = y(m.price);
      if (px < plotL - 10 || px > plotR + 10) return;
      ctx.fillStyle = m.side === 'buy' ? '#ffffff' : '#ff5a36';
      ctx.beginPath();
      if (m.side === 'buy') { ctx.moveTo(px, py + 5); ctx.lineTo(px - 5, py + 13); ctx.lineTo(px + 5, py + 13); }
      else { ctx.moveTo(px, py - 5); ctx.lineTo(px - 5, py - 13); ctx.lineTo(px + 5, py - 13); }
      ctx.closePath(); ctx.fill();
    });
    ctx.restore();

    // 9. Right-axis boxed key level tags (Solid white = live price, 1px white-outlined black = key levels!)
    const boxedTag = (price, solid, strokeCol, text) => {
      const yy = Math.round(y(price));
      if (yy < plotT - 8 || yy > priceB + 8) return;
      if (solid) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(plotR + 3, yy - 9, AXIS_W - 6, 18);
        ctx.fillStyle = '#000000';
      } else {
        ctx.fillStyle = '#000000';
        ctx.fillRect(plotR + 3, yy - 9, AXIS_W - 6, 18);
        ctx.strokeStyle = strokeCol || '#ffffff';
        ctx.strokeRect(plotR + 3.5, yy - 8.5, AXIS_W - 7, 17);
        ctx.fillStyle = strokeCol || '#ffffff';
      }
      ctx.textAlign = 'left';
      ctx.fillText(text || fmt(price), plotR + 8, yy + 0.5);
    };
    const hline = (price, color, dash, label) => {
      const yy = Math.round(y(price)) + 0.5;
      if (yy < plotT || yy > priceB) return;
      ctx.save(); ctx.strokeStyle = color; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(plotL, yy); ctx.lineTo(plotR, yy); ctx.stroke(); ctx.restore();
      if (label) { ctx.fillStyle = color; ctx.textAlign = 'right'; ctx.fillText(label, plotR - 8, yy - 9); }
    };

    // Outlined key structure high & low boxes on the right axis (like 158.016 & 157.461 in reference!)
    const liveY = y(g.price);
    if (structHi !== null && Math.abs(y(structHi) - liveY) > 22) boxedTag(structHi, false, 'rgba(255,255,255,0.88)');
    if (structLo !== null && Math.abs(y(structLo) - liveY) > 22) boxedTag(structLo, false, 'rgba(255,255,255,0.88)');

    drawings.concat(draft ? [draft] : []).forEach((d) => {
      if (d.type === 'hline') boxedTag(d.p, false, '#ff6e3a');
      else if (d.type === 'vline') {
        const xx = xT(d.t);
        if (xx < plotL || xx > plotR) return;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(xx - 26, plotB + 2, 52, TIME_H - 4);
        ctx.fillStyle = '#000000'; ctx.textAlign = 'center'; ctx.fillText(clockOf(d.t), xx, plotB + TIME_H / 2);
      }
    });
    if (sel && drawings.includes(sel)) {
      handlesOf(sel, L).forEach(([hx, hy]) => {
        ctx.fillStyle = '#000000'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
        ctx.fillRect(hx - 4, hy - 4, 8, 8); ctx.strokeRect(hx - 4, hy - 4, 8, 8);
        ctx.lineWidth = 1;
      });
    }
    const pos = acct.positions[selected];
    if (pos) {
      const pl = pos.qty * (markOf(selected, pos.qty) - pos.avg);
      const col = pos.qty > 0 ? '#ffffff' : '#ff5a36';
      hline(pos.avg, col, [5, 4], `${pos.qty > 0 ? 'LONG' : 'SHORT'} ${Math.abs(pos.qty)} @ ${fmt(pos.avg)}  ${signed(pl)}`);
      boxedTag(pos.avg, false, col);
    }
    const last = vis[vis.length - 1];
    if (last && offset < 1) {
      hline(g.price, 'rgba(255,255,255,0.45)', [2, 3], '');
      boxedTag(g.price, true);
      // Live pulsing beacon on the active candle close!
      const lx = Math.round(xKey(last.k));
      const ly = Math.round(y(g.price));
      if (lx > plotL && lx < plotR && ly > plotT && ly < priceB) {
        ctx.save();
        ctx.strokeStyle = last.c >= last.o ? upCol : downCol;
        ctx.globalAlpha = 0.25 + pulsePhase * 0.55;
        ctx.beginPath();
        ctx.arc(lx, ly, 4 + pulsePhase * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Crosshair
    const k = hover ? Math.floor((hover.x - plotL) / stepX) + firstKey : null;
    if (hover && tool === 'cursor' && hover.x < plotR && hover.y > plotT && hover.y < plotB) {
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.34)'; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(Math.round(hover.x) + 0.5, plotT); ctx.lineTo(Math.round(hover.x) + 0.5, plotB); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(plotL, Math.round(hover.y) + 0.5); ctx.lineTo(plotR, Math.round(hover.y) + 0.5); ctx.stroke();
      ctx.restore();
      if (hover.y < priceB) {
        ctx.fillStyle = '#0d0c10'; ctx.fillRect(plotR + 3, hover.y - 9, AXIS_W - 6, 18);
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.strokeRect(plotR + 3.5, hover.y - 8.5, AXIS_W - 7, 17);
        ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.fillText(fmt(pOf(hover.y)), plotR + 8, hover.y + 0.5);
      }
      ctx.fillStyle = '#0d0c10'; ctx.fillRect(hover.x - 26, plotB + 2, 52, TIME_H - 4);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.strokeRect(hover.x - 25.5, plotB + 2.5, 51, TIME_H - 5);
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.fillText(clockOf(timeOfKey(k)), hover.x, plotB + TIME_H / 2);
    }

    const shown = (hover && tool === 'cursor' && vis.find((c) => c.k === k)) || last;
    if (shown) {
      const d = shown.c - shown.o;
      const html = `O <b>${fmt(shown.o)}</b> H <b>${fmt(shown.h)}</b> L <b>${fmt(shown.l)}</b> C <b>${fmt(shown.c)}</b> <b>${signed(d)} (${pct(d / shown.o)})</b>`;
      if (els.ohlc.innerHTML !== html) els.ohlc.innerHTML = html;
      setDir(els.ohlc, d);
    }
  }

  function draw() {
    if (!W || !H) return;
    const L = layout();
    if (!ctx) return;
    if (isStipple) { drawStippleChart(L); return; }
    const { g, all, vis, plotL, plotR, plotT, plotB, priceB, volH, stepX, firstKey, lo, hi, vmax, y, pOf, xKey, xT } = L;
    const drawings = acct.drawings[selected] || [];

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.font = '11px "JetBrains Mono", ui-monospace, monospace';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 1;

    // grid and price axis
    const ps = niceStep(hi - lo, Math.max(3, Math.round((priceB - plotT) / 56)));
    ctx.strokeStyle = C.grid; ctx.fillStyle = C.text; ctx.textAlign = 'left';
    for (let p = Math.ceil(lo / ps) * ps; p <= hi; p += ps) {
      const yy = Math.round(y(p)) + 0.5;
      if (yy < plotT || yy > priceB) continue;
      ctx.beginPath(); ctx.moveTo(plotL, yy); ctx.lineTo(plotR, yy); ctx.stroke();
      ctx.fillText(fmt(p), plotR + 8, yy);
    }
    // time axis and session breaks
    const every = Math.max(1, Math.ceil(72 / stepX));
    ctx.textAlign = 'center';
    vis.forEach((c) => {
      const time = Math.round(timeOfKey(c.k));
      const xx = Math.round(xKey(c.k)) + 0.5;
      if (time % SESSION_MIN === 0) {
        ctx.save(); ctx.setLineDash([2, 4]); ctx.strokeStyle = C.axis;
        ctx.beginPath(); ctx.moveTo(Math.round(xKey(c.k) - stepX / 2) + 0.5, plotT); ctx.lineTo(Math.round(xKey(c.k) - stepX / 2) + 0.5, plotB); ctx.stroke();
        ctx.restore();
      }
      if (c.k % every !== 0) return;
      ctx.strokeStyle = C.grid;
      ctx.beginPath(); ctx.moveTo(xx, plotT); ctx.lineTo(xx, plotB); ctx.stroke();
      if (xx > 24 && xx < plotR - 24) { ctx.fillStyle = C.text; const n = sessionOf(time) - HISTORY_SESSIONS + 1; ctx.fillText(time % SESSION_MIN === 0 && n >= 1 ? `S${n} open` : clockOf(time), xx, plotB + TIME_H / 2); }
    });

    ctx.save();
    ctx.beginPath(); ctx.rect(plotL, plotT - 4, plotR - plotL, plotB - plotT + 4); ctx.clip();

    // boxes sit under the candles
    drawings.forEach((d) => { if (BOXES.has(d.type)) shape(d, L, d === sel ? 'sel' : ''); });
    if (draft && BOXES.has(draft.type)) shape(draft, L, 'draft');

    const bw = Math.max(1, Math.floor(stepX * 0.68));
    if (showVol && vmax) {
      ctx.globalAlpha = 0.3;
      vis.forEach((c) => {
        const h = Math.max(1, (c.v / vmax) * volH);
        ctx.fillStyle = c.c >= c.o ? C.up : C.down;
        ctx.fillRect(Math.round(xKey(c.k)) - Math.floor(bw / 2), plotB - h, bw, h);
      });
      ctx.globalAlpha = 1;
    }

    vis.forEach((c) => {
      const xx = Math.round(xKey(c.k));
      ctx.fillStyle = c.c >= c.o ? C.up : C.down;
      const yH = Math.round(y(c.h)); const yL = Math.round(y(c.l));
      ctx.fillRect(xx, yH, 1, Math.max(1, yL - yH));
      const yO = y(c.o); const yC = y(c.c);
      ctx.fillRect(xx - Math.floor(bw / 2), Math.round(Math.min(yO, yC)), bw, Math.max(1, Math.round(Math.abs(yO - yC))));
    });

    if (showMA && vis.length) {
      const start = all.indexOf(vis[0]);
      ctx.strokeStyle = C.ma; ctx.lineWidth = 1.4; ctx.beginPath();
      let started = false;
      for (let i = 0; i < vis.length; i++) {
        const j = start + i;
        if (j < MA_LEN - 1) continue;
        let sum = 0;
        for (let k = j - MA_LEN + 1; k <= j; k++) sum += all[k].c;
        const px = xKey(vis[i].k); const py = y(sum / MA_LEN);
        if (started) ctx.lineTo(px, py); else { ctx.moveTo(px, py); started = true; }
      }
      ctx.stroke(); ctx.lineWidth = 1;
    }

    drawings.forEach((d) => { if (!BOXES.has(d.type)) shape(d, L, d === sel ? 'sel' : ''); });
    if (draft && !BOXES.has(draft.type)) shape(draft, L, 'draft');

    (acct.marks[selected] || []).forEach((m) => {
      const px = xT(m.t); const py = y(m.price);
      if (px < plotL - 10 || px > plotR + 10) return;
      ctx.fillStyle = m.side === 'buy' ? C.up : C.down;
      ctx.beginPath();
      if (m.side === 'buy') { ctx.moveTo(px, py + 5); ctx.lineTo(px - 5, py + 13); ctx.lineTo(px + 5, py + 13); }
      else { ctx.moveTo(px, py - 5); ctx.lineTo(px - 5, py - 13); ctx.lineTo(px + 5, py - 13); }
      ctx.closePath(); ctx.fill();
    });
    ctx.restore();

    // lines that carry a tag on the price axis
    const tag = (price, color, text) => {
      const yy = Math.round(y(price));
      if (yy < plotT - 8 || yy > priceB + 8) return;
      ctx.fillStyle = color; ctx.fillRect(plotR + 2, yy - 9, AXIS_W - 4, 18);
      ctx.fillStyle = C.bg; ctx.textAlign = 'left'; ctx.fillText(text || fmt(price), plotR + 7, yy + 0.5);
    };
    const hline = (price, color, dash, label) => {
      const yy = Math.round(y(price)) + 0.5;
      if (yy < plotT || yy > priceB) return;
      ctx.save(); ctx.strokeStyle = color; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(plotL, yy); ctx.lineTo(plotR, yy); ctx.stroke(); ctx.restore();
      if (label) { ctx.fillStyle = color; ctx.textAlign = 'right'; ctx.fillText(label, plotR - 6, yy - 9); }
    };
    drawings.concat(draft ? [draft] : []).forEach((d) => {
      if (d.type === 'hline') tag(d.p, C.level);
      else if (d.type === 'vline') {
        const xx = xT(d.t);
        if (xx < plotL || xx > plotR) return;
        ctx.fillStyle = C.trend; ctx.fillRect(xx - 26, plotB + 2, 52, TIME_H - 4);
        ctx.fillStyle = C.bg; ctx.textAlign = 'center'; ctx.fillText(clockOf(d.t), xx, plotB + TIME_H / 2);
      }
    });
    // handles on the picked drawing
    if (sel && drawings.includes(sel)) {
      handlesOf(sel, L).forEach(([hx, hy]) => {
        ctx.fillStyle = C.bg; ctx.strokeStyle = C.strong; ctx.lineWidth = 1.5;
        ctx.fillRect(hx - 4, hy - 4, 8, 8); ctx.strokeRect(hx - 4, hy - 4, 8, 8);
        ctx.lineWidth = 1;
      });
    }
    const pos = acct.positions[selected];
    if (pos) {
      const pl = pos.qty * (markOf(selected, pos.qty) - pos.avg);
      const col = pos.qty > 0 ? C.up : C.down;
      hline(pos.avg, col, [6, 4], `${pos.qty > 0 ? 'LONG' : 'SHORT'} ${Math.abs(pos.qty)} @ ${fmt(pos.avg)}  ${signed(pl)}`);
      tag(pos.avg, col);
    }
    const last = vis[vis.length - 1];
    if (last && offset < 1) {
      const col = last.c >= last.o ? C.up : C.down;
      hline(g.price, col, [2, 3], '');
      tag(g.price, col);
    }

    // crosshair
    const k = hover ? Math.floor((hover.x - plotL) / stepX) + firstKey : null;
    if (hover && tool === 'cursor' && hover.x < plotR && hover.y > plotT && hover.y < plotB) {
      ctx.save(); ctx.strokeStyle = C.axis; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(Math.round(hover.x) + 0.5, plotT); ctx.lineTo(Math.round(hover.x) + 0.5, plotB); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(plotL, Math.round(hover.y) + 0.5); ctx.lineTo(plotR, Math.round(hover.y) + 0.5); ctx.stroke();
      ctx.restore();
      if (hover.y < priceB) { ctx.fillStyle = C.tip; ctx.fillRect(plotR + 2, hover.y - 9, AXIS_W - 4, 18); ctx.fillStyle = C.strong; ctx.textAlign = 'left'; ctx.fillText(fmt(pOf(hover.y)), plotR + 7, hover.y + 0.5); }
      ctx.fillStyle = C.tip; ctx.fillRect(hover.x - 26, plotB + 2, 52, TIME_H - 4);
      ctx.fillStyle = C.strong; ctx.textAlign = 'center'; ctx.fillText(clockOf(timeOfKey(k)), hover.x, plotB + TIME_H / 2);
    }

    // legend values follow the crosshair
    const shown = (hover && tool === 'cursor' && vis.find((c) => c.k === k)) || last;
    if (shown) {
      const d = shown.c - shown.o;
      const html = `O <b>${fmt(shown.o)}</b> H <b>${fmt(shown.h)}</b> L <b>${fmt(shown.l)}</b> C <b>${fmt(shown.c)}</b> <b>${signed(d)} (${pct(d / shown.o)})</b>`;
      if (els.ohlc.innerHTML !== html) els.ohlc.innerHTML = html;
      setDir(els.ohlc, d);
    }
  }

  // draw at most once per frame, and only while the terminal is on screen
  function paint() {
    pending = true;
    if (raf || !ctx || typeof window.requestAnimationFrame !== 'function') return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (!inView || document.hidden) return;
      pending = false;
      draw();
    });
  }

  /* ---------- pointer: crosshair, scroll back, drawing and editing ---------- */
  let drag = null;
  const local = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const listOf = () => (acct.drawings[selected] = acct.drawings[selected] || []);
  const tolOf = (e) => (e.pointerType === 'mouse' ? 7 : 16);
  const copy = (d) => ({ ...d });

  function setSel(d) {
    sel = d || null;
    if (sel) term.dataset.sel = sel.type; else delete term.dataset.sel;
    const del = $('#term-delete');
    if (del) del.setAttribute('aria-label', sel ? `Delete the selected ${NAMES[sel.type].toLowerCase()}` : 'Delete selected drawing');
    paint();
  }

  function setTool(name) {
    tool = NAMES[name] || name === 'cursor' ? name : 'cursor';
    term.dataset.tool = tool;
    press($$('[data-tool]'), (x) => x.dataset.tool === tool);
    hover = null; draft = null;
    paint();
  }

  function hitAt(pt, tol) {
    if (!geo) return null;
    const list = acct.drawings[selected] || [];
    for (let i = list.length - 1; i >= 0; i--) if (hits(list[i], pt, geo, tol)) return list[i];
    return null;
  }

  function handleAt(d, pt, tol) {
    if (!geo || !d) return 0;
    const h = handlesOf(d, geo).find(([hx, hy]) => Math.hypot(pt.x - hx, pt.y - hy) <= tol + 2);
    return h ? h[2] : 0;
  }

  function removeDrawing(d, how) {
    const list = listOf();
    const i = list.indexOf(d);
    if (i < 0) return false;
    list.splice(i, 1);
    undoStack.push({ kind: 'remove', sym: selected, items: [{ d, i }] });
    if (sel === d) setSel(null);
    toast(`${how} the ${NAMES[d.type].toLowerCase()} on ${byId[selected].sym}. Undo brings it back.`);
    paint();
    return true;
  }

  function undo() {
    const last = undoStack.pop();
    if (!last) { toast('Nothing to undo yet.'); return; }
    if (last.sym !== selected) select(last.sym);
    const list = listOf();
    if (last.kind === 'add') { const i = list.indexOf(last.d); if (i >= 0) list.splice(i, 1); if (sel === last.d) setSel(null); toast(`Removed the ${NAMES[last.d.type].toLowerCase()} you just drew.`); }
    else if (last.kind === 'remove') { last.items.slice().sort((a, b) => a.i - b.i).forEach(({ d, i }) => list.splice(Math.min(i, list.length), 0, d)); toast(last.items.length > 1 ? `Brought back ${last.items.length} drawings.` : `Brought back the ${NAMES[last.items[0].d.type].toLowerCase()}.`); }
    else if (last.kind === 'edit') { Object.assign(last.d, last.before); setSel(last.d); toast(`Moved the ${NAMES[last.d.type].toLowerCase()} back.`); }
    paint();
  }

  function applyEdit(d, before, dt, dp, which) {
    if (d.type === 'hline') { d.p = Math.round(before.p + dp); return; }
    if (d.type === 'vline') { d.t = before.t + dt; return; }
    if (!which || which === 1) { d.t1 = before.t1 + dt; d.p1 = Math.round(before.p1 + dp); }
    if (!which || which === 2) { d.t2 = before.t2 + dt; d.p2 = Math.round(before.p2 + dp); }
  }

  if (cv) {
    cv.addEventListener('pointermove', (e) => {
      const pt = local(e);
      if (e.pointerType === 'mouse') hover = pt;
      if (drag && geo) {
        if (Math.hypot(pt.x - drag.x0, pt.y - drag.y0) > 3) drag.moved = true;
        if (drag.kind === 'pan') offset = clamp(drag.offset + (pt.x - drag.x0) / geo.stepX, 0, Math.max(0, geo.all.length - geo.count));
        else if (drag.kind === 'edit' && drag.moved) {
          const dt = geo.tOf(pt.x) - geo.tOf(drag.x0); const dp = geo.pOf(pt.y) - geo.pOf(drag.y0);
          if (drag.which) {
            // a handle goes where the pointer is
            if (drag.d.type === 'hline') drag.d.p = Math.round(geo.pOf(pt.y));
            else if (drag.d.type === 'vline') drag.d.t = geo.tOf(pt.x);
            else { drag.d[`t${drag.which}`] = geo.tOf(pt.x); drag.d[`p${drag.which}`] = Math.round(geo.pOf(pt.y)); }
          } else applyEdit(drag.d, drag.before, dt, dp, 0);
        }
        else if (draft && draft.type === 'hline') draft.p = Math.round(geo.pOf(pt.y));
        else if (draft && draft.type === 'vline') draft.t = geo.tOf(pt.x);
        else if (draft) { draft.t2 = geo.tOf(pt.x); draft.p2 = Math.round(geo.pOf(pt.y)); }
      } else if (geo && tool === 'cursor' && e.pointerType === 'mouse') {
        const tol = tolOf(e);
        cv.style.cursor = handleAt(sel, pt, tol) ? 'grab' : hitAt(pt, tol) ? 'move' : '';
      }
      paint();
    });
    cv.addEventListener('pointerleave', () => { hover = null; paint(); });
    cv.addEventListener('pointerdown', (e) => {
      if (!geo || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const pt = local(e);
      if (pt.x > geo.plotR || pt.y < geo.plotT || pt.y > geo.priceB) return;
      const base = { x0: pt.x, y0: pt.y, moved: false };
      if (tool === 'cursor') {
        const tol = tolOf(e);
        const which = handleAt(sel, pt, tol);
        const d = which ? sel : hitAt(pt, tol);
        if (d) {
          if (d !== sel) setSel(d);
          drag = { kind: 'edit', d, which, before: copy(d), ...base };
        } else drag = { kind: 'pan', offset, ...base };
      } else {
        const tt = geo.tOf(pt.x); const pp = Math.round(geo.pOf(pt.y));
        draft = tool === 'hline' ? { type: 'hline', p: pp } : tool === 'vline' ? { type: 'vline', t: tt } : { type: tool, t1: tt, p1: pp, t2: tt, p2: pp };
        drag = { kind: 'draw', ...base };
      }
      try { cv.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      paint();
    });
    const finish = (e) => {
      const done = e.type === 'pointerup';
      if (drag && drag.kind === 'draw' && draft && done) {
        const tiny = !ONE_TAP.has(draft.type) && Math.abs(geo.xT(draft.t1) - geo.xT(draft.t2)) < 6 && Math.abs(geo.y(draft.p1) - geo.y(draft.p2)) < 6;
        if (!tiny) {
          const d = draft;
          listOf().push(d);
          undoStack.push({ kind: 'add', sym: selected, d });
          draft = null;
          setTool('cursor');
          setSel(d);
          toast(`${NAMES[d.type]} added on ${byId[selected].sym}. Drag it to move it, or tap the bin to delete it.`);
        } else toast(`Drag on the chart to draw a ${NAMES[draft.type].toLowerCase()}.`);
      } else if (drag && drag.kind === 'edit') {
        if (drag.moved) undoStack.push({ kind: 'edit', sym: selected, d: drag.d, before: drag.before });
      } else if (drag && drag.kind === 'pan' && done && !drag.moved && sel) setSel(null);
      if (undoStack.length > 60) undoStack.splice(0, undoStack.length - 60);
      draft = null; drag = null; paint();
    };
    cv.addEventListener('pointerup', finish);
    cv.addEventListener('pointercancel', finish);
  }

  // keys: Delete removes the picked drawing, Escape lets go, Ctrl+Z undoes
  document.addEventListener('keydown', (e) => {
    const target = e.target;
    if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) return;
    if (document.querySelector('.project-modal.is-open')) return;
    const inside = term.contains(document.activeElement);
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { removeDrawing(sel, 'Deleted'); e.preventDefault(); }
    else if (e.key === 'Escape' && (sel || draft || tool !== 'cursor')) { if (drag && drag.kind === 'edit') Object.assign(drag.d, drag.before); drag = null; setSel(null); setTool('cursor'); }
    else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && (inside || sel)) { undo(); e.preventDefault(); }
  });

  /* ---------- controls ---------- */
  const press = (list, match) => list.forEach((b) => b.setAttribute('aria-pressed', String(match(b))));
  const openWork = (id) => { const g = byId[id]; if (g && typeof window.openModal === 'function') window.openModal(g.open[0], g.open[1]); };

  function showTab(id) {
    const map = { 'tab-pos': els.positions, 'tab-hist': els.history, 'tab-works': els.works };
    Object.entries(map).forEach(([tabId, panel]) => {
      const on = tabId === id;
      const tab = $(`#${tabId}`);
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
    });
    renderHistory(); renderWorks();
  }

  term.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !term.contains(b)) return;
    if (b.dataset.sym) { select(b.dataset.sym); return; }
    if (b.dataset.tf) { tf = Number(b.dataset.tf); offset = 0; press($$('[data-tf]'), (x) => x === b); renderSymbol(); paint(); return; }
    if (b.dataset.range !== undefined) { range = Number(b.dataset.range); offset = 0; press($$('[data-range]'), (x) => x === b); paint(); return; }
    if (b.dataset.speed) { speed = Number(b.dataset.speed); press($$('[data-speed]'), (x) => x === b); return; }
    if (b.dataset.tool) { setTool(b.dataset.tool); if (tool !== 'cursor') setSel(null); return; }
    if (b.dataset.close) { closePosition(b.dataset.close); renderHistory(); renderWorks(); return; }
    if (b.dataset.work) { openWork(b.dataset.work); return; }
    switch (b.id) {
      case 'term-start': startSession(); break;
      case 'term-pause': togglePause(); break;
      case 'term-buy': trade(selected, 'buy', Number(els.qty.value)); renderHistory(); renderWorks(); break;
      case 'term-sell': trade(selected, 'sell', Number(els.qty.value)); renderHistory(); renderWorks(); break;
      case 'term-ma': showMA = !showMA; b.setAttribute('aria-pressed', String(showMA)); paint(); break;
      case 'term-vol': showVol = !showVol; b.setAttribute('aria-pressed', String(showVol)); paint(); break;
      case 'term-live': offset = 0; paint(); break;
      case 'term-clear': {
        const list = acct.drawings[selected] || [];
        const n = list.length;
        if (n) undoStack.push({ kind: 'remove', sym: selected, items: list.map((d, i) => ({ d, i })) });
        acct.drawings[selected] = [];
        setSel(null);
        toast(n ? `Cleared ${n} drawing${n > 1 ? 's' : ''} on ${byId[selected].sym}. Undo brings them back.` : `No drawings on ${byId[selected].sym} yet. Pick a tool and drag on the chart.`);
        paint(); break;
      }
      case 'term-delete':
        if (sel) removeDrawing(sel, 'Deleted');
        else toast((acct.drawings[selected] || []).length ? 'Tap a drawing on the chart with the cursor to pick it, then tap the bin.' : `No drawings on ${byId[selected].sym} yet. Pick a tool and drag on the chart.`);
        break;
      case 'term-undo': undo(); break;
      case 'term-open': openWork(selected); break;
      case 'term-symbol-btn': els.watch.querySelector(`[data-sym="${selected}"]`)?.focus(); break;
      case 'tab-pos': case 'tab-hist': case 'tab-works': showTab(b.id); break;
      default: break;
    }
  });

  term.querySelector('.acct-tabs')?.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const tabs = $$('.acct-tab');
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    next.focus(); showTab(next.id); e.preventDefault();
  });

  els.qty.addEventListener('change', () => { els.qty.value = String(clamp(Math.floor(Number(els.qty.value)) || 1, 1, 999)); });

  /* ---------- start up ---------- */
  seed();
  buildWatch();
  renderSymbol();
  renderWatch();
  renderAccount();
  renderHistory();
  renderWorks();
  setState('idle');
  term.dataset.tool = tool;

  if (cv) {
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(cv);
    else window.addEventListener('resize', resize);
    resize();
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      if (inView) {
        if (state === 'running' && !document.hidden) run();
        if (pending) paint();
      } else {
        stop();
      }
    }, { rootMargin: '120px 0px' }).observe(term);
  } else inView = true;
  document.addEventListener('themechange', () => { readColors(); draw(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else { if (state === 'running' && inView) run(); if (pending) paint(); }
  });
  paint();

  // a small handle for tests
  term.awx = { tick, acct, byId, equity, power, draw, layout, get t() { return t; }, get state() { return state; }, get sel() { return sel; }, get tool() { return tool; } };
})();
