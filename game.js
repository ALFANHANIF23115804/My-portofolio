/* ------------------------------------------------------------------
   Trade my work: a stall-and-trading simulator.
   Goods are real works from this portfolio. A trading app on the phone
   moves prices like a market, customers walk in asking for one work,
   and every work sold can be opened to see the real thing.
   ------------------------------------------------------------------ */
(() => {
  const game = document.getElementById('game');
  if (!game) return;

  const $ = (sel) => game.querySelector(sel);
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const GOODS = [
    { id: 'risol', name: 'Risol Primadona site', short: 'Risol', kind: 'project', base: 45000, unlock: 1, icon: 'px-risol', open: ['project', 'risol'] },
    { id: 'getuk', name: 'Getuk Gondok store', short: 'Getuk', kind: 'project', base: 60000, unlock: 2, icon: 'px-getuk', open: ['project', 'getuk'] },
    { id: 'bengkel', name: 'Bengkel Gamer system', short: 'Bengkel', kind: 'project', base: 80000, unlock: 3, icon: 'px-bengkel', open: ['project', 'bengkel'] },
    { id: 'html', name: 'HTML layout', short: 'HTML', kind: 'skill', base: 15000, unlock: 1, icon: 'i-html', open: ['lang', 'html'] },
    { id: 'css', name: 'CSS styling', short: 'CSS', kind: 'skill', base: 15000, unlock: 1, icon: 'i-css', open: ['lang', 'css'] },
    { id: 'js', name: 'JavaScript feature', short: 'JS', kind: 'skill', base: 25000, unlock: 1, icon: 'i-js', open: ['lang', 'js'] },
    { id: 'sql', name: 'SQL database', short: 'SQL', kind: 'skill', base: 20000, unlock: 2, icon: 'i-sql', open: ['lang', 'sql'] },
    { id: 'php', name: 'PHP backend', short: 'PHP', kind: 'skill', base: 22000, unlock: 2, icon: 'i-php', open: ['lang', 'php'] },
    { id: 'ts', name: 'TypeScript app', short: 'TS', kind: 'skill', base: 30000, unlock: 3, icon: 'i-ts', open: ['lang', 'ts'] },
    { id: 'python', name: 'Python data model', short: 'Python', kind: 'skill', base: 35000, unlock: 4, icon: 'i-python', open: ['lang', 'python'] },
  ];
  const byId = Object.fromEntries(GOODS.map((g) => [g.id, g]));

  const UPGRADES = [
    { id: 'counter', name: 'Wider counter', text: 'One more customer can wait at the counter.', cost: 150000 },
    { id: 'service', name: 'Friendly service', text: 'Customers wait 40% longer before leaving.', cost: 120000 },
    { id: 'display', name: 'Premium display', text: 'Customers pay 1.7× the market price instead of 1.45×.', cost: 220000 },
  ];

  const NEWS = [
    (g) => [`Shops are hunting for ${g.short} work. Price rising.`, 0.035, 2.5],
    (g) => [`Too many sellers of ${g.short}. Price sliding.`, -0.035, 0.6],
    (g) => [`A viral post features ${g.short}. Buyers are asking for it.`, 0.025, 3],
  ];

  const DAY_SECONDS = 150;           // 08:00 to 21:00
  const TICK_MS = 200;
  const PRICE_EVERY = 1600;
  const START_CASH = 200000;
  const SPREAD = 0.04;               // selling back to the market pays a little less
  const LEVEL_XP = [0, 6, 16, 32, 56, 90];
  const QUEUE_X = [50, 38, 62, 26];  // counter spots, in % of the scene width

  const els = {
    day: $('#game-day'), clock: $('#game-clock'), cash: $('#game-cash'), worth: $('#game-worth'), rep: $('#game-rep'),
    energy: $('#game-energy'), energyBar: $('#game-energy-bar'), level: $('#game-level'), xpBar: $('#game-xp-bar'), sold: $('#game-sold'),
    dayBar: $('#game-day-bar'), tint: $('#game-tint'), keeper: $('#game-keeper'),
    stockProjects: $('#game-stock-projects'), stockSkills: $('#game-stock-skills'), projCount: $('#game-proj-count'), skillCount: $('#game-skill-count'),
    queue: $('#game-queue'), log: $('#game-log'), found: $('#game-found'),
    overlay: $('#game-overlay'), overlayKicker: $('#game-overlay-kicker'), overlayTitle: $('#game-overlay-title'), overlayText: $('#game-overlay-text'),
    results: $('#game-results'), start: $('#game-start'),
    phoneOpen: $('#game-phone-open'), phone: $('#game-phone'), phoneClose: $('#game-phone-close'), news: $('#game-news'),
    market: $('#game-market'), chart: $('#game-chart'), chartName: $('#chart-name'), chartPrice: $('#chart-price'), chartStats: $('#chart-stats'),
    promote: $('#game-promote'), upgradeOpen: $('#game-upgrade-open'), upgrades: $('#game-upgrades'), upgradeClose: $('#game-upgrade-close'), upgradeList: $('#game-upgrade-list'),
    pause: $('#game-pause'), close: $('#game-close'),
  };

  const rupiah = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID');
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  let s = null;
  let timer = null;
  let inView = false;
  let seq = 0;
  let toastTimer = null;

  function newGame() {
    const prices = {};
    const history = {};
    GOODS.forEach((g) => {
      prices[g.id] = g.base;
      let p = g.base;
      history[g.id] = Array.from({ length: 30 }, () => (p = clamp(p * (1 + rand(-0.07, 0.07)), g.base * 0.6, g.base * 1.5)));
      history[g.id].push(g.base);
    });
    return {
      day: 0, running: false, paused: false, elapsed: 0, sinceMove: 0, nextCustomer: 1,
      cash: START_CASH, rep: 3, energy: 100, xp: 0, level: 1, sold: 0, missed: 0,
      stock: Object.fromEntries(GOODS.map((g) => [g.id, 0])), cost: Object.fromEntries(GOODS.map((g) => [g.id, 0])),
      prices, history, customers: [], found: new Set(), owned: new Set(),
      news: null, promoteLeft: 0, selected: 'risol',
      today: { sales: 0, revenue: 0, trading: 0, missed: 0, startWorth: START_CASH },
    };
  }

  const unlocked = (g) => s.level >= g.unlock;
  const markup = () => (s.owned.has('display') ? 1.7 : 1.45);
  const queueSize = () => (s.owned.has('counter') ? 4 : 3);
  const netWorth = () => s.cash + GOODS.reduce((sum, g) => sum + s.stock[g.id] * s.prices[g.id], 0);

  /* ---------- Pieces of markup ---------- */
  function goodIcon(g, cls) {
    if (g.icon) return `<svg class="${cls}" aria-hidden="true"><use href="#${g.icon}"/></svg>`;
    return `<img class="${cls}" src="${g.img}" alt="" loading="lazy" />`;
  }

  // Re-render without losing keyboard focus on the button that had it.
  function keepFocus(container, attr, draw) {
    const active = document.activeElement;
    const key = active && container.contains(active) ? active.getAttribute(attr) : null;
    draw();
    if (key) {
      const again = container.querySelector(`[${attr}="${key}"]`);
      if (again) again.focus({ preventScroll: true });
    }
  }

  /* ---------- Rendering ---------- */
  function renderHud() {
    const minutes = 8 * 60 + (Math.min(s.elapsed, DAY_SECONDS) / DAY_SECONDS) * 13 * 60;
    els.day.textContent = `Day ${Math.max(1, s.day)}`;
    els.clock.textContent = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(Math.floor((minutes % 60) / 15) * 15).padStart(2, '0')}`;
    els.cash.textContent = rupiah(s.cash);
    els.worth.textContent = rupiah(netWorth());
    const stars = Math.round(s.rep);
    els.rep.textContent = '★'.repeat(stars) + '☆'.repeat(5 - stars);
    els.rep.setAttribute('aria-label', `${stars} of 5 stars`);
    els.energy.textContent = `${Math.round(s.energy)}%`;
    els.energyBar.style.width = `${s.energy}%`;
    els.level.textContent = String(s.level);
    const lo = LEVEL_XP[s.level - 1] ?? 0;
    const hi = LEVEL_XP[s.level] ?? lo + 40;
    els.xpBar.style.width = `${clamp(((s.xp - lo) / (hi - lo)) * 100, 0, 100)}%`;
    els.sold.textContent = `${s.sold} sold`;
    els.dayBar.style.width = `${clamp((s.elapsed / DAY_SECONDS) * 100, 0, 100)}%`;
    // Evening falls over the second half of the day.
    els.tint.style.opacity = String(clamp((s.elapsed / DAY_SECONDS - 0.55) * 1.2, 0, 0.45));
  }

  function renderStock() {
    const panel = (kind) => GOODS.filter((g) => g.kind === kind).map((g) => {
      const open = unlocked(g);
      const label = open
        ? `${g.name}: ${s.stock[g.id]} in stock, market ${rupiah(s.prices[g.id])}. Open in the trading app.`
        : `${g.name}: unlocks at level ${g.unlock}`;
      return `<button class="stock-item${s.stock[g.id] ? '' : ' is-empty'}${open ? '' : ' is-locked'}" type="button" data-stock="${g.id}" aria-label="${label}">
        ${goodIcon(g, 'stock-icon')}<span class="stock-count">${open ? s.stock[g.id] : 'Lv ' + g.unlock}</span><span class="stock-price">${open ? rupiah(s.prices[g.id]).replace('Rp ', '') : 'locked'}</span>
      </button>`;
    }).join('');
    keepFocus(els.stockProjects, 'data-stock', () => { els.stockProjects.innerHTML = panel('project'); });
    keepFocus(els.stockSkills, 'data-stock', () => { els.stockSkills.innerHTML = panel('skill'); });
    const count = (kind) => GOODS.filter((g) => g.kind === kind).reduce((n, g) => n + s.stock[g.id], 0);
    els.projCount.textContent = `${count('project')} in stock`;
    els.skillCount.textContent = `${count('skill')} in stock`;
  }

  function customerMarkup(c) {
    const g = byId[c.want];
    const has = s.stock[c.want] > 0 && s.energy >= 2;
    const waiting = c.state === 'waiting';
    const label = waiting
      ? `Customer wants ${g.name}. ${has ? 'Sell for ' + rupiah(s.prices[c.want] * markup()) : s.stock[c.want] ? 'Too tired to serve' : 'Out of stock'}`
      : 'Customer walking';
    return `<button class="walker${has && waiting ? ' can-serve' : ''}${waiting ? '' : ' is-walking'}${c.facing < 0 ? ' face-left' : ''}" type="button" data-customer="${c.id}"
      style="--x: ${c.x}%; --tone: ${c.tone}; --left: ${(c.patience / c.maxPatience).toFixed(3)}"
      aria-label="${label}" ${waiting ? '' : 'tabindex="-1"'}>
        ${waiting ? `<span class="bubble">${goodIcon(g, 'bubble-icon')}<span>${g.short}</span><i class="patience"><b></b></i></span>` : ''}
        <svg class="person" viewBox="0 0 12 20" shape-rendering="crispEdges" aria-hidden="true"><rect x="4" y="0" width="4" height="1" class="px-hair"/><rect x="3" y="1" width="6" height="1" class="px-hair"/><rect x="3" y="2" width="1" height="1" class="px-hair"/><rect x="4" y="2" width="4" height="1" class="px-skin"/><rect x="8" y="2" width="1" height="1" class="px-hair"/><rect x="3" y="3" width="1" height="1" class="px-skin"/><rect x="4" y="3" width="1" height="1" class="px-eye"/><rect x="5" y="3" width="2" height="1" class="px-skin"/><rect x="7" y="3" width="1" height="1" class="px-eye"/><rect x="8" y="3" width="1" height="1" class="px-skin"/><rect x="3" y="4" width="6" height="1" class="px-skin"/><rect x="4" y="5" width="4" height="1" class="px-skin"/><rect x="2" y="6" width="8" height="1" class="px-shirt"/><rect x="1" y="7" width="10" height="1" class="px-shirt"/><rect x="1" y="8" width="1" height="1" class="px-skin"/><rect x="2" y="8" width="8" height="1" class="px-shirt"/><rect x="10" y="8" width="1" height="1" class="px-skin"/><rect x="1" y="9" width="1" height="1" class="px-skin"/><rect x="2" y="9" width="8" height="1" class="px-shirt"/><rect x="10" y="9" width="1" height="1" class="px-skin"/><rect x="1" y="10" width="1" height="1" class="px-skin"/><rect x="2" y="10" width="8" height="1" class="px-shirt"/><rect x="10" y="10" width="1" height="1" class="px-skin"/><rect x="2" y="11" width="8" height="1" class="px-shirt"/><rect x="3" y="12" width="6" height="1" class="px-pants"/><g class="legs legs-a"><rect x="3" y="13" width="2" height="1" class="px-pants"/><rect x="7" y="13" width="2" height="1" class="px-pants"/><rect x="3" y="14" width="2" height="1" class="px-pants"/><rect x="7" y="14" width="2" height="1" class="px-pants"/><rect x="3" y="15" width="2" height="1" class="px-pants"/><rect x="7" y="15" width="2" height="1" class="px-pants"/><rect x="3" y="16" width="2" height="1" class="px-pants"/><rect x="7" y="16" width="2" height="1" class="px-pants"/><rect x="3" y="17" width="2" height="1" class="px-pants"/><rect x="7" y="17" width="2" height="1" class="px-pants"/><rect x="2" y="18" width="3" height="1" class="px-shoe"/><rect x="7" y="18" width="3" height="1" class="px-shoe"/></g><g class="legs legs-b"><rect x="3" y="13" width="2" height="1" class="px-pants"/><rect x="7" y="13" width="2" height="1" class="px-pants"/><rect x="2" y="14" width="2" height="1" class="px-pants"/><rect x="8" y="14" width="2" height="1" class="px-pants"/><rect x="2" y="15" width="2" height="1" class="px-pants"/><rect x="8" y="15" width="2" height="1" class="px-pants"/><rect x="1" y="16" width="2" height="1" class="px-pants"/><rect x="9" y="16" width="2" height="1" class="px-pants"/><rect x="1" y="17" width="2" height="1" class="px-pants"/><rect x="9" y="17" width="2" height="1" class="px-pants"/><rect x="0" y="18" width="3" height="1" class="px-shoe"/><rect x="9" y="18" width="3" height="1" class="px-shoe"/></g></svg>
      </button>`;
  }

  function renderQueue() {
    keepFocus(els.queue, 'data-customer', () => { els.queue.innerHTML = s.customers.map(customerMarkup).join(''); });
  }

  // Cheap per-tick update: move walkers and drain patience without re-rendering.
  function updateWalkers() {
    s.customers.forEach((c) => {
      const node = els.queue.querySelector(`[data-customer="${c.id}"]`);
      if (!node) return;
      node.style.setProperty('--x', `${c.x}%`);
      node.style.setProperty('--left', (c.patience / c.maxPatience).toFixed(3));
    });
  }

  function sparkPoints(values, w, h) {
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    // Stepped line, like an 8-bit chart: move across, then up or down.
    const pts = values.map((v, i) => [((i / (values.length - 1)) * w).toFixed(1), (h - 4 - ((v - min) / span) * (h - 8)).toFixed(1)]);
    return pts.flatMap(([x, y], i) => (i ? [`${x},${pts[i - 1][1]}`, `${x},${y}`] : [`${x},${y}`])).join(' ');
  }

  function renderMarket() {
    if (els.phone.hidden) return;
    const rows = GOODS.map((g) => {
      const hist = s.history[g.id];
      const now = s.prices[g.id];
      const prev = hist[hist.length - 2];
      const change = ((now - prev) / prev) * 100;
      const dir = change > 0.4 ? 'up' : change < -0.4 ? 'down' : 'flat';
      const open = unlocked(g);
      return `<button class="ticker${s.selected === g.id ? ' is-selected' : ''}" type="button" data-pick="${g.id}" data-dir="${dir}" ${open ? '' : 'disabled'} aria-pressed="${s.selected === g.id}">
        ${goodIcon(g, 'ticker-icon')}
        <span class="ticker-name"><strong>${g.short}</strong><span>${open ? `own ${s.stock[g.id]}` : `level ${g.unlock}`}</span></span>
        <svg class="ticker-spark" viewBox="0 0 54 20" preserveAspectRatio="none" aria-hidden="true"><polyline points="${sparkPoints(hist.slice(-14), 54, 20)}" /></svg>
        <span class="ticker-price"><strong>${rupiah(now).replace('Rp ', '')}</strong><span>${dir === 'up' ? '▲' : dir === 'down' ? '▼' : '•'} ${Math.abs(change).toFixed(1)}%</span></span>
      </button>`;
    }).join('');
    keepFocus(els.market, 'data-pick', () => { els.market.innerHTML = rows; });

    const g = byId[s.selected];
    const hist = s.history[g.id];
    const now = s.prices[g.id];
    const first = hist[0];
    const up = now >= first;
    els.chartName.textContent = g.name;
    els.chartPrice.textContent = `${rupiah(now)} · ${up ? '▲' : '▼'} ${Math.abs(((now - first) / first) * 100).toFixed(1)}%`;
    els.chartPrice.dataset.dir = up ? 'up' : 'down';
    const line = sparkPoints(hist, 300, 110);
    const startY = line.split(' ')[0].split(',')[1];
    els.chart.dataset.dir = up ? 'up' : 'down';
    els.chart.innerHTML = `<line class="chart-base" x1="0" x2="300" y1="${startY}" y2="${startY}" /><polygon class="chart-fill" points="0,110 ${line} 300,110" /><polyline class="chart-line" points="${line}" />`;
    const qty = s.stock[g.id];
    const avg = qty ? s.cost[g.id] / qty : 0;
    const pl = qty ? (now * (1 - SPREAD) - avg) * qty : 0;
    els.chartStats.innerHTML = `
      <span>Own <strong>${qty}</strong></span>
      <span>Avg cost <strong>${qty ? rupiah(avg) : '-'}</strong></span>
      <span>If sold now <strong class="${pl >= 0 ? 'is-up' : 'is-down'}">${qty ? (pl >= 0 ? '+' : '−') + rupiah(Math.abs(pl)) : '-'}</strong></span>
      <span>Customer pays <strong>${rupiah(now * markup())}</strong></span>`;
    els.phone.querySelectorAll('[data-trade]').forEach((b) => {
      const n = b.dataset.qty === 'all' ? qty : Number(b.dataset.qty);
      b.disabled = !s.running || s.paused || (b.dataset.trade === 'buy' ? s.cash < now : qty < 1 || n < 1);
    });
    els.news.textContent = s.news ? s.news.text : 'Market is calm. Prices move every couple of seconds.';
    els.news.dataset.dir = s.news ? (s.news.drift > 0 ? 'up' : 'down') : '';
  }

  function renderUpgrades() {
    if (els.upgrades.hidden) return;
    keepFocus(els.upgradeList, 'data-upgrade', () => {
      els.upgradeList.innerHTML = UPGRADES.map((u) => {
        const owned = s.owned.has(u.id);
        return `<div class="upgrade-row"><div><strong>${u.name}</strong><span>${u.text}</span></div>
          <button type="button" data-upgrade="${u.id}" ${owned || s.cash < u.cost || !s.running ? 'disabled' : ''}>${owned ? 'Owned' : rupiah(u.cost)}</button></div>`;
      }).join('');
    });
  }

  function renderFound() {
    els.found.innerHTML = GOODS.map((g) => {
      const got = s.found.has(g.id);
      return `<button class="found-chip${got ? ' is-found' : ''}" type="button" data-open-good="${g.id}" ${got ? '' : 'disabled'} aria-label="${got ? 'Open ' + g.name : 'Not sold yet'}">${goodIcon(g, 'found-icon')}<span>${got ? g.short : '?'}</span></button>`;
    }).join('');
  }

  function renderTools() {
    const live = s.running && !s.paused;
    els.phoneOpen.disabled = !s.running;
    els.upgradeOpen.disabled = !s.running;
    els.pause.disabled = !s.running;
    els.close.disabled = !s.running;
    els.promote.disabled = !live || s.promoteLeft > 0 || s.cash < 30000 || s.energy < 20;
    els.promote.classList.toggle('is-active', s.promoteLeft > 0);
  }

  function renderAll() { renderHud(); renderStock(); renderQueue(); renderMarket(); renderUpgrades(); renderFound(); renderTools(); }

  function toast(text) {
    els.log.textContent = text;
    els.log.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => els.log.classList.remove('is-visible'), 4000);
  }

  function keeperSays(text) { els.keeper.textContent = text; }

  /* ---------- Market ---------- */
  function moveMarket() {
    if (s.news) {
      s.news.left -= 1;
      if (s.news.left <= 0) s.news = null;
    } else if (Math.random() < 0.12) {
      const g = pick(GOODS.filter(unlocked));
      const [text, drift, demand] = pick(NEWS)(g);
      s.news = { id: g.id, text, drift, demand, left: 7 };
      toast(`News: ${text}`);
    }
    GOODS.forEach((g) => {
      const now = s.prices[g.id];
      const pull = ((g.base - now) / g.base) * 0.18;
      const push = s.news && s.news.id === g.id ? s.news.drift : 0;
      const next = clamp(now * (1 + pull + push + rand(-0.075, 0.075)), g.base * 0.5, g.base * 1.8);
      s.prices[g.id] = Math.round(next / 500) * 500;
      s.history[g.id].push(s.prices[g.id]);
      if (s.history[g.id].length > 40) s.history[g.id].shift();
    });
  }

  function trade(side, qtyAttr) {
    if (!s.running || s.paused) return;
    const g = byId[s.selected];
    const price = s.prices[g.id];
    if (side === 'buy') {
      const n = Math.min(Number(qtyAttr), Math.floor(s.cash / price));
      if (n < 1) { toast(`Not enough cash for ${g.short}.`); return; }
      s.cash -= price * n;
      s.stock[g.id] += n;
      s.cost[g.id] += price * n;
      toast(`Bought ${n} ${g.short} at ${rupiah(price)}.`);
    } else {
      const have = s.stock[g.id];
      const n = qtyAttr === 'all' ? have : Math.min(Number(qtyAttr), have);
      if (n < 1) return;
      const avg = s.cost[g.id] / have;
      const got = price * (1 - SPREAD) * n;
      const gain = got - avg * n;
      s.cash += got;
      s.stock[g.id] -= n;
      s.cost[g.id] = s.stock[g.id] ? s.cost[g.id] - avg * n : 0;
      s.today.trading += gain;
      toast(`Sold ${n} ${g.short} to the market for ${rupiah(got)} (${gain >= 0 ? 'profit' : 'loss'} ${rupiah(Math.abs(gain))}).`);
    }
    renderAll();
  }

  /* ---------- Customers ---------- */
  function freeSpot() {
    const taken = s.customers.filter((c) => c.state !== 'leaving').map((c) => c.spot);
    for (let i = 0; i < queueSize(); i += 1) if (!taken.includes(i)) return i;
    return -1;
  }

  function spawnCustomer() {
    const spot = freeSpot();
    if (spot < 0) return;
    const open = GOODS.filter(unlocked);
    let want;
    if (s.news && s.news.demand > 1 && Math.random() < 0.45) want = s.news.id;
    else {
      const wantsProject = Math.random() < 0.2 + s.rep * 0.06;
      const pool = open.filter((g) => g.kind === (wantsProject ? 'project' : 'skill'));
      want = pick(pool.length ? pool : open).id;
    }
    const fromLeft = Math.random() < 0.5;
    const patience = rand(14, 19) * (s.owned.has('service') ? 1.4 : 1);
    s.customers.push({
      id: ++seq, want, spot, state: 'walking', x: fromLeft ? -6 : 106, target: QUEUE_X[spot], facing: fromLeft ? 1 : -1,
      patience, maxPatience: patience, tone: pick(['var(--accent)', 'var(--warm)', 'var(--muted)', 'var(--text)', 'var(--subtle)']),
    });
    renderQueue();
  }

  function arrive(c) {
    c.state = 'waiting';
    c.x = c.target;
    renderQueue();
    keeperSays(`Someone wants ${byId[c.want].short}.`);
  }

  function leave(c) {
    c.state = 'leaving';
    c.facing = c.x < 50 ? -1 : 1;
    c.target = c.facing < 0 ? -8 : 108;
    if (!s.customers.some((x) => x.state === 'waiting')) keeperSays('Waiting for buyers…');
    renderQueue();
  }

  function serve(id) {
    const c = s.customers.find((x) => x.id === id);
    if (!c || c.state !== 'waiting' || !s.running || s.paused) return;
    const g = byId[c.want];
    if (s.stock[c.want] < 1) {
      toast(`${g.short} is out of stock. Open the trading app and buy some before this customer leaves.`);
      return;
    }
    if (s.energy < 2) { toast('Too tired to serve. Close for the day to rest.'); return; }
    const price = s.prices[c.want] * markup();
    const avg = s.cost[c.want] / s.stock[c.want];
    s.stock[c.want] -= 1;
    s.cost[c.want] = s.stock[c.want] ? s.cost[c.want] - avg : 0;
    s.cash += price;
    s.energy = Math.max(0, s.energy - 2);
    s.sold += 1;
    s.today.sales += 1;
    s.today.revenue += price;
    s.rep = Math.min(5, s.rep + 0.2);
    const firstTime = !s.found.has(g.id);
    s.found.add(g.id);
    keeperSays(`Sold ${g.short}, profit ${rupiah(price - avg)}.`);
    toast(firstTime ? `New work found: ${g.name}. Click it under Works found to see the real thing.` : `Sold ${g.name} for ${rupiah(price)}.`);
    gainXp(g.kind === 'project' ? 3 : 1);
    leave(c);
    if (s.energy < 2) { keeperSays('Out of energy. Close for the day to rest.'); toast('You are out of energy. Close for the day to rest and start a new day.'); }
    renderAll();
  }

  function gainXp(n) {
    s.xp += n;
    while (LEVEL_XP[s.level] !== undefined && s.xp >= LEVEL_XP[s.level]) {
      s.level += 1;
      const fresh = GOODS.filter((g) => g.unlock === s.level).map((g) => g.short);
      toast(`Level ${s.level}!${fresh.length ? ` ${fresh.join(' and ')} unlocked in the trading app.` : ' Customers come more often.'}`);
    }
  }

  /* ---------- Loop ---------- */
  function tick() {
    if (!s.running || s.paused || !inView || document.hidden) return;
    const dt = TICK_MS / 1000;
    s.elapsed += dt;
    s.sinceMove += TICK_MS;
    if (s.promoteLeft > 0) s.promoteLeft = Math.max(0, s.promoteLeft - dt);

    if (s.sinceMove >= PRICE_EVERY) {
      s.sinceMove = 0;
      moveMarket();
      renderStock();
      renderMarket();
    }

    s.nextCustomer -= dt * (s.promoteLeft > 0 ? 2 : 1);
    if (s.nextCustomer <= 0 && s.elapsed < DAY_SECONDS - 8) {
      spawnCustomer();
      s.nextCustomer = Math.max(1.6, rand(3.2, 5.5) - s.rep * 0.25 - s.level * 0.2);
    }

    const speed = reduceMotion ? 1000 : 28;   // % of scene width per second
    let removed = false;
    s.customers.forEach((c) => {
      if (c.state === 'walking' || c.state === 'leaving') {
        const step = speed * dt * Math.sign(c.target - c.x);
        if (Math.abs(c.target - c.x) <= Math.abs(step)) {
          c.x = c.target;
          if (c.state === 'walking') arrive(c);
          else c.gone = true;
        } else c.x += step;
      } else if (c.state === 'waiting') {
        c.patience -= dt;
        if (c.patience <= 0) {
          s.missed += 1;
          s.today.missed += 1;
          s.rep = Math.max(0, s.rep - 0.45);
          const g = byId[c.want];
          toast(s.stock[c.want]
            ? `A customer gave up waiting for ${g.short}. Click customers to serve them.`
            : `${g.short} was sold out, so the customer went home. Restock in the trading app.`);
          leave(c);
        }
      }
    });
    if (s.customers.some((c) => c.gone)) {
      s.customers = s.customers.filter((c) => !c.gone);
      removed = true;
    }
    if (removed) renderQueue(); else updateWalkers();
    renderHud();
    renderTools();
    if (s.elapsed >= DAY_SECONDS) endDay();
  }

  function startDay() {
    if (game.dataset.state === 'idle') s = newGame();
    s.day += 1;
    s.elapsed = 0;
    s.sinceMove = 0;
    s.energy = 100;
    s.customers = [];
    s.promoteLeft = 0;
    s.nextCustomer = s.day === 1 ? 5 : 1.5;
    s.today = { sales: 0, revenue: 0, trading: 0, missed: 0, startWorth: netWorth() };
    s.running = true;
    s.paused = false;
    game.dataset.state = 'running';
    els.overlay.hidden = true;
    els.pause.innerHTML = '<span class="tool-icon" aria-hidden="true">Ⅱ</span>Pause';
    els.pause.setAttribute('aria-pressed', 'false');
    keeperSays('Waiting for buyers…');
    toast(s.day === 1 ? 'The stall is open. Buy some stock in the trading app first.' : `Day ${s.day}. Your stock and cash carry over.`);
    window.clearInterval(timer);
    timer = window.setInterval(tick, TICK_MS);
    if (s.day === 1) setPhone(true);
    renderAll();
  }

  function endDay() {
    s.running = false;
    window.clearInterval(timer);
    game.dataset.state = 'done';
    setPhone(false);
    setUpgrades(false);
    const change = netWorth() - s.today.startWorth;
    els.overlayKicker.textContent = `End of day ${s.day}`;
    els.overlayTitle.textContent = change >= 0 ? `Net worth up ${rupiah(change)}.` : `Net worth down ${rupiah(-change)}.`;
    els.overlayText.textContent = `${s.today.sales} sold to customers for ${rupiah(s.today.revenue)}, ${s.today.trading >= 0 ? 'trading profit' : 'trading loss'} ${rupiah(Math.abs(s.today.trading))}, ${s.today.missed} customers missed. ${s.found.size} of ${GOODS.length} works found.`;
    els.results.hidden = s.found.size === 0;
    els.results.innerHTML = [...s.found].map((id) => `<button type="button" class="result-chip" data-open-good="${id}">${goodIcon(byId[id], 'found-icon')}<span>See ${byId[id].name}</span></button>`).join('');
    els.start.innerHTML = `Open day ${s.day + 1} <span>→</span>`;
    els.overlay.hidden = false;
    s.customers = [];
    renderAll();
  }

  function setPaused(paused) {
    if (!s.running) return;
    s.paused = paused;
    game.dataset.state = paused ? 'paused' : 'running';
    els.pause.innerHTML = `<span class="tool-icon" aria-hidden="true">${paused ? '▶' : 'Ⅱ'}</span>${paused ? 'Resume' : 'Pause'}`;
    els.pause.setAttribute('aria-pressed', String(paused));
    renderAll();
  }

  function setPhone(open) {
    els.phone.hidden = !open;
    els.phoneOpen.setAttribute('aria-expanded', String(open));
    if (open) { setUpgrades(false); renderMarket(); }
  }

  function setUpgrades(open) {
    els.upgrades.hidden = !open;
    els.upgradeOpen.setAttribute('aria-expanded', String(open));
    if (open) { setPhone(false); renderUpgrades(); }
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
  els.close.addEventListener('click', () => { if (s.running) endDay(); });
  els.phoneOpen.addEventListener('click', () => setPhone(els.phone.hidden));
  els.phoneClose.addEventListener('click', () => { setPhone(false); els.phoneOpen.focus(); });
  els.upgradeOpen.addEventListener('click', () => setUpgrades(els.upgrades.hidden));
  els.upgradeClose.addEventListener('click', () => { setUpgrades(false); els.upgradeOpen.focus(); });
  els.promote.addEventListener('click', () => {
    if (els.promote.disabled) return;
    s.cash -= 30000;
    s.energy -= 20;
    s.promoteLeft = 20;
    toast('Promotion running. Twice as many customers for 20 seconds.');
    renderAll();
  });

  game.addEventListener('click', (event) => {
    const t = event.target;
    if (!(t instanceof Element)) return;
    const tradeBtn = t.closest('[data-trade]');
    if (tradeBtn) { trade(tradeBtn.dataset.trade, tradeBtn.dataset.qty); return; }
    const pickBtn = t.closest('[data-pick]');
    if (pickBtn) { s.selected = pickBtn.dataset.pick; renderMarket(); return; }
    const stockBtn = t.closest('[data-stock]');
    if (stockBtn) {
      const g = byId[stockBtn.dataset.stock];
      if (!s.running) { if (s.found.has(g.id)) openGood(g.id); return; }
      if (unlocked(g)) { s.selected = g.id; setPhone(true); }
      else toast(`${g.name} unlocks at level ${g.unlock}. Sell more to level up.`);
      return;
    }
    const upBtn = t.closest('[data-upgrade]');
    if (upBtn) {
      const u = UPGRADES.find((x) => x.id === upBtn.dataset.upgrade);
      if (u && !s.owned.has(u.id) && s.cash >= u.cost) { s.cash -= u.cost; s.owned.add(u.id); toast(`${u.name} installed.`); renderAll(); }
      return;
    }
    const customer = t.closest('[data-customer]');
    if (customer) { serve(Number(customer.dataset.customer)); return; }
    const good = t.closest('[data-open-good]');
    if (good) openGood(good.dataset.openGood);
  });

  game.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!els.phone.hidden) { setPhone(false); els.phoneOpen.focus(); }
    else if (!els.upgrades.hidden) { setUpgrades(false); els.upgradeOpen.focus(); }
  });

  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver((entries) => { inView = entries[0].isIntersecting; }, { threshold: 0.15 });
    watch.observe(game);
  } else {
    inView = true;
  }

  s = newGame();
  renderAll();
})();
