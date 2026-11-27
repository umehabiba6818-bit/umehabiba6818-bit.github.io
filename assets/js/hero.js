// Hero field: adaptive bit mapping, rendered live.
// The field is drawn in coarse blocks at low bit depth with ordered dithering.
// Around the lens it resolves to 1 px blocks and 8-bit colour, in steps of 2, 4 and 8 px.

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform vec2 uLens;
uniform float uR;
uniform float uT;
uniform float uBoot;
uniform float uDpr;

float hash(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i), b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
float field(vec2 p, float t) {
  vec2 q = vec2(fbm(p + vec2(0.0, t * 0.06)), fbm(p + vec2(5.2, 1.3) - vec2(t * 0.045, 0.0)));
  return fbm(p + 2.1 * q + vec2(t * 0.02, -t * 0.015));
}
vec3 pal(float t) {
  vec3 c0 = vec3(0.027, 0.031, 0.039);
  vec3 c1 = vec3(0.035, 0.098, 0.110);
  vec3 c2 = vec3(0.070, 0.250, 0.250);
  vec3 c3 = vec3(0.780, 0.360, 0.140);
  vec3 c4 = vec3(1.000, 0.735, 0.480);
  vec3 c = mix(c0, c1, smoothstep(0.0, 0.34, t));
  c = mix(c, c2, smoothstep(0.34, 0.6, t));
  c = mix(c, c3, smoothstep(0.6, 0.84, t));
  c = mix(c, c4, smoothstep(0.84, 1.0, t));
  return c;
}
float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

