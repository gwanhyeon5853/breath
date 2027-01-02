/* BREATH film — the real app in a window, being used.
 *
 * The pictures are recordings of the app itself (tools/record.py: film/shots/rec/<language>/<take>/f0000.jpg …, 30 a second, 360 points wide at 3x), never
 * drawn again by hand. The window shows a part of the screen (the crop), large enough to read; a finger taps where the recording was tapped.
 *
 *   SCREEN.open(t, d) / SCREEN.close(t, d)        the window comes up from below (the opponent stands on its upper edge) / drops away
 *   SCREEN.shot(t, take, { f: [[t, picture], …], crop: [[t, [x, y, w], ease], …], by: 'cut' | 'slide' | 'fade', d })
 *        from t on this take: f says which picture is on screen when (in between in step), crop which part, in the app's points (its height follows)
 *   SCREEN.tap(t, [x, y])                         a tap at this place of the app
 *   SCREEN.bump(t, k)                             the whole window jolts upwards (this is what hits the opponent)
 */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, { E, clamp, lerp, K, el, css } = L;
  const S = (window.SCREEN = { X: 80, Y: 920, W: 920, H: 850, R: 44, moves: [], shots: [], taps: [], bumps: [] });
  const lang = F.lang, BACK = '#F1F7F8';
  const order = (a) => a.sort((p, q) => p.t - q.t);
  S.open = (t, d = 0.36) => { S.moves.push({ t, d, to: 0 }); order(S.moves); };
  S.close = (t, d = 0.24) => { S.moves.push({ t, d, to: 1 }); order(S.moves); };
  S.shot = (t, take, o) => { S.shots.push(Object.assign({ t, take, by: 'cut', d: 0.24 }, o)); order(S.shots); };
  S.tap = (t, at) => { S.taps.push({ t, at }); order(S.taps); MARK('tap', t); return t; };
  S.bump = (t, k = 1) => { S.bumps.push({ t, k }); order(S.bumps); };

  /* ---------- the pictures: loaded when they are needed, a few are kept ---------- */
  const url = (take, n) => `shots/rec/${lang}/${take}/f${String(n).padStart(4, '0')}.jpg`, have = new Map();
  S.picture = (take, n) => {
    const k = url(take, n); if (have.has(k)) { const p = have.get(k); have.delete(k); have.set(k, p); return p; }
    const im = new Image(), p = new Promise((ok) => { im.onload = () => im.decode().then(() => ok(im), () => ok(im)); im.onerror = () => { console.error('[film] no picture ' + k); ok(null); }; im.src = k; });
    have.set(k, p); if (have.size > 24) have.delete(have.keys().next().value); return p;
  };
  const cropAt = (s, t) => K(t, s.crop), picAt = (s, t) => Math.max(0, Math.round(K(t, s.f.map(([a, b]) => [a, b, 'linear']))));
  /* one part of a recorded picture, drawn into a place of a canvas */
  S.draw = (g, im, c, X, Y, W, H) => { if (!im) return; const k = im.naturalWidth / 360, h = c[2] * H / W; g.drawImage(im, c[0] * k, c[1] * k, c[2] * k, h * k, X, Y, W, H); };

  /* where the window stands: 0 = in place, 1 = below the frame */
  S.downAt = (t) => { let v = 1; for (const m of S.moves) { if (t < m.t) break; const u = (t - m.t) / m.d; v = lerp(v, m.to, m.to ? E.in3(u) : E.outBack(u, 1.15)); } return v; };
  S.jolt = (t) => { let y = 0; for (const b of S.bumps) { const q = t - b.t; if (q < -0.05) break; y += b.k * (q < 0 ? 10 * (1 - Math.abs(q / 0.05)) * 0 : -46 * Math.exp(-q * 13) * Math.cos(q * 21)); } return y; };
  const shotAt = (t) => { let i = -1; while (i < S.shots.length - 1 && t >= S.shots[i + 1].t) i++; return i; };
  /* a place of the app, in film pixels */
  S.place = (at, t) => { const s = S.shots[shotAt(t)]; if (!s) return [540, 1300]; const c = cropAt(s, t), k = S.W / c[2]; return [S.X + (at[0] - c[0]) * k, S.Y + (at[1] - c[1]) * k]; };

  let box, cv, g, finger;
  F.scene({
    id: 'screen', start: TL.at('sos'), end: TL.end('help') + 0.5, pre: 0.1, z: 30,
    build(e) {
      box = el('div', 'abs', e, { left: S.X + 'px', top: S.Y + 'px', width: S.W + 'px', height: S.H + 'px', borderRadius: S.R + 'px', overflow: 'hidden', background: BACK, boxShadow: '0 -2px 0 rgba(255,255,255,.55), 0 50px 120px rgba(0,0,0,.5)' });
      cv = el('canvas', '', box, { display: 'block', width: '100%', height: '100%' }); cv.width = S.W; cv.height = S.H; g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
      finger = el('div', 'abs', e, { left: '-48px', top: '-48px', width: '96px', height: '96px', borderRadius: '50%', background: 'rgba(9, 34, 46, .34)', border: '5px solid rgba(255, 255, 255, .95)', boxShadow: '0 14px 34px rgba(4, 22, 32, .34)' });
    },
    frame(lt, t) {
      const down = S.downAt(t), y = down * (F.H - S.Y + 60) + S.jolt(t); css(box, { transform: `translate3d(0,${y.toFixed(2)}px,0)`, visibility: down > 0.995 ? 'hidden' : 'visible' });
      if (down > 0.995) { css(finger, { opacity: 0 }); return; }
      const i = Math.max(0, shotAt(t)), s = S.shots[i], p = S.shots[i - 1], u = s.by === 'cut' || !p ? 1 : clamp((t - s.t) / s.d), jobs = [S.picture(s.take, picAt(s, t))]; if (u < 1) jobs.push(S.picture(p.take, picAt(p, t)));
      F.wait(Promise.all(jobs).then(([a, b]) => {
        g.globalAlpha = 1; g.fillStyle = BACK; g.fillRect(0, 0, S.W, S.H); const c = cropAt(s, Math.max(t, s.t));
        if (u >= 1) { S.draw(g, a, c, 0, 0, S.W, S.H); return; }
        const cp = cropAt(p, t);
        if (s.by === 'slide') { const k = E.whip(u); S.draw(g, b, cp, -S.W * k, 0, S.W, S.H); S.draw(g, a, c, S.W * (1 - k), 0, S.W, S.H); }
        else { S.draw(g, b, cp, 0, 0, S.W, S.H); g.globalAlpha = E.inOutSine(u); S.draw(g, a, c, 0, 0, S.W, S.H); g.globalAlpha = 1; }
      }));
      /* the finger: it comes, presses, and goes on to the next place or away */
      let o = 0, x = 0, fy = 0, press = 0; const T = S.taps;
      for (let k = 0; k < T.length; k++) {
        const a = T[k], n = T[k + 1], pv = T[k - 1], linkIn = pv && a.t - pv.t < 0.95, linkOut = n && n.t - a.t < 0.95; if (t < a.t - (linkIn ? 0 : 0.34) || t > a.t + (linkOut ? n.t - a.t : 0.42)) continue;
        const A = S.place(a.at, Math.min(t, a.t)); let P = A, op = 1;                                  // (the place it pressed: it stays there when the page under it changes)
        if (t <= a.t) { const q = E.out3((t - a.t + 0.34) / 0.26); P = [lerp(A[0] + 190, A[0], q), lerp(A[1] + 260, A[1], q)]; op = clamp((t - a.t + 0.34) / 0.12); }
        else if (linkOut) { const B = S.place(n.at, n.t), q = E.inOut3((t - a.t - 0.1) / Math.max(0.12, n.t - a.t - 0.16)); P = [lerp(A[0], B[0], q), lerp(A[1], B[1], q)]; }
        else { const q = E.in2((t - a.t - 0.14) / 0.28); P = [A[0] + 130 * q, A[1] + 210 * q]; op = 1 - clamp((t - a.t - 0.24) / 0.16); }
        o = op; x = P[0]; fy = P[1] + y;
      }
      for (const a of T) { const q = t - a.t; if (q > -0.07 && q < 0.14) press = Math.max(press, q < 0 ? (q + 0.07) / 0.07 : 1 - q / 0.14); }
      css(finger, { opacity: o.toFixed(3), transform: `translate3d(${x.toFixed(2)}px,${fy.toFixed(2)}px,0) scale(${(1 - 0.26 * press).toFixed(4)})`, background: `rgba(9, 34, 46, ${(0.34 + 0.3 * press).toFixed(3)})` });
    },
  });
})();
