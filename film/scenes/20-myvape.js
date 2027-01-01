/* BREATH film — S04–S08, My Vape (6.40–20.00 s): design your own vape, then quit with that character.
 *
 * One blank vape stands in the middle and never leaves the frame. Everything the app offers arrives around it, and every choice stays on it:
 *   S04   6.40   나의 vape: a blank silver vape with an empty tank
 *   S05   8.00   모양.   all 7 types, by name
 *   S06  10.00   맛.     all 54 flavours; the tank tries some and keeps grape
 *   S07  12.00   색깔.   all 56 colours and 24 two-tones; the body tries some and keeps Pink Haze
 *   S07p 13.00   무늬.   all 17 patterns, each on a finished vape; ours (plain) is the one in the middle
 *   S07b 14.00   내 vape 완성.   the finished character alone, its name typed under it
 *   S08  16.00   내가 만든 캐릭터로 / 전담을 끊어요. — the same character is the opponent: HP, days left, four punches. Hard cut at 20.00
 *
 * Layers: S04v (stateful, 3D) is the worlds, the wall (all stills, tiles and type names on one canvas), the live vape and its name tag; the others are
 * the words in front of it.
 * The live vape is the camera: pose(t) = { s, cx, fy } says how large it is, where its middle and its feet are; every set of things was laid out round
 * one such pose and hangs on it, so when the vape grows the others slide out past the edges, and when it shrinks they come in.
 * The stills (film/shots/wall/, not in git) are made by tools/wall.py from the same 3D vape and the app's own 3D fruit.
 * No sound here (film/score.js has every cue). Times are film seconds; an event happens on the first frame at or after its time.
 */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, FX = window.FX, P = window.PARTS, A = window.BREATH.vapeArt;
  const { clamp, lerp } = L, E = L.E, TAU = Math.PI * 2;
  const f = (n) => n / 30 - 1e-6;                            // the time of a frame (a hair before it, so "t >= f(n)" holds on frame n)

  /* ---------- the time line ---------- */
  const WHIP0 = 6.40, WHIP1 = 6.64;                          // S03 → S04 whip up: this side comes up from below
  const T_INTRO = 6.62;
  const OUT1 = f(232), TYPES = 8, IN1 = 9.5, FLAV = 10, GRAPE = 11.5, COLS = 12, HAZE = 12.75, OUT2 = f(387), PATS = 13, FLY = f(413), LAND = f(420);
  const FLIP0 = 16.0, FLIP1 = 16.25, CUT = 20.0;
  const PUNCH = [[18.0, 0.033, 29, 290], [18.5, 0.2, 24, 240], [19.0, 0.4, 18, 180], [19.5, 0.577, 12, 127]];   // [time, cracks, days left, HP]
  const INK = '#0B1F2E', INK80 = 'rgba(11,31,46,0.8)';

  /* ---------- what the live vape wears ---------- */
  const BLANK = { name: 'Puff', design: 'boxmod', color: '#C3CAD0', color2: '', accent: '#FFFFFF', pattern: 'none', flavor: 'other', ice: false, dmg: 0 };
  const TRIES = [[10.25, 'strawberry', 0.17], [10.5, 'blueberry', 0.33], [10.75, 'mango', 0.5], [11.0, 'dragon-fruit', 0.67], [11.25, 'cherry', 0.83], [GRAPE, 'grape', 1]];
  const BODIES = [[12.125, '#FF7A66', ''], [12.25, '#F0489B', ''], [12.375, '#2BC9C0', ''], [12.5, '#F7DA4B', ''], [12.625, '#6FF2C5', '#7A5CF2']];   // Coral, Hot Pink, Turquoise, Sunny, Aurora
  function lookAt(t) {
    if (t >= HAZE) { let dmg = 0; for (const [tp, d] of PUNCH) if (t >= tp + 0.05) dmg = d; return Object.assign({}, P.HERO, { dmg }); }
    const k = Object.assign({}, BLANK);
    for (const [ts, id] of TRIES) if (t >= ts) k.flavor = id;
    for (const [ts, c, c2] of BODIES) if (t >= ts) { k.color = c; k.color2 = c2; }
    return k;
  }
  /* how full the tank is, 0‥1: one sixth more with every flavour it tries */
  function levelAt(t) { let v = 0.02; for (const [ts, , to] of TRIES) { if (t < ts) break; v = lerp(v, to, E.out3((t - ts) / 0.18)); } return v; }

  /* ---------- the camera: how large the live vape is, the x of its middle, the y of its feet ---------- */
  const AXIS = 792, FEET = 999, HW = 1600, HH = 1155;         // the live 3D canvas: its size, the vape's middle and feet in it
  const RC = { x: 540, y: 1130 };                             // the middle of the rings; the slow pushes go toward it
  const push = (p, k) => ({ s: p.s * k, cx: RC.x + (p.cx - RC.x) * k, fy: RC.y + (p.fy - RC.y) * k });
  const mixPose = (a, b, u) => ({ s: lerp(a.s, b.s, u), cx: lerp(a.cx, b.cx, u), fy: lerp(a.fy, b.fy, u) });
  const NEAR = { s: 0.852, cx: 540, fy: 1500 }, WIDE = { s: 0.44, cx: 540, fy: 1285 }, MID = { s: 0.6864, cx: 540, fy: 1360 }, FAR = { s: 0.298, cx: 540, fy: 1255 };
  const HOLD = { s: 1, cx: 369, fy: 1610 }, FIGHT = { s: 0.8, cx: 403, fy: 1360 };
  const pushA = (t) => 1 + 0.03 * E.inOutSine((t - 6.6) / (OUT1 - 6.6)), pushB = (t) => 1 + 0.03 * E.inOutSine((t - 14.3) / 1.45);
  const near = (s) => ({ s, cx: 540 - 171 * (s - 0.298) / 0.702, fy: 1255 + 355 * (s - 0.298) / 0.702 });   // on the way from FAR to HOLD
  function pose(t) {
    if (t < OUT1) return push(NEAR, pushA(t));
    if (t < IN1) return mixPose(push(NEAR, 1.03), WIDE, E.inOut3((t - OUT1) / (TYPES - OUT1)));
    if (t < OUT2) return mixPose(WIDE, MID, E.out4((t - IN1) / (8 / 30)));
    if (t < FLY) return mixPose(MID, FAR, E.inOut3((t - OUT2) / (7 / 30)));
    if (t < LAND) { const u = clamp((t - FLY) / (LAND - FLY)); return near(0.298 * Math.pow(1.03 / 0.298, u * u)); }      // the flight: it ends at full speed, on the beat
    if (t < FLIP0) return push(near(lerp(1.03, 1, E.out3((t - LAND) / (4 / 30)))), pushB(t));
    return mixPose(push(HOLD, 1.03), FIGHT, E.inOut3((t - FLIP0) / 0.3));
  }
  /* the fight's camera: a 14 px sway at each punch, a push in after the last one, the suck-in */
  function camAt(t) {
    let dx = 0, dy = 0;
    PUNCH.forEach(([tp], i) => {
      const a = t - tp, u = a / 0.2; if (u < 0 || u >= 1) return;
      const k = 14 * (1 - u) * (1 - u);
      dx += k * Math.sin(TAU * 8.5 * a + 0.9 + i * 1.7); dy += k * 0.75 * Math.sin(TAU * 11 * a + 2.1 + i * 0.8);
    });
    let s = 1;
    if (t >= 19.5) s = t < 19.75 ? lerp(1, 1.04, E.out3((t - 19.5) / 0.25)) : lerp(1.04, 0.98, E.in3((t - 19.75) / 0.25));
    return { dx, dy, s };
  }
  const camCSS = (c) => `translate3d(${c.dx.toFixed(2)}px,${c.dy.toFixed(2)}px,0) scale(${c.s.toFixed(4)})`;
  const whipY = (t) => 1920 * (1 - FX.whip(t, WHIP0, WHIP1));

  /* ================================================================== the wall: everything the app offers, laid out round the live vape
     step: when an item steps forward from "waiting" (pale, 86 %) to full; a set is laid out for one camera pose */
  const NAMES = { dbox: ['일회용 박스형', 'Disposable (Box)'], dpen: ['일회용 펜형', 'Disposable (Pen)'], pod: ['팟 시스템', 'Pod System'], podmod: ['팟 모드 (스크린형)', 'Pod Mod (Screen)'],
    boxmod: ['박스 모드 + 탱크', 'Box Mod + Tank'], pen: ['베이프 펜 키트', 'Vape Pen Kit'], tube: ['튜브 모드', 'Tube Mod'] };
  const nameOf = (id) => F.tr(NAMES[id][0], NAMES[id][1]);
  const TYPE = [['dbox', 380, 832], ['dpen', 700, 832], ['pod', 220, 1285], ['podmod', 860, 1285], ['pen', 380, 1738], ['tube', 700, 1738]]
    .map(([id, x, y], i) => ({ id, x, y, img: 'type_' + id, step: TYPES + i * 0.125 }));
  const T_BOX = TYPES + 0.75;                                 // the seventh type is the live one

  /* 54 flavours, the app's groups one after another; 6 columns × 11 rows, with room for the vape in rows 2–7 */
  const order = [].concat(...['berry', 'citrus', 'melon', 'tropical', 'orchard', 'mix', 'classic'].map((g) => A.FLAVORS.filter((x) => x.g === g).map((x) => x.id)));
  { const a = order.indexOf('mandarin'), b = order.indexOf('citrus'); order[a] = 'citrus'; order[b] = 'mandarin'; }      // (the app draws citrus as a lemon too: not under the other lemon)
  const FRUIT = [];
  for (let r = 0; r < 11; r++) { let n = 0; for (let c = 0; c < 6; c++) { if (r >= 2 && r <= 7 && c >= 2 && c <= 3) continue; const id = order[FRUIT.length]; FRUIT.push({ id, x: 140 + 160 * c, y: 512 + 124 * r, img: 'fruit_' + id, step: FLAV + 0.125 * r + 0.012 * n++ }); } }

  /* 56 colours in 7 full rows, 24 two-tones beside the vape from the bottom up; 8 columns × 13 rows */
  const TILE = [], GX = (c) => 120 + 120 * c, GY = (r) => 502.3 + 104.6 * r;
  [0, 1, 2, 9, 10, 11, 12].forEach((r, i) => { for (let c = 0; c < 8; c++) { const o = A.PALETTE[i * 8 + c]; TILE.push({ x: GX(c), y: GY(r), a: o.hex, b: o.hex, step: COLS + i * (2 / 30) + 0.006 * c }); } });
  [8, 7, 6, 5, 4, 3].forEach((r, i) => [0, 1, 6, 7].forEach((c, j) => { const o = A.GRADIENTS[i * 4 + j]; TILE.push({ x: GX(c), y: GY(r), a: o.hex, b: o.hex2, pick: o.hex === P.HERO.color && o.hex2 === P.HERO.color2, step: 12.467 + i / 30 + 0.006 * j }); }));

  /* 17 patterns in rows of 3, 4, 3, 4, 3; ours is the live one in the exact middle */
  const PAT = [];
  [['stripes', 'dots', 'checks'], ['zigzag', 'brushed', 'carbon', 'camo'], ['hearts', null, 'stars'], ['waves', 'grid', 'plaid', 'terrazzo'], ['marble', 'holo', 'clear']]
    .forEach((row, r) => row.forEach((id, i) => { if (id) PAT.push({ id, x: 540 + 240 * (i - (row.length - 1) / 2), y: 711 + 272 * r, img: 'pat_' + id, step: 13.067 + r * (2 / 30) + 0.016 * i }); }));
  const counts = [TYPE.length + 1, FRUIT.length, TILE.length, PAT.length + 1].join(' '), all = [A.DESIGNS.length, A.FLAVORS.length, A.PALETTE.length + A.GRADIENTS.length, A.PATTERNS.length].join(' ');
  if (counts !== all) console.error('[film] the My Vape wall shows ' + counts + ', the app has ' + all);

  const IMG = {};                                             // the stills, and where each vape stands in its own
  let META = {};
  const fadeIn = (t, a, b) => clamp((t - a) / (b - a));
  /* an item's own state: waiting, then one step forward */
  const stepA = (t, ts, d = 0.2) => 0.4 + 0.6 * E.out3((t - ts) / d), stepS = (t, ts) => 0.86 + 0.14 * E.outBack((t - ts) / 0.2, 1.3), stepT = (t, ts) => 0.86 + 0.14 * E.out3((t - ts) / 0.16);
  /* a still vape with its feet at (x, y), the live vape's scale s, and its own scale k about its middle */
  function still(g, it, x, y, s, k) {
    const m = META[it.img], q = (s / m.q) * k, mid = (m.ay * s) / m.q / 2;
    g.drawImage(IMG[it.img], x - m.ax * q, y - mid + mid * k - m.ay * q, m.w * q, m.h * q);
  }
  function label(g, text, x, y, size, a) { g.globalAlpha = a; g.fillStyle = INK80; g.font = `700 ${size.toFixed(2)}px "Pretendard Variable"`; g.fillText(text, x, y); }
  function tile(g, it, x, y, k, shadow) {
    g.save(); g.translate(x, y); g.scale(k, k);
    const gr = g.createLinearGradient(0, -45, 0, 45); gr.addColorStop(0, it.a); gr.addColorStop(1, it.b);
    g.beginPath(); g.roundRect(-52, -45, 104, 90, 20); g.fillStyle = gr;
    if (shadow) { g.shadowColor = `rgba(6,42,74,${(0.35 * shadow).toFixed(3)})`; g.shadowBlur = 30 * shadow; g.shadowOffsetY = 14 * shadow; }
    g.fill(); g.shadowColor = 'transparent'; g.beginPath(); g.roundRect(-51.25, -44.25, 102.5, 88.5, 19.25); g.lineWidth = 1.5; g.strokeStyle = 'rgba(11,31,46,0.07)'; g.stroke(); g.restore();
  }
  const SIZE = F.tr(36, 33);                                  // the type names

  function drawWall(g, t) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, 1080, 1920); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.textAlign = 'center';
    const p = pose(t), at = (it, o) => { const k = p.s / o.s; return [p.cx + (it.x - o.cx) * k, p.fy + (it.y - o.fy) * k, k]; };
    if (t >= 7.8 && t < f(290)) {                                 // the types
      const a = fadeIn(t, 7.8, 7.967) * (1 - fadeIn(t, IN1, f(290)));
      for (const it of TYPE) {
        const [x, y, k] = at(it, WIDE); g.globalAlpha = a * stepA(t, it.step); still(g, it, x, y, p.s, stepS(t, it.step));
        label(g, nameOf(it.id), x, y + 53 * k, SIZE * k, a * clamp((t - it.step) / 0.12 + 0.25) * (t >= it.step ? 1 : 0));
      }
    }
    if (t >= 9.9 && t < 12) {                                     // the flavours
      const a = fadeIn(t, 9.9, 10), dim = 1 - 0.45 * E.out3((t - GRAPE) / 0.12), rest = FRUIT.filter((it) => it.id !== 'grape').concat(FRUIT.filter((it) => it.id === 'grape'));
      for (const it of rest) {
        const ours = it.id === 'grape', go = E.in2((t - (ours ? 11.9 : 11.867)) / 0.1); if (go >= 1) continue;
        let k = stepS(t, it.step) * (1 - 0.1 * go), al = a * stepA(t, it.step) * (ours ? 1 : dim) * (1 - go);
        for (const [ts, id] of TRIES) if (id === it.id && !ours) { const u = t - ts; k *= 1 + 0.22 * (u < 0 ? 0 : u < 0.07 ? E.out2(u / 0.07) : 1 - E.inOutSine((u - 0.07) / 0.18)); }
        if (ours) k *= 1 + 0.4 * (t < GRAPE ? 0 : E.outBack((t - GRAPE) / 0.16, 1.3));
        const [x, y, z] = at(it, MID), w = 146 * k * z; g.globalAlpha = al; g.drawImage(IMG[it.img], x - w / 2, y - w / 2, w, w);
      }
    }
    if (t >= 11.933 && t < 13.01) {                               // the colours
      const a = fadeIn(t, 11.933, 12) * (1 - fadeIn(t, OUT2, 13)); let last = null;
      for (const it of TILE) { if (it.pick) { last = it; continue; } const [x, y, z] = at(it, MID); g.globalAlpha = a * stepA(t, it.step, 0.16); tile(g, it, x, y, z * stepT(t, it.step)); }
      const [x, y, z] = at(last, MID), up = t < HAZE ? 0 : E.outBack((t - HAZE) / 0.14, 1.3); g.globalAlpha = a * stepA(t, last.step, 0.16); tile(g, last, x, y, z * stepT(t, last.step) * (1 + 0.3 * up), clamp(up));
    }
    if (t >= 12.967 && t < f(419) + 0.02) {                       // the patterns
      const a = fadeIn(t, 12.967, 13.067) * (1 - fadeIn(t, 13.833, 13.967));
      if (a > 0) for (const it of PAT) { const [x, y] = at(it, FAR); g.globalAlpha = a * stepA(t, it.step); still(g, it, x, y, p.s, stepS(t, it.step)); }
    }
    g.globalAlpha = 1;
  }
  /* how far the outermost things travel between two pictures of one frame (the motion blur takes several): smeared over that, so no stepped copies show */
  const smear = (t) => { const d = 1 / 240, k = Math.max(1, F.i >= 0 ? F.subsAt(F.i) : 1), v = Math.abs(Math.log(pose(t + d).s / pose(t - d).s)) / (2 * d); return k > 1 ? (0.3 * 700 * v) / 60 / k : 0; };
  const wallBlur = (t) => smear(t) + (t < IN1 || t >= LAND ? 0 : t < f(290) ? 10 * E.in2((t - IN1) / (f(290) - IN1)) : t >= FLY ? 12 * E.in2((t - FLY) / 0.2) : 0);

  /* ================================================================== the worlds: the mist studio with its rings, the flip into the ink fight world */
  const RINGS = [[210, 294], [304.5, 388.5], [409.5, 493.5]];   // inner → outer
  const SEA = ['#E4F4F1', '#C4E6E0', '#D6EEEA'], HAZES = ['#F6E4F1', '#E3CDF0', '#EBDDF3'];
  const AC = { x: 540, y: 1010 };                               // the fight's coral annulus
  /* a matte ring with a rounded light profile across it and a slow turning sheen */
  const shadeC = (hex, k) => (k >= 0 ? L.mix(hex, '#FFFFFF', k) : L.mix(hex, '#000000', -k));
  function tube(g, cx, cy, r0, r1, col, o = {}) {
    if (r1 <= 0.5 || r1 <= r0) return;
    r0 = Math.max(0, r0);
    const gr = g.createRadialGradient(cx, cy, r0, cx, cy, r1);
    for (let i = 0; i <= 8; i++) { const u = i / 8; gr.addColorStop(u, shadeC(col, -0.07 + 0.13 * Math.sin(Math.PI * u))); }
    g.save(); g.globalAlpha = o.alpha ?? 1;
    g.beginPath(); g.arc(cx, cy, r1, 0, TAU); if (r0 > 0) g.arc(cx, cy, r0, 0, TAU, true); g.closePath(); g.fillStyle = gr; g.fill('evenodd');
    const cg = g.createConicGradient(o.angle || 0, cx, cy), sh = 0.05;
    cg.addColorStop(0, `rgba(255,255,255,${sh})`); cg.addColorStop(0.25, 'rgba(0,0,0,0)'); cg.addColorStop(0.5, `rgba(0,0,0,${sh})`); cg.addColorStop(0.75, 'rgba(0,0,0,0)'); cg.addColorStop(1, `rgba(255,255,255,${sh})`);
    g.fillStyle = cg; g.fill('evenodd'); g.restore();
  }
  let mist = null;
  function drawStudio(g, t) {
    const p = clamp((t - FLIP0) / (FLIP1 - FLIP0));
    const hR = p > 0 ? 1390 * (1 - Math.pow(1 - p, 2.2)) : 0;     // the ink world opens from the middle, under the rings (it leads them)
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, 1080, 1920); g.fillStyle = mist; g.fillRect(0, 0, 1080, 1920);
    if (hR > 0.5) {                                               // its edge is soft (90 px), so at this speed it blurs smoothly
      const e0 = Math.max(0, hR - 90), hg = g.createRadialGradient(RC.x, RC.y, e0, RC.x, RC.y, hR); hg.addColorStop(0, 'rgba(0,0,0,1)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = hg; g.beginPath(); g.arc(RC.x, RC.y, hR, 0, TAU); g.fill(); g.restore();
    }
    const ring = (i, x, y, k, col, alpha) => tube(g, x, y, RINGS[i][0] * k, RINGS[i][1] * k, col, { angle: 0.35 * t * (i % 2 ? -1 : 1) + i * 1.3, alpha });
    if (t < 7.933) {                                              // the title's rings hang on the camera like everything else
      const q = pose(t), k = q.s / NEAR.s, a = 1 - fadeIn(t, OUT1, 7.933);
      for (let i = 2; i >= 0; i--) ring(i, q.cx, q.fy + (RC.y - NEAR.fy) * k, k, SEA[i], a);
    } else if (t >= LAND) {                                       // the landing's rings: they open behind the vape on the beat, then stand still
      const open = E.out4((t - LAND) / 0.3), rush = 1 + 2 * E.in3(p), k = (0.8 + 0.2 * open) * pushB(Math.min(t, FLIP0)) * rush;
      const alpha = (0.5 + 0.5 * open) * (1 - E.in2(clamp((p - 0.3) / 0.7))), fill = 1 - L.smooth(0.3, 0.62, p), dark = 0.55 * E.in2(p);
      if (alpha <= 0.002) return;
      const rin = RINGS[0][0] * k, rout = RINGS[2][1] * k;
      if (hR > rin) { g.save(); g.globalAlpha = alpha * fill; g.fillStyle = mist; g.beginPath(); g.arc(RC.x, RC.y, rout, 0, TAU); g.moveTo(RC.x + rin, RC.y); g.arc(RC.x, RC.y, rin, 0, TAU, true); g.fill('evenodd'); g.restore(); }   // the mist between the rings goes with them
      for (let i = 2; i >= 0; i--) ring(i, RC.x, RC.y, k, dark > 0.001 ? L.mix(HAZES[i], INK, dark) : HAZES[i], alpha);
    }
  }

  /* ---------- styles ---------- */
  const style = L.el('style', '', document.head); style.textContent = `
  .myv-root { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; will-change: transform; }
  .myv-cam { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; transform-origin: 540px 1010px; }
  .myv-ink { position: absolute; inset: 0; background: ${INK}; }
  .myv-cv { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
  .myv-ann { transform-origin: ${AC.x}px ${AC.y}px; }
  .myv-host { position: absolute; left: 0; top: 0; width: ${HW}px; height: ${HH}px; visibility: hidden; }
  .myv-host canvas { display: block; }
  .myv-word { position: absolute; left: 0; width: 1080px; text-align: center; white-space: nowrap; line-height: 1; font-weight: 900; letter-spacing: -0.03em; color: ${INK}; will-change: transform, opacity, filter; }
  .myv-word.w { color: #F0F8FA; }
  .myv-sub { font-weight: 700; letter-spacing: -0.02em; color: ${INK80}; }
  .myv-name { font-weight: 700; letter-spacing: 0; color: ${INK80}; transform-origin: 540px 0; }
  .myv-tag { position: absolute; left: 540px; top: 1692px; height: 120px; border-radius: 28px; background: rgba(255, 255, 255, 0.9); overflow: hidden; will-change: transform, opacity, width; }
  .myv-tagt { position: absolute; left: 44px; top: 0; white-space: nowrap; line-height: 1; }
  .myv-tagn { font-weight: 800; font-size: 64px; color: ${INK}; letter-spacing: -0.01em; }
  .myv-tagf { display: inline-block; margin-left: 22px; font-weight: 600; font-size: 46px; color: #5B6F7D; letter-spacing: -0.01em; will-change: opacity, filter, transform; }
  `;
  const blurCSS = (b) => (b > 0.05 ? `blur(${b.toFixed(2)}px)` : 'none');
  /* a line's transform-origin in the middle of its letters, so a scale keeps it where it is */
  const originMid = (el, base, size) => L.css(el, { transformOrigin: `50% ${(base - size * 0.36).toFixed(1)}px` });
  function line(parent, text, size, cls = '') { const d = L.el('div', 'myv-word ' + cls, parent); d.style.fontSize = size + 'px'; d.textContent = text; return d; }
  /* a fight line's slam: scale 1.15 → 1, blur 8 → 0; out: up 40 px with blur */
  function slam(el, t, t0, out0, out1) {
    if (t < t0) { L.css(el, { opacity: '0', transform: 'none', filter: 'none' }); return; }
    const e = E.outExpo((t - t0) / 0.18); let b = 8 * (1 - e), y = 0, a = clamp(0.35 + (t - t0) / 0.07);      // already there (a third) on its beat frame
    if (out0 != null && t >= out0) { const u = E.in2((t - out0) / (out1 - out0)); y = -40 * u; b += 10 * u; a *= 1 - u; }
    L.css(el, { opacity: a.toFixed(3), transform: `translate3d(0,${y.toFixed(2)}px,0) scale(${(1.15 - 0.15 * e).toFixed(4)})`, filter: blurCSS(b) });
  }

  /* ================================================================== S04v: the worlds, the wall, the live vape, its name tag */
  let v = null; const W = {};
  F.extraText.push(Object.values(NAMES).map((n) => n.join('')).join(''));

  /* the live vape is drawn from its 3D canvas onto a canvas of the film's own size, smoothed the same way as the stills beside it. It runs after the 3D
     has drawn this frame (the clock's "next screen refresh" runs its callbacks in order) */
  function drawLive(t) {
    const g = W.live.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920);
    if (!v || !v.api || t < T_INTRO) return;
    const p = pose(t), lift = 1 + (t < T_BOX || t > 9.4 ? 0 : 0.05 * (1 - E.out3((t - T_BOX) / 0.2))), s = p.s * lift, mid = 420 * p.s;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = s < 0.62 ? 'high' : 'low';
    g.drawImage(v.api.canvas, p.cx - AXIS * s, p.fy - mid + mid * lift - FEET * s, HW * s, HH * s);
  }

  F.scene({
    id: 'S04v', start: 6.40, end: CUT, z: 20, stateful: true, uses3d: true,
    blur: [[6.40, WHIP1, 8], [OUT1, f(240), 10], [IN1 - 1e-6, f(290), 10], [OUT2, f(394), 10], [FLY, LAND, 12], [FLIP0 - 1e-6, FLIP1, 8]].map(([a, b, n]) => [a - 6.40, b - 6.40, n]),
    async build(el) {
      W.root = L.el('div', 'myv-root', el);
      W.ink = L.el('div', 'myv-ink', W.root);                     // the ink world's ground stays put (the sway and the suck-in never show an edge)
      W.cam = L.el('div', 'myv-cam', W.root);
      W.ann = L.canvas(W.cam, 'myv-cv myv-ann'); W.studio = L.canvas(W.cam, 'myv-cv'); W.wall = L.canvas(W.cam, 'myv-cv');
      W.host = L.el('div', 'myv-host', el); W.live = L.canvas(W.cam, 'myv-cv');
      W.name = line(W.root, nameOf('boxmod'), F.tr(56, 52), 'myv-name');        // the picked type keeps its name when the others go (so it is not on the wall)
      W.tag = L.el('div', 'myv-tag', W.root); W.tagt = L.el('div', 'myv-tagt', W.tag);
      W.tagL = L.split(L.el('span', 'myv-tagn', W.tagt), 'Puff'); W.tagF = L.el('span', 'myv-tagf', W.tagt); W.tagF.textContent = F.tr('포도', 'Grape');
      META = await (await fetch('shots/wall/meta.json')).json();
      await Promise.all([].concat(TYPE, FRUIT, PAT).map(async (it) => { const im = new Image(); im.src = `shots/wall/${it.img}.png`; await im.decode(); IMG[it.img] = im; }))
        .catch((e) => console.error('[film] film/shots/wall/ is not complete: run tools/wall.py', e));
    },
    layout() {
      mist = W.studio.g.createLinearGradient(0, 0, 0, 1920); mist.addColorStop(0, '#EEF3F5'); mist.addColorStop(1, '#DCEFEB');
      /* the coral annulus of the fight: a soft matte tube, drawn once */
      const a = W.ann.g, gr = a.createRadialGradient(AC.x, AC.y, 420, AC.x, AC.y, 520);
      for (let i = 0; i <= 10; i++) { const u = i / 10; gr.addColorStop(u, `rgba(240,138,110,${(0.05 + 0.25 * Math.pow(Math.sin(Math.PI * u), 1.3)).toFixed(3)})`); }
      a.beginPath(); a.arc(AC.x, AC.y, 520, 0, TAU); a.arc(AC.x, AC.y, 420, 0, TAU, true); a.fillStyle = gr; a.fill('evenodd');
      L.toBaseline(W.name, 0);
      W.nameTop = parseFloat(W.name.style.top); W.name.style.top = '0px';
      /* the tag: its width after each typed letter, and with the flavour; both on one baseline */
      const x0 = W.tagt.getBoundingClientRect().left;
      W.tagW = W.tagL.map((s) => 88 + s.getBoundingClientRect().right - x0); W.tagWF = 88 + W.tagF.getBoundingClientRect().right - x0;
      L.toBaseline(W.tagt, 1775 - 1692);
    },
    async enter() {
      if (v) return;
      v = P.vape(W.host, { tint: '#36D9C6', film: { ring: 0, flash: 0.3, fruitPop: 0.2, pop: false, level: 0.02, dpr: 1 } });
      await v.mount(BLANK); v.lockFit(true);                      // framed once; from then on pose(t) is the only camera
      window.MYV = { v, W, pose };
    },
    frame(lt, t) {
      /* ---- what happens to the live vape ---- */
      if (v) {
        if (F.once('myv-intro', t >= T_INTRO)) v.intro();
        v.fx({ level: levelAt(t), pop: t >= 12.74 }); v.look(lookAt(t));
        if (F.once('myv-grape', t >= 7.9)) { v.fruitScale(0); v.fruit('grape'); }      // there early, so its leaf is turned to us in the hold; not seen before the landing
        if (t >= 7.9) v.fruitScale(E.out3((t - 13.8) / 0.19));
        if (F.once('myv-spin', t >= 15.75)) { v.fx({ flash: 0.1 }); v.trick('spin'); }
        PUNCH.forEach(([tp], i) => { if (F.once('myv-hit' + i, t >= tp)) v.hit(); });
        requestAnimationFrame(() => drawLive(t));
      }
      /* ---- the worlds and the wall ---- */
      L.css(W.root, { transform: `translate3d(0,${whipY(t).toFixed(2)}px,0)`, filter: FX.whipBlur('s04v', t, WHIP0, WHIP1, 1920, 'y') });
      L.css(W.cam, { transform: t >= FLIP0 ? camCSS(camAt(t)) : 'none' });
      const day = t < FLIP1, wall = t >= 7.8 && t < LAND;
      L.css(W.studio.el, { display: day ? '' : 'none' }); if (day) drawStudio(W.studio.g, t);
      L.css(W.ann.el, { display: t >= FLIP0 ? '' : 'none', transform: `scale(${(0.86 + 0.14 * E.out3((t - FLIP0) / 0.4)).toFixed(4)})` });
      L.css(W.wall.el, { display: wall ? '' : 'none', filter: blurCSS(wallBlur(t)) }); if (wall) drawWall(W.wall.g, t);
      /* ---- the box mod's own name: with the seventh type (8.75); it stays, larger, while the camera goes in ---- */
      const nm = t >= T_BOX && t < 9.97; L.css(W.name, { display: nm ? '' : 'none' });
      if (nm) {
        const p = pose(t), u = clamp((p.s - WIDE.s) / (MID.s - WIDE.s)), big = F.tr(56, 52), k = lerp(SIZE, big, u) / big, y = p.fy + lerp(53, 83, u);
        L.css(W.name, { opacity: (clamp((t - T_BOX) / 0.12 + 0.25) * (1 - fadeIn(t, 9.867, 9.967))).toFixed(3), transform: `translate3d(0,${y.toFixed(2)}px,0) scale(${k.toFixed(4)}) translate3d(0,${W.nameTop.toFixed(2)}px,0)` });
      }
      /* ---- the name tag: 'Puff' typed from 14.50, one letter a 16th; the flavour joins at 15.00; down and away in the flip ---- */
      const tag = t >= 14.5 && t < FLIP0 + 0.2; L.css(W.tag, { display: tag ? '' : 'none' });
      if (tag) {
        let w = W.tagW[0]; for (let i = 1; i < 4; i++) w += (W.tagW[i] - W.tagW[i - 1]) * E.out3((t - 14.5 - i * 0.125) / 0.09);
        const fl = E.out3((t - 15) / 0.25), k = E.out3((t - 14.5) / 0.14), off = E.in3((t - FLIP0) / 0.2); w += (W.tagWF - W.tagW[3]) * fl;
        L.css(W.tag, { width: w.toFixed(2) + 'px', opacity: (1 - off).toFixed(3), filter: blurCSS(10 * off), transform: `translate3d(${(-w / 2).toFixed(2)}px,${(300 * off).toFixed(2)}px,0) scale(${(0.93 + 0.07 * k).toFixed(4)})` });
        W.tagL.forEach((s, i) => L.css(s, { opacity: t >= 14.5 + i * 0.125 - 1e-6 ? '1' : '0' }));
        L.css(W.tagF, { opacity: fl.toFixed(3), filter: blurCSS(8 * (1 - fl)), transform: `translate3d(${(-10 * (1 - fl)).toFixed(2)}px,0,0)` });
      }
    },
    exit() { if (v) { v.destroy(); v = null; } },
  });

  /* ================================================================== S04: the title and what it is for */
  const T4 = {};
  F.scene({
    id: 'S04', start: 6.40, end: 7.90, z: 30,
    build(el) {
      T4.root = L.el('div', 'myv-root', el); T4.in = L.el('div', 'myv-root', T4.root);
      T4.w = line(T4.in, '', 190); T4.l = L.split(T4.w, F.tr('나의 vape', 'My Vape')); T4.sub = line(T4.in, F.tr('끊을 vape를 직접 디자인해요.', 'Design the vape you’re quitting.'), 58, 'myv-sub');
    },
    layout() { L.toBaseline(T4.w, 430); L.toBaseline(T4.sub, 548); },
    frame(lt, t) {
      L.css(T4.root, { transform: `translate3d(0,${whipY(t).toFixed(2)}px,0)`, filter: FX.whipBlur('s04', t, WHIP0, WHIP1, 1920, 'y') });
      L.anim(T4.l, t - 6.55, { at: 0, stagger: 0.025, dur: 0.3, ease: 'outExpo', from: { y: 40, o: 0 } });
      const k = E.out3((t - 6.6) / 0.3), u = E.in2((t - OUT1) / (4 / 30));
      L.css(T4.sub, { opacity: k.toFixed(3), transform: `translate3d(0,${(20 * (1 - k)).toFixed(2)}px,0)` });
      L.css(T4.in, { opacity: (1 - u).toFixed(3), transform: `translate3d(0,${(-50 * u).toFixed(2)}px,0)`, filter: blurCSS(10 * u) });
    },
  });

  /* ================================================================== S05 · S06 · S07 · S07p: the big words, each there at once on its beat with a small punch; S07b the landing */
  function bigWord(id, start, end, text, o = {}) {
    const S = {}, size = o.size || 200, from = o.from || 0.08;
    const h = o.half ? 0.5 / 30 : 0;                            // half: a cut in the middle of a move: every picture of that frame already has the new word
    F.scene({
      id, start: start - h, end: end - (o.endHalf ? 0.5 / 30 : 0), z: 30,
      build(el) { S.w = line(el, text, size); },
      layout() { const b = L.toBaseline(S.w, 350); originMid(S.w, b, size); },
      frame(lt, t) {
        let s = 1 + from * (1 - E.out3((t - start) / (4 / 30))), b = 0, a = 1;
        if (o.out) { const [t0, d, grow, blur] = o.out, u = clamp((t - t0) / d); if (u > 0) { s *= 1 + grow * E.in3(u); b = blur * E.in2(u); a = 1 - E.in2(u); } }
        L.css(S.w, { transform: `scale(${s.toFixed(4)})`, opacity: a.toFixed(3), filter: blurCSS(b) });
      },
    });
  }
  bigWord('S05', TYPES, FLAV, F.tr('모양.', 'Shape.'));
  bigWord('S06', FLAV, COLS, F.tr('맛.', 'Flavour.'));
  bigWord('S07', COLS, PATS, F.tr('색깔.', 'Colours.'), { endHalf: true });
  bigWord('S07p', PATS, LAND, F.tr('무늬.', 'Patterns.'), { half: true, out: [FLY, 4 / 30, 0.25, 12] });                   // goes past the camera as the flight starts
  bigWord('S07b', LAND, FLIP1, F.tr('내 vape 완성.', 'My vape, done.'), { size: F.tr(150, 132), from: 0.06, out: [FLIP0, 0.2, 0.9, 14] });   // and this one with the world flip

  /* ================================================================== S08: the fight */
  const T8 = {};
  F.scene({
    id: 'S08', start: FLIP0, end: CUT, z: 30,
    build(el) {
      T8.root = L.el('div', 'myv-cam', el);
      const big = F.tr(124, 132), two = F.tr(140, 122);
      T8.lines = [[F.tr('내가 만든 캐릭터로', 'Now beat it'), big, 400, 16.05, 17.82, 17.90], [F.tr('전담을 끊어요.', 'to quit vaping.'), big, 560, 16.20, 17.82, 17.90],
        [F.tr('안 피운 날마다', 'Every vape-free'), two, 400, 17.90], [F.tr('한 방.', 'day lands a hit.'), two, 560, 18.00]].map(([s, size, y, ...at]) => ({ el: line(T8.root, s, size, 'w'), size, y, at }));
      T8.card = P.hpCard(T8.root);
    },
    layout() { T8.lines.forEach((l) => originMid(l.el, L.toBaseline(l.el, l.y), l.size)); T8.card.layout(); },
    frame(lt, t) {
      L.css(T8.root, { transform: camCSS(camAt(t)) });
      T8.lines.forEach((l) => slam(l.el, t, ...l.at));
      /* the HP card: in at 16.35 (D-30, 300 / 300); at each punch the days and the HP roll over 0.3 s */
      const k = E.out3((t - 16.35) / 0.3); let d = 30, hp = 300;
      L.css(T8.card.el, { opacity: k.toFixed(3), transform: `translate3d(0,${(40 * (1 - k)).toFixed(2)}px,0)` });
      for (const [tp, , dd, hh] of PUNCH) { if (t < tp) break; const u = E.out3((t - tp) / 0.3); d = lerp(d, dd, u); hp = lerp(hp, hh, u); }
      T8.card.set({ d, hp });
    },
  });
})();
