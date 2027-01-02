/* BREATH film — the 3D pictures of the film's pages.
 *
 * They are the introduction page's own pictures (js/stage.js, js/stage-features.js, js/stage-story.js) built again for a film: the same clay, colours and
 * small tools (PAGE3D.kit), but larger, calmer, facing us, and with one story each that runs once on the film's clock and then rests.
 *   oring  ten pieces close into one ring        sos     the button, then the ring, the timer and the pencil rise
 *   chat   your words, three dots, an answer     month   the days fill row by row, the medal settles
 *   shelf  three books, the teen guide, cards    again   the arrow goes round once, the sprout opens
 *   lines  a heart, two phone numbers, a letter  mine    the phone with my records and the shield
 *   climb  seven steps and the flag
 * They join the page's pictures through BREATH.stageKits, so they come apart and are built like those (the change itself: tools/page3d_copy.py).
 * All of them share one measure: 1 unit = 200 film pixels, and the picture's box is 4.8 x 4 units around (0, 0).
 * Everything is a pure function of the film's time t. OBJECTS.cues: the seconds at which something happens, for the sound.
 */
(function () {
  'use strict';
  const L = window.FL, F = window.FILM, { clamp, lerp, P } = L, B = (window.BREATH = window.BREATH || {}), at = TL.at;
  const row = (id, list) => list.map((n) => at(id, n));
  const CUE = {
    press: at('sos', 2), rise: row('sos', [2.5, 3, 3.5]),
    bubbles: row('coach', [0.9, 2.5, 4.3]),                       // your words, the coach's bubble, its answer
    rows: row('journey', [1, 2, 3, 4]), medal: at('journey', 4.5),
    page: at('read', 1.5), cards: row('read', [5.7, 6.05, 6.4]),            // the middle of each card's turn; the pile comes out from behind the book at beats 3.6 to 4.6
    plates: row('help', [1, 2]), letter: at('help', 4.5),
    shield: at('kept', 2.5),
    steps: row('start', [1, 1.5, 2, 2.5, 3, 3.5, 4]), flag: at('start', 4),
  };
  window.OBJECTS = { cues: CUE, tune() {} };
  const SOFT = 'inOutSine';

  (B.stageKits = B.stageKits || []).push(function (k) {
    const S = k.shared, { T, part, actor, HEX, col, TAU } = k, { PI, bx, mesh, grp, put, SL, C0, puckGeo, coin, rr, cv, decal, ICO, ico, mat, PAPER, STEEL, INK, smooth, card } = S;
    const place = S.at, PK = k.phoneKit;
    const MINT = 0x44B989;                                        // the page's mint, a little quieter: these surfaces are large here
    const DEEP = 0x0E8A56;                                        // the deeper green: white words on it can be read
    const KO = F.lang !== 'en', FONT = PK.FONT;

    /* ---------- small tools ---------- */
    const pic = (name, o) => actor(name, Object.assign({ W: 4.8, H: 4, k: 1, km: 1, gy: -2.02, gw: 3.6, gc: 0xffffff, gs: 1, sh: 1 }, o));
    /* a piece and the short way it goes when the picture comes apart (x, y, z in units); d: 0 comes first and goes last */
    const piece = (a, m, d, x, y, z) => { const p = part(a, m, { d }); p.far = 1; p.sc.set(x || 0, y || 0, z || 0); p.turn = 0.12; return p; };
    /* a piece that joins a picture while it stands comes in like a card laid down: nearly its full size, clear in the first third of its short way (growing
       out of a dot would look like a pop) */
    const see = (pt, v) => {
      if (!pt.skins) { pt.skins = []; pt.mesh.traverse((m) => { if (m.material) { m.material.transparent = true; pt.skins.push([m.material, m.material.opacity]); } }); }
      pt.skins.forEach((q) => { q[0].opacity = q[1] * v; }); if (v < 0.004) pt.hs.setScalar(1e-4);
    };
    /* how a picture stands: turned a little, floating very slightly */
    const stand = (a, t, rx, ry, ox, oy, amp) => {
      const q = amp == null ? 1 : amp;
      a.root.rotation.set(rx + Math.sin(t * 0.5) * 0.014 * q, ry + Math.sin(t * 0.42) * 0.045 * q, 0); a.root.position.set(ox || 0, (oy || 0) + Math.sin(t * 0.9) * 0.02 * q, 0);
    };
    /* words on a surface: painted when the first frame is drawn, because only then every letter of the typeface is in */
    const late = [], wake = () => { while (late.length) late.shift()(); };
    const words = (w, h, draw) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16;
      late.push(() => { draw(c.getContext('2d'), w, h); t.needsUpdate = true; }); return t;
    };
    const write = (g, s, x, y, size, weight, color, align, track) => {
      F.extraText.indexOf(s) < 0 && F.extraText.push(s);
      g.font = `${weight} ${size}px ${FONT}`; g.letterSpacing = (track == null ? -0.02 : track) * size + 'px'; g.fillStyle = color; g.textAlign = align || 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, x, y);
    };
    const say = (...s) => s.forEach((x) => F.extraText.push(x));

    /* a piece of a round tube, its middle at (0, 0, 0); half: half its length as an angle, may change every frame. edge: how soft its flat ends are (units);
       left out, the ends are round */
    const arc = (R, r, nU, nV, edge) => {
      const E = [], M = 10; for (let m = 1; m <= M; m++) { const a = m / M * PI / 2, e = edge || r; E.push([e * Math.sin(a) / R, 1 - (e / r) * (1 - Math.cos(a)), Math.cos(a), Math.sin(a)]); } if (edge) E.push([edge / R, 0, 0, 1]);      // the end: how far out, how thick, which way it looks
      const nR = nU + 1 + 2 * E.length, turnOf = new Float32Array(nR), n = nR * nV, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = [], g = new T.BufferGeometry(); let last = null;
      for (let i = 0; i < nR - 1; i++) for (let j = 0; j < nV; j++) { const j2 = (j + 1) % nV, a = i * nV + j, b = a + nV, c = (i + 1) * nV + j2, d = i * nV + j2; idx.push(a, b, d, b, c, d); }
      g.setIndex(idx); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3));
      const set = (half) => {
        if (half === last) return; last = half;
        for (let i = 0; i < nR; i++) {
          const k0 = i < E.length ? E.length - 1 - i : i > nU + E.length ? i - nU - E.length - 1 : -1, s = i < E.length ? -1 : 1, e = k0 < 0 ? [0, 1, 1, 0] : E[k0];
          const th = turnOf[i] = k0 < 0 ? lerp(-half, half, (i - E.length) / nU) : s * (half + e[0]), ct = Math.cos(th), st = Math.sin(th);
          for (let j = 0; j < nV; j++) {
            const ph = j / nV * TAU, cp = Math.cos(ph), sp = Math.sin(ph), o = (i * nV + j) * 3, far = R + r * e[1] * cp;
            pos[o] = ct * far - R; pos[o + 1] = st * far; pos[o + 2] = r * e[1] * sp;
            nor[o] = e[2] * cp * ct - s * e[3] * st; nor[o + 1] = e[2] * cp * st + s * e[3] * ct; nor[o + 2] = e[2] * sp;
          }
        }
        g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
      };
      set(0.1); g.boundingSphere = new T.Sphere(new T.Vector3(), R * 2.5);
      /* the middle of the piece in one colour, w to each side, softly going over into the other */
      const paint = (a, b, w) => {
        if (!g.attributes.color) g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
        const c = g.attributes.color; for (let i = 0; i < nR; i++) { C0.copy(b).lerp(a, 1 - L.smooth(w - 0.09, w + 0.09, Math.abs(turnOf[i]))); for (let j = 0; j < nV; j++) c.setXYZ(i * nV + j, C0.r, C0.g, C0.b); } c.needsUpdate = true;
      };
      return { g, set, paint };
    };
    /* a soft bar that grows to the right from (0, 0, 0): a line of writing */
    const bar = (h, d, m) => {
      const g = k.box(1, h, d, Math.min(h, d) * 0.46, 4), base = Float32Array.from(g.attributes.position.array), p = g.attributes.position, me = mesh(g, m); let last = null; me.frustumCulled = false;
      me.len = (len) => { const w = Math.max(h, len); if (w !== last) { last = w; for (let i = 0; i < p.count; i++) { const x = base[i * 3]; p.setX(i, x < 0 ? x + 0.5 : x - 0.5 + w); } p.needsUpdate = true; } return clamp(len / h); };
      return me;
    };

    /* ================================================================== oring: ten pieces close ranks and become one ring */
    const og = pic('oring', { sh: 0 });
    const ON = 10, OR = 1.323, OT = 0.227, OP = TAU / ON, tube = arc(OR, OT, 20, 36, 0.085), first = arc(OR, OT, 60, 36, 0.085), FIRST = 3; first.paint(col.coral, col.green, 1);
    const OS = []; for (let j = 0; j < ON; j++) { const a = j * OP; OS.push(piece(og, mesh(j === FIRST ? first.g : tube.g, mat(j === FIRST ? 0xffffff : HEX.green, { roughness: 0.24, vertexColors: j === FIRST })), 0.3 * L.rand(j, 4), Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.1)); }
    og.fill = function (p, t) {
      const end = t > at('start'), q = end ? lerp(0.18, 1, P(t, at('try', -0.5), at('try', 1.7), SOFT)) : P(t, at('what', -1.2), at('what', 3.5), SOFT) * (1 - 0.55 * P(t, at('what', 5.4), at('what', 6.8), SOFT));
      const apart = 1 - q, near = OR + 0.2 * apart, half = lerp(0.152, OP / 2, q); tube.set(half); first.set(half);
      first.paint(col.coral, col.green, end ? -1 : lerp(0.5, -0.1, P(t, at('what', 1.7), at('what', 3.7), SOFT)));           // the green of its neighbours closes over the coral one
      const wide = end ? 0.968 * (1 + 0.03 * Math.sin(PI * P(t, at('try', 2), at('try', 7.4), SOFT))) : 1, turn = end ? -0.3 * (1 - P(t, at('try', -0.6), at('try', 2), SOFT)) : -0.5 * (1 - P(t, at('what', -1.2), at('what', 4), SOFT));
      stand(og, t, 0.13, -0.15, 0, 0, end ? 0 : 0.5); og.root.scale.setScalar(wide);
      OS.forEach((s, j) => { const a = j * OP + turn + 0.1; put(s, Math.cos(a) * near, Math.sin(a) * near, 0, 1, 0, 0, a); });
    };

    /* ================================================================== sos: one slow press, and the three kinds of help rise */
    const so = pic('ssos', { gy: -1.9, gw: 4.0 });
    const timer = (() => {
      const face = cv(512, 512, (g) => {
        g.fillStyle = '#FFFBF3'; g.beginPath(); g.arc(256, 256, 250, 0, TAU); g.fill();
        g.strokeStyle = '#19B374'; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.arc(256, 256, 186, -PI / 2, PI * 0.62); g.stroke();
      });
      const hand = place(mesh(k.box(0.06, 0.3, 0.05, 0.022, 3).translate(0, 0.11, 0), mat(INK, { roughness: 0.35 })), 0, 0, 0.17);
      const g = grp([mesh(coin(0.5, 0.24, 0.1), mat(DEEP, { roughness: 0.26 })), place(decal(0.82, 0.82, face), 0, 0, 0.126), hand, place(mesh(k.box(0.16, 0.16, 0.14, 0.05, 4), mat(DEEP, { roughness: 0.26 })), 0, 0.55, 0)]);
      g.hand = hand; return g;
    })();
    const pencil = (() => {
      const wood = mat(0xFFE9C9, { roughness: 0.5 }), y = mat(HEX.amber, { roughness: 0.28 });
      return grp([mesh(new T.CylinderGeometry(0.15, 0.15, 0.84, 6), y), place(mesh(new T.ConeGeometry(0.15, 0.3, 6), wood), 0, -0.57, 0, PI), place(mesh(new T.ConeGeometry(0.056, 0.112, 12), mat(INK, { roughness: 0.3 })), 0, -0.668, 0, PI), place(mesh(new T.CylinderGeometry(0.155, 0.155, 0.1, 24), mat(STEEL, { metalness: 0.6, roughness: 0.3 })), 0, 0.46, 0), place(mesh(new T.CapsuleGeometry(0.145, 0.06, 8, 24), mat(HEX.coral2, { roughness: 0.4 })), 0, 0.55, 0)]);
    })();
    say('SOS');
    const SO = {
      plate: piece(so, mesh(puckGeo(2.1, 0.32, 0.15), mat(0x86C9A6, { roughness: 0.46, envMapIntensity: 0.7 })), 0, 0, -0.2, 0),
      rim: piece(so, mesh(new T.TorusGeometry(1.27, 0.11, 24, 96).rotateX(PI / 2), mat(INK, { roughness: 0.24 })), 0.2, 0, 0.1, 0),
      btn: piece(so, grp([mesh(puckGeo(1.13, 0.6, 0.24), mat(0xFB5A3B, { roughness: 0.34, envMapIntensity: 0.75 })), place(decal(1.8, 1.05, words(1024, 512, (g, w, h) => write(g, 'SOS', w / 2, h / 2 + 112, 320, 800, '#fff', 'center', 0))), 0, 0.305, 0, -PI / 2)]), 0.3, 0, 0.3, 0),
      ring: piece(so, mesh(new T.TorusGeometry(0.34, 0.115, 24, 72), mat(HEX.green, { roughness: 0.22 })), 0.6, -0.3, 0.1, 0),
      timer: piece(so, timer, 0.75, 0, 0.2, 0), pencil: piece(so, pencil, 0.9, 0.3, 0.1, 0),
    };
    so.fill = function (p, t) {
      wake(); const TX = 0.6; stand(so, t, TX, 0.03, 0.05, -0.6);
      const c = CUE.press, down = P(t, c - 0.3, c + 0.02, SOFT) * (1 - P(t, c + 0.1, c + 0.55, SOFT)), up = CUE.rise.map((r) => P(t, r - 0.25, r + 0.36, SOFT)), face = -TX + 0.08;
      put(SO.plate, 0, 0, 0); put(SO.rim, 0, 0.2, 0); put(SO.btn, 0, 0.44 - 0.17 * down, 0);
      put(SO.ring, -1.68, 0.62 + 0.62 * up[0], 0.1, 1 + 0.12 * up[0], face, 0.3, 0);
      put(SO.timer, 0, 0.74 + 0.58 * up[1], -1.62, 1 + 0.1 * up[1], face, 0, 0); timer.hand.rotation.z = -0.5 - 0.35 * Math.max(0, t - at('sos')) ;
      put(SO.pencil, 1.76, 0.86 + 0.58 * up[2], 0.1, 1 + 0.1 * up[2], face, 0.25, -0.5);
    };

    /* ================================================================== chat: your words, three dots, a calm answer */
    const ch = pic('chat', { gy: -1.98, gw: 3.6 });
    /* a speech bubble in one piece, its tail grown out of the lower corner (side 1: right, -1: left) */
    const bubble = (w, h, r, side) => {
      const s = new T.Shape(), x = w / 2, y = h / 2, X = (v) => v * side;
      s.moveTo(X(-x + r), -y); s.lineTo(X(x - 0.72), -y);
      s.bezierCurveTo(X(x - 0.5), -y - 0.02, X(x - 0.22), -y - 0.12, X(x + 0.02), -y - 0.27);
      s.bezierCurveTo(X(x + 0.07), -y - 0.3, X(x + 0.11), -y - 0.27, X(x + 0.09), -y - 0.21);
      s.bezierCurveTo(X(x + 0.01), -y + 0.02, X(x), -y + 0.18, X(x), -y + 0.5);
      s.lineTo(X(x), y - r); s.quadraticCurveTo(X(x), y, X(x - r), y); s.lineTo(X(-x + r), y); s.quadraticCurveTo(X(-x), y, X(-x), y - r); s.lineTo(X(-x), -y + r); s.quadraticCurveTo(X(-x), -y, X(-x + r), -y);
      const g = new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.1, bevelSegments: 9, curveSegments: 24 }); g.translate(0, 0, -0.08); return smooth(g);
    };
    const faceTex = cv(512, 512, (g) => {
      g.scale(2, 2); g.fillStyle = '#17201C'; [88, 168].forEach((x) => { g.beginPath(); g.ellipse(x, 112, 14, 22, 0, 0, TAU); g.fill(); });
      g.strokeStyle = '#17201C'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.arc(128, 146, 44, 0.2 * PI, 0.8 * PI); g.stroke();
    });
    const white = () => mat(PAPER, { roughness: 0.42 }), dark = () => mat(INK, { roughness: 0.42 });
    /* the writing is part of its bubble, so the two never part */
    const M1 = bar(0.17, 0.18, white()), M2 = bar(0.17, 0.18, white()), A1 = bar(0.18, 0.18, dark()), A2 = bar(0.18, 0.18, dark()), DOT = [0, 1, 2].map(() => mesh(new T.SphereGeometry(0.125, 28, 20), white()));
    const CH = {
      mine: piece(ch, grp([mesh(bubble(2.75, 1.15, 0.36, 1), mat(INK, { roughness: 0.32 })), place(M1, -1.0, 0.17, 0.22), place(M2, -1.0, -0.19, 0.22)]), 0.1, 0.3, 0.15, 0),
      its: piece(ch, grp([mesh(bubble(3.05, 1.35, 0.36, -1), mat(MINT, { roughness: 0.32 })), place(A1, -1.08, 0.2, 0.22), place(A2, -1.08, -0.2, 0.22)].concat(DOT)), 0, 0.2, -0.15, 0),
      av: piece(ch, grp([mesh(new T.SphereGeometry(0.5, 48, 32), mat(HEX.coral2, { roughness: 0.3 })), place(decal(0.8, 0.8, faceTex), 0, 0, 0.5)]), 0.1, -0.3, -0.1, 0),
    };
    const line = (m, len) => { m.scale.setScalar(Math.max(1e-3, m.len(len))); };
    ch.fill = function (p, t) {
      stand(ch, t, 0.1, -0.13, -0.02, 0.06);
      const A = (n) => at('coach', n), [c1, c2, c3] = CUE.bubbles;
      put(CH.mine, 0.72, 0.98, 0); line(M1, 1.95 * P(t, c1, c1 + 0.6, SOFT)); line(M2, 1.2 * P(t, c1 + 0.5, c1 + 0.95, SOFT));
      /* the coach's bubble grows out of its tail, beside its face */
      const g = lerp(0.3, 1, P(t, c2 - 0.3, c2 + 0.35, SOFT)), tx = -1.16, ty = -1.68;
      put(CH.its, lerp(tx, 0.44, g), lerp(ty, -0.82, g), 0, g); see(CH.its, P(t, c2 - 0.3, c2 - 0.05, SOFT)); put(CH.av, -1.75, -1.3, 0.1, 1, 0.02, 0.12, 0);
      /* three dots, each lifted once, then the answer */
      DOT.forEach((d, i) => {
        const a = A(3 + i * 0.25), on = P(t, a - 0.12, a + 0.2, SOFT) * (1 - P(t, c3 - 0.22, c3 + 0.05, SOFT)), up = Math.sin(PI * P(t, a + 0.1, a + 0.8, SOFT));
        place(d, -0.5 + i * 0.5, 0.08 * up, 0.24); d.scale.setScalar(Math.max(1e-3, on));
      });
      line(A1, 2.16 * P(t, c3, c3 + 0.65, SOFT)); line(A2, 1.4 * P(t, c3 + 0.55, c3 + 1.05, SOFT));
    };

    /* ================================================================== month: a calendar filling up evenly, and a medal */
    const mo = pic('month', { gy: -2.0, gw: 3.9 });
    const star = cv(512, 512, (g) => { g.fillStyle = '#FFFBF3'; g.strokeStyle = '#FFFBF3'; g.lineJoin = 'round'; g.lineWidth = 26; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 88 : 184; g.lineTo(256 + Math.cos(a) * r, 262 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); });
    const ribbon = (c, rz) => place(mesh(bx(0.34, 0.86, 0.07, 0.05, 3), mat(c, { roughness: 0.34 })), Math.sin(rz) * 0.68, -Math.cos(rz) * 0.68, -0.06, 0, 0, rz);
    const ringPin = () => mesh(new T.CapsuleGeometry(0.075, 0.34, 8, 20), mat(HEX.steel, { metalness: 0.9, roughness: 0.28 }));
    const MO = {
      board: piece(mo, grp([mesh(bx(4.2, 3.3, 0.26, 0.11, 6), mat(PAPER, { roughness: 0.4 })), place(mesh(bx(4.2, 0.72, 0.3, 0.11, 6), mat(MINT, { roughness: 0.32 })), 0, 1.31, 0), place(ringPin(), -1.1, 1.68, 0), place(ringPin(), 1.1, 1.68, 0)]), 0, 0, -0.15, 0),
      medal: piece(mo, grp([mesh(coin(0.6, 0.2, 0.09), mat(HEX.amber, { roughness: 0.26 })), place(decal(0.78, 0.78, star), 0, 0, 0.106), ribbon(HEX.coral, -0.3), ribbon(DEEP, 0.3)]), 0.95, 0.2, -0.2, 0.2),
    };
    const DAY = []; for (let i = 0; i < 28; i++) { const d = mesh(bx(0.44, 0.44, 0.1, 0.085, 4), mat(0xD3CEC0, { roughness: 0.36 })); DAY.push(d); MO.board.mesh.add(d); }
    mo.fill = function (p, t) {
      stand(mo, t, 0.1, 0.24, -0.02, -0.04);
      put(MO.board, 0, 0, 0);
      DAY.forEach((d, i) => {
        const r = (i / 7) | 0, c = i % 7, s = CUE.rows[r] + c * TL.beat / 7, f = i < 21 ? P(t, s, s + 0.36, SOFT) : 0, today = i === 21 ? P(t, CUE.rows[3], CUE.rows[3] + 0.5, SOFT) : 0;
        d.material.color.setHex(0xD3CEC0).lerp(C0.setHex(0x35C088), f).lerp(col.coral, today);
        place(d, -1.68 + c * 0.56, 0.58 - r * 0.56, 0.16 + 0.045 * (f + today));
      });
      const m = P(t, CUE.medal - 0.36, CUE.medal + 0.54, SOFT);
      put(MO.medal, lerp(1.4, 1.6, m), lerp(-0.75, -0.98, m), lerp(1.1, 0.42, m), 1, 0, lerp(-0.4, 0, m), lerp(0.3, 0, m)); see(MO.medal, P(t, CUE.medal - 0.36, CUE.medal, SOFT));
    };

    /* ================================================================== shelf: three books; the teen guide comes forward; three small cards join it */
    const sh = pic('shelf', { gy: -2.0, gw: 3.9 });
    const tome = (w, h, d, c, extra) => { const cm = mat(c, { roughness: 0.72, clearcoat: 0 }), pm = mat(0xFFFDF6, { roughness: 0.7, clearcoat: 0 });      // cloth and paper: a glossy cover would flash as it turns
      return grp([place(mesh(bx(w, 0.08, d, 0.035, 4), cm), 0, h / 2 - 0.04, 0), place(mesh(bx(w, 0.08, d, 0.035, 4), cm), 0, -h / 2 + 0.04, 0), place(mesh(bx(0.16, h, d, 0.07, 5), cm), -w / 2 + 0.08, 0, 0), place(mesh(bx(w - 0.26, h - 0.12, d - 0.14, 0.03, 3), pm), 0.04, 0, 0)].concat(extra || [])); };
    const GW = 2.4, GH = 0.46, GD = 3.0, title = KO ? ['청소년', '가이드'] : ['Teen', 'guide']; say(...title);
    const cover = words(1020, 1275, (g) => { title.forEach((s, i) => write(g, s, 150, 340 + i * 280, 244, 800, '#FFFFFF', 'left', -0.035)); g.font = '700 74px "Space Grotesk", sans-serif'; g.letterSpacing = '-1px'; g.fillStyle = 'rgba(255,255,255,.86)'; g.fillText('BREATH.', 154, 1150); });
    const SB = {
      b1: piece(sh, tome(3.9, 0.56, 3.0, 0x24312B), 0, 0, -0.15, 0), b2: piece(sh, tome(3.4, 0.5, 2.8, HEX.coral), 0.25, 0.1, 0.1, 0),
      b3: piece(sh, tome(GW, GH, GD, DEEP, [place(decal(GW, GD, cover), 0, GH / 2 + 0.004, 0, -PI / 2)]), 0.5, 0, 0.2, 0.1),
    };
    S.faces.ring = cv(256, 358, (g, w, h) => { rr(g, 0, 0, w, h, 26); g.clip(); g.fillStyle = '#BFEBD5'; g.fillRect(0, 0, w, h); g.strokeStyle = '#19A56B'; g.lineWidth = 20; g.beginPath(); g.arc(w / 2, h / 2, 52, 0, TAU); g.stroke(); });      // the cards' backs: BREATH's ring
    const SC = ['quiz', 'fact', 'pair'].map((f, i) => piece(sh, card(f, 'ring'), 0.7 + i * 0.1, 0.25, -0.1, 0.1)); SC.forEach((c) => [1, 2].forEach((i) => c.mesh.children[i].scale.setScalar(0.93)));       // an even white edge, as on real cards
    sh.fill = function (p, t) {
      wake(); const A = (n) => at('read', n), q = P(t, A(1.3), A(2.75), SOFT), TX = 0.3;
      stand(sh, t, TX, lerp(-0.22, -0.05, q), 0, lerp(-0.34, -0.58, q)); sh.root.scale.setScalar(lerp(1.04, 1, q));
      put(SB.b1, lerp(0, 0.05, q), -0.42, lerp(0, -0.9, q), 1, 0, 0.1, 0); put(SB.b2, lerp(0.1, 0.15, q), 0.11, lerp(0, -0.9, q), 1, 0, -0.12, 0);
      /* lifted off the stack, turned up, set down in front of it, leaning back */
      const a = (PI / 2 - TX - 0.04) * q, x = lerp(-0.05, -0.7, q), y = lerp(0.6, 0.86, q) + 0.48 * Math.sin(PI * q), z = lerp(0.05, 1.3, q);
      put(SB.b3, x, y, z, 1, a, lerp(0.06, 0, q), 0);
      /* three cards in a pile slide out from behind the book, open into a fan, and turn over one after another */
      SC.forEach((c, i) => {
        const s = CUE.cards[i], o = i - 1, out = P(t, A(3.55) + i * 0.04, A(4.6) + i * 0.04, SOFT), near = P(t, A(4.2), A(4.75), SOFT), fan = P(t, A(4.6), A(5.5), SOFT), f = P(t, s - 0.42, s + 0.42, SOFT);
        put(c, lerp(lerp(-0.2, 1.42, out), 1.02 + o * 0.7, fan), -0.02 - Math.abs(o) * 0.05 * fan, lerp(1.0, 2.0, near) + i * 0.08 + 0.3 * Math.sin(PI * f), t > A(3.3) ? 0.42 : 1e-4, -TX + 0.06, PI * (1 - f), -0.14 * o * fan);
      });
    };

    /* ================================================================== again: an arrow goes round once more, a sprout opens its leaves */
    const ag = pic('again', { gy: -2.02, gw: 3.0 });
    const AR = 1.5, AT = 0.2, AH = 2.42, loop = arc(AR, AT, 150, 30); loop.set(AH);
    const head = new T.LatheGeometry([[0, 0], [0.3, 0], [0.39, 0.02], [0.43, 0.07], [0.42, 0.14], [0.3, 0.36], [0.16, 0.61], [0.1, 0.7], [0.05, 0.735], [0, 0.745]].map((q) => new T.Vector2(q[0], q[1])), 64);
    /* a leaf that starts at (0, 0, 0) and ends in a soft point */
    const leaf = (() => { const g = new T.SphereGeometry(1, 40, 28), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), n = 1 - 0.42 * clamp(x) * clamp(x); p.setXYZ(i, (x + 1) * 0.42, p.getY(i) * 0.085 * n + 0.05 * (x + 1) * (x + 1) * 0.5, p.getZ(i) * 0.27 * n); } g.computeVertexNormals(); return g; })();
    const AG = {
      arrow: piece(ag, grp([place(mesh(loop.g, mat(MINT, { roughness: 0.3 })), AR, 0, 0), place(mesh(head, mat(MINT, { roughness: 0.3 })), Math.cos(AH) * AR, Math.sin(AH) * AR, 0, 0, 0, AH)]), 0, 0, -0.1, 0),
      soil: piece(ag, mesh(puckGeo(0.78, 0.3, 0.14), mat(HEX.mint, { roughness: 0.34 })), 0.3, 0, -0.2, 0),
      stem: piece(ag, mesh(new T.CylinderGeometry(0.05, 0.07, 1, 20).translate(0, 0.5, 0), mat(HEX.green, { roughness: 0.32 })), 0.5, 0, -0.1, 0),
      l1: piece(ag, mesh(leaf, mat(HEX.mint3, { roughness: 0.28 })), 0.6, -0.1, 0.1, 0), l2: piece(ag, mesh(leaf, mat(HEX.green, { roughness: 0.28 })), 0.7, 0.1, 0.1, 0),
    };
    ag.fill = function (p, t) {
      stand(ag, t, 0.16, 0.2, 0, 0.02);
      const A = (n) => at('slip', n), q = P(t, A(0.4), A(3.5), SOFT), grow = lerp(0.35, 1, P(t, A(0.8), A(3), SOFT)), open = P(t, A(1.6), A(3.9), SOFT), h = 1.05 * grow, y0 = -0.66;
      put(AG.arrow, 0, 0, 0, 1, 0, 0, -0.04 - 3.7 * (1 - q));
      put(AG.soil, 0, -0.78, 0); put(AG.stem, 0, y0, 0, SL(1, h, 1));
      const s = lerp(0.35, 1, open), tilt = lerp(1.35, 0.42, open);
      put(AG.l1, -0.01, y0 + h * 0.9, 0, s, 0.1, PI - 0.25, tilt); put(AG.l2, 0.01, y0 + h * 0.97, 0, s * 1.08, 0.1, 0.25, tilt * 0.94);
    };

    /* ================================================================== lines: a large heart; two numbers to call; a letter to yourself */
    const li = pic('lines', { gy: -2.0, gw: 3.2 });
    const NUM = [[KO ? '청소년상담' : 'Youth line, Korea', '1388'], [KO ? '금연상담' : 'Quit line, Korea', '1544-9030']]; NUM.forEach((n) => say(...n));
    const PWD = 2.4, PHT = 0.98;
    const plate = (n) => grp([mesh(bx(PWD, PHT, 0.2, 0.09, 6), mat(0xFFFEFA, { roughness: 0.42, clearcoat: 0.5 })), place(decal(PWD, PHT, words(1200, 490, (g) => { write(g, n[0], 106, 172, 108, 650, '#0B7A4B', 'left', -0.02); write(g, n[1], 100, 374, 186, 800, '#101614', 'left', -0.03); })), 0, 0, 0.104)]);
    const LTW = 1.75, LTH = 1.18;
    /* the heart: an outline blown up evenly by a round edge, so its point is soft too (the page's own ends in a hard little beak, which shows at this size) */
    const heart = (() => {
      const R = 0.42, M = 24, Q = [], flat = [], pos = [], nor = [], idx = [];
      const half = new T.CurvePath(), v = (x, y) => new T.Vector2(x, y); half.add(new T.CubicBezierCurve(v(0, 0.68), v(0.26, 1.16), v(0.93, 1.26), v(1.25, 0.82))); half.add(new T.CubicBezierCurve(v(1.25, 0.82), v(1.58, 0.36), v(1.12, -0.42), v(0, -1.28)));
      const P0 = []; half.curves.forEach((c, n) => { for (let i = n ? 1 : 0; i <= 60; i++) { const q = c.getPoint(i / 60), d = c.getTangent(i / 60); P0.push([q.x, q.y, -d.y, d.x]); } });
      P0.forEach((q) => Q.push(q)); const e = P0[P0.length - 1], a0 = Math.atan2(e[3], e[2]); for (let j = 1; j < 24; j++) { const w = lerp(a0, -PI - a0, j / 24); Q.push([e[0], e[1], Math.cos(w), Math.sin(w)]); }      // round the point
      P0.slice().reverse().forEach((q) => Q.push([-q[0], q[1], -q[2], q[3]]));
      Q.forEach((q) => { for (let m = 0; m <= M; m++) { const f = m / M * 2.2, sn = Math.sin(f), c = Math.cos(f); const x = q[0] + q[2] * R * sn, y = q[1] + q[3] * R * sn, soft = y > 0.3 ? L.smooth(0, 0.3, Math.abs(x)) : 1; pos.push(x, y, 0.46 * c); nor.push(q[2] * sn * soft, q[3] * sn, c); } });      // soft: the two halves meet in a soft fold, not in a hard line
      for (let i = 0; i < Q.length - 1; i++) for (let m = 0; m < M; m++) { const a = i * (M + 1) + m, b = a + M + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      P0.forEach((q) => flat.push(v(q[0], q[1]))); P0.slice(1, -1).reverse().forEach((q) => flat.push(v(-q[0], q[1]))); flat.reverse();
      const o = pos.length / 3; flat.forEach((q) => { pos.push(q.x, q.y, 0.46); nor.push(0, 0, 1); }); T.ShapeUtils.triangulateShape(flat, []).forEach((f) => idx.push(o + f[0], o + f[1], o + f[2]));
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
    })();
    const letter = grp([mesh(bx(LTW, LTH, 0.12, 0.06, 5), mat(0xFFF3DF, { roughness: 0.5, clearcoat: 0.3 })), place(decal(LTW, LTH, cv(1050, 708, (g, w, h) => {
      g.lineJoin = g.lineCap = 'round'; g.fillStyle = '#FFF9EE'; g.beginPath(); g.moveTo(30, 34); g.lineTo(w / 2, 420); g.lineTo(w - 30, 34); g.closePath(); g.fill(); g.strokeStyle = '#E4D8C2'; g.lineWidth = 10; g.beginPath(); g.moveTo(30, 34); g.lineTo(w / 2, 420); g.lineTo(w - 30, 34); g.stroke();
    })), 0, 0, 0.063), place(mesh(coin(0.2, 0.08, 0.035), mat(HEX.coral, { roughness: 0.34 })), 0, -0.1, 0.09), ]);
    const LI = {
      heart: piece(li, mesh(heart, mat(HEX.coral2, { roughness: 0.3, clearcoat: 0.8 })), 0, 0, -0.1, 0),
      p: NUM.map((n, i) => piece(li, plate(n), 0.5 + i * 0.2, -0.25, 0.1 - i * 0.2, 0.1)), letter: piece(li, letter, 0.9, 0.25, -0.15, 0.1),
    };
    li.fill = function (p, t) {
      wake(); stand(li, t, 0.085, 0, -0.05, 0.05, 0.4);
      put(LI.heart, 0.14, 0.1, -0.5, 1.1, 0, -0.1, 0);
      LI.p.forEach((m, i) => { const c = CUE.plates[i], q = P(t, c - 0.45, c + 0.4, SOFT); put(m, -0.95 + 0.7 * (1 - q), [0.5, -0.62][i], lerp(0.8, 0.42, q), 1, 0, -0.16 * (1 - q), 0); see(m, P(t, c - 0.45, c - 0.1, SOFT)); });
      const q = P(t, CUE.letter - 0.5, CUE.letter + 0.4, SOFT); put(LI.letter, 1.35, -1.25 + 0.3 * (1 - q), lerp(1.1, 0.5, q), 1, 0, -0.16 * (1 - q), lerp(-0.26, -0.1, q)); see(LI.letter, P(t, CUE.letter - 0.5, CUE.letter - 0.12, SOFT));
    };

    /* ================================================================== mine: the phone with my records, each with its lock, and a shield in front */
    const mi = pic('mine', { gy: -2.02, gw: 3.0 });
    const PW = 1.86, PH = 3.86, PD = 0.17, SC2 = PK.screenOf(PW, PH), CW = 1040, CHH = Math.round(CW * SC2.h / SC2.w), CR = SC2.r * CW / SC2.w;
    const REC = KO ? ['내 기록', '하루 체크인', 'SOS 기록', '코치와의 대화', '나의 vape'] : ['My records', 'Check-ins', 'SOS sessions', 'Coach chats', 'My Vape']; say(...REC, '9:41');
    const recTex = words(CW, CHH, (g, w, h) => {
      rr(g, 0, 0, w, h, CR); g.clip(); g.fillStyle = '#F3F5F3'; g.fillRect(0, 0, w, h); PK.statusBar(g, w);
      write(g, REC[0], 72, 440, 172, 800, '#101614', 'left', -0.035);
      REC.slice(1).forEach((s, i) => {
        const y = 548 + i * 366; g.save(); g.shadowColor = 'rgba(16,40,30,.09)'; g.shadowBlur = 34; g.shadowOffsetY = 10; g.fillStyle = '#fff'; rr(g, 50, y, w - 100, 330, 60); g.fill(); g.restore();
        write(g, s, 96, y + 210, KO ? 126 : 114, 700, '#101614', 'left', -0.035); ico(g, S.ICO.lock, w - 180, y + 117, 92, '#0B7A4B', 2.2);
      });
      g.fillStyle = '#101614'; rr(g, w / 2 - 170, h - 46, 340, 15, 7.5); g.fill();
    });
    const shieldGeo = (() => {
      const s = new T.Shape(); s.moveTo(0, 1.33); s.bezierCurveTo(0.12, 1.33, 0.4, 1.02, 0.92, 1.0); s.quadraticCurveTo(1.1, 1.0, 1.1, 0.82); s.lineTo(1.1, 0.25); s.bezierCurveTo(1.1, -0.6, 0.6, -1.05, 0, -1.4); s.bezierCurveTo(-0.6, -1.05, -1.1, -0.6, -1.1, 0.25); s.lineTo(-1.1, 0.82); s.quadraticCurveTo(-1.1, 1.0, -0.92, 1.0); s.bezierCurveTo(-0.4, 1.02, -0.12, 1.33, 0, 1.33);
      const g = new T.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.18, bevelSegments: 10, curveSegments: 28 }); g.center(); return smooth(g);
    })();
    const check = cv(512, 512, (g) => ico(g, S.ICO.check, 90, 90, 332, '#fff', 3.2));
    const phone = PK.iphone(PW, PH, PD), fz = PK.faceZ(PD), scr = place(decal(SC2.w, SC2.h, recTex), 0, 0, fz); phone.add(scr);
    const MI = { phone: piece(mi, phone, 0, -0.1, -0.1, 0), shield: piece(mi, grp([mesh(shieldGeo, mat(HEX.green, { roughness: 0.26 })), place(decal(1.55, 1.55, check), 0, 0.02, 0.315)]), 0.6, 0.25, -0.1, 0.1) };
    mi.fill = function (p, t) {
      wake(); stand(mi, t, 0.09, 0.2, -0.1, 0);
      /* the phone stands alone in the middle, then makes room for the shield */
      const c = CUE.shield, q = P(t, c - 1.1, c + 0.05, SOFT);
      put(MI.phone, lerp(0.08, -0.8, q), 0.01, 0);
      put(MI.shield, lerp(1.35, 0.9, q), -0.9, lerp(1.0, 0.5, q), 0.74, 0, lerp(-0.5, -0.22, q), 0); see(MI.shield, P(t, c - 0.85, c - 0.4, SOFT));
    };

    /* ================================================================== climb: one day, one step; the flag stands on the last one */
    const cl = pic('climb', { gy: -2.02, gw: 3.8 });
    const SN = 7, DX = 0.57, DY = 0.415, ghost = new T.Color(0xC6D6CC);
    const TINT = Array.from({ length: SN }, (_, i) => (i === SN - 1 ? col.coral.clone() : new T.Color(0xA5E6C6).lerp(col.mint3, Math.min(1, i / 2.5)).lerp(new T.Color(0x12965F), Math.max(0, (i - 2) / 3))));
    const STEP = TINT.map((c, i) => piece(cl, mesh(bx(0.98, 0.34, 1.35, 0.12, 6), mat(0xffffff, { roughness: 0.34 })), (i / SN) * 0.5, 0, -0.12, 0));
    const fgeo = new T.PlaneGeometry(0.72, 0.46, 18, 6).translate(0.36, 0, 0), fb = Float32Array.from(fgeo.attributes.position.array), cloth = mesh(fgeo, mat(HEX.coral, { roughness: 0.5, clearcoat: 0.2, side: T.DoubleSide })), pole = mesh(new T.CapsuleGeometry(0.035, 0.98, 8, 20), mat(INK, { roughness: 0.34 })), ink = new T.Color(INK);
    const FLAG = piece(cl, grp([place(pole, 0, 0.5, 0), place(cloth, 0.03, 0.77, 0)]), 0.6, 0.1, 0.1, 0);
    cl.fill = function (p, t) {
      stand(cl, t, 0.13, -0.42, -0.06, -0.5);
      STEP.forEach((s, i) => { const c = CUE.steps[i], f = P(t, c - 0.1, c + 0.5, SOFT); s.mesh.material.color.copy(ghost).lerp(TINT[i], f); put(s, (i - 3) * DX, (i - 3) * DY - 0.16 * (1 - f), 0, 1); });
      /* the flag waits on the last step in a pale coral (a white one would say giving up) and gets its full colour with it */
      const f = P(t, CUE.flag - 0.1, CUE.flag + 0.5, SOFT); put(FLAG, 3 * DX - 0.1, 3 * DY + 0.15 - 0.16 * (1 - f), 0, 1, 0, 0.2, 0); cloth.material.color.setHex(0xF0B9A8).lerp(col.coral, f); pole.material.color.setHex(0xB9C4BD).lerp(ink, f);
      const fp = fgeo.attributes.position; for (let v = 0; v < fp.count; v++) { const x = fb[v * 3], xn = x / 0.72; fp.setXYZ(v, x, fb[v * 3 + 1] * (1 - 0.3 * xn), Math.sin(t * 1.9 - xn * 3.6) * 0.06 * xn); } fp.needsUpdate = true; fgeo.computeVertexNormals();
    };
  });
})();
