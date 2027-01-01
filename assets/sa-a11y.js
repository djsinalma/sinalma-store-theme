/* SIN ALMA · accessibility switch (snippets/sa-a11y-switch.liquid). State lives in snippets/sa-a11y-head.liquid. */
(() => {
  const api = window.saA11y;
  if (!api) return;
  const inputs = () => document.querySelectorAll('[data-sa-a11y-mode]');
  const sync = () => inputs().forEach((i) => { i.checked = api.has(i.dataset.saA11yMode); });
  const panelOf = (btn) => document.getElementById(btn.getAttribute('aria-controls'));
  const openBtn = () => document.querySelector('[data-sa-a11y-toggle][aria-expanded="true"]');
  const close = (focus) => {
    const btn = openBtn();
    if (!btn) return;
    btn.setAttribute('aria-expanded', 'false');
    panelOf(btn).hidden = true;
    if (focus) btn.focus();
  };

  // Videos and SVG animations that run without asking a script first.
  const calm = () => {
    const on = api.has('calm');
    document.querySelectorAll('video[autoplay]:not([data-sa-motion-video])').forEach((v) => { if (on) v.pause(); else v.play().catch(() => {}); });
    document.querySelectorAll('svg').forEach((s) => { if (s.querySelector('animate, animateTransform, animateMotion')) { if (on) s.pauseAnimations(); else s.unpauseAnimations(); } });
  };

  document.addEventListener('change', (e) => {
    const mode = e.target.dataset && e.target.dataset.saA11yMode;
    if (!mode) return;
    api.set(mode, e.target.checked);
    sync();
    if (mode === 'calm') calm();
  });
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sa-a11y-toggle]');
    if (btn) {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      close();
      if (open) { btn.setAttribute('aria-expanded', 'true'); panelOf(btn).hidden = false; }
    } else if (!e.target.closest('.sa-a11y')) close();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openBtn()) close(true); });
  document.addEventListener('focusin', (e) => { if (openBtn() && !e.target.closest('.sa-a11y')) close(); });
  // Another tab changed it, or the page came back from the back/forward cache.
  window.addEventListener('pageshow', (e) => { if (e.persisted) sync(); });

  sync();
  if (api.has('calm')) calm();
})();
