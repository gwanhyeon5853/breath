/* BREATH film — S11 coach (20.75–23.50 s) and S12 read, play, help (23.50–26.70 s).
 *
 * S11  arrives from the right with the whip (20.75–20.95). A teal → navy world; the about page's headline '말하고 싶을 땐 / 코치에게' (in English
 *      'Need to talk? / Ask the coach.') in screen space (the fly-through never moves it). The coach panel is a crop of the real coach screen
 *      (shots/coach_dark.jpg, coach_dark_en.jpg: the coach's message, its quick replies — five in Korean, four in English, where each takes a row of
 *      its own — and the input row only; never the page title, the demo badge or the disclaimer), shown in 3D with a soft top mask where the crop
 *      cuts the bubble. The quick reply '지금 충동이 와요' / 'I have a craving right now' is its own layer in the same 3D space, floating a little
 *      above its slot; it is tapped at 22.30 (ripple, lift). 23.25–23.50 the camera flies into the panel about that chip; hard cut on 23.50.
 * S12  three hard cuts on the beat (23.50 / 24.50 / 25.50), each with its own world and a real screen card (알아보기, 미니 게임, 사람과
 *      이야기하기), while one sentence builds in place: '읽고, 풀고, / 도움받고.' ('Read, play, / get help.'; laid out once, so no word ever moves). At each cut the card
 *      that leaves is seen for two frames as a smear in the direction it was moving. Whip up 26.50–26.70 into S13.
 * No sound here (film/score.js has every cue).
 */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, FX = window.FX;
  const { clamp } = L;
  const D2R = Math.PI / 180;

  /* ---------- the palette ---------- */
  const NAVY = '#062A4A', INK = '#0B1F2E', TEAL = '#0D7F7B', TURQ = '#36D9C6', MIST = '#EEF3F5', WHITE = '#F0F8FA';

  /* ---------- styles (one element, every class starts with coa-) ---------- */
  const style = document.createElement('style');
  style.textContent = `
  .coa-move { position: absolute; will-change: transform; }
  .coa-bg { position: absolute; inset: 0; }
  .coa-stage { position: absolute; width: 1080px; height: 1920px; }
  .coa-hx { position: absolute; left: 90px; top: 0; margin: 0; font-family: 'Pretendard Variable', sans-serif; font-weight: 900; letter-spacing: -0.03em;
    line-height: 1; white-space: nowrap; will-change: transform, opacity, filter; }
  .coa-zoom { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; will-change: transform; }
  .coa-pan { position: absolute; transform-style: preserve-3d; will-change: transform; }
  .coa-pimg { position: absolute; display: block; }
  .coa-csh { position: absolute; border-radius: 24px; background: #020C18; will-change: transform, opacity, filter; }
  .coa-chip { position: absolute; border-radius: 24px; overflow: hidden; will-change: transform; transform-origin: 50% 50%; }
  .coa-chip canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: block; }
  .coa-chip .coa-sel { position: absolute; inset: 0; border-radius: 24px; box-shadow: inset 0 0 0 2.4px ${TURQ}; opacity: 0; }
  .coa-rip { position: absolute; left: 0; top: 0; width: 200px; height: 200px; margin: -100px 0 0 -100px; border-radius: 50%;
    background: radial-gradient(circle, rgba(54,217,198,0.34) 0%, rgba(54,217,198,0.34) 62%, rgba(54,217,198,0) 71%); mix-blend-mode: screen; opacity: 0; will-change: transform, opacity; }
  .coa-card { position: absolute; display: block; border-radius: 28px; will-change: transform; backface-visibility: hidden; }
  .coa-smear { position: absolute; display: block; will-change: transform, opacity; pointer-events: none; }
  .coa-s1, .coa-s2 { position: absolute; left: 90px; top: 0; font-family: 'Pretendard Variable', sans-serif; font-weight: 900; font-size: 180px; letter-spacing: -0.03em;
    line-height: 1; white-space: nowrap; }
  .coa-s1 .wd, .coa-s2 .wd { transform-origin: 0% 78%; }
  `;
  document.head.appendChild(style);

  /* ---------- helpers ---------- */
  const loadImg = async (src) => { const im = new Image(); im.decoding = 'sync'; im.src = src; await im.decode(); return im; };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
  /* a screenshot crop drawn into a canvas at the size it is shown (high-quality down-scaling: crisper type than letting the compositor scale it) */
  const crop = (im, sx, sy, sw, sh, k) => {
    const c = cnv(sw * k, sh * k), g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height); return c;
  };
  /* a directional smear of a picture: the average of many copies spread over len px along x or y (two passes, so the copies never show as steps) */
  const smear = (src, len, dir) => {
    const hz = dir === 'x', W = src.width + (hz ? len : 0), H = src.height + (hz ? 0 : len);
    const a = cnv(W, H), ga = a.getContext('2d'), n1 = 12, s1 = len / 10 / n1, n2 = 10, s2 = len / n2;
    const b = cnv(W, H), gb = b.getContext('2d');
    gb.globalCompositeOperation = 'lighter'; gb.globalAlpha = 1 / n1;
    for (let i = 0; i < n1; i++) gb.drawImage(src, hz ? i * s1 : 0, hz ? 0 : i * s1);
    ga.globalCompositeOperation = 'lighter'; ga.globalAlpha = 1 / n2;
    for (let i = 0; i < n2; i++) ga.drawImage(b, hz ? i * s2 : 0, hz ? 0 : i * s2);
    return a;
  };
  /* a 3D point (relative to an element's centre) through rotateY(ry) then rotateX(rx) then perspective(d): where it lands on screen, relative to the centre */
  const project = (x, y, z, rx, ry, d) => {
    const cy = Math.cos(ry * D2R), sy = Math.sin(ry * D2R), cx = Math.cos(rx * D2R), sx = Math.sin(rx * D2R);
    const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    const y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
    const w = 1 - z2 / d; return [x1 / w, y2 / w];
  };
  const tf3 = (x, y, d, rx, ry, extra = '') => `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) perspective(${d}px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)${extra}`;
  const blurF = (b) => (b > 0.05 ? `blur(${b.toFixed(2)}px)` : 'none');

  /* =====================================================================================================================================
   * S11 — coach
   * ===================================================================================================================================== */
  const S11 = { t0: 20.75, t1: 23.5 };
  /* Korean: the crop of shots/coach_dark.jpg (1170 × 2532), measured on the JPEG: inside the chat card's border (x 57–1113), from just under the card's
     top edge (its border is y 609–611; the chat scrolls under it) to just above the divider over the disclaimer (y 1827). The cut-off last line
     of the earlier message (y 612–636, x 271–571) is painted out with the bubble's own colour and the top is masked away down to y 694, where the
     coach's message '오늘 마음속에 무슨 생각이 있나요?' starts (y 698). The bubble is x 219–1013; the chip '지금 충동이 와요' is x 219–581,
     y 993–1115 (radius 30). The page title, the demo badge (above y 575) and the disclaimer (below y 1827) are outside the crop.
     English: shots/coach_dark_en.jpg, the chat 50 points further up (film/tools/shots.py), so the bubble shows 'What's on your mind today?' (from
     y 648) right under the card's top edge (y 591–593). The crop begins 31 px above the card, so the fade is as long as the Korean one; everything
     above row 604 is that row of the card and bubble, drawn upward (clean: nothing of the page above the card gets in). The last whole reply is
     'How am I doing?' (to y 1562), the divider over the disclaimer is y 1821–1823, the chip 'I have a craving right now' is x 219–794, y 1017–1133. */
  const CO = Object.assign({ sx: 57, sw: 1056, k: 0.8, fade: 81, pad: 170, bg: 'rgb(7,35,56)', bubble: 'rgb(4,25,42)' }, F.tr(
    { sy: 613, sh: 1213, chip: { x: 219, y: 993, w: 363, h: 123, r: 30 } },
    { sy: 563, sh: 1257, up: 604, chip: { x: 219, y: 1017, w: 576, h: 117, r: 30 } }));
  const H11 = F.tr(140, 130);                              // the headline's size
  const PAN = { left: 118, top: 670 - 27 * 0.8, w: CO.sw * CO.k, h: CO.sh * CO.k, d: 2000 };
  let s11 = null;

  F.scene({
    id: 'S11', start: S11.t0, end: S11.t1, z: 40,
    blur: [[0, 0.2, 8], [0.2, 0.42, 6], [2.5, 2.75, 8]],
    async build(el) {
      const move = L.el('div', 'coa-move', el, { left: '-10px', top: '0px', width: '1090px', height: '1920px' });
      const bg = L.el('div', 'coa-bg', move);
      bg.style.background = `linear-gradient(180deg, ${TEAL} 0%, ${L.mix(TEAL, NAVY, 0.28)} 30%, ${L.mix(TEAL, NAVY, 0.72)} 66%, ${NAVY} 100%)`;
      const stage = L.el('div', 'coa-stage', move, { left: '10px', top: '0px' });
      const zoom = L.el('div', 'coa-zoom', stage);
      const pan = L.el('div', 'coa-pan', zoom, { left: PAN.left + 'px', top: PAN.top + 'px', width: PAN.w + 'px', height: PAN.h + 'px' });
      const k = CO.k, c = CO.chip;
      const pimg = L.el('canvas', 'coa-pimg', pan);
      const cb = { x: (c.x - CO.sx) * k, y: (c.y - CO.sy) * k, w: c.w * k, h: c.h * k };
      const csh = L.el('div', 'coa-csh', pan, { left: cb.x + 'px', top: cb.y + 'px', width: cb.w + 'px', height: cb.h + 'px' });
      const chip = L.el('div', 'coa-chip', pan, { left: cb.x + 'px', top: cb.y + 'px', width: cb.w + 'px', height: cb.h + 'px' });
      const ccan = L.el('canvas', '', chip);
      const sel = L.el('i', 'coa-sel', chip);
      const rip = L.el('i', 'coa-rip', chip);
      const h1 = L.el('div', 'coa-hx', stage, { fontSize: H11 + 'px', color: WHITE }); h1.textContent = F.tr('말하고 싶을 땐', 'Need to talk?');
      const h2 = L.el('div', 'coa-hx', stage, { fontSize: H11 + 'px', color: WHITE }); h2.textContent = F.tr('코치에게', 'Ask the coach.');
      const im = await loadImg(F.shot('coach_dark'));
      s11 = { el, move, stage, zoom, pan, pimg, csh, chip, ccan, sel, rip, h1, h2, im, cb };
    },
    async layout() {
      const o = s11, im = o.im, c = CO.chip, P = CO.pad;
      /* the panel: shadow, the rounded crop, the chip's slot emptied (the chip is its own layer), the soft top mask; drawn once at the screenshot's
         own resolution and shown at 0.8 (so the fly-through still has detail) */
      const pc = o.pimg; pc.width = CO.sw + 2 * P; pc.height = CO.sh + 2 * P;
      const g = pc.getContext('2d'), R = 28 / CO.k;
      g.save(); g.shadowColor = 'rgba(2,14,28,0.50)'; g.shadowBlur = 150; g.shadowOffsetY = 70; g.fillStyle = CO.bg; rr(g, P, P, CO.sw, CO.sh, R); g.fill(); g.restore();
      g.save(); rr(g, P, P, CO.sw, CO.sh, R); g.clip(); g.drawImage(im, CO.sx, CO.sy, CO.sw, CO.sh, P, P, CO.sw, CO.sh);
      g.fillStyle = CO.bg; rr(g, P + c.x - CO.sx - 2, P + c.y - CO.sy - 2, c.w + 4, c.h + 4, c.r + 2); g.fill();
      if (CO.up) g.drawImage(im, CO.sx, CO.up, CO.sw, 1, P, P, CO.sw, CO.up - CO.sy);
      else { g.fillStyle = CO.bubble; g.fillRect(P + 222 - CO.sx, P + 612 - CO.sy, 1010 - 222, 642 - 612); }
      g.restore();
      /* top mask: fully clear above the crop's top edge, opaque CO.fade px lower (eased, so the bubble dissolves instead of ending on a line) */
      g.save(); g.globalCompositeOperation = 'destination-out';
      const gr = g.createLinearGradient(0, P, 0, P + CO.fade);
      for (let i = 0; i <= 10; i++) { const f = i / 10; gr.addColorStop(f, `rgba(0,0,0,${(1 - L.E.inOutSine(f)).toFixed(4)})`); }
      g.fillStyle = 'rgba(0,0,0,1)'; g.fillRect(0, 0, pc.width, P); g.fillStyle = gr; g.fillRect(0, P, pc.width, CO.fade); g.restore();
      L.css(pc, { left: -P * CO.k + 'px', top: -P * CO.k + 'px', width: pc.width * CO.k + 'px', height: pc.height * CO.k + 'px' });
      /* the chip: the same pixels, clipped to its own rounded shape, opaque (its inside is the card's colour) */
      const cc = o.ccan; cc.width = c.w; cc.height = c.h;
      const gc = cc.getContext('2d'); rr(gc, 0, 0, c.w, c.h, c.r); gc.clip(); gc.fillStyle = CO.bg; gc.fillRect(0, 0, c.w, c.h); gc.drawImage(im, c.x, c.y, c.w, c.h, 0, 0, c.w, c.h);
      L.toBaseline(o.h1, 420); L.toBaseline(o.h2, 580);
      o.w1 = o.h1.getBoundingClientRect().width; o.w2 = o.h2.getBoundingClientRect().width;
      window.__coa = Object.assign(window.__coa || {}, { h1w: o.w1, h2w: o.w2 });
    },
    frame(lt, t) {
      const o = s11;
      /* whip in from the right (both scenes move as one strip) */
      const u = FX.whip(t, 20.75, 20.95);
      L.css(o.move, { transform: `translate3d(${(1080 * (1 - u)).toFixed(2)}px,0,0)`, filter: FX.whipBlur('s11', t, 20.75, 20.95, 1080, 'x') });
      /* the headline: each line slides in from +60 px, blur 8 → 0 (0.2 s easeOutExpo), at 20.90 and 21.00; then it holds, in screen space */
      [[o.h1, 20.9], [o.h2, 21.0]].forEach(([h, at]) => {
        const k = L.E.outExpo((t - at) / 0.2), a = clamp((t - at) / 0.07);
        L.css(h, { transform: `translate3d(${(60 * (1 - k)).toFixed(2)}px,0,0)`, opacity: a.toFixed(3), filter: blurF(8 * (1 - k)), visibility: t >= at ? 'visible' : 'hidden' });
      });
      /* the panel: swings in from +700 px and rotateY 40° (20.95–21.45, easeOutExpo), then drifts rotateY 14° → 8° until 23.25 */
      const ke = L.E.outExpo((t - 20.95) / 0.5), dr = L.E.inOutSine((t - 21.15) / (23.25 - 21.15));
      const tx = 700 * (1 - ke), ty = -14 * dr, ry = 40 - 26 * ke - 6 * dr, rx = 8 - 1.5 * dr;
      /* how far it travels in half a frame (the shutter): a soft blur on top of the sub-pictures, so they never show as steps */
      const vPan = t > 20.95 ? 700 * (L.E.outExpo((t - 20.95) / 0.5) - L.E.outExpo((t - 1 / 60 - 20.95) / 0.5)) : 0;
      L.css(o.pan, { transform: tf3(tx, ty, PAN.d, rx, ry) });
      /* the chip: its own layer at z +40; the tap at 22.30 lifts it to z +90 and scale 1.06 (0.2 s easeOutBack) */
      const kt = L.E.outBack((t - 22.3) / 0.2, 1.7), z = 40 + 50 * kt, s = 1 + 0.06 * kt;
      L.css(o.chip, { transform: `translateZ(${z.toFixed(2)}px) scale(${s.toFixed(4)})` });
      L.css(o.sel, { opacity: (0.75 * clamp((t - 22.3) / 0.12)).toFixed(3) });
      /* its shadow lies on the panel and softens as the chip rises */
      const lift = clamp((z - 40) / 50);
      L.css(o.csh, { transform: `translate3d(0,${(5 + 9 * lift).toFixed(2)}px,1px) scale(${(0.97 + 0.03 * lift).toFixed(4)})`, opacity: (0.42 + 0.1 * lift).toFixed(3), filter: blurF(9 + 12 * lift) });
      /* ripple from the tap point, once */
      const rp = (t - 22.3) / 0.45, cb = o.cb;
      if (rp >= 0 && rp < 1) {
        const r = 6 + 84 * L.E.out3(rp / 0.8);
        L.css(o.rip, { transform: `translate3d(${(cb.w * 0.47).toFixed(2)}px,${(cb.h * 0.52).toFixed(2)}px,0) scale(${(r / 71).toFixed(4)})`, opacity: (1 - L.E.in2(rp)).toFixed(3) });
      } else L.css(o.rip, { opacity: '0' });
      /* the fly-through: the camera scales the panel 1 → 2.6 about the chip (23.25–23.50); the headline stays where it is */
      const kz = L.E.in2((t - 23.25) / 0.25);
      if (kz > 0) {
        const [px, py] = project(cb.x + cb.w / 2 - PAN.w / 2, cb.y + cb.h / 2 - PAN.h / 2, z, rx, ry, PAN.d);
        const ox = PAN.left + PAN.w / 2 + tx + px, oy = PAN.top + PAN.h / 2 + ty + py;
        L.css(o.zoom, { transformOrigin: `${ox.toFixed(2)}px ${oy.toFixed(2)}px`, transform: `scale(${(1 + 1.6 * kz).toFixed(4)})`, filter: blurF(5 * kz) });
      } else L.css(o.zoom, { transform: 'none', filter: blurF(Math.min(8, vPan * 0.07)) });
      /* as the camera flies into the chip, the rest of the panel falls back (the chip stays bright, the headline keeps its contrast) */
      const kd = L.E.inOutSine((t - 23.2) / 0.3);
      L.css(o.pimg, { filter: kd > 0.002 ? `brightness(${(1 - 0.42 * kd).toFixed(3)})` : 'none' });
    },
  });

  /* =====================================================================================================================================
   * S12 — read, play, help
   * ===================================================================================================================================== */
  const C1 = 23.5, C2 = 24.5, C3 = 25.5, END = 26.7;
  /* the crops (full screen width, so the page's own margins frame them; measured on the JPEGs):
     learn_light: from under the top bar to between the first and the second article card (알아보기, the search, the topic chips, the first article)
     play_light:  the same top, to between the first and the second game card (미니 게임 and the first game)
     support_dark: from under the community tabs (they end at y 765) to between the helpline card and the next one ('사람과 이야기하기', 1544-9030)
     English: the same pieces of the English screens (the first article ends at y 1337, the next begins at 1368; the first game ends at 1022, the next
     begins at 1056; the tabs end at 744, 'Talk to a person' stands at 880–916, the helpline card ends at 1571, the next begins at 1602). Of the
     third topic chip only its first 20 px are on the English screen (x 1101–1122): a stray sliver, so it is covered with the page's own margin
     (patch: [from x, y, to x, y, w, h]). The support card sits 20 px lower, clear of the g and p of 'get help.' */
  const CR = F.tr([{ sy: 195, sh: 1118 }, { sy: 195, sh: 934 }, { sy: 850, sh: 848 }], [{ sy: 195, sh: 1158, patch: [1131, 678, 1096, 678, 36, 140] }, { sy: 195, sh: 845 }, { sy: 831, sh: 756 }]);
  const CARDS = [
    { src: F.shot('learn_light'), sx: 0, sy: CR[0].sy, sw: 1170, sh: CR[0].sh, k: 0.75, left: 150 - 55 * 0.75, top: 700 - 20 * 0.75, shadow: '0 40px 80px rgba(11,31,46,0.16), 0 8px 22px rgba(11,31,46,0.06)', from: [900, 0], rot: ['ry', -22, -12], drift: [-26, 0], smear: 'x' },
    { src: F.shot('play_light'), sx: 0, sy: CR[1].sy, sw: 1170, sh: CR[1].sh, k: 0.75, left: 150 - 55 * 0.75, top: 700 - 20 * 0.75, shadow: '0 40px 80px rgba(6,42,74,0.22), 0 8px 22px rgba(6,42,74,0.08)', from: [0, 900], rot: ['rx', 24, 10], drift: [0, -26], smear: 'y' },
    { src: F.shot('support_dark'), sx: 0, sy: CR[2].sy, sw: 1170, sh: CR[2].sh, k: 0.8, left: 116 - 55 * 0.8, top: 716 - 10 * 0.8 + F.tr(0, 20), shadow: '0 50px 110px rgba(1,10,22,0.55), 0 0 0 1px rgba(240,248,250,0.05)', from: [-900, 0], rot: ['ry', 20, 10], drift: [22, 0], smear: null },
  ];
  const CUTS = [C1, C2, C3];
  const WORLDS = [MIST, TURQ, NAVY];
  let s12 = null;

  /* a card at moment t (its own cut c): where it is and how it is turned */
  const cardPose = (i, t) => {
    const cd = CARDS[i], c = CUTS[i], lt = t - c;
    const k = L.E.outExpo(lt / 0.3);
    const r = cd.rot[1] + (cd.rot[2] - cd.rot[1]) * (0.78 * L.E.outExpo(lt / 0.62) + 0.22 * clamp(lt / 1.0));
    const x = cd.from[0] * (1 - k) + cd.drift[0] * clamp(lt / 1.0), y = cd.from[1] * (1 - k) + cd.drift[1] * clamp(lt / 1.0);
    return { x, y, rx: cd.rot[0] === 'rx' ? r : 0, ry: cd.rot[0] === 'ry' ? r : 0 };
  };

  F.scene({
    id: 'S12', start: C1, end: END, z: 42,
    blur: [[0.02, 0.2, 8], [1.02, 1.2, 8], [2.02, 2.2, 8], [3.0, 3.2, 8]],
    async build(el) {
      const move = L.el('div', 'coa-move', el, { left: '0px', top: '0px', width: '1080px', height: '1930px' });
      const bg = L.el('div', 'coa-bg', move);
      const stage = L.el('div', 'coa-stage', move, { left: '0px', top: '0px' });
      const smears = [], cards = [];
      const ims = await Promise.all(CARDS.map((cd) => loadImg(cd.src)));
      CR.forEach((c, i) => {
        if (!c.patch) return;
        const im = ims[i], k = cnv(im.naturalWidth, im.naturalHeight), g = k.getContext('2d'), [x0, y0, x1, y1, w, h] = c.patch;
        g.drawImage(im, 0, 0); g.drawImage(im, x0, y0, w, h, x1, y1, w, h); ims[i] = k;
      });
      CARDS.forEach((cd, i) => {
        smears.push(cd.smear ? L.el('canvas', 'coa-smear', stage) : null);
      });
      CARDS.forEach((cd, i) => {
        const cv = L.el('canvas', 'coa-card', stage);
        L.css(cv, { left: cd.left + 'px', top: cd.top + 'px', width: cd.sw * cd.k + 'px', height: cd.sh * cd.k + 'px', boxShadow: cd.shadow });
        cards.push(cv);
      });
      const s1 = L.el('div', 'coa-s1', stage), s2 = L.el('div', 'coa-s2', stage);
      const w1 = L.words(s1, F.tr('읽고, 풀고,', 'Read, play,')), w2 = L.words(s2, F.tr('도움받고.', 'get help.'));
      s12 = { el, move, bg, stage, smears, cards, ims, s1, s2, words: [w1[0], w1[1], ...w2] };                 // (from the third on: the last cut)
    },
    async layout() {
      const o = s12;
      CARDS.forEach((cd, i) => {
        const src = crop(o.ims[i], cd.sx, cd.sy, cd.sw, cd.sh, cd.k), cv = o.cards[i];
        cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0);
        L.css(cv, { width: src.width + 'px', height: src.height + 'px' });
        if (cd.smear) {
          /* the smear: the card (with its rounded corners) averaged along its direction of travel */
          const rc = cnv(src.width, src.height), g = rc.getContext('2d'); rr(g, 0, 0, rc.width, rc.height, 28); g.clip(); g.drawImage(src, 0, 0);
          const len = 380, sm = smear(rc, len, cd.smear), sv = o.smears[i];
          sv.width = sm.width; sv.height = sm.height; sv.getContext('2d').drawImage(sm, 0, 0);
          const hz = cd.smear === 'x';
          L.css(sv, { left: cd.left - (hz ? len / 2 : 0) + 'px', top: cd.top - (hz ? 0 : len / 2) + 'px', width: sm.width + 'px', height: sm.height + 'px' });
          /* the upward smear trails below the card's leading edge and never crosses the sentence above it */
          if (!hz) { const m = 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,1) 48%)'; sv.style.webkitMaskImage = m; sv.style.maskImage = m; }
        }
      });
      L.toBaseline(o.s1, 420); L.toBaseline(o.s2, 620);
      const r1 = o.s1.getBoundingClientRect(), wr = o.words.map((w) => w.getBoundingClientRect());
      window.__coa = Object.assign(window.__coa || {}, { s1: [r1.left, r1.right], words: wr.map((r) => [Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom)]) });
    },
    frame(lt, t) {
      const o = s12;
      const w = t < C2 ? 0 : t < C3 ? 1 : 2;
      /* whip up into S13 (both scenes move as one strip) */
      const u = FX.whip(t, 26.5, 26.7);
      L.css(o.move, { transform: `translate3d(0,${(-1920 * u).toFixed(2)}px,0)`, filter: FX.whipBlur('s12', t, 26.5, 26.7, 1920, 'y') });
      L.css(o.bg, { background: WORLDS[w] });
      /* the cards: each only in its own beat (the support card stays to the end) */
      CARDS.forEach((cd, i) => {
        const on = i === w, cv = o.cards[i];
        if (!on) { L.css(cv, { visibility: 'hidden' }); return; }
        const p = cardPose(i, t), q = cardPose(i, Math.max(CUTS[i], t - 1 / 60)), v = Math.hypot(p.x - q.x, p.y - q.y);
        L.css(cv, { visibility: 'visible', transform: tf3(p.x, p.y, 2000, p.rx, p.ry), filter: blurF(Math.min(9, v * 0.075)) });
      });
      /* the smear of the card that has just left: two frames after its cut, moving on in its own direction and fading */
      CARDS.forEach((cd, i) => {
        const sv = o.smears[i]; if (!sv) return;
        const c = CUTS[i + 1], f = Math.round((t - c) * 30);
        if (t < c || f > 1) { L.css(sv, { visibility: 'hidden' }); return; }
        const p = cardPose(i, c - 1 / 30), hz = cd.smear === 'x', sg = hz ? Math.sign(cd.from[0]) : Math.sign(cd.from[1]);
        const shift = -sg * (hz ? (f === 0 ? 210 : 430) : (f === 0 ? 150 : 360)), a = f === 0 ? 0.14 : 0.05;
        const dx = hz ? shift : 0, dy = hz ? 0 : shift;
        L.css(sv, { visibility: 'visible', opacity: a.toFixed(3), filter: 'blur(3px)', transform: tf3(p.x + dx, p.y + dy, 2000, p.rx, p.ry, hz ? ` scaleX(${f === 0 ? 1 : 1.25})` : ` scaleY(${f === 0 ? 1 : 1.25})`) });
      });
      /* the sentence: every word in its final place from the start; each appears fully formed on its own cut with a 4-frame settle 1.06 → 1.0 */
      const col = w < 2 ? INK : WHITE;
      L.css(o.s1, { color: col }); L.css(o.s2, { color: col });
      o.words.forEach((sp, i) => {
        const c = CUTS[Math.min(i, 2)];
        if (t < c) { L.css(sp, { visibility: 'hidden' }); return; }
        const s = 1 + 0.06 * (1 - L.E.out2((t - c) / (4 / 30)));
        L.css(sp, { visibility: 'visible', transform: `scale(${s.toFixed(4)})` });
      });
    },
  });
})();