void main() {
  vec2 fc = gl_FragCoord.xy;
  float d = length(fc - uLens) / uR;
  float a = smoothstep(0.5, 1.7, d);
  a = max(a, 1.0 - uBoot);
  float tier = floor(a * 3.999);
  float extra = floor((1.0 - uBoot) * 2.999);
  float level = tier + extra;
  float bs = max(floor(exp2(level) * uDpr + 0.5), 1.0);
  vec2 cellId = floor(fc / bs);
  vec2 cell = level < 0.5 ? fc : (cellId + 0.5) * bs;

  vec2 p = cell / uRes.y * 2.3;
  float v = field(p, uT);
  v = clamp((v - 0.22) * 1.85, 0.0, 1.0);

  float bits = mix(8.0, 2.0, a);
  float L = exp2(floor(bits + 0.5)) - 1.0;
  float th = (bayer4(cellId) - 0.5) * a;
  float vq = clamp(floor(v * L + 0.5 + th) / L, 0.0, 1.0);
  vec3 col = pal(vq) * mix(1.0, 0.68, a);

  if (bs >= 6.0) {
    vec2 g = mod(fc, bs);
    float gap = min(step(g.x, 0.99) + step(g.y, 0.99), 1.0);
    col *= 1.0 - gap * 0.38;
  }

  col += (1.0 - smoothstep(0.0, 1.0, d)) * 0.018;
  vec2 uv = fc / uRes;
  float vig = smoothstep(1.35, 0.2, length((uv - vec2(0.62, 0.55)) * vec2(uRes.x / uRes.y, 1.0)));
  col *= mix(0.42, 1.0, vig);
  gl_FragColor = vec4(col, 1.0);
}
`;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

export function initHero(root) {
  const canvas = root.querySelector('[data-hero-canvas]');
  const lensEl = root.querySelector('[data-lens]');
  const hud = {
    field: root.querySelector('[data-hud-field]'),
    lens: root.querySelector('[data-hud-lens]'),
    xy: root.querySelector('[data-hud-xy]'),
    hint: root.querySelector('[data-hud-hint]'),
    bits: root.querySelector('[data-lens-bits]'),
    px: root.querySelector('[data-lens-px]'),
  };
  if (!canvas) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(hover: none)').matches;
  if (hud.hint && coarse) hud.hint.textContent = 'Tap the field to move the lens';

  let gl = null;
  try {
    gl = canvas.getContext('webgl', {
      antialias: false, alpha: false, depth: false, stencil: false,
      premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance',
    });
  } catch (e) { gl = null; }
  if (!gl) return;

  const prog = build(gl);
  if (!prog) return;

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(prog);
  const u = {};
  for (const n of ['uRes', 'uLens', 'uR', 'uT', 'uBoot', 'uDpr']) u[n] = gl.getUniformLocation(prog, n);

  let W = 0, H = 0, dpr = 1, quality = 1;
  let lx = 0, ly = 0, tx = 0, ty = 0, placed = false;
  let pressed = 0, pressTarget = 0;
  let lastInput = -1e9;
  let visible = true, raf = 0, running = false;
  const t0 = performance.now();
  let last = t0, frameAvg = 16, frames = 0, hudTick = 0;

  function autopilot(t) {
    if (W < 760) {
      return [W * (0.5 + 0.3 * Math.sin(t * 0.23)), H * (0.3 + 0.08 * Math.sin(t * 0.31 + 1.3))];
    }
    return [W * (0.7 + 0.13 * Math.sin(t * 0.21)), H * (0.4 + 0.15 * Math.sin(t * 0.29 + 1.0))];
  }

  function resize() {
    const r = root.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    const cap = W > 1200 ? 1.25 : 1.5;
    dpr = Math.min(window.devicePixelRatio || 1, cap) * quality;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (!placed) {
      [lx, ly] = autopilot(0);
      tx = lx; ty = ly; placed = true;
    }
    if (!running) draw(performance.now());
  }

  function radius() {
    return clamp(Math.min(W, H) * 0.2, 96, 210) * (1 + pressed * 0.28);
  }

  function draw(now) {
    const t = (now - t0) / 1000;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const boot = reduce ? 1 : easeOut(clamp((t - 0.15) / 1.9, 0, 1));

    if (now - lastInput > 2600 || lastInput < 0) {
      [tx, ty] = autopilot(reduce ? 0 : t);
    }
    const k = reduce ? 1 : 1 - Math.exp(-dt * 9);
    lx += (tx - lx) * k;
    ly += (ty - ly) * k;
    pressed += (pressTarget - pressed) * (reduce ? 1 : 1 - Math.exp(-dt * 12));
    const r = radius();

    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform2f(u.uLens, lx * dpr, (H - ly) * dpr);
    gl.uniform1f(u.uR, r * dpr);
    gl.uniform1f(u.uT, reduce ? 8.0 : t + 8.0);
    gl.uniform1f(u.uBoot, boot);
    gl.uniform1f(u.uDpr, dpr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    lensEl.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0)`;
    lensEl.style.setProperty('--r', `${(r * (boot * 0.85 + 0.15)).toFixed(1)}px`);
    lensEl.classList.toggle('is-flip', lx + r * 0.74 + 130 > W);

    if (now - hudTick > 90) {
      hudTick = now;
      const extra = Math.floor((1 - boot) * 2.999);
      const farPx = Math.pow(2, 3 + extra);
      const lensPx = Math.pow(2, extra);
      const lensBits = boot < 1 ? Math.max(2, Math.round(2 + boot * 6)) : 8;
      if (hud.field) hud.field.textContent = `2-bit · ${farPx} px`;
      if (hud.lens) hud.lens.textContent = `${lensBits}-bit · ${lensPx} px`;
      if (hud.bits) hud.bits.textContent = `${lensBits}-bit`;
      if (hud.px) hud.px.textContent = `${lensPx} px`;
      if (hud.xy) hud.xy.textContent = `${(lx / W).toFixed(2)}, ${(ly / H).toFixed(2)}`;
    }

    // keep frames cheap on slow GPUs
    frameAvg = frameAvg * 0.94 + (dt * 1000) * 0.06;
    frames++;
    if (frames > 90 && frameAvg > 30 && quality > 0.5) {
      quality = Math.max(0.5, quality * 0.75);
      frames = 0;
      resize();
    }
  }

  function loop(now) {
    raf = 0;
    if (!running) return;
    draw(now);
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (reduce || running || !visible || document.hidden) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  const redraw = () => { if (!running) requestAnimationFrame((n) => draw(n)); };

  function local(e) {
    const r = root.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  function markInput() {
    lastInput = performance.now();
    if (hud.hint && !hud.hint.hidden) hud.hint.hidden = true;
  }
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    [tx, ty] = local(e);
    markInput();
    redraw();
  }, { passive: true });
  root.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button')) return;
    [tx, ty] = local(e);
    markInput();
    pressTarget = 1;
    redraw();
  }, { passive: true });
  const release = () => { pressTarget = 0; redraw(); };
  root.addEventListener('pointerup', release, { passive: true });
  root.addEventListener('pointercancel', release, { passive: true });
  root.addEventListener('pointerleave', () => { pressTarget = 0; lastInput = performance.now() - 1800; }, { passive: true });

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); root.classList.remove('is-gl'); });

  new ResizeObserver(() => resize()).observe(root);
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible) start(); else stop();
  }, { threshold: 0 }).observe(root);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });

  resize();
  draw(performance.now());
  root.classList.add('is-gl');
  start();
}

function build(gl) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn('[hero] shader:', gl.getShaderInfoLog(s));
      gl.deleteShader(s);
      return null;
    }
    return s;
  };
  const v = sh(gl.VERTEX_SHADER, VERT);
  const f = sh(gl.FRAGMENT_SHADER, FRAG);
  if (!v || !f) return null;
  const p = gl.createProgram();
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.warn('[hero] link:', gl.getProgramInfoLog(p));
    return null;
  }
  return p;
}
