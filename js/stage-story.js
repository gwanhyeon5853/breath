/* BREATH — the pictures of the about page's short stories (js/stage.js plugs them in through BREATH.stageKits; it runs after js/stage-features.js and uses its small tools).
 *
 * Sixteen more clay-and-gloss objects, one per step:
 *   01  mychar    your vape wakes up as a character              dayring   seven days filling up around a tick     minigame  a one-minute timer and three cards
 *   04  demo      a phone with a big play button, an open lock   plan      a few questions answered, a path to a flag
 *   05  source    a document with a seal                         nick      a form where only the nickname is filled in
 *       local     a phone with a shield and its records          help      three phone numbers in front of a heart
 *   06  faqq      a big question bubble                          notmed    a medical cross is not an app
 *       free      a price tag with a 0, a gift                   rules     a gear, a reply and a few rules
 *       teen14    a 14+ coin, a guide and two bubbles            backup    a file sliding into a tray
 *       restart   a circular arrow around a sprout
 * Same contract as every picture: each part has a home position, the stage takes the parts apart and puts them together while the page scrolls from one step to the next,
 * and fill(p, t) gets p = how far through its own step the scroll is (0..1) and t = time. Nothing here talks to a server.
 */
(function () {
  'use strict';
  const B = (window.BREATH = window.BREATH || {});
  (B.stageKits = B.stageKits || []).push(function (k) {
    const S = k.shared;
    if (!S) return;                                           // the first kit did not build, so there is nothing to build on
    const { T, part, actor, HEX, col, TAU, clamp, lerp, sstep, eBack } = k;
    const { PI, bx, mesh, grp, at, put, SL, coin, rr, cv, decal, ICO, ico, sway, mat, PAPER, STEEL, STEEL2, INK, heartGeo, smooth, book, card, measure } = S;
    const C1 = new T.Color();
    const BIG = '"Arial Black", Arial, Helvetica, sans-serif';

    /* ------------------------------------------------------------------ little helpers */
    const tint = (pt, a, b, f) => { pt.mesh.material.color.setHex(a).lerp(C1.setHex(b), clamp(f, 0, 1)); };                      // a part's colour between two hex colours
    const slab = (w, h, d, c, o, r) => mesh(bx(w, h, d, r == null ? Math.min(w, h, d) * 0.42 : r, 4), mat(c, o));                // a soft-cornered block
    const dsk = (r, h, c, o) => mesh(new T.CylinderGeometry(r, r, h, 48).rotateX(PI / 2), mat(c, o));                            // a round coin facing the camera
    const ball = (r, c, o) => mesh(new T.SphereGeometry(r, 28, 20), mat(c, Object.assign({ roughness: 0.2 }, o || {})));
    const txt = (str, size, color, W, H) => cv(W || 256, H || 256, (g, w, h) => { g.fillStyle = color; g.font = '800 ' + size + 'px ' + BIG; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(str, w / 2, h / 2 + size * 0.04); });
    const pop = (p, a, len) => Math.max(1e-3, eBack(clamp((p - a) / (len || 0.16), 0, 1)));                                       // a part that pops in once p passes a
    const bob = (t, ph, a) => Math.sin(t * 1.1 + (ph || 0)) * (a == null ? 0.06 : a);
    ICO.link = 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71';
    ICO.user = 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0';
    ICO.lock = 'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM7 11V7a5 5 0 0 1 10 0v4';
    ICO.x = 'M18 6 6 18M6 6l12 12';
    const twinkleGeo = new T.CapsuleGeometry(0.07, 0.52, 5, 10);
    const twinkle = (c) => { const m = () => mat(c, { roughness: 0.25, emissive: c, emissiveIntensity: 0.3 }); return grp([mesh(twinkleGeo, m()), at(mesh(twinkleGeo, m()), 0, 0, 0, 0, 0, PI / 2)]); };
    const tickWhite = cv(128, 128, (g) => { ico(g, ICO.check, 20, 20, 88, '#fff', 3.4); });
    const xWhite = cv(128, 128, (g) => { ico(g, ICO.x, 26, 26, 76, '#fff', 3.6); });

    /* ================================================================== 01 · mychar: your vape wakes up as a character */
    const mc = actor('mychar', { W: 4.6, H: 5.3, k: 1, km: 1, gy: -2.75, gw: 2.6, gc: 0xFFC8AE, gs: 8.5, sh: 1 });
    const MD = k.pod(mc), mcFill = mc.fill;
    const MH = [0, 1, 2].map((i) => part(mc, mesh(heartGeo, mat(HEX.coral, { roughness: 0.2, emissive: HEX.coral, emissiveIntensity: 0.1 })), { d: 0.7 + i * 0.08 }));
    const MT = [HEX.amber, HEX.mint3, HEX.coral2].map((c, i) => part(mc, twinkle(c), { d: 0.86 + i * 0.04 }));
    mc.fill = function (p, t) {
      mcFill(p, t);
      const sd = mc.side === 'l' ? 1 : -1, wake = sstep(0.12, 0.5, p), f = Math.max(1e-3, eBack(clamp((p - 0.3) / 0.26, 0, 1)));
      mc.root.rotation.y = sd * 0.45 + Math.sin(t * 0.45) * 0.2; mc.root.position.x = -0.35 + (mc.off ? mc.off[0] : 0); mc.root.position.y += mc.off ? mc.off[1] : 0;
      tint(MD.body, 0xD3CEC0, HEX.coral, wake);                    // a plain grey device … that gets its colour and its face
      MD.face.hs.set(f, f, 1); MD.bezel.hs.set(f, f, 1);
      MH.forEach((h, i) => put(h, 2.05, 1.2 - i * 1.0 + bob(t, i, 0.06), 0.15, 0.17 * pop(p, 0.5 + i * 0.1) * (1 + 0.08 * Math.sin(t * 3 + i))));
      MT.forEach((s, i) => put(s, [-1.5, 1.55, -1.2][i], [1.7, 2.1, -1.4][i] + Math.sin(t * 1.4 + i * 2) * 0.1, 0.3, pop(p, 0.72 + i * 0.07, 0.14) * (0.8 + 0.2 * Math.sin(t * 3 + i)), 0, 0, t * 0.6 + i));
    };

    /* ================================================================== 01 · dayring: seven days filling up around a tick */
    const dr = actor('dayring', { W: 6, H: 5.4, k: 1, km: 1, gy: -2.6, gw: 4.4, gc: 0xBFEBD3, gs: 9, sh: 1 });
    const DRN = 7, tickTex = cv(256, 256, (g) => { ico(g, ICO.check, 36, 36, 184, '#19B374', 3.1); });
    const DR = {
      plate: part(dr, mesh(coin(1.5, 0.32, 0.14), mat(PAPER, { roughness: 0.3 })), { d: 0.1 }),
      tick: part(dr, decal(1.3, 1.3, tickTex), { d: 0.25 }),
      w30: part(dr, mesh(coin(0.62, 0.26, 0.11), mat(HEX.amber, { roughness: 0.24 })), { d: 0.9 }),
      w30t: part(dr, decal(1.0, 1.0, txt('30s', 78, '#17201C')), { d: 0.92 }),
      sos: part(dr, mesh(coin(0.5, 0.24, 0.1), mat(HEX.coral, { roughness: 0.24 })), { d: 0.94 }),
      sost: part(dr, decal(0.84, 0.84, txt('SOS', 70, '#FFFFFF')), { d: 0.96 })
    };
    const PILL = []; for (let i = 0; i < DRN; i++) PILL.push(part(dr, slab(0.52, 1.02, 0.34, STEEL2, { roughness: 0.3 }, 0.24), { d: 0.35 + i * 0.07 }));
    dr.fill = function (p, t) {
      sway(dr, t, 0.08, 0.32, 0.14);
      put(DR.plate, 0, 0, 0); put(DR.tick, 0, 0, 0.17, 1 + 0.05 * Math.sin(t * 2.2));
      const n = sstep(0.06, 0.84, p) * DRN;
      PILL.forEach((pl, i) => {
        const th = i / DRN * TAU, f = clamp(n - i, 0, 1), today = i === Math.floor(n) && n < DRN;
        tint(pl, STEEL2, HEX.mint3, f); if (f > 0) pl.mesh.material.color.lerp(col.green, 0.3 * f); if (today) pl.mesh.material.color.lerp(col.coral, 0.85);
        put(pl, Math.sin(th) * 2.2, Math.cos(th) * 2.2, 0.02 + 0.12 * f, 1 + (today ? 0.1 + 0.05 * Math.sin(t * 5) : 0.14 * Math.sin(PI * f)), 0, 0, -th);
      });
      const b = bob(t, 0, 0.07);
      put(DR.w30, 2.35, -1.95 + b, 0.4); put(DR.w30t, 2.35, -1.95 + b, 0.54);
      put(DR.sos, -2.35, 1.95 - b, 0.3, 1 + 0.06 * Math.sin(t * 3)); put(DR.sost, -2.35, 1.95 - b, 0.43);
    };

    /* ================================================================== 01 · minigame: a one-minute timer in front of three cards */
    const mg = actor('minigame', { W: 6, H: 5, k: 1, km: 1, gy: -2.4, gw: 4.4, gc: 0xFFE2A8, gs: 9, sh: 1 });
    const dial = cv(256, 256, (g) => {
      g.fillStyle = '#FFFBF3'; g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill();
      g.strokeStyle = '#17201C'; g.lineCap = 'round';
      for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, big = i % 5 === 0, r0 = big ? 96 : 108; g.lineWidth = big ? 6 : 3; g.beginPath(); g.moveTo(128 + Math.sin(a) * r0, 128 - Math.cos(a) * r0); g.lineTo(128 + Math.sin(a) * 118, 128 - Math.cos(a) * 118); g.stroke(); }
      g.fillStyle = '#17201C'; g.font = '800 46px ' + BIG; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1:00', 128, 172);
    });
    const metal = (o) => mat(HEX.steel, Object.assign({ metalness: 1, roughness: 0.25 }, o || {}));
    const MG = {
      cards: [['quiz', 0.2], ['fact', 0.4], ['pair', 0.3]].map((q) => part(mg, card(q[0], 'back'), { d: q[1] })),
      body: part(mg, mesh(coin(1.62, 0.36, 0.15), mat(INK, { roughness: 0.25 })), { d: 0.45 }),
      face: part(mg, decal(2.9, 2.9, dial), { d: 0.5 }),
      hand: part(mg, mesh(new T.BoxGeometry(0.09, 0.95, 0.05).translate(0, 0.3, 0), mat(HEX.coral, { roughness: 0.3 })), { d: 0.6 }),
      hub: part(mg, ball(0.12, INK, { roughness: 0.3 }), { d: 0.62 }),
      crown: part(mg, mesh(new T.CylinderGeometry(0.2, 0.2, 0.34, 20), metal()), { d: 0.55 }),
      btn: part(mg, mesh(new T.CylinderGeometry(0.15, 0.15, 0.3, 18), metal()), { d: 0.57 })
    };
    mg.fill = function (p, t) {
      sway(mg, t, 0.05, 0.3, 0.14);
      const F = [sstep(0.06, 0.34, p), sstep(0.3, 0.58, p), sstep(0.54, 0.82, p)], cy = -0.4;
      put(MG.cards[0], -2.05, 0.0 + bob(t, 0, 0.05), -0.2 + 0.5 * Math.sin(PI * F[0]), 0.78, 0, PI * (1 - F[0]) + 0.1, 0.3);
      put(MG.cards[1], 0.0, 1.45 + bob(t, 1, 0.05), -0.4 + 0.5 * Math.sin(PI * F[1]), 0.78, 0, PI * (1 - F[1]), 0);
      put(MG.cards[2], 2.05, 0.0 + bob(t, 2, 0.05), -0.2 + 0.5 * Math.sin(PI * F[2]), 0.78, 0, PI * (1 - F[2]) - 0.1, -0.3);
      put(MG.body, 0, cy, 0.7); put(MG.face, 0, cy, 0.7 + 0.186);
      put(MG.hand, 0, cy, 0.74 + 0.2, 1, 0, 0, -(sstep(0, 1, p) * TAU)); put(MG.hub, 0, cy, 0.74 + 0.2);
      put(MG.crown, 0, cy + 1.78, 0.7); put(MG.btn, 1.28, cy + 1.2, 0.7, 1, 0, 0, -0.75);
    };

    /* ================================================================== 04 · demo: a phone with a big play button, and an open lock */
    const dm = actor('demo', { W: 5, H: 5, k: 1, km: 1, gy: -2.6, gw: 3.6, gc: 0xBFEBD3, gs: 9, sh: 1 });
    const demoScreen = cv(368, 780, (g, w, h) => {
      rr(g, 0, 0, w, h, 40); g.clip();
      const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#E4F8EE'); bg.addColorStop(1, '#BFEBD3'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = '#101614'; rr(g, 124, 16, 120, 28, 14); g.fill();
      g.fillStyle = 'rgba(16,22,20,.18)'; rr(g, 40, 90, 150, 14, 7); g.fill(); rr(g, 40, 114, 96, 14, 7); g.fill();
      g.save(); g.shadowColor = 'rgba(14,122,82,.45)'; g.shadowBlur = 30; g.shadowOffsetY = 12; g.fillStyle = '#19B374'; g.beginPath(); g.arc(184, 360, 112, 0, TAU); g.fill(); g.restore();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(152, 308); g.lineTo(152, 412); g.lineTo(244, 360); g.closePath(); g.fill();
      [520, 600, 680].forEach((y) => { g.fillStyle = '#fff'; rr(g, 32, y, 304, 62, 20); g.fill(); g.fillStyle = '#A9EBCB'; g.beginPath(); g.arc(70, y + 31, 18, 0, TAU); g.fill(); g.fillStyle = 'rgba(16,22,20,.2)'; rr(g, 104, y + 16, 150, 12, 6); g.fill(); rr(g, 104, y + 36, 90, 10, 5); g.fill(); });
      g.fillStyle = 'rgba(16,22,20,.3)'; rr(g, 134, 760, 100, 7, 3.5); g.fill();
    });
    const keyTex = cv(128, 192, (g) => { g.fillStyle = '#0B2A1E'; g.beginPath(); g.arc(64, 70, 32, 0, TAU); g.fill(); g.beginPath(); g.moveTo(46, 90); g.lineTo(82, 90); g.lineTo(90, 164); g.lineTo(38, 164); g.closePath(); g.fill(); });
    const shackleOf = () => grp([mesh(new T.TorusGeometry(0.52, 0.14, 20, 44, PI), metal({ clearcoat: 0.3 })), at(mesh(new T.CylinderGeometry(0.14, 0.14, 0.5, 20), metal()), -0.52, -0.25, 0), at(mesh(new T.CylinderGeometry(0.14, 0.14, 0.5, 20), metal()), 0.52, -0.25, 0)]);
    const DM = {
      body: part(dm, slab(2.1, 4.2, 0.34, INK, { roughness: 0.28, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08 }, 0.36), { ex: [0, -0.3, 0], d: 0.1 }),
      screen: part(dm, decal(1.86, 3.94, demoScreen), { ex: [0, 0, 0.8], d: 0.4 }),
      tap: part(dm, mesh(new T.TorusGeometry(0.66, 0.05, 12, 64), mat(0x0E7A52, { transparent: true, opacity: 0.6, roughness: 0.4, depthWrite: false })), { d: 0.6 }),
      lock: part(dm, slab(1.5, 1.2, 0.62, HEX.green, { roughness: 0.22 }, 0.28), { d: 0.7 }),
      key: part(dm, decal(0.4, 0.6, keyTex), { d: 0.74 }),
      shackle: part(dm, shackleOf(), { d: 0.78 })
    };
    dm.fill = function (p, t) {
      sway(dm, t, 0.04, 0.3, 0.2);
      put(DM.body, -0.7, 0, 0); put(DM.screen, -0.7, 0, 0.187);
      const ph = (t % 2.2) / 2.2;                                    // the ring around the play button spreads out and fades, again and again
      put(DM.tap, -0.7, 0.15, 0.2, 1.0 + 0.6 * ph); DM.tap.mesh.material.opacity = 0.6 * Math.pow(1 - ph, 1.6);
      const open = sstep(0.1, 0.55, p), lx = 1.75, ly = -1.0, ls = 0.9, lift = 0.42 * open;
      put(DM.lock, lx, ly + bob(t, 1, 0.05), 0.55, ls, 0, -0.2, 0); put(DM.key, lx, ly + bob(t, 1, 0.05), 0.89, ls, 0, -0.2, 0);
      put(DM.shackle, lx - 0.2 * open, ly + bob(t, 1, 0.05) + (1.0 + lift) * ls, 0.55, ls, 0, -0.2, 0.7 * open);
    };

    /* ================================================================== 04 · plan: a few questions answered, a path to a flag */
    const pn = actor('plan', { W: 5, H: 5.4, k: 1, km: 1, gy: -2.7, gw: 3.8, gc: 0xCFEFDD, gs: 9, sh: 1 });
    const PN = {
      back: part(pn, slab(3.5, 4.5, 0.16, HEX.mint, { roughness: 0.3 }, 0.3), { d: 0.1 }),
      card: part(pn, slab(3.8, 4.8, 0.3, PAPER, { roughness: 0.34 }, 0.36), { d: 0.2 }),
      h1: part(pn, slab(1.6, 0.2, 0.08, INK, { roughness: 0.4 }, 0.1), { d: 0.3 }),
      h2: part(pn, slab(0.9, 0.2, 0.08, HEX.mint3, { roughness: 0.4 }, 0.1), { d: 0.3 }),
      pole: part(pn, mesh(new T.CylinderGeometry(0.035, 0.035, 0.95, 12), mat(INK, { roughness: 0.3 })), { d: 0.95 }),
      flag: part(pn, slab(0.62, 0.4, 0.06, HEX.coral, { roughness: 0.3 }, 0.06), { d: 1 })
    };
    const QS = [1, 3, 0].map((sel, i) => ({
      sel, w: 2.0 - i * 0.25,
      lab: part(pn, slab(2.0 - i * 0.25, 0.2, 0.1, STEEL, { roughness: 0.4 }, 0.1), { d: 0.4 + i * 0.1 }),
      dots: [0, 1, 2, 3].map((j) => part(pn, ball(0.2, STEEL, { roughness: 0.25 }), { d: 0.42 + i * 0.1 + j * 0.01 }))
    }));
    const TRAIL = [0, 1, 2, 3, 4].map((i) => part(pn, ball(0.09 + 0.022 * i, HEX.mint3), { d: 0.8 + i * 0.03 }));
    pn.fill = function (p, t) {
      sway(pn, t, 0.08, 0.3, 0.14);
      put(PN.back, 0.3, -0.2, -0.28, 1, 0, 0, 0.05); put(PN.card, 0, 0, 0);
      put(PN.h1, -0.95, 2.05, 0.17); put(PN.h2, 0.45, 2.05, 0.17);
      QS.forEach((q, i) => {
        const y = 1.0 - i * 1.0, a = 0.08 + i * 0.2, f = eBack(clamp((p - a) / 0.16, 0, 1)), on = clamp(f, 0, 1);
        put(q.lab, -1.5 + q.w / 2, y + 0.4, 0.17);
        q.dots.forEach((d, j) => {
          const sel = j === q.sel;
          tint(d, STEEL, HEX.green, sel ? on : 0);
          put(d, -1.3 + j * 0.8, y - 0.1, 0.2 + (sel ? 0.1 * on : 0), 1 + (sel ? 0.45 * f : 0) + (sel ? 0.1 * Math.sin(PI * on) : 0));
        });
      });
      TRAIL.forEach((d, i) => put(d, -1.5 + i * 0.6, -1.85 + Math.sin(i * 1.3) * 0.12, 0.2, pop(p, 0.62 + i * 0.05, 0.12)));
      const fl = pop(p, 0.86, 0.12);
      put(PN.pole, 1.5, -1.5, 0.2, fl); put(PN.flag, 1.78, -1.28, 0.2, fl, 0, 0, Math.sin(t * 3) * 0.05);
    };

    /* ================================================================== 05 · source: a document with a seal */
    const sr = actor('source', { W: 5, H: 5.4, k: 1, km: 1, gy: -2.7, gw: 3.6, gc: 0xFFE6B0, gs: 9, sh: 1 });
    const linkTex = cv(128, 128, (g) => { ico(g, ICO.link, 16, 16, 96, '#0E7A52', 2.6); });
    const SR = {
      paper: part(sr, slab(3.3, 4.4, 0.18, PAPER, { roughness: 0.36 }, 0.22), { d: 0.1 }),
      band: part(sr, slab(2.9, 0.62, 0.08, HEX.mint, { roughness: 0.3 }, 0.14), { d: 0.2 }),
      logo: part(sr, dsk(0.17, 0.08, HEX.green, { roughness: 0.25 }), { d: 0.25 }),
      t1: part(sr, slab(1.3, 0.14, 0.06, INK, { roughness: 0.4 }, 0.07), { d: 0.28 }),
      chip: part(sr, slab(1.7, 0.46, 0.1, HEX.mint, { roughness: 0.3 }, 0.22), { d: 0.7 }),
      link: part(sr, decal(0.34, 0.34, linkTex), { d: 0.72 }),
      cbar: part(sr, slab(0.8, 0.12, 0.05, HEX.green, { roughness: 0.3 }, 0.06), { d: 0.74 }),
      seal: part(sr, mesh(coin(0.74, 0.22, 0.1), mat(HEX.amber, { roughness: 0.2, emissive: HEX.amber, emissiveIntensity: 0.12 })), { d: 0.88 }),
      sealc: part(sr, decal(0.8, 0.8, tickWhite), { d: 0.9 }),
      rib1: part(sr, slab(0.3, 0.95, 0.06, HEX.coral, { roughness: 0.3 }, 0.05), { d: 0.86 }),
      rib2: part(sr, slab(0.3, 0.95, 0.06, HEX.mint3, { roughness: 0.3 }, 0.05), { d: 0.87 })
    };
    const LINES = [2.5, 2.2, 2.6, 1.7, 2.3].map((w, i) => ({ w, pt: part(sr, slab(w, 0.15, 0.06, STEEL2, { roughness: 0.4 }, 0.07), { d: 0.35 + i * 0.06 }) }));
    sr.fill = function (p, t) {
      sway(sr, t, 0.06, 0.3, 0.14);
      put(SR.paper, 0, 0, 0); put(SR.band, 0, 1.7, 0.13); put(SR.logo, -1.2, 1.7, 0.2); put(SR.t1, 0.1, 1.7, 0.18);
      LINES.forEach((l, i) => { const f = sstep(0.1 + i * 0.1, 0.22 + i * 0.1, p); tint(l.pt, STEEL2, HEX.mint3, f * 0.7); put(l.pt, -1.4 + l.w / 2, 0.8 - i * 0.44, 0.12); });
      put(SR.chip, -0.65, -1.55, 0.14); put(SR.link, -1.2, -1.55, 0.2); put(SR.cbar, -0.3, -1.55, 0.2);
      const sp = pop(p, 0.38, 0.2), sx = 1.15, sy = -1.35;
      put(SR.rib1, sx - 0.25, sy - 0.85, 0.3, sp, 0, 0, 0.3); put(SR.rib2, sx + 0.25, sy - 0.85, 0.3, sp, 0, 0, -0.3);
      put(SR.seal, sx, sy, 0.42, sp * (1 + 0.04 * Math.sin(t * 2)), 0, Math.sin(t * 0.8) * 0.25, 0); put(SR.sealc, sx, sy, 0.54, sp, 0, Math.sin(t * 0.8) * 0.25, 0);
    };

    /* ================================================================== 05 · nick: a form where only the nickname is filled in */
    const nk = actor('nick', { W: 4.6, H: 5.6, k: 1, km: 1, gy: -2.85, gw: 3.6, gc: 0xBFEBD3, gs: 9, sh: 1 });
    const userTex = cv(128, 128, (g) => { ico(g, ICO.user, 20, 20, 88, '#0E7A52', 2.2); });
    const NK = {
      panel: part(nk, slab(3.7, 5.3, 0.3, PAPER, { roughness: 0.34 }, 0.36), { d: 0.1 }),
      av: part(nk, mesh(coin(0.62, 0.18, 0.08), mat(HEX.mint, { roughness: 0.3 })), { d: 0.2 }),
      avi: part(nk, decal(0.7, 0.7, userTex), { d: 0.22 }),
      nick: part(nk, slab(2.3, 0.64, 0.14, HEX.mint, { roughness: 0.28 }, 0.3), { d: 0.3 }),
      nbar: part(nk, slab(1.1, 0.16, 0.06, HEX.green, { roughness: 0.3 }, 0.08), { d: 0.34 }),
      ok: part(nk, dsk(0.22, 0.1, HEX.green, { roughness: 0.25 }), { d: 0.36 }),
      okt: part(nk, decal(0.3, 0.3, tickWhite), { d: 0.38 })
    };
    const FIELDS = [0, 1, 2, 3, 4].map((i) => ({
      row: part(nk, slab(2.9, 0.4, 0.1, STEEL2, { roughness: 0.4 }, 0.2), { d: 0.45 + i * 0.07 }),
      lab: part(nk, slab(0.8 + (i % 3) * 0.28, 0.1, 0.05, STEEL, { roughness: 0.4 }, 0.05), { d: 0.47 + i * 0.07 }),
      no: part(nk, dsk(0.25, 0.1, HEX.coral, { roughness: 0.25 }), { d: 0.5 + i * 0.07 }),
      not: part(nk, decal(0.34, 0.34, xWhite), { d: 0.52 + i * 0.07 })
    }));
    nk.fill = function (p, t) {
      sway(nk, t, 0.06, 0.3, 0.14);
      put(NK.panel, 0, 0, 0); put(NK.av, -1.1, 1.85, 0.2); put(NK.avi, -1.1, 1.85, 0.3);
      put(NK.nick, 0.5, 1.85, 0.2); put(NK.nbar, 0.0, 1.85, 0.3); put(NK.ok, 1.35, 1.85, 0.3, 1 + 0.08 * Math.sin(t * 2.5)); put(NK.okt, 1.35, 1.85, 0.37);
      FIELDS.forEach((f, i) => {
        const y = 0.65 - i * 0.74, q = pop(p, 0.12 + i * 0.13, 0.12), on = clamp(q, 0, 1);
        tint(f.row, STEEL2, 0xE9E5DB, on);
        put(f.row, 0, y, 0.15); put(f.lab, -1.45 + (0.8 + (i % 3) * 0.28) / 2, y, 0.21);
        put(f.no, 1.25, y, 0.24, q); put(f.not, 1.25, y, 0.31, q);
      });
    };

    /* ================================================================== 05 · local: a phone with a shield, and its records */
    const lc = actor('local', { W: 6, H: 5.2, k: 1, km: 1, gy: -2.55, gw: 4, gc: 0xBFEBD3, gs: 9, sh: 1 });
    /* the same iPhone as the feature tour (js/stage-features.js leaves its parts in k.phoneKit); its screen lists my records, each with a small lock */
    const PK = k.phoneKit, LW = 2.0, LH = 4.16, LD = 0.18, LSW = LW - 0.13, LSH = LH - 0.13, LCW = 520, LCH = Math.round(LCW * LSH / LSW);
    const LNAME = { ko: { title: '내 기록', sub: '광고에 쓰지 않아요', rows: ['하루 체크인', 'SOS 기록', '코치와의 대화', '나의 vape'] },
                    en: { title: 'My records', sub: 'Never used for ads', rows: ['Check-ins', 'SOS sessions', 'Coach chats', 'My Vape'] } };
    PK.fontsFor(LNAME.ko.title + LNAME.ko.sub + LNAME.ko.rows.join('') + LNAME.en.title + LNAME.en.sub + LNAME.en.rows.join(''));
    const localScreen = PK.lcv(LCW, LCH, (g, w, h, L) => {
      const n = LNAME[L];
      rr(g, 0, 0, w, h, 56); g.clip();
      g.fillStyle = '#F3F5F3'; g.fillRect(0, 0, w, h);
      PK.statusBar(g, w, false);
      g.fillStyle = '#DCEEDF'; rr(g, w / 2 - 64, 150, 128, 128, 34); g.fill(); ico(g, ICO.lock, w / 2 - 34, 180, 68, '#0B7A4B', 2);
      PK.txt(g, n.title, w / 2, 350, 50, 800, '#101614', 'center'); PK.txt(g, n.sub, w / 2, 396, 25, 500, '#656D67', 'center');
      const ic = [ICO.checkin, ICO.sos, ICO.coach, ICO.vape];
      n.rows.forEach((label, i) => {
        const y = 450 + i * 104;
        g.save(); g.shadowColor = 'rgba(16,22,20,.07)'; g.shadowBlur = 12; g.shadowOffsetY = 3; g.fillStyle = '#fff'; rr(g, 30, y, w - 60, 88, 22); g.fill(); g.restore();
        g.fillStyle = '#DCEEDF'; rr(g, 50, y + 16, 56, 56, 16); g.fill(); ico(g, ic[i], 62, y + 28, 32, '#0B7A4B', 2.1);
        PK.txt(g, label, 128, y + 54, 27, 700, '#101614'); ico(g, ICO.lock, w - 84, y + 30, 28, '#8A928C', 2);
      });
      g.fillStyle = '#101614'; rr(g, w / 2 - 80, h - 26, 160, 9, 4.5); g.fill();
    });
    const shieldGeo = (() => {
      const s = new T.Shape(); s.moveTo(0, 1.35);
      s.bezierCurveTo(0.3, 1.1, 0.75, 1.0, 1.1, 1.0); s.lineTo(1.1, 0.25); s.bezierCurveTo(1.1, -0.6, 0.6, -1.05, 0, -1.4);
      s.bezierCurveTo(-0.6, -1.05, -1.1, -0.6, -1.1, 0.25); s.lineTo(-1.1, 1.0); s.bezierCurveTo(-0.75, 1.0, -0.3, 1.1, 0, 1.35);
      const g = new T.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 8, curveSegments: 14 });
      g.center(); return smooth(g);
    })();
    const LC = {
      body: part(lc, PK.iphone(LW, LH, LD), { ex: [0, -0.3, 0], d: 0.1 }),
      screen: part(lc, decal(LSW, LSH, localScreen), { ex: [0, 0, 0.8], d: 0.4 }),
      glare: part(lc, PK.glare(LSW, LSH, 56 / LCW), { d: 0.45 }),
      shield: part(lc, mesh(shieldGeo, mat(HEX.green, { roughness: 0.2, clearcoat: 1, emissive: HEX.green, emissiveIntensity: 0.08 })), { d: 0.7 }),
      sc: part(lc, decal(0.9, 0.9, tickWhite), { d: 0.75 })
    };
    LC.screen.mesh.renderOrder = 1; LC.glare.mesh.renderOrder = 2;
    const DISC = [HEX.mint3, HEX.amber, HEX.mint].map((c, i) => part(lc, mesh(new T.CylinderGeometry(0.62, 0.62, 0.22, 44), mat(c, { roughness: 0.22 })), { d: 0.8 + i * 0.05 }));
    lc.fill = function (p, t) {
      sway(lc, t, 0.04, 0.3, 0.18);
      put(LC.body, 0.5, 0, 0, 1, 0, 0, -0.04); put(LC.screen, 0.5, 0, PK.faceZ(LD), 1, 0, 0, -0.04); put(LC.glare, 0.5, 0, PK.faceZ(LD) + 0.004, 1, 0, 0, -0.04);
      const gm = LC.glare.mesh.material.map; if (gm) gm.offset.set(0.2 - lc.root.rotation.y * 0.9 + Math.sin(t * 0.3) * 0.04, 0.2 + lc.root.rotation.x * 0.6);
      const sp = pop(p, 0.3, 0.2);
      put(LC.shield, 2.0, -1.0 + bob(t, 1, 0.05), 0.8, 0.82 * sp, 0, -0.25, 0); put(LC.sc, 2.0, -1.0 + bob(t, 1, 0.05), 1.07, 0.82 * sp, 0, -0.25, 0);
      DISC.forEach((d, i) => { const f = sstep(0.05 + i * 0.1, 0.5 + i * 0.1, p); put(d, lerp(-3.0, -1.9, f), 1.5 - i * 0.62 + bob(t, i * 1.3, 0.05), 0.2 + 0.3 * f, 1, 0.5, 0, 0.1); });
    };

    /* ================================================================== 05 · help: three phone numbers in front of a heart */
    const hp = actor('help', { W: 5, H: 5, k: 1, km: 1, gy: -2.5, gw: 3.8, gc: 0xFFC9B8, gs: 9, sh: 1 });
    const phoneTex = (num, fg) => cv(512, 128, (g) => { ico(g, ICO.phone, 36, 36, 56, fg, 2.4); g.fillStyle = fg; g.font = '800 62px ' + BIG; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(num, 124, 68); });
    const CHIPS = [['1388', HEX.mint3, '#17201C'], ['1544-9030', HEX.coral, '#FFFFFF'], ['119', INK, '#A9EBCB']];
    const HP = { heart: part(hp, mesh(heartGeo, mat(HEX.coral2, { roughness: 0.2, clearcoat: 1, emissive: HEX.coral2, emissiveIntensity: 0.1 })), { d: 0.2 }) };
    const HC = CHIPS.map((c, i) => ({ body: part(hp, slab(3.3, 0.9, 0.3, c[1], { roughness: 0.25 }, 0.44), { d: 0.5 + i * 0.12 }), tx: part(hp, decal(3.0, 0.75, phoneTex(c[0], c[2])), { d: 0.55 + i * 0.12 }) }));
    hp.fill = function (p, t) {
      sway(hp, t, 0.06, 0.28, 0.14);
      const ph = (t % 1.25) / 1.25, beat = Math.exp(-ph * 9) * 0.1 + Math.exp(-Math.pow((ph - 0.3) * 9, 2)) * 0.06;
      put(HP.heart, 0, 0.35, -0.5, 0.95 + beat, 0, Math.sin(t * 0.6) * 0.1, 0);
      HC.forEach((c, i) => {
        const a = 0.1 + i * 0.2, f = eBack(clamp((p - a) / 0.2, 0, 1)), x = [-0.45, 0.4, -0.25][i] + (1 - f) * 2.6, y = [1.25, 0.1, -1.05][i] + bob(t, i * 1.4, 0.04), rz = [0.05, -0.04, 0.03][i];
        put(c.body, x, y, 0.55, 1, 0, 0, rz); put(c.tx, x, y, 0.72, 1, 0, 0, rz);
      });
    };

    /* ================================================================== 06 · faqq: a big question bubble */
    const fq = actor('faqq', { W: 5.6, H: 5.2, k: 1, km: 1, gy: -2.5, gw: 3.8, gc: 0xBFEBD3, gs: 9, sh: 1 });
    const FQ = {
      bub: part(fq, slab(3.7, 2.9, 0.6, HEX.mint3, { roughness: 0.22 }, 1.0), { d: 0.1 }),
      tail: part(fq, slab(0.85, 0.85, 0.5, HEX.mint3, { roughness: 0.22 }, 0.2), { d: 0.12 }),
      q: part(fq, decal(2.5, 2.5, txt('?', 190, '#FFFFFF')), { d: 0.3 }),
      b2: part(fq, slab(1.8, 1.25, 0.42, HEX.amber, { roughness: 0.22 }, 0.5), { d: 0.6 }),
      b3: part(fq, slab(1.4, 1.05, 0.38, HEX.coral2, { roughness: 0.22 }, 0.45), { d: 0.7 }),
      x3: part(fq, decal(0.9, 0.9, txt('!', 110, '#FFFFFF')), { d: 0.74 })
    };
    const DOT3 = [0, 1, 2].map((i) => part(fq, ball(0.1, INK, { roughness: 0.3 }), { d: 0.64 + i * 0.03 }));
    fq.fill = function (p, t) {
      sway(fq, t, 0.06, 0.3, 0.14);
      const q = 1 + 0.03 * Math.sin(t * 1.6);
      put(FQ.bub, 0, 0.45, 0, q); put(FQ.tail, -1.05, -1.1, 0, 1, 0, 0, PI / 4); put(FQ.q, 0, 0.45, 0.33, q, 0, 0, Math.sin(t * 1.3) * 0.05);
      const f2 = pop(p, 0.15, 0.2), f3 = pop(p, 0.35, 0.2);
      put(FQ.b2, 2.1, -1.55 + bob(t, 1, 0.08), 0.3, f2, 0, -0.1, -0.06); DOT3.forEach((d, i) => put(d, 1.7 + i * 0.4, -1.55 + bob(t, 1, 0.08) + Math.max(0, Math.sin(t * 6 - i * 0.9)) * 0.1, 0.55, f2));
      put(FQ.b3, -2.35, 1.9 + bob(t, 2, 0.08), 0.2, f3, 0, 0.12, 0.07); put(FQ.x3, -2.35, 1.9 + bob(t, 2, 0.08), 0.42, f3);
    };

    /* ================================================================== 06 · notmed: a medical cross is not an app */
    const nm = actor('notmed', { W: 5.2, H: 5.2, k: 1, km: 1, gy: -2.6, gw: 4, gc: 0xCFEFDD, gs: 9, sh: 1 });
    const NM = {
      t1: part(nm, slab(2.4, 2.4, 0.36, PAPER, { roughness: 0.3 }, 0.55), { d: 0.1 }),
      c1: part(nm, slab(1.3, 0.44, 0.14, HEX.green, { roughness: 0.25 }, 0.14), { d: 0.2 }),
      c2: part(nm, slab(0.44, 1.3, 0.14, HEX.green, { roughness: 0.25 }, 0.14), { d: 0.21 }),
      t2: part(nm, slab(2.4, 2.4, 0.36, INK, { roughness: 0.25 }, 0.55), { d: 0.3 }),
      ring: part(nm, mesh(new T.TorusGeometry(0.62, 0.15, 18, 56), mat(HEX.mint, { roughness: 0.2, emissive: HEX.mint, emissiveIntensity: 0.25 })), { d: 0.4 }),
      bead: part(nm, ball(0.17, HEX.coral, { emissive: HEX.coral, emissiveIntensity: 0.2 }), { d: 0.45 }),
      e1: part(nm, slab(1.15, 0.2, 0.14, INK, { roughness: 0.3 }, 0.09), { d: 0.7 }),
      e2: part(nm, slab(1.15, 0.2, 0.14, INK, { roughness: 0.3 }, 0.09), { d: 0.71 }),
      sl: part(nm, slab(1.7, 0.22, 0.16, HEX.coral, { roughness: 0.28 }, 0.1), { d: 0.75 })
    };
    nm.fill = function (p, t) {
      sway(nm, t, 0.06, 0.3, 0.14);
      put(NM.t1, -1.65, 1.5, 0.05 + bob(t, 0, 0.03), 1, 0, 0.08, 0.06); put(NM.c1, -1.65, 1.5, 0.3, 1, 0, 0.08, 0.06); put(NM.c2, -1.65, 1.5, 0.3, 1, 0, 0.08, 0.06);
      put(NM.t2, 1.65, -1.5, 0.05 + bob(t, 2, 0.03), 1, 0, -0.08, -0.06); put(NM.ring, 1.65, -1.5, 0.3, 1, 0, -0.08, 0); put(NM.bead, 1.65 + Math.cos(t * 1.4) * 0.62, -1.5 + Math.sin(t * 1.4) * 0.62, 0.35);
      const f = pop(p, 0.2, 0.2);
      put(NM.e1, 0, 0.24, 0.5, f * 0.85); put(NM.e2, 0, -0.24, 0.5, f * 0.85); put(NM.sl, 0, 0, 0.6, f * 0.85, 0, 0, -0.95);
    };

    /* ================================================================== 06 · free: a price tag with a 0, and a gift */
    const fr = actor('free', { W: 5.4, H: 5.4, k: 1, km: 1, gy: -2.7, gw: 4, gc: 0xFFE2A8, gs: 9, sh: 1 });
    const FR = {
      tag: part(fr, slab(2.7, 3.5, 0.34, HEX.amber, { roughness: 0.24 }, 0.55), { d: 0.1 }),
      hole: part(fr, mesh(new T.TorusGeometry(0.2, 0.06, 14, 40), mat(INK, { roughness: 0.3 })), { d: 0.2 }),
      str: part(fr, mesh(new T.TorusGeometry(0.62, 0.04, 10, 48, PI * 1.35), mat(INK, { roughness: 0.4 })), { d: 0.22 }),
      zero: part(fr, decal(2.2, 2.2, txt('0', 230, '#17201C')), { d: 0.3 }),
      gbox: part(fr, slab(1.7, 1.25, 1.25, HEX.coral, { roughness: 0.24 }, 0.2), { d: 0.7 }),
      glid: part(fr, slab(1.85, 0.34, 1.4, HEX.coral2, { roughness: 0.24 }, 0.14), { d: 0.74 }),
      rib1: part(fr, slab(0.3, 1.6, 1.3, HEX.mint3, { roughness: 0.24 }, 0.1), { d: 0.78 }),
      rib2: part(fr, slab(1.9, 0.3, 1.32, HEX.mint3, { roughness: 0.24 }, 0.1), { d: 0.79 }),
      bow1: part(fr, mesh(new T.TorusGeometry(0.24, 0.07, 12, 30), mat(HEX.mint3, { roughness: 0.24 })), { d: 0.82 }),
      bow2: part(fr, mesh(new T.TorusGeometry(0.24, 0.07, 12, 30), mat(HEX.mint3, { roughness: 0.24 })), { d: 0.83 })
    };
    const FS = [0, 1, 2].map((i) => part(fr, twinkle([HEX.coral, HEX.mint3, HEX.green][i]), { d: 0.9 + i * 0.03 }));
    fr.fill = function (p, t) {
      sway(fr, t, 0.06, 0.3, 0.14);
      const ang = 0.12 + (Math.sin(t * 0.9) * 0.07 + 0.1) * 0.4, ca = Math.cos(ang), sa = Math.sin(ang), tx = 0.35, ty = 0.35;
      const at2 = (dx, dy) => [tx + dx * ca - dy * sa, ty + dx * sa + dy * ca];                // a point on the tilted tag
      const h0 = at2(-0.19, 1.33), z0 = at2(0.05, -0.15), s0 = at2(-0.1, 1.7);
      put(FR.tag, tx, ty, 0, 1, 0, 0, ang); put(FR.hole, h0[0], h0[1], 0.2, 1, 0, 0, ang);
      put(FR.str, s0[0], s0[1], 0.1, 1, 0, 0, 0.5 + ang); put(FR.zero, z0[0], z0[1], 0.2, 1 + 0.04 * Math.sin(t * 2), 0, 0, ang);
      const g = pop(p, 0.2, 0.22), gy = -1.9 + bob(t, 1, 0.06), gx = -1.55;
      put(FR.gbox, gx, gy, 0.7, g, 0.1, 0.4, 0); put(FR.glid, gx, gy + 0.75 + 0.2 * Math.max(0, Math.sin(t * 1.6)), 0.7, g, 0.1, 0.4, 0);
      put(FR.rib1, gx, gy + 0.1, 0.7, g, 0.1, 0.4, 0); put(FR.rib2, gx, gy + 0.78, 0.7, g, 0.1, 0.4, 0);
      put(FR.bow1, gx - 0.22, gy + 1.15, 0.7, g, 0, 0.4, 0.5); put(FR.bow2, gx + 0.22, gy + 1.15, 0.7, g, 0, 0.4, -0.5);
      FS.forEach((s, i) => put(s, [2.3, -0.6, 2.2][i], [1.9, -0.7, -1.7][i] + bob(t, i * 2, 0.1), 0.5, pop(p, 0.45 + i * 0.1, 0.14) * (0.8 + 0.2 * Math.sin(t * 3 + i)), 0, 0, t * 0.6 + i));
    };

    /* ================================================================== 06 · rules: a gear, a reply and a few rules */
    const ru = actor('rules', { W: 6, H: 5, k: 1, km: 1, gy: -2.45, gw: 4.4, gc: 0xBFEBD3, gs: 9, sh: 1 });
    const gearGeo = (() => {
      const sh = new T.Shape(), n = 10, R = 1.15, tl = 0.28;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU, w = TAU / n;
        [[R, a], [R + tl, a + w * 0.18], [R + tl, a + w * 0.42], [R, a + w * 0.6]].forEach((q, j) => { const x = Math.cos(q[1]) * q[0], y = Math.sin(q[1]) * q[0]; if (!i && !j) sh.moveTo(x, y); else sh.lineTo(x, y); });
      }
      sh.closePath();
      const g = new T.ExtrudeGeometry(sh, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3, curveSegments: 1 });
      g.center(); return g;
    })();
    const RU = {
      gear: part(ru, mesh(gearGeo, mat(HEX.steel, { metalness: 0.65, roughness: 0.28, clearcoat: 0.4 })), { d: 0.1 }),
      hub: part(ru, mesh(coin(0.55, 0.2, 0.09), mat(HEX.mint3, { roughness: 0.22 })), { d: 0.2 }),
      bub: part(ru, slab(2.8, 1.45, 0.4, HEX.mint3, { roughness: 0.25 }, 0.6), { d: 0.4 }),
      btail: part(ru, slab(0.5, 0.5, 0.36, HEX.mint3, { roughness: 0.25 }, 0.12), { d: 0.42 }),
      a1: part(ru, slab(1.9, 0.17, 0.08, INK, { roughness: 0.4 }, 0.09), { d: 0.5 }),
      a2: part(ru, slab(1.2, 0.17, 0.08, INK, { roughness: 0.4 }, 0.09), { d: 0.52 }),
      rc: part(ru, slab(2.3, 2.3, 0.24, PAPER, { roughness: 0.34 }, 0.3), { d: 0.6 })
    };
    const RR = [0, 1, 2].map((i) => ({
      a: part(ru, ball(0.14, STEEL, { roughness: 0.25 }), { d: 0.65 + i * 0.05 }),
      ar: part(ru, mesh(new T.ConeGeometry(0.1, 0.24, 3).rotateZ(-PI / 2), mat(STEEL, { roughness: 0.3 })), { d: 0.67 + i * 0.05 }),
      b: part(ru, ball(0.17, STEEL, { roughness: 0.25 }), { d: 0.69 + i * 0.05 })
    }));
    ru.fill = function (p, t) {
      sway(ru, t, 0.05, 0.3, 0.14);
      put(RU.gear, -1.45, -0.35, 0, 1, 0, 0, t * 0.35 + p * 2.2); put(RU.hub, -1.45, -0.35, 0.26);
      put(RU.bub, 1.05, 1.5 + bob(t, 1, 0.05), 0.1, 1, 0, 0, 0.02); put(RU.btail, 0.0, 0.95 + bob(t, 1, 0.05), 0.1, 1, 0, 0, PI / 4);
      const ans = sstep(0.1, 0.35, p);
      put(RU.a1, 0.65 + 0.9 * ans - 0.9, 1.7 + bob(t, 1, 0.05), 0.34, SL(Math.max(1e-3, ans), 1, 1)); put(RU.a2, 0.4 + 0.6 * ans - 0.6, 1.3 + bob(t, 1, 0.05), 0.34, SL(Math.max(1e-3, ans), 1, 1));
      put(RU.rc, 1.5, -1.1, 0, 1, 0, -0.1, -0.04);
      RR.forEach((r, i) => {
        const y = -0.45 - i * 0.7, f = sstep(0.25 + i * 0.18, 0.4 + i * 0.18, p);
        tint(r.a, STEEL, HEX.mint3, f); tint(r.b, STEEL, HEX.green, f); tint(r.ar, STEEL, HEX.mint3, f);
        put(r.a, 0.85, y, 0.3); put(r.ar, 1.4, y, 0.3); put(r.b, 2.1, y, 0.3, 1 + 0.35 * Math.sin(PI * f));
      });
    };

    /* ================================================================== 06 · teen14: a 14+ coin, a guide and two bubbles */
    const tn = actor('teen14', { W: 5.6, H: 5.2, k: 1, km: 1, gy: -2.5, gw: 4, gc: 0xFFC9B8, gs: 9, sh: 1 });
    const TN = {
      coin: part(tn, mesh(coin(1.7, 0.4, 0.17), mat(HEX.coral, { roughness: 0.22, emissive: HEX.coral, emissiveIntensity: 0.08 })), { d: 0.1 }),
      rim: part(tn, mesh(new T.TorusGeometry(1.42, 0.06, 12, 80), mat(PAPER, { roughness: 0.3 })), { d: 0.2 }),
      num: part(tn, decal(2.3, 2.3, txt('14+', 112, '#FFFFFF')), { d: 0.3 }),
      book: part(tn, book(1.9, 0.42, 1.5, HEX.mint3), { d: 0.7 }),
      b1: part(tn, slab(1.7, 1.15, 0.38, HEX.mint, { roughness: 0.25 }, 0.5), { d: 0.8 }),
      b2: part(tn, slab(1.3, 0.95, 0.34, HEX.amber, { roughness: 0.25 }, 0.45), { d: 0.86 })
    };
    const TD = [0, 1, 2].map((i) => part(tn, ball(0.09, INK, { roughness: 0.3 }), { d: 0.84 + i * 0.02 }));
    tn.fill = function (p, t) {
      sway(tn, t, 0.06, 0.3, 0.14);
      put(TN.coin, 0, 0.25, 0, 1, 0, Math.sin(t * 0.8) * 0.15, 0); put(TN.rim, 0, 0.25, 0.22, 1, 0, Math.sin(t * 0.8) * 0.15, 0); put(TN.num, 0, 0.25, 0.215, 1 + 0.03 * Math.sin(t * 2), 0, Math.sin(t * 0.8) * 0.15, 0);
      put(TN.book, -2.05, -1.9, 0.5, pop(p, 0.2, 0.2), -0.75, 0.35, 0.06);
      const f1 = pop(p, 0.4, 0.18), f2 = pop(p, 0.58, 0.18);
      put(TN.b1, 2.2, 1.95 + bob(t, 1, 0.07), 0.3, f1, 0, -0.12, -0.05);
      TD.forEach((d, i) => put(d, 1.8 + i * 0.4, 1.95 + bob(t, 1, 0.07) + Math.max(0, Math.sin(t * 6 - i * 0.9)) * 0.1, 0.55, f1));
      put(TN.b2, 2.35, -1.6 + bob(t, 2, 0.07), 0.3, f2, 0, -0.12, 0.05);
    };

    /* ================================================================== 06 · backup: a file sliding into a tray */
    const bk = actor('backup', { W: 5, H: 5.4, k: 1, km: 1, gy: -2.65, gw: 4, gc: 0xCFEFDD, gs: 9, sh: 1 });
    const fileTex = cv(256, 320, (g, w, h) => {
      rr(g, 0, 0, w, h, 24); g.clip(); g.fillStyle = '#FFFBF3'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#A9EBCB'; rr(g, 28, 30, 110, 30, 15); g.fill();
      g.fillStyle = 'rgba(23,32,28,.18)'; [[28, 100, 200], [28, 136, 170], [28, 172, 200], [28, 208, 120], [28, 244, 180]].forEach((q) => { rr(g, q[0], q[1], q[2], 16, 8); g.fill(); });
    });
    const BK = {
      floor: part(bk, slab(3.4, 0.3, 1.7, HEX.mint, { roughness: 0.3 }, 0.14), { d: 0.1 }),
      wl: part(bk, slab(0.3, 1.0, 1.7, HEX.mint, { roughness: 0.3 }, 0.14), { d: 0.12 }),
      wr: part(bk, slab(0.3, 1.0, 1.7, HEX.mint, { roughness: 0.3 }, 0.14), { d: 0.12 }),
      wb: part(bk, slab(3.4, 1.0, 0.3, HEX.mint3, { roughness: 0.3 }, 0.14), { d: 0.14 }),
      wf: part(bk, slab(3.4, 0.95, 0.3, HEX.mint, { roughness: 0.3 }, 0.14), { d: 0.5 }),
      file: part(bk, grp([mesh(bx(1.7, 2.1, 0.12, 0.14, 4), mat(PAPER, { roughness: 0.4 })), at(decal(1.66, 2.06, fileTex), 0, 0, 0.07)]), { d: 0.3 }),
      sh: part(bk, mesh(new T.CylinderGeometry(0.17, 0.17, 0.8, 20), mat(HEX.green, { roughness: 0.25 })), { d: 0.8 }),
      hd: part(bk, mesh(new T.ConeGeometry(0.46, 0.62, 28).rotateX(PI), mat(HEX.green, { roughness: 0.25 })), { d: 0.82 })
    };
    bk.fill = function (p, t) {
      sway(bk, t, 0.22, 0.28, 0.12);
      const ty = -1.45;
      put(BK.floor, 0, ty, 0); put(BK.wl, -1.55, ty + 0.5, 0); put(BK.wr, 1.55, ty + 0.5, 0); put(BK.wb, 0, ty + 0.5, -0.7); put(BK.wf, 0, ty + 0.47, 0.7);
      const f = eBack(clamp((p - 0.12) / 0.6, 0, 1)), fy = lerp(2.2, -0.6, clamp(f, 0, 1.05)), ay = fy + 1.65 + Math.sin(t * 3) * 0.08;
      put(BK.file, 0, fy, 0.05 + 0.1 * (1 - clamp(f, 0, 1)), 1, 0, 0, Math.sin(t * 0.9) * 0.03);
      const af = 1 - sstep(0.7, 0.95, p);
      put(BK.sh, 0, ay + 0.4, 0.05, Math.max(1e-3, af)); put(BK.hd, 0, ay - 0.2, 0.05, Math.max(1e-3, af));
    };

    /* ================================================================== 06 · restart: a circular arrow around a sprout */
    const rs = actor('restart', { W: 5, H: 5.4, k: 1, km: 1, gy: -2.65, gw: 3.8, gc: 0xBFEBD3, gs: 9, sh: 1 });
    const stemGeo = new T.CylinderGeometry(0.06, 0.08, 1.0, 14).translate(0, 0.5, 0), leafGeo = new T.SphereGeometry(1, 24, 16);
    const RS = {
      arc: part(rs, grp([mesh(new T.TorusGeometry(1.75, 0.2, 18, 80, PI * 1.5), mat(HEX.mint3, { roughness: 0.2 })), at(mesh(new T.ConeGeometry(0.5, 0.78, 32), mat(HEX.mint3, { roughness: 0.2 })), 0.32, -1.75, 0, 0, 0, -PI / 2)]), { d: 0.1 }),
      mound: part(rs, mesh(new T.CylinderGeometry(0.85, 1.0, 0.3, 40), mat(HEX.mint, { roughness: 0.26 })), { d: 0.2 }),
      stem: part(rs, mesh(stemGeo, mat(HEX.green, { roughness: 0.3 })), { d: 0.5 }),
      l1: part(rs, mesh(leafGeo, mat(HEX.mint3, { roughness: 0.22 })), { d: 0.6 }),
      l2: part(rs, mesh(leafGeo, mat(HEX.green, { roughness: 0.22 })), { d: 0.65 })
    };
    const RH = part(rs, mesh(heartGeo, mat(HEX.coral, { roughness: 0.2, emissive: HEX.coral, emissiveIntensity: 0.1 })), { d: 0.9 });
    rs.fill = function (p, t) {
      sway(rs, t, 0.1, 0.3, 0.14);
      put(RS.arc, 0, 0.1, 0, 1, 0, 0, t * 0.55 + sstep(0, 1, p) * TAU * 0.6);
      put(RS.mound, 0, -0.75, 0.0);
      const g = clamp(0.25 + 0.75 * sstep(0.1, 0.7, p), 0, 1), sw = Math.sin(t * 1.4) * 0.05;
      put(RS.stem, 0, -0.6, 0, SL(1, g, 1), 0, 0, sw);
      put(RS.l1, -0.38 * g, -0.6 + 1.0 * g, 0.02, SL(0.42 * g, 0.16 * g, 0.28 * g), 0, 0, 0.5 + sw);
      put(RS.l2, 0.38 * g, -0.6 + 1.14 * g, 0.02, SL(0.46 * g, 0.17 * g, 0.3 * g), 0, 0, -0.55 + sw);
      put(RH, 1.95, 1.75 + bob(t, 1, 0.07), 0.2, 0.2 * pop(p, 0.55, 0.2) * (1 + 0.08 * Math.sin(t * 3)));
    };

    measure([mc, dr, mg, dm, pn, sr, nk, lc, hp, fq, nm, fr, ru, tn, bk, rs]);
  });
})();
