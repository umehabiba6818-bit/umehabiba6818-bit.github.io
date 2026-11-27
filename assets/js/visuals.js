// Small live diagrams: K-Means, the super-resolution test chart and its comparison slider, the degree art.

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function whenNear(el, fn, margin = '300px') {
  if (!('IntersectionObserver' in window)) { fn(); return; }
  const io = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); }
  }, { rootMargin: margin });
  io.observe(el);
}

/* ---------- K-Means ---------- */
export function initKMeans(svg) {
  const W = 300, H = 170, K = 3;
  const fills = ['var(--accent)', 'var(--teal)', 'var(--text)'];
  let rand = rng(7);
  let pts = [], cents = [], pEls = [], cEls = [];
  let timer = 0, phase = 0, visible = false, round = 0;

  function gauss() { let u = 0, v = 0; while (!u) u = rand(); while (!v) v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  function generate() {
    rand = rng(11 + round * 7919);
    const truth = [];
    while (truth.length < K) {
      const c = [40 + rand() * (W - 80), 30 + rand() * (H - 60)];
      if (truth.every((t) => Math.hypot(t[0] - c[0], t[1] - c[1]) > 85)) truth.push(c);
    }
    pts = [];
    truth.forEach((c) => {
      for (let i = 0; i < 15; i++) {
        pts.push({ x: Math.min(W - 8, Math.max(8, c[0] + gauss() * 17)), y: Math.min(H - 8, Math.max(8, c[1] + gauss() * 14)), k: -1 });
      }
    });
    const pick = new Set();
    while (pick.size < K) pick.add(Math.floor(rand() * pts.length));
    cents = [...pick].map((i) => ({ x: pts[i].x + (rand() - 0.5) * 40, y: pts[i].y + (rand() - 0.5) * 40 }));
  }

  function build() {
    svg.textContent = '';
    pEls = pts.map((p) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('class', 'pt');
      c.setAttribute('cx', p.x.toFixed(1));
      c.setAttribute('cy', p.y.toFixed(1));
      c.setAttribute('r', '3.3');
      c.style.fill = 'var(--muted)';
      c.style.opacity = '.85';
      svg.appendChild(c);
      return c;
    });
    cEls = cents.map((c, i) => {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'ct');
      const ring = document.createElementNS(NS, 'circle');
      ring.setAttribute('r', '11');
      ring.style.stroke = fills[i];
      const cross = document.createElementNS(NS, 'path');
      cross.setAttribute('d', 'M-6 0H6M0 -6V6');
      cross.style.stroke = fills[i];
      g.append(ring, cross);
      g.style.transform = `translate(${c.x}px, ${c.y}px)`;
      svg.appendChild(g);
      return g;
    });
  }

  function assign() {
    let changed = false;
    pts.forEach((p, i) => {
      let best = 0, bd = Infinity;
      cents.forEach((c, k) => { const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2; if (d < bd) { bd = d; best = k; } });
      if (p.k !== best) changed = true;
      p.k = best;
      pEls[i].style.fill = fills[best];
    });
    return changed;
  }
  function update() {
    cents.forEach((c, k) => {
      const mine = pts.filter((p) => p.k === k);
      if (!mine.length) return;
      c.x = mine.reduce((s, p) => s + p.x, 0) / mine.length;
      c.y = mine.reduce((s, p) => s + p.y, 0) / mine.length;
      cEls[k].style.transform = `translate(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px)`;
    });
  }

  function restart() { generate(); build(); phase = 0; }
  function tick() {
    if (!visible) return;
    if (phase === 0) {
      const changed = assign();
      phase = changed ? 1 : 2;
      timer = setTimeout(tick, changed ? 650 : 1600);
    } else if (phase === 1) {
      update();
      phase = 0;
      timer = setTimeout(tick, 800);
    } else {
      round++;
      restart();
      timer = setTimeout(tick, 500);
    }
  }

  restart();
  if (reduce()) {
    for (let i = 0; i < 12; i++) { if (!assign()) break; update(); }
    return;
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    clearTimeout(timer);
    if (visible) timer = setTimeout(tick, 400);
  }).observe(svg);
}

/* ---------- Super-resolution test chart ---------- */
async function fontsReady() {
  try { await document.fonts.load('500 20px "Geist Mono"'); } catch (e) { /* system fallback */ }
}

