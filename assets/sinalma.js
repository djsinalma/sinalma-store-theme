/* SIN ALMA · micro-interactions. Small, dependency-free, respects reduced motion. */
(() => {
  const cfg = (window.sinAlma = window.sinAlma || {});
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---- Toast -------------------------------------------------------------- */
  const toastEl = document.querySelector('.sa-toast');
  let toastTimer;
  const toast = (text, ms = 2200) => {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.hidden = false;
    toastEl.style.animation = 'none';
    void toastEl.offsetWidth;
    toastEl.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toastEl.hidden = true), ms);
  };
  window.sinAlma.toast = toast;

  /* ---- Sparks + "+1 UP" when something lands in the cart ------------------- */
  const burst = (x, y, label) => {
    if (reduceMotion) return;
    if (label) {
      const t = document.createElement('div');
      t.className = 'sa-plus-one';
      t.textContent = label;
      t.style.left = `${x}px`;
      t.style.top = `${y}px`;
      document.body.appendChild(t);
      setTimeout(() => t.remove(), 1000);
    }
    for (let i = 0; i < 10; i++) {
      const s = document.createElement('span');
      s.className = 'sa-spark';
      const angle = (Math.PI * 2 * i) / 10;
      const dist = 40 + Math.random() * 40;
      s.style.left = `${x}px`;
      s.style.top = `${y}px`;
      s.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      s.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 700);
    }
  };
  window.sinAlma.burst = burst;

  document.addEventListener(
    'submit',
    (event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (!form.matches('form[action*="/cart/add"]')) return;
      const btn = form.querySelector('[type="submit"]') || form;
      const r = btn.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top, cfg.addedText || '+1 UP');
    },
    true
  );

  /* ---- Subtle 3D tilt on product cards (desktop only) ---------------------- */
  if (finePointer && !reduceMotion) {
    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest && e.target.closest('.card-wrapper');
      if (!card) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--sa-tilt-y', `${px * 6}deg`);
      card.style.setProperty('--sa-tilt-x', `${-py * 6}deg`);
    });
    document.addEventListener(
      'pointerout',
      (e) => {
        const card = e.target.closest && e.target.closest('.card-wrapper');
        if (card && !card.contains(e.relatedTarget)) {
          card.style.setProperty('--sa-tilt-y', '0deg');
          card.style.setProperty('--sa-tilt-x', '0deg');
        }
      },
      true
    );
  }

  /* ---- Hero speedometer: BPM needle drifts across the 136–160 range -------- */
  document.querySelectorAll('[data-sa-bpm]').forEach((el) => {
    const min = Number(el.dataset.min || 136);
    const max = Number(el.dataset.max || 160);
    const out = el.querySelector('[data-sa-bpm-value]');
    const needle = el.querySelector('[data-sa-bpm-needle]');
    const set = (bpm) => {
      if (out) out.textContent = String(Math.round(bpm)).padStart(3, '0');
      if (needle) needle.style.setProperty('--sa-needle', `${-90 + ((bpm - min) / (max - min)) * 180}deg`);
    };
    if (reduceMotion) {
      set((min + max) / 2);
      return;
    }
    let bpm = min;
    let target = max;
    const tick = () => {
      bpm += (target - bpm) * 0.04;
      if (Math.abs(target - bpm) < 0.6) target = min + Math.random() * (max - min);
      set(bpm);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  /* ---- Free downloads: unlock after email signup ---------------------------- */
  document.querySelectorAll('[data-sa-vault]').forEach((vault) => {
    const key = `sa-vault-${vault.dataset.saVault}`;
    const unlock = () => vault.classList.add('is-unlocked');
    try {
      if (vault.dataset.justUnlocked === 'true') localStorage.setItem(key, '1');
      if (localStorage.getItem(key) === '1') unlock();
    } catch (e) {
      if (vault.dataset.justUnlocked === 'true') unlock();
    }
    if (vault.dataset.justUnlocked === 'true') {
      unlock();
      setTimeout(() => {
        const r = vault.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + 80, 'UNLOCKED');
      }, 400);
    }
  });

  /* ---- Secret code (type s-i-n-a-l-m-a) → SIN MODE ---------------------------------- */
  const code = (cfg.secretCode || 's,i,n,a,l,m,a')
    .split(',')
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);
  let pos = 0;
  document.addEventListener('keydown', (e) => {
    if (!code.length || e.target.closest('input, textarea, select, [contenteditable]')) return;
    const key = e.key.toLowerCase();
    pos = key === code[pos] ? pos + 1 : key === code[0] ? 1 : 0;
    if (pos === code.length) {
      pos = 0;
      document.body.classList.remove('sa-sin-mode');
      void document.body.offsetWidth;
      document.body.classList.add('sa-sin-mode');
      toast(cfg.secretText || 'SIN MODE UNLOCKED', 3000);
      burst(window.innerWidth / 2, window.innerHeight / 2, '♥');
      setTimeout(() => document.body.classList.remove('sa-sin-mode'), 2000);
    }
  });

  /* ---- Hero video loop: still image for reduced motion, pause when off screen -------- */
  const reduceMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-sa-motion-video]').forEach((video) => {
    const apply = () => {
      if (reduceMotionMq.matches) {
        video.pause();
        video.removeAttribute('autoplay');
      } else if (video.dataset.saVisible !== 'false') {
        video.play().catch(() => {});
      }
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          video.dataset.saVisible = entry.isIntersecting ? 'true' : 'false';
          if (!entry.isIntersecting) video.pause();
          else apply();
        });
      }).observe(video);
    }
    reduceMotionMq.addEventListener?.('change', apply);
    apply();
  });
})();
