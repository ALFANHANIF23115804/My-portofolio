/* ==================================================================
   DARKNESS SPA NAVIGATION (realm-nav.js)
   Moves seamlessly between realm.html and realm-profile.html without
   reloading the browser, keeping Eclipse Nocturne audio, SFX, and
   #dark-audio-dock playing nonstop across every click and route.
   ================================================================== */
(() => {
  const PAGES = new Set(['', 'index.html', 'realm-profile.html']);
  const KEEP = ['dark-audio-dock', 'dark-audio-pill'];
  const SKIP_SCRIPTS = /(^|\/)(realm-nav|realm-audio|telemetry)\.js(\?|$)/;

  let gen = 1;
  let persisting = 0;
  const owner = () => (persisting ? 0 : gen);
  const alive = (g) => g === 0 || g === gen;

  /* ---------- Track per-page listeners, observers, timers & cleanups ---------- */
  const listeners = [];
  for (const target of [window, document]) {
    const add = target.addEventListener.bind(target);
    const remove = target.removeEventListener.bind(target);
    target.addEventListener = function (type, fn, options) {
      if (fn) listeners.push({ target, type, fn, options, g: owner() });
      return add(type, fn, options);
    };
    target.removeEventListener = function (type, fn, options) {
      const i = listeners.findIndex((l) => l.target === target && l.type === type && l.fn === fn);
      if (i > -1) listeners.splice(i, 1);
      return remove(type, fn, options);
    };
    target.__realmNavRemove = remove;
  }

  const observers = [];
  ['IntersectionObserver', 'MutationObserver', 'ResizeObserver'].forEach((name) => {
    const Original = window[name];
    if (typeof Original !== 'function') return;
    const Tracked = class extends Original {
      constructor(callback, options) {
        const g = owner();
        super((...args) => { if (alive(g)) callback(...args); }, options);
        observers.push({ observer: this, g });
      }
    };
    window[name] = Tracked;
  });

  const timers = new Map();
  const wrapTimer = (setName, clearName, kind) => {
    const set = window[setName].bind(window);
    const clear = window[clearName].bind(window);
    window[setName] = function (fn, ...rest) {
      if (typeof fn !== 'function') return set(fn, ...rest);
      const g = owner();
      let id;
      id = set((...args) => {
        if (kind !== 'interval') timers.delete(id);
        if (alive(g)) fn(...args);
      }, ...rest);
      timers.set(id, { clear, g });
      return id;
    };
    window[clearName] = function (id) {
      timers.delete(id);
      return clear(id);
    };
  };
  wrapTimer('setTimeout', 'clearTimeout', 'timeout');
  wrapTimer('setInterval', 'clearInterval', 'interval');
  if (typeof window.requestAnimationFrame === 'function') wrapTimer('requestAnimationFrame', 'cancelAnimationFrame', 'frame');

  const teardowns = [];
  function teardown() {
    const old = gen;
    gen += 1;
    while (teardowns.length) {
      const fn = teardowns.pop();
      try { fn(); } catch { /* ignore */ }
    }
    for (let i = listeners.length - 1; i >= 0; i -= 1) {
      const l = listeners[i];
      if (l.g !== old) continue;
      l.target.__realmNavRemove(l.type, l.fn, l.options);
      listeners.splice(i, 1);
    }
    for (let i = observers.length - 1; i >= 0; i -= 1) {
      if (observers[i].g !== old) continue;
      try { observers[i].observer.disconnect(); } catch { /* ignore */ }
      observers.splice(i, 1);
    }
    timers.forEach((t, id) => { if (t.g === old) { t.clear(id); timers.delete(id); } });
  }

  /* ---------- Route matching & HTML/script cache ---------- */
  const baseDir = (path) => path.slice(0, path.lastIndexOf('/') + 1);
  const pageOf = (url) => url.pathname.slice(url.pathname.lastIndexOf('/') + 1) || 'index.html';
  function isDarknessPage(url) {
    if (url.origin !== location.origin) return false;
    if (baseDir(url.pathname) !== baseDir(location.pathname)) return false;
    return PAGES.has(url.pathname.slice(url.pathname.lastIndexOf('/') + 1));
  }
  let shown = pageOf(location);

  const cache = new Map();
  const getText = (href) => {
    if (!cache.has(href)) {
      cache.set(href, fetch(href, { credentials: 'same-origin' }).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.text();
      }).catch((error) => { cache.delete(href); throw error; }));
    }
    return cache.get(href);
  };
  const pageUrl = (url) => {
    const u = new URL(url.href);
    u.hash = '';
    u.search = '';
    if (u.pathname.endsWith('/')) u.pathname += 'index.html';
    return u.href;
  };

  /* ---------- Seamless DOM swap ---------- */
  let busy = false;
  async function go(url, { push = true, y, skipGate } = {}) {
    if (busy) return;
    busy = true;
    const targetPage = pageOf(url);
    const shouldSkipGate = targetPage === 'realm-profile.html'
      ? true
      : (typeof skipGate === 'boolean' ? skipGate : (url.searchParams.get('skip') === '1' || !!url.hash));

    let html;
    let doc;
    let scripts;
    try {
      html = await getText(pageUrl(url));
      doc = new DOMParser().parseFromString(html, 'text/html');
      scripts = [...doc.querySelectorAll('script[src]')]
        .map((s) => new URL(s.getAttribute('src'), url).href)
        .filter((src) => !SKIP_SCRIPTS.test(new URL(src).pathname));
      scripts = await Promise.all(scripts.map((src) => getText(src).then((code) => ({ src, code }))));
      if (!doc.body || !doc.getElementById('dark-audio-dock')) throw new Error('not a darkness page');
    } catch {
      busy = false;
      location.href = url.href;
      return;
    }

    if (push) {
      try {
        history.replaceState({ ...(history.state || {}), realmNav: true, skipGate: true, y: window.scrollY }, '');
      } catch { /* ignore */ }
      history.pushState({ realmNav: true, skipGate: shouldSkipGate, y: 0 }, '', url.href);
    }

    teardown();

    // Update <html> gate attributes BEFORE swapping body & executing page scripts
    const root = document.documentElement;
    if (shouldSkipGate) {
      root.dataset.skipGate = '1';
      root.classList.remove('is-locked');
    } else {
      root.removeAttribute('data-skip-gate');
      root.classList.add('is-locked');
    }

    const kept = Object.fromEntries(KEEP.map((id) => [id, document.getElementById(id)]));
    const nodes = [...doc.body.childNodes]
      .filter((n) => !(n.nodeType === 1 && n.tagName === 'SCRIPT'))
      .map((n) => document.importNode(n, true));
    const holder = document.createDocumentFragment();
    nodes.forEach((n) => holder.appendChild(n));
    KEEP.forEach((id) => {
      const fresh = holder.getElementById ? holder.getElementById(id) : holder.querySelector(`#${id}`);
      if (fresh && kept[id]) fresh.replaceWith(kept[id]);
      else if (kept[id]) holder.appendChild(kept[id]);
    });

    document.body.className = doc.body.className;
    document.body.removeAttribute('style');
    document.body.replaceChildren(holder);
    document.title = doc.title;
    const desc = doc.querySelector('meta[name="description"]');
    const here = document.querySelector('meta[name="description"]');
    if (desc && here) here.setAttribute('content', desc.getAttribute('content'));
    shown = targetPage;

    window.scrollTo(0, 0);
    for (const { src, code } of scripts) {
      try { new Function(code)(); } catch (error) { console.error('[realm-nav]', src, error); } // eslint-disable-line no-new-func
    }

    const jump = (top) => window.scrollTo({ top, left: 0, behavior: 'instant' });
    const target = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (typeof y === 'number') jump(y);
    else if (target) jump(target.getBoundingClientRect().top + window.scrollY - 68);
    else jump(0);

    const main = document.querySelector('main');
    if (main) { main.setAttribute('tabindex', '-1'); main.focus({ preventScroll: true }); }
    window.dispatchEvent(new Event('realm:navigated'));
    busy = false;
  }

  /* ---------- Persistent navigation listeners ---------- */
  persisting += 1;
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest('a[href]');
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
    if (link.hasAttribute('data-cv')) return;
    if (document.documentElement.classList.contains('is-locked')) return;

    let url;
    try { url = new URL(link.href, location.href); } catch { return; }
    if (!isDarknessPage(url)) return;

    const targetPage = pageOf(url);
    if (targetPage === shown) {
      // Same page: if navigating to index.html without skip/hash (opening gate), let openGate handle it
      if (targetPage === 'index.html' && url.searchParams.get('skip') !== '1' && !url.hash) {
        if (typeof window.__openDarkGate === 'function') {
          event.preventDefault();
          window.__openDarkGate();
          return;
        }
      }
      if (url.pathname === location.pathname && url.hash) return;
      event.preventDefault();
      if (url.hash) {
        history.pushState(history.state, '', url.href);
        const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    event.preventDefault();
    go(url, { push: true });
  });

  window.addEventListener('popstate', (event) => {
    const url = new URL(location.href);
    if (!isDarknessPage(url)) return;
    if (pageOf(url) === shown) return;
    const st = event.state || {};
    const y = typeof st.y === 'number' ? st.y : undefined;
    const skipGate = typeof st.skipGate === 'boolean' ? st.skipGate : true;
    go(url, { push: false, y, skipGate });
  });
  persisting -= 1;

  // Pre-warm the sibling Darkness page in idle time for instant swaps
  const warm = () => {
    const other = shown === 'realm-profile.html' ? 'index.html' : 'realm-profile.html';
    getText(new URL(other, location.href).href).catch(() => {});
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(warm, { timeout: 3500 }); else setTimeout(warm, 2000);

  window.RealmNav = {
    persist(fn) { persisting += 1; try { return fn(); } finally { persisting -= 1; } },
    onTeardown(fn) { if (typeof fn === 'function') teardowns.push(fn); },
    navigate(href, opts = {}) {
      let url;
      try { url = new URL(href, location.href); } catch { location.href = href; return; }
      if (isDarknessPage(url)) go(url, { push: true, ...opts });
      else location.href = url.href;
    },
  };
})();
