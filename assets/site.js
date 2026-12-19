/* Download area: temporarily set to "Em breve".
   When ready to re-enable live GitHub release downloads, restore the fetch block. */
(function () {
  'use strict';
  const main = document.getElementById('dl-main');
  const more = document.getElementById('dl-more');
  const info = document.getElementById('dl-info');
  if (main) {
    main.textContent = 'Em breve';
    main.setAttribute('aria-disabled', 'true');
  }
  if (more) more.hidden = true;
  if (info) info.textContent = 'O download será liberado em breve.';
})();

/* Interactive crystal environment: reactive low-poly mesh with magnetic cursor
   pull, click shockwave pulses, drifting particles, spotlight orb, card glow,
   subtle 3D screenshot tilt, and scroll reveals. Honors prefers-reduced-motion. */
(function () {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- scroll reveals -------------------------------------------------------
  const reveals = document.querySelectorAll('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      }
    }, { threshold: 0.1 });
    reveals.forEach((el) => io.observe(el));
  }

  // ---- bento card spotlight -------------------------------------------------
  document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  // ---- hero screenshot subtle 3D tilt ---------------------------------------
  const stage = document.getElementById('stage');
  const shot = document.getElementById('shot-tilt');
  if (stage && shot && !reduced) {
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      shot.style.transform = `rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6.5).toFixed(2)}deg)`;
    });
    stage.addEventListener('pointerleave', () => {
      shot.style.transform = '';
    });
  }

  // ---- interactive crystal mesh + particles + shockwaves --------------------
  const canvas = document.getElementById('bg-canvas');
  const orb = document.getElementById('bg-orb');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0;
  let h = 0;
  let dpr = 1;
  let pts = [];
  let sparks = [];
  let pulses = [];
  const target = { x: 0.5, y: 0.32 };
  const smooth = { x: 0.5, y: 0.32 };

  function seed() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cols = Math.max(8, Math.round(w / 140));
    const rows = Math.max(6, Math.round(h / 130));
    const cellW = w / (cols - 1);
    const cellH = h / (rows - 1);
    pts = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const edge = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
        const jx = edge ? 0 : (Math.random() - 0.5) * cellW * 0.68;
        const jy = edge ? 0 : (Math.random() - 0.5) * cellH * 0.68;
        pts.push({
          bx: c * cellW + jx,
          by: r * cellH + jy,
          x: c * cellW + jx,
          y: r * cellH + jy,
          edge,
          phase: Math.random() * Math.PI * 2,
          speed: 0.32 + Math.random() * 0.38,
          amp: edge ? 0 : 12 + Math.random() * 14,
          cols,
          rows,
        });
      }
    }

    const sparkCount = Math.min(48, Math.max(22, Math.round((w * h) / 36000)));
    sparks = Array.from({ length: sparkCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.0 + Math.random() * 2.2,
      vy: -(0.14 + Math.random() * 0.34),
      vx: (Math.random() - 0.5) * 0.16,
      phase: Math.random() * Math.PI * 2,
      hue: Math.random() > 0.35 ? '192,132,252' : '96,165,250',
    }));
  }

  function idx(r, c, cols) { return r * cols + c; }

  function drawTri(a, b, c, t, mx, my) {
    const cx = (a.x + b.x + c.x) / 3;
    const cy = (a.y + b.y + c.y) / 3;
    const dist = Math.hypot(cx - mx, cy - my);
    const glow = Math.max(0, 1 - dist / 340);

    // Expanding click shockwave glow
    let waveHit = 0;
    for (let i = 0; i < pulses.length; i++) {
      const p = pulses[i];
      const pd = Math.abs(Math.hypot(cx - p.x, cy - p.y) - p.radius);
      if (pd < 110) {
        waveHit = Math.max(waveHit, (1 - pd / 110) * p.life);
      }
    }

    const shimmer = 0.5 + 0.5 * Math.sin(t * 0.65 + cx * 0.009 + cy * 0.007);
    const alpha = 0.042 + shimmer * 0.046 + glow * 0.16 + waveHit * 0.24;
    const blueMix = Math.max(0, Math.min(1, cx / Math.max(1, w)));
    const r = Math.round(78 + (42 - 78) * blueMix + glow * 92 + waveHit * 110);
    const g = Math.round(38 + (92 - 38) * blueMix + glow * 44 + waveHit * 55);
    const bl = Math.round(168 + (225 - 168) * blueMix + glow * 75 + waveHit * 80);

    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.fillStyle = `rgba(${r},${g},${bl},${Math.min(0.45, alpha).toFixed(4)})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(196,176,255,${Math.min(0.55, 0.075 + glow * 0.22 + waveHit * 0.32).toFixed(4)})`;
    ctx.lineWidth = glow > 0.25 || waveHit > 0.2 ? 1.15 : 0.75;
    ctx.stroke();
  }

  function render(now) {
    const t = now * 0.001;
    smooth.x += (target.x - smooth.x) * 0.08;
    smooth.y += (target.y - smooth.y) * 0.08;
    const mx = smooth.x * w;
    const my = smooth.y * h;

    if (orb && !reduced) {
      orb.style.transform = `translate3d(${mx.toFixed(1)}px, ${my.toFixed(1)}px, 0)`;
    }

    ctx.clearRect(0, 0, w, h);
    if (!pts.length) return;
    const cols = pts[0].cols;
    const rows = pts[0].rows;

    // Update shockwave pulses
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      p.radius += 11;
      p.life -= 0.014;
      if (p.life <= 0) pulses.splice(i, 1);
    }

    // Update vertices with ambient drift + magnetic pointer pull
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      let nx = p.bx + Math.sin(t * p.speed + p.phase) * p.amp;
      let ny = p.by + Math.cos(t * p.speed * 0.85 + p.phase) * p.amp;
      if (!p.edge && !reduced) {
        const dx = mx - nx;
        const dy = my - ny;
        const d = Math.hypot(dx, dy);
        if (d < 260 && d > 1) {
          const pull = (1 - d / 260) * 26;
          nx += (dx / d) * pull;
          ny += (dy / d) * pull;
        }
      }
      p.x = nx;
      p.y = ny;
    }

    // Draw crystal facets
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const a = pts[idx(r, c, cols)];
        const b = pts[idx(r, c + 1, cols)];
        const d = pts[idx(r + 1, c, cols)];
        const e = pts[idx(r + 1, c + 1, cols)];
        if ((r + c) % 2 === 0) {
          drawTri(a, b, e, t, mx, my);
          drawTri(a, e, d, t, mx, my);
        } else {
          drawTri(a, b, d, t, mx, my);
          drawTri(b, e, d, t, mx, my);
        }
      }
    }

    // Draw drifting crystal dust sparks
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      if (!reduced) {
        s.x += s.vx;
        s.y += s.vy;
        if (s.y < -10) { s.y = h + 10; s.x = Math.random() * w; }
        if (s.x < -10) s.x = w + 10;
        if (s.x > w + 10) s.x = -10;
      }
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.1 + s.phase));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.hue},${(0.55 * tw).toFixed(3)})`;
      ctx.fill();
    }

    if (!reduced) requestAnimationFrame(render);
  }

  window.addEventListener('resize', () => {
    seed();
    if (reduced) render(0);
  });
  if (!reduced) {
    window.addEventListener('pointermove', (e) => {
      target.x = e.clientX / Math.max(1, w);
      target.y = e.clientY / Math.max(1, h);
    }, { passive: true });
    window.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a, button, summary, details')) return;
      pulses.push({ x: e.clientX, y: e.clientY, radius: 10, life: 1 });
    }, { passive: true });
  }

  seed();
  requestAnimationFrame(render);
})();