function paintChart(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0C1A1D');
  g.addColorStop(1, '#07080A');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const sun = ctx.createRadialGradient(w * 0.8, h * 0.22, 0, w * 0.8, h * 0.22, h * 0.5);
  sun.addColorStop(0, 'rgba(255, 150, 80, .55)');
  sun.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  // Siemens star
  const sx = w * 0.29, sy = h * 0.5, sr = Math.min(h * 0.36, w * 0.24);
  const n = 48;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.arc(sx, sy, sr, a0, a1);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#FFA466' : '#0E2427';
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255, 220, 190, .35)';
  ctx.lineWidth = Math.max(1, h / 400);
  ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.stroke();

  // zone plate
  const zx = w * 0.71, zy = h * 0.56, zr = Math.min(h * 0.32, w * 0.2);
  const x0 = Math.floor(zx - zr), y0 = Math.floor(zy - zr), size = Math.ceil(zr * 2);
  const img = ctx.getImageData(x0, y0, size, size);
  const d = img.data;
  const kz = (Math.PI * 0.9) / zr;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + x0 - zx, dy = y + y0 - zy;
      const r2 = dx * dx + dy * dy;
      if (r2 > zr * zr) continue;
      const v = 0.5 + 0.5 * Math.cos(kz * r2 / 2);
      const i = (y * size + x) * 4;
      d[i] = 14 + v * (237 - 14);
      d[i + 1] = 40 + v * (233 - 40);
      d[i + 2] = 42 + v * (226 - 42);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, x0, y0);
  ctx.strokeStyle = 'rgba(92, 200, 184, .55)';
  ctx.beginPath(); ctx.arc(zx, zy, zr, 0, Math.PI * 2); ctx.stroke();

  // fine bars and type: the detail a low-resolution input loses
  const bx = w * 0.52, by = h * 0.1, bw = w * 0.13, bh = h * 0.09;
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? '#0E2427' : '#EDE9E2';
    ctx.fillRect(bx + (i / 14) * bw, by, bw / 14 + 0.5, bh);
  }
  const fs = Math.max(9, Math.round(h * 0.038));
  ctx.font = `500 ${fs}px "Geist Mono", ui-monospace, monospace`;
  ctx.fillStyle = '#EDE9E2';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('adaptive bit mapping · PSNR · SSIM', w * 0.05, h * 0.93);
  ctx.font = `500 ${Math.round(fs * 0.72)}px "Geist Mono", ui-monospace, monospace`;
  ctx.fillStyle = 'rgba(237, 233, 226, .6)';
  ctx.fillText('resolution chart · siemens star · zone plate', w * 0.05, h * 0.93 + fs * 1.15);
}

function drawPair(lo, hi, cssW, cssH, factor) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  hi.width = Math.max(2, Math.round(cssW * dpr));
  hi.height = Math.max(2, Math.round(cssH * dpr));
  const hctx = hi.getContext('2d');
  paintChart(hctx, hi.width, hi.height);
  lo.width = Math.max(2, Math.round(cssW / factor));
  lo.height = Math.max(2, Math.round(cssH / factor));
  const lctx = lo.getContext('2d');
  lctx.imageSmoothingEnabled = true;
  lctx.imageSmoothingQuality = 'high';
  lctx.drawImage(hi, 0, 0, lo.width, lo.height);
}

function watchSize(el, fn) {
  let t = 0, lw = 0, lh = 0;
  new ResizeObserver(([e]) => {
    const { width, height } = e.contentRect;
    if (Math.abs(width - lw) < 2 && Math.abs(height - lh) < 2) return;
    lw = width; lh = height;
    clearTimeout(t);
    t = setTimeout(() => fn(width, height), lw ? 120 : 0);
  }).observe(el);
}

export function initSRMini(box) {
  const lo = box.querySelector('.sr-mini__lo');
  const hi = box.querySelector('.sr-mini__hi');
  whenNear(box, async () => {
    await fontsReady();
    watchSize(box, (w, h) => { if (w > 0 && h > 0) drawPair(lo, hi, w, h, 4); });
  });
}

export function initCompare(box) {
  const lo = box.querySelector('.compare__lo');
  const hi = box.querySelector('.compare__hi');
  const handle = box.querySelector('.compare__handle');
  let pos = 50;
  const set = (p) => {
    pos = Math.max(0, Math.min(100, p));
    box.style.setProperty('--pos', `${pos}%`);
    handle.setAttribute('aria-valuenow', String(Math.round(pos)));
    handle.setAttribute('aria-valuetext', `${Math.round(100 - pos)} percent high resolution`);
  };
  set(50);

  whenNear(box, async () => {
    await fontsReady();
    watchSize(box, (w, h) => { if (w > 0 && h > 0) drawPair(lo, hi, w, h, 4); });
  });

  const fromEvent = (e) => {
    const r = box.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * 100);
  };
  let drag = false;
  box.addEventListener('pointerdown', (e) => {
    drag = true;
    box.classList.add('is-drag');
    box.setPointerCapture?.(e.pointerId);
    fromEvent(e);
  });
  box.addEventListener('pointermove', (e) => { if (drag) fromEvent(e); });
  const end = () => { drag = false; box.classList.remove('is-drag'); };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  handle.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 10 : 4;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { set(pos - step); e.preventDefault(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { set(pos + step); e.preventDefault(); }
    else if (e.key === 'Home') { set(0); e.preventDefault(); }
    else if (e.key === 'End') { set(100); e.preventDefault(); }
  });

  // a short glide on first view shows that the divider moves
  if (!reduce()) {
    whenNear(box, () => {
      const t0 = performance.now();
      const glide = (now) => {
        if (drag) return;
        const t = Math.min(1, (now - t0) / 1800);
        set(50 + Math.sin(t * Math.PI * 2) * 18 * (1 - t));
        if (t < 1) requestAnimationFrame(glide);
      };
      setTimeout(() => requestAnimationFrame(glide), 500);
    }, '-20% 0px');
  }
}

