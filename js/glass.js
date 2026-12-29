/* Glass — behaviour layer of the site's single liquid-glass component (material: css/styles.css, "GLASS").
   · ambient light: the very faint reflection on the glass drifts slowly with the scroll (one rAF-throttled read, written only to the glass elements)
   · gel press: tappable glass controls compress under the finger and spring back with a small overshoot (skipped with prefers-reduced-motion)
   No SVG filters, no per-frame layout work. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const glass = [document.querySelector('.nav__glass'), document.querySelector('.nav__logo'), document.querySelector('.nav__right'), document.getElementById('bnav'), ...document.querySelectorAll('.gal__arrow')].filter(Boolean);
  let tick = false;
  const drift = () => { tick = false; const x = (30 + 26 * Math.sin(scrollY / 640)).toFixed(1) + '%'; glass.forEach(el => el.style.setProperty('--glass-light-x', x)); };
  const fine = matchMedia('(hover:hover) and (pointer:fine)');   // on touch devices the glass stays still while scrolling (no per-frame style writes on fixed backdrop-filter layers)
  if (!reduce.matches && fine.matches) { addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(drift); } }, { passive: true }); drift(); }
  const pressables = '.nav__link,.bnav__item,.gal__arrow,.nav__right .btn';
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest(pressables); if (!el || el.disabled || reduce.matches) return;
    el.animate([{ transform: 'scale(1)' }, { transform: 'scale(.94)' }], { duration: 120, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'forwards' }).id = 'glass-press';
  }, { passive: true });
  const release = () => document.querySelectorAll(pressables).forEach(el => {
    const a = el.getAnimations().filter(x => x.id === 'glass-press'); if (!a.length) return;
    const from = getComputedStyle(el).transform; a.forEach(x => x.cancel());
    el.animate([{ transform: from === 'none' ? 'scale(.94)' : from }, { transform: 'scale(1.035)', offset: .55 }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.34,1.3,.64,1)' });
  });
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
})();
