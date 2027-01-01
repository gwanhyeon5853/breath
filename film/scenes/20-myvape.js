/* BREATH film — S04 나의 vape title, S05 shape, S06 flavour, S07 colour, S08 fight and HP (6.40–16.00 s).
 *
 * Layers:
 *   S04v  6.40–16.00  (stateful, 3D) the worlds and the one 3D vape that lives through the whole section: the mist studio with its three rings,
 *                     the world flip (12.00–12.25) into the ink fight world with the coral annulus; also the tab bar replica, the name tag and
 *                     the sub line of the studio (6.80–12.20)
 *   S04   6.40–7.75   '나의 vape'
 *   S05   7.75–9.25   '모양.'
 *   S06   9.25–10.75  '맛.'
 *   S07   10.75–12.25 '색깔.' (leaves in the world flip)
 *   S08   12.00–16.00 '이제 얘가 / 내 상대.', '안 피운 날마다 / 한 방.', the HP card
 * S04v and S04 arrive with S03's whip up (6.40–6.64). Hard cut at 16.00: nothing of this file is on screen from then on.
 * No sound here (film/score.js has every cue); the event times below are the board's, on the first frame at or after each.
 */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, FX = window.FX, P = window.PARTS;
  const { clamp, lerp } = L, E = L.E, TAU = Math.PI * 2;

  /* ---------- the time line (film seconds) ---------- */
  const WHIP0 = 6.40, WHIP1 = 6.64;                       // S03 → S04 whip up: this side comes up from below
  const T_INTRO = 6.62;
  const SHAPES = [[7.75, 'dpen'], [8.00, 'pod'], [8.25, 'boxmod'], [8.50, 'tube'], [8.75, 'podmod']];
  const FRUITS = [[9.25, 'strawberry', '#F0506E'], [9.50, 'mango', '#FFB52E'], [9.75, 'grape', '#8E5BD0'], [10.00, 'blueberry', '#5561D6'], [10.25, 'mint', '#7ED8BE']];
  const COLOURS = [[10.75, '#E2434B', ''], [11.00, '#F7DA4B', ''], [11.25, '#2D5BD6', ''], [11.50, '#FFB36B', '#E2434B'], [11.75, '#7ED4B6', '']];
  const PUNCH = [[14.00, 0.033, 29, 290], [14.50, 0.2, 24, 240], [15.00, 0.4, 18, 180], [15.50, 0.577, 12, 127]];
  const TAB_MOVES = [[9.25, 0, 1], [10.75, 1, 2], [11.90, 2, 3]];
  const FLIP0 = 12.00, FLIP1 = 12.25;
  const SILVER = '#C3CAD0', MINT = '#7ED4B6', INK = '#0B1F2E';

  /* ---------- the studio and the fight world ---------- */
  const RC = { x: 540, y: 1060 };                          // studio rings: centre, three annuli 80 px wide
  const RINGS = [{ r0: 200, r1: 280, col: '#E4F4F1' }, { r0: 290, r1: 370, col: '#C4E6E0' }, { r0: 390, r1: 470, col: '#D6EEEA' }];  // inner → outer
  const AC = { x: 540, y: 1010 };                          // the fight's coral annulus
  /* the 3D canvas: drawn at the fight's size (1242 × 897), shown at 1 / 1.15 in the studio (1080 × 780 at y 690–1470), at 1 in the fight (y 562–1459, centre 1010) */
  const HW = 1242, HH = 897, STUDIO_S = 1 / 1.15;
  const STUDIO_C = { x: 540, y: 1080 }, FIGHT_C = { x: 540, y: 1010 };     // (studio: 40 px lower than the board's 1040, so the vape never touches the name tag)
  const PAIR_STUDIO = 60, PAIR_FIGHT = 80;                 // with the fruit beside it the vape moves left by this much (film px): the pair's optical middle is the frame's
  const DBOX_BOOST = 1.2;                                  // the camera is framed for the tall shapes; the short disposable box is shown 1.2× in S04

  const look = (o) => Object.assign({ design: 'dbox', color: SILVER, color2: '', accent: '#FFFFFF', pattern: 'none', flavor: 'other', name: 'Puff', dmg: 0 }, o || {});
  function lookAt(t) {
    let design = 'dbox', color = SILVER, color2 = '', dmg = 0;
    for (const [ts, d] of SHAPES) if (t >= ts) design = d;
    for (const [ts, c, c2] of COLOURS) if (t >= ts) { color = c; color2 = c2; }
    for (const [ts, d] of PUNCH) if (t >= ts + 0.05) dmg = d;
    return look({ design, color, color2, flavor: t >= 10.25 ? 'mint' : 'other', dmg });
  }
  const fruitAt = (t) => { let f = null; for (const [ts, id] of FRUITS) if (t >= ts) f = id; return f; };

  /* the whip up: 1920 px below at 6.40, in place at 6.64 */
  const whipY = (t) => 1920 * (1 - FX.whip(t, WHIP0, WHIP1));

  /* the fight's camera: a 14 px shake at each punch (a smooth, quickly damped sway, not a jitter), a push in after the last punch, the suck-in */
  function camAt(t) {
    let dx = 0, dy = 0;
    PUNCH.forEach(([tp], i) => {
      const a = t - tp, u = a / 0.2; if (u < 0 || u >= 1) return;
      const k = 14 * (1 - u) * (1 - u);
      dx += k * Math.sin(TAU * 8.5 * a + 0.9 + i * 1.7); dy += k * 0.75 * Math.sin(TAU * 11 * a + 2.1 + i * 0.8);
    });
    let s = 1;
    if (t >= 15.5) s = t < 15.75 ? lerp(1, 1.04, E.out3((t - 15.5) / 0.25)) : lerp(1.04, 0.98, E.in3((t - 15.75) / 0.25));
    return { dx, dy, s };
  }
  const camCSS = (c) => `translate3d(${c.dx.toFixed(2)}px,${c.dy.toFixed(2)}px,0) scale(${c.s.toFixed(4)})`;

  /* the tint of each studio ring: toward the fruit, then toward the body colour, landing on Mint; 0.12 s crossfades. It mixes toward a light
     version of the colour (55 % white), so the rings stay clean pastels and never go khaki or grey: the colour itself is 14 % (fruit) and 18 %
     (body) of the result, under the board's 20 % and 25 % */
  const pastel = (c) => L.mix(c, '#FFFFFF', 0.55);
  const TINTS = [];
  FRUITS.forEach(([ts, , c]) => TINTS.push([ts, [c, c, c].map(pastel), 0.32]));
  COLOURS.forEach(([ts, c, c2]) => TINTS.push([ts, (c2 ? [c2, L.mix(c, c2, 0.5), c] : [c, c, c]).map(pastel), 0.4]));
  function ringCols(t) {
    let cur = RINGS.map((r) => r.col);
    for (const [ts, targ, k] of TINTS) {
      if (t < ts) break;
      const f = E.inOutSine((t - ts) / 0.12), nxt = RINGS.map((r, i) => L.mix(r.col, targ[i], k));
      cur = cur.map((c, i) => L.mix(c, nxt[i], f));
    }
    return cur;
  }
  /* the rings ripple outward 12 px on each shape swap (inner ring first) */
  function ripple(t, i) {
    let d = 0;
    for (const [ts] of SHAPES) { const u = (t - ts - i * 0.035) / 0.22; if (u > 0 && u < 1) d += 12 * Math.sin(Math.PI * u); }
    return d;
  }
  const pushAt = (t) => 1 + 0.03 * E.inOutSine((t - 6.6) / 1.15);      // the camera push of S04 (it stays at 1.03 afterwards)

  /* a matte tube ring from r0 to r1: like FX.band, but with a rounded (sine) light profile across it, so no bright crest line runs along its
     middle; a slow turning sheen on top */
  const shadeC = (hex, f) => (f >= 0 ? L.mix(hex, '#FFFFFF', f) : L.mix(hex, '#000000', -f));
  function tube(g, cx, cy, r0, r1, col, o = {}) {
    if (r1 <= 0.5 || r1 <= r0) return;
    r0 = Math.max(0, r0);
    const edge = o.edge ?? 0.07, mid = o.mid ?? 0.06, gr = g.createRadialGradient(cx, cy, r0, cx, cy, r1);
    for (let i = 0; i <= 8; i++) { const u = i / 8, k = Math.sin(Math.PI * u); gr.addColorStop(u, shadeC(col, -edge + (edge + mid) * k)); }
    g.save(); g.globalAlpha = o.alpha ?? 1;
    g.beginPath(); g.arc(cx, cy, r1, 0, TAU); if (r0 > 0) g.arc(cx, cy, r0, 0, TAU, true); g.closePath();
    g.fillStyle = gr; g.fill('evenodd');
    if (o.sheen && g.createConicGradient) {
      const cg = g.createConicGradient(o.angle || 0, cx, cy), sh = o.sheen;
      cg.addColorStop(0, `rgba(255,255,255,${sh})`); cg.addColorStop(0.25, 'rgba(0,0,0,0)'); cg.addColorStop(0.5, `rgba(0,0,0,${sh})`); cg.addColorStop(0.75, 'rgba(0,0,0,0)'); cg.addColorStop(1, `rgba(255,255,255,${sh})`);
      g.fillStyle = cg; g.fill('evenodd');
    }
    g.restore();
  }

  /* ---------- styles ---------- */
  const STYLE = `
  .myv-root { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; will-change: transform; }
  .myv-cam { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; transform-origin: 540px 1010px; }
  .myv-ink { position: absolute; inset: 0; background: ${INK}; }
  .myv-cv { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
  .myv-ann { transform-origin: ${AC.x}px ${AC.y}px; }
  .myv-host { position: absolute; left: 0; top: 0; width: ${HW}px; height: ${HH}px; transform-origin: 50% 50%; }
  .myv-host canvas { display: block; }
  .myv-word { position: absolute; left: 0; width: 1080px; text-align: center; white-space: nowrap; line-height: 1; font-weight: 900; letter-spacing: -0.03em; color: ${INK}; will-change: transform, opacity, filter; }
  .myv-word.w { color: #F0F8FA; }
  .myv-tabs { position: absolute; left: 110px; top: 540px; width: 860px; height: 100px; border-radius: 28px; background: rgba(255, 255, 255, 0.55);
    -webkit-backdrop-filter: blur(18px) saturate(1.25); backdrop-filter: blur(18px) saturate(1.25); box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.5); will-change: transform, opacity, filter; }
  .myv-tabrow { position: absolute; inset: 0; display: flex; padding: 11px; gap: 6px; }
  .myv-tab { position: relative; z-index: 1; flex: 1 0 auto; padding: 0 28px; display: flex; align-items: center; justify-content: center; font: 700 38px/1 'Pretendard Variable', sans-serif; letter-spacing: -0.01em; color: #5B6F7D; white-space: nowrap; }
  .myv-ind { position: absolute; left: 0; top: 11px; height: 78px; width: 10px; border-radius: 28px; background: ${INK}; box-shadow: 0 22px 44px -30px rgba(6, 42, 74, 0.7); z-index: 0; }
  .myv-tag { position: absolute; left: 130px; top: 690px; height: 104px; border-radius: 28px; background: rgba(255, 255, 255, 0.9); overflow: hidden; transform-origin: 0 50%;
    box-shadow: 0 2px 0 rgba(6, 42, 74, 0.03), 0 18px 40px -26px rgba(6, 42, 74, 0.45); will-change: transform, opacity, width; }
  .myv-tagt { position: absolute; left: 36px; top: 0; white-space: nowrap; line-height: 1; }
  .myv-tagn { font-weight: 800; font-size: 52px; color: ${INK}; letter-spacing: -0.01em; }
  .myv-tagn .ch { will-change: opacity; }
  .myv-tagf { display: inline-block; margin-left: 20px; font-weight: 600; font-size: 40px; color: #5B6F7D; letter-spacing: -0.01em; will-change: opacity, filter, transform; }
  .myv-sub { position: absolute; left: 0; width: 1080px; text-align: center; white-space: nowrap; line-height: 1; font-weight: 700; font-size: 54px; letter-spacing: -0.02em; color: rgba(11, 31, 46, 0.8); }
  .myv-sub .ch { will-change: transform, opacity, filter; }
  `;
  const style = L.el('style', '', document.head); style.textContent = STYLE;

  /* ---------- small helpers ---------- */
  /* a big word: fully formed on its cut frame, with a 4-frame scale punch 1.08 → 1 */
  function punchWord(el, lt) {
    const s = 1.08 - 0.08 * E.out3(lt / (4 / 30));
    L.css(el, { transform: `scale(${s.toFixed(4)})` });
  }
  /* a fight line's slam: scale 1.15 → 1, blur 8 → 0, 0.18 s easeOutExpo; out: up 40 px with blur */
  function slam(el, t, t0, out0, out1) {
    if (t < t0) { L.css(el, { opacity: '0', transform: 'none', filter: 'none' }); return; }
    const e = E.outExpo((t - t0) / 0.18), o = clamp(0.35 + (t - t0) / 0.07);   // already there (a third) on its beat frame
    let s = 1.15 - 0.15 * e, b = 8 * (1 - e), y = 0, a = o;
    if (out0 != null && t >= out0) { const u = E.in2((t - out0) / (out1 - out0)); y = -40 * u; b += 10 * u; a *= 1 - u; }
    L.css(el, { opacity: a.toFixed(3), transform: `translate3d(0,${y.toFixed(2)}px,0) scale(${s.toFixed(4)})`, filter: b > 0.05 ? `blur(${b.toFixed(2)}px)` : 'none' });
  }
  /* set a line's transform-origin to the middle of its letters (so a scale keeps it optically in place) */
  const originMid = (el, base, size) => L.css(el, { transformOrigin: `50% ${(base - size * 0.36).toFixed(1)}px` });

  /* ================================================================== S04v: the worlds, the 3D vape, the studio UI */
  let v = null, fruitNow = null;
  const W = {};                                             // its elements
  let studioGrad = null;

  function drawStudio(g, t) {
    const p = clamp((t - FLIP0) / (FLIP1 - FLIP0));
    const rush = 1 + 2 * E.in3(p);                              // ×3: the rings rush past the camera
    const hR = p > 0 ? 1320 * (1 - Math.pow(1 - p, 2.2)) : 0;   // the ink world opens from the middle, under the rings (it leads them)
    const A = 1 - E.in2(clamp((p - 0.3) / 0.7));                 // the rings fade as they pass the camera (and leave the light: they darken)
    const fillA = 1 - L.smooth(0.3, 0.62, p), dark = 0.55 * E.in2(p);
    const k = pushAt(t) * rush, rin = (RINGS[0].r0 + ripple(t, 0)) * k, rout = (RINGS[2].r1 + ripple(t, 2)) * k;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920);
    g.fillStyle = studioGrad; g.fillRect(0, 0, 1080, 1920);
    if (hR > 0.5) {                                             // the opening has a soft edge (90 px), so its fast edge blurs smoothly
      const e0 = Math.max(0, hR - 90), hg = g.createRadialGradient(RC.x, RC.y, e0, RC.x, RC.y, hR);
      hg.addColorStop(0, 'rgba(0,0,0,1)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = hg; g.beginPath(); g.arc(RC.x, RC.y, hR, 0, TAU); g.fill(); g.restore();
    }
    if (A <= 0.002) return;
    if (hR > rin) {                                             // the rings are one object: the mist between them goes with them
      g.save(); g.globalAlpha = A * fillA; g.fillStyle = studioGrad; g.beginPath();
      g.arc(RC.x, RC.y, rout, 0, TAU); g.moveTo(RC.x + rin, RC.y); g.arc(RC.x, RC.y, rin, 0, TAU, true); g.fill('evenodd'); g.restore();
    }
    const cols = ringCols(t).map((c) => (dark > 0.001 ? L.mix(c, INK, dark) : c));
    for (let i = RINGS.length - 1; i >= 0; i--) {
      const r = RINGS[i], d = ripple(t, i);
      tube(g, RC.x, RC.y, (r.r0 + d) * k, (r.r1 + d) * k, cols[i], { angle: 0.35 * t * (i % 2 ? -1 : 1) + i * 1.3, sheen: 0.05, edge: 0.07, mid: 0.06, alpha: A });
    }
  }

  /* where the 3D canvas sits: centre, scale (the fruit pair centring, the S04 boost, the push, the flip) */
  function hostPose(t) {
    let s = STUDIO_S * pushAt(t) * (t < SHAPES[0][0] ? DBOX_BOOST : 1);
    const pair = E.out3((t - FRUITS[0][0]) / 0.36);            // the vape makes room as the first fruit pops in
    let cx = STUDIO_C.x - PAIR_STUDIO * pair, cy = STUDIO_C.y;
    const f = E.inOut3((t - FLIP0) / 0.3);                      // the flip: recentred on the coral annulus, ×1.15
    if (f > 0) { s = lerp(s, 1, f); cx = lerp(cx, FIGHT_C.x - PAIR_FIGHT, f); cy = lerp(cy, FIGHT_C.y, f); }
    return { cx, cy, s };
  }

  F.scene({
    id: 'S04v', start: 6.40, end: 16.0, z: 20, stateful: true, uses3d: true,
    blur: [[0, WHIP1 - WHIP0, 8], [FLIP0 - 6.40, FLIP1 - 6.40, 8]],
    build(el) {
      W.root = L.el('div', 'myv-root', el);
      W.ink = L.el('div', 'myv-ink', W.root);                   // the ink world's plain ground stays put (the camera shake and the suck-in never show an edge)
      W.cam = L.el('div', 'myv-cam', W.root);
      W.ann = L.canvas(W.cam, 'myv-cv myv-ann');
      W.studio = L.canvas(W.cam, 'myv-cv');
      W.host = L.el('div', 'myv-host', W.cam);
      W.ui = L.el('div', 'myv-root', W.root);
      /* the tab bar replica (real labels, real order) */
      W.tabs = L.el('div', 'myv-tabs', W.ui);
      W.ind = L.el('i', 'myv-ind', W.tabs);
      const row = L.el('div', 'myv-tabrow', W.tabs);
      W.tab = ['이름·모양', '맛', '색상', '싸우는 방식'].map((s) => { const b = L.el('span', 'myv-tab', row); b.textContent = s; return b; });
      /* the name tag: 'Puff', then '민트' */
      W.tag = L.el('div', 'myv-tag', W.ui);
      W.tagt = L.el('div', 'myv-tagt', W.tag);
      const nm = L.el('span', 'myv-tagn', W.tagt); W.tagL = L.split(nm, 'Puff');
      W.tagF = L.el('span', 'myv-tagf', W.tagt); W.tagF.textContent = '민트';
      /* the sub line and the line it morphs into */
      W.sub0 = L.el('div', 'myv-sub', W.ui); W.sub0L = L.split(W.sub0, '끊을 vape를 캐릭터로 만들어요');
      W.sub1 = L.el('div', 'myv-sub', W.ui); W.sub1L = L.split(W.sub1, '쓰던 그대로 만들어요.');
    },
    layout() {
      const g = W.studio.g;
      studioGrad = g.createLinearGradient(0, 0, 0, 1920); studioGrad.addColorStop(0, '#EEF3F5'); studioGrad.addColorStop(1, '#DCEFEB');
      /* the coral annulus of the fight world: drawn once */
      const a = W.ann.g; a.clearRect(0, 0, 1080, 1920);
      const gr = a.createRadialGradient(AC.x, AC.y, 420, AC.x, AC.y, 520);        // a soft matte tube: dim at both edges, lit in the middle (rounded profile)
      for (let i = 0; i <= 10; i++) { const u = i / 10, k = Math.sin(Math.PI * u); gr.addColorStop(u, `rgba(240,138,110,${(0.05 + 0.25 * Math.pow(k, 1.3)).toFixed(3)})`); }
      a.beginPath(); a.arc(AC.x, AC.y, 520, 0, TAU); a.arc(AC.x, AC.y, 420, 0, TAU, true); a.fillStyle = gr; a.fill('evenodd');
      /* tab boxes, relative to the track */
      W.tabBox = W.tab.map((b) => ({ l: b.offsetLeft, r: b.offsetLeft + b.offsetWidth, w: b.offsetWidth }));
      /* the tag: its width after each typed letter, and with the flavour */
      const t0 = W.tagt.getBoundingClientRect().left;
      W.tagW = [0].concat(W.tagL.map((s) => s.getBoundingClientRect().right - t0)).map((x) => Math.round(36 + x + 36));
      W.tagWF = Math.round(36 + (W.tagF.getBoundingClientRect().right - t0) + 38);
      L.toBaseline(W.tagt, 742 - 690 + 19);                  // 'Puff' sits optically in the middle of the 104 px tag (cap height ≈ 0.72 em)
      /* the sub line: baseline 1520; where each letter is, for the morph */
      L.toBaseline(W.sub0, 1520); L.toBaseline(W.sub1, 1520);
      const x0 = (s) => s.getBoundingClientRect().left;
      W.sub0X = W.sub0L.map(x0); W.sub1X = W.sub1L.map(x0);
      /* the shared 만들어요: the last four letters of the old line, letters 7–10 of the new one */
      const n0 = W.sub0L.length;
      W.shared = [[n0 - 4, 7], [n0 - 3, 8], [n0 - 2, 9], [n0 - 1, 10]];
      W.sharedOld = new Set(W.shared.map((p) => p[0])); W.sharedNew = new Set(W.shared.map((p) => p[1]));
    },
    async enter() {
      if (v) return;
      v = P.vape(W.host, { tint: '#36D9C6', film: { ring: 0.1, flash: 0.3, fruitPop: 0.2 } });
      /* framed once for the tall shapes (podmod), then the camera stays: no re-framing breath while shapes and fruits change */
      await v.mount(look({ design: 'podmod' }));
      v.lockFit(true);
      await v.look(look({ design: 'dbox' }));
      window.MYV = { v, W };
    },
    frame(lt, t) {
      /* ---- the 3D vape's events (each on the first frame at or after its time) ---- */
      if (v) {
        if (F.once('myv-intro', t >= T_INTRO)) v.intro();
        v.look(lookAt(t));                                         // changes only on the board's beats (shape, flavour, colour, cracks)
        const fr = fruitAt(t); if (fr && fr !== fruitNow) { fruitNow = fr; v.fruit(fr); }
        if (F.once('myv-spin', t >= 11.75)) { v.fx({ ring: 0 }); v.trick('spin'); }   // no floor ring under the spin: it would run on into the fight
        if (F.once('myv-fightfx', t >= 12.6)) v.fx({ ring: 0.1, flash: 0.1 });    // after the spin's own floor ring has gone
        PUNCH.forEach(([tp], i) => { if (F.once('myv-hit' + i, t >= tp)) v.hit(); });
      }
      /* ---- arrival, camera ---- */
      L.css(W.root, { transform: `translate3d(0,${whipY(t).toFixed(2)}px,0)`, filter: FX.whipBlur('s04v', t, WHIP0, WHIP1, 1920, 'y') });
      L.css(W.cam, { transform: t >= FLIP0 ? camCSS(camAt(t)) : 'none' });
      /* ---- the worlds ---- */
      const studioOn = t < FLIP1;
      L.css(W.studio.el, { display: studioOn ? '' : 'none' });
      if (studioOn) drawStudio(W.studio.g, t);
      const fa = E.out3((t - FLIP0) / 0.4);
      L.css(W.ann.el, { transform: `scale(${(0.86 + 0.14 * fa).toFixed(4)})`, display: t >= FLIP0 ? '' : 'none' });
      /* ---- the 3D canvas ---- */
      const hp = hostPose(t);
      L.css(W.host, { transform: `translate3d(${(hp.cx - HW / 2).toFixed(2)}px,${(hp.cy - HH / 2).toFixed(2)}px,0) scale(${hp.s.toFixed(4)})`, visibility: t >= T_INTRO ? 'visible' : 'hidden' });
      /* ---- the studio UI: tab bar (6.80), tag (7.00), sub line (6.60); all fly off upward in the flip ---- */
      const off = E.in3((t - FLIP0) / 0.2), offY = -430 * off, offO = 1 - clamp((t - FLIP0 - 0.03) / 0.17), offB = 10 * off;
      const uiOn = t < FLIP0 + 0.2;
      L.css(W.ui, { display: uiOn ? '' : 'none' });
      if (!uiOn) return;
      // tab bar
      {
        const k = E.out3((t - 6.80) / 0.3);
        L.css(W.tabs, { opacity: (k * offO).toFixed(3), transform: `translate3d(0,${(30 * (1 - k) + offY).toFixed(2)}px,0)`, filter: offB > 0.05 ? `blur(${offB.toFixed(2)}px)` : 'none' });
        let lx, rx;
        // the highlight: the leading edge travels first, the trailing edge 0.08 s later (0.25 s easeInOutCubic each)
        const B = W.tabBox; lx = B[0].l; rx = B[0].r;
        for (const [tm, from, to] of TAB_MOVES) {
          if (t < tm) break;
          const right = to > from, lead = E.inOut3((t - tm) / 0.25), trail = E.inOut3((t - tm - 0.08) / 0.25);
          const fl = right ? trail : lead, fr = right ? lead : trail;
          lx = lerp(B[from].l, B[to].l, fl); rx = lerp(B[from].r, B[to].r, fr);
        }
        L.css(W.ind, { transform: `translate3d(${lx.toFixed(2)}px,0,0)`, width: (rx - lx).toFixed(2) + 'px' });
        W.tab.forEach((b, i) => {
          const bx = B[i], ov = clamp((Math.min(rx, bx.r) - Math.max(lx, bx.l)) / bx.w);
          L.css(b, { color: L.mix('#5B6F7D', '#F0F8FA', ov) });
        });
      }
      // name tag: types 'Puff' (one letter every 0.075 s from 7.00), then '민트' comes in beside it (10.25)
      {
        const typed = [7.00, 7.075, 7.15, 7.225];
        let w = W.tagW[1];
        typed.forEach((tk, i) => { if (i > 0) w += (W.tagW[i + 1] - W.tagW[i]) * E.out3((t - tk) / 0.09); });
        const fk = E.out3((t - 10.25) / 0.25); w += (W.tagWF - W.tagW[4]) * fk;
        const k = E.out3((t - 7.0) / 0.14);                          // the tag pops up with its first letter
        L.css(W.tag, { width: w.toFixed(2) + 'px', opacity: ((t >= 7.0 ? 1 : 0) * offO).toFixed(3), transform: `translate3d(0,${offY.toFixed(2)}px,0) scale(${(0.93 + 0.07 * k).toFixed(4)})`, filter: offB > 0.05 ? `blur(${offB.toFixed(2)}px)` : 'none' });
        W.tagL.forEach((s, i) => L.css(s, { opacity: t >= typed[i] ? '1' : '0' }));
        const fb = 8 * (1 - fk);
        L.css(W.tagF, { opacity: fk.toFixed(3), filter: fb > 0.05 ? `blur(${fb.toFixed(2)}px)` : 'none', transform: `translate3d(${(-10 * (1 - fk)).toFixed(2)}px,0,0)` });
      }
      // the sub line: rises in at 6.60; at 9.90 the app's text morph: 만들어요 slides to its new place, the rest blurs out, the new letters blur in
      {
        const k = E.out3((t - 6.60) / 0.3), TM = 9.90;
        const base = { o: k * offO, y: 20 * (1 - k) + offY, b: offB };
        const put = (s, x, y, o, b) => L.css(s, { opacity: clamp(o).toFixed(3), transform: `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`, filter: b > 0.05 ? `blur(${b.toFixed(2)}px)` : 'none' });
        if (t < TM) {
          L.css(W.sub1, { display: 'none' }); L.css(W.sub0, { display: '' });
          W.sub0L.forEach((s) => put(s, 0, base.y, base.o, base.b));
        } else {
          L.css(W.sub1, { display: '' });
          const gone = E.out2((t - TM) / 0.24), goneOn = gone < 1;
          L.css(W.sub0, { display: goneOn ? '' : 'none' });
          if (goneOn) W.sub0L.forEach((s, i) => { if (W.sharedOld.has(i)) put(s, 0, 0, 0, 0); else put(s, 0, base.y - 10 * gone, base.o * (1 - gone), base.b + 10 * gone); });
          const slide = E.app((t - TM) / 0.44);
          let kk = 0;
          W.sub1L.forEach((s, j) => {
            if (W.sharedNew.has(j)) {
              const i = W.shared.find((p) => p[1] === j)[0], dx = (W.sub0X[i] - W.sub1X[j]) * (1 - slide);
              put(s, dx, base.y, base.o, base.b);
            } else {
              const u = E.app((t - TM - 0.06 - kk++ * 0.018) / 0.3);
              put(s, 0, base.y + 10 * (1 - u), base.o * u, base.b + 10 * (1 - u));
            }
          });
        }
      }
    },
    exit() { if (v) { v.destroy(); v = null; } },
  });

  /* ================================================================== S04: '나의 vape' */
  const T4 = {};
  F.scene({
    id: 'S04', start: 6.40, end: 7.75, z: 30,
    build(el) { T4.root = L.el('div', 'myv-root', el); T4.w = L.el('div', 'myv-word', T4.root); T4.w.style.fontSize = '190px'; T4.l = L.split(T4.w, '나의 vape'); },
    layout() { L.toBaseline(T4.w, 470); },
    frame(lt, t) {
      L.css(T4.root, { transform: `translate3d(0,${whipY(t).toFixed(2)}px,0)`, filter: FX.whipBlur('s04', t, WHIP0, WHIP1, 1920, 'y') });
      L.anim(T4.l, t - 6.55, { at: 0, stagger: 0.025, dur: 0.3, ease: 'outExpo', from: { y: 40, o: 0 } });
    },
  });

  /* ================================================================== S05 · S06 · S07: the big words */
  function bigWord(id, start, end, text, o = {}) {
    const S = {};
    F.scene({
      id, start, end, z: 30,
      build(el) { S.root = L.el('div', 'myv-root', el); S.w = L.el('div', 'myv-word', S.root); S.w.style.fontSize = '220px'; S.w.textContent = text; },
      layout() { const b = L.toBaseline(S.w, 480); originMid(S.w, b, 220); },
      frame(lt, t) {
        punchWord(S.w, lt);
        if (o.flip && t >= FLIP0) {                                       // leaves with the world flip: rushes past the camera with the rings
          const p = clamp((t - FLIP0) / (FLIP1 - FLIP0)), u = E.in3(p), s = 1 + 0.9 * u, b = 14 * E.in2(p);
          L.css(S.w, { transform: `scale(${s.toFixed(4)})`, opacity: (1 - E.in2(clamp(p / 0.8))).toFixed(3), filter: b > 0.05 ? `blur(${b.toFixed(2)}px)` : 'none' });
        } else L.css(S.w, { opacity: '1', filter: 'none' });
      },
    });
  }
  bigWord('S05', 7.75, 9.25, '모양.');
  bigWord('S06', 9.25, 10.75, '맛.');
  bigWord('S07', 10.75, 12.25, '색깔.', { flip: true });

  /* ================================================================== S08: the fight */
  const T8 = {};
  F.scene({
    id: 'S08', start: 12.0, end: 16.0, z: 30,
    build(el) {
      T8.root = L.el('div', 'myv-cam', el);
      const line = (txt) => { const d = L.el('div', 'myv-word w', T8.root); d.style.fontSize = '140px'; d.textContent = txt; return d; };
      T8.a1 = line('이제 얘가'); T8.a2 = line('내 상대.');
      T8.b1 = line('안 피운 날마다'); T8.b2 = line('한 방.');
      T8.card = P.hpCard(T8.root);
    },
    layout() {
      [[T8.a1, 400], [T8.a2, 560], [T8.b1, 400], [T8.b2, 560]].forEach(([el, y]) => { const b = L.toBaseline(el, y); originMid(el, b, 140); });
      T8.card.layout();
    },
    frame(lt, t) {
      L.css(T8.root, { transform: camCSS(camAt(t)) });
      slam(T8.a1, t, 12.05, 13.82, 13.90);
      slam(T8.a2, t, 12.20, 13.82, 13.90);
      slam(T8.b1, t, 13.90);
      slam(T8.b2, t, 14.00);
      /* the HP card: in at 12.35 (D-30, 300 / 300); at each punch the D-count and HP roll over 0.3 s (easeOutCubic) */
      const k = E.out3((t - 12.35) / 0.3);
      L.css(T8.card.el, { opacity: k.toFixed(3), transform: `translate3d(0,${(40 * (1 - k)).toFixed(2)}px,0)` });
      let d = 30, hp = 300;
      for (const [tp, , dd, hh] of PUNCH) { if (t < tp) break; const u = E.out3((t - tp) / 0.3); d = lerp(d, dd, u); hp = lerp(hp, hh, u); }
      T8.card.set({ d, hp });
    },
  });
})();
