/* BREATH film — small helpers every scene uses: easing, keyframes, colour, text, the rolling numbers, the phone, rings, grain and dust.
 * Everything here is a pure function of time (no animation state of its own), so any frame can be drawn again and look the same.
 */
(function () {
  'use strict';
  const L = (window.FL = {});
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, f) => a + (b - a) * f;
  const map = (x, a, b, c = 0, d = 1) => lerp(c, d, clamp((x - a) / (b - a)));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  L.clamp = clamp; L.lerp = lerp; L.map = map; L.smooth = smooth;

  /* ---------- easing ---------- */
  function bezier(x1, y1, x2, y2) {                       // CSS cubic-bezier(x1, y1, x2, y2)
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t, sy = (t) => ((ay * t + by) * t + cy) * t, dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      x = clamp(x); let t = x;
      for (let i = 0; i < 8; i++) { const e = sx(t) - x; if (Math.abs(e) < 1e-6) break; const d = dx(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
      let lo = 0, hi = 1; if (Math.abs(sx(t) - x) > 1e-5) { t = x; for (let i = 0; i < 30; i++) { const v = sx(t); if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; } }
      return sy(t);
    };
  }
  const E = (L.E = {
    linear: (x) => clamp(x),
    in2: (x) => clamp(x) ** 2, out2: (x) => 1 - (1 - clamp(x)) ** 2,
    in3: (x) => clamp(x) ** 3, out3: (x) => 1 - (1 - clamp(x)) ** 3,
    inOut3: (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; },
    out4: (x) => 1 - (1 - clamp(x)) ** 4, in4: (x) => clamp(x) ** 4,
    out5: (x) => 1 - (1 - clamp(x)) ** 5,
    outExpo: (x) => { x = clamp(x); return x === 1 ? 1 : 1 - Math.pow(2, -10 * x); },
    inExpo: (x) => { x = clamp(x); return x === 0 ? 0 : Math.pow(2, 10 * x - 10); },
    inOutExpo: (x) => { x = clamp(x); if (x === 0 || x === 1) return x; return x < 0.5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2; },
    inOutSine: (x) => -(Math.cos(Math.PI * clamp(x)) - 1) / 2,
    outBack: (x, s = 1.70158) => { x = clamp(x); const c3 = s + 1; return 1 + c3 * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); },
    /* the app's curves */
    app: bezier(0.22, 0.8, 0.24, 1), snappy: bezier(0.2, 0.9, 0.1, 1), glide: bezier(0.65, 0, 0.35, 1), whip: bezier(0.7, 0, 0.2, 1),
    bezier,
  });
  /* a damped spring from 0 to 1 (overshoots when zeta < 1), as a function of seconds */
  E.spring = (t, freq = 2.2, zeta = 0.55) => {
    if (t <= 0) return 0; const w = 2 * Math.PI * freq;
    if (zeta >= 1) return 1 - (1 + w * t) * Math.exp(-w * t);
    const wd = w * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + (zeta * w / wd) * Math.sin(wd * t));
  };
  L.ease = (name) => (typeof name === 'function' ? name : E[name] || E.linear);

  /* keyframes: K(t, [[t0, v0], [t1, v1, 'out3'], …]) — the easing named on a key is used on the way INTO it; numbers or arrays of numbers */
  L.K = (t, keys) => {
    if (!keys.length) return 0;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1, e] = keys[i];
      if (t <= t1) {
        const [t0, v0] = keys[i - 1]; const f = L.ease(e || 'inOut3')((t - t0) / Math.max(1e-9, t1 - t0));
        return Array.isArray(v0) ? v0.map((x, k) => lerp(x, v1[k], f)) : lerp(v0, v1, f);
      }
    }
    return keys[keys.length - 1][1];
  };
  /* 0→1 over [a, b] with an easing */
  L.P = (t, a, b, e = 'inOut3') => L.ease(e)((t - a) / Math.max(1e-9, b - a));
  /* a deterministic pseudo-random number for an integer seed (and a second one) */
  L.rand = (i, j = 0) => { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  L.noise1 = (x, s = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(L.rand(i, s), L.rand(i + 1, s), u) * 2 - 1; };

  /* ---------- colour ---------- */
  const hex = (h) => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  L.hex = hex;
  L.mix = (a, b, f) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], clamp(f))).toString(16).padStart(2, '0')).join(''); };
  L.rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
  L.C = { turq: '#36D9C6', teal: '#0D7F7B', navy: '#062A4A', deep: '#041A2E', ink: '#0B1F2E', mist: '#EEF3F5', white: '#F0F8FA', mint: '#9FF0E4', sea: '#14A99A', coral: '#FF6A4D', gold: '#FFD166' };

  /* ---------- DOM ---------- */
  L.el = (tag, cls, parent, style) => { const e = document.createElement(tag); if (cls) e.className = cls; if (style) Object.assign(e.style, style); if (parent) parent.appendChild(e); return e; };
  L.css = (e, s) => { for (const k in s) { const v = s[k]; if (e.__s && e.__s[k] === v) continue; (e.__s || (e.__s = {}))[k] = v; if (k.startsWith('--')) e.style.setProperty(k, v); else e.style[k] = v; } };
  /* grapheme-safe split of a line into spans (Korean syllables, letters, spaces kept) */
  L.split = (parent, text, cls = 'ch') => {
    parent.textContent = '';
    const seg = window.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(text), (s) => s.segment) : Array.from(text);
    return seg.map((g) => { const s = L.el('span', g === ' ' ? cls + ' sp' : cls, parent); s.textContent = g === ' ' ? '\u00A0' : g; return s; });
  };
  L.words = (parent, text, cls = 'wd') => { parent.textContent = ''; const out = []; text.split(' ').forEach((w, i, a) => { const s = L.el('span', cls, parent); s.textContent = w; out.push(s); if (i < a.length - 1) parent.appendChild(document.createTextNode(' ')); }); return out; };

  /* ---------- letters and words coming in and going out ---------- *
   * anim(spans, lt, { at, stagger, dur, ease, order, from: { x, y, blur, scale, rot, o }, out: { at, stagger, dur, ease, to: { … } } })
   * every span moves from "from" to its place, one after another (order: 'left' | 'center' | 'rev' | 'rand'), then, if out is given, on to "to" */
  L.anim = (spans, lt, o) => {
    const n = spans.length, f = o.from || {}, ein = L.ease(o.ease || 'out4');
    for (let i = 0; i < n; i++) {
      const sp = spans[i];
      const ord = o.order === 'center' ? Math.abs(i - (n - 1) / 2) : o.order === 'rev' ? n - 1 - i : o.order === 'rand' ? L.rand(i, o.seed || 17) * n : i;
      const k = ein((lt - (o.at || 0) - ord * (o.stagger ?? 0.03)) / (o.dur || 0.6)), q = 1 - k;
      let x = (f.x || 0) * q, y = (f.y || 0) * q, b = (f.blur || 0) * q, s = 1 + ((f.scale ?? 1) - 1) * q, r = (f.rot || 0) * q, a = lerp(f.o ?? 0, 1, k);
      if (o.out) {
        const to = o.out.to || {}, oo = o.out.order === 'center' ? Math.abs(i - (n - 1) / 2) : o.out.order === 'rev' ? n - 1 - i : ord;
        const u = L.ease(o.out.ease || 'in3')((lt - o.out.at - oo * (o.out.stagger ?? 0.02)) / (o.out.dur || 0.4));
        x += (to.x || 0) * u; y += (to.y || 0) * u; b += (to.blur || 0) * u; s *= 1 + ((to.scale ?? 1) - 1) * u; r += (to.rot || 0) * u; a *= 1 - u * (1 - (to.o ?? 0));
      }
      L.css(sp, { transform: `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${s.toFixed(4)}) rotate(${r.toFixed(2)}deg)`, opacity: clamp(a).toFixed(3), filter: b > 0.05 ? `blur(${b.toFixed(2)}px)` : 'none' });
    }
  };
  /* place an element: x, y (film px, its centre unless anchor says otherwise), scale, rotation, opacity, blur */
  L.put = (e, p) => {
    const t = `translate3d(${(p.x || 0).toFixed(2)}px,${(p.y || 0).toFixed(2)}px,0)` + (p.rx || p.ry ? ` perspective(${p.persp || 1800}px) rotateX(${(p.rx || 0).toFixed(2)}deg) rotateY(${(p.ry || 0).toFixed(2)}deg)` : '') + ` rotate(${(p.rot || 0).toFixed(2)}deg) scale(${(p.s ?? 1).toFixed(4)})`;
    const st = { transform: t, opacity: clamp(p.o ?? 1).toFixed(3), filter: (p.blur || 0) > 0.05 ? `blur(${p.blur.toFixed(2)}px)` : 'none' };
    if (p.vis != null) st.visibility = p.vis ? 'visible' : 'hidden';
    L.css(e, st);
  };

  /* ---------- the rolling number (the app's odometer, as a function of a value) ---------- *
   * odo(host, { digits, size }) → set(value, blurPerStep): each digit is a column 0‥9 that is placed at value/10^k, so the ones digit moves
   * continuously and the higher digits move a beat later only when the lower ones pass 9 → 0 (like a mechanical counter). */
  L.odo = (host, o = {}) => {
    const n = o.digits || 3; host.textContent = ''; host.classList.add('odo');
    L.el('span', 'odo-s', host).textContent = '0';           // the baseline strut (see film.css)
    const cols = [];
    for (let i = 0; i < n; i++) {
      const w = L.el('span', 'odo-d', host), col = L.el('span', 'odo-c', w);
      for (let d = 0; d <= 10; d++) L.el('span', 'odo-n', col).textContent = String(d % 10);
      cols.push({ w, col });
    }
    let last = null, measured = false;
    const measure = () => {                                  // the width of one figure, in em, once the font is in
      measured = true; const fs = parseFloat(getComputedStyle(host).fontSize) || 100, probe = L.el('span', 'odo-n', host); probe.style.cssText = 'position:absolute;visibility:hidden;width:auto';
      probe.textContent = '0'; const w = probe.getBoundingClientRect().width; probe.remove(); if (w > 0) host.style.setProperty('--dw', (w / fs).toFixed(4) + 'em');
    };
    return {
      /* v may be fractional: 41.5 is halfway between 41 and 42. Each column k sits at floor(v/10^k) % 10 and only turns while everything below it
         rolls over (v mod 10^k between 10^k − 1 and 10^k), so the higher digits move a beat later, like the app's counter. */
      set(v) {
        if (!measured) measure();
        v = Math.max(0, v); if (last === v) return; last = v;
        cols.forEach((c, i) => {
          const k = n - 1 - i, p = Math.pow(10, k);
          const roll = clamp((v % p) - (p - 1));                                   // 0‥1 while this column turns
          const pos = (Math.floor(v / p) % 10) + roll;
          c.col.style.transform = `translateY(${(-pos / 11 * 100).toFixed(3)}%)`;
          const speed = Math.sin(Math.PI * roll);
          c.col.style.filter = speed > 0.04 ? `blur(${(speed * (o.blur ?? 3)).toFixed(2)}px)` : 'none';
          const vis = k === 0 ? 1 : clamp(v - (p - 1));                              // a new leading digit opens up as it arrives
          c.w.style.setProperty('--v', vis.toFixed(3));
        });
      },
    };
  };

  /* ---------- the phone: a real screenshot in a device frame ---------- *
   * phone(parent, { shot, w }) → { el, screen, img, set({ scroll, tap:[x,y,k] }) } — the screenshot is 390 × 844 points (or a longer page); w is the
   * device width in film pixels; scroll is in screenshot points; tap draws a soft ripple at screenshot point (x, y) with progress k 0‥1 */
  L.phone = (parent, o) => {
    const el = L.el('div', 'ph', parent), screen = L.el('div', 'ph-s', el), img = L.el('img', 'ph-i', screen), tap = L.el('i', 'ph-tap', screen), glare = L.el('i', 'ph-g', el);
    img.src = o.src; img.decoding = 'sync';
    const W = o.w || 560, s = W / 390; el.style.width = W + 'px'; el.style.height = Math.round(844 * s) + 'px'; el.style.setProperty('--s', s);
    return {
      el, screen, img, glare, s,
      set(p = {}) {
        if (p.scroll != null) img.style.transform = `translateY(${-p.scroll * s}px)`;
        if (p.tap) { const [x, y, k] = p.tap; L.css(tap, { left: x * s + 'px', top: y * s + 'px', opacity: String(k > 0 && k < 1 ? Math.sin(Math.PI * k) * 0.55 : 0), transform: `translate(-50%,-50%) scale(${0.3 + k * 1.4})` }); }
        if (p.glare != null) glare.style.setProperty('--gx', (p.glare * 100).toFixed(1) + '%');
      },
    };
  };

  /* put an absolutely placed text element so that its first line's baseline is at y (film px from the top of its offset parent).
     Call it after the fonts are in (in a scene's layout(), not in build()). Returns the offset it measured. */
  L.toBaseline = (el, y) => {
    const probe = document.createElement('span'); probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    el.insertBefore(probe, el.firstChild); el.style.top = '0px';
    const b = probe.getBoundingClientRect().top - el.getBoundingClientRect().top; probe.remove();
    el.style.top = (y - b).toFixed(2) + 'px'; return b;
  };

  /* ---------- grain (the app's texture, shifted every frame) ---------- */
  L.grain = (parent, o = {}) => {
    const g = L.el('div', 'grain', parent); g.style.opacity = String(o.opacity ?? 0.07);
    return { el: g, set(frame) { const i = frame | 0; g.style.backgroundPosition = `${Math.floor(L.rand(i, 1) * 256)}px ${Math.floor(L.rand(i, 2) * 256)}px`; } };
  };

  /* ---------- a canvas layer in film pixels ---------- */
  L.canvas = (parent, cls = 'cv', w = 1080, h = 1920) => { const c = L.el('canvas', cls, parent); c.width = w; c.height = h; return { el: c, g: c.getContext('2d') }; };

  /* concentric rings around (cx, cy): radii grow with "travel" so it reads as flying through a tunnel */
  L.rings = (g, o) => {
    const { cx = 540, cy = 960, travel = 0, count = 14, gap = 150, width = 26, colors = [L.C.turq, L.C.teal, L.C.mint, '#1B4262'], alpha = 1, fade = 0.9 } = o;
    g.save(); g.globalAlpha = alpha; g.lineCap = 'round';
    for (let i = count - 1; i >= 0; i--) {
      const z = i + 1 - (travel % 1), k = Math.floor(travel), idx = ((i + k) % colors.length + colors.length) % colors.length;
      const r = Math.pow(z, 1.55) * gap * 0.55;
      if (r < 2) continue;
      const a = clamp(1 - (z / count) * fade) * clamp(z * 1.3);
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.strokeStyle = L.rgba(colors[idx], a); g.lineWidth = width * Math.pow(z, 0.9) * 0.35; g.stroke();
    }
    g.restore();
  };
  /* radial speed lines (seeded), strength 0‥1 */
  L.speed = (g, o) => {
    const { cx = 540, cy = 960, k = 1, n = 90, seed = 3, color = '#FFFFFF', t = 0 } = o; if (k <= 0) return;
    g.save(); g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = L.rand(i, seed) * Math.PI * 2, r0 = 160 + L.rand(i, seed + 1) * 700, len = (120 + L.rand(i, seed + 2) * 520) * k, ph = (t * (1.5 + L.rand(i, seed + 3) * 2) + L.rand(i, seed + 4)) % 1;
      const rr = r0 + ph * 900, x0 = cx + Math.cos(a) * rr, y0 = cy + Math.sin(a) * rr, x1 = cx + Math.cos(a) * (rr + len), y1 = cy + Math.sin(a) * (rr + len);
      const lg = g.createLinearGradient(x0, y0, x1, y1); lg.addColorStop(0, L.rgba(color, 0)); lg.addColorStop(1, L.rgba(color, 0.55 * k * Math.sin(Math.PI * ph)));
      g.strokeStyle = lg; g.lineWidth = 1.5 + L.rand(i, seed + 5) * 3.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    g.restore();
  };
  /* dust: n seeded particles that fly from a scattered cloud into target points (or back out), k 0 = scattered, 1 = gathered */
  L.dust = (g, o) => {
    const { pts, k = 1, t = 0, seed = 7, size = 3.2, color = '#F0F8FA', spread = 900, cx = 540, cy = 960, alpha = 1 } = o;
    g.save();
    for (let i = 0; i < pts.length; i++) {
      const [tx, ty] = pts[i], d = clamp(k * 1.25 - L.rand(i, seed) * 0.25), e = L.E.inOut3(d);
      const a = L.rand(i, seed + 1) * Math.PI * 2, r = (0.35 + L.rand(i, seed + 2)) * spread, wob = 14 * (1 - e);
      const sx = cx + Math.cos(a) * r + L.noise1(t * 0.8 + i * 0.13, seed) * 40, sy = cy + Math.sin(a) * r + L.noise1(t * 0.8 + i * 0.17, seed + 9) * 40;
      const x = lerp(sx, tx, e) + L.noise1(t * 2 + i, 3) * wob, y = lerp(sy, ty, e) + L.noise1(t * 2 + i, 4) * wob;
      const s = size * (0.6 + L.rand(i, seed + 3) * 0.9) * (1.6 - 0.6 * e);
      g.globalAlpha = alpha * (0.25 + 0.75 * clamp(d * 1.4)) * (0.55 + 0.45 * L.rand(i, seed + 4));
      g.fillStyle = color; g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  };
  /* points sampled from text drawn on an offscreen canvas (for dust that forms words) */
  L.textPoints = (text, font, o = {}) => {
    const w = o.w || 1080, h = o.h || 400, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2);
    const d = g.getImageData(0, 0, w, h).data, out = [], step = o.step || 6;
    for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) if (d[(y * w + x) * 4 + 3] > 128) out.push([x + (o.x || 0) - w / 2, y + (o.y || 0) - h / 2]);
    return out;
  };
})();
