/* BREATH film — the opening, 0–6.64 s (builder "open").
 *   S01  0.00–1.00  the lockup lands on the sea rings, then the camera dives into the wordmark's full stop (the frame ends solid #36D9C6)
 *   S02  1.00–4.46  a ring tunnel seen head-on round a flat navy core, the two question lines slam in on the beat; from 3.50 the whole picture
 *                   leaves to the left in 2 px rows, the login film's own sweep (js/login-intro.js), and S03 shows through
 *   S03  3.50–6.64  the teal world: the headline, the sub line and the real home screen as a slab in 3D; whip up at 6.40–6.64 (S04 comes from below)
 * Every frame is a pure function of time. Sizes and times are the storyboard's (film/board.md). Both films (Korean, English) share every time and
 * every movement; texts, type sizes and the crops of the app's screens have a value per language, side by side (F.tr).
 */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, X = window.FX, { clamp } = L, E = L.E;
  const TAU = Math.PI * 2;
  const H_SIZE = F.tr(132, 148);                      // S03's headline: Latin letters fill less of their em than Hangul, so English is set larger
  const TURQ = '#36D9C6', NAVY = '#062A4A', TEAL = '#0D7F7B', WHITE = '#F0F8FA';

  /* ---------- styles (all prefixed open-) ---------- */
  const style = document.createElement('style');
  style.textContent = `
    .open-full { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
    .open-world { transform-origin: 0 0; }
    .open-lock { will-change: auto !important; transform-origin: 50% 50%; gap: 0 !important; }
    .open-lock .lk-i { width: 150px; height: 150px; }
    .open-lock .lk-w { position: relative; margin-left: 36px; }
    .open-s3 { will-change: transform; }
    .open-h { position: absolute; left: 90px; top: 0; white-space: nowrap; color: ${WHITE}; font-family: 'Pretendard Variable', sans-serif;
      font-weight: 900; font-size: ${H_SIZE}px; line-height: 1; letter-spacing: -0.03em; will-change: transform, opacity; }
    .open-h .open-en { font-family: 'Space Grotesk', sans-serif; font-weight: 700; letter-spacing: -0.02em; }
    .open-sub { position: absolute; left: 90px; top: 0; white-space: nowrap; color: rgba(240, 248, 250, 0.85); font-family: 'Pretendard Variable', sans-serif;
      font-weight: 700; font-size: 56px; line-height: 1; letter-spacing: -0.02em; will-change: transform, opacity; }
    .open-slab { width: 640px; height: 1385px; margin-left: -320px; margin-top: -692.5px; border-radius: 28px; background: #0B1F2E; }
    .open-slab canvas { position: absolute; left: 0; top: 0; width: 640px; height: 1385px; display: block; }
  `;
  document.head.appendChild(style);
  const s1 = {}, s2 = {}, s3 = {};

  /* a 1080 × 1920 canvas drawn on the CPU: big gradient fills and many small row copies are several times faster there than on the
     renderer's software GL (FL.canvas makes a GPU one) */
  const cpuCanvas = (parent) => { const el = L.el('canvas', 'cv', parent); el.width = F.W; el.height = F.H; return { el, g: el.getContext('2d', { willReadFrequently: true }) }; };

  /* the stage's own scale (1 in the renderer; a browser preview may fit it to the window) */
  const stageBox = () => { const r = document.getElementById('film').getBoundingClientRect(); return { x: r.left, y: r.top, k: r.width / F.W }; };
  const rel = (el) => { const s = stageBox(), r = el.getBoundingClientRect(); return { x: (r.left - s.x) / s.k, y: (r.top - s.y) / s.k, w: r.width / s.k, h: r.height / s.k }; };
  const baselineOf = (el) => {                         // film y of an element's first baseline
    const p = document.createElement('span'); p.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    el.insertBefore(p, el.firstChild); const y = rel(p).y; p.remove(); return y;
  };
  const ink = (text, font, ls = 0) => {                 // the ink box of a line of text, relative to its origin and baseline
    const g = document.createElement('canvas').getContext('2d'); g.font = font; g.letterSpacing = ls + 'px';
    const m = g.measureText(text);
    return { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent, adv: m.width };
  };
  /* a line of text drawn once into its own canvas (with tracking, which FX.textCanvas does not take), padded for blur */
  const textCv = (text, font, ls, col, pad = 44) => {
    const m = ink(text, font, ls), c = document.createElement('canvas');
    const iw = Math.ceil(m.l + m.r), ih = Math.ceil(m.a + m.d);
    c.width = iw + pad * 2; c.height = ih + pad * 2;
    const g = c.getContext('2d', { willReadFrequently: true }); g.font = font; g.letterSpacing = ls + 'px'; g.fillStyle = col; g.textBaseline = 'alphabetic';
    g.fillText(text, pad + m.l, pad + m.a);
    return { canvas: c, w: c.width, h: c.height, cx: pad + (m.l + m.r) / 2, cy: pad + (m.a + m.d) / 2, a: m.a, d: m.d, inkW: m.l + m.r };
  };

  /* ====================================================================================================================================
   * S01 — lockup burst (0–1 s)
   * ==================================================================================================================================== */
  const RING_DUR = 0.38, RING_STAG = 0.04;           // each band takes 0.38 s, the innermost first, 0.04 s apart: all land by 0.50
  const ringK = (i, t) => {                           // i: 0 = R1 (outer) … 3 = R4 (inner); -1 = the core (moves with R4)
    const j = i < 0 ? 3 : i, d = (3 - j) * RING_STAG;
    return E.outBack(clamp((t - d) / RING_DUR), 1.2);
  };
  /* FX.band's tube shading, drawn as a disc that reaches 'pad' px inside the band: the bands are drawn from the outside in, so while one band
     overshoots and settles a beat before its neighbour, no navy gap opens between them. At rest it is exactly FX.seaRings' picture. */
  const shade = (hex, f) => (f >= 0 ? L.mix(hex, '#FFFFFF', f) : L.mix(hex, '#000000', -f));
  const seaBand = (g, cx, cy, r0, r1, col, angle, pad) => {
    if (r1 <= 0.5 || r1 <= r0) return;
    r0 = Math.max(0, r0); const ri = Math.max(0, r0 - pad);
    const gr = g.createRadialGradient(cx, cy, r0, cx, cy, r1);
    gr.addColorStop(0, shade(col, -0.12)); gr.addColorStop(0.5, shade(col, 0.1)); gr.addColorStop(1, shade(col, -0.12));
    g.beginPath(); g.arc(cx, cy, r1, 0, TAU); if (ri > 0) g.arc(cx, cy, ri, 0, TAU, true); g.closePath();
    g.fillStyle = gr; g.fill('evenodd');
    const cg = g.createConicGradient(angle, cx, cy), s = 0.06;
    cg.addColorStop(0, `rgba(255,255,255,${s})`); cg.addColorStop(0.25, 'rgba(0,0,0,0)'); cg.addColorStop(0.5, `rgba(0,0,0,${s})`); cg.addColorStop(0.75, 'rgba(0,0,0,0)'); cg.addColorStop(1, `rgba(255,255,255,${s})`);
    g.fillStyle = cg; g.fill('evenodd');
  };
  const drawSea = (g, t) => {
    const S = X.SEA, n = S.bands.length;
    for (let i = 0; i < n; i++) {                      // outer first
      const b = S.bands[i], k = ringK(i, t), kin = i < n - 1 ? ringK(i + 1, t) : ringK(-1, t);
      const pad = Math.max(0, b.r0 * k - (i < n - 1 ? S.bands[i + 1].r0 : S.core.r) * kin) + 2;
      seaBand(g, S.cx, S.cy, b.r0 * k, b.r1 * k, b.col, (b.spin || 0) * t + i, pad);
    }
    const kc = ringK(-1, t);
    if (kc > 0) { g.beginPath(); g.arc(S.cx, S.cy, S.core.r * kc, 0, TAU); g.fillStyle = S.core.col; g.fill(); }
  };
  const LAND = 0.35, PUSH0 = 0.35, PUSH1 = 0.80, DIVE0 = 0.80, DIVE1 = 1.0, T_COVER = 0.958, PUSH = 1.04;
  /* motion blur that is smooth even where the picture changes a lot inside one frame (the dive, the whip). The renderer takes k pictures a
     frame where a scene asks for blur (FILM.subsAt), each standing for 1/k of a half-frame shutter; a single look (a peek: FILM.i < 0) gets the
     whole shutter. Each picture fills its own share, so the renderer's k pictures join into one smear instead of k separate copies. */
  const SHUTTER = 1 / 60;
  const slice = () => SHUTTER / Math.max(1, F.i >= 0 ? F.subsAt(F.i) : 1);
  const diveS = (t) => 1 + (s1.sEnd - 1) * E.in4((t - DIVE0) / (DIVE1 - DIVE0));
  /* the lockup drawn into a canvas exactly where the DOM one is (for the dive, where it must be blurred with the rings) */
  function drawLockup(g) {
    const R = s1.rest, C = s1.C;
    g.save(); g.translate(C.x, C.y); g.scale(PUSH, PUSH); g.translate(-C.x, -C.y);
    g.save(); g.beginPath(); g.roundRect(R.icon.x, R.icon.y, R.icon.w, R.icon.h, s1.iconR); g.clip();
    g.drawImage(s1.lk.icon, R.icon.x, R.icon.y, R.icon.w, R.icon.h); g.restore();
    g.font = `700 ${X.LOCK.size}px "Space Grotesk"`; g.letterSpacing = (-0.02 * X.LOCK.size) + 'px'; g.textBaseline = 'alphabetic';
    g.fillStyle = WHITE; g.fillText('BREATH', R.word.x, R.base);
    g.fillStyle = TURQ; g.fillText('.', R.dotX, R.base);
    g.restore();
  }
  function seaAt(g, t, s, withLockup) {               // the S01 picture with the camera at scale s about the full stop
    const D = s1.D;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = NAVY; g.fillRect(0, 0, F.W, F.H);
    g.setTransform(s, 0, 0, s, (1 - s) * D.x, (1 - s) * D.y);
    drawSea(g, t);
    if (withLockup) drawLockup(g);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  F.scene({
    id: 'S01', start: 0, end: 1.0, z: 10,
    blur: [[0.80, 1.0, 8]],
    build(el) {
      s1.cv = cpuCanvas(el);
      const off = () => { const c = document.createElement('canvas'); c.width = F.W; c.height = F.H; return [c, c.getContext('2d', { willReadFrequently: true })]; };
      [s1.base, s1.bg] = off(); [s1.buf, s1.bufG] = off();           // two pictures off screen for the zoom blur
      s1.world = L.el('div', 'open-full open-world', el);
      s1.lk = X.lockup(s1.world, { size: X.LOCK.size });
      s1.lk.el.classList.add('open-lock');
      s1.dot = s1.lk.word.querySelector('.dot');
    },
    layout() {
      const lk = s1.lk, LK = X.LOCK;
      L.css(lk.el, { transform: 'none', filter: 'none', opacity: '1' });
      lk.el.style.left = '0px'; lk.el.style.top = '0px'; lk.word.style.left = '0px'; lk.word.style.top = '0px';
      const ic = rel(lk.icon);
      lk.el.style.left = (LK.icon.x - ic.x).toFixed(2) + 'px';
      lk.el.style.top = (LK.icon.y - ic.y).toFixed(2) + 'px';
      lk.word.style.left = (LK.word.x - rel(lk.word).x).toFixed(2) + 'px';
      lk.word.style.top = (LK.word.baseline - baselineOf(lk.word)).toFixed(2) + 'px';
      /* where the full stop's ink really is (its span starts at the glyph's origin) */
      const m = ink('.', `700 ${LK.size}px "Space Grotesk"`), d = rel(s1.dot), base = baselineOf(lk.word);
      const dot = { x: d.x + (m.r - m.l) / 2, y: base - (m.a - m.d) / 2, r: Math.min(m.l + m.r, m.a + m.d) / 2 };
      const box = rel(lk.el), c = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
      s1.C = c;
      s1.D = { x: c.x + PUSH * (dot.x - c.x), y: c.y + PUSH * (dot.y - c.y) };   // the dive is about the full stop where the push left it
      s1.rDot = dot.r * PUSH;
      s1.iconR = parseFloat(getComputedStyle(lk.icon).borderTopLeftRadius) || 0;
      s1.rest = { dot, box, icon: rel(lk.icon), word: rel(lk.word), base, dotX: d.x };
      const far = Math.max(...[[0, 0], [F.W, 0], [0, F.H], [F.W, F.H]].map(([x, y]) => Math.hypot(x - s1.D.x, y - s1.D.y))) + 4;
      s1.sCover = far / s1.rDot;                      // the scale at which the full stop covers the whole frame
      /* easeInQuart from 1, reaching the cover scale at T_COVER so the last frame (and its blur pictures) is solid turquoise by 1.00 */
      s1.sEnd = 1 + (s1.sCover - 1) / E.in4((T_COVER - DIVE0) / (DIVE1 - DIVE0));
      L.css(lk.el, { transform: 'none' });
    },
    frame(lt) {
      const t = lt, g = s1.cv.g, D = s1.D;
      const h = slice() / 2, sa = diveS(t - h), sb = diveS(t + h), s = diveS(t);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
      if (sa >= s1.sCover) {                           // inside the full stop: the frame is the turquoise S02 starts from
        g.fillStyle = TURQ; g.fillRect(0, 0, F.W, F.H);
        L.css(s1.world, { visibility: 'hidden' });
        return;
      }
      if (sb / sa < 1.0015 && s < 1.001) {
        /* before the dive: rings in the canvas, the lockup in the DOM. It lands 0–0.35 (scale 1.35 → 1, blur 16 → 0, opacity 0 → 1,
           easeOutExpo), then a slow push 0.35–0.80 (1 → 1.04) */
        seaAt(g, t, 1, false);
        const e = E.outExpo(t / LAND);
        const push = 1 + (PUSH - 1) * E.linear((t - PUSH0) / (PUSH1 - PUSH0));
        const sc = (1.35 - 0.35 * e) * push, bl = 16 * (1 - e);
        L.css(s1.lk.el, { transform: `scale(${sc.toFixed(5)})`, opacity: clamp(e).toFixed(3), filter: bl > 0.05 ? `blur(${bl.toFixed(2)}px)` : 'none' });
        L.css(s1.world, { visibility: 'visible' });
        return;
      }
      /* the dive 0.80–1.00: the whole frame scales about the full stop (easeInQuart), smeared along the zoom by the scales the camera passes
         through in this picture's share of the shutter. The picture is drawn once, then averaged with itself scaled up: each pass doubles
         the copies (1, R^1/2; then those and R^1/4 more; …), so 2^p copies, evenly spread, cost p passes */
      L.css(s1.world, { visibility: 'hidden' });
      const R = sb / sa, need = (R - 1) * 1400 / 1.5;                 // copies about 1.5 px apart at the frame's edge
      const p = need <= 1 ? 0 : Math.min(7, Math.ceil(Math.log2(need))), N = 2 ** p;
      seaAt(s1.bg, t, sa * R ** (0.5 / N), true);                    // the copies sit at the middles of N equal steps
      let cur = s1.base;
      for (let k = 1; k <= p; k++) {
        const f = R ** (1 / 2 ** k), last = k === p;
        const dst = last ? s1.cv.el : (cur === s1.base ? s1.buf : s1.base), dg = last ? g : (cur === s1.base ? s1.bufG : s1.bg);
        dg.setTransform(1, 0, 0, 1, 0, 0); dg.globalAlpha = 1; dg.globalCompositeOperation = 'copy'; dg.drawImage(cur, 0, 0);
        dg.globalCompositeOperation = 'source-over'; dg.globalAlpha = 0.5;
        dg.setTransform(f, 0, 0, f, (1 - f) * D.x, (1 - f) * D.y); dg.drawImage(cur, 0, 0);
        dg.setTransform(1, 0, 0, 1, 0, 0); dg.globalAlpha = 1;
        cur = dst;
      }
      if (p === 0) g.drawImage(s1.base, 0, 0);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    },
  });

  /* ====================================================================================================================================
   * S02 — the question tunnel (1.00–4.46 s), with the login film's row sweep 3.50–4.46
   * ==================================================================================================================================== */
  const T2 = 1.0, CORE = 560, CX = 540, CY = 960;
  const COLS = ['#36D9C6', '#0D7F7B', '#0A4A66', '#7FE8DA', '#0B1F2E'];   // the field outside is the first (the S01 full stop)
  const LIFE_RUSH = 0.6, LIFE_DRIFT = 1.6, RMAX = 1700;
  const RATE_R = Math.log(RMAX / CORE) / LIFE_RUSH, RATE_D = Math.log(RMAX / CORE) / LIFE_DRIFT;
  const DS = 0.2;                                     // rings are evenly spaced in depth: a new one every 0.2 of zoom (≈ 0.11 s in the rush, ≈ 0.29 s in the drift)
  const WIDTH = 0.24;
  /* how far the camera has flown (log of the zoom) by film time t: fast until 1.50, then the speed eases (easeOutCubic) to the drift by 2.50 */
  const travel = (t) => {
    if (t <= T2) return 0;
    if (t <= 1.5) return RATE_R * (t - T2);
    const a = RATE_R * 0.5;
    if (t <= 2.5) { const u = t - 1.5; return a + RATE_R * u - (RATE_R - RATE_D) * (u - (1 - Math.pow(1 - u, 4)) / 4); }
    return a + RATE_R - (RATE_R - RATE_D) * 0.75 + RATE_D * (t - 2.5);
  };
  const SIZE2 = F.tr(156, 146), FONT2 = `900 ${SIZE2}px "Pretendard Variable"`, LS2 = -0.03 * SIZE2;
  const LINE1 = F.tr('전자담배,', 'Want to'), LINE2 = F.tr('끊고 싶어요?', 'quit vaping?');
  const BASE1 = F.tr(880, 886), BASE2 = F.tr(1060, 1050);   // the English lines are smaller (the second one is long), so they stand closer round the same middle
  const SWEEP0 = 3.5, SPREAD = 0.32, ROW_DUR = 0.64, ROW_H = 2, WAVE_SEED = 3571;
  const slam = (t, t0) => { const e = E.outExpo((t - t0) / 0.18); return { on: t >= t0, s: 1.22 - 0.22 * e, b: 10 * (1 - e) }; };
  /* the lines' slow drift from 2.40 (scale 1 → 1.04 by 3.50, easing in, then on at the same pace while the rows take them away) */
  const drift = (t) => { const u = (t - 2.4) / 1.1, a = 0.3; if (u <= 0) return 1; const g = u < a ? (u * u) / (2 * a) : u - a / 2; return 1 + 0.04 * (g / (1 - a / 2)); };

  function drawTunnel(g, t) {
    const S = travel(t);
    g.fillStyle = COLS[0]; g.fillRect(-400, -400, F.W + 800, F.H + 800);
    const nMax = Math.floor(S / DS + 1e-9), nMin = Math.max(0, Math.floor((S - Math.log(1500 / CORE)) / DS));
    for (let n = nMax; n >= nMin; n--) {               // the youngest (smallest) first, the nearer ones over it
      const rOut = CORE * Math.exp(S - n * DS); if (rOut <= CORE) continue;
      const rIn = rOut / (1 + WIDTH);
      X.band(g, CX, CY, rIn, rOut, COLS[(n + 1) % COLS.length], { angle: n * 1.7 + t * 0.4, sheen: 0.07 });
    }
    g.beginPath(); g.arc(CX, CY, CORE, 0, TAU); g.fillStyle = NAVY; g.fill();
  }
  function drawLine(g, ln, cx, base, s, b) {
    g.save(); g.translate(cx, base - (ln.a - ln.d) / 2); g.scale(s, s);
    if (b > 0.05) g.filter = `blur(${b.toFixed(2)}px)`;
    g.drawImage(ln.canvas, -ln.cx, -ln.cy);
    g.restore();
  }
  /* the whole S02 picture at time t, into g */
  function drawS02(g, t) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    const [ax, ay] = X.shake(t, 1.0, 8, 2 / 30, 11), [bx, by] = X.shake(t, 1.5, 8, 2 / 30, 23);
    const roll = (3 * Math.PI / 180) * E.inOutSine((t - 1.0) / 2.5);
    g.translate(CX + ax + bx, CY + ay + by); g.rotate(roll); g.translate(-CX, -CY);
    drawTunnel(g, t);
    const d = drift(t);
    g.translate(CX, CY); g.scale(d, d); g.translate(-CX, -CY);
    const a = slam(t, 1.0), b = slam(t, 1.5);
    if (a.on) drawLine(g, s2.l1, CX + s2.l1.dx, BASE1, a.s, a.b);
    if (b.on) drawLine(g, s2.l2, CX + s2.l2.dx, BASE2, b.s, b.b);
    g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'none';
  }

  F.scene({
    id: 'S02', start: T2, end: 4.46, z: 20,
    /* the rush 1.00–1.50 gets motion blur, but not the slam frame at 1.00 itself: its blur pictures would reach back into S01 */
    blur: [[1 / 30, 0.5, 8]],
    build(el) {
      s2.cv = cpuCanvas(el);
      s2.off = document.createElement('canvas'); s2.off.width = F.W; s2.off.height = F.H; s2.og = s2.off.getContext('2d', { willReadFrequently: true });
      F.extraText.push(LINE1, LINE2);
      /* the row start moments: two slow waves down the frame (seeded so S03's headline band, y 250–760, clears first), the rows over the
         two lines (y 740–1110) pulled 82 % toward their mean so the words lean as they go */
      s2.v = X.calm(X.waves(Math.ceil(F.H / ROW_H), WAVE_SEED), Math.floor(740 / ROW_H), Math.ceil(1110 / ROW_H), 0.82);
    },
    layout() {
      s2.l1 = textCv(LINE1, FONT2, LS2, WHITE); s2.l2 = textCv(LINE2, FONT2, LS2, WHITE);
      /* centred on the ink, with a trailing comma / question mark hanging a quarter of its width (optical centring); a letter does not hang */
      const hang = (txt) => { if (!/[,?]$/.test(txt)) return 0; const m = ink(txt.slice(-1), FONT2); return 0.25 * (m.l + m.r); };
      s2.l1.dx = hang(LINE1); s2.l2.dx = hang(LINE2);
    },
    frame(lt, t) {
      const g = s2.cv.g;
      if (t < SWEEP0) { drawS02(g, t); return; }
      drawS02(s2.og, t);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, F.W, F.H);
      const v = s2.v;
      X.rows(g, s2.off, ROW_H, (i) => -E.inOut3((t - SWEEP0 - SPREAD * v[i]) / ROW_DUR) * (F.W + 4));
    },
  });

  /* ====================================================================================================================================
   * S03 — with BREATH, the phone (3.50–6.64 s)
   * ==================================================================================================================================== */
  const SRC_W = 1170, SLAB_W = 640, SLAB_H = 1385, K = SLAB_W / SRC_W;      // the slab shows the screen at 0.547
  const TOP_SRC = 173.67, TOP_H = 95;                 // the top bar (home_dark y 0–173.67 → 95 film px; the same in both languages)
  /* measured on home_full_dark(.jpg / _en.jpg): the 'Features' card ends at y 795 / 786, the HP card starts at 831 / 822 */
  const C0 = F.tr(808, 799);                          // the content starts between them: the HP card is the first thing under the bar
  const SCROLL = 64;                                  // scrolled 64 source px over 4.20–6.35: D-12 stays whole under the bar (the board's 270 hid it by 5.5)
  /* the question how often someone vaped today and its chips are taken out: from 16 px above the dashed line (y 1866 / 1845) to 14 px under
     the last chip (2231 / 2207) */
  const CUT_A = F.tr(1850, 1829), CUT_B = F.tr(2245, 2222);
  /* the bottom nav, from the SOS button's top (home_dark y 2229 / 2232) to 2532; the bar itself runs from BAR_SRC to 2502 */
  const NAV_SRC = F.tr(2229, 2232), BAR_SRC = F.tr(2266, 2269);
  const loadImg = async (src) => { const im = new Image(); im.decoding = 'sync'; im.src = src; await im.decode(); return im; };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

  function composeContent(full) {
    const H1 = CUT_A - C0, H2 = full.naturalHeight - CUT_B;
    const src = document.createElement('canvas'); src.width = SRC_W; src.height = H1 + H2;
    const g = src.getContext('2d');
    g.drawImage(full, 0, C0, SRC_W, H1, 0, 0, SRC_W, H1);
    g.drawImage(full, 0, CUT_B, SRC_W, H2, 0, H1, SRC_W, H2);   // the rows either side of the cut match within 7 levels (flat card fills)
    /* reading back (twice) makes Chrome keep this canvas on the CPU, it seems, before it is reduced to 640 px: the reduction then gives the same pixels as in
       the film's first version, which read it for a retouch; without this every letter on the screen is resampled a little differently */
    for (let i = 0; i < 2; i++) g.getImageData(0, 0, 1, 1);
    const out = document.createElement('canvas'); out.width = SLAB_W; out.height = Math.ceil(src.height * K);
    const o = out.getContext('2d'); o.imageSmoothingEnabled = true; o.imageSmoothingQuality = 'high';
    o.drawImage(src, 0, 0, SRC_W, src.height, 0, 0, SLAB_W, src.height * K);
    return out;
  }
  function composeBars(home) {
    const top = document.createElement('canvas'); top.width = SLAB_W; top.height = TOP_H;
    const t = top.getContext('2d'); t.imageSmoothingQuality = 'high';
    t.drawImage(home, 0, 0, SRC_W, TOP_SRC, 0, 0, SLAB_W, TOP_H);
    const navH = home.naturalHeight - NAV_SRC, nav = document.createElement('canvas'); nav.width = SLAB_W; nav.height = Math.ceil(navH * K);
    const n = nav.getContext('2d'); n.imageSmoothingQuality = 'high';
    n.save(); n.scale(K, K);
    /* only the floating bar and the SOS button's dark surround (what lies behind them in home_dark is not our page) */
    n.beginPath(); n.roundRect(37, BAR_SRC - NAV_SRC, 1096, 2502 - BAR_SRC, 44); n.roundRect(495, 0, 180, 184, 48); n.clip();
    n.drawImage(home, 0, NAV_SRC, SRC_W, navH, 0, 0, SRC_W, navH);
    n.restore();
    return { top, nav, navY: SLAB_H - navH * K };
  }

  F.scene({
    id: 'S03', start: 3.5, end: 6.64, z: 15,
    blur: [[6.40 - 3.5, 6.64 - 3.5, 8]],
    async build(el) {
      s3.root = L.el('div', 'open-full open-s3', el);
      /* a blur along y only, for the whip: each of the renderer's pictures is smeared over its own share of the shutter, so they join */
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.position = 'absolute';
      svg.innerHTML = '<filter id="open-vblur" x="0" y="-0.2" width="1" height="1.4" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="0 0"/></filter>';
      el.appendChild(svg); s3.vb = svg.querySelector('feGaussianBlur');
      /* the teal world with its soft turquoise light (radial #36D9C6 at 25 %, centre (900, 300), r 900) */
      s3.bg = L.canvas(s3.root);
      const g = s3.bg.g; g.fillStyle = TEAL; g.fillRect(0, 0, F.W, F.H);
      const rg = g.createRadialGradient(900, 300, 0, 900, 300, 900);
      [[0, 0.25], [0.2, 0.225], [0.4, 0.165], [0.6, 0.095], [0.8, 0.035], [1, 0]].forEach(([p, a]) => rg.addColorStop(p, `rgba(54,217,198,${a})`));
      g.fillStyle = rg; g.fillRect(0, 0, F.W, F.H);
      /* the headline, the sub line */
      s3.h1 = L.el('div', 'open-h', s3.root); s3.h1.innerHTML = F.tr('<span class="open-en">BREATH</span>랑', 'Do it with');
      s3.h2 = L.el('div', 'open-h', s3.root); s3.h2.innerHTML = F.tr('같이 끊어 봐요.', '<span class="open-en">BREATH.</span>');
      s3.sub = L.el('div', 'open-sub', s3.root); s3.sub.textContent = F.tr('가입 없이 무료로', 'Free, no account needed');
      /* the phone: one canvas in a frameless slab, redrawn each frame from pictures composed once */
      s3.slab = L.el('div', 'slab open-slab', s3.root);
      s3.sc = L.el('canvas', '', s3.slab); s3.sc.width = SLAB_W; s3.sc.height = SLAB_H; s3.sg = s3.sc.getContext('2d');
      const [home, full] = await Promise.all([loadImg(F.shot('home_dark')), loadImg(F.shot('home_full_dark'))]);
      s3.content = composeContent(full);
      Object.assign(s3, composeBars(home));
    },
    layout() {
      /* optical left edge: each line's ink starts at x 90 */
      const inkL = (el, txt, font) => { el.style.left = (90 + ink(txt, font).l).toFixed(2) + 'px'; };
      const SG = `700 ${H_SIZE}px "Space Grotesk"`, PR = `900 ${H_SIZE}px "Pretendard Variable"`;
      inkL(s3.h1, F.tr('B', 'D'), F.tr(SG, PR));
      inkL(s3.h2, F.tr('같', 'B'), F.tr(PR, SG));
      inkL(s3.sub, F.tr('가', 'F'), '700 56px "Pretendard Variable"');
      L.toBaseline(s3.h1, 400); L.toBaseline(s3.h2, 550); L.toBaseline(s3.sub, 660);
    },
    frame(lt, t) {
      /* the whip 6.40–6.64: up by 1920 · FX.whip (easeInOutCubic), blurred along its path by what it travels in this picture's share of the
         shutter (speed = 1920 · inOut3' / 0.24) */
      const u = X.whip(t, 6.40, 6.64), x = clamp((t - 6.40) / 0.24);
      const speed = x > 0 && x < 1 ? 1920 * (x < 0.5 ? 12 * x * x : 3 * (2 - 2 * x) ** 2) / 0.24 : 0;
      const sig = 0.45 * speed * slice();
      L.css(s3.root, { transform: u > 0 ? `translate3d(0,${(-1920 * u).toFixed(2)}px,0)` : 'none', filter: sig > 0.3 ? 'url(#open-vblur)' : 'none' });
      if (sig > 0.3) s3.vb.setAttribute('stdDeviation', `0 ${sig.toFixed(2)}`);
      /* lines rise 50 px and fade in, 0.3 s easeOutExpo, at 4.00 and 4.10; the sub line rises 20 px over 0.25 s at 4.35 */
      const rise = (el, t0, dur, dy, ease) => { const p = ease((t - t0) / dur); L.css(el, { transform: `translate3d(0,${(dy * (1 - p)).toFixed(2)}px,0)`, opacity: p.toFixed(3), visibility: p > 0 ? 'visible' : 'hidden' }); };
      rise(s3.h1, 4.0, 0.3, 50, E.outExpo);
      rise(s3.h2, 4.1, 0.3, 50, E.outExpo);
      rise(s3.sub, 4.35, 0.25, 20, E.out3);
      /* the slab: enters 4.00–4.60 from +700 px and rotateX 42° (easeOutExpo), then drifts 4.60–6.40 (rotateY −20° → −13°, y 0 → −30) */
      const e = E.outExpo((t - 4.0) / 0.6), dr = E.inOutSine((t - 4.6) / 1.8);
      const y = 760 + SLAB_H / 2 + 700 * (1 - e) - 30 * dr;
      /* it waits at its start pose from 3.90, still under S02's lower rows (they leave from about 3.76), and is uncovered as they go */
      const rx = 42 - 28 * e, ry = -20 + 7 * dr, rz = 4, o = t >= 3.9 ? 1 : 0;
      L.css(s3.slab, { transform: `translate3d(585px,${y.toFixed(2)}px,0) perspective(2200px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) rotateZ(${rz}deg)`,
        opacity: o.toFixed(3), visibility: o > 0 ? 'visible' : 'hidden' });
      if (o <= 0) return;
      /* the screen: content scrolled 64 source px over 4.20–6.35 (easeInOutSine), the top bar and the nav pinned */
      const g = s3.sg, sc = SCROLL * K * E.inOutSine((t - 4.2) / 2.15), hh = SLAB_H - TOP_H;
      g.clearRect(0, 0, SLAB_W, SLAB_H);
      g.drawImage(s3.content, 0, sc, SLAB_W, hh, 0, TOP_H, SLAB_W, hh);
      g.drawImage(s3.top, 0, 0);
      g.drawImage(s3.nav, 0, s3.navY);
    },
  });
})();
