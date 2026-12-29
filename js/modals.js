/* Book-a-table popup + gallery lightbox. One layer open at a time; shared focus trap, scroll lock, Esc, focus return. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BK = window.BK, reduce = BK.reduce;
  const CLOSE_MS = () => (reduce.matches ? 10 : 210);
  let active = null;                                   // { el, opener, onKey }

  function openLayer(el, opener, onKey) {
    if (active) return false;
    active = { el, opener, onKey };
    clearTimeout(el._ct); el.hidden = false; BK.lock('layer'); BK.inert(true);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-open')));
    const f = BK.focusables(el); (el.querySelector('[data-autofocus]') || f[0]).focus({ preventScroll: true });
    return true;
  }
  function closeLayer(after) {
    if (!active) return;
    const { el, opener } = active; active = null;
    el.classList.remove('is-open'); BK.unlock('layer'); BK.inert(false);
    const back = opener && opener.isConnected && opener.getClientRects().length ? opener : $('.nav__toggle') || document.body;
    back.focus({ preventScroll: true });                // focus returns to whatever opened the layer
    el._ct = setTimeout(() => { el.hidden = true; if (after) after(); }, el.id === 'lb' ? (reduce.matches ? 10 : 330) : CLOSE_MS());   // the gallery closes with its own, slightly longer choreography; reopening cancels the pending hide
  }
  addEventListener('keydown', e => {
    if (!active) return;
    if (e.key === 'Escape') { e.preventDefault(); active.close ? active.close() : closeLayer(); return; }
    BK.trap(BK.focusables(active.el), e);
    if (active.onKey) active.onKey(e);
  });

  /* ---------- BOOK A TABLE ---------- */
  const book = $('#book-modal');
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-book]'); if (!b) return;
    e.preventDefault();
    openLayer(book, b);
  });
  book.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeLayer(); });

  /* ---------- EXPLORE MENU: country -> menu (data: js/menu-data.js, EN + ES) ---------- */
  const countryM = $('#country-modal'), menuM = $('#menu-modal'), prvM = $('#privacy-modal');
  [countryM, menuM, prvM].forEach(m => m.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeLayer(); }));
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const tr = s => BK.tr(s);
  const isES = () => BK.lang() === 'es';
  const ES = () => window.BK_MENU_ES;
  const CITY = { ar: 'Buenos Aires, Argentina', cl: 'Santiago, Chile' };
  const other = c => (c === 'ar' ? 'cl' : 'ar');
  let mCountry = 'ar', mTab = 'cocktails', mOpener = null;
  const mBody = $('#mnu-body'), mTabs = $$('.mnu__tab', menuM), mInd = $('.mnu__ind', menuM), mLive = $('#mnu-live');
  const fade = el => { if (!reduce.matches && el.animate) el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.23,1,0.32,1)' }); };
  function moveInd(instant) {
    const t = mTabs.find(b => b.getAttribute('aria-selected') === 'true'); if (!t || !t.offsetWidth) return;
    if (instant) mInd.style.transition = 'none';
    mInd.style.width = t.offsetWidth + 'px';                                  // exact size of the tab: no scaleX, so the rounded ends never stretch
    mInd.style.transform = `translateX(${t.offsetLeft - 4}px)`;
    if (instant) { void mInd.offsetWidth; mInd.style.transition = ''; }
  }
  /* header texts: which country is active, which one "Change" switches to, and the translated labels */
  function renderHeader() {
    const nxt = other(mCountry);
    $('#mnu-country').textContent = CITY[mCountry];
    $('#mnu-next').textContent = CITY[nxt];                   // just the city and the country (no "Next:" prefix); the Change button's aria-label names the target
    const ch = $('[data-mnu-change]', menuM); ch.textContent = tr('Change'); ch.setAttribute('aria-label', (isES() ? 'Cambiar a ' : 'Switch to ') + CITY[nxt]);
    mTabs.forEach(b => { b.textContent = tr(b.dataset.tab === 'cocktails' ? 'Cocktails' : 'Kitchen'); });
  }
  function renderMenu(animate) {
    const D = window.BK_MENU[mCountry], part = D[mTab], es = isES(), E = ES();
    renderHeader();
    mTabs.forEach(b => { const on = b.dataset.tab === mTab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    mBody.setAttribute('aria-labelledby', 'mnu-tab-' + mTab); mBody.textContent = '';
    /* every tab has its header: a title and, on its right, a small text (stacked on tablet / mobile) */
    const head = mTab === 'cocktails' ? { t: es ? E.title : part.title, s: es ? E.side[mCountry] : part.side } : { t: es ? E.kitchenHead.title : window.BK_MENU.kitchenHead.title, s: es ? E.kitchenHead.side : window.BK_MENU.kitchenHead.side };
    const lines = mTab === 'cocktails' ? (es ? E.titleLines : window.BK_MENU.titleLines) : (es ? E.kitchenHead.lines : window.BK_MENU.kitchenHead.lines);
    const ttl = mk('p', 'mnu__title'); ttl.style.setProperty('--tl', 33);                       // the same type size for the Cocktails and the Kitchen titles (the longest line of either is ~33 characters)
    lines.forEach((l, i) => { if (i) ttl.append(' '); ttl.appendChild(mk('span', 'mnu__tl', l)); });                 // exactly two lines, one block each
    const intro = mk('div', 'mnu__intro'); intro.append(ttl, mk('p', 'mnu__side', head.s)); mBody.appendChild(intro);
    const countKey = mTab === 'cocktails' ? 'cocktails' : 'dishes';
    part.groups.forEach((g, gi) => {
      const acc = mk('div', 'acc'), hd = mk('h3', 'acc__hd'), btn = mk('button', 'acc__btn'), pid = `acc-${mCountry}-${mTab}-${gi}`;
      const gT = es ? (mTab === 'cocktails' ? E.cocktailGroups[gi].title : E.kitchenGroups[gi]) : g.title;
      const gD = es ? (mTab === 'cocktails' ? E.cocktailGroups[gi].desc : '') : g.desc;
      btn.type = 'button'; btn.id = pid + '-b'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', pid);
      const t = mk('span', 'acc__t'); t.appendChild(mk('span', 'acc__h', gT)); if (gD) t.appendChild(mk('span', 'acc__d', gD));
      btn.append(mk('span', 'acc__n', String(gi + 1).padStart(2, '0')), t, mk('span', 'acc__c', BK.ui().count[countKey](g.items.length)));
      btn.insertAdjacentHTML('beforeend', '<svg class="acc__i" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-chev-d"/></svg>');
      hd.appendChild(btn);
      const panel = mk('div', 'acc__p'), pi = mk('div', 'acc__pi'), ul = mk('ul', 'acc__items'); panel.id = pid; panel.setAttribute('role', 'region'); panel.setAttribute('aria-labelledby', btn.id);
      g.items.forEach(([name, labels, desc], ii) => {
        const li = mk('li', 'it'), n = mk('div', 'it__n'); n.appendChild(mk('span', 'it__name', name));      // names are proper nouns: never translated
        labels.forEach(l => n.appendChild(mk('span', 'pill', es ? (E.labels[l] || l) : l)));
        li.append(n, mk('p', 'it__d', es ? E.items[mCountry][mTab][gi][ii] : desc)); ul.appendChild(li);
      });
      pi.appendChild(ul); panel.appendChild(pi); acc.append(hd, panel); mBody.appendChild(acc);
      btn.addEventListener('click', () => {                                         // one open at a time; the opened header scrolls into view
        const open = btn.getAttribute('aria-expanded') !== 'true';
        $$('.acc', mBody).forEach(a => { a.classList.remove('is-open'); $('.acc__btn', a).setAttribute('aria-expanded', 'false'); });
        if (open) { acc.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); setTimeout(() => acc.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'nearest' }), 120); }
      });
    });
    if (mTab === 'cocktails' && part.credits) {
      const c = part.credits, p = mk('p', 'mnu__credits'), list = (arr, host) => arr.forEach((n, i) => { if (i) host.append(', '); host.appendChild(mk('b', null, n)); });
      p.append((es ? E.credits.lead : c.lead) + ' '); list(c.director, p); p.append(' · ' + (es ? E.credits.authorsLead : c.authorsLead) + ' '); list(c.authors, p); mBody.appendChild(p);
    }
    mBody.scrollTop = 0; if (animate) fade(mBody);
    requestAnimationFrame(() => moveInd(!animate));
  }
  function openMenu(code, tab, opener) { mCountry = code; if (tab) mTab = tab; mOpener = opener; if (openLayer(menuM, opener)) { renderMenu(false); requestAnimationFrame(() => requestAnimationFrame(() => moveInd(true))); } }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-menu]'); if (b) { e.preventDefault(); mTab = b.dataset.menu; mOpener = b; openLayer(countryM, b); return; }   // step 1 only appears from "Explore menu"
    const c = e.target.closest('[data-country]'); if (c && countryM.contains(c)) { e.preventDefault(); const code = c.dataset.country; closeLayer(() => openMenu(code, mTab, mOpener)); return; }
    if (e.target.closest('[data-mnu-change]')) {                                    // "Change": the other country, inside the SAME popup (same tab, accordions closed, scrolled to the top)
      e.preventDefault(); mCountry = other(mCountry); renderMenu(true);
      if (mLive) mLive.textContent = (isES() ? 'Mostrando el menú de ' : 'Showing the menu of ') + CITY[mCountry];
    }
  });
  mTabs.forEach(b => {
    b.addEventListener('click', () => { if (b.dataset.tab === mTab) return; mTab = b.dataset.tab; renderMenu(true); });
    b.addEventListener('keydown', e => {                                              // arrow keys move between the two tabs
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault();
      const next = mTabs[(mTabs.indexOf(b) + 1) % mTabs.length]; next.focus(); next.click();
    });
  });
  addEventListener('resize', () => { if (!menuM.hidden) moveInd(true); });

  /* ---------- PRIVACY ---------- */
  function buildPrivacy() {
    const body = $('#prv-body'); body.textContent = '';
    const P = isES() ? window.BK_PRIVACY_ES : window.BK_PRIVACY;                       // the whole popup follows the device language (title, headings, body, date, close label)
    $('#privacy-modal-title').textContent = P.title; prvM.lang = isES() ? 'es' : 'en'; $('.modal__x', prvM).setAttribute('aria-label', tr('Close'));
    P.blocks.forEach(x => {
      if (x.t === 'h') body.appendChild(mk('h3', null, x.x));
      else { const p = mk('p'); if (x.t === 'b') { p.appendChild(mk('b', null, x.b)); p.append(' '); } p.append(x.x); body.appendChild(p); }
    });
    const home = mk('a', 'btn prv__home'); home.href = '#top'; home.textContent = '← ' + tr('Back to home');
    home.addEventListener('click', e => { e.preventDefault(); closeLayer(() => BK.goTop()); }); body.appendChild(home);
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-privacy]'); if (!b) return; e.preventDefault(); buildPrivacy(); openLayer(prvM, b); });
  document.addEventListener('bk:lang', () => { if (!menuM.hidden) renderMenu(false); if (!prvM.hidden) buildPrivacy(); });

  /* ---------- LIGHTBOX ---------- */
  const lb = $('#lb'), frame = $('.lb__frame', lb), stage = $('.lb__stage', lb), thumbsIn = $('.lb__thumbs-in', lb);
  const curEl = $('.lb__cur', lb), totEl = $('.lb__tot', lb), labelEl = $('#lb-label'), prevB = $('.lb__nav--prev', lb), nextB = $('.lb__nav--next', lb), closeB = $('.lb__x', lb);
  let items = [], idx = 0, cur = null, busy = 0, gate = Promise.resolve();
  const warm = new Set();
  const warmUp = e => { const b = e.target.closest && e.target.closest('.gal__open'); if (!b) return; const lg = (b.closest('.gal__card') || {}).dataset && b.closest('.gal__card').dataset.lg; if (!lg || warm.has(lg)) return; warm.add(lg); const im = new Image(); im.decoding = 'async'; im.src = lg; if (im.decode) im.decode().catch(() => {}); };
  document.addEventListener('pointerover', warmUp, { passive: true }); document.addEventListener('touchstart', warmUp, { passive: true });   // the big photo is fetched + decoded before the tap / click lands
  const pad = n => String(n).padStart(2, '0');
  const tick = el => { if (!reduce.matches && el.animate) el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(0.23,1,0.32,1)' }); };

  const preload = i => { const it = items[i]; if (it) { const im = new Image(); im.decoding = 'async'; im.src = it.lg; } };
  function buildThumbs() {
    thumbsIn.textContent = '';
    items.forEach((it, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'lb__thumb'; b.setAttribute('aria-label', BK.ui().go(i + 1)); b.setAttribute('aria-current', 'false');
      const im = new Image(); im.src = it.th; im.alt = ''; im.width = 64; im.height = 64; im.decoding = 'async'; b.appendChild(im);
      b.addEventListener('click', () => show(i)); thumbsIn.appendChild(b);
    });
  }
  function syncChrome(instant) {
    const it = items[idx];
    labelEl.textContent = it.label; curEl.textContent = pad(idx + 1); totEl.textContent = pad(items.length);
    if (!instant) { tick(curEl); tick(labelEl); }
    prevB.setAttribute('aria-disabled', String(idx === 0)); nextB.setAttribute('aria-disabled', String(idx === items.length - 1));
    $$('.lb__thumb', thumbsIn).forEach((t, i) => t.setAttribute('aria-current', i === idx ? 'true' : 'false'));
    const t = $$('.lb__thumb', thumbsIn)[idx];
    if (t) thumbsIn.scrollTo({ left: t.offsetLeft - (thumbsIn.clientWidth - t.offsetWidth) / 2, behavior: instant || reduce.matches ? 'auto' : 'smooth' });
    preload(idx + 1); preload(idx - 1);                 // next + previous are ready before they are needed
  }
  function show(i, instant) {
    i = Math.max(0, Math.min(items.length - 1, i));
    if (!instant && i === idx && cur) return;
    const dir = instant ? 0 : (i > idx ? 1 : -1); idx = i;
    const img = new Image(); img.className = 'lb__img'; img.alt = items[i].alt; img.decoding = 'async'; img.draggable = false;
    img.style.setProperty('--dx', String(dir * 28));
    const old = cur; cur = img; const token = ++busy;
    const enter = () => {
      if (token !== busy) { img.remove(); return; }
      if (old) { old.style.transform = ''; old.style.opacity = ''; old.classList.remove('is-drag'); old.style.setProperty('--dx', String(dir * 28)); old.classList.remove('is-in'); old.classList.add('is-out'); setTimeout(() => old.remove(), 260); }
      requestAnimationFrame(() => img.classList.add('is-in'));
    };
    frame.appendChild(img); img.src = items[i].lg;
    (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => gate).then(enter);
    syncChrome(instant);
  }
  const imgRect = () => {
    if (!cur || !cur.naturalWidth) return null;
    const b = frame.getBoundingClientRect(), s = Math.min(b.width / cur.naturalWidth, b.height / cur.naturalHeight), w = cur.naturalWidth * s, h = cur.naturalHeight * s;
    return { l: b.left + (b.width - w) / 2, t: b.top + (b.height - h) / 2, r: b.left + (b.width + w) / 2, b: b.top + (b.height + h) / 2 };
  };
  function closeLb() {
    const index = idx; lb.classList.add('is-animating'); clearTimeout(lb._an); lb._an = setTimeout(() => lb.classList.remove('is-animating'), 600);
    closeLayer(() => { frame.textContent = ''; cur = null; busy++; document.dispatchEvent(new CustomEvent('bk:lightbox-close', { detail: { index } })); });
  }
  document.addEventListener('bk:lightbox-open', e => {
    const d = e.detail; items = d.items; idx = d.index; cur = null; frame.textContent = '';
    buildThumbs();
    lb.classList.add('is-animating'); clearTimeout(lb._an); lb._an = setTimeout(() => lb.classList.remove('is-animating'), 900);
    if (!openLayer(lb, d.trigger, ev => {
      if (ev.key === 'ArrowRight') { ev.preventDefault(); show(idx + 1); }
      else if (ev.key === 'ArrowLeft') { ev.preventDefault(); show(idx - 1); }
      else if (ev.key === 'Home') { ev.preventDefault(); show(0); }
      else if (ev.key === 'End') { ev.preventDefault(); show(items.length - 1); }
    })) return;
    gate = reduce.matches ? new Promise(r => setTimeout(r, 120)) : new Promise(r => setTimeout(r, 200));   // order: backdrop first (0ms), photo (~200ms), controls (~260–320ms)
    active.close = closeLb;
    closeB.setAttribute('data-autofocus', '');
    show(idx, true);
  });
  closeB.addEventListener('click', closeLb);
  prevB.addEventListener('click', () => show(idx - 1));
  nextB.addEventListener('click', () => show(idx + 1));
  // click outside the photo closes
  let dragged = false;
  lb.addEventListener('click', e => {
    if (dragged) { dragged = false; return; }
    if (e.target.closest('.lb__x,.lb__nav,.lb__thumb,.lb__label,.lb__count')) return;
    const r = imgRect(); if (r && e.clientX >= r.l && e.clientX <= r.r && e.clientY >= r.t && e.clientY <= r.b) return;
    closeLb();
  });
  // swipe on the stage. TOUCH / PEN (tablet + mobile): tracks the finger 1:1, rubber-bands at both ends of the gallery, and decides by distance OR by the release velocity
  // measured over the last ~100ms (an average over the whole drag under-reads a flick). The mouse path is untouched.
  let sx = 0, sy = 0, dx = 0, t0 = 0, drag = false, lock = null, pid = null, samples = [], touchy = false;
  const atEnd = d => (d < 0 && idx === items.length - 1) || (d > 0 && idx === 0);
  stage.addEventListener('pointerdown', e => { if (e.target.closest('.lb__nav') || !cur) return; drag = true; lock = null; sx = e.clientX; sy = e.clientY; dx = 0; t0 = performance.now(); pid = e.pointerId; touchy = e.pointerType === 'touch' || e.pointerType === 'pen'; samples = [[t0, e.clientX]]; });
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== pid) return;
    const mx = e.clientX - sx, my = e.clientY - sy, now = performance.now();
    if (lock === null && Math.hypot(mx, my) > 8) { lock = Math.abs(mx) > Math.abs(my); if (lock) { stage.setPointerCapture(pid); cur.classList.add('is-drag'); } }
    if (!lock) return;
    dx = mx; samples.push([now, e.clientX]); while (samples.length > 2 && now - samples[0][0] > 100) samples.shift();
    const shown = touchy && atEnd(dx) ? dx * 0.22 : dx;                           // elastic resistance where there is nothing further
    cur.style.transform = `translate3d(${shown}px,0,0)`; cur.style.opacity = String(1 - Math.min(0.5, Math.abs(shown) / 600));
  });
  const endSwipe = e => {
    if (!drag || (e && e.pointerId !== pid)) return; drag = false;
    if (!lock) return;
    dragged = true; setTimeout(() => { dragged = false; }, 0);
    let v;
    if (touchy && samples.length > 1) { const f = samples[0], l = samples[samples.length - 1]; v = Math.abs(l[1] - f[1]) / Math.max(1, l[0] - f[0]); }
    else v = Math.abs(dx) / Math.max(1, performance.now() - t0);
    const go = touchy ? (Math.abs(dx) > 56 || v > 0.45) : (Math.abs(dx) > 60 || v > 0.35);
    if (go && !atEnd(dx)) show(idx + (dx < 0 ? 1 : -1));
    else { cur.classList.remove('is-drag'); cur.style.transform = ''; cur.style.opacity = ''; }   // snap back
  };
  stage.addEventListener('pointerup', endSwipe); stage.addEventListener('pointercancel', endSwipe);
  document.addEventListener('bk:lang', () => $$('.lb__thumb', thumbsIn).forEach((t, i) => t.setAttribute('aria-label', BK.ui().go(i + 1))));
})();
