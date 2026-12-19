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

/* Immersive visual enhancements: faceted crystal mesh canvas, card spotlight,
   hero screenshot 3D tilt, and scroll reveals. Honors prefers-reduced-motion. */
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
    }, { threshold: 0.12 });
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
      shot.style.transform = `rotateX(${(-y * 5.5).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg)`;
    });
    stage.addEventListener('pointerleave', () => {
      shot.style.transform = '';
    });
  }

  // ---- low-poly crystalline mesh canvas -------------------------------------
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0;
  let h = 0;
  let dpr = 1;
  let pts = [];
  const pointer = { x: 0.5, y: 0.35 };

  function seed() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cols = Math.max(7, Math.round(w / 150));
    const rows = Math.max(6, Math.round(h / 140));
    const cellW = w / (cols - 1);
    const cellH = h / (rows - 1);
    pts = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const edge = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
        const jx = edge ? 0 : (Math.random() - 0.5) * cellW * 0.65;
        const jy = edge ? 0 : (Math.random() - 0.5) * cellH * 0.65;
        pts.push({
          bx: c * cellW + jx,
          by: r * cellH + jy,
          x: c * cellW + jx,
          y: r * cellH + jy,
          phase: Math.random() * Math.PI * 2,
          speed: 0.28 + Math.random() * 0.35,
          amp: edge ? 0 : 12 + Math.random() * 14,
          col: c,
          row: r,
          cols,
          rows,
        });
      }
    }
  }

  function idx(r, c, cols) { return r * cols + c; }

  function drawTri(a, b, c, t) {
    const cx = (a.x + b.x + c.x) / 3;
    const cy = (a.y + b.y + c.y) / 3;
    const dx = cx / w - pointer.x;
    const dy = cy / h - pointer.y;
    const dist = Math.hypot(dx, dy);
    const glow = Math.max(0, 1 - dist / 0.52);

    const wave = 0.5 + 0.5 * Math.sin(t * 0.6 + cx * 0.008 + cy * 0.006);
    const alpha = 0.018 + wave * 0.024 + glow * 0.075;
    const blueMix = Math.max(0, Math.min(1, cx / w));
    const r = Math.round(96 + (59 - 96) * blueMix + glow * 65);
    const g = Math.round(48 + (108 - 48) * blueMix + glow * 30);
    const bl = Math.round(190 + (235 - 190) * blueMix + glow * 45);

    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.fillStyle = `rgba(${r},${g},${bl},${alpha.toFixed(4)})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(196,176,255,${(0.032 + glow * 0.11).toFixed(4)})`;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  function render(now) {
    const t = now * 0.001;
    ctx.clearRect(0, 0, w, h);
    if (!pts.length) return;
    const cols = pts[0].cols;
    const rows = pts[0].rows;

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      p.x = p.bx + Math.sin(t * p.speed + p.phase) * p.amp;
      p.y = p.by + Math.cos(t * p.speed * 0.85 + p.phase) * p.amp;
    }

    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const a = pts[idx(r, c, cols)];
        const b = pts[idx(r, c + 1, cols)];
        const d = pts[idx(r + 1, c, cols)];
        const e = pts[idx(r + 1, c + 1, cols)];
        if ((r + c) % 2 === 0) {
          drawTri(a, b, e, t);
          drawTri(a, e, d, t);
        } else {
          drawTri(a, b, d, t);
          drawTri(b, e, d, t);
        }
      }
    }

    if (!reduced) requestAnimationFrame(render);
  }

  window.addEventListener('resize', () => {
    seed();
    if (reduced) render(0);
  });
  if (!reduced) {
    window.addEventListener('pointermove', (e) => {
      pointer.x = e.clientX / Math.max(1, w);
      pointer.y = e.clientY / Math.max(1, h);
    }, { passive: true });
  }

  seed();
  requestAnimationFrame(render);
})();