/* ---------- Portrait: arrives as coarse, low-bit blocks and resolves to the photo ---------- */
export function initPortrait(fig) {
  const img = fig.querySelector('img');
  const cv = fig.querySelector('canvas');
  const tag = fig.querySelector('[data-portrait-tag]');
  if (!img || !cv || reduce()) return;
  // [block size in CSS px, bits per colour channel]
  const steps = [[32, 2], [22, 2], [15, 3], [10, 3], [7, 4], [4, 5], [2, 6]];
  let state = 'idle';
  const loaded = () => (img.complete && img.naturalWidth
    ? Promise.resolve()
    : new Promise((res, rej) => { img.addEventListener('load', res, { once: true }); img.addEventListener('error', rej, { once: true }); }));
  const frame = (bs, bits) => {
    const r = fig.getBoundingClientRect();
    const W = Math.max(1, r.width), H = Math.max(1, r.height);
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const s = Math.max(W / iw, H / ih);
    const sw = W / s, sh = H / s;
    const sx = (iw - sw) * 0.5, sy = (ih - sh) * 0.3; // matches object-position: 50% 30%
    const cw = Math.max(1, Math.round(W / bs)), ch = Math.max(1, Math.round(H / bs));
    cv.width = cw;
    cv.height = ch;
    const x = cv.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
    const L = (1 << bits) - 1;
    const d = x.getImageData(0, 0, cw, ch);
    for (let i = 0; i < d.data.length; i += 4) {
      for (let k = 0; k < 3; k++) d.data[i + k] = Math.round((Math.round((d.data[i + k] / 255) * L) / L) * 255);
    }
    x.putImageData(d, 0, 0);
    if (tag) tag.textContent = `${bits}-bit · ${bs} px`;
  };
  const arm = () => {
    if (state !== 'idle') return;
    frame(...steps[0]);
    fig.classList.add('is-armed');
    state = 'armed';
  };
  // cover the photo with its coarsest frame before it scrolls into view
  whenNear(fig, async () => { try { await loaded(); arm(); } catch (e) { /* photo failed: leave it as it is */ } }, '400px');
  // then resolve it once, when it is well inside the screen
  whenNear(fig, async () => {
    try { await loaded(); } catch (e) { return; }
    arm();
    if (state !== 'armed') return;
    state = 'running';
    for (const [bs, bits] of steps) {
      frame(bs, bits);
      await new Promise((r) => setTimeout(r, 140));
    }
    if (tag) tag.textContent = '8-bit · 1 px';
    fig.classList.add('is-done');
    fig.classList.remove('is-armed');
    state = 'done';
    setTimeout(() => fig.classList.add('is-faded'), 1800);
  }, '0px 0px -20% 0px');
}

/* ---------- Degree art: a pixel bar chart that rises left to right ---------- */
export function initDegreeArt(svg) {
  const g = svg.querySelector('.degree__dots');
  if (!g) return;
  const cols = 12, rows = 7, s = 12, gap = 4;
  const rand = rng(2026);
  for (let c = 0; c < cols; c++) {
    const h = Math.min(rows, Math.max(1, Math.round(1 + c * 0.52 + (rand() - 0.5) * 1.4)));
    for (let r = 0; r < rows; r++) {
      const rect = document.createElementNS(NS, 'rect');
      rect.setAttribute('x', String(c * (s + gap)));
      rect.setAttribute('y', String((rows - 1 - r) * (s + gap)));
      rect.setAttribute('width', String(s));
      rect.setAttribute('height', String(s));
      rect.setAttribute('rx', '2.5');
      if (r === h - 1) rect.setAttribute('class', c > 7 ? 'a' : (c > 3 ? 't' : ''));
      else if (r >= h) rect.style.opacity = '.04';
      g.appendChild(rect);
    }
  }
}
