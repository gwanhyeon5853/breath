/* BREATH film — S13 journey grid, S14 K.O., S15 close lockup (26.50–34.00 s). Builder: finale.
 *
 *   S13  26.50–28.50  navy. Arrives from below with the whip (26.50–26.70). The real calendar card lies back in perspective and the camera
 *                     pushes through it (27.00–27.15) into the film's 30-day grid: days 1–18 pop in filled (27.10–27.37), days 19–30 fill one by
 *                     one, faster and faster (27.40–28.24), while the HP card counts D-12 / 127 down to D-DAY / 0. '하루하루 / 쌓이면,' ('Day by day, /
 *                     it adds up.') slams at 26.72. 28.30–28.50: the picture freezes on 28.30 and loses 40 % of its colour.
 *   S14  28.50–30.50  ink, coral annulus. Hard cut. The last hit (28.50), the shatter (28.75) with the grapes shrinking away, a camera shake and
 *                     one soft flash; '목표한 날,' / 'On your goal day,' (28.50) and 'K.O.' (28.75). Slow push 29.10–30.20. (the 3D is mounted, hidden, from 28.20)
 *   S15  30.20–34.00  the ring tunnel rushes out of the pile (30.20–30.50) and locks into the film's sea rings (FX.SEA); its last ring closes into
 *                     the breathing sphere, which glides onto the wordmark as its full stop (lands 31.30) while BREATH flows in through 2 px rows
 *                     (30.55–31.39). The address of the intro page (30.95) and the age line (31.15) below. Held to 34.00 so the last frame reads like S01 at 0.45 s.
 * Every frame is a pure function of time (the 3D's hit and shatter are fired once, on the film clock).
 */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, FX = window.FX, P = window.PARTS;
  const { clamp, lerp } = L, E = L.E, TAU = Math.PI * 2;
  const C = { navy: '#062A4A', ink: '#0B1F2E', turq: '#36D9C6', light: '#7FE8DA', white: '#F0F8FA', coral: '#F08A6E' };

  const css = `
  .fin-bg { position: absolute; inset: 0; }
  .fin-hx { position: absolute; left: 0; right: 0; text-align: center; white-space: nowrap; font-family: 'Pretendard Variable', Pretendard, sans-serif;
    font-weight: 900; letter-spacing: -0.03em; text-indent: -0.03em; line-height: 1; color: #F0F8FA; will-change: transform, filter, opacity; }
  .fin-ko { position: absolute; left: 0; right: 0; text-align: center; white-space: nowrap; font: 700 300px/1 'Space Grotesk', sans-serif;
    letter-spacing: -0.02em; text-indent: -0.02em; color: #F0F8FA; will-change: transform, filter, opacity; }
  .fin-cal { position: absolute; left: 0; top: 0; border-radius: 28px; overflow: hidden; background: #062337; transform-origin: 50% 50%;
    box-shadow: 0 60px 120px rgba(2, 14, 26, 0.55); will-change: transform, opacity, filter; backface-visibility: hidden; }
  .fin-cal::after { content: ''; position: absolute; inset: 0; border-radius: 28px; box-shadow: inset 0 0 0 1.5px rgba(70, 110, 140, 0.45); pointer-events: none; }
  .fin-cal canvas { display: block; width: 100%; height: 100%; }
  .fin-grid { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; transform-origin: 540px 983px; will-change: transform, opacity; }
  .fin-cell { position: absolute; width: 130px; height: 130px; border-radius: 28px; background: #0F3556; }
  .fin-fill { position: absolute; inset: 0; border-radius: 28px; background: #36D9C6; will-change: transform, opacity; }
  .fin-n { position: absolute; left: 0; width: 130px; text-align: center; font: 600 40px/1 'Space Grotesk', sans-serif; letter-spacing: -0.01em; color: #4F7690;
    font-variant-numeric: tabular-nums; }
  .fin-fill .fin-n { color: #062A4A; }
  .fin-world { position: absolute; inset: 0; will-change: transform; }
  .fin-vhost { position: absolute; left: 0; top: 712px; width: 1080px; height: 800px;
    -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 96px); mask-image: linear-gradient(to bottom, transparent 0, #000 96px); }
  .fin-flash { position: absolute; inset: 0; background: #FFFFFF; opacity: 0; pointer-events: none; }
  /* the lockup exactly as S01 places it (film/scenes/10-open.js): no gap, a 150 px icon, the word 36 px after it, moved onto FX.LOCK's baseline */
  .fin-lock { will-change: auto !important; gap: 0 !important; }
  .fin-lock .lk-i { width: 150px; height: 150px; will-change: transform, opacity, filter; }
  .fin-lock .lk-w { position: relative; margin-left: 36px; }
  .fin-url { position: absolute; left: 0; right: 0; text-align: center; white-space: nowrap; font: 500 48px/1 'Space Grotesk', sans-serif; letter-spacing: -0.01em;
    text-indent: -0.01em; color: #BFEDE6; will-change: transform, opacity; }
  .fin-age { position: absolute; left: 0; right: 0; text-align: center; white-space: nowrap; font: 500 44px/1 'Pretendard Variable', Pretendard, sans-serif;
    letter-spacing: -0.02em; text-indent: -0.02em; color: #8FB7C2; will-change: transform, opacity; }
  `;
  const style = document.createElement('style'); style.id = 'fin-style'; style.textContent = css; document.head.appendChild(style);

  /* a slam: scale s0 → 1 and blur b0 → 0 over dur (easeOutExpo), fully opaque from its first frame */
  function slam(el, lt, at, s0, b0, dur, extra) {
    if (lt < at) { L.css(el, { opacity: '0' }); return; }
    const k = E.outExpo((lt - at) / dur), s = lerp(s0, 1, k), b = lerp(b0, 0, k);
    L.css(el, { opacity: '1', transform: `${extra || ''} scale(${s.toFixed(4)})`, filter: b > 0.05 ? `blur(${b.toFixed(2)}px)` : 'none' });
  }
  /* a camera shake as in S08 (film/scenes/20-myvape.js): a smooth, quickly damped sway, not a jitter; amp px at t0, gone after dur */
  function shake(t, t0, amp, dur, ph) {
    const a = t - t0, u = a / dur; if (u < 0 || u >= 1) return [0, 0];
    const k = amp * (1 - u) * (1 - u);
    return [k * Math.sin(TAU * 8.5 * a + 0.9 + ph * 1.7), k * 0.75 * Math.sin(TAU * 11 * a + 2.1 + ph * 0.8)];
  }

  /* ======================================================================================================================================
   * S13 — the journey grid
   * ==================================================================================================================================== */
  const T13 = 26.50, FREEZE = 28.30;
  const FILLS = [27.40, 27.52, 27.63, 27.73, 27.82, 27.90, 27.97, 28.03, 28.09, 28.14, 28.19, 28.24];
  const HPS = [127, 116, 106, 95, 85, 74, 63, 53, 42, 32, 21, 11, 0];
  /* the calendar crop on shots/journey_cal_dark.jpg (re-measured on the JPEG): the card's inside, from its top edge ('2027년 1월') to just under the
     legend row, without its 1 px outline (the pane draws its own rounded edge). English (journey_cal_dark_en.jpg): the card starts 51 px lower and
     its legend takes two rows (to y 2136; the line under it is y 2205) */
  const CAL = Object.assign({ sx: 57, sw: 1056, k: 0.8 }, F.tr({ sy: 816, sh: 1248 }, { sy: 867, sh: 1320 }));
  const H13 = F.tr(150, 140), H14 = F.tr(150, 112);        // the headlines' sizes (S13, S14)
  const G = { x: 115, y: 630, cell: 130, gap: 14, cols: 6 };
  const s13 = {};
  F.scene({
    id: 'S13', start: T13, end: 28.50, z: 50,
    blur: [[0, 0.20, 8], [0.50, 0.66, 6]],
    async build(el) {
      s13.el = el;
      L.el('div', 'fin-bg', el, { background: C.navy });
      /* the grid (behind the card) */
      const grid = (s13.grid = L.el('div', 'fin-grid', el));
      s13.cells = [];
      for (let i = 0; i < 30; i++) {
        const r = Math.floor(i / G.cols), c = i % G.cols;
        const cell = L.el('div', 'fin-cell', grid, { left: G.x + c * (G.cell + G.gap) + 'px', top: G.y + r * (G.cell + G.gap) + 'px' });
        const n0 = L.el('span', 'fin-n', cell); n0.textContent = String(i + 1);
        const fill = L.el('div', 'fin-fill', cell, { opacity: '0' });
        const n1 = L.el('span', 'fin-n', fill); n1.textContent = String(i + 1);
        s13.cells.push({ cell, fill, n0, n1 });
      }
      /* the real calendar card */
      const img = new Image(); img.src = F.shot('journey_cal_dark'); await img.decode();
      const card = (s13.card = L.el('div', 'fin-cal', el));
      const W = Math.round(CAL.sw * CAL.k), H = Math.round(CAL.sh * CAL.k);
      L.css(card, { width: W + 'px', height: H + 'px', marginLeft: -W / 2 + 'px', marginTop: -H / 2 + 'px' });
      const cv = L.el('canvas', '', card); cv.width = CAL.sw; cv.height = CAL.sh;
      cv.getContext('2d').drawImage(img, CAL.sx, CAL.sy, CAL.sw, CAL.sh, 0, 0, CAL.sw, CAL.sh);
      s13.cardW = W; s13.cardH = H;
      /* the words */
      s13.l1 = L.el('div', 'fin-hx', el, { fontSize: H13 + 'px' }); s13.l1.textContent = F.tr('하루하루', 'Day by day,');
      s13.l2 = L.el('div', 'fin-hx', el, { fontSize: H13 + 'px' }); s13.l2.textContent = F.tr('쌓이면,', 'it adds up.');
      /* the HP card */
      s13.hp = P.hpCard(el);
    },
    async layout() {
      L.toBaseline(s13.l1, 390); L.toBaseline(s13.l2, 550);
      /* the day numbers: figures optically centred in the cell (the baseline half a cap height below the middle) */
      const probe = s13.cells[0].n0, b = L.toBaseline(probe, 0);
      const capH = 40 * 0.70, top = 65 + capH / 2 - b;
      s13.cells.forEach((c) => { c.n0.style.top = top.toFixed(2) + 'px'; c.n1.style.top = top.toFixed(2) + 'px'; });
      s13.hp.layout();
    },
    frame(lt, t) {
      const T = Math.min(t, FREEZE);                     // the freeze: 28.30–28.50 draws the 28.30 picture
      /* the whip in from below, and the freeze's loss of colour */
      const u = FX.whip(T, 26.50, 26.70), de = clamp((t - FREEZE) / 0.1);
      L.css(s13.el, { transform: u < 1 ? `translate3d(0,${(1920 * (1 - u)).toFixed(2)}px,0)` : 'none', filter: de > 0 ? `saturate(${(1 - 0.4 * de).toFixed(3)})` : FX.whipBlur('s13', T, 26.50, 26.70, 1920, 'y') });

      /* the calendar card: rises with the whip (easeOutExpo, a little after the layer), lying back; 27.00–27.15 the camera pushes through it */
      const rise = E.outExpo((T - 26.50) / 0.55), push = clamp((T - 27.00) / 0.15);
      if (push >= 1) L.css(s13.card, { display: 'none' });
      else {
        const sc = 1 + 1.2 * E.in2(push), o = 1 - E.in2(clamp((T - 27.02) / 0.13)), bl = 12 * E.in2(push);
        const y = 600 + s13.cardH / 2 + 140 * (1 - rise), rx = 34 + 8 * (1 - rise) - 10 * push, ry = -10 + 3 * push;
        L.css(s13.card, { display: '', opacity: o.toFixed(3), filter: bl > 0.05 ? `blur(${bl.toFixed(2)}px)` : 'none',
          transform: `translate3d(540px,${y.toFixed(2)}px,0) perspective(2000px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) scale(${sc.toFixed(4)})` });
      }

      /* the grid behind it comes closer as the camera moves through the card */
      const gk = E.out3(clamp((T - 27.00) / 0.2)), go = E.out2(clamp((T - 27.02) / 0.1));
      L.css(s13.grid, { opacity: go.toFixed(3), transform: `scale(${(0.9 + 0.1 * gk).toFixed(4)})`, visibility: T < 27.0 ? 'hidden' : 'visible' });
      for (let i = 0; i < 30; i++) {
        const c = s13.cells[i];
        let s = 0, o = 0, col = C.turq;
        if (i < 18) {                                    // days 1–18: pop in already filled, 0.015 s apart
          const a = 27.10 + i * 0.015, k = (T - a) / 0.12;
          if (k >= 0) { s = lerp(0.85, 1, E.outBack(clamp(k), 1.4)); o = 1; }          // opaque from its first frame: it pops by scale alone
        } else {                                         // days 19–30: one by one, faster and faster
          const a = FILLS[i - 18], k = T - a;
          if (k >= 0) {
            const last = i === 29;
            s = L.K(k, [[0, 0.8], [0.05, last ? 1.15 : 1.06, 'out2'], [0.12, 1.0, 'inOut3']]); o = 1;
            if (last && k < 2 / 30 + 0.001) col = C.light;   // day 30 pops brighter for two frames
          }
        }
        L.css(c.fill, { opacity: o.toFixed(3), transform: `scale(${s.toFixed(4)})`, background: col });
      }

      /* the words: both lines slam at 26.72 and stay */
      slam(s13.l1, T, 26.72, 1.15, 8, 0.18); slam(s13.l2, T, 26.72, 1.15, 8, 0.18);

      /* the HP card from 27.10: D-12 / 127, one step per fill, D-1 → D-DAY and 0 at 28.24 */
      const hk = E.out3((T - 27.10) / 0.3);
      L.css(s13.hp.el, { opacity: (T < 27.10 ? 0 : hk).toFixed(3), transform: `translate3d(0,${(40 * (1 - hk)).toFixed(2)}px,0)` });
      let d = 12, hp = 127, day = 0;
      for (let j = 0; j < FILLS.length; j++) {
        if (T < FILLS[j]) break;
        const next = j + 1 < FILLS.length ? FILLS[j + 1] : FREEZE, rd = Math.min(0.12, (next - FILLS[j]) * 0.9), k = E.out3((T - FILLS[j]) / rd);
        hp = lerp(HPS[j], HPS[j + 1], k);
        if (j < 11) d = lerp(12 - j, 11 - j, k); else { d = 1; day = k; }
      }
      s13.hp.set({ d, hp, day });
    },
  });

  /* ======================================================================================================================================
   * S14 — K.O.
   * ==================================================================================================================================== */
  const T14 = 28.50;
  const LOOK14 = Object.assign({}, P.HERO, { dmg: 1 });     // the character of S04–S08, at its last HP
  const VC = [540, 1112];                                  // the vape's centre (its canvas y 712–1512; the floor clears the HP card at 1420)
  const s14 = {};
  F.scene({
    id: 'S14', start: T14, end: 30.50, pre: 0.30, z: 52, stateful: true, uses3d: true,
    async build(el) {
      s14.el = el;
      L.el('div', 'fin-bg', el, { background: C.ink });
      const w = (s14.world = L.el('div', 'fin-world', el));
      s14.ring = L.canvas(w);
      s14.host = L.el('div', 'fin-vhost', w);
      const tx = (s14.text = L.el('div', 'fin-world', el));
      s14.l1 = L.el('div', 'fin-hx', tx, { fontSize: H14 + 'px' }); s14.l1.textContent = F.tr('목표한 날,', 'On your goal day,');
      s14.ko = L.el('div', 'fin-ko', tx); s14.ko.textContent = 'K.O.';
      s14.hp = P.hpCard(el);
      s14.flash = L.el('div', 'fin-flash', el);
    },
    async layout() {
      L.toBaseline(s14.l1, 410); L.toBaseline(s14.ko, 760);
      s14.hp.layout(); s14.hp.set({ d: 1, hp: 0, day: 1 });
      /* the coral annulus behind the vape, drawn once: the same soft matte tube as S08's (film/scenes/20-myvape.js), centred on the vape */
      const a = s14.ring.g, gr = a.createRadialGradient(VC[0], VC[1], 420, VC[0], VC[1], 520);
      gr.addColorStop(0, 'rgba(233,138,115,0.06)'); gr.addColorStop(0.5, 'rgba(240,138,110,0.31)'); gr.addColorStop(1, 'rgba(233,138,115,0.06)');
      a.beginPath(); a.arc(VC[0], VC[1], 520, 0, TAU); a.arc(VC[0], VC[1], 420, 0, TAU, true); a.fillStyle = gr; a.fill('evenodd');
    },
    async enter() {
      await BREATH.vape3d.load();
      s14.v = P.vape(s14.host, { tint: C.turq, film: { ring: 0.1, flash: 0.3, fruitPop: 0.2 } });     // as S08's mount
      /* the 3D scene is kept while it is made, to reach the tank's steel rings: as they tumble, a flat side would mirror the bright room for a frame
         or two at a time and flash pure white, so from the shatter on they are matt steel instead of polished (frame() below) */
      const T = window.THREE, S0 = T.Scene; let sc3 = null;
      T.Scene = class extends S0 { constructor() { super(); sc3 = sc3 || this; } };
      try { await s14.v.mount(LOOK14); } finally { T.Scene = S0; }
      const steel = (s14.steel = new Set()); if (sc3) sc3.traverse((o) => { if (o.material && o.material.metalness === 1) steel.add(o.material); });
      s14.v.lockFit(true);                              // the camera stays on the vape (centred), the grapes simply stand beside it
      await s14.v.fruit(LOOK14.flavor);
    },
    frame(lt, t) {
      L.css(s14.el, { visibility: lt < 0 ? 'hidden' : 'visible' });
      const v = s14.v;
      if (v) {
        /* the floor ring stays soft on the hit and is gone before it grows past the canvas's lower edge (the box mod is wide, so it grows fast);
           on the shatter it is left out */
        v.fx({ ring: 0.1 * (1 - clamp((lt - 0.03) / 0.11)) });
        if (F.once('S14-hit', lt >= 0)) v.hit();
        if (F.once('S14-shatter', lt >= 0.25)) {
          s14.steel.forEach((m) => { m.color.set('#8F99A1'); m.metalness = 0.4; m.roughness = 0.75; m.envMapIntensity = 0.8; m.clearcoat = 0; });
          v.shatter();
        }
        v.fruitScale(1 - E.inOut3(clamp((lt - 0.25) / 0.15)));
      }
      if (lt < 0) return;
      /* camera: a small shake on the last hit, the big one on the shatter; slow push 29.10–30.20 */
      const a = shake(t, 28.50, 14, 0.2, 0), b = shake(t, 28.75, 22, 0.35, 2), dx = a[0] + b[0], dy = a[1] + b[1];
      const push = 1 + 0.05 * E.inOut3(clamp((t - 29.10) / 1.10));
      L.css(s14.world, { transformOrigin: '470px 1310px', transform: `translate3d(${dx.toFixed(2)}px,${dy.toFixed(2)}px,0) scale(${push.toFixed(4)})` });
      L.css(s14.text, { transform: `translate3d(${(dx * 0.6).toFixed(2)}px,${(dy * 0.6).toFixed(2)}px,0)` });
      /* the words */
      slam(s14.l1, lt, 0, 1.15, 8, 0.18);
      slam(s14.ko, lt, 0.25, 1.6, 20, 0.2);
      /* the HP card: D-DAY, 0 / 300 on the cut, drops away at 28.75 */
      const hd = E.in2(clamp((lt - 0.25) / 0.2));
      L.css(s14.hp.el, { opacity: (1 - hd).toFixed(3), transform: `translate3d(0,${(60 * hd).toFixed(2)}px,0)`, visibility: hd >= 1 ? 'hidden' : 'visible' });
      /* one soft white flash on the shatter */
      const fl = lt >= 0.25 ? 0.10 * (1 - clamp((lt - 0.25) / 0.15)) : 0;
      L.css(s14.flash, { opacity: fl.toFixed(3) });
    },
    exit() { if (s14.v) { s14.v.destroy(); s14.v = null; s14.steel = null; } },
  });

  /* ======================================================================================================================================
   * S15 — the close: tunnel → sea rings, the sphere becomes the full stop, BREATH flows in
   * ==================================================================================================================================== */
  const T15 = 30.20, LOCKT = 30.50;
  const KN = [520, 690, 900, 1180, 1500];                 // FX.SEA's edges, inside out
  const Rx = (x) => { if (x <= 0) return KN[0]; if (x >= 4) return KN[4] * Math.pow(1.27, x - 4); const i = Math.floor(x), f = x - i; return KN[i] * Math.pow(KN[i + 1] / KN[i], f); };
  const ringT = (t) => 0.45 + 0.6 * (t - 34.0);             // the sweep at 0.6× S01's spin, landing on S01's 0.45 s angle on the last frame
  const PILE = [470, 1310];                                 // the heart of the pile: the body lies here (measured on the S14 frames, 30.10)
  const TUN = { n: 5, m: 10, s0: 0.03 };
  const s15 = {};
  /* the canvas word and the sphere stay to the last frame: the DOM lockup's letters differ from the canvas's by the DOM's hinting (1 px on the caps'
     top edge), so a switch would show; ?findom=1 shows the DOM word and full stop instead, to compare */
  const DOMWORD = F.q.get('findom') === '1', DOMDOT = DOMWORD;

  function drawTunnel(g, t) {
    const u = clamp((t - T15) / (LOCKT - T15)), d = TUN.n * (1 - E.out2(u)), S = lerp(TUN.s0, 1, E.inOut3(u)), ce = E.inOut3(u);
    const cx = lerp(PILE[0], 540, ce), cy = lerp(PILE[1], 960, ce), tr = ringT(t);
    for (let m = TUN.m; m >= 0; m--) {
      let x0 = m - d, x1 = m + 1 - d; if (x1 <= 0) continue; x0 = Math.max(0, x0);
      const r0 = S * Rx(x0), r1 = S * Rx(x1); if (r0 > 2600) continue;
      const bi = 3 - (m % 4), b = FX.SEA.bands[bi];
      FX.band(g, cx, cy, r0, r1, b.col, { angle: b.spin * tr + bi + (m >= 4 ? m * 0.7 : 0) });
    }
    g.beginPath(); g.arc(cx, cy, S * KN[0], 0, TAU); g.fillStyle = FX.SEA.core.col; g.fill();
    return [cx, cy];
  }
  function drawSea(g, t) {
    g.fillStyle = C.navy; g.fillRect(0, 0, 1080, 1920);
    FX.seaRings(g, Object.assign({ t: ringT(t), k: 1 }, FX.SEA));
  }
  /* the breathing sphere (the app's SOS look without its halos): gloss 1 = glossy, 0 = flat #36D9C6; hole 0‥1 of the radius is still open */
  function drawSphere(g, x, y, r, gloss, hole) {
    if (r <= 0.3) return;
    const hx = x - r + 0.70 * r, hy = y - r + 0.60 * r, gr = g.createRadialGradient(hx, hy, 0, hx, hy, r * 1.91);
    gr.addColorStop(0, L.mix(C.turq, '#CFFAF2', gloss)); gr.addColorStop(0.55, C.turq); gr.addColorStop(1, L.mix(C.turq, '#0D9F93', gloss));
    g.beginPath(); g.arc(x, y, r, 0, TAU); if (hole > 0.01) g.arc(x, y, r * hole, 0, TAU, true);
    g.fillStyle = gr; g.fill('evenodd');
  }

  F.scene({
    id: 'S15', start: T15, end: 34.0, z: 54,
    blur: [[0, 0.30, 8]],
    async build(el) {
      s15.el = el;
      s15.rings = L.canvas(el);
      s15.word = L.canvas(el);
      const lk = (s15.lock = FX.lockup(el, { size: FX.LOCK.size })); lk.el.classList.add('fin-lock');
      s15.dot = lk.word.querySelector('.dot');
      s15.url = L.el('div', 'fin-url', el); s15.url.textContent = 'gwanhyeon.kr/breath/about/';
      s15.age = L.el('div', 'fin-age', el); s15.age.textContent = F.tr('만 14세부터 쓸 수 있어요', 'For ages 14 and up');
      F.extraText.push('BREATH.');
    },
    async layout() {
      L.toBaseline(s15.url, 1125); L.toBaseline(s15.age, 1200);
      /* the DOM lockup at FX.LOCK, placed the way S01 places it: the icon's corner at LOCK.icon, the word's origin at LOCK.word.x on LOCK.word.baseline */
      const lk = s15.lock, LK = FX.LOCK, fr = document.getElementById('film').getBoundingClientRect();
      const rel = (e) => { const r = e.getBoundingClientRect(); return { x: r.left - fr.left, y: r.top - fr.top, w: r.width, h: r.height }; };
      const baseOf = (e) => { const p = document.createElement('span'); p.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; e.insertBefore(p, e.firstChild); const y = rel(p).y; p.remove(); return y; };
      lk.el.style.left = '0px'; lk.el.style.top = '0px'; lk.word.style.left = '0px'; lk.word.style.top = '0px';
      const ic = rel(lk.icon); lk.el.style.left = (LK.icon.x - ic.x).toFixed(2) + 'px'; lk.el.style.top = (LK.icon.y - ic.y).toFixed(2) + 'px';
      lk.word.style.left = (LK.word.x - rel(lk.word).x).toFixed(2) + 'px'; lk.word.style.top = (LK.word.baseline - baseOf(lk.word)).toFixed(2) + 'px';
      const wr = rel(lk.word), ir = rel(lk.icon), dr = rel(s15.dot);
      const X = wr.x, Y = baseOf(lk.word);                                              // the text's origin and baseline, film px
      /* the word canvas: BREATH in the same face, size and tracking, with the same sub-pixel phase, so at rest it lands where the DOM letters are */
      const font = '700 140px "Space Grotesk"', c = document.createElement('canvas'), g = c.getContext('2d'); g.font = font; g.letterSpacing = '-2.8px';
      const m = g.measureText('BREATH'), asc = Math.ceil(m.actualBoundingBoxAscent) + 2, desc = Math.ceil(m.actualBoundingBoxDescent) + 2, pad = 12;
      const X0 = Math.floor(X) - pad, Y0 = Math.floor(Y) - asc - pad;
      c.width = Math.ceil(m.width) + pad * 2 + 8; c.height = asc + desc + pad * 2;
      g.font = font; g.letterSpacing = '-2.8px'; g.fillStyle = C.white; g.textBaseline = 'alphabetic';
      /* canvas text and DOM text are rasterised a little differently (the DOM hints the caps' top edge 1 px lower); 0.4 px to the right puts the
         letters' upright edges within 0.3 px of the DOM lockup's, and the baselines agree */
      g.fillText('BREATH', X - X0 + 0.4, Y - Y0);
      s15.w = { canvas: c, w: c.width, h: c.height, x: X0, y: Y0 };
      /* the start moments of its rows: a slice of the login film's two slow waves over the whole screen, spread over 0..1, the letters' rows calmed */
      const n = Math.ceil(c.height / 2), r0 = Math.floor(Y0 / 2), all = FX.waves(960, 5), v = new Float32Array(n);
      let lo = Infinity, hi = -Infinity; for (let i = 0; i < n; i++) { v[i] = all[r0 + i]; lo = Math.min(lo, v[i]); hi = Math.max(hi, v[i]); }
      for (let i = 0; i < n; i++) v[i] = (v[i] - lo) / Math.max(1e-6, hi - lo);
      s15.v = FX.calm(v, Math.floor(pad / 2), n - 1 - Math.floor(pad / 2), 0.6);
      /* the full stop: its ink box, from the glyph's own metrics */
      const gd = document.createElement('canvas').getContext('2d'); gd.font = font; const md = gd.measureText('.');
      const dx0 = dr.x;                                                                 // the '.' box starts here (its origin)
      s15.dotInk = { l: dx0 - md.actualBoundingBoxLeft, r: dx0 + md.actualBoundingBoxRight, t: Y - md.actualBoundingBoxAscent, b: Y + md.actualBoundingBoxDescent };
      s15.dotC = [(s15.dotInk.l + s15.dotInk.r) / 2, (s15.dotInk.t + s15.dotInk.b) / 2];
      s15.dotR = (s15.dotInk.r - s15.dotInk.l) / 2;
      s15.meas = { X, Y, icon: [ir.x, ir.y, ir.w, ir.h], dot: s15.dotInk, wordBox: [wr.x, wr.y, wr.w, wr.h] };
      if (F.q.has('finmeas')) console.warn('[finale meas]', JSON.stringify(s15.meas));
    },
    frame(lt, t) {
      const g = s15.rings.g, gw = s15.word.g;
      g.clearRect(0, 0, 1080, 1920); gw.clearRect(0, 0, 1080, 1920);
      /* rings: the tunnel until 30.50, then exactly FX.SEA */
      let vc = [540, 960];
      if (t < LOCKT) vc = drawTunnel(g, t); else drawSea(g, t);

      /* the sphere: the last ring, born at the tunnel's heart at 30.35, closes into a sphere rising to (540, 760) by 30.55, then glides on a slight
         downward arc onto the full stop, shrinking and going flat by 31.25, landing at 31.30 */
      if (t >= 30.35) {
        const D = s15.dotC, RD = s15.dotR;
        let x, y, r, gloss = 1, hole = 0;
        if (t < 30.55) {
          const k = (t - 30.35) / 0.20, e = E.out3(k);
          x = lerp(vc[0], 540, e); y = lerp(vc[1] + 30, 760, e);
          r = L.K(k, [[0, 18], [0.55, 96, 'out3'], [1, 80, 'inOut3']]); hole = L.K(k, [[0, 0.7], [0.8, 0, 'inOut3']]);
        } else {
          /* a cubic path that keeps clear of the letters: out to the right above the cap line, then down onto the full stop just right of the H */
          const k = clamp((t - 30.55) / 0.75), s = E.inOut3(k), q = 1 - s;
          const P0 = [540, 760], P1 = [720, 715], P2 = [D[0] + 3, 740], P3 = D;
          const a0 = q * q * q, a1 = 3 * q * q * s, a2 = 3 * q * s * s, a3 = s * s * s;
          x = a0 * P0[0] + a1 * P1[0] + a2 * P2[0] + a3 * P3[0]; y = a0 * P0[1] + a1 * P1[1] + a2 * P2[1] + a3 * P3[1];
          r = RD + (80 - RD) * Math.pow(q, 1.6); gloss = 1 - E.inOut3(clamp((t - 30.75) / 0.50));
        }
        if (!(DOMDOT && t >= 31.30)) drawSphere(gw, x, y, r, gloss, hole);
      }

      /* the word flows in through 2 px rows (the login film's way), 30.55–31.39 */
      const w = s15.w;
      if (t >= 30.55 && !(DOMWORD && t >= 31.40)) FX.flowIn(gw, w, w.x, w.y, t - 30.55, { rowH: 2, spread: 0.26, dur: 0.58, from: 150, v: s15.v });

      /* the icon: 30.60–30.95, scale 0.9 → 1, blur 8 → 0 */
      const ik = E.out3(clamp((t - 30.60) / 0.35));
      L.css(s15.lock.icon, { opacity: ik.toFixed(3), transform: `scale(${(0.9 + 0.1 * ik).toFixed(4)})`, filter: ik < 0.995 ? `blur(${(8 * (1 - ik)).toFixed(2)}px)` : 'none' });
      L.css(s15.lock.word, { visibility: DOMWORD && t >= 31.40 ? 'visible' : 'hidden' });
      L.css(s15.dot, { visibility: DOMDOT && t >= 31.30 ? 'visible' : 'hidden' });

      /* the URL and the age line rise into place */
      const uk = E.out3(clamp((t - 30.95) / 0.3)), ak = E.out3(clamp((t - 31.15) / 0.3));
      L.css(s15.url, { opacity: uk.toFixed(3), transform: `translate3d(0,${(20 * (1 - uk)).toFixed(2)}px,0)` });
      L.css(s15.age, { opacity: ak.toFixed(3), transform: `translate3d(0,${(14 * (1 - ak)).toFixed(2)}px,0)` });
    },
  });
})();
