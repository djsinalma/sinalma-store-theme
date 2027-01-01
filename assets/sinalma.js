/* SIN ALMA · micro-interactions. Small, dependency-free, respects reduced motion. */
(() => {
  const cfg = (window.sinAlma = window.sinAlma || {});
  const T = (w) => (cfg.words && cfg.words[w]) || w; // German / Spanish, see snippets/sa-body-end.liquid
  const reduceMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---- Language flags on small screens: a tap elsewhere or Escape closes the menu ---- */
  document.querySelectorAll('[data-sa-lang]').forEach((menu) => {
    document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
    menu.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
    });
  });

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
    if (reduceMotionMq.matches) return;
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
  if (finePointer) {
    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest && e.target.closest('.card-wrapper');
      if (!card || reduceMotionMq.matches) return;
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
    let bpm = min;
    let target = max;
    const tick = () => {
      if (reduceMotionMq.matches) {
        set((min + max) / 2);
        reduceMotionMq.addEventListener('change', () => requestAnimationFrame(tick), { once: true });
        return;
      }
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

  /* ---- Scroll-in reveal (recipe card etc.) ------------------------------------------ */
  const revealEls = document.querySelectorAll('[data-sa-reveal]');
  if (revealEls.length) {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.25 });
      revealEls.forEach((el) => io.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    }
  }

  /* ---- Scratch card ------------------------------------------------------------------ */
  document.querySelectorAll('[data-sa-scratch]').forEach((card) => {
    const foil = card.querySelector('[data-sa-scratch-foil]');
    const canvas = card.querySelector('[data-sa-scratch-canvas]');
    if (!foil || !canvas) return;
    const storeKey = 'sa-scratch-' + card.dataset.saScratch;
    const threshold = parseFloat(card.dataset.threshold || '0.45');
    const labels = card.querySelector('[data-sa-scratch-labels]');
    const title = labels ? labels.content.querySelector('[data-title]').textContent.trim() : 'scratch me free';
    const sub = labels ? labels.content.querySelector('[data-text]').textContent.trim() : '';
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let revealed = false;
    let drawing = false;
    let last = null;
    let strokes = 0;

    const reveal = (animate, bySkip) => {
      if (revealed) return;
      revealed = true;
      try { localStorage.setItem(storeKey, '1'); } catch (e) {}
      const done = () => {
        try { window.getSelection().removeAllRanges(); } catch (e) {}
        card.classList.add('is-revealed');
        if (prize) prize.inert = false;
        const input = card.querySelector('input[type="email"]');
        if (input && animate && !('noFocus' in card.dataset)) input.focus({ preventScroll: true });
        else if (bySkip && prize) { prize.tabIndex = -1; prize.focus({ preventScroll: true }); }
      };
      if (animate && !reduceMotionMq.matches) {
        foil.classList.add('is-clearing');
        const r = card.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, T('YOU WON'));
        setTimeout(done, 450);
      } else {
        done();
      }
    };

    try {
      if (localStorage.getItem(storeKey) === '1') { reveal(false); return; }
    } catch (e) {}

    // Under the foil nothing can be tabbed to or read out; the "reveal" button opens it without scratching.
    const prize = foil.previousElementSibling;
    if (prize) prize.inert = true;

    const paint = () => {
      const r = foil.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = r.width, h = r.height;
      ctx.globalCompositeOperation = 'source-over';
      // holographic foil
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#fc048c');
      g.addColorStop(0.35, '#a024d6');
      g.addColorStop(0.6, '#2f8fe0');
      g.addColorStop(0.8, '#00d2f0');
      g.addColorStop(1, '#fc048c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // brushed metal streaks
      for (let i = 0; i < 260; i++) {
        ctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.08).toFixed(3) + ')';
        ctx.fillRect(0, Math.random() * h, w, 1);
      }
      // checker strip top + bottom
      const sq = 10;
      for (let x = 0; x < w; x += sq) {
        for (const y of [0, sq, h - 2 * sq, h - sq]) {
          if (((x / sq) + (y / sq)) % 2 < 1) {
            ctx.fillStyle = 'rgba(18,18,18,0.55)';
            ctx.fillRect(x, y, sq, sq);
          }
        }
      }
      // sparkles
      for (let i = 0; i < 70; i++) {
        const x = Math.random() * w, y = Math.random() * h, s = Math.random() * 2 + 0.5;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.4 + Math.random() * 0.6).toFixed(2) + ')';
        ctx.fillRect(x, y, s, s);
      }
      // labels
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const big = Math.max(16, Math.min(34, w / 18));
      ctx.font = big + "px 'SA Pixel', monospace";
      ctx.fillStyle = 'rgba(18,18,18,0.65)';
      ctx.fillText(title.toUpperCase() + ' ✦', w / 2 + 3, h / 2 - big * 0.3 + 3);
      ctx.fillStyle = '#fff';
      ctx.fillText(title.toUpperCase() + ' ✦', w / 2, h / 2 - big * 0.3);
      if (sub) {
        ctx.font = Math.max(13, big * 0.5) + "px 'SA Body', Helvetica, Arial, sans-serif";
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fillText(sub, w / 2, h / 2 + big * 0.9);
      }
      foil.classList.add('is-painted');
    };

    const fontsReady = document.fonts && document.fonts.load
      ? Promise.all([document.fonts.load("20px 'SA Pixel'"), document.fonts.load("14px 'SA Body'")]).catch(() => {})
      : Promise.resolve();
    fontsReady.then(paint);
    let resizeT;
    window.addEventListener('resize', () => {
      if (revealed || strokes) return;
      clearTimeout(resizeT);
      resizeT = setTimeout(paint, 150);
    });

    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const scratch = (p) => {
      const radius = Math.max(22, canvas.getBoundingClientRect().width / 22);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = radius * 2;
      ctx.beginPath();
      ctx.moveTo((last || p).x, (last || p).y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      last = p;
    };
    const cleared = () => {
      const { width, height } = canvas;
      const data = ctx.getImageData(0, 0, width, height).data;
      let clear = 0, total = 0;
      for (let i = 3; i < data.length; i += 4 * 24) { total++; if (data[i] === 0) clear++; }
      return clear / total;
    };

    foil.addEventListener('pointerdown', (e) => {
      if (e.target.closest('[data-sa-scratch-skip]')) return;
      e.preventDefault();
      drawing = true;
      last = null;
      foil.classList.add('is-touched');
      foil.setPointerCapture?.(e.pointerId);
      scratch(pos(e));
    });
    foil.addEventListener('pointermove', (e) => { if (drawing) scratch(pos(e)); });
    const end = () => {
      if (!drawing) return;
      drawing = false;
      last = null;
      strokes++;
      if (cleared() >= threshold) reveal(true);
    };
    foil.addEventListener('pointerup', end);
    foil.addEventListener('pointercancel', end);
    foil.addEventListener('pointerleave', end);

    const skip = card.querySelector('[data-sa-scratch-skip]');
    if (skip) skip.addEventListener('click', () => reveal(true, true));
  });

  /* ---- Click-to-load YouTube + set players ---------------------------------------- */
  document.querySelectorAll('[data-sa-yt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(btn.dataset.saYt) + '?autoplay=1&rel=0&modestbranding=1';
      frame.title = btn.dataset.title || 'YouTube video';
      frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      btn.replaceWith(frame);
      frame.focus();
    });
  });
  // Featured video: muted autoplay loop once near the viewport, with a sound toggle.
  document.querySelectorAll('[data-sa-yt-auto]').forEach((holder) => {
    if (reduceMotionMq.matches) { holder.remove(); return; }
    const id = holder.dataset.saYtAuto;
    const frameBox = holder.parentElement;
    const sound = frameBox.querySelector('[data-sa-yt-sound]');
    const playBtn = frameBox.querySelector('[data-sa-yt]');
    let frame;
    const cmd = (func, args) => frame && frame.contentWindow && frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: args || [] }), '*');
    const start = () => {
      frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) +
        '?autoplay=1&mute=1&loop=1&playlist=' + encodeURIComponent(id) +
        '&controls=0&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
      frame.title = holder.dataset.title || 'YouTube video';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.tabIndex = -1;
      frame.addEventListener('load', () => {
        frameBox.classList.add('is-autoplaying');
        if (playBtn) playBtn.hidden = true;
        if (sound) sound.hidden = false;
      });
      holder.appendChild(frame);
    };
    if (sound) {
      sound.addEventListener('click', () => {
        const on = sound.getAttribute('aria-pressed') !== 'true';
        sound.setAttribute('aria-pressed', on ? 'true' : 'false');
        if (on) { cmd('unMute'); cmd('setVolume', [100]); cmd('playVideo'); } else { cmd('mute'); }
      });
    }
    let io;
    reduceMotionMq.addEventListener('change', () => {
      if (!reduceMotionMq.matches) return;
      if (io) io.disconnect();
      holder.remove();
      frameBox.classList.remove('is-autoplaying');
      if (playBtn) playBtn.hidden = false;
      if (sound) sound.hidden = true;
    });
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
      }, { rootMargin: '300px 0px' });
      io.observe(frameBox);
    } else {
      start();
    }
  });

  // Empty titles: fill in from YouTube oEmbed (title only, no cookies). Hidden if it fails.
  document.querySelectorAll('[data-sa-yt-title]').forEach((el) => {
    const id = el.dataset.saYtTitle;
    fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id), { credentials: 'omit' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        const t = (d.title || '').replace(/^\s*sin\s*alma\s*[-–|:]\s*/i, '');
        el.textContent = t;
        const btn = el.closest('.sa-video, .sa-set')?.querySelector('[data-sa-yt]');
        if (btn) { btn.dataset.title = t; btn.setAttribute('aria-label', T('Play') + ' ' + t); }
      })
      .catch(() => { el.hidden = true; });
  });
  const setAudios = document.querySelectorAll('.sa-set__audio');
  setAudios.forEach((audio) => {
    const item = audio.closest('.sa-set');
    audio.addEventListener('play', () => {
      setAudios.forEach((other) => { if (other !== audio) other.pause(); });
      item && item.classList.add('is-playing');
    });
    ['pause', 'ended'].forEach((ev) => audio.addEventListener(ev, () => item && item.classList.remove('is-playing')));
  });
})();
