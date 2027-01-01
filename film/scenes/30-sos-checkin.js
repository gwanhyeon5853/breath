/* BREATH film — S09 SOS breathing (16.00–19.05 s) and S10 daily check-in (18.85–20.95 s).
 * These are the scenes' own times; the film plays them 4 s later (FILM.shift in index.html): 20.00–24.95.
 *
 * Two languages, one motion: the texts, the screens (F.shot) and everything measured on a screen come in pairs, F.tr(Korean, English), next to each
 * other below; the comments give the Korean words.
 *
 * S09, the one calm scene (navy, no slams, no shake):
 *   16.00  the real bottom bar of the home screen (shots/home_dark, the bar and its SOS button only), tilted back 18°
 *   16.15  a tap on SOS: a soft turquoise ripple, the button presses in and comes back
 *   16.30  the camera pushes into the button (×5 about its centre); the lifebuoy's circle becomes the live breathing sphere (PARTS.orb,
 *          restyled to the app's .bcircle proportions), which rises to (540, 1105)
 *   16.60  breathe in (r 170 → 330), the word 들이쉬세요 in the sphere; 17.85 breathe out, 들이쉬세요 → 내쉬세요 by the app's own text morph
 *          (js/fx.js B.fx.morph: the shared 쉬세요 slides over, 들이 blurs out, 내 blurs in; in English "Breathe " stays, "in" turns into "out").
 *          The film's sphere shows no seconds (the real screen at the end shows its own 2).
 *   18.30  the camera pulls back: the sphere shrinks onto the sphere of the real screen (shots/sos_breath6_dark as a card, 0.5 of the
 *          source, radius 28), whose sphere was measured on the JPEG (SHOT below); 18.65–18.75 the live sphere dissolves into it
 *   18.85  (S10) a mist disc opens from the sphere's centre.
 * S10, mist:
 *   19.00  하루 체크인 slams; 19.05 30초면 돼요. with 00 → 30 on the odometer
 *   19.15 / 19.25 / 19.35  three cards of shots/checkin_light fly in, in 3D. The answers the screenshot already shows (좋아요, 2, 없음)
 *          are covered by patches in the unselected style, made from the screenshot's own pixels (the neighbouring chip's frame, the answer's
 *          own letters recoloured), until their taps at 19.75 / 20.10 / 20.45
 *   20.75–20.95  whip to the left (the coach comes in from the right).
 */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, FX = window.FX, P = window.PARTS;
  const { clamp, lerp } = L, E = L.E;

  /* ---------- styles (one sheet, every class starts with sos-) ---------- */
  const D = 700;                                   // the orb's diameter at scale 1 (it is only ever scaled down, so it stays sharp)
  const k = D / 208;                               // the app's .bcircle is 208 css px wide on a 390 px phone: its shadows, in proportion
  const sheet = `
  .sos-bg { position:absolute; inset:0; background:#062A4A; }
  .sos-cam { position:absolute; inset:0; transform-origin:540px 1262px; }
  .sos-nav { position:absolute; left:0; top:0; width:1170px; height:288px; transform-origin:585px 93px; }
  .sos-nav img { position:absolute; display:block; }
  .sos-btn { left:507px; top:15px; width:156px; height:156px; transform-origin:78px 78px; }
  .sos-rip { position:absolute; left:585px; top:93px; width:0; height:0; border-radius:50%; opacity:0;
    background:radial-gradient(circle closest-side, rgba(54,217,198,.75), rgba(54,217,198,.45) 55%, rgba(54,217,198,0) 100%); mix-blend-mode:screen; }
  .sos-card { position:absolute; left:0; top:0; width:585px; height:1266px; border-radius:28px; overflow:hidden; background:#04192A;
    box-shadow:0 40px 90px rgba(0,0,0,.35); opacity:0; }
  .sos-card img { position:absolute; left:0; top:0; width:585px; height:1266px; display:block; }
  .orb.sos-orb { will-change:auto; }
  .sos-orb .orb-b { box-shadow:
      0 0 0 ${(18 * k).toFixed(2)}px rgba(54,217,198,calc(.14 * var(--halo))),
      0 0 0 ${(42 * k).toFixed(2)}px rgba(54,217,198,calc(.08 * var(--halo))),
      0 ${(30 * k).toFixed(2)}px ${(80 * k).toFixed(2)}px ${(-20 * k).toFixed(2)}px rgba(54,217,198,calc(.5 * var(--halo))); }
  .sos-orb .orb-w, .sos-orb .orb-n { display:none; }
  .sos-word { position:absolute; left:0; top:0; width:0; height:0; transform-origin:0 0; }
  .sos-wl { position:absolute; left:0; top:0; white-space:nowrap; font:650 66px/1 'Pretendard Variable', sans-serif; letter-spacing:-0.02em; color:#04303D; }
  .sos-wl .ch { will-change:auto; }
  .sos-h { position:absolute; left:0; right:0; top:0; text-align:center; white-space:nowrap; font-family:'Pretendard Variable', sans-serif; font-weight:900; letter-spacing:-0.03em; line-height:1; }
  .sos-h > span { display:inline-block; padding-right:0.03em; }
  .sos-h1 { font-size:${F.tr(150, 132)}px; color:#F0F8FA; }
  .sos-h2 { font-size:${F.tr(180, 152)}px; color:#36D9C6; }

  .sos-ci-bg { position:absolute; inset:0; background:radial-gradient(circle 900px at 540px 1700px, #D4EEEA, rgba(212,238,234,0) 100%), #EEF3F5; }
  .sos-ci-gloss { position:absolute; left:0; top:0; width:0; height:0; border-radius:50%;
    background:radial-gradient(circle at 35% 30%, #E8FBF8, #5EDFD1 55%, #14A195); opacity:0; }
  .sos-ci-t1 { position:absolute; left:0; right:0; top:0; text-align:center; white-space:nowrap; font:900 ${F.tr(150, 138)}px/1 'Pretendard Variable', sans-serif; letter-spacing:-0.03em; color:#0B1F2E; transform-origin:540px 340px; }
  .sos-ci-t1 > span { display:inline-block; padding-right:0.03em; }
  .sos-ci-t2 { position:absolute; left:0; right:0; top:0; text-align:center; white-space:nowrap; line-height:1; }
  .sos-ci-n { font-family:'Space Grotesk', sans-serif; font-weight:700; font-size:180px; color:#0D7F7B; letter-spacing:0; }
  .sos-ci-s { display:inline-block; font:800 110px/1 'Pretendard Variable', sans-serif; letter-spacing:-0.03em; color:#0B1F2E; margin-left:${F.tr(10, 32)}px; padding-right:0.03em; }
  .sos-ci-stage { position:absolute; inset:0; perspective:1800px; perspective-origin:560px 1180px; }
  .sos-ci-group { position:absolute; inset:0; transform-style:preserve-3d; transform-origin:598px 1180px; }
  .sos-ci-card { position:absolute; left:0; top:0; width:796.5px; border-radius:22.5px; box-shadow:0 40px 80px rgba(11,31,46,.18); transform-origin:50% 50%; }
  .sos-ci-card img { position:absolute; display:block; }
  .sos-ci-card .sos-ci-face { left:0; top:0; width:100%; height:100%; border-radius:22.5px; }
  .sos-ci-anc { position:absolute; width:0; height:0; }
  .sos-ci-rip { position:absolute; left:0; top:0; width:0; height:0; border-radius:50%; opacity:0;
    background:radial-gradient(circle closest-side, rgba(54,217,198,.62), rgba(54,217,198,.34) 58%, rgba(54,217,198,0) 100%); }
  `;
  const style = document.createElement('style'); style.textContent = sheet; document.head.appendChild(style);

  /* ---------- helpers ---------- */
  const loadImg = async (src) => { const im = new Image(); im.decoding = 'sync'; im.src = src; await im.decode(); return im; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  /* a canvas as a decoded <img> (images are filtered well under 3D transforms and zooms; a canvas is not) */
  const toImg = async (c, parent, cls) => {
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    const im = L.el('img', cls || '', parent); im.decoding = 'sync'; im.src = URL.createObjectURL(blob); await im.decode(); return im;
  };
  /* cubic Hermite from (t0, v0, slope d0) to (t1, v1, slope d1) */
  const herm = (t, t0, t1, v0, v1, d0, d1) => {
    const h = t1 - t0, s = clamp((t - t0) / h), s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * v0 + (s3 - 2 * s2 + s) * h * d0 + (-2 * s3 + 3 * s2) * v1 + (s3 - s2) * h * d1;
  };
  const px = (v) => v.toFixed(2) + 'px';
  const blurF = (b) => (b > 0.05 ? `blur(${b.toFixed(2)}px)` : 'none');
  const hexRgb = (h) => L.hex(h);

  /* =====================================================================================================================
     S09 — SOS breathing
     ===================================================================================================================== */
  const S9 = {};
  /* the real screen's sphere, measured on the JPEG: its centre, its radius, where the word 내쉬세요 is centred from there, and the word's size
     (22 css px × 3 × r / 312). Both pictures are the same moment of the exercise, breathing out with 2 seconds to go, but each was caught at a
     phase of its own (and the English page sits 3 px lower): a picture taken again must be measured again. The card is the screen at 0.5 and is
     placed so that its sphere (r 90.5, in English 92.5) lands on (540, 900) */
  const SHOT = F.tr(
    { cx: 584.5, cy: 1133.5, r: 181, wordDy: -36, wordDx: 1, fontPx: 38.3 },
    { cx: 584.5, cy: 1136.5, r: 185, wordDy: -37, wordDx: 1, fontPx: 39.1 });
  const CARD_S = 0.5, R_END = SHOT.r * CARD_S, CY_END = 900;
  const NAV_S = 0.9;                                          // the whole bar, floating, at 0.9 (its rounded ends stay inside the frame)
  const BTN = { x: 540, y: 1262 };                             // where the SOS button's centre sits on screen
  /* the bar on home_dark (source px): the top of the crop, and the bar's top and height. In English the bar is 3 px lower at the top (its labels are
     a little less tall) and ends at the same y 2502 */
  const BAR = F.tr({ y0: 2226, top: 2268, h: 234 }, { y0: 2229, top: 2271, h: 231 });
  /* the two words in the sphere, and which letters they share: [letter of the first, letter of the second], as the app's morph pairs them */
  const IN = F.tr('들이쉬세요', 'Breathe in'), OUT = F.tr('내쉬세요', 'Breathe out');
  const SHARED = F.tr([[2, 1], [3, 2], [4, 3]], [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i, i]));
  const GONE = Array.from(IN).map((_, i) => i).filter((i) => !SHARED.some((p) => p[0] === i));
  const FRESH = Array.from(OUT).map((_, j) => j).filter((j) => !SHARED.some((p) => p[1] === j));
  const RING_R = 32.5;                                          // the lifebuoy's outer circle on the button (source px)
  const BREATH_Y = 1105;                                        // the sphere's centre while it breathes (the board's 1060 lets the outer halo touch
                                                                // 숨부터. at r 330; at 1105 a 45 px gap stays and the halo ends at y 1567)

  /* the sphere's radius and centre at film time t */
  function orbAt(t) {
    /* a slow drift from the cut (1 → 1.015), then the push (to 5, easing in); the speed carries over at 16.30 */
    const drift = 0.05 * (Math.min(t, 16.60) - 16.0);
    const push = 1 + drift + (t < 16.30 ? 0 : (4 - 0.03) * E.in3((t - 16.30) / 0.30));
    const ringR = RING_R * NAV_S * push;
    let r, cy = BREATH_Y;
    if (t < 17.85) {
      /* it sits in the icon's circle while the camera pushes in, then glides up to its place as the bar dissolves */
      const breath = t < 16.60 ? 170 : 170 + 160 * E.inOutSine((t - 16.60) / 1.25), w = L.P(t, 16.50, 16.74, 'inOut3');
      r = lerp(ringR, breath, w); cy = lerp(BTN.y, BREATH_Y, w);
    } else if (t < 18.30) r = herm(t, 17.85, 18.30, 330, 250, 0, -250);
    else if (t < 18.75) { r = herm(t, 18.30, 18.75, 250, R_END, -250, 0); cy = lerp(BREATH_Y, CY_END, L.P(t, 18.30, 18.75, 'inOut3')); }
    else { r = R_END; cy = CY_END; }
    return { r, cx: 540, cy, push };
  }

  F.scene({
    id: 'S09', start: 16.0, end: 19.05, z: 30,
    async build(el) {
      L.el('div', 'sos-bg', el);
      S9.cam = L.el('div', 'sos-cam', el);
      S9.nav = L.el('div', 'sos-nav', S9.cam);
      S9.navHold = L.el('div', '', S9.nav); S9.btnHold = L.el('div', '', S9.nav);
      S9.rip = L.el('i', 'sos-rip', S9.nav);                  // the ripple: light on the button (screen blend)
      S9.card = L.el('div', 'sos-card', el);
      const ci = L.el('img', '', S9.card); ci.decoding = 'sync'; ci.src = F.shot('sos_breath6_dark');
      L.css(S9.card, { transformOrigin: `${SHOT.cx * CARD_S}px ${SHOT.cy * CARD_S}px` });
      S9.orb = P.orb(el, { size: D }); S9.orb.el.classList.add('sos-orb');
      S9.word = L.el('div', 'sos-word', el);
      S9.w1 = L.el('div', 'sos-wl', S9.word); S9.w2 = L.el('div', 'sos-wl', S9.word);
      S9.s1 = L.split(S9.w1, IN); S9.s2 = L.split(S9.w2, OUT);
      S9.h1 = L.el('div', 'sos-h sos-h1', el); L.el('span', '', S9.h1).textContent = F.tr('충동이 오면,', 'Craving?');
      S9.h2 = L.el('div', 'sos-h sos-h2', el); L.el('span', '', S9.h2).textContent = F.tr('숨부터.', 'Breathe first.');
      S9.home = await loadImg(F.shot('home_dark'));
    },
    async layout() {
      /* the bar: home_dark from BAR.y0. Used are only the bar itself (x 36–1134, r 30) and the SOS button (x 507–663, 15 px under BAR.y0, 156 high,
         r 30), both solid, so nothing of the page behind them (the vaping-count chips and their panel) gets in. Round the button its ring (the page
         colour, 15 px, r 45) is drawn. In Korean: bar y 2268–2502, button y 2241–2397; in English: bar y 2271–2502, button y 2244–2400 */
      const im = S9.home, Y0 = BAR.y0, YB = Y0 + 15;
      const c = canvas(1170, 288), g = c.getContext('2d');
      g.translate(0, -Y0);
      g.fillStyle = '#08263F'; g.beginPath(); g.roundRect(492, Y0, 186, 186, 45); g.fill();
      g.save(); g.beginPath(); g.roundRect(36, BAR.top, 1098, BAR.h, 30); g.roundRect(507, YB, 156, 156, 30); g.clip(); g.drawImage(im, 0, 0); g.restore();
      g.fillStyle = '#07253E'; g.beginPath(); g.roundRect(507, YB, 156, 156, 30); g.fill();       // under the button (it presses in)
      S9.navImg = await toImg(c, S9.navHold); L.css(S9.navImg, { left: '0px', top: '0px', width: '1170px', height: '288px' });
      const b = canvas(156, 156), bg = b.getContext('2d');
      bg.beginPath(); bg.roundRect(0, 0, 156, 156, 30); bg.clip(); bg.drawImage(im, -507, -YB);
      S9.btn = await toImg(b, S9.btnHold, 'sos-btn');
      /* the headline */
      L.toBaseline(S9.h1, 400); L.toBaseline(S9.h2, 580);
      /* the two words of the morph: each centred on the point (0, 0) of .sos-word (its glyphs' middle on 0) */
      const mc = canvas(8, 8).getContext('2d'); mc.font = "650 66px 'Pretendard Variable'";
      const place = (host, text) => {
        const m = mc.measureText(text), ls = -0.02 * 66;
        const probe = L.el('span', '', host); probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
        host.insertBefore(probe, host.firstChild);
        const hr = host.getBoundingClientRect(), base = probe.getBoundingClientRect().top - hr.top; probe.remove();
        const w = hr.width;
        L.css(host, { left: px(-(w - ls) / 2), top: px(-(base - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)) });
      };
      place(S9.w1, IN); place(S9.w2, OUT);
      const cx = (s) => { const r = s.getBoundingClientRect(); return r.left + r.width / 2; };
      S9.dx = SHARED.map(([i, j]) => cx(S9.s1[i]) - cx(S9.s2[j]));          // how far each shared letter slides
    },
    frame(lt, t) {
      /* the bar and the camera push */
      const o = orbAt(t);
      L.css(S9.cam, { transform: `scale(${o.push.toFixed(4)})`, opacity: (1 - L.P(t, 16.50, 16.62, 'inOut3')).toFixed(3), visibility: t < 16.62 ? 'visible' : 'hidden' });
      L.css(S9.nav, { transform: `translate3d(${px(BTN.x - 585)},${px(BTN.y - 93)},0) perspective(2000px) rotateX(18deg) scale(${NAV_S})` });
      /* 16.15 the tap: the button presses in (0.94) and comes back; the ripple grows and fades */
      const press = t < 16.15 ? 1 : t < 16.21 ? lerp(1, 0.94, E.out2((t - 16.15) / 0.06)) : lerp(0.94, 1, E.out3((t - 16.21) / 0.22));
      L.css(S9.btn, { transform: `scale(${press.toFixed(4)})` });
      const rp = (t - 16.15) / 0.35, rr = (140 / NAV_S) * E.out3(rp);
      L.css(S9.rip, { width: px(2 * rr), height: px(2 * rr), margin: `${px(-rr)} 0 0 ${px(-rr)}`, opacity: rp >= 0 && rp < 1 ? (0.9 * Math.pow(1 - rp, 1.3)).toFixed(3) : '0' });
      /* the sphere */
      const show = t >= 16.42;
      const card = L.P(t, 18.38, 18.64, 'inOut3');            // the real screen resolving round it
      const diss = L.P(t, 18.65, 18.75, 'linear');            // the live sphere dissolving into the screen's own
      const oa = show ? L.P(t, 16.42, 16.52, 'out2') * (1 - diss) : 0;
      S9.orb.set({ x: o.cx, y: o.cy, s: o.r / (D / 2), o: oa, halo: L.P(t, 16.50, 16.72, 'inOut3') * (1 - card) });
      L.css(S9.orb.el, { visibility: oa > 0.001 ? 'visible' : 'hidden' });
      /* the card: its sphere locked onto the live one, the camera pulling back until it sits at 0.5 */
      const m = o.r / R_END;
      if (card > 0) L.css(S9.card, { visibility: 'visible', opacity: card.toFixed(3), transform: `translate3d(${px(o.cx - SHOT.cx * CARD_S)},${px(o.cy - SHOT.cy * CARD_S)},0) scale(${m.toFixed(4)})` });
      else L.css(S9.card, { visibility: 'hidden' });
      /* the word in the sphere: 66 px at r 250, the longer English one 60 (× r/250, 0.9‥1.15), while breathing; in the pull-back it becomes the screen's own word */
      const q = L.P(t, 18.30, 18.75, 'inOut3');
      const size = lerp(F.tr(66, 60) * clamp(o.r / 250, 0.9, 1.15), SHOT.fontPx * CARD_S * m, q);
      const wy = o.cy + lerp(0, SHOT.wordDy * CARD_S * m, q), wx = o.cx + lerp(0, SHOT.wordDx * CARD_S * m, q);
      const wa = L.P(t, 16.65, 16.85, 'out2') * (1 - diss);
      L.css(S9.word, { transform: `translate3d(${px(wx)},${px(wy)},0) scale(${(size / 66).toFixed(4)})`, opacity: wa.toFixed(3), visibility: wa > 0.001 ? 'visible' : 'hidden' });
      this.morph(t - 17.85);
      /* the headline: fades in and rises, fades out before the real screen comes */
      const out = 1 - L.P(t, 18.10, 18.25, 'inOut3');
      const a1 = L.P(t, 16.05, 16.35, 'out3'), a2 = L.P(t, 16.50, 16.85, 'out3');
      L.css(S9.h1, { transform: `translate3d(0,${px(24 * (1 - a1))},0)`, opacity: (a1 * out).toFixed(3) });
      L.css(S9.h2, { transform: `translate3d(0,${px(24 * (1 - a2))},0)`, opacity: (a2 * out).toFixed(3) });
    },
    /* the app's text morph (js/fx.js), as a function of the time since it began (s): shared letters slide 0.46 s on the app's curve, the letters
       that go fade out in 0.26 s (blur, up 0.18 em), the new ones fade in from 0.09 s over 0.38 s, 0.022 s apart (blur, from 0.18 em below) */
    morph(s) {
      const em = 66, bl = (5 / 22) * em;
      if (s < 0) {
        S9.s1.forEach((sp) => L.css(sp, { opacity: '1', transform: 'none', filter: 'none' }));
        S9.s2.forEach((sp) => L.css(sp, { opacity: '0', transform: 'none', filter: 'none' }));
        return;
      }
      const g = E.out2(s / 0.26);
      GONE.forEach((i) => L.css(S9.s1[i], { opacity: (1 - g).toFixed(3), transform: `translate3d(0,${px(-0.18 * em * g)},0)`, filter: blurF(bl * g) }));
      SHARED.forEach(([i]) => L.css(S9.s1[i], { opacity: '0' }));
      const sl = 1 - E.app(s / 0.46);
      SHARED.forEach(([, j], n) => L.css(S9.s2[j], { opacity: '1', transform: `translate3d(${px(S9.dx[n] * sl)},0,0)`, filter: 'none' }));
      FRESH.forEach((j, n) => {
        const f = E.app((s - 0.09 - 0.022 * n) / 0.38);
        L.css(S9.s2[j], { opacity: f.toFixed(3), transform: `translate3d(0,${px(0.18 * em * (1 - f))},0)`, filter: blurF(bl * (1 - f)) });
      });
    },
  });

  /* =====================================================================================================================
     S10 — the daily check-in
     ===================================================================================================================== */
  const S10 = {};
  const CS = 0.75;                                          // the cards: checkin_light at 0.75, each with its own rounded corners (r 30 → 22.5)
  const CX0 = 54, CW = 1062;                                // every card's outer edge, x 54–1116
  /* y0, h: where each card is on the screenshot (the English cards are a little less tall); x, y: its place in the film (the English ones 20 px more
     to the left, so the third one stays inside the frame from its landing on) */
  const CARDS = [
    { y0: F.tr(609, 591), h: F.tr(351, 345), x: 130, y: 720, z: 0, fly: 19.15, tap: 19.75 },
    { y0: F.tr(1008, 984), h: F.tr(498, 477), x: 180, y: 1000, z: -80, fly: 19.25, tap: 20.10 },
    { y0: F.tr(1554, 1509), h: F.tr(342, 333), x: 230, y: 1380, z: -160, fly: 19.35, tap: 20.45 },
  ];
  /* the answers the screenshot shows selected (T), and the chip next to each whose frame the patch borrows (N; the same height, and in Korean the same
     width: in English two of them are wider or narrower, so the frame is put together from its left and right ends) — x, y, w, h in source px */
  const PATCH = F.tr([
    { T: [351, 762, 222, 141], N: [105, 762, 222, 141], pad: 10, zones: [[0, 1, '#0B2131']] },                       // 좋아요 (and its halo)
    { T: [297, 1161, 168, 288], N: [105, 1161, 168, 288], pad: 3, zones: [[0, 0.48, '#0B2131'], [0.48, 1, '#41535E']] },  // 2 / 버틸 만했어요
    { T: [105, 1707, 171, 132], N: [300, 1707, 171, 132], pad: 3, zones: [[0, 1, '#0B2131']] },                       // 없음
  ], [
    { T: [351, 741, 222, 138], N: [105, 741, 222, 138], pad: 10, zones: [[0, 1, '#0B2131']] },                       // Good (and its halo)
    { T: [294, 1131, 204, 273], N: [105, 1131, 165, 273], pad: 3, zones: [[0, 0.48, '#0B2131'], [0.48, 1, '#41535E']] },  // 2 / Manageable
    { T: [105, 1659, 201, 126], N: [330, 1659, 222, 126], pad: 3, zones: [[0, 1, '#0B2131']] },                       // None
  ]);
  const CARD_BG = '#F9FCFD';

  /* the odometer counts 00 → 30 (19.05–19.55, easing out): the ones column turns with the value, the tens roll on as the ones pass 9 → 0, like a
     mechanical counter (the board's "tens 0 → 3 while the ones turn once" shows numbers such as 39 on the way, so the count is honest instead) */
  const valAt = (t) => 30 * E.out3(L.P(t, 19.05, 19.55, 'linear'));
  const onesAt = (t) => valAt(t) % 10 + (valAt(t) >= 30 ? 10 : 0);
  const tensAt = (t) => { const v = valAt(t); return Math.floor(v / 10) + clamp((v % 10) - 9); };

  F.scene({
    id: 'S10', start: 18.85, end: 20.95, z: 31,
    blur: [[20.75 - 18.85, 20.95 - 18.85, 8]],
    async build(el) {
      S10.el = el;
      L.el('div', 'sos-ci-bg', el);
      S10.gloss = L.el('div', 'sos-ci-gloss', el);
      S10.t1 = L.el('div', 'sos-ci-t1', el); L.el('span', '', S10.t1).textContent = F.tr('하루 체크인', 'Daily check-in');
      S10.t2 = L.el('div', 'sos-ci-t2', el);
      const n = L.el('span', 'sos-ci-n odo', S10.t2);
      L.el('span', 'odo-s', n).textContent = '0';
      S10.cols = [0, 1].map(() => { const w = L.el('span', 'odo-d', n), c = L.el('span', 'odo-c', w); for (let d = 0; d <= 10; d++) L.el('span', 'odo-n', c).textContent = String(d % 10); return c; });
      S10.n = n;
      S10.s = L.el('span', 'sos-ci-s', S10.t2); S10.s.textContent = F.tr('초면 돼요.', 'seconds.');
      const stage = L.el('div', 'sos-ci-stage', el);
      S10.group = L.el('div', 'sos-ci-group', stage);
      S10.cards = CARDS.map((c) => {
        const e = L.el('div', 'sos-ci-card', S10.group); L.css(e, { height: (c.h * CS).toFixed(2) + 'px' });
        return { e, anc: L.el('i', 'sos-ci-anc', e), c };
      });
      S10.rip = L.el('i', 'sos-ci-rip', el);
      S10.img = await loadImg(F.shot('checkin_light'));
    },
    async layout() {
      L.toBaseline(S10.t1, 400); L.toBaseline(S10.t2, 620);
      /* the width of one figure, for the odometer columns */
      const fs = 180, probe = L.el('span', 'odo-n', S10.n); probe.style.cssText = 'position:absolute;visibility:hidden;width:auto'; probe.textContent = '0';
      const w = probe.getBoundingClientRect().width; probe.remove(); S10.n.style.setProperty('--dw', (w / fs).toFixed(4) + 'em');
      /* the screenshot's pixels */
      const W = 1170, H = 2532, sc = canvas(W, H), sg = sc.getContext('2d', { willReadFrequently: true });
      sg.drawImage(S10.img, 0, 0);
      const src = sg.getImageData(0, 0, W, H).data;
      const lum = (i) => 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
      const bgRgb = hexRgb(CARD_BG);
      /* the cards, cut on their own rounded outline */
      for (const k of S10.cards) {
        const c = k.c, cv = canvas(CW, c.h), g = cv.getContext('2d');
        g.beginPath(); g.roundRect(0, 0, CW, c.h, 30); g.clip(); g.drawImage(sc, -CX0, -c.y0);
        k.face = await toImg(cv, k.e, 'sos-ci-face');
      }
      /* the patches: the card's own background, the neighbouring chip's frame, its letters wiped, and the answer's own letters (taken from the
         selected chip: how far each pixel is from the selected chip's background toward its text colour) drawn in the unselected colours */
      for (let i = 0; i < 3; i++) {
        const p = PATCH[i], k = S10.cards[i], [tx, ty, tw, th] = p.T, [nx, ny, nw, nh] = p.N;
        const R = { x: tx - p.pad, y: ty - p.pad, w: tw + 2 * p.pad, h: th + 2 * p.pad };
        const cv = canvas(R.w, R.h), g = cv.getContext('2d', { willReadFrequently: true });
        g.fillStyle = CARD_BG; g.fillRect(0, 0, R.w, R.h);
        if (nw === tw) g.drawImage(sc, nx, ny, nw, nh, tx - R.x, ty - R.y, nw, nh);
        else {                                                                                // the two ends, and the straight edges between them
          const e = 60, X = tx - R.x, Y = ty - R.y;
          g.drawImage(sc, nx, ny, e, nh, X, Y, e, nh); g.drawImage(sc, nx + nw - e, ny, e, nh, X + tw - e, Y, e, nh);
          g.drawImage(sc, nx + e, ny, nw - 2 * e, nh, X + e, Y, tw - 2 * e, nh);
        }
        const ix0 = tx + 8, iy0 = ty + 32, ix1 = tx + tw - 8, iy1 = ty + th - 32;              // inside the straight part of the border
        g.fillRect(ix0 - R.x, iy0 - R.y, ix1 - ix0, iy1 - iy0);
        const id = g.getImageData(0, 0, R.w, R.h), d = id.data;
        for (const [f0, f1, col] of p.zones) {
          const y0 = Math.round(lerp(iy0, iy1, f0)), y1 = Math.round(lerp(iy0, iy1, f1)), fg = hexRgb(col);
          const ls = [];
          for (let y = y0; y < y1; y++) for (let x = ix0; x < ix1; x++) ls.push(lum((y * W + x) * 4));
          const sorted = ls.slice().sort((a, b) => a - b), med = sorted[sorted.length >> 1];
          const ext = med > 128 ? sorted[Math.floor(sorted.length * 0.002)] : sorted[Math.floor(sorted.length * 0.998)];
          let n = 0;
          for (let y = y0; y < y1; y++) for (let x = ix0; x < ix1; x++, n++) {
            const a = clamp((ls[n] - med) / (ext - med)); if (a < 0.04) continue;
            const o = ((y - R.y) * R.w + (x - R.x)) * 4;
            for (let ch = 0; ch < 3; ch++) d[o + ch] = Math.round(lerp(bgRgb[ch], fg[ch], a));
          }
        }
        g.putImageData(id, 0, 0);
        k.patch = await toImg(cv, k.e);
        L.css(k.patch, { left: px((R.x - CX0) * CS), top: px((R.y - k.c.y0) * CS), width: px(R.w * CS), height: px(R.h * CS) });
        L.css(k.anc, { left: px((tx + tw / 2 - CX0) * CS), top: px((ty + th / 2 - k.c.y0) * CS) });
      }
    },
    frame(lt, t) {
      const el = S10.el;
      /* the whip to the left, and the circle that opens the mist world from the real screen's sphere */
      const u = FX.whip(t, 20.75, 20.95), dx = -1080 * u;
      const rv = L.P(t, 18.85, 19.05, 'in3'), R = lerp(R_END, 2300, rv);
      L.css(el, { transform: u > 0 ? `translate3d(${px(dx)},0,0)` : 'none', filter: FX.whipBlur('s10', t, 20.75, 20.95, 1080, 'x'), clipPath: rv < 1 ? `circle(${px(R)} at 540px ${CY_END}px)` : 'none' });
      const ga = 1 - L.P(t, 18.85, 18.95, 'out2');
      L.css(S10.gloss, { opacity: ga.toFixed(3), visibility: ga > 0.001 ? 'visible' : 'hidden', left: px(540 - R), top: px(CY_END - R), width: px(2 * R), height: px(2 * R) });
      /* 하루 체크인 slams on 19.00 */
      const sl = E.outExpo((t - 19.00) / 0.18), on = t >= 19.00;
      L.css(S10.t1, { opacity: on ? '1' : '0', transform: `scale(${lerp(1.15, 1, sl).toFixed(4)})`, filter: on ? blurF(8 * (1 - sl)) : 'none' });
      /* 30초면 돼요. from 19.05: the figures roll 00 → 30, the words fade up */
      const l2 = L.P(t, 19.05, 19.30, 'out3');
      L.css(S10.t2, { opacity: (t >= 19.05 ? 1 : 0).toFixed(3) });
      L.css(S10.s, { opacity: l2.toFixed(3), transform: `translate3d(0,${px(16 * (1 - l2))},0)` });
      const dt = 1 / 120;
      [[tensAt, tensAt, S10.cols[0]], [onesAt, valAt, S10.cols[1]]].forEach(([fn, sp, col]) => {
        const pos = fn(t), v = Math.abs(sp(t + dt) - sp(t - dt)) / (2 * dt);           // figures a second
        L.css(col, { transform: `translateY(${(-pos / 11 * 100).toFixed(3)}%)`, filter: blurF(Math.min(7, v * 0.35)) });
      });
      /* the cards: the group turns slowly; each card flies in and lifts when its answer is tapped */
      const ry = lerp(-16, -9, L.P(t, 19.15, 20.75, 'inOutSine'));
      L.css(S10.group, { transform: `rotateX(12deg) rotateY(${ry.toFixed(3)}deg)` });
      const film = document.getElementById('film').getBoundingClientRect(), fk = film.width / F.W;
      S10.cards.forEach((k) => {
        const c = k.c, f = E.outExpo((t - c.fly) / 0.5), a = L.P(t, c.fly, c.fly + 0.12, 'out2');
        const lift = 30 * E.out3((t - c.tap) / 0.15);
        L.css(k.e, { visibility: t >= c.fly ? 'visible' : 'hidden', opacity: a.toFixed(3),
          transform: `translate3d(${px(c.x)},${px(c.y + 600 * (1 - f))},${px(c.z + lift)}) rotateX(${(40 * (1 - f)).toFixed(3)}deg)` });
        L.css(k.patch, { opacity: (1 - L.P(t, c.tap, c.tap + 0.12, 'linear')).toFixed(3) });
      });
      /* the tap ripples, in screen space, on the chip's projected centre */
      let rip = null;
      S10.cards.forEach((k) => { const p = (t - k.c.tap) / 0.35; if (p >= 0 && p < 1) rip = { k, p }; });
      if (rip) {
        const r = rip.k.anc.getBoundingClientRect(), x = (r.left - film.left) / fk - dx, y = (r.top - film.top) / fk;
        const rr = 90 * E.out3(rip.p);
        L.css(S10.rip, { visibility: 'visible', opacity: Math.pow(1 - rip.p, 1.3).toFixed(3), left: px(x - rr), top: px(y - rr), width: px(2 * rr), height: px(2 * rr) });
      } else L.css(S10.rip, { visibility: 'hidden' });
    },
  });
})();
