/* BREATH film — the opponent: the vape itself, as a cheeky cartoon villain.
 *
 * The body is the film's copy of the app's 3D vape (film/vape3d-film.js); its face is drawn here, on a canvas that lies on the front of the body, so it can
 * talk, grin, wince, get dizzy and nod off. It is the voice of the urge, drawn to be beaten: never pretty, never vaping, no vapour.
 *
 *   VILLAIN.look(t, look)             from t on it has this body (the app's editor looks)
 *   VILLAIN.cam(t, dur, { x, floor, px, tilt, fov, ey, yaw, … }, ease)      where it stands and how the camera sees it, from t over dur
 *   VILLAIN.light(t, dur, { amb, key, rim, env, under, glow, dim, … })      its light
 *   VILLAIN.face(t, name, dur)        an expression (FACES) from t on, blended over dur (0.1 s)
 *   VILLAIN.say(times, last)          the mouth opens at each of these seconds (a syllable each)
 *   VILLAIN.hit(t, { hop, dir, ouch })   knocked from below: squashed, thrown up, and down again
 *   VILLAIN.hopAt(t, h, dur)          a little jump of its own
 *   VILLAIN.thud(t, a)                it lands heavily: squashed for a moment
 *   VILLAIN.shake(t, dur, amount)     trembling
 *   VILLAIN.breakAt(t, power)         it comes apart
 *   VILLAIN.others.push(fn)           fn({ T, scene, x, floor }, t) before every picture: something else in the same room (film/flavors.js)
 * Everything is a pure function of the film's time; frame(t) draws one moment.
 */
