/* Gift Wrap Mode: hides holiday orders behind gift boxes on Amazon order pages.
 *
 * Fails closed: wrap.css hides product photos and names on these pages from the
 * first paint, and this script either wraps each item or marks it open.
 */
(function () {
  'use strict';

  const S = globalThis.GiftWrapSettings;
  const HOLD_MS = 700;
  const OPEN_MS = 800;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const root = document.documentElement;
  const store = (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local)
    ? chrome.storage.local
    : null;

  const PAPERS = [
    { box: '#C62828', ribbon: '#F2C14E', knot: '#C9972A' },
    { box: '#2E7D32', ribbon: '#E53935', knot: '#A61F1C' },
    { box: '#1E3A5F', ribbon: '#DDE3EA', knot: '#A9B4C2' },
    { box: '#E0A526', ribbon: '#9E1B1B', knot: '#6E1010' },
    { box: '#6A1B9A', ribbon: '#F48FB1', knot: '#C9628A' },
    { box: '#00796B', ribbon: '#FFF3E0', knot: '#E0C9A6' },
  ];

  let state = { ready: false, active: false, since: null };
  let seq = 0;

  // ---------------------------------------------------------------- dates

  const DATE_RE = /([A-Z][a-z]+)\s+(\d{1,2}),\s+(\d{4})/;

  function parseDate(text) {
    const m = DATE_RE.exec(text || '');
    if (!m) return null;
    const d = new Date(`${m[1]} ${m[2]}, ${m[3]}`);
    if (isNaN(d)) return null;
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function orderCardDate(card) {
    if (!card) return null;
    for (const li of card.querySelectorAll('.order-header__header-list-item')) {
      if (/order placed/i.test(li.textContent)) return parseDate(li.textContent);
    }
    const header = card.querySelector('.order-header');
    return parseDate(header && header.textContent);
  }

  // ------------------------------------------------------------- adapters
  // One adapter per page layout. Each finds item rows and, inside a row,
  // the photo container, the title container and anything else that names it.

  const ADAPTERS = [
    { // Your Orders list (all tabs and order search results)
      items: () => document.querySelectorAll('.order-card .item-box'),
      image: (el) => el.querySelector('.product-image'),
      title: (el) => el.querySelector('.yohtmlc-product-title'),
      extras: () => [],
      date: (el) => orderCardDate(el.closest('.order-card')),
    },
    { // Order details
      items: () => Array.from(
        document.querySelectorAll('[data-component="itemImage"]'),
        (n) => n.closest('.a-fixed-left-grid') || n.parentElement
      ),
      image: (el) => el.querySelector('[data-component="itemImage"]'),
      title: (el) => el.querySelector('[data-component="itemTitle"]'),
      extras: (el) => [el.querySelector('[data-component="orderedMerchant"]')],
      date: () => {
        const n = document.querySelector('[data-component="orderDate"]');
        return parseDate(n && n.textContent);
      },
    },
    { // Track package (photo only, no order date on the page)
      items: () => document.querySelectorAll('#promise-card-asin-image-carousel li.a-carousel-card'),
      image: (el) => el,
      title: () => null,
      extras: () => [],
      date: () => null,
    },
  ];

  const adapterOf = new WeakMap();

  function shouldWrap(item, ad) {
    if (!state.active) return false;
    const d = ad.date(item);
    return d === null || d >= state.since; // unknown date: keep it wrapped
  }

  // ------------------------------------------------------------- building

  function svg(tag, attrs, ...kids) {
    const n = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
    n.append(...kids);
    return n;
  }

  function paperFor(item) {
    const a = item.querySelector('a[href*="/dp/"], a[href*="/gp/product/"]');
    const m = a && /\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i.exec(a.getAttribute('href') || '');
    const key = m ? m[1] : String(seq);
    let h = 0;
    for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return PAPERS[h % PAPERS.length];
  }

  function giftSVG(p, id) {
    const pat = `gw-dots-${id}`;
    const dots = svg('pattern', { id: pat, width: 12, height: 12, patternUnits: 'userSpaceOnUse' },
      svg('circle', { cx: 3, cy: 3, r: 1.6, fill: '#fff', 'fill-opacity': 0.22 }),
      svg('circle', { cx: 9, cy: 9, r: 1.6, fill: '#fff', 'fill-opacity': 0.22 }));

    const body = svg('g', { class: 'gw-body' },
      svg('rect', { x: 18, y: 50, width: 84, height: 56, rx: 5, fill: p.box }),
      svg('rect', { x: 18, y: 50, width: 84, height: 56, rx: 5, fill: `url(#${pat})` }),
      svg('rect', { x: 18, y: 50, width: 84, height: 8, fill: '#000', 'fill-opacity': 0.14 }),
      svg('rect', { x: 18, y: 72, width: 84, height: 12, fill: p.ribbon }),
      svg('rect', { x: 53, y: 50, width: 14, height: 56, fill: p.ribbon }));

    const lid = svg('g', { class: 'gw-lid' },
      svg('rect', { x: 12, y: 36, width: 96, height: 18, rx: 4, fill: p.box }),
      svg('rect', { x: 12, y: 36, width: 96, height: 18, rx: 4, fill: `url(#${pat})` }),
      svg('rect', { x: 12, y: 36, width: 96, height: 4, rx: 2, fill: '#fff', 'fill-opacity': 0.18 }),
      svg('rect', { x: 53, y: 36, width: 14, height: 18, fill: p.ribbon }),
      svg('path', { d: 'M57 37 L48 52 L53 51 L55 56 L60 39 Z', fill: p.ribbon }),
      svg('path', { d: 'M63 37 L72 52 L67 51 L65 56 L60 39 Z', fill: p.ribbon }),
      svg('path', { d: 'M60 34 C44 13 25 22 34 34 C40 40 52 38 60 34 Z', fill: p.ribbon }),
      svg('path', { d: 'M60 34 C76 13 95 22 86 34 C80 40 68 38 60 34 Z', fill: p.ribbon }),
      svg('path', { d: 'M58 33 C48 22 38 26 41 32 C44 36 52 35 58 33 Z', fill: p.knot, 'fill-opacity': 0.55 }),
      svg('path', { d: 'M62 33 C72 22 82 26 79 32 C76 36 68 35 62 33 Z', fill: p.knot, 'fill-opacity': 0.55 }),
      svg('rect', { x: 54, y: 29, width: 12, height: 10, rx: 3, fill: p.knot }));

    return svg('svg', { viewBox: '0 0 120 120', 'aria-hidden': 'true', focusable: 'false' },
      svg('defs', {}, dots),
      svg('ellipse', { cx: 60, cy: 108, rx: 40, ry: 5, fill: '#000', 'fill-opacity': 0.12 }),
      body, lid);
  }

  function makeGift(item) {
    const id = ++seq;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gw-gift';
    btn.title = 'Press and hold to unwrap';
    btn.setAttribute('aria-label', 'Wrapped gift. Press and hold to unwrap.');
    btn.style.setProperty('--gw-hold', `${HOLD_MS}ms`);

    const bar = document.createElement('span');
    bar.className = 'gw-progress';
    bar.appendChild(document.createElement('i'));
    btn.append(giftSVG(paperFor(item), id), bar);

    let timer = 0;
    let holding = false;

    const start = () => {
      if (holding || btn.classList.contains('gw-opening')) return;
      holding = true;
      btn.classList.remove('gw-nudge');
      btn.classList.add('gw-holding');
      timer = setTimeout(() => { holding = false; unwrap(item, btn); }, HOLD_MS);
    };

    const stop = (nudge) => {
      if (!holding) return;
      holding = false;
      clearTimeout(timer);
      btn.classList.remove('gw-holding');
      if (nudge) {
        btn.classList.remove('gw-nudge');
        void btn.offsetWidth; // restart the animation
        btn.classList.add('gw-nudge');
      }
    };

    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (_) { /* not supported */ }
      start();
    });
    btn.addEventListener('pointerup', () => stop(true));
    btn.addEventListener('pointercancel', () => stop(false));
    btn.addEventListener('lostpointercapture', () => stop(false));
    btn.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!e.repeat) start();
    });
    btn.addEventListener('keyup', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      stop(true);
    });
    btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); });
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    return btn;
  }

  function makeLabel() {
    const d = document.createElement('div');
    d.className = 'gw-label';
    const b = document.createElement('strong');
    b.textContent = 'Wrapped gift';
    const s = document.createElement('span');
    s.textContent = 'Press and hold the box to unwrap';
    d.append(b, s);
    return d;
  }

  function makeRewrap(item) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gw-rewrap';
    b.textContent = 'Wrap it back up';
    b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      item.dataset.gwState = 'wrapped';
      ensure(item);
    });
    return b;
  }

  // ------------------------------------------------------------- breakage
  // If Amazon changes its pages, wrap.css can end up hiding something this
  // script no longer recognises. Show those items rather than leave blank
  // spaces, and tell the person how to report it.

  const CONTAINERS = [
    '.order-card .product-image',
    '.order-card .yohtmlc-product-title',
    '[data-component="itemImage"]',
    '[data-component="itemTitle"]',
    '[data-component="orderedMerchant"]',
    '#promise-card-asin-image-carousel li.a-carousel-card',
  ].join(',');

  let noticeShown = false;

  function pageKind() {
    const p = location.pathname;
    if (/order-details/.test(p)) return 'order details';
    if (/progress-tracker|ship-track/.test(p)) return 'track package';
    return 'your orders';
  }

  function healthCheck() {
    if (!state.ready || !state.active || document.readyState !== 'complete') return;
    scan(); // catch anything added since the last frame before judging
    const stuck = Array.from(document.querySelectorAll(CONTAINERS)).filter((c) => !c.hasAttribute('data-gw'));
    for (const c of stuck) c.dataset.gw = 'open';
    const kind = pageKind();
    const found = document.querySelector('[data-gw-state]');
    const missed = !found && (kind === 'order details'
      || (kind === 'your orders' && document.querySelector('a[href*="order-details"]')));
    if (stuck.length) showNotice('some', kind);
    else if (missed) showNotice('none', kind);
  }

  function showNotice(what, kind) {
    if (noticeShown || !document.body) return;
    try { if (sessionStorage.getItem('gwNoticeDismissed')) return; } catch (_) { /* storage blocked */ }
    noticeShown = true;
    let version = 'dev';
    try { version = chrome.runtime.getManifest().version; } catch (_) { /* not in an extension */ }

    const box = document.createElement('div');
    box.className = 'gw-notice';
    box.setAttribute('role', 'status');

    const text = document.createElement('div');
    const head = document.createElement('strong');
    head.textContent = what === 'none'
      ? "Gift Wrap Mode couldn't find your orders on this page."
      : "Gift Wrap Mode couldn't wrap everything here, so some items are showing.";
    const body = document.createElement('span');
    const mail = document.createElement('a');
    mail.href = `mailto:${S.SUPPORT_EMAIL}?subject=${encodeURIComponent('Gift Wrap Mode stopped working')}`
      + `&body=${encodeURIComponent(`Page: ${kind}\nVersion: ${version}\n\nWhat I saw:\n`)}`;
    mail.textContent = `Email ${S.SUPPORT_EMAIL}`;
    body.append('Amazon may have changed the page. ', mail, " and we'll fix it.");
    const foot = document.createElement('em');
    foot.textContent = "Free, from a teenager's idea.";
    text.append(head, body, foot);

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'gw-notice-close';
    close.setAttribute('aria-label', 'Dismiss');
    close.textContent = '×';
    close.addEventListener('click', () => {
      box.remove();
      try { sessionStorage.setItem('gwNoticeDismissed', '1'); } catch (_) { /* storage blocked */ }
    });

    box.append(giftSVG(PAPERS[0], 'notice'), text, close);
    document.body.appendChild(box);
    console.warn(`[Gift Wrap Mode] page layout not recognised (${kind}, ${what === 'none' ? 'no items found' : 'unhandled items shown'})`);
  }

  // ------------------------------------------------------------- applying

  function unwrap(item, btn) {
    btn.classList.remove('gw-holding');
    btn.classList.add('gw-opening');
    item.dataset.gwState = 'peek';
    ensure(item);
    setTimeout(() => btn.remove(), OPEN_MS);
  }

  // Idempotent: only touches the DOM when something is out of place, so the
  // MutationObserver settles after one pass.
  function ensure(item) {
    const ad = adapterOf.get(item);
    if (!ad) return;
    const st = item.dataset.gwState;
    const open = st !== 'wrapped';
    const want = open ? 'open' : 'wrapped';
    const image = ad.image(item);
    const title = ad.title(item);

    for (const c of [image, title, ...ad.extras(item)]) {
      if (c && c.dataset.gw !== want) c.dataset.gw = want;
    }

    if (image) {
      if (!image.classList.contains('gw-host')) image.classList.add('gw-host');
      const gift = image.querySelector(':scope > .gw-gift');
      if (!open && !gift) image.appendChild(makeGift(item));
      else if (open && gift && !gift.classList.contains('gw-opening')) gift.remove();
    }

    if (title) {
      const label = title.querySelector(':scope > .gw-label');
      if (!open && !label) title.appendChild(makeLabel());
      else if (open && label) label.remove();
      const rewrap = title.querySelector(':scope > .gw-rewrap');
      if (st === 'peek' && !rewrap) title.appendChild(makeRewrap(item));
      else if (st !== 'peek' && rewrap) rewrap.remove();
    }
  }

  function scan() {
    if (!state.ready) return;
    for (const ad of ADAPTERS) {
      for (const item of ad.items()) {
        if (!item) continue;
        if (!adapterOf.has(item)) adapterOf.set(item, ad);
        if (!item.dataset.gwState) item.dataset.gwState = shouldWrap(item, ad) ? 'wrapped' : 'open';
        ensure(item);
      }
    }
  }

  function reevaluate() {
    root.classList.toggle('gw-off', !state.active);
    for (const item of document.querySelectorAll('[data-gw-state]')) delete item.dataset.gwState;
    scan();
  }

  function apply(stored) {
    const st = S.status(S.resolve(stored));
    state = { ready: true, active: st.active, since: st.since || null };
    reevaluate();
  }

  function load() {
    if (!store) { apply(undefined); return; }
    store.get(['gwSettings'], (r) => apply(r && r.gwSettings));
  }

  let queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; scan(); });
  }

  new MutationObserver(schedule).observe(root, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', schedule);

  if (store && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && (changes.gwSettings || changes.gwRewrapAt)) load();
    });
  }

  window.addEventListener('load', () => setTimeout(healthCheck, 3000));
  setInterval(healthCheck, 5000);

  load();
})();
