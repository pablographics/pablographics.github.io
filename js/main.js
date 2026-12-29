/* Backroom — motion & interaction. No dependencies.
   CSS does the easing; JS flips states. Animates transform/opacity only. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');

  /* ===== easy-to-adjust constants ===== */
  const VISIT_STAGGER_MS = 80;       // Visit: delay between Argentina and Chile (keep ~60–100)
  const VISIT_REPLAY = true;         // Visit: true = re-animates on scroll up/down like the rest of the site; false = once
  const VISIT_LEAD = '15%';          // Visit: starts this much BEFORE the section enters the viewport
  const MEDIA_IMG_MIN = 1100;        // In the media: photos exist only from this width up (px) — also edit the 1099px block in styles.css
  const HEADER_ON_PX = 32, HEADER_OFF_PX = 12;   // header turns frosted + compact after 32px of scroll, back to transparent under 12px

  /* ===== shared helpers (used by modals.js, cursor.js…) ===== */
  const BK = (window.BK = window.BK || {});
  BK.reduce = reduce; BK.fine = fine;
  const locks = new Set();
  BK.lock = k => { locks.add(k); html.classList.add('is-locked'); };
  BK.unlock = k => { locks.delete(k); if (!locks.size) html.classList.remove('is-locked'); };
  BK.inert = (on, withHeader = true) => $$('[data-app]').forEach(el => { if (el.tagName === 'HEADER' && !withHeader) return; el.inert = on; });
  BK.focusables = root => $$('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])', root).filter(el => !el.hidden && el.getClientRects().length);
  BK.trap = (list, e) => {
    if (e.key !== 'Tab' || !list.length) return;
    const first = list[0], last = list[list.length - 1], a = document.activeElement;
    if (e.shiftKey && (a === first || !list.includes(a))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (a === last || !list.includes(a))) { e.preventDefault(); first.focus(); }
  };

  /* ===== i18n (EN / ES) ===== */
  const ES = {
    'Backroom — Write your next story':'Backroom — Escribí tu próxima historia',
    'Backroom bar in Buenos Aires and Santiago. Cocktails, food and live jazz.':'Backroom bar en Buenos Aires y Santiago. Cócteles, comida y jazz en vivo.',
    'Skip to content':'Saltar al contenido',
    'the place':'el lugar','The place':'El lugar','menu':'menú','Menu':'Menú','visit':'visitá','Visit':'Visitá','Contact':'Contacto',
    'book a table':'reservar mesa','Book a table':'Reservar mesa',
    'Write your next story.':'Escribí tu próxima historia.',
    'Escribí tu próxima historia.':'Write your next story.',      // footer: gold line is the opposite language of the label above it
    'Jazz · Cocktails · Tapas':'Jazz · Cócteles · Tapas',
    'Scroll to explore':'Deslizá para explorar',
    'Good stories begin with a meeting.':'Las buenas historias empiezan con un encuentro.',
    'A place where cocktails, food and live jazz come together for an experience that lingers long after the last drink.':'Un lugar donde los cócteles, la comida y el jazz en vivo se juntan en una experiencia que perdura mucho después del último trago.',
    'A place to stay awhile':'Un lugar para quedarse un rato',
    'The place.':'El lugar.',
    'Some places aren’t meant to be explained. They’re discovered, one conversation at a time.':'Hay lugares que no se explican. Se descubren, una conversación a la vez.',
    'Cocktails':'Cócteles',
    'The art of a drink.':'El arte de un trago.',
    'Every cocktail is the beginning of a story you don’t know how to tell yet.':'Cada cóctel es el comienzo de una historia que todavía no sabés cómo contar.',
    'explore the menu':'explorá el menú',
    'Mediterranean flavors that make you want to stay a little longer.':'Sabores mediterráneos que te hacen querer quedarte un rato más.',
    'The sound of Backroom':'El sonido de Backroom',
    'When the night finds its rhythm.':'Cuando la noche encuentra su ritmo.',
    'Live jazz sets the unexpected to music.':'El jazz en vivo le pone música a lo inesperado.',
    'In the media':'En los medios',
    'The night has a voice.':'La noche tiene voz.',
    'Twenty ways of expression, a new menu':'Veinte formas de expresión, una nueva carta',
    'From Palermo Soho to Santiago, non-stop':'De Palermo Soho a Santiago sin escalas',
    'A meeting of books, jazz and gastronomy':'Un encuentro entre libros, jazz y gastronomía',
    '(opens in a new tab)':'(se abre en una pestaña nueva)',
    'After dark':'Después de hora',
    'When the city sleeps.':'Cuando la ciudad duerme.',
    'all photos':'todas las fotos',
    'The next scene':'La próxima escena',
    'Your next story starts here.':'Tu próxima historia empieza acá.',
    'Visit Backroom':'Visitá Backroom',
    'Two cities. One night.':'Dos ciudades. Una noche.',
    'address':'dirección','hours':'horarios',
    'Monday to Friday':'Lunes a viernes','Saturday and Sunday':'Sábados y domingos',
    'Get directions':'Cómo llegar',
    'Work with us':'Trabajá con nosotros',
    'Be part of the story.':'Sé parte de la historia.',
    'If hospitality, cocktails, food or music are your thing, we’d love to meet you. Send us your resume and tell us which city you’d like to work in.':'Si lo tuyo es la hospitalidad, los cócteles, la comida o la música, nos encantaría conocerte. Mandanos tu CV y contanos en qué ciudad te gustaría trabajar.',
    'send the resume':'enviar el CV',
    '© 2026 BACKROOM. All rights reserved.':'© 2026 BACKROOM. Todos los derechos reservados.',
    'Reservations':'Reservas','Book a table.':'Reservar mesa.','Choose your city.':'Elegí tu ciudad.',
    'view':'ver',
    /* attributes */
    'Backroom — home':'Backroom — inicio','Main':'Principal','Language':'Idioma','Quick navigation':'Navegación rápida','Filter photos by city':'Filtrar fotos por ciudad',
    'After dark photo gallery':'Galería de fotos Después de hora','Social media':'Redes sociales','Close':'Cerrar','Previous':'Anterior','Next':'Siguiente','Photo gallery':'Galería de fotos','Previous photo':'Foto anterior','Next photo':'Foto siguiente','Choose photo':'Elegir foto',
    'The Backroom sign glowing above a wall of bottles':'El cartel de Backroom iluminado sobre una pared de botellas',
    'Warmly lit shelves of spirits behind the bar':'Estantes de destilados con luz cálida detrás de la barra',
    'A copper Backroom mug with mint and lime':'Un vaso de cobre de Backroom con menta y lima',
    'Crispy fried bites with herbs and a creamy sauce':'Bocados fritos crocantes con hierbas y salsa cremosa',
    'A plated dish with fresh herbs on a ceramic plate':'Un plato con hierbas frescas sobre una fuente de cerámica',
    'A bartender finishing a cocktail in a coupe glass':'Un bartender terminando un cóctel en copa coupé',
    'Guests at a candle-lit table beside a warm wall lamp':'Gente en una mesa a la luz de las velas junto a una lámpara cálida',
    'The Backroom sign above the bar with stained glass':'El cartel de Backroom sobre la barra, con vitrales',
    'Guests chatting at candle-lit tables':'Gente charlando en mesas a la luz de las velas',
    'The glowing Backroom sign above a wall of bottles':'El cartel luminoso de Backroom sobre una pared de botellas',
    'A bartender smiling behind the counter':'Un bartender sonriendo detrás de la barra',
    'Two friends laughing at a candle-lit table':'Dos amigos riendo en una mesa a la luz de las velas',
    'Toasted bread topped with a seasoned bite and garnish':'Pan tostado con un bocado condimentado y guarnición',
    'A long table full of guests under hanging lamps':'Una mesa larga llena de gente bajo lámparas colgantes',
    'Small plates and a martini on a black slate':'Platitos y un martini sobre una pizarra negra',
    'A guest at a candle-lit table with a glass of red wine':'Una persona en una mesa a la luz de las velas con una copa de vino tinto'
  };
  Object.assign(ES, {
    'explore menu':'explorar menú','Kitchen':'Cocina','Made for sharing':'Hecho para compartir',
    'Small plates for the table that borrow from kitchens around the world, shaped by the founders’ own history and travels.':'Platos pequeños para la mesa que toman de cocinas de todo el mundo, moldeados por la historia y los viajes de los fundadores.',
    'Cocktails and kitchen':'Cócteles y cocina','Change':'Cambiar','Press':'Prensa','Home':'Inicio','Privacy':'Privacidad','Privacy policy':'Política de privacidad',
    'Back to home':'Volver al inicio','Footer':'Pie de página','Backroom — home':'Backroom — inicio','Every day':'Todos los días','Mon — Wed':'Lun — Mié','Thu — Sat':'Jue — Sáb','Sunday':'Domingo','Closed':'Cerrado',
    'Mon — Sat · 18:30':'Lun — Sáb · 18:30','Mon — Sat · 21:00':'Lun — Sáb · 21:00','Backroom Buenos Aires on Instagram':'Instagram de Backroom Buenos Aires','Backroom Santiago on Instagram':'Instagram de Backroom Santiago',
    'Chief, Abstract Expressionism, Argentina':'Chief, Expresionismo abstracto, Argentina','Action!, Abstract Expressionism, Chile':'Action!, Expresionismo abstracto, Chile','Hummus toast, Argentina':'Tostón de hummus, Argentina'
  });
  const UI = {
    en: { count: { cocktails: n => `${n} cocktails`, dishes: n => `${n} dishes` }, photo: (i, n) => `Photo ${i} of ${n}`, go: (i, n) => `Go to photo ${i} of ${n}`, open: l => `Open photo — ${l}` },
    es: { count: { cocktails: n => `${n} cócteles`, dishes: n => `${n} platos` }, photo: (i, n) => `Foto ${i} de ${n}`, go: (i, n) => `Ir a la foto ${i} de ${n}`, open: l => `Abrir foto — ${l}` }
  };
  /* The language follows the device (navigator.languages, in preference order): es-* -> Spanish, en-* -> English, anything else -> DEFAULT_LANG.
     The first paint already has it (inline script in <head>); it is recomputed on every visit and NEVER stored. */
 
  const detectLang = () => {
    const list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (const l of list) { const c = String(l || '').toLowerCase(); if (c.startsWith('es')) return 'es'; if (c.startsWith('en')) return 'en'; }
    return DEFAULT_LANG;
  };
  let lang = html.lang === 'en' || html.lang === 'es' ? html.lang : detectLang();
  try { localStorage.removeItem('bk-lang'); } catch (e) {}              // a value saved by an older version must never win
  const ui = () => UI[lang];
  const tr = en => (lang === 'es' && ES[en]) || en;
  BK.lang = () => lang; BK.ui = ui; BK.tr = tr;

  const textRefs = [], attrRefs = [];
  {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode(n) {
      const p = n.parentElement;
      if (!p || p.closest('script,style,[data-split-words],[data-no-i18n],.intro')) return NodeFilter.FILTER_REJECT;
      return ES[n.nodeValue.trim()] ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    } });
    for (let n; (n = w.nextNode());) textRefs.push({ n, en: n.nodeValue });
    $$('[alt],[aria-label]').forEach(el => {
      if (el.closest('[data-no-i18n],.intro')) return;
      ['alt', 'aria-label'].forEach(a => { const v = el.getAttribute(a); if (v && ES[v]) attrRefs.push({ el, a, en: v }); });
    });
  }
  const docTitleEN = document.title, metaEl = $('meta[name="description"]'), metaEN = metaEl.content;

  /* ===== title splitting (words rise out of a mask) ===== */
  const buildWords = (el, text) => {
    const words = text.trim().split(/\s+/); el.textContent = '';
    words.forEach((w, i) => {
      const o = document.createElement('span'); o.className = 'w'; o.setAttribute('aria-hidden', 'true');
      const n = document.createElement('span'); n.className = 'wi'; n.style.setProperty('--wi', i); n.textContent = w;
      o.appendChild(n); el.appendChild(o);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    el.setAttribute('aria-label', text.trim()); el.classList.add('is-split');
  };
  const splitEls = $$('[data-split-words]');
  splitEls.forEach(el => { el.dataset.en = el.textContent.trim(); buildWords(el, tr(el.dataset.en)); });

  const applyLang = () => {
    html.lang = lang;
    textRefs.forEach(r => { const lead = r.en.match(/^\s*/)[0], trail = r.en.match(/\s*$/)[0]; r.n.nodeValue = lead + tr(r.en.trim()) + trail; });
    attrRefs.forEach(r => r.el.setAttribute(r.a, tr(r.en)));
    splitEls.forEach(el => buildWords(el, tr(el.dataset.en)));
    document.title = lang === 'es' ? ES['Backroom — Write your next story'] : docTitleEN;
    metaEl.content = lang === 'es' ? ES[metaEN] : metaEN;
    refreshGalleryLabels();
    document.dispatchEvent(new CustomEvent('bk:lang', { detail: lang }));
  };
  /* if the browser/OS language changes while the page is open, follow it live (still nothing is stored) */
  addEventListener('languagechange', () => { const next = detectLang(); if (next !== lang) { lang = next; applyLang(); } });

  /* ===== stagger indexes (80ms steps, capped) ===== */
  $$('[data-reveal-group]').forEach(g => $$('[data-reveal]', g).forEach((el, i) => el.style.setProperty('--i', Math.min(i, 6))));

  /* ===== scroll-driven reveals: play going DOWN and going UP ===== */
  const earlyEls = $$('[data-early]');                                    // banner: starts ~14% before it enters the viewport, plays once
  const revealEls = [...$$('[data-reveal-group]:not([data-early])'), ...$$('[data-reveal]').filter(el => !el.closest('[data-reveal-group]'))];
  const lead = Math.round(Math.min(56, innerHeight * 0.08));
  const enterIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('is-in'); }),
    { threshold: 0, rootMargin: `0px 0px -${lead}px 0px` });
  const markLeft = e => {
    const up = e.boundingClientRect.top < 0;
    e.target.style.setProperty('--dir', up ? '-1' : '1'); e.target.dataset.dir = up ? 'up' : 'down';
    e.target.classList.remove('is-in');
  };
  const leaveIO = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) markLeft(e); }), { threshold: 0, rootMargin: '30% 0px 30% 0px' });
  revealEls.forEach(el => { enterIO.observe(el); leaveIO.observe(el); });
  const earlyIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); earlyIO.unobserve(e.target); } }), { threshold: 0, rootMargin: '0px 0px 14% 0px' });
  earlyEls.forEach(el => earlyIO.observe(el));

  /* ===== VISIT: starts early (+15% below the viewport), Argentina first, Chile just after ===== */
  const vps = $$('[data-vp]');
  vps.forEach((v, i) => v.style.setProperty('--vd', i * VISIT_STAGGER_MS + 'ms'));
  const visitIn = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('is-in'); }),
    { threshold: 0, rootMargin: `0px 0px ${VISIT_LEAD} 0px` });
  vps.forEach(v => visitIn.observe(v));
  if (VISIT_REPLAY) {
    const visitOut = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) markLeft(e); }), { threshold: 0, rootMargin: '30% 0px 30% 0px' });
    vps.forEach(v => visitOut.observe(v));
  }
  // guarantee the final state is always reached (fast scroll, load already scrolled, bottom of page)
  const ensureVisible = () => {
    const bottom = innerHeight + scrollY >= html.scrollHeight - 4;
    if (bottom) revealEls.forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('is-in'); });
    vps.forEach(v => { const r = v.getBoundingClientRect(); if (r.top < innerHeight * 1.15 && r.bottom > 0) v.classList.add('is-in'); });
    earlyEls.forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight * 1.14 && r.bottom > 0) el.classList.add('is-in'); });
  };

  /* ===== HERO + header entrance: wait until the loading screen starts to leave ===== */
  const hero = $('.hero');
  let started = false;
  const startHero = () => {
    if (started) return; started = true;
    html.classList.add('nav-ready');
    requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-ready')));
    BK.heroVideo.start();                                    // the video starts when the loading screen starts to leave
  };
  /* hero video: muted loop, preloaded while the loading screen plays, played when it leaves, paused when off-screen / tab hidden / reduced motion */
  /* hero video: see js/hero-video.js (BK.heroVideo) */
  const imgReady = Promise.race([
    Promise.all([BK.heroVideo.ready, document.fonts ? document.fonts.ready : 0]),
    new Promise(r => setTimeout(r, 1400))
  ]);
  const introGate = html.classList.contains('has-intro') ? new Promise(r => document.addEventListener('bk:intro-reveal', r, { once: true })) : Promise.resolve();
  Promise.all([imgReady, introGate]).then(startHero);
  setTimeout(startHero, 16000);          // failsafe (longer than the loading screen + font wait)
  // leaving the hero resets it; coming back replays a quicker version
  new IntersectionObserver(es => es.forEach(e => {
    if (!started) return;
    if (e.isIntersecting) { hero.classList.add('is-replay'); requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-ready'))); }
    else hero.classList.remove('is-ready');
  }), { rootMargin: '30% 0px 30% 0px' }).observe(hero);

  /* ===== one rAF-throttled scroll handler: header blur, parallax, safety nets ===== */
  const header = $('#site-header');
  const touchMQ = matchMedia('(max-width:1099px)');
  touchMQ.addEventListener('change', () => { if (touchMQ.matches) $$('[data-parallax]').forEach(el => { el.style.transform = ''; }); });
  if (touchMQ.matches) $$('[data-parallax]').forEach(el => { el.style.transform = ''; });
  /* the first-screen height stays what it was at load: only a change of WIDTH (rotation, resize) refreshes it, never the browser bar showing / hiding */
  let stableW = innerWidth; addEventListener('resize', () => { if (innerWidth !== stableW) { stableW = innerWidth; document.documentElement.style.setProperty('--stable-vh', innerHeight + 'px'); } });
  const par = $$('[data-parallax]').map(el => ({ el, k: parseFloat(el.dataset.parallax) || 0.1, box: el.closest('section') }));
  let ticking = false, scrolled = false;
  const flipEls = ['.nav__logo', '.nav__pill', '.nav__right'].map(s => $(s));
  /* desktop: logo and CTA sit in two equal side columns around the links, so the links never move; their width + the pill-only glass width are measured here */
  const navEl = $('.nav'), pillEl = $('.nav__pill');
  const measureHeader = () => {
    if (innerWidth <= 1099) { ['--logo-dx', '--cta-dx', '--hdr-w-top', '--hdr-w-compact', '--nav-cap-x0', '--nav-cap-x1'].forEach(v => navEl.style.removeProperty(v)); return; }
    /* initial state: logo flush left, CTA flush right, glass only around the links. Scrolled: logo + CTA slide in towards the links and the glass grows to wrap the three (8px container padding). */
    const tok = n => parseFloat(getComputedStyle(navEl).getPropertyValue(n)) || 0;
    const pad = tok('--header-pad') || 8, padX = tok('--header-pad-x') || 24, G = 8;
    const barH = ($('.nav__glass') || {}).offsetHeight || 52, logoEl = $('.nav__logo'), SC = Math.min(1, (barH * 0.62) / (logoEl.offsetHeight || 45));   // logo scale from the bar height
    navEl.style.setProperty('--logo-scale', SC.toFixed(4));   // G = space between the glass capsules (they read as one group)
    const logo = logoEl, cta = $('.nav__right'), pillW = pillEl.offsetWidth, logoW = logo.offsetWidth * SC, ctaW = cta.offsetWidth, navW = navEl.getBoundingClientRect().width;
    const pillL = (navW - pillW) / 2, capL = pillL - pad, capR = pillL + pillW + pad;          // the navigation capsule: it never moves
    const set = (k, v) => navEl.style.setProperty(k, v.toFixed(1) + 'px');
    set('--nav-cap-x0', capL); set('--hdr-w-top', pillW + pad * 2);
    set('--logo-dx', capL - G - padX - logoW);                                                  // the capsule extends padX (its inset is divided by the logo's scale in CSS), so the gap = G, same as the CTA's                                                  // logo capsule ends G before the navigation capsule
    set('--cta-dx', capR + G + padX - (navW - ctaW));                                           // CTA capsule starts G after it
  };
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(() => measureHeader()); [$('.nav__logo'), $('.nav__right'), pillEl, navEl].forEach(e => e && ro.observe(e)); }   // the logo image / fonts / language change the widths
  addEventListener('load', measureHeader);
  measureHeader(); addEventListener('resize', measureHeader); document.addEventListener('bk:lang', () => requestAnimationFrame(measureHeader));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureHeader);
  const setHeaderState = on => {
    if (innerWidth > 1099) { header.classList.toggle('is-scrolled', on); return; }
    const first = flipEls.map(e => e.getBoundingClientRect());
    header.classList.toggle('is-scrolled', on);
    if (reduce.matches || !html.classList.contains('nav-ready')) return;
    const last = flipEls.map(e => e.getBoundingClientRect());
    flipEls.forEach((e, i) => {                                                  // FLIP: glide from the old place to the new one (transform only)
      const f = first[i], l = last[i]; if (!l.width || !e.getClientRects().length) return;
      const dx = f.left - l.left, dy = f.top - l.top, sx = i === 0 ? f.width / l.width : 1;
      if (Math.abs(dx) < .5 && Math.abs(dy) < .5 && Math.abs(sx - 1) < .01) return;
      e.animate([{ transformOrigin: '0 50%', transform: `translate(${dx}px,${dy}px) scale(${sx})` }, { transformOrigin: '0 50%', transform: 'none' }], { duration: 520, easing: 'cubic-bezier(0.22,1,0.36,1)' });
    });
  };
  const onScroll = () => {
    ticking = false;
    const on = scrolled ? scrollY > HEADER_OFF_PX : scrollY > HEADER_ON_PX;   // small hysteresis so it never flickers around the threshold
    if (on !== scrolled) { scrolled = on; setHeaderState(on); }
    spy();
    if (!reduce.matches && !touchMQ.matches) {            // JS parallax only on desktop: on tablet / mobile its per-frame transforms trail the native scroll (elastic feel)
      const vh = innerHeight;
      par.forEach(q => {
        const r = q.box.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const prog = (r.top + r.height / 2 - vh / 2) / vh;
        q.el.style.transform = `translate3d(0,${(-prog * q.k * 100).toFixed(2)}px,0)`;
      });
    }
    ensureVisible();
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);

  /* ===== scroll spy, SHARED by the floating header (desktop) and the bottom navbar (tablet + mobile): same 5 sections, same logic, same indicator ===== */
  const navSets = [{ items: $$('.nav__link[data-spy]'), ind: $('.nav__ind') }, { items: $$('.bnav__item[data-spy]'), ind: $('.bnav__ind') }];
  const spyEls = navSets[1].items.map(a => $(a.dataset.spy));
  let spyAct = -2;
  const slotOf = a => ({ x: a.offsetLeft, w: a.offsetWidth });
  const setInd = (ind, x, w) => { ind.style.transform = `translate3d(${x}px,0,0)`; ind.style.width = w + 'px'; ind._x = x; ind._w = w; };
  /* "liquid" move: the indicator stretches to bridge both items, squashes a touch, then settles on the new one (width + transform on an absolute element: nothing else reflows) */
  const glide = (ind, a, instant) => {
    if (!a || !a.offsetParent) { ind.classList.remove('is-on'); return; }
    const t = slotOf(a);
    if (ind.getAnimations().length) { const cs = getComputedStyle(ind); ind._x = new DOMMatrix(cs.transform).m41; ind._w = parseFloat(cs.width); }   // interrupted mid-glide: restart from where it visually is (no jump)
    ind.getAnimations().forEach(an => an.cancel());
    if (instant || !ind._ready || !ind.classList.contains('is-on') || reduce.matches) { setInd(ind, t.x, t.w); ind._ready = true; requestAnimationFrame(() => ind.classList.add('is-on')); return; }
    const x0 = ind._x, w0 = ind._w, lo = Math.min(x0, t.x), hi = Math.max(x0 + w0, t.x + t.w);
    const an = ind.animate([
      { transform: `translate3d(${x0}px,0,0) scaleY(1)`, width: w0 + 'px' },
      { transform: `translate3d(${lo}px,0,0) scaleY(.94)`, width: (hi - lo) + 'px', offset: .42, easing: 'cubic-bezier(.3,0,.2,1)' },
      { transform: `translate3d(${t.x}px,0,0) scaleY(1)`, width: t.w + 'px' }], { duration: 640, easing: 'cubic-bezier(.22,1,.36,1)' });
    setInd(ind, t.x, t.w); an.onfinish = () => an.cancel();
  };
  function spy() {
    const line = innerHeight * 0.45; let act = -1;
    spyEls.forEach((el, i) => { const r = el.getBoundingClientRect(); if (r.top <= line && r.bottom > line) act = i; });
    if (innerHeight + scrollY >= html.scrollHeight - 4) act = spyEls.length - 1;     // very bottom of the page = footer / contact
    if (act === spyAct) return; spyAct = act;
    navSets.forEach(set => {
      set.items.forEach((a, i) => { const on = i === act; a.classList.toggle('is-active', on); if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
      if (act >= 0) glide(set.ind, set.items[act]); else set.ind.classList.remove('is-on');
    });
  }
  const relayoutNav = () => navSets.forEach(set => { const a = set.items[spyAct]; if (a && a.offsetParent) { set.ind.getAnimations().forEach(an => an.cancel()); const t = slotOf(a); setInd(set.ind, t.x, t.w); set.ind.classList.add('is-on'); } });
  BK.relayoutNav = relayoutNav;
  addEventListener('resize', () => requestAnimationFrame(relayoutNav)); document.addEventListener('bk:lang', () => requestAnimationFrame(relayoutNav));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { relayoutNav(); });
  matchMedia('(max-width:1099px)').addEventListener('change', () => { spyAct = -2; spy(); requestAnimationFrame(relayoutNav); });
  /* in-page navigation links (header, bottom navbar, footer): smooth scroll to the section and NO "#hash" left in the URL */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || a.hasAttribute('data-menu') || !a.closest('.nav, #bnav, .foot')) return;
    const id = a.getAttribute('href'); const t = id === '#top' ? html : document.querySelector(id); if (!t) return;
    e.preventDefault();
    if (id === '#top') scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' }); else t.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', location.pathname + location.search);
  });
  /* ===== IN THE MEDIA: cursor-following photo (desktop only). Below the breakpoint no photo is ever requested ===== */
  const news = $('.news'), pop = $('.news__pop'), rows = $$('.news__row');
  const mediaMQ = matchMedia(`(min-width:${MEDIA_IMG_MIN}px)`);
  const loadPop = () => { if (!mediaMQ.matches) return; $$('.news__frame img[data-src]').forEach(i => { i.src = i.dataset.src; i.removeAttribute('data-src'); }); };
  loadPop(); mediaMQ.addEventListener('change', loadPop);
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, shown = false;
  const loop = () => {
    cx += (tx - cx) * 0.16; cy += (ty - cy) * 0.16;
    pop.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
    raf = (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3 && shown) ? requestAnimationFrame(loop) : 0;
  };
  const place = (e, snap) => {
    const r = news.getBoundingClientRect(), w = pop.offsetWidth, h = w * 543 / 488;
    let x = e.clientX - r.left + 8, y = e.clientY - r.top - h * 0.5;
    x = Math.min(x, r.width - w * 0.9); y = Math.max(-h * 0.35, Math.min(y, r.height - h * 0.65));
    tx = x; ty = y; if (snap) { cx = x; cy = y; pop.style.transform = `translate3d(${x}px,${y}px,0)`; }
    if (!raf) raf = requestAnimationFrame(loop);
  };
  const hide = () => { if (!rows.some(r => r.classList.contains('is-hot'))) { pop.classList.remove('is-on'); shown = false; } };
  rows.forEach((row, i) => {
    row.addEventListener('pointerenter', e => {
      if (e.pointerType === 'touch' || !mediaMQ.matches) return;
      row.classList.add('is-hot'); pop.dataset.i = i; place(e, !shown); shown = true; pop.classList.add('is-on');
    });
    row.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' && mediaMQ.matches) place(e, false); });
    row.addEventListener('pointerleave', e => { if (e.pointerType === 'touch') return; row.classList.remove('is-hot'); hide(); });
    const link = $('.news__link', row);
    link.addEventListener('focus', () => {
      if (!link.matches(':focus-visible')) return;
      row.classList.add('is-hot');
      if (!mediaMQ.matches) return;
      pop.dataset.i = i; pop.classList.add('is-on'); shown = true;
      const r = news.getBoundingClientRect(), b = row.getBoundingClientRect();
      place({ clientX: r.left + r.width * 0.6, clientY: b.top + b.height / 2 }, true);
    });
    link.addEventListener('blur', () => { row.classList.remove('is-hot'); hide(); });
  });

  /* ===== AFTER DARK: filter tabs + carousel (one dot per photo, exactly one expanded) ===== */
  const viewport = $('.gal__viewport'), track = $('.gal__track'), cards = $$('.gal__card'), dotsIn = $('.gal__dotsin');
  const tabs = $$('.gal__tab'), live = $('#gal-live');
  const ctry = { argentina: 'Argentina', chile: 'Chile' };
  const counters = { argentina: 0, chile: 0 };
  cards.forEach(c => { const k = c.dataset.cat; counters[k]++; c.dataset.n = String(counters[k]).padStart(2, '0'); });
  const labelOf = c => `${ctry[c.dataset.cat]} / ${c.dataset.n}`;     // same label the photo shows in the section
  let filter = 'all', vis = cards, cur = 0, busy = false;

  /* desktop-only arrow buttons: they call the carousel's own goTo(), nothing else about its mechanics changes */
  const stage = $('.gal__stage'), arrows = { prev: $('.gal__arrow--prev'), next: $('.gal__arrow--next') };
  const updateArrows = () => { if (!arrows.prev) return; const { per } = metrics(), p = posOf(), maxP = Math.max(0, vis.length - per); arrows.prev.disabled = p <= 0; arrows.next.disabled = p >= maxP; };
  const metrics = () => {
    const c = vis[0]; if (!c) return { step: 1, per: 1 };
    const cs = getComputedStyle(track), gap = parseFloat(cs.columnGap) || 0, w = c.getBoundingClientRect().width, padL = parseFloat(cs.paddingLeft) || 0;
    return { step: w + gap, per: Math.max(1, Math.floor((viewport.clientWidth - padL + gap) / (w + gap) + 0.02)) };
  };
  const maxPos = () => Math.max(0, vis.length - metrics().per);        // the last reachable scroll position (the track cannot move further: the last photos cannot be aligned to the start)
  const posOf = () => Math.min(cur, maxPos());
  const paint = () => {
    const { step, per } = metrics();
    cur = Math.min(Math.max(0, cur), maxPos()); const p = cur;       // dots = reachable positions: ONE dot per distinct scroll position, so cur IS the position and the active dot (no two dots share a destination)
    if (dotsIn.children.length !== maxPos() + 1) buildDots();        // regenerated whenever the number of reachable positions changes (filter, language, resize, fonts)
    track.style.transform = `translate3d(${(-p * step).toFixed(2)}px,0,0)`;
    vis.forEach((c, i) => c.classList.toggle('is-vis', i >= p && i < p + per));
    $$('.gal__dot', dotsIn).forEach((d, i) => { const on = i === cur; d.classList.toggle('is-active', on); d.setAttribute('aria-current', on ? 'true' : 'false'); });
    live.textContent = ui().photo(cur + 1, vis.length);
    updateArrows();
  };
  const goTo = i => { cur = Math.max(0, Math.min(maxPos(), i)); paint(); };
  const buildDots = () => {
    const count = maxPos() + 1; dotsIn.textContent = ''; dotsIn.style.setProperty('--n', count);
    for (let i = 0; i < count; i++) {
      const d = document.createElement('button'); d.type = 'button'; d.className = 'gal__dot'; d.setAttribute('aria-label', ui().go(i + 1, vis.length));
      d.addEventListener('click', () => goTo(i)); dotsIn.appendChild(d);
    }
  };
  function refreshGalleryLabels() {
    cards.forEach(c => { const b = $('.gal__open', c); if (b) b.setAttribute('aria-label', ui().open(labelOf(c))); });
    $$('.gal__dot', dotsIn).forEach((d, i) => d.setAttribute('aria-label', ui().go(i + 1, vis.length)));
    if (live) live.textContent = ui().photo(cur + 1, vis.length);
  }
  const caption = c => `<span>${ctry[c.dataset.cat]}</span><span>/</span><span>${c.dataset.n}</span>`;
  const apply = () => {
    vis = filter === 'all' ? cards : cards.filter(c => c.dataset.cat === filter);
    cards.forEach(c => { const on = vis.includes(c); c.hidden = !on; $('.gal__cap', c).innerHTML = caption(c); });
    vis.forEach((c, i) => c.style.setProperty('--k', Math.min(i, 5)));
    cur = 0; buildDots(); refreshGalleryLabels();
    track.classList.add('no-anim'); paint(); void track.offsetWidth; track.classList.remove('no-anim');
  };
  const setFilter = f => {
    if (f === filter || busy) return;
    filter = f; busy = true;
    tabs.forEach(t => { const on = t.dataset.filter === f; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
    viewport.setAttribute('aria-labelledby', 'tab-' + f);
    if (reduce.matches) { apply(); busy = false; return; }
    track.classList.add('is-leaving');
    setTimeout(() => {
      track.classList.remove('is-leaving'); track.classList.add('is-pre'); apply(); void track.offsetWidth;
      track.classList.remove('is-pre');
      setTimeout(() => { busy = false; }, 450);
    }, 280);
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => setFilter(t.dataset.filter));
    t.addEventListener('keydown', e => {
      const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!k) return;
      e.preventDefault(); const n = tabs[(i + k + tabs.length) % tabs.length]; n.focus(); setFilter(n.dataset.filter);
    });
  });
  viewport.addEventListener('keydown', e => {
    if (e.target !== viewport) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(cur + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(cur - 1); }
    else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
    else if (e.key === 'End') { e.preventDefault(); goTo(vis.length - 1); }
  });
  const deskMQ = matchMedia('(min-width:1100px)');
  const layoutArrows = () => { if (!deskMQ.matches || !arrows.prev) return; const md = $('.gal__media', vis[0]) || $('.gal__media'); if (!md) return; const sr = stage.getBoundingClientRect(), mr = md.getBoundingClientRect(); stage.style.setProperty('--arrow-y', (mr.top - sr.top + mr.height / 2).toFixed(1) + 'px'); };
  if (arrows.prev) {
    arrows.prev.addEventListener('click', () => goTo(posOf() - 1)); arrows.next.addEventListener('click', () => goTo(posOf() + 1));
    deskMQ.addEventListener('change', () => { layoutArrows(); updateArrows(); }); addEventListener('resize', layoutArrows);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutArrows); addEventListener('load', layoutArrows); document.addEventListener('bk:lang', () => requestAnimationFrame(layoutArrows)); layoutArrows(); updateArrows();
  }
  /* five (or more) photos with any part on screen: the two on the sides stop being dimmed (class only; the layout and the mechanics are untouched) */
  const seen = new Set();
  const IO5 = new IntersectionObserver(es => { es.forEach(e => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); viewport.classList.toggle('is-five-visible', seen.size >= 5); }, { root: viewport, threshold: 0 });
  cards.forEach(c => IO5.observe(c));
  // drag / swipe with velocity + edge friction
  let dragging = false, sx = 0, sy = 0, dx = 0, t0 = 0, locked = null, pid = null, moved = false;
  viewport.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return; if (dragging) return;
    dragging = true; moved = false; locked = null; pid = e.pointerId; sx = e.clientX; sy = e.clientY; dx = 0; t0 = performance.now();
  });
  viewport.addEventListener('pointermove', e => {
    if (!dragging || e.pointerId !== pid) return;
    const mx = e.clientX - sx, my = e.clientY - sy;
    if (locked === null && Math.hypot(mx, my) > 6) { locked = Math.abs(mx) > Math.abs(my); if (locked) { viewport.setPointerCapture(pid); viewport.classList.add('is-drag'); track.classList.add('no-anim'); } }
    if (!locked) return;
    moved = true; dx = mx;
    const { step, per } = metrics(), maxP = Math.max(0, vis.length - per); let off = -posOf() * step + dx;
    const lo = -maxP * step; if (off > 0) off *= 0.35; else if (off < lo) off = lo + (off - lo) * 0.35;
    track.style.transform = `translate3d(${off.toFixed(1)}px,0,0)`;
  });
  const endDrag = e => {
    if (!dragging || (e && e.pointerId !== pid)) return;
    dragging = false; viewport.classList.remove('is-drag'); track.classList.remove('no-anim');
    if (locked) {
      const { step, per } = metrics(), maxP = Math.max(0, vis.length - per), p = posOf(), v = Math.abs(dx) / Math.max(1, performance.now() - t0);
      let n = p - Math.round(dx / step);
      if (v > 0.4 || Math.abs(dx) > step * 0.18) n = p + (dx < 0 ? 1 : -1) * Math.max(1, Math.round(Math.abs(dx) / step));
      n = Math.max(0, Math.min(maxP, n));
      if (n !== p) cur = n;
      paint();
    } else paint();
  };
  viewport.addEventListener('pointerup', endDrag); viewport.addEventListener('pointercancel', endDrag);
  viewport.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  // click a photo → lightbox with the photos of the ACTIVE filter, in the same order, opened on that photo
  track.addEventListener('click', e => {
    const btn = e.target.closest('.gal__open'); if (!btn) return;
    const card = btn.closest('.gal__card'), index = vis.indexOf(card); if (index < 0) return;
    const items = vis.map(c => ({ lg: c.dataset.lg, th: c.dataset.th, label: labelOf(c), alt: $('img', c).alt }));
    document.dispatchEvent(new CustomEvent('bk:lightbox-open', { detail: { items, index, trigger: btn } }));
  });
  document.addEventListener('bk:lightbox-close', e => { if (e.detail && Number.isInteger(e.detail.index)) goTo(e.detail.index); });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { track.classList.add('no-anim'); paint(); void track.offsetWidth; track.classList.remove('no-anim'); }, 120); });
  /* the dots follow the number of reachable positions: re-evaluated when the carousel frame changes size, fonts load or the language changes */
  const repaint = () => { track.classList.add('no-anim'); paint(); void track.offsetWidth; track.classList.remove('no-anim'); };
  if ('ResizeObserver' in window) new ResizeObserver(() => requestAnimationFrame(repaint)).observe(viewport);
  document.addEventListener('bk:lang', () => requestAnimationFrame(() => { refreshGalleryLabels(); repaint(); }));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(repaint);
  apply();
  BK.gallery = { refresh: apply, get count() { return vis.length; } };

  /* ===== THE SOUND OF BACKROOM (tablet / mobile): each of the two phrases on ONE line — the font size is fitted to the card width, never below a legible minimum ===== */
  const fitLines = () => {
    const box = $('.jazz__text'); if (!box) return;
    [['.jazz__sub', 12], ['.jazz__lead', 12]].forEach(([sel, min]) => {
      const el = $(sel); if (!el) return; el.style.removeProperty('font-size'); el.style.removeProperty('letter-spacing');
      if (innerWidth > 1099) return;
      const avail = box.clientWidth, design = parseFloat(getComputedStyle(el).fontSize);        // design size = what the CSS gives; the fit never goes above it
      const widthAt100 = () => { el.style.fontSize = '100px'; const w = el.scrollWidth; el.style.removeProperty('font-size'); return w; };
      let size = Math.min(design, Math.floor(avail / widthAt100() * 100 * 0.995 * 100) / 100);
      if (size < min) { el.style.letterSpacing = '-0.01em'; size = Math.max(11, Math.min(design, Math.floor(avail / widthAt100() * 100 * 0.995 * 100) / 100)); }   // last resort: tighter letters, floor 11px
      el.style.fontSize = size + 'px'; el.dataset.fit = el.scrollWidth > avail + 0.5 ? 'overflow' : 'ok';
    });
  };
  fitLines(); addEventListener('resize', fitLines); document.addEventListener('bk:lang', () => requestAnimationFrame(fitLines)); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLines);
  /* ===== light circle on the left of "In the media", at the height of the news list (position measured, so it follows the layout at any width) ===== */
  const newsGlow = $('.glow--news'), newsList = $('.news__list') || $('.news');
  const placeNewsGlow = () => {
    if (!newsGlow || !newsList) return;
    const bg = newsGlow.parentElement.getBoundingClientRect(), r = newsList.getBoundingClientRect(), d = newsGlow.offsetWidth;
    newsGlow.style.setProperty('--news-gy', (r.top + r.height / 2 - bg.top - d / 2).toFixed(1) + 'px');
    newsGlow.style.setProperty('--news-gx', (-0.62 * d).toFixed(1) + 'px');      // centre just outside the left edge: about a third of the circle shows
  };
  placeNewsGlow(); addEventListener('resize', placeNewsGlow); addEventListener('load', placeNewsGlow); document.addEventListener('bk:lang', () => requestAnimationFrame(placeNewsGlow));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeNewsGlow); if ('ResizeObserver' in window && newsList) new ResizeObserver(placeNewsGlow).observe(newsList);
  /* ===== IN THE MEDIA: the label column is as wide as the longest label, so every title starts right after it (same x in the three rows) ===== */
  const measureNews = () => {
    if (innerWidth < 1100) { document.documentElement.style.removeProperty('--news-src-w'); return; }
    const w = Math.max(0, ...$$('.news__src').map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width; }));
    if (w) document.documentElement.style.setProperty('--news-src-w', Math.ceil(w) + 'px');
  };
  measureNews(); addEventListener('resize', measureNews); document.addEventListener('bk:lang', () => requestAnimationFrame(measureNews)); if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureNews);

  /* ===== boot ===== */
  onScroll();                                   // initial header / scroll-spy state (page may load already scrolled)
  if (lang !== 'en') applyLang();
  else refreshGalleryLabels();

  /* the site finished initialising: the loading screen may start its first animation on a quiet main thread (no jank at the start) */
  requestAnimationFrame(() => requestAnimationFrame(() => { BK.ready = true; document.dispatchEvent(new Event('bk:ready')); }));
  /* while "Cheers" is on screen the (muted) video starts decoding behind the overlay, so the hero reveal is only an opacity fade */
  document.addEventListener('bk:intro-prime', () => BK.heroVideo.prime());
})();
