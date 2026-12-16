/* ------------------------------------------------------------------
   Trade my work: a small trading game.
   Goods are real works from this portfolio. Prices move like a market,
   customers ask for one work, and every sale can open that work.
   ------------------------------------------------------------------ */
(() => {
  const game = document.getElementById('game');
  if (!game) return;

  const $ = (sel) => game.querySelector(sel);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const GOODS = [
    { id: 'getuk', name: 'Getuk Gondok store', kind: 'Project', base: 60000, img: 'getuk-gondok.jpg', open: ['project', 'getuk'] },
    { id: 'bengkel', name: 'Bengkel Gamer system', kind: 'Project', base: 75000, img: 'WhatsApp Image 2026-11-13 at 04.18.16.jpeg', open: ['project', 'bengkel'] },
    { id: 'risol', name: 'Risol Primadona site', kind: 'Project', base: 45000, img: 'risol-primadona.jpeg', open: ['project', 'risol'] },
    { id: 'html', name: 'HTML layout', kind: 'Skill', base: 15000, icon: 'i-html', open: ['cert', 'cert1'] },
    { id: 'css', name: 'CSS styling', kind: 'Skill', base: 15000, icon: 'i-css', open: ['cert', 'cert1'] },
    { id: 'js', name: 'JavaScript feature', kind: 'Skill', base: 25000, icon: 'i-js', open: ['cert', 'cert3'] },
    { id: 'sql', name: 'SQL database', kind: 'Skill', base: 20000, icon: 'i-sql', open: ['cert', 'cert2'] },
  ];
  const byId = Object.fromEntries(GOODS.map((g) => [g.id, g]));

  const DAY_SECONDS = 120;          // one shop day, 08:00 to 20:00
  const TICK_MS = 250;
  const PRICE_EVERY = 2000;         // market moves every 2 seconds
  const MARKUP = 1.45;              // customers pay market price plus this markup
  const START_CASH = 200000;
  const MAX_QUEUE = 3;

  const els = {
    clock: $('#game-clock'), cash: $('#game-cash'), rep: $('#game-rep'), sold: $('#game-sold'), dayBar: $('#game-day-bar'),
    shelf: $('#game-shelf'), queue: $('#game-queue'), market: $('#game-market'), log: $('#game-log'), found: $('#game-found'),
    overlay: $('#game-overlay'), overlayKicker: $('#game-overlay-kicker'), overlayTitle: $('#game-overlay-title'),
    overlayText: $('#game-overlay-text'), results: $('#game-results'), start: $('#game-start'), pause: $('#game-pause'),
  };

  const rupiah = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID');
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  let s = null;                     // game state
  let timer = null;
  let inView = false;
  let customerSeq = 0;

  function freshState() {
    const prices = {};
    const history = {};
    GOODS.forEach((g) => {
      prices[g.id] = g.base;
      history[g.id] = Array.from({ length: 12 }, () => g.base * rand(0.85, 1.15));
      history[g.id].push(g.base);
    });
    return {
      running: false, paused: false, elapsed: 0, sinceMove: 0, nextCustomer: 1.5,
      cash: START_CASH, rep: 3, sold: 0, missed: 0, spent: 0, earned: 0,
      stock: { html: 1, css: 1, js: 0, sql: 0, getuk: 0, bengkel: 0, risol: 0 },
      prices, history, customers: [], found: new Set(),
    };
  }

  /* ---------- Rendering ---------- */
  function goodIcon(g, cls) {
    if (g.icon) return `<svg class="${cls}" aria-hidden="true"><use href="#${g.icon}"/></svg>`;
    return `<img class="${cls}" src="${g.img}" alt="" loading="lazy" />`;
  }

  function sparkline(values) {
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const pts = values.map((v, i) => `${(i / (values.length - 1)) * 60},${18 - ((v - min) / span) * 16 - 1}`).join(' ');
    return `<svg class="spark" viewBox="0 0 60 18" aria-hidden="true"><polyline points="${pts}" /></svg>`;
  }

  // Rebuilding a list should not throw away keyboard focus.
  function keepFocus(container, attr, render) {
    const active = document.activeElement;
    const key = active && container.contains(active) ? active.getAttribute(attr) : null;
    render();
    if (key) container.querySelector(`[${attr}="${key}"]`)?.focus({ preventScroll: true });
  }

  function renderMarket() { keepFocus(els.market, 'data-buy', drawMarket); }
  function drawMarket() {
    els.market.innerHTML = GOODS.map((g) => {
      const hist = s.history[g.id];
      const prev = hist[hist.length - 2];
      const now = s.prices[g.id];
      const change = ((now - prev) / prev) * 100;
      const dir = change > 0.4 ? 'up' : change < -0.4 ? 'down' : 'flat';
      const sign = dir === 'up' ? '▲' : dir === 'down' ? '▼' : '•';
      const cheap = now < g.base * 0.9;
      return `
        <div class="market-row" data-dir="${dir}">
          ${goodIcon(g, 'market-icon')}
          <div class="market-name"><strong>${g.name}</strong><span>${g.kind} · sells for ${rupiah(now * MARKUP)}</span></div>
          ${sparkline(hist)}
          <div class="market-price"><strong>${rupiah(now)}</strong><span class="market-change">${sign} ${Math.abs(change).toFixed(1)}%${cheap ? ' · cheap' : ''}</span></div>
          <button class="market-buy" type="button" data-buy="${g.id}" ${!s.running || s.paused || s.cash < now ? 'disabled' : ''} aria-label="Buy ${g.name} for ${rupiah(now)}">Buy</button>
        </div>`;
    }).join('');
  }

  function renderShelf() {
    els.shelf.innerHTML = GOODS.map((g) => `
      <button class="shelf-slot${s.stock[g.id] ? '' : ' is-empty'}" type="button" data-shelf="${g.id}" aria-label="${g.name}: ${s.stock[g.id]} in stock. Open the work.">
        ${goodIcon(g, 'shelf-icon')}
        <span class="shelf-count">${s.stock[g.id]}</span>
      </button>`).join('');
  }

  function renderQueue() { keepFocus(els.queue, 'data-customer', drawQueue); }
  function drawQueue() {
    els.queue.innerHTML = s.customers.map((c) => {
      const g = byId[c.want];
      const left = Math.max(0, c.patience / c.maxPatience);
      const has = s.stock[c.want] > 0;
      return `
        <button class="customer${has ? ' can-serve' : ''}${c.leaving ? ' is-leaving' : ''}" type="button" data-customer="${c.id}" style="--tone: ${c.tone}; --left: ${left.toFixed(3)}" aria-label="Customer wants ${g.name}. ${has ? 'Click to sell for ' + rupiah(s.prices[c.want] * MARKUP) : 'Out of stock'}.">
          <span class="bubble">${goodIcon(g, 'bubble-icon')}<span>${g.name}</span><i class="patience"><b></b></i></span>
          <svg class="person" viewBox="0 0 40 64" aria-hidden="true"><circle cx="20" cy="13" r="9" /><path d="M5 62V40c0-9 6.7-16 15-16s15 7 15 16v22z" /></svg>
        </button>`;
    }).join('') || '<p class="queue-empty">No one at the stall yet.</p>';
  }

  function renderHud() {
    const minutes = 8 * 60 + (s.elapsed / DAY_SECONDS) * 12 * 60;
    els.clock.textContent = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(Math.floor(minutes % 60 / 15) * 15).padStart(2, '0')}`;
    els.cash.textContent = rupiah(s.cash);
    const stars = Math.round(s.rep);
    els.rep.textContent = '★'.repeat(stars) + '☆'.repeat(5 - stars);
    els.rep.setAttribute('aria-label', `${stars} of 5 stars`);
    els.sold.textContent = String(s.sold);
    els.dayBar.style.width = `${Math.min(100, (s.elapsed / DAY_SECONDS) * 100)}%`;
  }

  function renderFound() {
    els.found.innerHTML = GOODS.map((g) => {
      const got = s.found.has(g.id);
      return `<button class="found-chip${got ? ' is-found' : ''}" type="button" data-open-good="${g.id}" ${got ? '' : 'disabled'} aria-label="${got ? 'Open ' + g.name : g.name + ', not sold yet'}">${goodIcon(g, 'found-icon')}<span>${got ? g.name : '???'}</span></button>`;
    }).join('');
  }

  function renderAll() { renderHud(); renderMarket(); renderShelf(); renderQueue(); renderFound(); }

  function log(text) { els.log.textContent = text; }

  /* ---------- Game logic ---------- */
  function moveMarket() {
    GOODS.forEach((g) => {
      const now = s.prices[g.id];
      const drift = (g.base - now) / g.base * 0.25;            // pulls back toward the base price
      const shock = rand(-0.11, 0.11);
      const next = Math.min(g.base * 1.5, Math.max(g.base * 0.55, now * (1 + drift + shock)));
      s.prices[g.id] = Math.round(next / 500) * 500;
      s.history[g.id].push(s.prices[g.id]);
      if (s.history[g.id].length > 14) s.history[g.id].shift();
    });
  }

  function spawnCustomer() {
    const active = s.customers.filter((c) => !c.leaving);
    if (active.length >= MAX_QUEUE) return;
    // Projects get asked for more as reputation grows.
    const projectChance = 0.25 + s.rep * 0.07;
    const pool = GOODS.filter((g) => (Math.random() < projectChance ? g.kind === 'Project' : g.kind === 'Skill'));
    const want = pick(pool.length ? pool : GOODS).id;
    const maxPatience = rand(11, 16);
    s.customers.push({
      id: ++customerSeq, want, patience: maxPatience, maxPatience, leaving: false,
      tone: pick(['var(--accent)', 'var(--warm)', 'var(--muted)', 'var(--text)']),
    });
    renderQueue();
    log(`Someone is asking for ${byId[want].name}.`);
  }

  function removeCustomer(id) {
    const c = s.customers.find((x) => x.id === id);
    if (!c) return;
    c.leaving = true;
    renderQueue();
    window.setTimeout(() => { s.customers = s.customers.filter((x) => x.id !== id); renderQueue(); }, reduceMotion ? 0 : 350);
  }

  function buy(id) {
    const g = byId[id];
    const price = s.prices[id];
    if (!s.running || s.paused) return;
    if (s.cash < price) { log(`Not enough cash for ${g.name}.`); return; }
    s.cash -= price;
    s.spent += price;
    s.stock[id] += 1;
    log(`Bought ${g.name} for ${rupiah(price)}.`);
    renderAll();
  }

  function serve(customerId) {
    const c = s.customers.find((x) => x.id === customerId);
    if (!c || c.leaving || !s.running || s.paused) return;
    const g = byId[c.want];
    if (s.stock[c.want] < 1) {
      log(`${g.name} is out of stock. Buy it on the market board before they leave.`);
      return;
    }
    const price = s.prices[c.want] * MARKUP;
    s.stock[c.want] -= 1;
    s.cash += price;
    s.earned += price;
    s.sold += 1;
    s.rep = Math.min(5, s.rep + 0.25);
    const firstTime = !s.found.has(c.want);
    s.found.add(c.want);
    removeCustomer(customerId);
    log(`Sold ${g.name} for ${rupiah(price)}.${firstTime ? ' New work found below, click it to see the real thing.' : ''}`);
    renderAll();
  }

  function tick() {
    if (!s.running || s.paused || !inView || document.hidden) return;
    const dt = TICK_MS / 1000;
    s.elapsed += dt;
    s.sinceMove += TICK_MS;

    if (s.sinceMove >= PRICE_EVERY) {
      s.sinceMove = 0;
      moveMarket();
      renderMarket();
    }

    s.nextCustomer -= dt;
    if (s.nextCustomer <= 0 && s.elapsed < DAY_SECONDS - 6) {
      spawnCustomer();
      s.nextCustomer = rand(3, 5.5) - s.rep * 0.25;
    }

    s.customers.forEach((c) => {
      if (c.leaving) return;
      c.patience -= dt;
      if (c.patience <= 0) {
        s.missed += 1;
        s.rep = Math.max(0, s.rep - 0.5);
        log(`A customer left without ${byId[c.want].name}.`);
        removeCustomer(c.id);
      }
    });

    renderHud();
    // Patience bars move smoothly through a CSS variable instead of a full re-render.
    s.customers.forEach((c) => {
      const node = els.queue.querySelector(`[data-customer="${c.id}"]`);
      if (node) node.style.setProperty('--left', Math.max(0, c.patience / c.maxPatience).toFixed(3));
    });

    if (s.elapsed >= DAY_SECONDS) endDay();
  }

  function startDay() {
    s = freshState();
    s.running = true;
    game.dataset.state = 'running';
    els.overlay.hidden = true;
    els.pause.disabled = false;
    els.pause.textContent = 'Pause';
    els.pause.setAttribute('aria-pressed', 'false');
    log('The stall is open. Watch the prices and keep stock ready.');
    renderAll();
    window.clearInterval(timer);
    timer = window.setInterval(tick, TICK_MS);
    els.market.querySelector('.market-buy:not([disabled])')?.focus({ preventScroll: true });
  }

  function endDay() {
    s.running = false;
    window.clearInterval(timer);
    game.dataset.state = 'done';
    const stockValue = GOODS.reduce((sum, g) => sum + s.stock[g.id] * s.prices[g.id], 0);
    const profit = s.cash + stockValue - START_CASH;
    els.overlayKicker.textContent = 'Closing time';
    els.overlayTitle.textContent = profit >= 0 ? `You made ${rupiah(profit)} today.` : `You lost ${rupiah(-profit)} today.`;
    els.overlayText.textContent = `${s.sold} sold, ${s.missed} customers missed, ${s.found.size} of ${GOODS.length} works found.`;
    els.results.hidden = s.found.size === 0;
    els.results.innerHTML = [...s.found].map((id) => `<button type="button" class="result-chip" data-open-good="${id}">${goodIcon(byId[id], 'found-icon')}<span>See ${byId[id].name}</span></button>`).join('');
    els.start.innerHTML = 'Play another day <span>→</span>';
    els.overlay.hidden = false;
    els.pause.disabled = true;
    renderAll();
  }

  function setPaused(paused) {
    if (!s.running) return;
    s.paused = paused;
    game.dataset.state = paused ? 'paused' : 'running';
    els.pause.textContent = paused ? 'Resume' : 'Pause';
    els.pause.setAttribute('aria-pressed', String(paused));
    renderMarket();
  }

  function openGood(id) {
    const g = byId[id];
    if (!g || typeof window.openModal !== 'function') return;
    if (s.running && !s.paused) setPaused(true);
    window.openModal(g.open[0], g.open[1]);
  }

  /* ---------- Events ---------- */
  els.start.addEventListener('click', startDay);
  els.pause.addEventListener('click', () => setPaused(!s.paused));
  game.addEventListener('click', (event) => {
    const buyBtn = event.target.closest('[data-buy]');
    if (buyBtn) { buy(buyBtn.dataset.buy); return; }
    const customer = event.target.closest('[data-customer]');
    if (customer) { serve(Number(customer.dataset.customer)); return; }
    const good = event.target.closest('[data-open-good], [data-shelf]');
    if (good) openGood(good.dataset.openGood || good.dataset.shelf);
  });

  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver((entries) => { inView = entries[0].isIntersecting; }, { threshold: 0.2 });
    watch.observe(game);
  } else {
    inView = true;
  }

  s = freshState();
  renderAll();
})();