(function () {
  'use strict';
  const L = window.FL, F = window.FILM, { clamp, lerp, E } = L;
  const INK = '#2B1036', WHITE = '#FFFBF2', TONGUE = '#FF6F91';
  const N = 1024, UNIT = N / 150;                                            // the face canvas: 150 x 150 units of the flat drawing

  /* ---------- the face ---------- *
   * ex, ey, er: the eyes (half their distance, height, radius); eo: how open (1 = round); lid: how far the upper lid is down (0‥1); slant: its slope (above 0 angry,
   * below 0 sad); low: the lower lid; px, py: where it looks; pr: the pupils; brow: how strong the brows are (0‥1), bY, bA: their height and slope;
   * mw, my, mo, mc: the mouth's half width, height, opening and smile (below 0 a frown); sk: one corner higher; zig: teeth like a saw (0‥1); wav: a trembling line;
   * sq: eyes pressed shut (> <), arc: laughing eyes, dz: dizzy eyes, sweat: a drop */
  const BASE = { ex: 27, ey: -15, er: 17.5, eo: 1, lid: 0, slant: 0, low: 0, px: 0, py: 0, pr: 7.6, brow: 1, bY: 0, bA: 0, mw: 32, my: 24, mo: 7, mc: 10, sk: 0, zig: 1, wav: 0, sq: 0, arc: 0, dz: 0, sweat: 0, tongue: 0 };
  const FACES = {
    smug: { lid: 0.34, slant: 0.42, brow: 1, bA: 0.4, bY: 1, mw: 30, mo: 6, mc: 12, sk: 5 },
    evil: { lid: 0.27, slant: 0.66, brow: 1, bA: 0.62, bY: 2, mw: 42, my: 23, mo: 14, mc: 17, pr: 6.4 },
    talk: { lid: 0.24, slant: 0.5, bA: 0.5, bY: 1, mw: 30, my: 26, mo: 5, mc: 8 },
    laugh: { arc: 1, bA: 0.4, bY: 4, mw: 40, my: 18, mo: 23, mc: 13, tongue: 1, zig: 1 },
    ouch: { sq: 1, brow: 0, mw: 24, my: 29, mo: 8, mc: -6, zig: 0, wav: 1 },
    oh: { eo: 1.16, pr: 4.6, bA: -0.1, bY: -9, mw: 9, my: 29, mo: 9, mc: 0, zig: 0 },
    scared: { eo: 1.2, pr: 4, bA: -0.55, bY: -6, mw: 25, my: 30, mo: 7, mc: -9, zig: 0, wav: 1, sweat: 1 },
    worried: { lid: 0.1, slant: -0.3, pr: 6, bA: -0.45, bY: -2, mw: 20, my: 29, mo: 2, mc: -7, zig: 0, wav: 0.6, sweat: 0.7 },
    annoyed: { lid: 0.4, slant: 0.5, bA: 0.5, bY: 3, mw: 21, my: 30, mo: 0.6, mc: -8, zig: 0 },
    sleepy: { lid: 0.72, slant: -0.12, bA: -0.2, bY: 2, pr: 7, py: 3, mw: 11, my: 29, mo: 1, mc: 3, zig: 0 },
    asleep: { lid: 1, slant: 0, bA: -0.2, bY: 4, brow: 0.5, mw: 7, my: 29, mo: 4, mc: 0, zig: 0 },
    dizzy: { dz: 1, bA: -0.3, bY: -5, mw: 24, my: 29, mo: 5, mc: -4, zig: 0, wav: 1, tongue: 0 },
    sad: { lid: 0.3, slant: -0.5, pr: 7, py: 2, bA: -0.6, bY: 1, mw: 19, my: 32, mo: 1, mc: -10, zig: 0 },
  };
  const face = (n) => Object.assign({}, BASE, FACES[n] || {});
  const blend = (a, b, f) => { if (f <= 0) return a; if (f >= 1) return b; const r = {}; for (const k in a) r[k] = lerp(a[k], b[k], f); return r; };

  function drawFace(g, e, t) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, N, N); g.setTransform(UNIT, 0, 0, UNIT, N / 2, N / 2); g.lineCap = g.lineJoin = 'round';
    const wob = (k, a) => Math.sin(t * 31 + k * 2.1) * a;
    for (const s of [-1, 1]) {
      const x = s * e.ex, y = e.ey, rx = e.er, ry = e.er * 1.1 * e.eo;
      if (e.sq > 0.5) { g.strokeStyle = INK; g.lineWidth = 6.4; g.beginPath(); g.moveTo(x - s * -11, y - 10.5); g.lineTo(x - s * 9, y + 0.5); g.lineTo(x - s * -11, y + 11.5); g.stroke(); }
      else if (e.arc > 0.5) { g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 14, y + 7 + s * 3.4); g.quadraticCurveTo(x, y - 17, x + 14, y + 7 - s * 3.4); g.stroke(); }
      else if (e.dz > 0.5) {
        g.fillStyle = WHITE; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3.2; g.stroke();
        g.lineWidth = 3.1; g.beginPath(); for (let k = 0; k <= 60; k++) { const q = k / 60, a = s * (q * 13 + t * 9), r = q * rx * 0.78; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke();
      } else {
        const lidY = y - ry - 7 * clamp(1 - e.lid * 12) + 2 * ry * e.lid, sl = s * e.slant, top = (X) => lidY - sl * (X - x), Y0 = (X) => Math.max(-90, top(X));
        g.save();
        g.beginPath(); g.moveTo(x - rx - 4, Y0(x - rx - 4)); g.lineTo(x + rx + 4, Y0(x + rx + 4)); g.lineTo(x + rx + 4, y + ry + 4 - 2 * ry * e.low); g.lineTo(x - rx - 4, y + ry + 4 - 2 * ry * e.low); g.closePath(); g.clip();
        g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = WHITE; g.fill(); g.save(); g.clip();
        const dx = e.px * 7.5, dy = e.py * 7 + (e.lid - 0.1) * 5; g.fillStyle = INK; g.beginPath(); g.ellipse(x + dx - s * 2.2, y + dy, e.pr, e.pr * 1.16, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(x + dx - s * 2.2 + e.pr * 0.34, y + dy - e.pr * 0.44, e.pr * 0.3, e.pr * 0.34, 0, 0, 7); g.fill(); g.restore();
        g.strokeStyle = INK; g.lineWidth = 3.4; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.stroke(); g.restore();
        /* the edge of the lid, where it cuts the eye */
        if (e.lid > 0.02) {
          const cut = []; for (let k = 0; k <= 40; k++) { const X = x - rx + (2 * rx * k) / 40, h = ry * Math.sqrt(Math.max(0, 1 - ((X - x) / rx) ** 2)), v = top(X); if (v > y - h - 0.6 && v < y + h + 0.6) cut.push(X); }
          if (e.lid > 0.94) { g.strokeStyle = INK; g.lineWidth = 5.4; g.beginPath(); g.moveTo(x - rx * 0.85, y + ry * 0.42); g.quadraticCurveTo(x, y + ry * 1.05, x + rx * 0.85, y + ry * 0.42); g.stroke(); }
          else if (cut.length > 1) { const a = cut[0], b = cut[cut.length - 1]; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(a, top(a)); g.lineTo(b, top(b)); g.stroke(); }
        }
      }
      if (e.brow > 0.02) {
        const by = y - e.er * 1.1 - 9.5 + e.bY, h = e.bA * 15 * s; g.globalAlpha = clamp(e.brow); g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 14, by + h * 0.62 * (s > 0 ? 1 : 1) + 1.5); g.quadraticCurveTo(x, by - 3, x + 14, by - h * 0.62 + 1.5); g.stroke(); g.globalAlpha = 1;
      }
    }
    /* the mouth: two curves between its corners */
    const w = e.mw, c = e.mc, y = e.my, o = Math.max(0, e.mo), yl = y - c * 0.5 + e.sk * 0.3, yr = y - c * 0.5 - e.sk, P = 24, up = [], dn = [];
    for (let k = 0; k <= P; k++) {
      const u = k / P, X = -w + 2 * w * u, b = 4 * u * (1 - u), base = lerp(yl, yr, u) + b * c * 0.72, j = e.wav > 0.02 ? Math.sin(u * 15 + t * 26) * 1.9 * e.wav * Math.min(1, b * 2.4) : 0;
      up.push([X, base - o * 0.35 * Math.pow(b, 0.6) + j]); dn.push([X, base + o * 1.15 * Math.pow(b, 0.6) + j]);
    }
    const trace = (pts, first) => pts.forEach((q, k) => g[first && !k ? 'moveTo' : 'lineTo'](q[0], q[1]));
    if (o > 0.9) {
      g.beginPath(); trace(up, true); trace(dn.slice().reverse()); g.closePath(); g.save(); g.fillStyle = INK; g.fill(); g.clip();
      if (e.tongue > 0.02) { g.fillStyle = TONGUE; g.beginPath(); g.ellipse(3, y + c * 0.72 * 0.9 + o * 1.25, w * 0.46, o * 0.62 * e.tongue, 0, 0, 7); g.fill(); }
      if (e.zig > 0.02) {                                                   // saw teeth: nearly shut they meet in the middle, open they are only the upper row
        const shut = clamp(1 - (o - 9) / 9), n = Math.max(6, Math.round(w / 5)), step = (2 * w) / n, at = (X) => { const u = clamp((X + w) / (2 * w)), k = u * P, i = Math.min(P - 1, Math.floor(k)); return [lerp(up[i][1], up[i + 1][1], k - i), lerp(dn[i][1], dn[i + 1][1], k - i)]; };
        g.fillStyle = WHITE; g.beginPath(); g.moveTo(-w, -90); for (let k = 0; k <= n; k++) { const X0 = -w + k * step, X1 = X0 + step / 2, a = at(X0), b = at(X1); g.lineTo(X0, lerp(a[0], a[1], lerp(0.2, 0.42, shut) * e.zig)); if (k < n) g.lineTo(X1, lerp(b[0], b[1], lerp(0.5, 0.62, shut) * e.zig)); } g.lineTo(w, -90); g.closePath(); g.fill();
        if (shut > 0.03) { g.beginPath(); g.moveTo(-w, 90); for (let k = 0; k <= n; k++) { const X0 = -w + k * step, X1 = X0 + step / 2, a = at(X0), b = at(X1), d = (1 - shut) * 0.5; g.lineTo(X0, lerp(a[0], a[1], 0.54 + d)); if (k < n) g.lineTo(X1, lerp(b[0], b[1], 0.76 + d)); } g.lineTo(w, 90); g.closePath(); g.fill(); }
      }
      g.restore(); g.strokeStyle = INK; g.lineWidth = 4.2; g.beginPath(); trace(up, true); trace(dn.slice().reverse()); g.closePath(); g.stroke();
    } else { g.strokeStyle = INK; g.lineWidth = 5.6; g.beginPath(); trace(up, true); g.stroke(); }
    if (e.sweat > 0.02) { const q = (t * 0.9) % 1, X = 55, Y = -37 + q * 17; g.globalAlpha = clamp(e.sweat) * clamp(4 * q) * clamp(4 * (1 - q)); g.fillStyle = '#9CE6FF'; g.beginPath(); g.moveTo(X, Y - 9); g.bezierCurveTo(X + 7, Y + 1, X + 5.6, Y + 7, X, Y + 7); g.bezierCurveTo(X - 5.6, Y + 7, X - 7, Y + 1, X, Y - 9); g.fill(); g.globalAlpha = 1; }
  }

  /* ---------- its looks ---------- */
  const PLAIN = { pattern: 'none', mask: 'boxmod', dmg: 0, hp: 1, stage: 0, drops: false, bandage: false, bottle: false, anim: false, seed: 7 };
  const look = (o) => Object.assign({}, PLAIN, { color: '#B7C0C2', color2: '', accent: '#838D8A', flavor: 'other' }, o);
  const PUFF = look({ design: 'boxmod', color: '#FFB3D9', color2: '#B779F2', accent: '#E3B13C', flavor: 'grape' });
  /* where the face goes on each shape (flat drawing units: middle and size) */
  const SPOT = { boxmod: [231, 1.06], dbox: [204, 0.84], podmod: [226, 0.8], tube: [216, 0.68], pod: [222, 0.82], pen: [214, 0.52], dpen: [136, 0.44] };      // height and size; sideways it stands where the app's own face stands

  /* ---------- what it does, in the film's time ---------- */
  const A = { looks: [], cams: [], lights: [], faces: [], says: [], hits: [], hops: [], thuds: [], shakes: [], brk: null, gaze: [], levels: [] };
  const KEEP = { x: 540, floor: 960, px: 158, tilt: 0, fov: 30, ey: 0.6, yaw: 0, pitch: 0, roll: 0, o: 1 }, LAMP = { amb: 1, key: 1, rim: 1, env: 1, under: 0, glow: 0.06, dim: 1, shade: 1 };
  const order = (a) => a.sort((p, q) => p.t - q.t);
  const track = (list, base, t) => { let r = Object.assign({}, base); for (const k of list) { if (t < k.t) break; const f = k.d > 0 ? L.ease(k.e || 'inOut3')((t - k.t) / k.d) : 1; for (const n in k.v) r[n] = lerp(r[n] == null ? 0 : r[n], k.v[n], f); } return r; };

  let v = null, cv = null, cg = null, shown = null, now = null;
  const V = (window.VILLAIN = {
    A, PUFF, lookOf: look, FACES, drawFace, face2d: face, others: [],
    look(t, o) { A.looks.push({ t, v: o }); order(A.looks); },
    cam(t, d, o, e) { A.cams.push({ t, d, v: o, e }); order(A.cams); },
    light(t, d, o, e) { A.lights.push({ t, d, v: o, e }); order(A.lights); },
    face(t, n, d = 0.1) { A.faces.push({ t, n, d }); order(A.faces); },
    look2(t, x, y, d = 0.16) { A.gaze.push({ t, d, v: { px: x, py: y } }); order(A.gaze); },
    level(t, d, k) { A.levels.push({ t, d, v: { k } }); order(A.levels); },
    say(times) { A.says.push(...times); A.says.sort((a, b) => a - b); },
    hit(t, o) { A.hits.push(Object.assign({ t, hop: 0.5, dir: 1, ouch: 0.42, up: 0.42 }, o)); order(A.hits); },
    hopAt(t, h = 0.16, d = 0.3) { A.hops.push({ t, h, d }); order(A.hops); },
    thud(t, a = 0.3) { A.thuds.push({ t, a }); order(A.thuds); },
    shake(t, d, a = 1) { A.shakes.push({ t, d, a }); },
    breakAt(t, p) { A.brk = { t, p }; },

    async mount(host) {
      cv = document.createElement('canvas'); cv.width = cv.height = N; cg = cv.getContext('2d');
      await BREATH.vape3d.load(); window.PARTS && PARTS.noVapour && PARTS.noVapour();
      now = (A.looks[0] || { v: PUFF }).v;
      v = await BREATH.vape3d.mount({ host, opts: now, studio: true, className: 'v3d', tint: '#9FF0E4', calm: true, isAlive: () => true, film: { pose: { hide: true }, plain: true, dpr: 1.5, face: cv, also: (s) => V.others.forEach((f) => f(s, F.t)) } });
      return v;
    },
    destroy() { if (v) v.destroy(); v = null; shown = null; },
    get canvas() { return v && v.canvas; },

    /* the expression of one moment (for the face on the body, and for the eyes on the wall) */
    faceAt(t) {
      let e = face(A.faces.length ? A.faces[0].n : 'smug'); for (const k of A.faces) { if (t < k.t) break; e = blend(e, face(k.n), E.inOutSine((t - k.t) / Math.max(0.001, k.d))); }
      const gz = track(A.gaze, { px: 0, py: 0 }, t); e = Object.assign({}, e, { px: e.px + gz.px, py: e.py + gz.py });
      /* a hit is felt at once, and over soon */
      for (const h of A.hits) { const q = t - h.t; if (q >= 0 && q < h.ouch) { const k = clamp(q / 0.03) * (1 - clamp((q - h.ouch + 0.09) / 0.09)); e = blend(e, face(h.face || 'ouch'), k); } }
      /* talking: the mouth opens quickly with each syllable and falls shut */
      let m = 0; for (const s of A.says) { const q = t - s; if (q > -0.02 && q < 0.15) m = Math.max(m, clamp((q + 0.02) / 0.035) * (1 - clamp((q - 0.045) / 0.1))); }
      if (m > 0.01) e = blend(e, Object.assign({}, e, { mo: 15, mw: e.mw * 0.86, tongue: 0.9, my: e.my - 1.5 }), m);
      /* it blinks now and then */
      const bl = (t * 0.37 + 0.2) % 1, calm = !A.hits.some((h) => t > h.t - 0.12 && t < h.t + 0.6), b = calm && bl < 0.045 ? Math.sin(Math.PI * bl / 0.045) : 0; if (b > 0 && e.sq < 0.5 && e.arc < 0.5 && e.dz < 0.5 && e.lid < 0.9) e = Object.assign({}, e, { lid: lerp(e.lid, 0.97, b), slant: e.slant * (1 - b) });
      return e;
    },

    /* how it stands at one moment */
    poseAt(t) {
      const c = track(A.cams, KEEP, t), l = track(A.lights, LAMP, t), p = Object.assign({}, c);
      let hop = 0, sq = 0, roll = 0, yaw = 0; const squash = (q, a) => { sq += a * Math.exp(-q * 11) * Math.cos(q * 30); };
      for (const h of A.hits) {
        const q = t - h.t; if (q < -0.03) break;
        if (q < 0) { sq += 0.12 * (q + 0.03) / 0.03; continue; }
        const u = q / h.up; if (u < 1) { hop = Math.max(hop, 4 * h.hop * u * (1 - u)); sq += -0.13 * Math.sin(Math.PI * Math.min(1, u * 1.1)); roll += h.dir * 0.3 * Math.sin(Math.PI * u) * Math.min(1, h.hop * 2); yaw += h.dir * 0.5 * Math.sin(Math.PI * u); if (q < 0.05) sq += 0.34 * (1 - q / 0.05); } else squash(q - h.up, 0.24);
      }
      for (const h of A.hops) { const q = t - h.t; if (q < -0.07) break; if (q < 0) { sq += 0.13 * (q + 0.07) / 0.07; continue; } const u = q / h.d; if (u < 1) { hop = Math.max(hop, 4 * h.h * u * (1 - u)); sq -= 0.07 * Math.sin(Math.PI * u); } else squash(q - h.d, 0.13); }
      for (const h of A.thuds) { const q = t - h.t; if (q >= 0) squash(q, h.a); }
      let sh = 0; for (const s of A.shakes) { const q = t - s.t; if (q >= 0 && q < s.d) sh = Math.max(sh, s.a * Math.min(1, q / 0.05, (s.d - q) / 0.08)); }
      const live = 1 + 0.012 * Math.sin(t * 3.1);                            // it is alive: a small, slow swell
      p.hop = hop; p.sy = clamp((1 - sq) * live, 0.45, 1.3) * (c.sy == null ? 1 : c.sy); p.sx = (1 + sq * 0.55) * (c.sx == null ? 1 : c.sx);
      p.roll = (c.roll || 0) + roll + sh * 0.05 * Math.sin(t * 71); p.yaw = (c.yaw || 0) + yaw + 0.05 * Math.sin(t * 1.3); p.x += sh * 7 * Math.sin(t * 83 + 1);
      Object.assign(p, { amb: l.amb, key: l.key, rim: l.rim, env: l.env, under: l.under, underC: '#FF8AD0', shade: l.shade, level: track(A.levels, { k: 1 }, t).k, slosh: -roll * 0.4 });
      if (A.brk && t >= A.brk.t) { p.brk = t - A.brk.t; p.power = A.brk.p; }
      return { pose: p, lamp: l, hop, roll };
    },

    frame(t) {
      if (!v) return null;
      let lk = A.looks[0]; for (const k of A.looks) if (t >= k.t) lk = k;
      if (lk && lk.v !== now) { now = lk.v; F.wait(v.update(now)); }
      const q = this.poseAt(t), e = this.faceAt(t), key = JSON.stringify(e) + (e.wav || e.dz || e.sweat ? t : '');
      if (key !== shown) { shown = key; drawFace(cg, e, t); v.faceDrawn(); }
      const s = SPOT[now.design] || SPOT.boxmod; q.pose.face = { x: BREATH.vapeArt.model(now).face[0], y: s[0], s: s[1], o: 1, glow: q.lamp.glow };
      v.fx({ pose: q.pose }); return q;
    },
    _draw(n) { drawFace(cg, face(n), 0.4); v.faceDrawn(); },
    hide() { if (v) v.fx({ pose: { hide: true } }); },
  });
})();
