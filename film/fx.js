/* BREATH film — the bigger effects, built from the app's own look:
 *   FX.waves / FX.rows      the login screen's opening: the picture cut into thin rows that start moving at moments following two slow waves,
 *                           so an edge bends like a breath (js/login-intro.js), here seeded so every render is the same
 *   FX.band / FX.seaRings   thick rings shaded like soft tubes, each with a slow turning sheen (the SOS breathing circle's halos, repeated)
 *   FX.tunnel               rings that come out of a core and grow past the edges: flying through them
 *   FX.lockup               the app icon and the BREATH. wordmark
 *   FX.slab                 a real screenshot of the app as a frameless pane in 3D perspective
 *   FX.shake                a short camera shake (a word slamming in)
 * Everything is a function of the time it is given.
 */
(function () {
  'use strict';
  const L = window.FL, { clamp, lerp } = L, TAU = Math.PI * 2;
  const FX = (window.FX = {});

  /* ---------- the login opening's rows ---------- */
  FX.waves = (n, seed) => {
    const r = (k) => L.rand(seed * 31 + k, 5);
    const p = { a: r(1) * TAU, b: r(2) * TAU, f1: 0.8 + r(3) * 0.5, f2: 2 + r(4) };
    const k1 = (TAU * p.f1) / n, k2 = (TAU * p.f2) / n, v = new Float32Array(n); let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < n; i++) { v[i] = 0.7 * Math.sin(p.a + i * k1) + 0.3 * Math.sin(p.b + i * k2); lo = Math.min(lo, v[i]); hi = Math.max(hi, v[i]); }
    for (let i = 0; i < n; i++) v[i] = hi - lo < 1e-6 ? 0.5 : (v[i] - lo) / (hi - lo);
    return v;
  };
  /* keep the rows of a band (a word) close to their average moment, so the word leans as it goes instead of tearing into lines */
  FX.calm = (v, r0, r1, amount = 0.82) => {
    if (r1 < r0) return v; let mean = 0; for (let i = r0; i <= r1; i++) mean += v[i]; mean /= r1 - r0 + 1;
    const c = (r0 + r1) / 2, reach = Math.max(1, (r1 - r0) * 1.1);
    for (let i = 0; i < v.length; i++) { const d = Math.abs(i - c) / reach; if (d < 1) v[i] += (mean - v[i]) * amount * (1 - L.smooth(0.45, 1, d)); }
    return v;
  };
  /* draw a picture (canvas) cut into rows of h px: each row i is moved by dx(i) and faded by a(i) (both functions of the row) */
  FX.rows = (g, src, rowH, dx, a) => {
    const H = src.height, W = src.width, n = Math.ceil(H / rowH);
    for (let i = 0; i < n; i++) {
      const y = i * rowH, h = Math.min(rowH, H - y), x = dx(i), al = a ? a(i) : 1;
      if (al <= 0.001 || x <= -W || x >= W) continue;
      g.globalAlpha = al; g.drawImage(src, 0, y, W, h, x, y, W, h);
    }
    g.globalAlpha = 1;
  };
  /* the sweep as a whole: rows leave to the left (dir −1) or right (+1); k is 0‥1 over the sweep (spread = share of the time the start moments take) */
  FX.sweepOffsets = (v, k, W, spread = 0.33, dir = -1) => (i) => {
    const d = 1 - spread, p = L.E.inOut3(clamp((k - spread * v[i]) / d));
    return dir * p * (W + 8);
  };

  /* text drawn once into its own canvas (film px), for effects that cut it into rows: parts = [[text, colour], …] on one line */
  FX.textCanvas = (parts, font, o = {}) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = font;
    const widths = parts.map(([t]) => g.measureText(t).width), m = g.measureText(parts.map((p) => p[0]).join(''));
    const asc = Math.ceil(m.actualBoundingBoxAscent || 100), desc = Math.ceil(m.actualBoundingBoxDescent || 20), pad = o.pad ?? 12;
    const W = Math.ceil(widths.reduce((a, b) => a + b, 0)) + pad * 2, H = asc + desc + pad * 2;
    c.width = o.w || W; c.height = H; g.font = font; g.textBaseline = 'alphabetic';
    let x = o.w ? (o.w - (W - pad * 2)) / 2 : pad; const y = pad + asc;
    parts.forEach(([t, col], i) => { g.fillStyle = col; g.fillText(t, x, y); x += widths[i]; });
    return { canvas: c, w: c.width, h: H, asc, desc, pad, baseline: y };
  };
  /* the login opening's flow-in of a word: rows (rowH px) start at moments following a wave, each slides in from dx px to the right and fades up */
  FX.flowIn = (g, word, x, y, t, o = {}) => {
    const rowH = o.rowH || 2, n = Math.ceil(word.h / rowH), v = o.v || (word.__v || (word.__v = FX.waves(n, o.seed || 3)));
    const spread = o.spread ?? 0.26, dur = o.dur ?? 0.58, from = o.from ?? 150;
    for (let i = 0; i < n; i++) {
      const p = clamp((t - spread * v[i]) / dur); if (p <= 0) continue;
      const yy = i * rowH, h = Math.min(rowH, word.h - yy);
      g.globalAlpha = Math.min(1, p * 1.8) * (o.alpha ?? 1);
      g.drawImage(word.canvas, 0, yy, word.w, h, x + (1 - L.E.out3(p)) * from, y + yy, word.w, h);
    }
    g.globalAlpha = 1;
  };

  /* ---------- rings ---------- */
  const shade = (hex, f) => (f >= 0 ? L.mix(hex, '#FFFFFF', f) : L.mix(hex, '#000000', -f));
  /* one thick ring from r0 to r1, shaded like a soft tube (darker at both edges, lighter in the middle), with a slow turning sheen */
  FX.band = (g, cx, cy, r0, r1, col, o = {}) => {
    if (r1 <= 0.5 || r1 <= r0) return;
    r0 = Math.max(0, r0);
    g.save(); g.globalAlpha = o.alpha ?? 1;
    const gr = g.createRadialGradient(cx, cy, r0, cx, cy, r1), e = o.edge ?? 0.12, m = o.mid ?? 0.1;
    gr.addColorStop(0, shade(col, -e)); gr.addColorStop(0.5, shade(col, m)); gr.addColorStop(1, shade(col, -e));
    g.beginPath(); g.arc(cx, cy, r1, 0, TAU); if (r0 > 0) g.arc(cx, cy, r0, 0, TAU, true); g.closePath();
    g.fillStyle = gr; g.fill('evenodd');
    if (o.sheen !== 0 && g.createConicGradient) {
      const cg = g.createConicGradient(o.angle || 0, cx, cy), s = o.sheen ?? 0.06;
      cg.addColorStop(0, `rgba(255,255,255,${s})`); cg.addColorStop(0.25, 'rgba(0,0,0,0)'); cg.addColorStop(0.5, `rgba(0,0,0,${s})`); cg.addColorStop(0.75, 'rgba(0,0,0,0)'); cg.addColorStop(1, `rgba(255,255,255,${s})`);
      g.fillStyle = cg; g.fill('evenodd');
    }
    g.restore();
  };
  /* a set of bands: [{ r0, r1, col, spin }] all scaled by k (0‥1, with a stagger), turning by their spin (radians a second) */
  FX.seaRings = (g, o) => {
    const { cx = 540, cy = 960, bands, t = 0, k = 1, core } = o;
    for (let i = bands.length - 1; i >= 0; i--) {
      const b = bands[i], kk = typeof k === 'function' ? k(i) : k;
      FX.band(g, cx, cy, b.r0 * kk, b.r1 * kk, b.col, { angle: (b.spin || 0) * t + i, sheen: b.sheen, edge: b.edge, mid: b.mid, alpha: b.alpha });
    }
    if (core) { g.beginPath(); g.arc(cx, cy, core.r * (typeof k === 'function' ? k(-1) : k), 0, TAU); g.fillStyle = core.col; g.fill(); }
  };
  /* a tunnel: rings are born at the core edge every `every` seconds and grow as r = core · e^(rate · age); width is a share of the radius */
  FX.tunnel = (g, o) => {
    const { cx = 540, cy = 960, t, core = 560, rate = 2.2, every = 0.25, width = 0.24, cols, max = 2400, t0 = -10, born } = o;
    const list = [];
    if (born) born.forEach((b, i) => list.push({ at: b, i }));
    else for (let n = Math.floor((t - t0) / every); n >= 0 && list.length < 60; n--) list.push({ at: t0 + n * every, i: n });
    for (const it of list) {
      const age = t - it.at; if (age < 0) continue;
      const r = core * Math.exp((typeof rate === 'function' ? rate(it.at) : rate) * age); if (r > max * 1.3) continue;
      const w = r * width, col = cols[((it.i % cols.length) + cols.length) % cols.length];
      FX.band(g, cx, cy, r, r + w, col, { angle: it.i * 1.7 + t * 0.4, sheen: 0.07 });
    }
    if (o.coreCol) { g.beginPath(); g.arc(cx, cy, core, 0, TAU); g.fillStyle = o.coreCol; g.fill(); }
  };

  /* the film's sea-ring set (S01 and S15 use exactly this, so the last frame matches the first): the SOS circle's halo repeated into four thick bands
     round a navy core. spin is in radians a second (R1 +12°/s, R2 −18°/s, R3 +24°/s, R4 −30°/s). FX.seaRings(g, Object.assign({ t, k }, FX.SEA)) */
  const D2R = Math.PI / 180;
  FX.SEA = { cx: 540, cy: 960, core: { r: 520, col: '#062A4A' }, bands: [
    { r0: 1180, r1: 1500, col: '#0B1F2E', spin: 12 * D2R },
    { r0: 900, r1: 1180, col: '#0D7F7B', spin: -18 * D2R },
    { r0: 690, r1: 900, col: '#36D9C6', spin: 24 * D2R },
    { r0: 520, r1: 690, col: '#7FE8DA', spin: -30 * D2R },
  ] };
  /* where the lockup sits when it is at rest (S01 and S15): icon 150 px at x 182–332, y 885–1035; wordmark 140 px from x 368 on the baseline y 1010
     (the icon's left edge to the full stop's ink is about 716 px, so its middle is on x 540) */
  FX.LOCK = { size: 140, icon: { x: 182, y: 885, size: 150 }, word: { x: 368, baseline: 1010 } };

  /* ---------- the lockup: app icon and wordmark ---------- */
  FX.lockup = (parent, o = {}) => {
    const el = L.el('div', 'lockup', parent), size = o.size || 140;
    const icon = L.el('img', 'lk-i', el); icon.src = '../img/brand/mark-sea.svg'; icon.decoding = 'sync';
    const word = L.el('div', 'mark lk-w', el); word.innerHTML = 'BREATH<span class="dot">.</span>';
    L.css(el, { fontSize: size + 'px' });
    return { el, icon, word };
  };

  /* ---------- a screen of the app as a pane in 3D (frameless, rounded, with a soft shadow) ---------- *
   * slab(parent, { src, w, h, top }) — src is a screenshot (390 pt wide at 3×); w is the pane's width in film px; the pane shows h px of it (in film px);
   * set({ x, y, s, rx, ry, rz, scroll, o, blur, persp }) — x, y is the pane's centre; scroll moves the picture up (in film px of the pane) */
  FX.slab = (parent, o) => {
    const el = L.el('div', 'slab', parent), img = L.el('img', 'slab-i', el);
    img.src = o.src; img.decoding = 'sync';
    const W = o.w || 640, H = o.h || Math.round(W * (844 / 390));
    L.css(el, { width: W + 'px', height: H + 'px', marginLeft: -W / 2 + 'px', marginTop: -H / 2 + 'px', borderRadius: (o.radius ?? 28) + 'px' });
    img.style.width = W + 'px';
    const over = o.over ? o.over.map((p) => { const im = L.el('img', 'slab-o', el); im.src = p.src; im.decoding = 'sync'; L.css(im, { width: W + 'px', top: (p.top || 0) + 'px' }); if (p.clip) im.style.clipPath = p.clip; return im; }) : [];
    return {
      el, img, over, W, H,
      set(p) {
        const t = `translate3d(${(p.x ?? 540).toFixed(2)}px,${(p.y ?? 960).toFixed(2)}px,0) perspective(${p.persp || 2200}px) rotateX(${(p.rx || 0).toFixed(3)}deg) rotateY(${(p.ry || 0).toFixed(3)}deg) rotateZ(${(p.rz || 0).toFixed(3)}deg) scale(${(p.s ?? 1).toFixed(4)})`;
        L.css(el, { transform: t, opacity: clamp(p.o ?? 1).toFixed(3), filter: (p.blur || 0) > 0.05 ? `blur(${p.blur.toFixed(2)}px)` : 'none' });
        if (p.scroll != null) L.css(img, { transform: `translate3d(0,${(-p.scroll).toFixed(2)}px,0)` });
      },
    };
  };

  /* a whip pan from one scene to the next: both move as one strip. u = FX.whip(t, t0, t1) goes 0 → 1 (easeInOutCubic) over [t0, t1];
     the scene that leaves is moved by −D·u, the scene that arrives by D·(1 − u) along the same axis (D = 1920 up/down, 1080 left/right).
     Both scenes use the same t0, t1 (and ask for motion blur over them) so the two halves read as one move. */
  FX.whip = (t, t0, t1) => L.E.inOut3(clamp((t - t0) / (t1 - t0)));
  /* the whip's blur along its path: the renderer takes k pictures a frame (FILM.subsAt) over a half-frame shutter; each picture is smeared over
     what the strip travels in its own share of it, so the k pictures join into one smooth streak instead of k stepped copies.
     Returns a CSS filter ('none' or url(#…)) for the moving element: L.css(el, { filter: FX.whipBlur('s04', t, 6.40, 6.64, 1920, 'y') }) */
  const wbf = {};
  FX.whipBlur = (key, t, t0, t1, D, axis = 'y') => {
    const x = clamp((t - t0) / (t1 - t0)), d = t1 - t0;
    const speed = x > 0 && x < 1 ? (D * (x < 0.5 ? 12 * x * x : 3 * (2 - 2 * x) ** 2)) / d : 0;
    const F = window.FILM, k = Math.max(1, F && F.i >= 0 && F.subsAt ? F.subsAt(F.i) : 1);
    const sig = (0.45 * speed * (1 / 60)) / k;
    if (sig <= 0.3) return 'none';
    let f = wbf[key];
    if (!f) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.cssText = 'position:absolute;width:0;height:0';
      const id = 'fxwb-' + key;
      svg.innerHTML = `<filter id="${id}" x="${axis === 'x' ? -0.2 : 0}" y="${axis === 'y' ? -0.2 : 0}" width="${axis === 'x' ? 1.4 : 1}" height="${axis === 'y' ? 1.4 : 1}" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="0 0"/></filter>`;
      document.body.appendChild(svg);
      f = wbf[key] = { id, g: svg.querySelector('feGaussianBlur'), last: '' };
    }
    const sd = axis === 'x' ? `${sig.toFixed(2)} 0` : `0 ${sig.toFixed(2)}`;
    if (sd !== f.last) { f.g.setAttribute('stdDeviation', sd); f.last = sd; }
    return `url(#${f.id})`;
  };

  /* ---------- a short camera shake: amp px, over dur seconds from t0 ---------- */
  FX.shake = (t, t0, amp = 8, dur = 2 / 30, seed = 1) => {
    const u = (t - t0) / dur; if (u < 0 || u >= 1) return [0, 0];
    const k = Math.floor(u * 2), a = amp * (1 - u);
    return [(L.rand(k, seed) * 2 - 1) * a, (L.rand(k, seed + 7) * 2 - 1) * a];
  };
})();
