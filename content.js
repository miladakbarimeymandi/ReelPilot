(() => {
  'use strict';
  if (window.__igvcLoaded) return;
  window.__igvcLoaded = true;

  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];  // speed menu
  const SKIP = 5;                               // seconds for skip buttons and J / L keys
  const KEY_SPEED = 'igvc_speed';

  // ---------- storage ----------
  const loadSpeed = () => {
    try {
      const v = parseFloat(localStorage.getItem(KEY_SPEED));
      return v > 0 && v <= 16 ? v : 1;
    } catch (e) { return 1; }
  };
  const save = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (e) {} };

  let speed = loadSpeed();
  let hovered = null;          // video currently under the mouse
  let pointer = null;          // last mouse position {x, y}
  const videos = new Set();    // all videos we control

  // ---------- helpers ----------
  const pad = (n) => String(n).padStart(2, '0');
  const fmtTime = (s) => {
    if (!isFinite(s) || s < 0) s = 0;
    s = Math.floor(s);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
  };
  const fmtSpeed = (v) => `${v}×`;
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const SVGNS = 'http://www.w3.org/2000/svg';
  const icon = (d) => {
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '18');
    svg.setAttribute('height', '18');
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', 'currentColor');
    svg.appendChild(p);
    return svg;
  };
  // circular arrow with the skip amount inside (like the rewind/forward-10 buttons of video apps)
  const skipIcon = (forward, secs) => {
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '24');
    svg.setAttribute('height', '24');
    const g = document.createElementNS(SVGNS, 'g');
    if (!forward) g.setAttribute('transform', 'translate(24 0) scale(-1 1)');
    const ring = document.createElementNS(SVGNS, 'path');
    ring.setAttribute('d', 'M17.14 6.87A8 8 0 1 1 10.61 5.12');
    ring.setAttribute('fill', 'none');
    ring.setAttribute('stroke', 'currentColor');
    ring.setAttribute('stroke-width', '2');
    ring.setAttribute('stroke-linecap', 'round');
    const head = document.createElementNS(SVGNS, 'path');
    head.setAttribute('d', 'M13.6 4.6 11.1 8.1 10.1 2.2z');
    head.setAttribute('fill', 'currentColor');
    g.append(ring, head);
    const t = document.createElementNS(SVGNS, 'text');
    t.setAttribute('x', '12');
    t.setAttribute('y', '16.3');
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('font-size', '8.5');
    t.setAttribute('font-weight', '800');
    t.setAttribute('font-family', '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif');
    t.setAttribute('fill', 'currentColor');
    t.textContent = String(secs);
    svg.append(g, t);
    return svg;
  };
  const PLAY = 'M8 5v14l11-7z';
  const PAUSE = 'M6 5h4v14H6zM14 5h4v14h-4z';

  // stop events on our UI from reaching Instagram's handlers (play/pause, navigation...)
  const ISOLATE = ['click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup',
                   'touchstart', 'touchend', 'contextmenu', 'keydown', 'keyup'];

  // close the speed menu when clicking anywhere else
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('.igvc-speedwrap')) return;
    document.querySelectorAll('.igvc-menu.igvc-open').forEach((m) => m.classList.remove('igvc-open'));
  }, true);

  function setSpeed(v) {
    speed = v;
    save(KEY_SPEED, v);
    videos.forEach((vid) => vid.__igvc.applySpeed());
  }

  // ---------- build UI for one video ----------
  function build(video) {
    const state = { dragging: false };

    const wrap = el('div', 'igvc-wrap');
    wrap.style.display = 'none';
    const toast = el('div', 'igvc-toast');
    const mini = el('div', 'igvc-mini');
    const miniFill = el('i');
    mini.appendChild(miniFill);

    const panel = el('div', 'igvc-panel');

    // row 1: timeline
    const seekRow = el('div', 'igvc-seekrow');
    const cur = el('span', 'igvc-t', '0:00');
    const dur = el('span', 'igvc-t', '0:00');
    const seekWrap = el('div', 'igvc-seekwrap');
    const seek = el('input', 'igvc-seek');
    seek.type = 'range'; seek.min = 0; seek.max = 1000; seek.step = 1; seek.value = 0;
    const tip = el('div', 'igvc-tip', '0:00');
    seekWrap.append(seek, tip);
    seekRow.append(cur, seekWrap, dur);

    // row 2: buttons
    const btnRow = el('div', 'igvc-btnrow');
    const playBtn = el('button', 'igvc-btn igvc-round');
    playBtn.title = 'Play / Pause';
    const back = el('button', 'igvc-btn igvc-skip');
    back.append(skipIcon(false, SKIP));
    back.title = `${SKIP} seconds back (J)`;
    const fwd = el('button', 'igvc-btn igvc-skip');
    fwd.append(skipIcon(true, SKIP));
    fwd.title = `${SKIP} seconds forward (L)`;
    const left = el('div', 'igvc-side');
    const center = el('div', 'igvc-center');
    center.append(back, playBtn, fwd);
    const right = el('div', 'igvc-side igvc-right');
    const speedWrap = el('div', 'igvc-speedwrap');
    const speedBtn = el('button', 'igvc-btn igvc-speedbtn', fmtSpeed(speed));
    speedBtn.title = 'Playback speed ([ and ] keys)';
    const menu = el('div', 'igvc-menu');
    const chipEls = SPEEDS.map((s) => {
      const b = el('button', 'igvc-btn igvc-opt', fmtSpeed(s));
      b.addEventListener('click', () => { setSpeed(s); closeMenu(); showToast(fmtSpeed(s)); });
      menu.appendChild(b);
      return { s, b };
    });
    speedWrap.append(menu, speedBtn);
    right.appendChild(speedWrap);
    btnRow.append(left, center, right);

    panel.append(seekRow, btnRow);
    wrap.append(toast, mini, panel);

    ISOLATE.forEach((evt) => panel.addEventListener(evt, (e) => e.stopPropagation()));

    let toastTimer = 0;
    let raf = 0;

    function showToast(msg) {
      toast.textContent = msg;
      toast.classList.add('igvc-on');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('igvc-on'), 900);
    }

    function closeMenu() { menu.classList.remove('igvc-open'); }

    function paintProgress(p) {
      const pct = (Math.max(0, Math.min(1, p)) * 100) + '%';
      seek.style.setProperty('--p', pct);
      miniFill.style.width = pct;
    }
    function paintPlay() { playBtn.replaceChildren(icon(video.paused ? PLAY : PAUSE)); }

    function update() {
      const d = video.duration, t = video.currentTime;
      const ok = isFinite(d) && d > 0;
      seek.disabled = !ok;
      dur.textContent = fmtTime(ok ? d : 0);
      if (!state.dragging) {
        const p = ok ? t / d : 0;
        seek.value = p * 1000;
        paintProgress(p);
        cur.textContent = fmtTime(t);
      }
    }
    function tick() {
      update();
      if (!video.paused && video.isConnected) raf = requestAnimationFrame(tick);
    }

    function skip(delta) {
      const d = video.duration;
      let t = video.currentTime + delta;
      if (isFinite(d)) t = Math.min(t, Math.max(0, d - 0.05));
      video.currentTime = Math.max(0, t);
      update();
      showToast(`${delta > 0 ? '+' : '−'}${Math.abs(delta)}s`);
    }

    function applySpeed() {
      video.defaultPlaybackRate = speed;           // survives a source change
      if (video.playbackRate !== speed) video.playbackRate = speed;
      speedBtn.textContent = fmtSpeed(speed);
      speedBtn.classList.toggle('igvc-changed', speed !== 1);
      chipEls.forEach(({ s, b }) => b.classList.toggle('igvc-active', s === speed));
    }
    function stepSpeed(dir) {
      let i = SPEEDS.indexOf(speed);
      if (i < 0) i = SPEEDS.findIndex((s) => s >= speed);
      if (i < 0) i = SPEEDS.length - 1;
      const n = Math.max(0, Math.min(SPEEDS.length - 1, i + dir));
      setSpeed(SPEEDS[n]);
      showToast(fmtSpeed(SPEEDS[n]));
    }

    // timeline
    seek.addEventListener('pointerdown', () => { state.dragging = true; });
    window.addEventListener('pointerup', () => {
      if (state.dragging) { state.dragging = false; update(); }
    }, true);
    seek.addEventListener('input', () => {
      const d = video.duration;
      if (!(d > 0)) return;
      const p = seek.value / 1000;
      video.currentTime = p * d;
      paintProgress(p);
      cur.textContent = fmtTime(p * d);
    });
    seek.addEventListener('mousemove', (e) => {
      const d = video.duration;
      if (!(d > 0)) return;
      const r = seek.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      tip.textContent = fmtTime(p * d);
      tip.style.left = (p * 100) + '%';
      tip.classList.add('igvc-on');
    });
    seek.addEventListener('mouseleave', () => tip.classList.remove('igvc-on'));

    // buttons
    playBtn.addEventListener('click', () => {
      if (video.paused) video.play().catch(() => {}); else video.pause();
    });
    back.addEventListener('click', () => skip(-SKIP));
    fwd.addEventListener('click', () => skip(SKIP));
    speedBtn.addEventListener('click', () => menu.classList.toggle('igvc-open'));
    speedBtn.addEventListener('wheel', (e) => {
      e.preventDefault();
      stepSpeed(e.deltaY < 0 ? 1 : -1);
    }, { passive: false });

    // video events
    ['timeupdate', 'durationchange', 'loadedmetadata', 'seeked', 'emptied'].forEach((evt) =>
      video.addEventListener(evt, update));
    ['loadedmetadata', 'loadeddata', 'play', 'playing', 'ratechange'].forEach((evt) =>
      video.addEventListener(evt, applySpeed));
    video.addEventListener('play', () => { paintPlay(); cancelAnimationFrame(raf); tick(); });
    video.addEventListener('pause', () => { paintPlay(); cancelAnimationFrame(raf); update(); });

    applySpeed();
    paintPlay();
    update();
    if (!video.paused) tick();

    return { wrap, state, rect: null, skip, stepSpeed, applySpeed, closeMenu };
  }

  function enhance(video) {
    if (!video.__igvc) video.__igvc = build(video);
    videos.add(video);
    // Controls live directly on <body> (fixed position, top-most layer).
    if (!video.__igvc.wrap.isConnected) document.body.appendChild(video.__igvc.wrap);
  }

  // ---------- pointer tracking ----------
  document.addEventListener('mousemove', (e) => {
    pointer = { x: e.clientX, y: e.clientY };
  }, { capture: true, passive: true });
  document.addEventListener('mouseleave', () => { pointer = null; });
  window.addEventListener('blur', () => { pointer = null; });

  // ---------- keep each control bar glued to its video ----------
  function layout() {
    const stories = location.pathname.startsWith('/stories/');
    const vw = window.innerWidth, vh = window.innerHeight;

    // pass 1: positions + visibility (+ keep the chosen speed even if Instagram resets it)
    videos.forEach((v) => {
      const ui = v.__igvc;
      if (!v.isConnected) {
        ui.wrap.remove();
        videos.delete(v);
        return;
      }
      const r = v.getBoundingClientRect();
      const visible = !stories && r.width > 120 && r.height > 120 &&
                      r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
      const s = ui.wrap.style;
      if (!visible) {
        ui.rect = null;
        s.display = 'none';
        return;
      }
      if (Math.abs(v.playbackRate - speed) > 0.001) v.playbackRate = speed;
      ui.rect = r;
      s.display = 'flex';
      s.left = r.left + 'px';
      s.top = r.top + 'px';
      s.width = r.width + 'px';
      s.height = r.height + 'px';
    });

    // pass 2: which video is the mouse over? (plain geometry)
    let best = null;
    if (pointer) {
      videos.forEach((v) => {
        const r = v.__igvc.rect;
        if (!r) return;
        if (pointer.x < r.left || pointer.x > r.right || pointer.y < r.top || pointer.y > r.bottom) return;
        if (!best) { best = v; return; }
        const bp = !best.paused, vp = !v.paused;
        if (vp && !bp) best = v;
        else if (vp === bp && (best.compareDocumentPosition(v) & Node.DOCUMENT_POSITION_FOLLOWING)) best = v;
      });
    }
    hovered = best;

    videos.forEach((v) => {
      const ui = v.__igvc;
      const show = v === hovered || ui.state.dragging;
      ui.wrap.classList.toggle('igvc-show', show);
      if (!show) ui.closeMenu();
    });
    requestAnimationFrame(layout);
  }
  requestAnimationFrame(layout);

  // ---------- keyboard shortcuts (while the mouse is over a video) ----------
  //   J / L : -10s / +10s    [ / ] : slower / faster
  document.addEventListener('keydown', (e) => {
    if (!hovered || !hovered.__igvc) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const ui = hovered.__igvc;
    const k = e.key.toLowerCase();
    if (k === 'j') ui.skip(-SKIP);
    else if (k === 'l') ui.skip(SKIP);
    else if (k === '[') ui.stepSpeed(-1);
    else if (k === ']') ui.stepSpeed(1);
    else return;
    e.preventDefault();
    e.stopPropagation();
  }, true);

  // ---------- watch the page (Instagram is a single-page app) ----------
  let timer = 0;
  const scan = () => {
    timer = 0;
    document.querySelectorAll('video').forEach(enhance);
  };
  new MutationObserver(() => { if (!timer) timer = setTimeout(scan, 250); })
    .observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
