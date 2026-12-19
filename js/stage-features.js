/* BREATH — the pictures of the about page's feature tour (js/stage.js plugs them in through BREATH.stageKits).
 *
 * Eleven small, clean 3D objects in the same clay-and-gloss style as the hero character, one per step of the tour:
 *   app      an iPhone-like phone with the BREATH home screen, a notification and a small widget (the tour's opening)
 *   sos      the big SOS button, ripples spreading, a breathing ring, a timer and a spark that come with it
 *   home     today's checklist ticking off, a row of kept days, a flag at the goal
 *   vape     the My Vape character: cracks grow and its HP bar drains as you scroll
 *   games    three cards (quiz, fact, match) — the middle one flips over to reveal its fact
 *   coach    a chat: your message, the coach's dots, then its calm answer
 *   checkin  a clipboard with three sliders and a stopwatch
 *   journey  a calendar filling up with kept days, and a medal
 *   learn    a stack of books, a glowing bulb, a play badge for the videos
 *   support  a heart, a letter and a phone bubble
 *   privacy  settings switches flipping, and a padlock that closes
 * Every object has a home position for each part; the stage takes parts apart and puts them together while the page scrolls from one step to the next.
 * Each fill(p, t) gets p = how far through its own step the scroll is (0..1) and t = time; nothing here talks to a server.
 */
