/* BREATH film — all of it together: every feature of the last half minute flies in once more (real pieces of the app) and hits, the days run down, and on D-DAY it is K.O. */
(function () {
  'use strict';
  const F = window.FILM, V = window.VILLAIN, R = window.ROOM, H = window.HUD, S = window.SCREEN, L = window.FL, { E, clamp, lerp, el, css } = L, tr = F.tr, D = Math.PI / 180, MY = (v) => F.tr(v[0], v[1]);
  const t0 = TL.at('ko'), FINAL = t0 + 2.5, END = TL.end('ko');
  /* [when it hits, take, picture, [x, y, w, h] in the app's points, how wide on the film, from the left or the right, how high it hits] */
  const C = [
    [0.5, 'sos', 4, [151, 681, 58, 58], 210, -1, 1130], [0.75, 'list', 4, [18, 120, 324, 158], 560, 1, 1240], [1.0, 'checkin', 24, [20, 155, 332, 116], 560, -1, 1180], [1.25, 'coach', 100, MY([[72, 458, 238, 112], [72, 404, 238, 118]]), 480, 1, 1080],
    [1.5, 'quiz', 50, MY([[36, 318, 292, 132], [36, 318, 292, 132]]), 500, -1, 1230], [1.625, 'journey', 44, MY([[24, 376, 318, 170], [24, 394, 318, 170]]), 480, 1, 1120], [1.75, 'again', 10, MY([[178, 524, 146, 76], [178, 552, 146, 76]]), 340, -1, 1180], [1.875, 'help', 0, MY([[24, 400, 312, 112], [24, 352, 312, 110]]), 500, 1, 1200],
  ].map((c, i) => ({ t: t0 + c[0], take: c[1], n: c[2], c: c[3], w: c[4], s: c[5], y: c[6], i }));
  const days = [26, 22, 18, 14, 10, 7, 4, 1], hps = [214, 178, 141, 106, 72, 46, 22, 1];

  const M = Object.assign({}, POSE.SMALL, { x: 540, floor: 1420, px: 320, ey: 0.6, fov: 54, tilt: 20 * D });
  S.close(t0 - 0.1, 0.22); V.cam(t0 - 0.06, 0.26, M, 'in2'); V.thud(t0 + 0.2, 0.3); MARK('thud', t0 + 0.2, { k: 0.6 }); R.quake(t0 + 0.2, 0.5); V.face(t0, 'scared', 0.05); V.look2(t0, 0, 0); R.mood(t0 - 0.05, 0.25, 1); R.lum(t0 - 0.05, 0.25, 1.15); V.light(t0 - 0.05, 0.25, POSE.LIT); R.wall(t0 - 0.05, 0.25, { s: 1.2, x: 60, y: -30, o: 0.34, crowd: 0 });
  R.caption(t0 + 0.14, FINAL - 0.42, tr('하루하루 쌓이면 이겨요', 'Day by day, you win'), tr('하나씩 전부 힘이 돼요', 'Every little thing counts'));
  C.forEach((c, i) => { V.hit(c.t, { hop: 0.12 + 0.02 * i, up: i < 4 ? 0.22 : 0.12, dir: -c.s, ouch: 0.24 }); H.set(c.t, 0.16, days[i], hps[i]); MARK('combo', c.t, { i }); R.quake(c.t, 0.4 + 0.06 * i); });
  const cr = [[[[1, 0.35], [0.91, 0.32], [0.84, 0.39], [0.76, 0.35]], [[0.84, 0.39], [0.86, 0.48]], [[0, 0.25], [0.07, 0.29], [0.13, 0.23], [0.2, 0.27]]], [[[0.6, 0], [0.57, 0.11], [0.64, 0.2], [0.59, 0.31]], [[0, 0.63], [0.07, 0.6], [0.11, 0.68], [0.07, 0.77]], [[0.88, 1], [0.86, 0.93], [0.92, 0.87], [0.87, 0.79], [0.93, 0.72]]], [[[0.35, 0.34], [0.33, 0.2], [0.39, 0.09], [0.36, 0]], [[0.18, 1], [0.21, 0.93], [0.14, 0.87], [0.07, 0.77]], [[1, 0.56], [0.94, 0.58], [0.93, 0.72]], [[0.5, 1], [0.53, 0.92], [0.47, 0.85]]]];
  [1, 3, 6].forEach((k, n) => V.look(C[k].t, Object.assign({}, V.PUFF, { cracks: cr.slice(0, n + 1).flat() })));
  V.face(t0 + 1.95, 'dizzy', 0.08); V.cam(t0 + 1.98, 0.5, { px: 352, floor: 1450, roll: 8 * D }, 'inOutSine'); V.cam(FINAL - 0.12, 0.1, { roll: 0 }, 'in2'); V.shake(t0 + 2.0, 0.5, 0.5); MARK('hold', t0 + 2.0, { len: 0.5 });
  /* the last day */
  V.face(FINAL - 0.2, 'scared', 0.06); H.set(FINAL, 0.1, 0, 0); H.to = END - 0.1; V.breakAt(FINAL, 1); MARK('ko', FINAL); R.quake(FINAL, 2.4); R.lum(FINAL, 0.1, 1.8); R.lum(FINAL + 0.5, 0.5, 2);

  const style = document.createElement('style');
  style.textContent = `.ko-t { position: absolute; left: 0; right: 0; top: 0; text-align: center; white-space: nowrap; font: 700 330px/1 'Space Grotesk', sans-serif; letter-spacing: -0.05em; color: #fff; text-shadow: 0 20px 70px rgba(3, 20, 14, .45); } .ko-c { position: absolute; left: 0; top: 0; border-radius: 34px; overflow: hidden; background: #F4F9FA; box-shadow: 0 34px 80px rgba(0, 12, 8, .42); } .ko-c canvas { display: block; }`;
  document.head.appendChild(style);
  F.scene({
    id: 'ko', start: t0, end: END, pre: 0, post: 0.1, z: 34,
    async build(e) {
      for (const c of C) { c.h = Math.round(c.w * c.c[3] / c.c[2]); c.e = el('div', 'ko-c', e, { width: c.w + 'px', height: c.h + 'px' }); const cv = el('canvas', '', c.e); cv.width = c.w; cv.height = c.h; c.g = cv.getContext('2d'); c.g.imageSmoothingQuality = 'high'; const im = await S.picture(c.take, c.n); S.draw(c.g, im, c.c, 0, 0, c.w, c.h); }
      this.k = el('div', 'ko-t', e); this.k.textContent = 'K.O.'; this.f = el('div', 'full', e, { background: '#fff' });
    },
    layout() { L.toBaseline(this.k, 640); },
    frame(lt, t) {
      for (const c of C) {
        const q = t - c.t, FLY = 0.26, on = q > -FLY && q < 0.8; css(c.e, { display: on ? '' : 'none' }); if (!on) continue;
        const hitX = 540 + c.s * (150 + c.w * 0.42), side = c.s > 0 ? F.W + c.w * 0.7 : -c.w * 0.7; let x, y, r, s = 1;
        if (q < 0) { const u = E.in2((q + FLY) / FLY); x = lerp(side, hitX, u); y = lerp(c.y + 210, c.y, u); r = c.s * lerp(26, 6, u); } else { x = hitX + c.s * 620 * q; y = c.y - 520 * q + 2500 * q * q; r = c.s * (6 + 190 * q); s = 1 + 0.1 * Math.exp(-q * 20); }
        css(c.e, { transform: `translate3d(${(x - c.w / 2).toFixed(2)}px,${(y - c.h / 2).toFixed(2)}px,0) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})` });
      }
      const u = t - FINAL, on = u >= 0; css(this.k, { display: on ? '' : 'none' }); if (on) { const q = R.quakeAt(t), s = 1 + 1.5 * (1 - E.out5(u / 0.16)); css(this.k, { transform: `translate3d(${q[0].toFixed(2)}px,${q[1].toFixed(2)}px,0) scale(${s.toFixed(4)}) rotate(-4deg)`, opacity: (clamp(u / 0.05) * (1 - clamp((t - END + 0.16) / 0.14))).toFixed(3) }); }
      css(this.f, { opacity: (on ? 0.72 * Math.exp(-u * 9) : 0).toFixed(3) });
    },
  });
})();
