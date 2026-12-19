/* Download area: picks the best file for the visitor's system from the
   latest GitHub release; the arrow button lists every other format. */
(function () {
  'use strict';
  const REPO = 'LuizFps120hz/ametista-launcher';
  const RELEASES = 'https://github.com/' + REPO + '/releases';
  const main = document.getElementById('dl-main');
  const more = document.getElementById('dl-more');
  const menu = document.getElementById('dl-menu');
  const info = document.getElementById('dl-info');

  // ---- system detection -----------------------------------------------------
  const ua = navigator.userAgent.toLowerCase();
  const platform = ((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '').toLowerCase();
  const os = /^win/.test(platform) || ua.includes('windows') ? 'windows'
    : /mac|iphone|ipad/.test(platform) || ua.includes('mac os') ? 'mac'
    : ua.includes('android') ? 'android'
    : /linux|x11/.test(platform) || ua.includes('linux') ? 'linux'
    : 'other';
  // Debian-family browsers sometimes say so; then .deb fits better than AppImage.
  const debianLike = /ubuntu|debian|mint|pop!?_os/.test(ua);
  const OS_NAME = { windows: 'Windows', mac: 'macOS', android: 'Android', linux: 'Linux', other: 'o seu sistema' };

  const KINDS = [
    { os: 'linux', test: /\.appimage$/i, label: 'Linux (AppImage)', hint: 'Qualquer distribuição', rank: debianLike ? 2 : 1 },
    { os: 'linux', test: /\.deb$/i, label: 'Linux (.deb)', hint: 'Debian, Ubuntu e derivados', rank: debianLike ? 1 : 2 },
    { os: 'windows', test: /\.exe$/i, label: 'Windows (.exe)', hint: 'Instalador para Windows 10 e 11', rank: 1 },
    { os: 'windows', test: /\.msi$/i, label: 'Windows (.msi)', hint: 'Pacote MSI para Windows 10 e 11', rank: 2 },
  ];
  const DOWNLOAD_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>';

  function textLink(href, text) {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = text;
    return a;
  }

  function sizeOf(bytes) {
    return bytes >= 1048576 ? (bytes / 1048576).toFixed(0) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB';
  }

  // ---- menu -----------------------------------------------------------------
  function menuItem(href, title, hint, recommended) {
    const li = document.createElement('li');
    li.setAttribute('role', 'none');
    const a = document.createElement('a');
    a.href = href;
    a.setAttribute('role', 'menuitem');
    a.tabIndex = -1;
    const t = document.createElement('span');
    t.className = 't';
    t.textContent = title;
    if (recommended) {
      const r = document.createElement('span');
      r.className = 'rec';
      r.textContent = 'Recomendado';
      t.append(r);
    }
    const h = document.createElement('span');
    h.className = 'h';
    h.textContent = hint;
    a.append(t, h);
    li.append(a);
    return li;
  }

  const items = () => Array.from(menu.querySelectorAll('[role="menuitem"]'));

  function openMenu(focusFirst) {
    menu.hidden = false;
    more.setAttribute('aria-expanded', 'true');
    if (focusFirst) items()[0].focus();
  }

  function closeMenu(returnFocus) {
    if (menu.hidden) return;
    menu.hidden = true;
    more.setAttribute('aria-expanded', 'false');
    if (returnFocus) more.focus();
  }

  more.addEventListener('click', () => (menu.hidden ? openMenu(false) : closeMenu(false)));
  more.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openMenu(true);
    }
  });
  menu.addEventListener('keydown', (e) => {
    const list = items();
    const i = list.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
    else if (e.key === 'Home') { e.preventDefault(); list[0].focus(); }
    else if (e.key === 'End') { e.preventDefault(); list[list.length - 1].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); }
    else if (e.key === 'Tab') closeMenu(false);
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#split')) closeMenu(false);
  });

  // ---- release --------------------------------------------------------------
  function show(rel, files) {
    info.replaceChildren();
    menu.replaceChildren();
    if (!files.length) {
      main.textContent = 'Ainda não há uma versão publicada';
      main.setAttribute('aria-disabled', 'true');
      more.hidden = true;
      info.append('Quando a primeira versão sair, o download aparece aqui e em ', textLink(RELEASES, 'Releases'), '.');
      return;
    }

    const mine = files.filter((f) => f.os === os).sort((a, b) => a.rank - b.rank);
    const best = mine[0];
    main.removeAttribute('aria-disabled');
    if (best) {
      main.href = best.url;
      main.innerHTML = DOWNLOAD_ICON;
      main.append('Baixar para ' + best.label);
    } else {
      main.href = RELEASES + '/latest';
      main.textContent = 'Ver downloads';
    }

    // Menu: this system's other formats first, then everything else.
    const ordered = [...mine.slice(1), ...files.filter((f) => f.os !== os)];
    for (const f of ordered) menu.append(menuItem(f.url, f.label, f.hint + ' · ' + sizeOf(f.size), false));
    if (best) menu.prepend(menuItem(best.url, best.label, best.hint + ' · ' + sizeOf(best.size), true));
    const sep = document.createElement('li');
    sep.className = 'sep';
    sep.setAttribute('role', 'separator');
    menu.append(sep, menuItem(rel.html_url, 'Todas as versões', 'Notas e arquivos no GitHub', false));
    more.hidden = false;

    const date = new Date(rel.published_at).toLocaleDateString('pt-BR');
    info.append('Versão ' + (rel.tag_name || rel.name) + ', de ' + date + '. ');
    if (!best) info.append('Ainda não há versão para ' + OS_NAME[os] + '. ');
    info.append(textLink(rel.html_url, 'Notas da versão'), '.');
  }

  fetch('https://api.github.com/repos/' + REPO + '/releases?per_page=10', { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((list) => {
      // Betas count too, while there is no stable version.
      const rel = list.find((r) => !r.draft && !r.prerelease) || list.find((r) => !r.draft) || null;
      const files = [];
      for (const asset of (rel && rel.assets) || []) {
        const kind = KINDS.find((k) => k.test.test(asset.name));
        if (kind && !files.some((f) => f.label === kind.label)) files.push({ ...kind, url: asset.browser_download_url, size: asset.size });
      }
      show(rel, files);
    })
    .catch(() => {
      main.href = RELEASES;
      main.textContent = 'Ver downloads no GitHub';
      main.removeAttribute('aria-disabled');
      more.hidden = true;
    });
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
