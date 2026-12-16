/* ------------------------------------------------------------------
   Moving between Home and Profile without reloading the page, so the
   background music keeps playing.

   Links to index.html or profile.html (navbar, buttons, the brand) are
   caught: the other page is fetched, its content is swapped in, and the
   page scripts run again for it. The music player, its audio and the
   Welcome screen stay as they are. Back and Forward work as usual.
   If anything goes wrong, the link simply opens the normal way.

   To let the page scripts run again cleanly, this file keeps a note of
   the window/document listeners, observers and timers each page sets up,
   and removes them before the next page starts. Anything set up inside
   SiteNav.persist() (the music player) is kept for the whole visit.
   ------------------------------------------------------------------ */
(() => {
  const PAGES = new Set(['', 'index.html', 'profile.html']);
  const KEEP = ['intro', 'music-dock', 'music-pill'];   // these nodes live through every page swap
  const SKIP_SCRIPTS = /(^|\/)(nav|music)\.js(\?|$)/;

  let gen = 1;              // the page that is showing now
  let persisting = 0;       // > 0 while code that lives for the whole visit is setting up
  const owner = () => (persisting ? 0 : gen);
  const alive = (g) => g === 0 || g === gen;

  /* ---------- Keep a note of what each page sets up ---------- */
  const listeners = [];     // { target, type, fn, options, g }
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
    target.__siteNavRemove = remove;
  }

  const observers = [];     // { observer, g }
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

  const timers = new Map(); // id -> { kind, g }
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
  };
  wrapTimer('setTimeout', 'clearTimeout', 'timeout');
  wrapTimer('setInterval', 'clearInterval', 'interval');
  if (typeof window.requestAnimationFrame === 'function') wrapTimer('requestAnimationFrame', 'cancelAnimationFrame', 'frame');

  function teardown() {
    const old = gen;
    gen += 1;               // from here on, callbacks of the old page do nothing
    for (let i = listeners.length - 1; i >= 0; i -= 1) {
      const l = listeners[i];
      if (l.g !== old) continue;
      l.target.__siteNavRemove(l.type, l.fn, l.options);
      listeners.splice(i, 1);
    }
    for (let i = observers.length - 1; i >= 0; i -= 1) {
      if (observers[i].g !== old) continue;
      try { observers[i].observer.disconnect(); } catch { /* ignore */ }
      observers.splice(i, 1);
    }
    timers.forEach((t, id) => { if (t.g === old) { t.clear(id); timers.delete(id); } });
  }

  /* ---------- Which links count ---------- */
  const baseDir = (path) => path.slice(0, path.lastIndexOf('/') + 1);
  const pageOf = (url) => url.pathname.slice(url.pathname.lastIndexOf('/') + 1) || 'index.html';
  function isSitePage(url) {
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
  const pageUrl = (url) => { const u = new URL(url.href); u.hash = ''; u.search = ''; return u.href; };

  /* ---------- Swap ---------- */
  let busy = false;
  async function go(url, { push, y }) {
    if (busy) return;
    busy = true;
    let html;
    let doc;
    let scripts;
    try {
      html = await getText(pageUrl(url));
      doc = new DOMParser().parseFromString(html, 'text/html');
      scripts = [...doc.querySelectorAll('script[src]')]
        .map((s) => new URL(s.getAttribute('src'), url).href)
        .filter((src) => !SKIP_SCRIPTS.test(new URL(src).pathname));
      // Load the page code before touching anything, so a failure leaves this page as it is
      scripts = await Promise.all(scripts.map((src) => getText(src).then((code) => ({ src, code }))));
      if (!doc.body || !doc.getElementById('music-dock')) throw new Error('not a page of this site');
    } catch {
      busy = false;
      location.href = url.href;   // open it the normal way
      return;
    }

    if (push) {
      try { history.replaceState({ ...(history.state || {}), siteNav: true, y: window.scrollY }, ''); } catch { /* ignore */ }
      history.pushState({ siteNav: true, y: 0 }, '', url.href);
    }

    teardown();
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
    shown = pageOf(url);

    window.scrollTo(0, 0);
    for (const { src, code } of scripts) {
      try { new Function(code)(); } catch (error) { console.error('[site-nav]', src, error); }  // eslint-disable-line no-new-func
    }

    // Land where the visitor expects: the section in the link, or where they were before
    const jump = (top) => window.scrollTo({ top, left: 0, behavior: 'instant' });
    const target = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (typeof y === 'number') jump(y);
    else if (target) jump(target.getBoundingClientRect().top + window.scrollY - 80);
    else jump(0);

    const main = document.querySelector('main');
    if (main) { main.setAttribute('tabindex', '-1'); main.focus({ preventScroll: true }); }
    window.dispatchEvent(new Event('site:navigated'));
    busy = false;
  }

  /* ---------- Listen for the visitor ---------- */
  persisting += 1;
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest('a[href]');
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
    if (document.documentElement.classList.contains('show-intro')) return;
    let url;
    try { url = new URL(link.href, location.href); } catch { return; }
    if (!isSitePage(url)) return;
    if (pageOf(url) === shown) {
      // Same page under another address (the site root vs index.html): stay put, just move to the section
      if (url.pathname === location.pathname) return;   // the browser handles #section links
      event.preventDefault();
      history.pushState(history.state, '', url.href);
      const target = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    event.preventDefault();
    go(url, { push: true });
  });
  window.addEventListener('popstate', (event) => {
    const url = new URL(location.href);
    if (pageOf(url) === shown) return;
    const y = event.state && typeof event.state.y === 'number' ? event.state.y : undefined;
    go(url, { push: false, y });
  });
  persisting -= 1;

  // Have the other page ready so the switch is instant
  const warm = () => {
    const other = shown === 'profile.html' ? 'index.html' : 'profile.html';
    getText(new URL(other, location.href).href).catch(() => {});
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(warm, { timeout: 4000 }); else setTimeout(warm, 2500);

  window.SiteNav = {
    persist(fn) { persisting += 1; try { return fn(); } finally { persisting -= 1; } },
  };
})();