(function () {
  'use strict';
  const B = (window.BREATH = window.BREATH || {});
  (B.stageKits = B.stageKits || []).push(function (k) {
    const { T, M, part, actor, setH, HEX, col, TAU, clamp, lerp, sstep, eBack, rng, EU, Qa, IDQ } = k;
    const PI = Math.PI;

    /* ------------------------------------------------------------------ little helpers */
    const memo = {};
    const bx = (w, h, d, r, s) => { const key = [w, h, d, r, s].join('/'); return memo[key] || (memo[key] = k.box(w, h, d, r, s || 4)); };
    const mesh = (geo, mat) => new T.Mesh(geo, mat);
    const grp = (list) => { const g = new T.Group(); list.forEach((m) => g.add(m)); return g; };
    const at = (m, x, y, z, rx, ry, rz) => { m.position.set(x, y, z || 0); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0); return m; };
    /* where a part sits (x, y, z), how big (s: a number or a Vector3) and how it is turned (Euler angles) */
    const put = (pt, x, y, z, s, rx, ry, rz) => setH(pt, x, y, z, s == null ? 1 : s, (rx || ry || rz) ? Qa.setFromEuler(EU.set(rx || 0, ry || 0, rz || 0)) : IDQ);
    const SL = (x, y, z) => new T.Vector3(x, y, z);
    const C0 = new T.Color();

    /* a round-edged puck standing on its flat side (axis = y) */
    const puckGeo = (r, h, e) => {
      const pts = [new T.Vector2(0, -h / 2), new T.Vector2(r - e, -h / 2)], n = 7;
      for (let i = 1; i <= n; i++) { const a = -PI / 2 + (PI / 2) * (i / n); pts.push(new T.Vector2(r - e + e * Math.cos(a), -h / 2 + e + e * Math.sin(a))); }
      for (let i = 1; i <= n; i++) { const a = (PI / 2) * (i / n); pts.push(new T.Vector2(r - e + e * Math.cos(a), h / 2 - e + e * Math.sin(a))); }
      pts.push(new T.Vector2(0, h / 2));
      return new T.LatheGeometry(pts, 72);
    };
    /* the same, but facing the camera (axis = z) */
    const coin = (r, h, e) => puckGeo(r, h, e).rotateX(PI / 2);

    /* canvas drawing: a rounded rectangle path that works on every browser, a texture, a flat picture that keeps its own colours */
    const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const cv = (w, h, draw) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
    };
    const flat = (tx, o) => new T.MeshBasicMaterial(Object.assign({ map: tx, transparent: true, toneMapped: false, depthWrite: false }, o || {}));
    const decal = (w, h, tx, o) => mesh(new T.PlaneGeometry(w, h), flat(tx, o));
    /* the app's own menu icons (24 × 24, stroked) — the same drawings the page uses in its text */
    const ICO = {
      sos: 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4.93 4.93l4.24 4.24M14.83 9.17l4.24-4.24M14.83 14.83l4.24 4.24M9.17 14.83l-4.24 4.24',
      home: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10',
      vape: 'M11 8h2a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3zM10.5 8V4.5a1.5 1.5 0 0 1 3 0V8M12 18h.01',
      games: 'M6 11h4M8 9v4M15 12h.01M18 10h.01M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z',
      coach: 'M7.9 20A9 9 0 1 0 4 16.1L2 22z',
      checkin: 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM16 2v4M8 2v4M3 10h18M9 16l2 2 4-4',
      journey: 'M8 3l4 8 5-5 5 15H2z',
      learn: 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
      support: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M5 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
      privacy: 'M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4',
      phone: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z',
      bulb: 'M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4',
      check: 'M4 12.5l5 5L20 6.5'
    };
    const ico = (g, d, x, y, s, color, lw) => { g.save(); g.translate(x, y); g.scale(s / 24, s / 24); g.lineWidth = lw || 2; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = color; g.stroke(new Path2D(d)); g.restore(); };

    /* one idle motion shared by most of the pictures: a slow turn (ty = how far it faces the middle of the page — the stage tells each shape which side it stands on) and a little float;
       ox / oy nudge a picture by hand (the stage also measures every picture once and centres it: a.off) */
    const sway = (a, t, tx, ty, amp, ox, oy) => {
      EU.set(tx + Math.sin(t * 0.5) * 0.04, (a.side === 'l' ? 1 : -1) * ty + Math.sin(t * 0.42) * (amp || 0.2), Math.sin(t * 0.37) * 0.02); a.root.rotation.copy(EU);
      a.root.position.set((ox || 0) + (a.off ? a.off[0] : 0), (oy || 0) + (a.off ? a.off[1] : 0) + Math.sin(t * 0.9) * 0.06, 0);
    };
    const mat = (c, o) => M(c, o);
    const PAPER = 0xFFFBF3, STEEL = 0xCFC9BB, STEEL2 = 0xD9D4C7, INK = 0x17201C;

    /* ================================================================== app: an iPhone-like phone with the BREATH home screen
       The phone is built like the real thing: a flat-sided metal frame with softly rounded edges, a black glass front with thin bezels, the side buttons,
       and a screen that shows the app as it really looks (status bar, Dynamic Island, the SOS banner, the eight menu tiles with their names, the tab bar).
       A glass reflection slides over the screen as the phone turns, and two things float in front of it: a notification and a small "days" widget.
       Every word on the screen follows the page language (redrawn when it changes, and again once the web font has arrived). */
    const FONT = '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    const LANG = () => (document.documentElement.lang === 'en' ? 'en' : 'ko');
    const live = [];                                                          // canvases whose words depend on the language
    const lcv = (w, h, draw) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
      const paint = () => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); g.save(); draw(g, w, h, LANG()); g.restore(); t.needsUpdate = true; };
      paint(); live.push(paint); return t;
    };
    const repaint = () => live.forEach((f) => f());
    try { new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); } catch (e) { /* old browser: the words stay in the first language */ }
    const fontsFor = (text) => { if (!document.fonts || !document.fonts.load) return; Promise.all(['600', '700', '800'].map((wt) => document.fonts.load(wt + ' 30px "Pretendard Variable"', text))).then(repaint, () => {}); };
    const txt = (g, s, x, y, size, weight, color, align) => { g.font = (weight || 600) + ' ' + size + 'px ' + FONT; g.fillStyle = color; g.textAlign = align || 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); };

    /* the phone itself: frame, glass front and buttons in one group (w × h, the frame is d deep) */
    const rrShape = (w, h, r) => {
      const s = new T.Shape(), x = -w / 2, y = -h / 2;
      s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -PI / 2, 0, false);
      s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, PI / 2, false);
      s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, PI / 2, PI, false);
      s.lineTo(x, y + r); s.absarc(x + r, y + r, r, PI, PI * 1.5, false);
      return s;
    };
    const softG = (g) => {                                                   // one smooth surface: the rounded edges catch the light in one soft roll
      const p = g.attributes.position, map = new Map(), pos = [], idx = [];
      for (let i = 0; i < p.count; i++) { const key = p.getX(i).toFixed(4) + ',' + p.getY(i).toFixed(4) + ',' + p.getZ(i).toFixed(4); let j = map.get(key); if (j === undefined) { j = pos.length / 3; map.set(key, j); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } idx.push(j); }
      const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setIndex(idx); o.computeVertexNormals(); return o;
    };
    const slabG = (w, h, d, r, b) => { const g = new T.ExtrudeGeometry(rrShape(w - 2 * b, h - 2 * b, Math.max(0.01, r - b)), { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 6, curveSegments: 28 }); g.translate(0, 0, -d / 2); return softG(g); };
    const TITAN = mat(0x55595E, { metalness: 0.92, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.18, envMapIntensity: 1.25 });
    const GLASS = mat(0x07090A, { metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6 });
    const iphone = (w, h, d) => {
      const r = w * 0.17, g = new T.Group(), b = d * 0.32;
      g.add(mesh(slabG(w, h, d, r, b), TITAN));                                                        // the frame (flat sides, soft edges); its face is at d/2 + b
      const gl = mesh(slabG(w - 0.05, h - 0.05, 0.012, r - 0.025, 0.006), GLASS); gl.position.z = d / 2 + b + 0.006; g.add(gl);   // the black glass front, just proud of the frame
      const btn = (x, y, len) => { const m = mesh(bx(0.05, len, d * 0.46, 0.022, 3), TITAN); m.position.set(x, y, 0); g.add(m); };
      btn(-w / 2 - 0.014, h * 0.3, 0.16); btn(-w / 2 - 0.014, h * 0.19, 0.3); btn(-w / 2 - 0.014, h * 0.11, 0.3);   // action button, volume up, volume down
      btn(w / 2 + 0.014, h * 0.17, 0.46);                                                                // side button
      return g;
    };
    /* the glass reflection: a soft diagonal band of light that slides over the screen as the phone turns */
    const glareTex = cv(256, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, h * 0.15, w, h * 0.55);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.42, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.1)'); gr.addColorStop(0.62, 'rgba(255,255,255,.03)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    const glare = (w, h, rr0) => {
      const t = glareTex.clone(); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.repeat.set(0.62, 0.62); t.needsUpdate = true;
      const alpha = cv(128, 256, (g, cw, ch) => { g.fillStyle = '#fff'; rr(g, 0, 0, cw, ch, rr0 * cw); g.fill(); });
      return mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, alphaMap: alpha, transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending }));
    };
    /* status bar + Dynamic Island, shared by both phone screens (canvas units: the screen is w px wide) */
    const statusBar = (g, w, dark) => {
      const k = w / 600, ink = dark ? '#fff' : '#101614';
      g.fillStyle = '#000'; rr(g, w / 2 - 96 * k, 22 * k, 192 * k, 56 * k, 28 * k); g.fill();
      txt(g, '9:41', 78 * k, 62 * k, 31 * k, 700, ink, 'center');
      g.fillStyle = ink; [0, 1, 2, 3].forEach((i) => { const bh = (9 + i * 5) * k; rr(g, (432 + i * 11) * k, 60 * k - bh, 7 * k, bh, 2 * k); g.fill(); });
      g.strokeStyle = ink; g.lineWidth = 3.4 * k; g.lineCap = 'round';
      [17, 11, 5].forEach((rad, i) => { g.beginPath(); g.arc(499 * k, 62 * k, rad * k, -PI * 0.75, -PI * 0.25); if (i < 2) g.stroke(); else { g.lineTo(499 * k, 62 * k); g.fillStyle = ink; g.fill(); } });
      g.globalAlpha = 0.45; g.lineWidth = 2.2 * k; rr(g, 524 * k, 42 * k, 44 * k, 22 * k, 7 * k); g.stroke(); g.globalAlpha = 1;
      g.fillStyle = ink; rr(g, 527.5 * k, 45.5 * k, 32 * k, 15 * k, 4 * k); g.fill(); rr(g, 570 * k, 49 * k, 3.5 * k, 8 * k, 1.7 * k); g.fill();
    };

    const ap = actor('app', { W: 3.9, H: 5.6, k: 1, km: 1, gy: -2.85, gw: 2.6, gc: 0xBFEBD3, gs: 9, sh: 1 });
    const PW = 2.3, PH = 4.78, PD = 0.2, PSW = PW - 0.15, PSH = PH - 0.15, CW = 600, CH = Math.round(CW * PSH / PSW), KP = PSW / CW;
    const NAME = {
      ko: { title: '오늘', hello: '다시 오셨네요', sos: '지금 도움이 필요해요', sosD: '숨 고르기, 타이머, 짧은 활동', vape: '나의 vape', games: '미니 게임', coach: 'AI 코치', checkin: '하루 체크인', journey: '나의 여정', learn: '알아보기', support: '도움받기', privacy: '설정', tHome: '홈', tCoach: '코치', tSos: 'SOS', tJourney: '여정', tMore: '더보기',
        nT: 'BREATH', nNow: '지금', nMsg: '숨 한 번 같이 고르고 갈까요?', nSub: '1분이면 돼요.', wTop: 'vape 없이', wNum: '18일', wSub: '목표 30일' },
      en: { title: 'Today', hello: 'Welcome back', sos: 'I need help now', sosD: 'Breathing, timers, quick activities', vape: 'My Vape', games: 'Mini games', coach: 'AI Coach', checkin: 'Check-in', journey: 'Journey', learn: 'Learn', support: 'Support', privacy: 'Settings', tHome: 'Home', tCoach: 'Coach', tSos: 'SOS', tJourney: 'Journey', tMore: 'More',
        nT: 'BREATH', nNow: 'now', nMsg: 'Take one slow breath with me?', nSub: 'It only takes a minute.', wTop: 'Vape-free', wNum: '18 days', wSub: 'Goal: 30 days' }
    };
    fontsFor(Object.keys(NAME.ko).map((q) => NAME.ko[q] + NAME.en[q]).join(''));
    const TILES = ['vape', 'games', 'coach', 'checkin', 'journey', 'learn', 'support', 'privacy'];
    const GX = 36, GW = 528, TG = 18, TW = (GW - TG) / 2, TH = 150, TY0 = 400, TS = TH + 18, SOSY = 258, SOSH = 118;
    const screen = lcv(CW, CH, (g, w, h, L) => {
      const n = NAME[L];
      rr(g, 0, 0, w, h, 62); g.clip();
      g.fillStyle = '#F3F5F3'; g.fillRect(0, 0, w, h);
      statusBar(g, w, false);
      txt(g, n.hello, 40, 160, 24, 600, '#656D67'); txt(g, n.title, 38, 222, 58, 800, '#101614');
      g.fillStyle = '#E3E8E4'; g.beginPath(); g.arc(528, 196, 30, 0, TAU); g.fill(); txt(g, 'F', 528, 207, 28, 700, '#0B7A4B', 'center');
      /* the SOS banner */
      const sg = g.createLinearGradient(GX, SOSY, GX + GW, SOSY + SOSH); sg.addColorStop(0, '#FF7B5E'); sg.addColorStop(1, '#F45437');
      g.save(); g.shadowColor = 'rgba(244,84,55,.35)'; g.shadowBlur = 22; g.shadowOffsetY = 8; g.fillStyle = sg; rr(g, GX, SOSY, GW, SOSH, 24); g.fill(); g.restore();
      g.fillStyle = 'rgba(255,255,255,.22)'; rr(g, GX + 22, SOSY + 22, 74, 74, 20); g.fill(); ico(g, ICO.sos, GX + 39, SOSY + 39, 40, '#FFFFFF', 2.2);
      txt(g, n.sos, GX + 118, SOSY + 56, 30, 700, '#FFFFFF'); txt(g, n.sosD, GX + 118, SOSY + 92, 21, 500, 'rgba(255,255,255,.86)');
      /* the eight menu tiles, each with its real name */
      TILES.forEach((id, i) => {
        const x = GX + (i % 2) * (TW + TG), y = TY0 + ((i / 2) | 0) * TS;
        g.save(); g.shadowColor = 'rgba(16,22,20,.08)'; g.shadowBlur = 14; g.shadowOffsetY = 4; g.fillStyle = '#FFFFFF'; rr(g, x, y, TW, TH, 24); g.fill(); g.restore();
        g.fillStyle = '#DCEEDF'; rr(g, x + 22, y + 22, 64, 64, 18); g.fill(); ico(g, ICO[id], x + 36, y + 36, 36, '#0B7A4B', 2.1);
        txt(g, n[id], x + 22, y + 124, 26, 700, '#101614');
      });
      /* the tab bar and the home indicator */
      const ty = h - 186;
      g.fillStyle = 'rgba(255,255,255,.94)'; g.fillRect(0, ty, w, 186); g.fillStyle = 'rgba(16,22,20,.08)'; g.fillRect(0, ty, w, 1.5);
      [['home', n.tHome, '#0B7A4B'], ['coach', n.tCoach, '#656D67'], [null, n.tSos], ['journey', n.tJourney, '#656D67'], ['privacy', n.tMore, '#656D67']].forEach((q, i) => {
        const cx = 60 + i * 120;
        if (!q[0]) { g.fillStyle = '#101614'; rr(g, cx - 40, ty - 22, 80, 80, 22); g.fill(); ico(g, ICO.sos, cx - 19, ty - 1, 38, '#A9EBCB', 2.2); txt(g, q[1], cx, ty + 92, 19, 700, '#101614', 'center'); return; }
        ico(g, ICO[q[0]], cx - 17, ty + 26, 34, q[2], 2); txt(g, q[1], cx, ty + 92, 19, 600, q[2], 'center');
      });
      g.fillStyle = '#101614'; rr(g, w / 2 - 92, h - 30, 184, 10, 5); g.fill();
    });
    const cursorTex = cv(256, 160, (g) => { g.strokeStyle = 'rgba(25,179,116,.22)'; g.lineWidth = 14; rr(g, 12, 12, 232, 136, 26); g.stroke(); g.strokeStyle = '#19B374'; g.lineWidth = 5; rr(g, 12, 12, 232, 136, 26); g.stroke(); });
    /* the notification that pops out of the phone, and the little widget */
    const noteTex = lcv(880, 236, (g, w, h, L) => {
      const n = NAME[L];
      g.fillStyle = '#101614'; rr(g, 30, 44, 96, 96, 26); g.fill(); txt(g, 'B', 78, 115, 62, 800, '#7FE0B0', 'center');
      txt(g, n.nT, 152, 82, 30, 700, '#101614'); txt(g, n.nNow, w - 34, 82, 26, 500, '#8A928C', 'right');
      txt(g, n.nMsg, 152, 132, 32, 600, '#101614'); txt(g, n.nSub, 152, 178, 27, 500, '#656D67');
    });
    const widgetTex = lcv(400, 400, (g, w, h, L) => {
      const n = NAME[L];
      txt(g, n.wTop, 40, 78, 32, 600, '#656D67');
      txt(g, n.wNum, 40, 196, 92, 800, '#0B7A4B');
      g.lineCap = 'round'; g.lineWidth = 20; g.strokeStyle = '#E3E8E4'; g.beginPath(); g.moveTo(40, 280); g.lineTo(360, 280); g.stroke();
      g.strokeStyle = '#19B374'; g.beginPath(); g.moveTo(40, 280); g.lineTo(40 + 320 * 0.6, 280); g.stroke();
      txt(g, n.wSub, 40, 352, 28, 600, '#656D67');
    });
    const CARD = mat(0xFFFFFF, { roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.7 });
    const AP = {
      body: part(ap, iphone(PW, PH, PD), { ex: [0, -0.3, 0], d: 0.1 }),
      screen: part(ap, decal(PSW, PSH, screen), { ex: [0, 0, 0.8], d: 0.4 }),
      cursor: part(ap, decal(256 * KP, 160 * KP, cursorTex), { ex: [0, 0, 1.0], d: 0.6 }),
      glare: part(ap, glare(PSW, PSH, 62 / CW), { d: 0.45 }),
      note: part(ap, grp([mesh(slabG(2.2, 0.6, 0.04, 0.17, 0.02), CARD), at(decal(2.2, 2.2 * 236 / 880, noteTex), 0, 0, 0.045)]), { ex: [0.6, 0.6, 1.2], d: 0.7 }),
      widget: part(ap, grp([mesh(slabG(1.06, 1.06, 0.05, 0.2, 0.022), CARD), at(decal(1.0, 1.0, widgetTex), 0, 0, 0.05)]), { ex: [-0.6, -0.4, 1.2], d: 0.8 })
    };
    AP.screen.mesh.renderOrder = 1; AP.glare.mesh.renderOrder = 2; AP.cursor.mesh.renderOrder = 3;   // see-through layers on one face: always screen, then glass light, then the highlight
    /* where each tap target is (canvas px → world): the SOS banner, then the tiles */
    const TARGETS = [[GX + GW / 2, SOSY + SOSH / 2, GW, SOSH]].concat(TILES.map((_, i) => [GX + (i % 2) * (TW + TG) + TW / 2, TY0 + ((i / 2) | 0) * TS + TH / 2, TW, TH]));
    const pwx = (x) => (x - CW / 2) * KP, pwy = (y) => (CH / 2 - y) * KP, SC = new T.Vector3();
    ap.fill = function (p, t) {
      sway(ap, t, 0.04, 0.3, 0.26);
      const fz = faceZ(PD);
      put(AP.body, 0, 0, 0); put(AP.screen, 0, 0, fz); put(AP.glare, 0, 0, fz + 0.004);
      const tx = AP.glare.mesh.material.map; if (tx) tx.offset.set(0.2 - ap.root.rotation.y * 0.9 + Math.sin(t * 0.3) * 0.04, 0.2 + ap.root.rotation.x * 0.6);
      const f = Math.max(0, t || 0) / 1.3, n = TARGETS.length, i = ((Math.floor(f) % n) + n) % n, j = (i + 1) % n, e = sstep(0.55, 1, f - Math.floor(f));   // t can start below 0: keep the index in range
      const a = TARGETS[i], b = TARGETS[j], cw = lerp(a[2], b[2], e) + 8, ch = lerp(a[3], b[3], e) + 8;
      put(AP.cursor, pwx(lerp(a[0], b[0], e)), pwy(lerp(a[1], b[1], e)), fz + 0.003, SC.set(cw / 232, ch / 136, 1));
      put(AP.note, 0.6, 2.0 + Math.sin(t * 1.1) * 0.05, 0.62, 1, 0.05, -0.16, 0);
      put(AP.widget, -1.32, -1.3 + Math.sin(t * 1.1 + 1.6) * 0.05, 0.55, 1, -0.04, 0.22, 0);
    };
    const faceZ = (d) => d / 2 + d * 0.32 + 0.028;                     // where a phone's screen sits: just in front of its glass
    k.phoneKit = { faceZ, iphone, glare, statusBar, lcv, txt, fontsFor, FONT };   // the safety scene builds the same phone

    /* ================================================================== sos: one press, and help spreads out */
    const so = actor('sos', { W: 5.0, H: 4.5, k: 0.98, km: 1, gy: -2.25, gw: 4.6, gc: 0xFFC9B8, gs: 9, sh: 1 });
    const sosLabel = cv(256, 256, (g) => {
      g.fillStyle = '#fff'; g.font = '800 92px "Arial Black", Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = 'rgba(120,20,0,.35)'; g.shadowBlur = 8; g.shadowOffsetY = 4; g.fillText('SOS', 128, 134);
    });
    const SO = {
      plate: part(so, mesh(puckGeo(2.25, 0.34, 0.15), mat(HEX.mint, { roughness: 0.3 })), { d: 0.1 }),
      bezel: part(so, mesh(new T.TorusGeometry(1.36, 0.13, 20, 80).rotateX(PI / 2), mat(INK, { roughness: 0.2 })), { d: 0.3 }),
      btn: part(so, mesh(puckGeo(1.2, 0.62, 0.25), mat(HEX.coral, { roughness: 0.22, emissive: HEX.coral, emissiveIntensity: 0.1 })), { d: 0.5 }),
      label: part(so, decal(1.7, 1.7, sosLabel), { d: 0.6 })
    };
    const RIP = [0, 1, 2].map((i) => ({ pt: part(so, mesh(new T.TorusGeometry(1, 0.05, 12, 96).rotateX(PI / 2), mat(HEX.coral, { transparent: true, opacity: 0, roughness: 0.4, depthWrite: false })), { d: 0.7 + i * 0.05 }) }));
    const clockTex = cv(256, 256, (g) => {
      g.fillStyle = '#FFFBF3'; g.beginPath(); g.arc(128, 128, 120, 0, TAU); g.fill();
      g.strokeStyle = '#19B374'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.arc(128, 128, 92, -PI / 2, PI * 0.9); g.stroke();
      g.fillStyle = '#17201C'; g.beginPath(); g.arc(128, 128, 11, 0, TAU); g.fill();
    });
    const ringGeo = new T.TorusGeometry(0.34, 0.1, 18, 56);
    const S1 = part(so, mesh(ringGeo, mat(HEX.mint3, { roughness: 0.2 })), { d: 0.8 });
    const S2 = part(so, mesh(puckGeo(0.52, 0.2, 0.09), mat(HEX.paper, { roughness: 0.3 })), { d: 0.85 });
    const S2f = part(so, at(decal(0.86, 0.86, clockTex), 0, 0, 0, -PI / 2), { d: 0.85 });
    const S2h = part(so, mesh(new T.BoxGeometry(0.07, 0.05, 0.36).translate(0, 0, -0.14), mat(INK, { roughness: 0.3 })), { d: 0.88 });
    const sparkMat = mat(HEX.amber, { roughness: 0.2, emissive: HEX.amber, emissiveIntensity: 0.25 });
    const S3 = part(so, grp([mesh(new T.CapsuleGeometry(0.1, 0.6, 6, 14), sparkMat), at(mesh(new T.CapsuleGeometry(0.1, 0.6, 6, 14), sparkMat), 0, 0, 0, 0, 0, PI / 2)]), { d: 0.9 });
    so.fill = function (p, t) {
      sway(so, t, 0.62, 0.12, 0.3, 0, -0.3);
      const T0 = 2.8, ph = (t % T0) / T0, press = ph < 0.1 ? Math.sin(PI * ph / 0.1) : 0;
      put(SO.plate, 0, 0, 0); put(SO.bezel, 0, 0.22, 0); put(SO.btn, 0, 0.17 + 0.31 - 0.17 * press, 0);
      put(SO.label, 0, 0.17 + 0.62 + 0.005 - 0.17 * press, 0, 1, -PI / 2, 0, 0);
      RIP.forEach((r, i) => {
        const q = ((ph - 0.05 - i * 0.11) % 1 + 1) % 1, sc = 1.42 + q * 1.15;
        r.pt.mesh.material.opacity = 0.62 * Math.pow(1 - q, 1.7); put(r.pt, 0, 0.2, 0, SL(sc, 1, sc));
      });
      const ty = 1.3 + Math.sin(t * 1.0 + 1) * 0.08;
      put(S1, -1.85, 1.5 + Math.sin(t * 1.1) * 0.08, 0.2, 1 + 0.2 * Math.sin(t * 2.2), 0, t * 0.5, 0);
      put(S2, 1.95, ty, 0); put(S2f, 1.95, ty + 0.105, 0, 1, -PI / 2, 0, 0);
      put(S2h, 1.95, ty + 0.13, 0, 1, 0, -t * 1.1, 0);
      put(S3, 1.0, 2.25 + Math.sin(t * 1.2 + 2) * 0.09, -0.6, 1.3 * (1 + 0.12 * Math.sin(t * 3)), 0, 0, t * 0.8);
    };

    /* ================================================================== home: today's checklist, the kept days, the goal */
    const hm = actor('home', { W: 4.8, H: 4.1, k: 0.98, km: 1, gy: -2.2, gw: 4.4, gc: 0xBFEBD3, gs: 9, sh: 1 });
    const tickTex = cv(128, 128, (g) => { ico(g, ICO.check, 20, 20, 88, '#fff', 3.4); });
    const HM = {
      back: part(hm, mesh(bx(4.2, 3.3, 0.18, 0.28, 5), mat(HEX.mint, { roughness: 0.3 })), { d: 0.1 }),
      card: part(hm, mesh(bx(4.3, 3.4, 0.3, 0.32, 6), mat(PAPER, { roughness: 0.34 })), { d: 0.2 }),
      title: part(hm, mesh(bx(1.5, 0.2, 0.08, 0.1, 3), mat(INK, { roughness: 0.4 })), { d: 0.3 }),
      title2: part(hm, mesh(bx(0.9, 0.2, 0.08, 0.1, 3), mat(HEX.mint3, { roughness: 0.4 })), { d: 0.3 }),
      pole: part(hm, mesh(new T.CylinderGeometry(0.03, 0.03, 0.8, 12), mat(INK, { roughness: 0.3 })), { d: 0.95 }),
      flag: part(hm, mesh(bx(0.5, 0.3, 0.05, 0.05, 3), mat(HEX.coral, { roughness: 0.3 })), { d: 1 })
    };
    const ROW = [0, 1, 2].map((i) => ({
      disc: part(hm, mesh(new T.CylinderGeometry(0.27, 0.27, 0.12, 40).rotateX(PI / 2), mat(STEEL, { roughness: 0.3 })), { d: 0.4 + i * 0.1 }),
      tick: part(hm, decal(0.4, 0.4, tickTex), { d: 0.45 + i * 0.1 }),
      b1: part(hm, mesh(bx(1.9, 0.18, 0.08, 0.09, 3), mat(STEEL2, { roughness: 0.4 })), { d: 0.5 + i * 0.1 }),
      b2: part(hm, mesh(bx(1.2, 0.12, 0.08, 0.06, 3), mat(STEEL2, { roughness: 0.4 })), { d: 0.52 + i * 0.1 })
    }));
    const DOTS = []; for (let i = 0; i < 7; i++) DOTS.push(part(hm, mesh(new T.SphereGeometry(0.15, 22, 16), mat(STEEL, { roughness: 0.25 })), { d: 0.7 + i * 0.04 }));
    hm.fill = function (p, t) {
      sway(hm, t, 0.1, 0.38, 0.16);
      put(HM.back, 0.3, -0.22, -0.3, 1, 0, 0, 0.05); put(HM.card, 0, 0, 0);
      put(HM.title, -1.2, 1.38, 0.17); put(HM.title2, 0.08, 1.38, 0.17);
      ROW.forEach((r, i) => {
        const y = 0.75 - i * 0.7, f = eBack(clamp((p - (0.1 + i * 0.22)) / 0.16, 0, 1)), on = clamp(f, 0, 1);
        put(r.disc, -1.55, y, 0.2, 1 + 0.12 * Math.sin(PI * clamp(f, 0, 1)));
        r.disc.mesh.material.color.copy(col.mint3).lerp(col.green, 0.4).lerp(C0.setHex(STEEL), 1 - on);
        put(r.tick, -1.55, y, 0.275, Math.max(1e-3, f));
        put(r.b1, 0.4, y + 0.1, 0.19); put(r.b2, 0.0, y - 0.16, 0.19);
        r.b1.mesh.material.color.setHex(on > 0.5 ? 0xA9EBCB : STEEL2); r.b2.mesh.material.color.setHex(on > 0.5 ? 0xC9F1DE : STEEL2);
      });
      DOTS.forEach((d, i) => {
        const f = eBack(clamp((p * 1.05 - 0.2 - i * 0.1) / 0.1, 0, 1)), on = clamp(f, 0, 1);
        d.mesh.material.color.copy(col.mint3).lerp(C0.setHex(STEEL), 1 - on); put(d, -1.6 + i * 0.45, -1.3, 0.2, 1 + 0.35 * Math.sin(PI * clamp(f, 0, 1)) + 0.25 * on);
      });
      put(HM.pole, 1.5, -1.0, 0.2); put(HM.flag, 1.78, -0.78, 0.2, 1, 0, 0, Math.sin(t * 3) * 0.04);
    };

    /* ================================================================== vape: the character — cracks grow, HP drains */
    const vp = actor('vape', { W: 3.2, H: 5.2, k: 1.0, km: 0.96, gy: -2.75, gw: 2.6, gc: 0xFFC8AE, gs: 8.5, sh: 1 });
    const VD = k.pod(vp), podFill = vp.fill;
    const crack = (level) => (g, w, h) => {
      const r = rng(70 + level * 13), hit = [[0.64, 0.3], [0.3, 0.62], [0.58, 0.84]][level - 1];
      g.lineCap = 'round'; g.lineJoin = 'round';
      const ray = (x, y, a, len, depth) => {
        const pts = [[x, y]]; let cx = x, cy = y, ca = a;
        for (let s = 0; s < 4; s++) { ca += (r() - 0.5) * 0.7; const l = len / 4 * (0.7 + r() * 0.6); cx += Math.cos(ca) * l; cy += Math.sin(ca) * l; pts.push([cx, cy]); if (depth < 2 && r() < 0.45) ray(cx, cy, ca + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), len * 0.45, depth + 1); }
        [['rgba(255,255,255,.45)', 4.4, 1.5], ['rgba(16,22,20,.85)', 2.6, 0]].forEach((st) => { g.strokeStyle = st[0]; g.lineWidth = st[1]; g.beginPath(); pts.forEach((q, n) => { const X = q[0] + st[2], Y = q[1] + st[2]; if (n) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.stroke(); });
      };
      const n = 5 + level, x0 = hit[0] * w, y0 = hit[1] * h;
      for (let i = 0; i < n; i++) ray(x0, y0, (i / n) * TAU + r() * 0.5, 80 + r() * 90 + level * 18, 0);
    };
    const CR = [1, 2, 3].map((lv) => part(vp, decal(1.5, 3.0, cv(300, 600, crack(lv))), { d: 0.2 }));
    const hpTrack = part(vp, mesh(bx(0.3, 3.0, 0.2, 0.15, 4), mat(INK, { roughness: 0.3 })), { d: 0.5 });
    const hpFill = part(vp, mesh(bx(0.18, 2.78, 0.14, 0.09, 4), mat(HEX.green, { roughness: 0.25, emissive: HEX.green, emissiveIntensity: 0.25 })), { d: 0.55 });
    vp.fill = function (p, t) {
      podFill(p, t);
      const hits = [0.18, 0.46, 0.74], wob = hits.reduce((s, h) => s + (p > h ? Math.exp(-(p - h) * 26) * Math.sin((p - h) * 90) : 0), 0);
      vp.root.rotation.z += wob * 0.16; vp.root.rotation.y = (vp.side === 'l' ? 1 : -1) * 0.5 + Math.sin(t * 0.45) * 0.2; vp.root.position.x = -0.36 + (vp.off ? vp.off[0] : 0); vp.root.position.y += vp.off ? vp.off[1] : 0;
      CR.forEach((c, i) => { put(c, 0, -0.99, 0.565, 1); c.mesh.material.opacity = sstep(hits[i], hits[i] + 0.06, p); });
      const hp = 1 - 0.78 * sstep(0.1, 0.85, p), h2 = 2.78 * Math.max(0.02, hp);
      put(hpTrack, 1.38, -1.0, 0.1); put(hpFill, 1.38, -2.39 + h2 / 2, 0.14, SL(1, Math.max(0.02, hp), 1));
      hpFill.mesh.material.color.copy(col.green).lerp(col.coral, 1 - hp); hpFill.mesh.material.emissive.copy(hpFill.mesh.material.color);
    };

    /* ================================================================== games: three cards, one flips over */
    const gm = actor('games', { W: 5.3, H: 4.2, k: 0.98, km: 1, gy: -2.2, gw: 4.4, gc: 0xFFE2A8, gs: 9, sh: 1 });
    const cardFace = (bg, draw) => cv(256, 358, (g, w, h) => { rr(g, 0, 0, w, h, 26); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, w, h); draw(g, w, h); });
    const faces = {
      quiz: cardFace('#FF6A4D', (g, w, h) => { g.fillStyle = '#fff'; g.font = '800 200px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 128, 150); g.fillStyle = 'rgba(255,255,255,.34)'; [0, 1, 2].forEach((i) => { rr(g, 46, 262 + i * 24, 164 - i * 26, 14, 7); g.fill(); }); }),
      fact: cardFace('#FFB648', (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(128, 150, 84, 0, TAU); g.fill(); ico(g, ICO.bulb, 68, 90, 120, '#17201C', 1.9); g.fillStyle = 'rgba(23,32,28,.35)'; rr(g, 52, 276, 152, 14, 7); g.fill(); rr(g, 52, 300, 100, 14, 7); g.fill(); }),
      pair: cardFace('#56D19B', (g, w, h) => { [60, 148].forEach((x) => { g.fillStyle = '#fff'; rr(g, x - 6, 108, 78, 100, 18); g.fill(); g.fillStyle = '#FF6A4D'; g.beginPath(); g.arc(x + 33, 158, 20, 0, TAU); g.fill(); }); g.strokeStyle = 'rgba(23,32,28,.55)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(98, 250); g.lineTo(118, 270); g.lineTo(158, 228); g.stroke(); }),
      back: cardFace('#17201C', (g, w, h) => { g.fillStyle = 'rgba(169,235,203,.3)'; for (let r = 0; r < 9; r++) for (let x = 24 + (r % 2) * 22; x < w; x += 44) { g.beginPath(); g.arc(x, 24 + r * 44, 5, 0, TAU); g.fill(); } g.strokeStyle = '#A9EBCB'; g.lineWidth = 8; g.beginPath(); g.arc(128, 179, 46, 0, TAU); g.stroke(); })
    };
    const cardGeo = bx(2.0, 2.8, 0.12, 0.18, 5), edgeMat = mat(PAPER, { roughness: 0.4 });
    const card = (front, back) => grp([mesh(cardGeo, edgeMat), at(decal(1.96, 2.74, faces[front]), 0, 0, 0.064), at(decal(1.96, 2.74, faces[back]), 0, 0, -0.064, 0, PI, 0)]);
    const GC = [part(gm, card('quiz', 'back'), { d: 0.2 }), part(gm, card('fact', 'back'), { d: 0.4 }), part(gm, card('pair', 'back'), { d: 0.3 })];
    gm.fill = function (p, t) {
      sway(gm, t, 0.06, 0.1, 0.14);
      const sp = 0.6 + 0.4 * sstep(0, 0.45, p), F = [sstep(0.04, 0.3, p), sstep(0.28, 0.54, p), sstep(0.52, 0.78, p)];        // each card starts face down and turns over in its turn: quiz, fact, match
      put(GC[0], -1.5 * sp, -0.1 + Math.sin(t * 0.9) * 0.05, 0.05 + 0.6 * Math.sin(PI * F[0]), 1, 0, PI * (1 - F[0]) + 0.1, 0.27 * sp);
      put(GC[2], 1.5 * sp, -0.1 + Math.sin(t * 0.9 + 2) * 0.05, 0.05 + 0.6 * Math.sin(PI * F[2]), 1, 0, PI * (1 - F[2]) - 0.1, -0.27 * sp);
      put(GC[1], 0, 0.1 + Math.sin(t * 0.9 + 1) * 0.05, 0.3 + 0.6 * Math.sin(PI * F[1]), 1.08, 0, PI * (1 - F[1]), 0);
    };

    /* ================================================================== coach: a chat — your words, the coach's dots, its calm answer */
    const co = actor('coach', { W: 5.5, H: 4.3, k: 0.98, km: 1, gy: -2.2, gw: 4.2, gc: 0xBFEBD3, gs: 9, sh: 1 });
    const faceTex = cv(256, 256, (g) => {
      g.fillStyle = '#17201C'; g.beginPath(); g.ellipse(88, 112, 15, 24, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(168, 112, 15, 24, 0, 0, TAU); g.fill();
      g.strokeStyle = '#17201C'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.arc(128, 150, 46, 0.2 * PI, 0.8 * PI); g.stroke();
      g.fillStyle = 'rgba(255,106,77,.5)'; g.beginPath(); g.ellipse(52, 158, 18, 11, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(204, 158, 18, 11, 0, 0, TAU); g.fill();
    });
    const CO = {
      mine: part(co, mesh(bx(2.7, 1.25, 0.4, 0.52, 6), mat(INK, { roughness: 0.28 })), { d: 0.2 }),
      mineTail: part(co, mesh(bx(0.5, 0.5, 0.4, 0.12, 3), mat(INK, { roughness: 0.28 })), { d: 0.22 }),
      m1: part(co, mesh(bx(1.8, 0.16, 0.1, 0.08, 3), mat(PAPER, { roughness: 0.4 })), { d: 0.3 }),
      m2: part(co, mesh(bx(1.1, 0.16, 0.1, 0.08, 3), mat(PAPER, { roughness: 0.4 })), { d: 0.32 }),
      its: part(co, mesh(bx(3.1, 1.5, 0.4, 0.62, 6), mat(HEX.mint3, { roughness: 0.28 })), { d: 0.5 }),
      itsTail: part(co, mesh(bx(0.5, 0.5, 0.4, 0.12, 3), mat(HEX.mint3, { roughness: 0.28 })), { d: 0.52 }),
      a1: part(co, mesh(bx(2.2, 0.18, 0.1, 0.09, 3), mat(INK, { roughness: 0.4 })), { d: 0.6 }),
      a2: part(co, mesh(bx(1.4, 0.18, 0.1, 0.09, 3), mat(INK, { roughness: 0.4 })), { d: 0.62 }),
      av: part(co, mesh(new T.SphereGeometry(0.52, 40, 28), mat(HEX.coral2, { roughness: 0.18 })), { d: 0.8 }),
      face: part(co, decal(0.8, 0.8, faceTex), { d: 0.85 })
    };
    const TYPE = [0, 1, 2].map((i) => part(co, mesh(new T.SphereGeometry(0.15, 24, 16), mat(PAPER, { roughness: 0.3 })), { d: 0.65 + i * 0.04 }));
    co.fill = function (p, t) {
      sway(co, t, 0.06, 0.26, 0.16);
      put(CO.mine, 0.9, 1.15, 0, 1, 0, 0, 0.02); put(CO.mineTail, 1.85, 0.5, 0, 1, 0, 0, PI / 4);
      put(CO.m1, 0.65, 1.35, 0.24); put(CO.m2, 0.3, 0.97, 0.24);
      put(CO.its, -0.15, -0.6, 0.1); put(CO.itsTail, -1.4, -1.28, 0.1, 1, 0, 0, PI / 4);
      const ans = sstep(0.42, 0.7, p), typ = 1 - sstep(0.38, 0.5, p), sa = SL(Math.max(1e-3, ans), 1, 1);
      TYPE.forEach((d, i) => put(d, -0.65 + i * 0.5, -0.6 + Math.max(0, Math.sin(t * 6 - i * 0.9)) * 0.14, 0.34, Math.max(1e-3, typ)));
      put(CO.a1, -1.2 + 1.1 * ans, -0.38, 0.34, sa); put(CO.a2, -1.2 + 0.7 * ans, -0.82, 0.34, sa);
      put(CO.av, -2.0, -0.2, 0.5, 1 + 0.03 * Math.sin(t * 2)); put(CO.face, -2.0, -0.2, 1.045);
    };

    /* ================================================================== checkin: three sliders and a stopwatch */
    const ck = actor('checkin', { W: 4.5, H: 5.2, k: 0.97, km: 1, gy: -2.75, gw: 3.8, gc: 0xCFEFDD, gs: 9, sh: 1 });
    const watchTex = cv(256, 256, (g) => {
      g.fillStyle = '#FFFBF3'; g.beginPath(); g.arc(128, 128, 124, 0, TAU); g.fill();
      g.strokeStyle = '#17201C'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r0 = i % 3 ? 100 : 90; g.lineWidth = i % 3 ? 6 : 10; g.beginPath(); g.moveTo(128 + Math.sin(a) * r0, 128 - Math.cos(a) * r0); g.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112); g.stroke(); }
    });
    const CK = {
      board: part(ck, mesh(bx(3.5, 4.6, 0.28, 0.36, 6), mat(PAPER, { roughness: 0.34 })), { d: 0.1 }),
      clip: part(ck, mesh(bx(1.3, 0.55, 0.34, 0.16, 4), mat(HEX.steel, { metalness: 1, roughness: 0.22, clearcoat: 0.3 })), { d: 0.2 }),
      slot: part(ck, mesh(bx(0.6, 0.12, 0.36, 0.05, 3), mat(INK, { roughness: 0.4 })), { d: 0.25 }),
      head: part(ck, mesh(bx(1.5, 0.2, 0.08, 0.1, 3), mat(INK, { roughness: 0.4 })), { d: 0.3 }),
      watch: part(ck, mesh(coin(0.66, 0.26, 0.1), mat(INK, { roughness: 0.25 })), { d: 0.8 }),
      face: part(ck, decal(1.12, 1.12, watchTex), { d: 0.85 }),
      hand: part(ck, mesh(new T.BoxGeometry(0.07, 0.42, 0.05).translate(0, 0.14, 0), mat(HEX.coral, { roughness: 0.3 })), { d: 0.88 }),
      crown: part(ck, mesh(new T.CylinderGeometry(0.1, 0.1, 0.2, 16), mat(HEX.steel, { metalness: 1, roughness: 0.25 })), { d: 0.82 })
    };
    const SLD = [[HEX.coral, 0.82], [HEX.amber, 0.3], [HEX.green, 0.66]].map((q, i) => ({
      c: q[0], to: q[1],
      lab: part(ck, mesh(bx(0.9, 0.16, 0.08, 0.08, 3), mat(STEEL2, { roughness: 0.4 })), { d: 0.4 + i * 0.1 }),
      dot: part(ck, mesh(new T.SphereGeometry(0.15, 22, 16), mat(q[0], { roughness: 0.25 })), { d: 0.42 + i * 0.1 }),
      track: part(ck, mesh(bx(2.5, 0.16, 0.1, 0.08, 3), mat(STEEL2, { roughness: 0.4 })), { d: 0.45 + i * 0.1 }),
      fill: part(ck, mesh(bx(1, 0.16, 0.12, 0.08, 3), mat(q[0], { roughness: 0.3 })), { d: 0.48 + i * 0.1 }),
      knob: part(ck, mesh(new T.SphereGeometry(0.26, 32, 22), mat(PAPER, { roughness: 0.2 })), { d: 0.5 + i * 0.1 })
    }));
    ck.fill = function (p, t) {
      sway(ck, t, 0.06, 0.3, 0.16, 0, 0.1);
      put(CK.board, 0, -0.1, 0); put(CK.clip, 0, 2.25, 0.04); put(CK.slot, 0, 2.28, 0.04); put(CK.head, -0.7, 1.55, 0.16);
      SLD.forEach((s, i) => {
        const y = 0.72 - i * 0.98, v = lerp(0.5, s.to, eBack(clamp((p - 0.12 - i * 0.18) / 0.22, 0, 1))) + Math.sin(t * 1.4 + i * 2) * 0.012, w = 2.5 * v;
        put(s.lab, -0.83, y + 0.34, 0.15); put(s.dot, -1.45, y + 0.34, 0.16);
        put(s.track, 0, y - 0.1, 0.15); put(s.fill, -1.25 + w / 2, y - 0.1, 0.17, SL(w, 1, 1));
        put(s.knob, -1.25 + w, y - 0.1, 0.3);
      });
      const wy = -2.0, hp = sstep(0, 1, p) * TAU;
      put(CK.watch, 1.25, wy, 0.55, 1, 0, -0.25, 0); put(CK.face, 1.25, wy, 0.69 + 0.0, 1, 0, -0.25, 0); put(CK.hand, 1.25, wy, 0.72, 1, 0, -0.25, -(hp + t * 0.15)); put(CK.crown, 1.25, wy + 0.76, 0.55, 1, 0, 0, 0);
    };

    /* ================================================================== journey: a calendar filling up, and a medal */
    const jr = actor('journey', { W: 5.0, H: 4.5, k: 0.98, km: 1, gy: -2.3, gw: 4.4, gc: 0xFFE2A8, gs: 9, sh: 1 });
    const starTex = cv(256, 256, (g) => {
      g.fillStyle = '#FFFBF3'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 46 : 100; g.lineTo(128 + Math.cos(a) * r, 130 + Math.sin(a) * r); } g.closePath(); g.fill();
    });
    const JR = {
      board: part(jr, mesh(bx(4.6, 3.7, 0.3, 0.34, 6), mat(PAPER, { roughness: 0.34 })), { d: 0.1 }),
      band: part(jr, mesh(bx(4.6, 0.85, 0.34, 0.3, 5), mat(HEX.mint3, { roughness: 0.28 })), { d: 0.2 }),
      r1: part(jr, mesh(new T.CylinderGeometry(0.09, 0.09, 0.56, 16), mat(HEX.steel, { metalness: 1, roughness: 0.25 })), { d: 0.25 }),
      r2: part(jr, mesh(new T.CylinderGeometry(0.09, 0.09, 0.56, 16), mat(HEX.steel, { metalness: 1, roughness: 0.25 })), { d: 0.27 }),
      medal: part(jr, mesh(coin(0.66, 0.2, 0.09), mat(HEX.amber, { roughness: 0.2, metalness: 0.2, emissive: HEX.amber, emissiveIntensity: 0.12 })), { d: 0.9 }),
      star: part(jr, decal(0.8, 0.8, starTex), { d: 0.93 }),
      rib1: part(jr, mesh(bx(0.34, 0.9, 0.06, 0.05, 3), mat(HEX.coral, { roughness: 0.3 })), { d: 0.88 }),
      rib2: part(jr, mesh(bx(0.34, 0.9, 0.06, 0.05, 3), mat(HEX.mint3, { roughness: 0.3 })), { d: 0.89 })
    };
    const DAYS = []; for (let i = 0; i < 28; i++) DAYS.push(part(jr, mesh(bx(0.5, 0.5, 0.1, 0.16, 3), mat(STEEL2, { roughness: 0.3 })), { d: 0.35 + (i / 28) * 0.5 }));
    jr.fill = function (p, t) {
      sway(jr, t, 0.1, 0.36, 0.16, 0, 0.1);
      put(JR.board, 0, 0, 0); put(JR.band, 0, 1.43, 0.0); put(JR.r1, -1.2, 1.98, 0.0); put(JR.r2, 1.2, 1.98, 0.0);
      const nLit = sstep(0.04, 0.82, p) * 22;
      DAYS.forEach((d, i) => {
        const cx = -1.8 + (i % 7) * 0.6, cy = 0.62 - ((i / 7) | 0) * 0.62, f = clamp(nLit - i, 0, 1), today = i === Math.floor(nLit) && nLit < 22;
        d.mesh.material.color.copy(C0.setHex(STEEL2)).lerp(col.mint3, f).lerp(col.green, 0.35 * f); if (today) d.mesh.material.color.lerp(col.coral, 0.85);
        put(d, cx, cy, 0.17 + 0.05 * f, 1 + (today ? 0.1 + 0.05 * Math.sin(t * 5) : 0.12 * Math.sin(PI * f)));
      });
      const m = eBack(clamp((p - 0.74) / 0.18, 0, 1));
      put(JR.medal, 1.9, -1.55, 0.55, Math.max(1e-3, m), 0, Math.sin(t * 0.9) * 0.3, 0); put(JR.star, 1.9, -1.55, 0.67, Math.max(1e-3, m), 0, Math.sin(t * 0.9) * 0.3, 0);
      put(JR.rib1, 1.68, -2.28, 0.5, Math.max(1e-3, m), 0, 0, 0.18); put(JR.rib2, 2.12, -2.28, 0.5, Math.max(1e-3, m), 0, 0, -0.18);
    };

    /* ================================================================== learn: books, a bulb, a play badge */
    const ln = actor('learn', { W: 5.0, H: 4.9, k: 0.96, km: 1, gy: -2.5, gw: 4.6, gc: 0xFFE6B0, gs: 9, sh: 1 });
    const book = (w, h, d, cover) => {
      const cm = mat(cover, { roughness: 0.3 }), pm = mat(PAPER, { roughness: 0.5 });
      return grp([at(mesh(bx(w, 0.09, d, 0.04, 3), cm), 0, h / 2 - 0.045, 0), at(mesh(bx(w, 0.09, d, 0.04, 3), cm), 0, -h / 2 + 0.045, 0), at(mesh(bx(0.16, h, d, 0.07, 3), cm), -w / 2 + 0.08, 0, 0), at(mesh(bx(w - 0.32, h - 0.14, d - 0.1, 0.04, 3), pm), 0.06, 0, 0), at(mesh(bx(w * 0.4, 0.03, d * 0.2, 0.05, 3), mat(PAPER, { roughness: 0.4 })), -0.3, h / 2 + 0.005, d * 0.18)]);
    };
    const LN = {
      b1: part(ln, book(3.5, 0.6, 2.5, 0x24312B), { d: 0.1 }),
      b2: part(ln, book(3.2, 0.56, 2.3, HEX.mint3), { d: 0.2 }),
      b3: part(ln, book(2.9, 0.5, 2.1, HEX.coral), { d: 0.3 }),
      glass: part(ln, mesh(new T.SphereGeometry(0.74, 44, 30), mat(0xFFF3D6, { transparent: true, opacity: 0.3, roughness: 0.05, envMapIntensity: 1.7, depthWrite: false })), { d: 0.7 }),
      core: part(ln, mesh(new T.SphereGeometry(0.46, 36, 26), mat(HEX.amber, { roughness: 0.3, emissive: HEX.amber, emissiveIntensity: 0.55 })), { d: 0.72 }),
      neck: part(ln, mesh(new T.CylinderGeometry(0.3, 0.26, 0.26, 28), mat(HEX.steel, { metalness: 1, roughness: 0.25 })), { d: 0.75 }),
      cap: part(ln, mesh(new T.CylinderGeometry(0.2, 0.2, 0.16, 24), mat(INK, { roughness: 0.3 })), { d: 0.77 }),
      play: part(ln, mesh(coin(0.42, 0.14, 0.06), mat(HEX.coral, { roughness: 0.25 })), { d: 0.95 }),
      tri: part(ln, decal(0.42, 0.42, cv(128, 128, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(44, 30); g.lineTo(44, 98); g.lineTo(100, 64); g.closePath(); g.fill(); })), { d: 0.97 })
    };
    LN.glass.mesh.renderOrder = 3;
    const RAY = []; for (let i = 0; i < 8; i++) RAY.push(part(ln, mesh(new T.CapsuleGeometry(0.045, 0.3, 4, 8), mat(HEX.amber, { roughness: 0.3, emissive: HEX.amber, emissiveIntensity: 0.4 })), { d: 0.8 + i * 0.02 }));
    ln.fill = function (p, t) {
      sway(ln, t, 0.16, 0.3, 0.16);
      put(LN.b1, 0, -1.5, 0, 1, 0, 0.12, 0); put(LN.b2, 0.12, -0.9, 0, 1, 0, -0.16, 0); put(LN.b3, -0.05, -0.36, 0, 1, 0, 0.1, 0);
      const by = 0.95 + Math.sin(t * 1.2) * 0.07, glow = 0.35 + 0.65 * sstep(0.05, 0.6, p);
      put(LN.glass, 0.1, by, 0); put(LN.core, 0.1, by, 0, 0.8 + 0.25 * glow + 0.04 * Math.sin(t * 3)); LN.core.mesh.material.emissiveIntensity = 0.25 + 0.7 * glow;
      put(LN.neck, 0.1, by - 0.84, 0); put(LN.cap, 0.1, by - 1.04, 0);
      RAY.forEach((r, i) => {
        const a = i / 8 * TAU + PI / 8, rad = 1.1 + 0.12 * Math.sin(t * 2 + i), s = Math.max(1e-3, glow * (0.7 + 0.3 * Math.sin(t * 2.4 + i * 1.3)));
        put(r, 0.1 + Math.cos(a) * rad, by + Math.sin(a) * rad, 0, s, 0, 0, a - PI / 2);
      });
      put(LN.play, 1.45, -1.7, 1.05, 1, 0, -0.2, 0); put(LN.tri, 1.45, -1.7, 1.125, 1, 0, -0.2, 0);
    };

    /* ================================================================== support: a heart, a letter, a call */
    const su = actor('support', { W: 5.3, H: 4.6, k: 0.98, km: 1, gy: -2.35, gw: 4.2, gc: 0xFFC9B8, gs: 9, sh: 1 });
    const smooth = (g) => {                                   // merge the extruded heart's corners so the glossy surface reads as one soft shape
      const p = g.attributes.position, map = new Map(), pos = [], idx = [];
      for (let i = 0; i < p.count; i++) { const key = p.getX(i).toFixed(4) + ',' + p.getY(i).toFixed(4) + ',' + p.getZ(i).toFixed(4); let j = map.get(key); if (j === undefined) { j = pos.length / 3; map.set(key, j); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } idx.push(j); }
      const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setIndex(idx); o.computeVertexNormals(); return o;
    };
    const heartGeo = (() => {
      const pts = []; for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; pts.push(new T.Vector2(0.092 * 16 * Math.pow(Math.sin(a), 3), 0.092 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)))); }
      const g = new T.ExtrudeGeometry(new T.Shape(pts), { depth: 0.5, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelSegments: 9, curveSegments: 1 });
      g.center(); return smooth(g);
    })();
    const letterTex = cv(256, 176, (g) => {
      rr(g, 0, 0, 256, 176, 14); g.clip(); g.fillStyle = '#FFF6E9'; g.fillRect(0, 0, 256, 176);
      g.strokeStyle = '#D9D2C2'; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(8, 12); g.lineTo(128, 108); g.lineTo(248, 12); g.stroke();
      g.fillStyle = '#FF6A4D'; g.beginPath(); g.arc(128, 104, 26, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(128, 116); g.bezierCurveTo(100, 96, 112, 84, 128, 98); g.bezierCurveTo(144, 84, 156, 96, 128, 116); g.fill();
    });
    const callTex = cv(128, 128, (g) => { ico(g, ICO.phone, 20, 20, 88, '#17201C', 2.3); });
    const SU = {
      heart: part(su, mesh(heartGeo, mat(HEX.coral, { roughness: 0.2, clearcoat: 1, emissive: HEX.coral, emissiveIntensity: 0.08 })), { d: 0.4 }),
      letter: part(su, grp([mesh(bx(2.1, 1.44, 0.14, 0.1, 4), mat(PAPER, { roughness: 0.4 })), at(decal(2.06, 1.4, letterTex), 0, 0, 0.075)]), { d: 0.7 }),
      call: part(su, mesh(bx(1.6, 1.25, 0.32, 0.5, 5), mat(HEX.mint3, { roughness: 0.25 })), { d: 0.8 }),
      ph: part(su, decal(0.82, 0.82, callTex), { d: 0.85 })
    };
    const SPK = [0, 1, 2].map((i) => part(su, mesh(new T.SphereGeometry(1, 20, 14), mat([HEX.amber, HEX.mint3, HEX.coral2][i], { roughness: 0.2 })), { d: 0.9 + i * 0.03 }));
    su.fill = function (p, t) {
      sway(su, t, 0.04, 0.2, 0.2);
      const ph = (t % 1.25) / 1.25, beat = Math.exp(-ph * 9) * 0.1 + Math.exp(-Math.pow((ph - 0.3) * 9, 2)) * 0.06;
      put(SU.heart, 0, 0.05, 0, 1 + beat, 0, Math.sin(t * 0.6) * 0.1, 0);
      put(SU.letter, -1.25, -1.3 + Math.sin(t * 1.0) * 0.05, 0.9, 1, 0, 0.1, 0.2);
      put(SU.call, 1.45, 1.35 + Math.sin(t * 1.1 + 1) * 0.05, 0.9, 1, 0, -0.1, -0.12);
      put(SU.ph, 1.45, 1.35 + Math.sin(t * 1.1 + 1) * 0.05, 1.07, 1, 0, -0.1, -0.12 + Math.sin(t * 7) * 0.06 * (1 - sstep(0.1, 0.5, p)));
      [[-1.7, 1.5, 0.2], [1.8, -0.9, 0.3], [-0.2, 2.05, 0.2]].forEach((q, i) => put(SPK[i], q[0] + Math.sin(t * 0.8 + i) * 0.08, q[1] + Math.sin(t * 1.0 + i * 2) * 0.1, q[2], 0.12 + 0.04 * i));
    };

    /* ================================================================== privacy: switches that are yours to flip, and a padlock that closes */
    const pv = actor('privacy', { W: 5.0, H: 4.5, k: 0.98, km: 1, gy: -2.3, gw: 4.2, gc: 0xBFEBD3, gs: 9, sh: 1 });
    const keyTex = cv(128, 192, (g) => { g.fillStyle = '#0B2A1E'; g.beginPath(); g.arc(64, 70, 32, 0, TAU); g.fill(); g.beginPath(); g.moveTo(46, 90); g.lineTo(82, 90); g.lineTo(90, 164); g.lineTo(38, 164); g.closePath(); g.fill(); });
    const shackle = grp([mesh(new T.TorusGeometry(0.52, 0.14, 20, 44, PI), mat(HEX.steel, { metalness: 1, roughness: 0.22, clearcoat: 0.3 })), at(mesh(new T.CylinderGeometry(0.14, 0.14, 0.5, 20), mat(HEX.steel, { metalness: 1, roughness: 0.22 })), -0.52, -0.25, 0), at(mesh(new T.CylinderGeometry(0.14, 0.14, 0.5, 20), mat(HEX.steel, { metalness: 1, roughness: 0.22 })), 0.52, -0.25, 0)]);
    const PV = {
      panel: part(pv, mesh(bx(3.9, 3.1, 0.28, 0.34, 6), mat(PAPER, { roughness: 0.34 })), { d: 0.1 }),
      lock: part(pv, mesh(bx(1.8, 1.5, 0.8, 0.3, 6), mat(HEX.green, { roughness: 0.22 })), { d: 0.7 }),
      key: part(pv, decal(0.45, 0.68, keyTex), { d: 0.75 }),
      shackle: part(pv, shackle, { d: 0.8 })
    };
    const SW = [[1, 1], [1, 0.0], [0, 1]].map((q, i) => ({
      from: q[0], to: q[1], ph: [0.62, 0.3, 0.12][i],
      bar: part(pv, mesh(bx(1.5, 0.18, 0.08, 0.09, 3), mat(STEEL2, { roughness: 0.4 })), { d: 0.3 + i * 0.1 }),
      bar2: part(pv, mesh(bx(0.9, 0.12, 0.08, 0.06, 3), mat(STEEL2, { roughness: 0.4 })), { d: 0.32 + i * 0.1 }),
      track: part(pv, mesh(bx(1.15, 0.56, 0.16, 0.28, 5), mat(HEX.mint3, { roughness: 0.25 })), { d: 0.4 + i * 0.1 }),
      knob: part(pv, mesh(new T.SphereGeometry(0.22, 28, 20), mat(PAPER, { roughness: 0.2 })), { d: 0.42 + i * 0.1 })
    }));
    pv.fill = function (p, t) {
      sway(pv, t, 0.08, 0.3, 0.16);
      put(PV.panel, -0.3, 0.7, 0);
      SW.forEach((s, i) => {
        const y = 1.6 - i * 0.72, on = lerp(s.from, s.to, sstep(s.ph, s.ph + 0.2, p));
        put(s.bar, -1.35, y + 0.12, 0.18); put(s.bar2, -1.65, y - 0.14, 0.18);
        put(s.track, 0.75, y, 0.18); s.track.mesh.material.color.copy(C0.setHex(0xCFC9BB)).lerp(col.mint3, on);
        put(s.knob, 0.75 + (on - 0.5) * 0.58, y, 0.34, 1 + 0.15 * Math.sin(PI * clamp(on * (1 - on) * 4, 0, 1)));
      });
      const lift = 0.24 * (1 - sstep(0.18, 0.55, p)), lx = 1.3, ly = -1.5, ls = 0.74;
      put(PV.lock, lx, ly, 0.95, ls, 0, -0.15, 0); put(PV.key, lx, ly, 1.29, ls, 0, -0.15, 0);
      put(PV.shackle, lx, ly + (1.0 + lift) * ls, 0.95, ls, 0, -0.15, lift * 0.25);
    };

    /* the real size of each picture (all poses, both sides) → how big its slot must be, where its middle is, where its shadow falls */
    const measure = (list) => list.forEach((a) => {
      const box = new T.Box3(), tmp = new T.Box3();
      ['l', 'r'].forEach((side) => [0, 0.5, 1].forEach((p) => {
        a.side = side; a.off = null; a.fill(p, 0);
        a.parts.forEach((pt) => { pt.mesh.position.copy(pt.hp); pt.mesh.quaternion.copy(pt.hq); pt.mesh.scale.copy(pt.hs); });
        a.root.updateMatrixWorld(true); tmp.setFromObject(a.root); box.union(tmp);
      }));
      const w = box.max.x - box.min.x, h = box.max.y - box.min.y;
      a.off = [-(box.max.x + box.min.x) / 2, -(box.max.y + box.min.y) / 2];
      a.W = w * 1.2; a.H = h * 1.08; a.k = 1; a.km = 1.04; a.gy = -h / 2 - 0.15; a.gw = w * 0.85; a.gs = Math.max(w, h) * 1.75;
      a.parts.forEach((pt) => { pt.mesh.position.set(0, 0, 0); pt.mesh.quaternion.identity(); pt.mesh.scale.set(1, 1, 1); });
    });
    measure([ap, so, hm, vp, gm, co, ck, jr, ln, su, pv]);

    /* the next kits (js/stage-story.js …) build with the same little tools */
    k.shared = { PI, bx, mesh, grp, at, put, SL, C0, puckGeo, coin, rr, cv, flat, decal, ICO, ico, sway, mat, PAPER, STEEL, STEEL2, INK, heartGeo, smooth, book, card, faces, measure };
  });
})();
