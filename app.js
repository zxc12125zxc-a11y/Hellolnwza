/* ==========================================================================
   Hellolnwza — Interactive Neubrutalism Engine (Vanilla JS, 60fps Canvas)
   ========================================================================== */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  // ---------- Sound FX (Web Audio API, no external files) ----------
  const sfxBtn = $('#sfx-toggle');
  let sfxEnabled = true;
  let audioCtx = null;

  function ensureAudio() {
    if (!sfxEnabled) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playTone({ freq = 420, endFreq = 680, dur = 0.08, type = 'square', gain = 0.055 } = {}) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    vol.gain.setValueAtTime(gain, now);
    vol.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(vol);
    vol.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  function playPop() { playTone({ freq: 340, endFreq: 760, dur: 0.075, type: 'triangle', gain: 0.08 }); }
  function playCrumple() {
    playTone({ freq: 240, endFreq: 90, dur: 0.14, type: 'sawtooth', gain: 0.05 });
    setTimeout(() => playTone({ freq: 180, endFreq: 70, dur: 0.09, type: 'square', gain: 0.04 }), 70);
  }
  function playBoom() {
    playTone({ freq: 200, endFreq: 55, dur: 0.22, type: 'sawtooth', gain: 0.07 });
    setTimeout(() => playTone({ freq: 520, endFreq: 1040, dur: 0.14, type: 'triangle', gain: 0.06 }), 40);
  }
  function playSwitch(on) {
    playTone({ freq: on ? 380 : 620, endFreq: on ? 780 : 280, dur: 0.11, type: 'square', gain: 0.045 });
  }

  sfxBtn?.addEventListener('click', () => {
    sfxEnabled = !sfxEnabled;
    sfxBtn.setAttribute('aria-pressed', String(sfxEnabled));
    sfxBtn.textContent = sfxEnabled ? 'SFX: ON' : 'SFX: OFF';
    if (sfxEnabled) playPop();
    bumpInteraction();
  });

  // ---------- Live Palette Helper ----------
  function getPaletteColors() {
    const cs = getComputedStyle(document.body);
    return [
      cs.getPropertyValue('--accent-1').trim() || '#ffe135',
      cs.getPropertyValue('--accent-2').trim() || '#38d6ff',
      cs.getPropertyValue('--accent-3-active').trim() || '#ff5c8d',
      cs.getPropertyValue('--accent-4').trim() || '#47f0a1',
      cs.getPropertyValue('--accent-5').trim() || '#a882ff',
      '#000000'
    ];
  }

  // ---------- Interaction Counter + Combo Badge ----------
  const countEl = $('#interaction-count');
  const chipEl = $('#interaction-chip');
  const comboEl = $('#combo-badge');
  let totalInteractions = 0;
  let combo = 0;
  let comboTimer = null;

  function bumpInteraction(amount = 1) {
    totalInteractions += amount;
    if (countEl) countEl.textContent = String(totalInteractions);
    if (chipEl) {
      chipEl.classList.remove('bump');
      void chipEl.offsetWidth;
      chipEl.classList.add('bump');
      setTimeout(() => chipEl.classList.remove('bump'), 180);
    }
    combo = Math.min(99, combo + 1);
    if (comboEl) {
      comboEl.textContent = `COMBO ×${combo}`;
      comboEl.style.background = combo >= 5 ? 'var(--accent-3-active)' : 'var(--ink)';
      comboEl.style.color = combo >= 5 ? '#000' : '#fff';
    }
    clearTimeout(comboTimer);
    comboTimer = setTimeout(() => {
      combo = 0;
      if (comboEl) {
        comboEl.textContent = 'COMBO ×1';
        comboEl.style.background = 'var(--ink)';
        comboEl.style.color = '#fff';
      }
    }, 1500);
  }

  // ---------- Real-time FPS Readout ----------
  const fpsEl = $('#fps-readout');
  let fpsFrames = 0;
  let fpsLast = performance.now();
  function fpsLoop(now) {
    fpsFrames++;
    if (now - fpsLast >= 650) {
      const fps = Math.min(120, Math.round((fpsFrames * 1000) / (now - fpsLast)));
      if (fpsEl) fpsEl.textContent = `${fps}fps`;
      fpsFrames = 0;
      fpsLast = now;
    }
    requestAnimationFrame(fpsLoop);
  }
  requestAnimationFrame(fpsLoop);

  // ---------- Toast Notifications ----------
  const toastStack = $('#toast-stack');
  function showToast(msg, variant = '') {
    if (!toastStack) return;
    const el = document.createElement('div');
    el.className = `toast ${variant ? `toast--${variant}` : ''}`;
    el.textContent = msg;
    toastStack.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity 180ms ease, transform 180ms ease';
      el.style.opacity = '0';
      el.style.transform = 'translateX(20px)';
      setTimeout(() => el.remove(), 200);
    }, 2600);
  }

  // ---------- Comic Stamp Popup ----------
  const stampWords = ['POW!', 'BANG!', 'LNWZA!', 'SNAP!', 'BOOM!', 'NICE!', 'ZAP!', 'POP!'];
  function spawnStamp(x, y, text) {
    const el = document.createElement('div');
    el.className = 'stamp-pop';
    el.textContent = text || stampWords[Math.floor(Math.random() * stampWords.length)];
    const colors = getPaletteColors().slice(0, 4);
    el.style.background = colors[Math.floor(Math.random() * colors.length)];
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 700);
  }

  // ---------- Global Square Confetti Canvas ----------
  const fxCanvas = $('#fx-canvas');
  const fxCtx = fxCanvas?.getContext('2d');
  const confetti = [];

  function resizeFx() {
    if (!fxCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = window.innerWidth * dpr;
    fxCanvas.height = window.innerHeight * dpr;
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeFx();
  window.addEventListener('resize', resizeFx);

  function burstConfetti(x, y, count = 26, power = 9) {
    const colors = getPaletteColors();
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const speed = (0.35 + Math.random() * 0.9) * power;
      confetti.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - Math.random() * 3.5,
        size: 6 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.32,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
        decay: 0.014 + Math.random() * 0.012
      });
    }
  }

  function renderConfetti() {
    if (fxCtx) {
      fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (let i = confetti.length - 1; i >= 0; i--) {
        const p = confetti[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28;
        p.vx *= 0.985;
        p.rot += p.vrot;
        p.life -= p.decay;
        if (p.life <= 0) {
          confetti.splice(i, 1);
          continue;
        }
        fxCtx.save();
        fxCtx.globalAlpha = Math.max(0, p.life);
        fxCtx.translate(p.x, p.y);
        fxCtx.rotate(p.rot);
        fxCtx.fillStyle = p.color;
        fxCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        fxCtx.lineWidth = 2;
        fxCtx.strokeStyle = '#000';
        fxCtx.strokeRect(-p.size / 2, -p.size / 2, p.size, p.size);
        fxCtx.restore();
      }
    }
    requestAnimationFrame(renderConfetti);
  }
  requestAnimationFrame(renderConfetti);

  // Subtle mini square spark on blank clicks
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('input, textarea, select')) return;
    if (Math.random() < 0.85) burstConfetti(e.clientX, e.clientY, 5, 4.2);
  });

  // ---------- Scroll Progress Bar ----------
  const progressBar = $('#scroll-progress-bar');
  function updateScrollBar() {
    const scrollTop = window.scrollY;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (progressBar) progressBar.style.width = `${Math.min(100, (scrollTop / max) * 100)}%`;
  }
  window.addEventListener('scroll', updateScrollBar, { passive: true });
  updateScrollBar();

  // ---------- Mobile Menu ----------
  const menuToggle = $('#menu-toggle');
  const mobileMenu = $('#mobile-menu');
  menuToggle?.addEventListener('click', () => {
    const open = mobileMenu.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.textContent = open ? 'CLOSE' : 'MENU';
    playPop();
  });
  $$('#mobile-menu a').forEach((link) => {
    link.addEventListener('click', () => {
      mobileMenu?.classList.remove('is-open');
      menuToggle?.setAttribute('aria-expanded', 'false');
      if (menuToggle) menuToggle.textContent = 'MENU';
    });
  });

  // ---------- Hero Confetti Button ----------
  $('#hero-confetti-btn')?.addEventListener('click', (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    burstConfetti(r.left + r.width / 2, r.top + r.height / 2, 42, 12);
    spawnStamp(r.left + r.width / 2, r.top, 'HELLOLNWZA!');
    playBoom();
    bumpInteraction();
    showToast('BOOM! เปิดโหมดสนุกเต็มพิกัดแล้ว', 'pink');
  });

  // ---------- Draggable Hero Sticker Board ----------
  const arena = $('#sticker-arena');
  const dragStatus = $('#drag-status');
  const resetStickersBtn = $('#reset-stickers-btn');
  const stickers = $$('.sticker', arena || document);
  const initialPositions = new Map();
  let dragCount = 0;
  let zCounter = 10;

  function saveInitialPositions() {
    if (!arena) return;
    const ar = arena.getBoundingClientRect();
    stickers.forEach((st) => {
      const sr = st.getBoundingClientRect();
      initialPositions.set(st, {
        left: sr.left - ar.left,
        top: sr.top - ar.top
      });
    });
  }
  window.addEventListener('load', saveInitialPositions);

  stickers.forEach((st) => {
    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;

    st.addEventListener('pointerdown', (e) => {
      if (!arena) return;
      dragging = true;
      const ar = arena.getBoundingClientRect();
      const sr = st.getBoundingClientRect();
      offsetX = e.clientX - sr.left;
      offsetY = e.clientY - sr.top;
      st.style.right = 'auto';
      st.style.bottom = 'auto';
      st.style.left = `${sr.left - ar.left}px`;
      st.style.top = `${sr.top - ar.top}px`;
      st.style.zIndex = String(++zCounter);
      st.classList.add('is-dragging');
      st.setPointerCapture(e.pointerId);
      playTone({ freq: 520, endFreq: 680, dur: 0.05, type: 'triangle', gain: 0.05 });
    });

    st.addEventListener('pointermove', (e) => {
      if (!dragging || !arena) return;
      const ar = arena.getBoundingClientRect();
      const x = Math.max(4, Math.min(ar.width - st.offsetWidth - 4, e.clientX - ar.left - offsetX));
      const y = Math.max(4, Math.min(ar.height - st.offsetHeight - 44, e.clientY - ar.top - offsetY));
      st.style.left = `${x}px`;
      st.style.top = `${y}px`;
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      st.classList.remove('is-dragging');
      try { st.releasePointerCapture(e.pointerId); } catch {}
      dragCount++;
      if (dragStatus) dragStatus.textContent = `Drag count: ${dragCount}`;
      bumpInteraction();
      playPop();
    }
    st.addEventListener('pointerup', endDrag);
    st.addEventListener('pointercancel', endDrag);
  });

  resetStickersBtn?.addEventListener('click', () => {
    stickers.forEach((st) => {
      const pos = initialPositions.get(st);
      if (pos) {
        st.style.transition = 'left 260ms cubic-bezier(0.2,1.3,0.4,1), top 260ms cubic-bezier(0.2,1.3,0.4,1)';
        st.style.right = 'auto';
        st.style.left = `${pos.left}px`;
        st.style.top = `${pos.top}px`;
        setTimeout(() => { st.style.transition = ''; }, 280);
      }
    });
    playPop();
    bumpInteraction();
    showToast('จัดเรียงสติกเกอร์ให้เป๊ะแล้ว!', 'cyan');
  });

  // ---------- 01A: Tile Sparks Button Canvas ----------
  function initCanvasButton(btnId, canvasId, clicksId, setup) {
    const btn = $(btnId);
    const canvas = $(canvasId);
    const clicksEl = $(clicksId);
    if (!btn || !canvas) return;
    const ctx = canvas.getContext('2d');
    let w = 240, h = 76;
    let pointer = { x: w / 2, y: h / 2, inside: false };
    let hits = 0;

    function resize() {
      const r = btn.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    const api = setup({
      getSize: () => ({ w, h }),
      getPointer: () => pointer,
      ctx
    });

    btn.addEventListener('pointerenter', (e) => {
      const r = btn.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top, inside: true };
      api.onEnter?.(pointer);
    });
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top, inside: true };
      api.onMove?.(pointer);
    });
    btn.addEventListener('pointerleave', () => {
      pointer.inside = false;
      api.onLeave?.();
    });
    btn.addEventListener('click', (e) => {
      hits++;
      if (clicksEl) clicksEl.textContent = `${hits} ${hits === 1 ? 'hit' : 'hits'}`;
      const r = btn.getBoundingClientRect();
      const px = e.clientX ? e.clientX - r.left : w / 2;
      const py = e.clientY ? e.clientY - r.top : h / 2;
      api.onClick?.({ x: px, y: py });
      burstConfetti(r.left + px, r.top + py, 14, 7.5);
      playPop();
      bumpInteraction();
    });

    function frame() {
      api.draw();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Tile Sparks
  initCanvasButton('#btn-sparks', '#canvas-sparks', '#sparks-clicks', ({ ctx, getSize, getPointer }) => {
    const tiles = [];
    function spawn(x, y, count = 4, speed = 2.8) {
      const colors = getPaletteColors();
      for (let i = 0; i < count; i++) {
        tiles.push({
          x, y,
          vx: (Math.random() - 0.5) * speed * 2,
          vy: (Math.random() - 0.5) * speed * 2,
          size: 5 + Math.random() * 8,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.25,
          life: 1,
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }
    }
    return {
      onMove: (p) => { if (Math.random() < 0.7) spawn(p.x, p.y, 1, 2.2); },
      onClick: (p) => spawn(p.x, p.y, 22, 6),
      draw: () => {
        const { w, h } = getSize();
        const ptr = getPointer();
        ctx.clearRect(0, 0, w, h);
        if (ptr.inside) {
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fillRect(ptr.x - 42, 0, 84, h);
        }
        for (let i = tiles.length - 1; i >= 0; i--) {
          const t = tiles[i];
          t.x += t.vx; t.y += t.vy; t.rot += t.vrot; t.life -= 0.032;
          if (t.life <= 0) { tiles.splice(i, 1); continue; }
          ctx.save();
          ctx.globalAlpha = t.life;
          ctx.translate(t.x, t.y);
          ctx.rotate(t.rot);
          ctx.fillStyle = t.color;
          ctx.fillRect(-t.size / 2, -t.size / 2, t.size, t.size);
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = '#000';
          ctx.strokeRect(-t.size / 2, -t.size / 2, t.size, t.size);
          ctx.restore();
        }
      }
    };
  });

  // Magnetic Ink Goo
  initCanvasButton('#btn-goo', '#canvas-goo', '#goo-clicks', ({ ctx, getSize, getPointer }) => {
    const blobs = [
      { x: 120, y: 38, r: 34, ease: 0.16 },
      { x: 120, y: 38, r: 24, ease: 0.1 },
      { x: 120, y: 38, r: 16, ease: 0.06 }
    ];
    let shock = 0;
    return {
      onClick: () => { shock = 1; },
      draw: () => {
        const { w, h } = getSize();
        const ptr = getPointer();
        ctx.clearRect(0, 0, w, h);
        const tx = ptr.inside ? ptr.x : w * 0.5 + Math.sin(performance.now() * 0.002) * (w * 0.25);
        const ty = ptr.inside ? ptr.y : h * 0.5 + Math.cos(performance.now() * 0.003) * 10;
        const colors = getPaletteColors();
        blobs.forEach((b, idx) => {
          b.x += (tx - b.x) * b.ease;
          b.y += (ty - b.y) * b.ease;
          ctx.beginPath();
          ctx.fillStyle = idx === 0 ? colors[2] : idx === 1 ? colors[0] : colors[1];
          ctx.arc(b.x, b.y, b.r + (ptr.inside ? 8 : 0) + shock * 28, 0, Math.PI * 2);
          ctx.fill();
        });
        if (shock > 0) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.strokeRect(
            blobs[0].x - (1 - shock) * 120,
            blobs[0].y - (1 - shock) * 40,
            (1 - shock) * 240,
            (1 - shock) * 80
          );
          shock = Math.max(0, shock - 0.05);
        }
      }
    };
  });

  // Particle Pixel Dots
  initCanvasButton('#btn-dots', '#canvas-dots', '#dots-clicks', ({ ctx, getSize, getPointer }) => {
    const dots = [];
    for (let i = 0; i < 28; i++) {
      dots.push({
        x: Math.random() * 260,
        y: Math.random() * 76,
        vx: (Math.random() - 0.5) * 0.9,
        vy: (Math.random() - 0.5) * 0.9,
        s: 4 + Math.random() * 4
      });
    }
    return {
      onClick: (p) => {
        dots.forEach((d) => {
          const dx = d.x - p.x;
          const dy = d.y - p.y;
          const len = Math.max(1, Math.hypot(dx, dy));
          d.vx = (dx / len) * 6;
          d.vy = (dy / len) * 6;
        });
      },
      draw: () => {
        const { w, h } = getSize();
        const ptr = getPointer();
        ctx.clearRect(0, 0, w, h);
        const colors = getPaletteColors();
        dots.forEach((d, idx) => {
          if (ptr.inside) {
            const dx = ptr.x - d.x;
            const dy = ptr.y - d.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 110 && dist > 6) {
              d.vx += (dx / dist) * 0.14;
              d.vy += (dy / dist) * 0.14;
            }
          }
          d.x += d.vx; d.y += d.vy;
          d.vx *= 0.96; d.vy *= 0.96;
          if (d.x < 0 || d.x > w) { d.vx *= -1; d.x = Math.max(0, Math.min(w, d.x)); }
          if (d.y < 0 || d.y > h) { d.vy *= -1; d.y = Math.max(0, Math.min(h, d.y)); }
          ctx.fillStyle = idx % 3 === 0 ? '#000' : idx % 3 === 1 ? '#fff' : colors[0];
          ctx.fillRect(d.x - d.s / 2, d.y - d.s / 2, d.s, d.s);
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 1;
          ctx.strokeRect(d.x - d.s / 2, d.y - d.s / 2, d.s, d.s);
        });
      }
    };
  });

  // ---------- 01B: BONK Stamp Button ----------
  const bonkBtn = $('#btn-bonk');
  bonkBtn?.addEventListener('click', () => {
    const r = bonkBtn.getBoundingClientRect();
    spawnStamp(r.left + r.width / 2, r.top);
    burstConfetti(r.left + r.width / 2, r.top + r.height / 2, 22, 10);
    bonkBtn.animate(
      [
        { transform: 'rotate(0deg) scale(1)' },
        { transform: 'rotate(-6deg) scale(0.92)' },
        { transform: 'rotate(5deg) scale(1.06)' },
        { transform: 'rotate(0deg) scale(1)' }
      ],
      { duration: 260, easing: 'cubic-bezier(0.2, 1.4, 0.4, 1)' }
    );
    playBoom();
    bumpInteraction();
  });

  // ---------- 01C: Hold to Charge Nitro Button ----------
  const chargeBtn = $('#btn-charge');
  const chargeFill = $('#charge-fill');
  const chargeLabel = $('#charge-label');
  let charge = 0;
  let charging = false;
  let chargeRaf = null;

  function updateChargeUI() {
    if (chargeFill) {
      chargeFill.style.width = `${charge}%`;
      chargeFill.classList.toggle('has-width', charge > 0 && charge < 100);
    }
    if (chargeLabel) {
      chargeLabel.textContent = charge >= 100 ? 'OVERDRIVE 100%!' : `กดค้างเพื่อชาร์จ (${Math.round(charge)}%)`;
    }
  }

  function stepCharge() {
    if (charging) {
      charge = Math.min(100, charge + 1.85);
      if (Math.random() < 0.25) {
        playTone({ freq: 220 + charge * 6, endFreq: 260 + charge * 6, dur: 0.04, type: 'square', gain: 0.02 });
      }
      if (charge >= 100) {
        charging = false;
        const r = chargeBtn.getBoundingClientRect();
        burstConfetti(r.left + r.width / 2, r.top + r.height / 2, 56, 13);
        spawnStamp(r.left + r.width / 2, r.top, 'NITRO MAX!');
        document.body.classList.add('shake-screen');
        setTimeout(() => document.body.classList.remove('shake-screen'), 300);
        playBoom();
        bumpInteraction(3);
        showToast('ชาร์จเต็ม 100%! พลังความซนทะลุจอ', 'mint');
        setTimeout(() => { charge = 0; updateChargeUI(); }, 950);
      }
    } else if (charge > 0 && charge < 100) {
      charge = Math.max(0, charge - 2.6);
    }
    updateChargeUI();
    if (charging || (charge > 0 && charge < 100)) {
      chargeRaf = requestAnimationFrame(stepCharge);
    } else {
      chargeRaf = null;
    }
  }

  function startCharge() {
    if (charge >= 100) return;
    charging = true;
    if (!chargeRaf) chargeRaf = requestAnimationFrame(stepCharge);
  }
  function stopCharge() { charging = false; }

  chargeBtn?.addEventListener('pointerdown', startCharge);
  chargeBtn?.addEventListener('pointerup', stopCharge);
  chargeBtn?.addEventListener('pointerleave', stopCharge);
  chargeBtn?.addEventListener('pointercancel', stopCharge);

  // ---------- 01D: Playful Dodge Button ----------
  const dodgeBtn = $('#btn-dodge');
  const dodgeArena = $('#dodge-arena');
  const dodgeMode = $('#dodge-mode');
  const dodgeCountEl = $('#dodge-count');
  let dodges = 0;

  function moveDodgeBtn() {
    if (!dodgeBtn || !dodgeArena || !dodgeMode?.checked) return;
    const maxX = Math.max(20, (dodgeArena.clientWidth - dodgeBtn.offsetWidth) / 2 - 8);
    const dir = Math.random() > 0.5 ? 1 : -1;
    const tx = dir * (28 + Math.random() * maxX);
    dodgeBtn.style.transform = `translate(${Math.round(tx)}px, ${Math.round((Math.random() - 0.5) * 10)}px) rotate(${Math.round((Math.random() - 0.5) * 10)}deg)`;
    dodges++;
    if (dodgeCountEl) dodgeCountEl.textContent = `หนีไป ${dodges} ครั้ง`;
    playTone({ freq: 620, endFreq: 860, dur: 0.06, type: 'triangle', gain: 0.035 });
  }

  dodgeBtn?.addEventListener('pointerenter', moveDodgeBtn);
  dodgeMode?.addEventListener('change', () => {
    if (!dodgeMode.checked && dodgeBtn) dodgeBtn.style.transform = 'translate(0, 0)';
    playPop();
    bumpInteraction();
  });
  dodgeBtn?.addEventListener('click', () => {
    const r = dodgeBtn.getBoundingClientRect();
    burstConfetti(r.left + r.width / 2, r.top + r.height / 2, 26, 9);
    spawnStamp(r.left + r.width / 2, r.top, 'CAUGHT!');
    playBoom();
    bumpInteraction(2);
    showToast('เทพมาก! กดจับปุ่มจอมซนได้สำเร็จ', 'cyan');
  });

  // ---------- 02: Delete Animation UI (Crumple to Trash) ----------
  const initialTrashFiles = [
    { id: 'f1', ext: 'HTML', name: 'boring_gray_site.html', size: '12 KB · ไม่มีชีวิตชีวา', color: '#ffe135' },
    { id: 'f2', ext: 'CSS', name: 'no_hover_button.css', size: '4 KB · นิ่งเป็นหิน', color: '#38d6ff' },
    { id: 'f3', ext: 'FIG', name: 'tiny_1px_shadow.fig', size: '1.8 MB · เงาบางจนมองไม่เห็น', color: '#ff5c8d' },
    { id: 'f4', ext: 'ZIP', name: 'static_template.zip', size: '840 KB · กดแล้วไม่เด้ง', color: '#a882ff' }
  ];
  let trashItems = [...initialTrashFiles];
  let deletedCount = 0;

  const trashListEl = $('#trash-list');
  const trashBinEl = $('#trash-bin');
  const trashCountEl = $('#trash-count');
  const restoreBtn = $('#restore-trash-btn');

  function renderTrashList() {
    if (!trashListEl) return;
    trashListEl.innerHTML = '';
    if (trashItems.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'trash-empty';
      empty.textContent = 'สะอาดเอี่ยม! ความน่าเบื่อถูกลบหมดแล้ว';
      trashListEl.appendChild(empty);
      return;
    }
    trashItems.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'trash-item';
      row.dataset.id = item.id;
      row.innerHTML = `
        <div class="trash-item__info">
          <div class="trash-item__icon" style="background:${item.color}">${item.ext}</div>
          <div style="min-width:0">
            <div class="trash-item__name">${item.name}</div>
            <div class="trash-item__size">${item.size}</div>
          </div>
        </div>
        <button type="button" class="btn btn--pink btn--sm" data-delete-id="${item.id}">ลบ!</button>
      `;
      trashListEl.appendChild(row);
    });
  }

  trashListEl?.addEventListener('click', (e) => {
    const delBtn = e.target.closest('[data-delete-id]');
    if (!delBtn || !trashBinEl) return;
    const id = delBtn.dataset.deleteId;
    const row = delBtn.closest('.trash-item');
    const item = trashItems.find((x) => x.id === id);
    if (!row || !item) return;

    const rr = row.getBoundingClientRect();
    const br = trashBinEl.getBoundingClientRect();
    playCrumple();
    trashBinEl.classList.add('is-open');

    // Create flying crumpled ghost card
    const ghost = document.createElement('div');
    ghost.className = 'crumple-ghost';
    ghost.textContent = item.ext;
    ghost.style.background = item.color;
    ghost.style.left = `${rr.left + rr.width / 2 - 24}px`;
    ghost.style.top = `${rr.top + rr.height / 2 - 14}px`;
    document.body.appendChild(ghost);

    const dx = br.left + br.width / 2 - (rr.left + rr.width / 2);
    const dy = br.top + 8 - (rr.top + rr.height / 2);
    ghost.animate(
      [
        { transform: 'translate(0, 0) scale(1.2) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx * 0.55}px, ${dy - 70}px) scale(0.95) rotate(180deg)`, opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.35) rotate(420deg)`, opacity: 0.2 }
      ],
      { duration: 480, easing: 'cubic-bezier(0.35, 0, 0.7, 0.5)' }
    );

    row.classList.add('is-crumpling');
    setTimeout(() => {
      ghost.remove();
      trashBinEl.classList.remove('is-open');
      trashBinEl.classList.add('is-shake');
      burstConfetti(br.left + br.width / 2, br.top + 10, 10, 5.5);
      setTimeout(() => trashBinEl.classList.remove('is-shake'), 340);

      trashItems = trashItems.filter((x) => x.id !== id);
      deletedCount++;
      if (trashCountEl) trashCountEl.textContent = `ลบไปแล้ว ${deletedCount} ไฟล์`;
      renderTrashList();
      bumpInteraction();
    }, 430);
  });

  restoreBtn?.addEventListener('click', () => {
    trashItems = [...initialTrashFiles];
    renderTrashList();
    playPop();
    bumpInteraction();
    showToast('กู้ไฟล์กลับมาให้กดขยำเล่นใหม่แล้ว!', 'mint');
  });

  renderTrashList();

  // ---------- 03: Pixel Canvas Switch (Sun <-> Moon / Hyper Mode) ----------
  const switchBtn = $('#pixel-switch');
  const switchCanvas = $('#canvas-pixel-switch');
  const switchBadge = $('#switch-mode-badge');
  let isHyper = false;

  if (switchBtn && switchCanvas) {
    const sctx = switchCanvas.getContext('2d');
    const SW = 240, SH = 96;
    const sunMask = [
      '000010000',
      '010010010',
      '001111100',
      '001111100',
      '111111111',
      '001111100',
      '001111100',
      '010010010',
      '000010000'
    ];
    const moonMask = [
      '000111100',
      '001111000',
      '011110000',
      '011100000',
      '011100000',
      '011100000',
      '011110001',
      '001111011',
      '000111100'
    ];

    function maskPoints(mask, offsetX, offsetY, cell = 7) {
      const pts = [];
      for (let r = 0; r < mask.length; r++) {
        for (let c = 0; c < mask[r].length; c++) {
          if (mask[r][c] === '1') {
            pts.push({ x: offsetX + c * cell, y: offsetY + r * cell });
          }
        }
      }
      return pts;
    }

    const sunPts = maskPoints(sunMask, 28, 17, 7);
    const moonPts = maskPoints(moonMask, 148, 17, 7);
    const totalPts = Math.max(sunPts.length, moonPts.length);
    const pixels = Array.from({ length: totalPts }, (_, i) => {
      const s = sunPts[i % sunPts.length];
      return { x: s.x, y: s.y, tx: s.x, ty: s.y, vx: 0, vy: 0, delay: (i % 7) * 0.02 };
    });

    function setSwitchState(next) {
      isHyper = next;
      switchBtn.classList.toggle('is-hyper', isHyper);
      switchBtn.setAttribute('aria-checked', String(isHyper));
      document.body.dataset.hyper = isHyper ? 'on' : 'off';
      if (switchBadge) {
        switchBadge.textContent = isHyper ? 'MODE: HYPER POP' : 'MODE: CALM BRIGHT';
        switchBadge.className = isHyper ? 'brutal-tag brutal-tag--pink' : 'brutal-tag';
      }
      const target = isHyper ? moonPts : sunPts;
      pixels.forEach((p, i) => {
        const dest = target[i % target.length];
        p.tx = dest.x;
        p.ty = dest.y;
        p.vx += (Math.random() - 0.5) * 9;
        p.vy += (Math.random() - 0.5) * 9;
      });
      const r = switchBtn.getBoundingClientRect();
      burstConfetti(r.left + r.width / 2, r.top + r.height / 2, 18, 7);
      playSwitch(isHyper);
      bumpInteraction();
      showToast(isHyper ? 'เปิดโหมด HYPER POP พื้นหลังมีชีวิต!' : 'กลับสู่โหมด Calm Bright สบายตา', isHyper ? 'pink' : 'cyan');
    }

    switchBtn.addEventListener('click', () => setSwitchState(!isHyper));

    function drawSwitch() {
      sctx.clearRect(0, 0, SW, SH);

      // Subtle track marks
      sctx.fillStyle = isHyper ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.1)';
      for (let x = 14; x < SW - 10; x += 18) {
        sctx.fillRect(x, 8, 4, 4);
        sctx.fillRect(x, SH - 12, 4, 4);
      }

      // Draw pixel particles with spring motion
      const colors = getPaletteColors();
      const pxColor = isHyper ? colors[0] : '#ffe135';
      pixels.forEach((p) => {
        p.vx += (p.tx - p.x) * 0.14;
        p.vy += (p.ty - p.y) * 0.14;
        p.vx *= 0.72;
        p.vy *= 0.72;
        p.x += p.vx;
        p.y += p.vy;
        sctx.fillStyle = pxColor;
        sctx.fillRect(p.x, p.y, 7, 7);
        sctx.strokeStyle = '#000';
        sctx.lineWidth = 1.5;
        sctx.strokeRect(p.x, p.y, 7, 7);
      });

      // Label inside switch opposite to icon
      sctx.font = '700 14px "Mali", cursive, sans-serif';
      sctx.fillStyle = isHyper ? '#ffffff' : '#000000';
      sctx.textBaseline = 'middle';
      sctx.fillText(isHyper ? 'HYPER' : 'CALM', isHyper ? 42 : 148, SH / 2);

      requestAnimationFrame(drawSwitch);
    }
    requestAnimationFrame(drawSwitch);
  }

  // ---------- 04: Live 3-Color Palette Switcher ----------
  const paletteCards = $$('[data-set-palette]');
  const activePaletteLabel = $('#active-palette-label');
  const paletteNames = {
    sunburst: 'SUNBURST POP',
    mint: 'MINT VOLT',
    berry: 'BERRY POP',
    sky: 'SKY BANG'
  };

  paletteCards.forEach((card) => {
    card.addEventListener('click', () => {
      const pal = card.dataset.setPalette;
      document.body.dataset.palette = pal;
      paletteCards.forEach((c) => c.classList.toggle('is-active', c === card));
      if (activePaletteLabel) activePaletteLabel.textContent = paletteNames[pal] || pal.toUpperCase();
      const r = card.getBoundingClientRect();
      burstConfetti(r.left + r.width / 2, r.top + r.height / 2, 22, 8);
      playPop();
      bumpInteraction();
      showToast(`เปลี่ยนเป็นชุดสี ${paletteNames[pal]} แล้ว!`, 'mint');
    });
  });

  const accent3Toggle = $('#accent3-toggle');
  accent3Toggle?.addEventListener('click', () => {
    const isOn = document.body.dataset.accent3 !== 'off';
    const next = isOn ? 'off' : 'on';
    document.body.dataset.accent3 = next;
    accent3Toggle.setAttribute('aria-pressed', String(next === 'on'));
    accent3Toggle.textContent = next === 'on' ? 'สีที่ 3: ON' : 'สีที่ 3: OFF';
    playPop();
    bumpInteraction();
    showToast(next === 'on' ? 'เปิดสีหยุดสายตาที่ 3 แล้ว!' : 'ปิดสีที่ 3 เพื่อเทียบความเรียบ', 'cyan');
  });

  // ---------- 05: Copy CSS Token ----------
  const copyBtn = $('#copy-css-btn');
  const copyStatus = $('#copy-status');
  const tokenSnippet = `.btn-hellolnwza {
  border: 3px solid #000000;
  box-shadow: 4px 4px 0 #000000;
  border-radius: 0px;
  background: var(--accent-1);
  transition: transform 90ms ease, box-shadow 90ms ease;
}

.btn-hellolnwza:active {
  transform: translate(4px, 4px);
  box-shadow: 0 0 0 #000000;
}`;

  copyBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(tokenSnippet);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = tokenSnippet;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    copyBtn.textContent = 'คัดลอกสำเร็จ! ✓';
    if (copyStatus) copyStatus.textContent = 'COPIED ✓';
    const r = copyBtn.getBoundingClientRect();
    burstConfetti(r.left + r.width / 2, r.top + r.height / 2, 16, 7);
    playPop();
    bumpInteraction();
    showToast('คัดลอก CSS Token เรียบร้อย!', 'mint');
    setTimeout(() => {
      copyBtn.textContent = 'คัดลอก CSS Token';
      if (copyStatus) copyStatus.textContent = 'READY';
    }, 1800);
  });

  // ---------- 06: Say Hello Form ----------
  const helloForm = $('#hello-form');
  helloForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput = $('#sender-name');
    const name = nameInput?.value.trim();
    if (!name) {
      nameInput?.focus();
      showToast('ใส่ชื่อก่อนกดส่งนะครับ!', 'pink');
      playTone({ freq: 220, endFreq: 160, dur: 0.12, type: 'square', gain: 0.05 });
      return;
    }
    const btn = $('#submit-hello-btn');
    const r = btn.getBoundingClientRect();
    burstConfetti(r.left + r.width / 2, r.top + r.height / 2, 48, 12);
    spawnStamp(r.left + r.width / 2, r.top, `HI ${name.slice(0, 10).toUpperCase()}!`);
    playBoom();
    bumpInteraction(2);
    showToast(`สวัสดีครับคุณ ${name}! ขอบคุณที่แวะมาเล่นกับ Hellolnwza`, 'mint');
    helloForm.reset();
  });

  // ---------- Scroll Reveal & Animated Stats ----------
  const revealEls = $$('.reveal');
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  revealEls.forEach((el) => io.observe(el));

  const statsStrip = $('#stats-strip');
  if (statsStrip) {
    const sio = new IntersectionObserver(
      (entries) => {
        if (!entries.some((en) => en.isIntersecting)) return;
        $$('[data-count-to]', statsStrip).forEach((el) => {
          const target = Number(el.dataset.countTo || 0);
          const suffix = el.dataset.suffix || '';
          if (target === 0) {
            el.textContent = `0${suffix}`;
            return;
          }
          const start = performance.now();
          const dur = 750;
          function tick(now) {
            const p = Math.min(1, (now - start) / dur);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = `${Math.round(target * eased)}${suffix}`;
            if (p < 1) requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        });
        sio.disconnect();
      },
      { threshold: 0.25 }
    );
    sio.observe(statsStrip);
  }

  // ---------- 07: Floating YouTube Mini Music Player ----------
  const ytDock = $('#yt-player-dock');
  const ytCard = $('#yt-card');
  const ytExpandBtn = $('#yt-expand-btn');
  const ytCollapseBtn = $('#yt-collapse-btn');
  const ytPillText = $('#yt-pill-text');
  const ytStatusLabel = $('#yt-status-label');
  const ytTrackTitle = $('#yt-track-title');
  const ytTrackAuthor = $('#yt-track-author');
  const ytOpenLink = $('#yt-open-link');
  const ytPlayBtn = $('#yt-play-btn');
  const ytMuteBtn = $('#yt-mute-btn');
  const ytVolSlider = $('#yt-volume-slider');
  const ytLoopBtn = $('#yt-loop-btn');
  const ytUrlForm = $('#yt-url-form');
  const ytUrlInput = $('#yt-url-input');

  const DEFAULT_YT_ID = 'NPqtL1dtrlA';
  let currentYtId = DEFAULT_YT_ID;
  let ytPlayer = null;
  let ytReady = false;
  let ytPlaying = false;
  let ytLoop = true;
  let ytMuted = false;

  // Start collapsed on narrow mobile screens so hero stays unobstructed
  function setYtCollapsed(collapsed) {
    if (!ytDock) return;
    ytDock.classList.toggle('is-collapsed', collapsed);
    ytExpandBtn?.setAttribute('aria-expanded', String(!collapsed));
  }
  if (window.innerWidth <= 680) {
    setYtCollapsed(true);
  }

  ytExpandBtn?.addEventListener('click', () => {
    setYtCollapsed(false);
    playPop();
    bumpInteraction();
  });

  ytCollapseBtn?.addEventListener('click', () => {
    setYtCollapsed(true);
    playPop();
    bumpInteraction();
  });

  function extractYouTubeId(input) {
    const raw = (input || '').trim();
    if (!raw) return null;
    if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
    try {
      const url = new URL(raw);
      if (url.hostname === 'youtu.be') {
        const id = url.pathname.replace('/', '').slice(0, 11);
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      if (url.hostname.includes('youtube.com')) {
        const v = url.searchParams.get('v');
        if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
        const m = url.pathname.match(/\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
        if (m) return m[1];
      }
    } catch {
      const fallback = raw.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
      if (fallback) return fallback[1];
    }
    return null;
  }

  function updateYtPlayingUI(playing, labelOverride) {
    ytPlaying = playing;
    ytCard?.classList.toggle('is-playing', playing);
    ytExpandBtn?.classList.toggle('is-playing', playing);
    if (ytPlayBtn) {
      ytPlayBtn.classList.toggle('is-playing', playing);
      ytPlayBtn.textContent = playing ? '⏸ PAUSE' : '▶ PLAY';
    }
    if (ytStatusLabel) {
      ytStatusLabel.textContent = labelOverride || (playing ? 'NOW PLAYING' : 'YOUTUBE PLAYER');
    }
    if (ytPillText) {
      ytPillText.textContent = playing ? 'กำลังเล่นเพลง ♪' : 'เพลง · PLAY';
    }
  }

  async function fetchYtMeta(videoId) {
    if (ytOpenLink) ytOpenLink.href = `https://youtu.be/${videoId}`;
    try {
      const res = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
      if (!res.ok) return;
      const data = await res.json();
      if (ytTrackTitle && data.title) ytTrackTitle.textContent = data.title;
      if (ytTrackAuthor && data.author_name) ytTrackAuthor.textContent = data.author_name;
    } catch {
      // Fallback to YouTube player's internal title if available
      try {
        const info = ytPlayer?.getVideoData?.();
        if (info?.title && ytTrackTitle) ytTrackTitle.textContent = info.title;
        if (info?.author && ytTrackAuthor) ytTrackAuthor.textContent = info.author;
      } catch {}
    }
  }

  if (ytDock && $('#yt-player-mount')) {
    function createYtPlayer() {
      if (!window.YT || !window.YT.Player || ytPlayer) return;
      ytPlayer = new window.YT.Player('yt-player-mount', {
        videoId: currentYtId,
        playerVars: {
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          origin: window.location.origin
        },
        events: {
          onReady: (ev) => {
            ytReady = true;
            const vol = Number(ytVolSlider?.value ?? 70);
            ev.target.setVolume(vol);
            if (ytStatusLabel) ytStatusLabel.textContent = 'READY · กด PLAY';
          },
          onStateChange: (ev) => {
            const S = window.YT.PlayerState;
            if (ev.data === S.PLAYING) {
              updateYtPlayingUI(true);
              try {
                const info = ev.target.getVideoData?.();
                if (info?.title && ytTrackTitle) ytTrackTitle.textContent = info.title;
                if (info?.author && ytTrackAuthor) ytTrackAuthor.textContent = info.author;
              } catch {}
            } else if (ev.data === S.PAUSED) {
              updateYtPlayingUI(false, 'PAUSED');
            } else if (ev.data === S.BUFFERING) {
              updateYtPlayingUI(false, 'LOADING...');
            } else if (ev.data === S.ENDED) {
              if (ytLoop) {
                ev.target.seekTo(0);
                ev.target.playVideo();
              } else {
                updateYtPlayingUI(false, 'ENDED');
              }
            }
          },
          onError: (ev) => {
            updateYtPlayingUI(false, 'EMBED ERROR');
            const code = ev.data;
            if (code === 101 || code === 150) {
              showToast('คลิปนี้เจ้าของปิดการฝัง — ลองเปิดบน YouTube หรือวางลิงก์อื่นครับ', 'pink');
            } else {
              showToast('โหลดคลิป YouTube ไม่สำเร็จ ลองตรวจสอบลิงก์อีกครั้งครับ', 'pink');
            }
          }
        }
      });
    }

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') prevReady();
      createYtPlayer();
    };

    if (window.YT && window.YT.Player) {
      createYtPlayer();
    } else {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }

    ytPlayBtn?.addEventListener('click', () => {
      if (!ytReady || !ytPlayer) {
        showToast('กำลังเชื่อมต่อ YouTube รอสักครู่นะครับ...', 'cyan');
        return;
      }
      if (ytPlaying) {
        ytPlayer.pauseVideo();
      } else {
        ytPlayer.playVideo();
      }
      bumpInteraction();
    });

    ytMuteBtn?.addEventListener('click', () => {
      ytMuted = !ytMuted;
      ytMuteBtn.setAttribute('aria-pressed', String(ytMuted));
      ytMuteBtn.textContent = ytMuted ? '🔇' : '🔊';
      if (ytReady && ytPlayer) {
        if (ytMuted) ytPlayer.mute();
        else ytPlayer.unMute();
      }
      bumpInteraction();
    });

    ytVolSlider?.addEventListener('input', (e) => {
      const vol = Number(e.target.value);
      if (ytReady && ytPlayer) {
        ytPlayer.setVolume(vol);
        if (vol === 0 && !ytMuted) {
          ytMuted = true;
          ytMuteBtn?.setAttribute('aria-pressed', 'true');
          if (ytMuteBtn) ytMuteBtn.textContent = '🔇';
        } else if (vol > 0 && ytMuted) {
          ytMuted = false;
          ytPlayer.unMute();
          ytMuteBtn?.setAttribute('aria-pressed', 'false');
          if (ytMuteBtn) ytMuteBtn.textContent = '🔊';
        }
      }
    });

    ytLoopBtn?.addEventListener('click', () => {
      ytLoop = !ytLoop;
      ytLoopBtn.setAttribute('aria-pressed', String(ytLoop));
      showToast(ytLoop ? 'เปิดเล่นวนซ้ำ (Loop: ON)' : 'ปิดเล่นวนซ้ำ (Loop: OFF)', 'cyan');
      bumpInteraction();
    });

    ytUrlForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = extractYouTubeId(ytUrlInput?.value);
      if (!id) {
        showToast('วางลิงก์ YouTube หรือรหัสวิดีโอ 11 ตัวให้ถูกต้องนะครับ', 'pink');
        return;
      }
      currentYtId = id;
      fetchYtMeta(id);
      if (ytReady && ytPlayer) {
        ytPlayer.loadVideoById(id);
      }
      if (ytUrlInput) ytUrlInput.value = '';
      showToast('เปลี่ยนเพลง YouTube เรียบร้อย! 🎶', 'mint');
      bumpInteraction();
    });
  }
})();
