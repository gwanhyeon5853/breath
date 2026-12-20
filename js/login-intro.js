/* BREATH — the opening of the login screen (index.html, the front door).
 *
 * About two seconds, each time someone who is logged out opens the login card: a dark green screen, the word BREATH. flows into place,
 * then the whole screen sweeps away to the left and the login card is underneath.
 * The screen is cut into thin rows. Each row starts moving at its own moment, and those moments follow two slow waves with random phases
 * (different on every visit), scaled to fill 0..1. Neighbouring rows therefore move almost together, so the edge bends like a breath
 * instead of breaking into steps, and the word bends with it as it goes.
 *
 * When (the inline script in index.html's <head> decides and sets html.li-on): logged out, on #/, #/login or #/signup (or no #),
 * not with reduced motion or data-saver, not inside a frame or in a tab opened in the background. ?intro in the address shows it anyway (to show someone).
 * A tap, a click or any key sweeps it away at once. Fail-safes: it waits at most 0.9 s for the font, it never stays longer than 6 s,
 * and css/login-intro.css clears the screen even if this script dies. Nothing here talks to a server.
 */
(function () {
  'use strict';
  const html = document.documentElement, cv = document.getElementById('li');
  if (!cv) return;
  if (!html.classList.contains('li-on')) { cv.parentNode.removeChild(cv); return; }
  const g = cv.getContext && cv.getContext('2d');

  const TAU = Math.PI * 2, BG = '#0F1D18', INK = '#F2F8F2', DOT = '#19B374';
  const A0 = 0.1, SPA = 0.26, DURA = 0.58;        // the word flows in: first row starts at A0, the last SPA later, each takes DURA (seconds)
  const AUTO = 1.02;                              // then the sweep starts by itself
  let SPB = 0.32, DURB = 0.64;                    // the sweep: spread of the start moments, and how long each row takes
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const out3 = (x) => 1 - Math.pow(1 - x, 3);
  const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  let done = false, started = false, raf = 0, t0 = -1, B0 = -1;
  function end() {
    if (done) return; done = true; cancelAnimationFrame(raf);
    document.removeEventListener('keydown', onKey, true);
    html.classList.remove('li-on');
    if (cv.parentNode) cv.parentNode.removeChild(cv);
  }
  if (!g) { end(); return; }

  /* the moment each row starts (0..1): two slow waves down the screen with random phases, scaled so the earliest row is 0 and the latest 1
     (the phases are picked once per visit, so a window that changes size mid-way keeps the same shape, only rescaled) */
  const PH = [0, 1].map(() => ({ a: Math.random() * TAU, b: Math.random() * TAU, f1: 0.8 + Math.random() * 0.5, f2: 2 + Math.random() }));
  function waves(n, p) {
    const k1 = TAU * p.f1 / n, k2 = TAU * p.f2 / n;                        // about one long wave and two or three short ones per screen
    const v = new Array(n); let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < n; i++) { v[i] = 0.7 * Math.sin(p.a + i * k1) + 0.3 * Math.sin(p.b + i * k2); if (v[i] < lo) lo = v[i]; if (v[i] > hi) hi = v[i]; }
    for (let i = 0; i < n; i++) v[i] = hi - lo < 1e-6 ? 0.5 : (v[i] - lo) / (hi - lo);
    return v;
  }
  /* around the word, the rows keep closer to their average moment (smoothly, so the edge still bends there): the word leans as it goes instead of tearing into lines */
  function calm(v) {
    if (r1 < r0) return v;
    let mean = 0; for (let i = r0; i <= r1; i++) mean += v[i]; mean /= r1 - r0 + 1;
    const c = (r0 + r1) / 2, reach = Math.max(1, (r1 - r0) * 1.1);
    for (let i = 0; i < v.length; i++) { const d = Math.abs(i - c) / reach; if (d < 1) v[i] += (mean - v[i]) * 0.82 * (1 - sstep(0.45, 1, d)); }
    return v;
  }

  /* sizes: the canvas in device pixels, rows two device pixels tall, the word drawn once on its own small canvas (just the band it sits in) */
  const SL = 2;
  let CW = 0, CH = 0, N = 0, word = null, WY = 0, r0 = 0, r1 = -1, offA = [], offB = [], TA = 0;
  function layout() {
    const w = window.innerWidth || html.clientWidth || 360, h = window.innerHeight || html.clientHeight || 640, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(w * dpr)), ch = Math.max(1, Math.round(h * dpr));
    if (cw === CW && ch === CH) return;
    CW = cv.width = cw; CH = cv.height = ch; N = Math.ceil(CH / SL);
    const fs = Math.round(Math.min(w * 0.16, h * 0.19, 164) * dpr), font = '700 ' + fs + 'px "Space Grotesk", "Pretendard Variable", system-ui, sans-serif';
    g.font = font;
    const m = g.measureText('BREATH'), wB = m.width, wD = g.measureText('.').width;
    const asc = m.actualBoundingBoxAscent || fs * 0.72, desc = m.actualBoundingBoxDescent || fs * 0.05;
    const x0 = Math.round((CW - wB - wD) / 2), by = Math.round(CH * 0.47 + asc / 2);
    r0 = Math.max(0, Math.floor((by - asc - 4 * dpr) / SL)); r1 = Math.min(N - 1, Math.ceil((by + desc + 4 * dpr) / SL));
    WY = r0 * SL;
    word = document.createElement('canvas'); word.width = CW; word.height = Math.max(SL, (r1 + 1) * SL - WY);
    const t = word.getContext('2d');
    t.font = font;
    t.fillStyle = INK; t.fillText('BREATH', x0, by - WY);
    t.fillStyle = DOT; t.fillText('.', x0 + wB, by - WY);
    TA = Math.min(w * 0.16, 150) * dpr;                                     // the word drifts in from this far to the right
    offA = waves(N, PH[0]); offB = calm(waves(N, PH[1]));
  }

  function wordRow(i, y, h, t, dx) {
    const pa = clamp((t - A0 - SPA * offA[i]) / DURA, 0, 1);
    if (pa <= 0) return;
    g.globalAlpha = Math.min(1, pa * 1.8);
    g.drawImage(word, 0, y - WY, CW, h, dx + (1 - out3(pa)) * TA, y, CW, h);
    g.globalAlpha = 1;
  }
  function frame(now) {
    if (done) return;
    raf = requestAnimationFrame(frame);
    if (t0 < 0) { t0 = now; cv.classList.add('drawn'); }
    const t = (now - t0) / 1000;
    if (B0 < 0 && t >= AUTO) B0 = AUTO;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.fillStyle = BG;
    if (B0 < 0) {                                                           // the word flowing in: the screen stays put, only its rows move
      g.fillRect(0, 0, CW, CH);
      for (let i = r0; i <= r1; i++) { const y = i * SL; wordRow(i, y, Math.min(SL, CH - y), t, 0); }
      return;
    }
    let left = 0;
    for (let i = 0; i < N; i++) {                                           // the sweep: every row slides off to the left from its own moment
      const pb = inOut(clamp((t - B0 - SPB * offB[i]) / DURB, 0, 1));
      if (pb >= 1) continue;
      left++;
      const y = i * SL, h = Math.min(SL, CH - y), dx = -pb * (CW + 4);
      g.fillRect(dx, y, CW, h);
      if (i >= r0 && i <= r1) wordRow(i, y, h, t, dx);
    }
    if (!left) end();
  }

  /* a tap, a click or a key: sweep away now (a little faster) */
  function skip() {
    if (done) return;
    if (t0 < 0) { end(); return; }
    const t = (performance.now() - t0) / 1000;
    if (B0 < 0 || B0 > t) { B0 = t; SPB = 0.16; DURB = 0.42; }
  }
  function onKey(e) { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') e.preventDefault(); skip(); }
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); skip(); });
  document.addEventListener('keydown', onKey, true);

  /* start once the page's scripts have run (the login card is drawn underneath) and the word's font is in — never later than 0.9 s */
  function start() { if (started || done) return; started = true; layout(); raf = requestAnimationFrame(frame); }
  let fontIn = Promise.resolve();
  try { if (document.fonts && document.fonts.load) fontIn = document.fonts.load('700 64px "Space Grotesk"', 'BREATH.').catch(() => {}); } catch (e) { /* use whatever font is there */ }
  const pageIn = new Promise((res) => { if (document.readyState !== 'loading') res(); else document.addEventListener('DOMContentLoaded', res, { once: true }); });
  Promise.all([fontIn, pageIn]).then(start, start);
  setTimeout(start, 900);
  setTimeout(end, 6000);                                                    // even if frames stop coming (a tab in the background), the login card is never kept hidden
  window.addEventListener('resize', () => { if (started && !done) layout(); });
})();
