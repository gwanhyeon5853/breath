/* BREATH film — the introduction page's 3D pictures, for the film (made by tools/page3d_copy.py from the page's own files; do not edit this copy,
 * and the page's files are never changed). film/world.js drives it on the film's clock. */
/* BREATH — the pictures of the about page's feature tour (js/stage.js plugs them in through BREATH.stageKits).
 *
 * Eleven small, clean 3D objects in the same clay-and-gloss style as the hero character, one per step of the tour:
 *   app      an iPhone-like phone showing the BREATH home screen, where one checklist item ticks itself (the tour's opening)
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

    /* ================================================================== app: an iPhone-like phone showing the BREATH home screen
       The phone is built like the real thing: a flat-sided titanium frame with softly rounded edges, black glass with thin bezels, the side buttons, and a screen
       whose corners follow the frame. The screen is the app's own Home on a phone, in the same order and words: the greeting, the vape character's card (the same
       drawing the app uses), the SOS card, today's checklist, the top of the Journey card, and the tab bar. Only small, slow things move: the phone turns a little,
       one checklist item ticks itself every few seconds, and a faint glass reflection slides over the screen. Every word follows the page language. */
    const FONT = '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    const LANG = () => (document.documentElement.lang === 'en' ? 'en' : 'ko');
    const live = [];                                                          // canvases whose words depend on the language (or on a picture that arrives later)
    const SS = 2;                                                             // drawn at twice the size: the words stay sharp on a phone screen and when the phone turns
    const lcv = (w, h, draw) => {
      const c = document.createElement('canvas'); c.width = w * SS; c.height = h * SS;
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16;      // three.js keeps it to what the device allows
      const paint = () => { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.save(); g.scale(SS, SS); draw(g, w, h, LANG()); g.restore(); t.needsUpdate = true; };
      paint(); live.push(paint); return t;
    };
    const repaint = () => live.forEach((f) => f());
    try { new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); } catch (e) { /* old browser: the words stay in the first language */ }
    const fontsFor = (text) => { if (!document.fonts || !document.fonts.load) return; Promise.all(['500', '600', '700', '800'].map((wt) => document.fonts.load(wt + ' 30px "Pretendard Variable"', text))).then(repaint, () => {}); };
    const txt = (g, s, x, y, size, weight, color, align) => { g.font = (weight || 600) + ' ' + size + 'px ' + FONT; g.fillStyle = color; g.textAlign = align || 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); };
    ICO.menu = 'M4 7h16M4 12h16M4 17h16';

    /* the phone itself: frame, glass front and buttons in one group (w × h, the frame is d deep plus its rounded edges) */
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
    const slabG = (w, h, d, r, b) => { const g = new T.ExtrudeGeometry(rrShape(w - 2 * b, h - 2 * b, Math.max(0.01, r - b)), { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 9, curveSegments: 40 }); g.translate(0, 0, -d / 2); return softG(g); };
    /* a light, satin "silver sage" frame (a dark metal one looked heavy and stiff next to the page's soft greens) */
    const TITAN = mat(0xC3CCC6, { metalness: 0.78, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 1.25, sheen: 0.3, sheenColor: new T.Color(0xE8F3EC) });
    const GLASS = mat(0x0B0D0E, { metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.2 });
    const RAD = 0.185, BEZ = 0.056;                                           // the corner (share of the width) and the black border around the screen
    const iphone = (w, h, d) => {
      const r = w * RAD, g = new T.Group(), b = d * 0.4;
      g.add(mesh(slabG(w, h, d, r, b), TITAN));                                                        // the frame (flat sides, soft edges); its face is at d/2 + b
      const gl = mesh(slabG(w - 0.05, h - 0.05, 0.012, r - 0.025, 0.006), GLASS); gl.position.z = d / 2 + b + 0.006; g.add(gl);   // the black glass front, just proud of the frame
      const btn = (x, y, len) => { const m = mesh(bx(0.045, len, d * 0.42, 0.02, 3), TITAN); m.position.set(x, y, 0); g.add(m); };
      btn(-w / 2 - 0.012, h * 0.3, 0.16); btn(-w / 2 - 0.012, h * 0.19, 0.3); btn(-w / 2 - 0.012, h * 0.11, 0.3);   // action button, volume up, volume down
      btn(w / 2 + 0.012, h * 0.17, 0.46);                                                              // side button
      return g;
    };
    const screenOf = (w, h) => ({ w: w - 2 * BEZ, h: h - 2 * BEZ, r: w * RAD - BEZ });                  // the lit screen inside the bezel; its corners follow the frame's
    const faceZ = (d) => d / 2 + d * 0.4 + 0.028;                                                      // where a phone's screen sits: just in front of its glass
    /* the glass reflection: a faint diagonal band of light that slides over the screen as the phone turns */
    const glareTex = cv(256, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, h * 0.15, w, h * 0.55);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.38, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.075)'); gr.addColorStop(0.66, 'rgba(255,255,255,.02)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    const glare = (w, h, rr0) => {
      const t = glareTex.clone(); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.repeat.set(0.62, 0.62); t.needsUpdate = true;
      const alpha = cv(128, 256, (g, cw, ch) => { g.fillStyle = '#fff'; rr(g, 0, 0, cw, ch, rr0 * cw); g.fill(); });
      return mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, alphaMap: alpha, transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending }));
    };
    const glide = (gl, root, t) => { const m = gl.mesh.material.map; if (m) m.offset.set(0.2 - root.rotation.y * 0.9 + Math.sin(t * 0.3) * 0.04, 0.2 + root.rotation.x * 0.6); };
    /* status bar + Dynamic Island, shared by both phone screens (drawn for a screen w px wide) */
    const statusBar = (g, w) => {
      const k = w / 600, ink = '#101614';
      g.fillStyle = '#000'; rr(g, w / 2 - 94 * k, 22 * k, 188 * k, 54 * k, 27 * k); g.fill();
      txt(g, '9:41', 84 * k, 60 * k, 28 * k, 700, ink, 'center');
      g.fillStyle = ink; [0, 1, 2, 3].forEach((i) => { const bh = (8 + i * 4.5) * k; rr(g, (436 + i * 10) * k, 58 * k - bh, 6.5 * k, bh, 2 * k); g.fill(); });
      g.strokeStyle = ink; g.lineCap = 'round';
      [15, 9.5].forEach((rad) => { g.lineWidth = 3 * k; g.beginPath(); g.arc(499 * k, 60 * k, rad * k, -PI * 0.75, -PI * 0.25); g.stroke(); });
      g.fillStyle = ink; g.beginPath(); g.moveTo(499 * k, 60 * k); g.arc(499 * k, 60 * k, 4.5 * k, -PI * 0.75, -PI * 0.25); g.closePath(); g.fill();
      g.globalAlpha = 0.4; g.lineWidth = 2 * k; rr(g, 524 * k, 41 * k, 42 * k, 21 * k, 6.5 * k); g.stroke(); g.globalAlpha = 1;
      rr(g, 527 * k, 44 * k, 30 * k, 15 * k, 4 * k); g.fill(); rr(g, 568 * k, 48 * k, 3 * k, 7 * k, 1.5 * k); g.fill();
    };

    const ap = actor('app', { W: 3.6, H: 5.6, k: 1, km: 1, gy: -2.9, gw: 3.1, gc: 0xBFEBD3, gs: 10, sh: 0.85 });
    const PW = 2.3, PH = 4.78, PD = 0.2, SCR = screenOf(PW, PH), CW = 600, CH = Math.round(CW * SCR.h / SCR.w), KP = SCR.w / CW, SCR_R = Math.round(SCR.r / KP);
    /* the app's own words (js/i18n-ko-*.js), drawn at about 1.5 × the app's size on a phone */
    const NAME = {
      ko: { hello: '다시 오셨네요.', lead: '작은 걸음 하나도 소중해요.', dday: 'D-12', day: '30일 중 18일째', left: '12일 남았어요',
        sos: '지금 도움이 필요해요', sosD: '호흡 가이드, 충동 타이머, 짧은 활동', list: '오늘의 체크리스트',
        items: ['물 한 잔으로 시작하기', '가방 맨 밑에 숨겨 두기', '피우고 싶을 땐? 5분 걷기'], journey: '나의 여정', tabs: ['홈', '코치', 'SOS', '여정', '더보기'] },
      en: { hello: 'Welcome back.', lead: 'Every small step matters.', dday: 'D-12', day: 'Day 18 of 30', left: '12 days to go',
        sos: 'I NEED SUPPORT RIGHT NOW', sosD: 'Breathing, urge timers and quick activities', list: 'Today’s checklist',
        items: ['Start with a glass of water', 'Hide it at the bottom of your bag', 'Want to vape? Walk for five minutes'], journey: 'Journey', tabs: ['Home', 'Coach', 'SOS', 'Journey', 'More'] }
    };
    fontsFor(['ko', 'en'].map((l) => Object.values(NAME[l]).map((v) => (Array.isArray(v) ? v.join('') : v)).join('')).join(''));
    /* the vape character: the app's own drawing, turned into a picture once per language (its refill bottle carries the flavour's name); the screen is drawn again when it arrives */
    const charPic = {};
    (function drawChar() {
      const A = B.vapeArt; if (!A || !A.svg) return;
      [['ko', '블루베리'], ['en', 'Blueberry']].forEach(([L, flavorLabel]) => {
        try {
          const svg = A.svg({ design: 'podmod', color: '#3F7BE8', accent: '#FFFFFF', pattern: 'stripes', flavor: 'blueberry', flavorLabel, dmg: 0.6, seed: 7 });
          const src = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="640" ').replace(/ data-i18n-skip(?=[\s>\/])/g, ' data-i18n-skip="1"').replace(/&nbsp;/g, '&#160;');
          const img = new Image(); img.onload = () => { charPic[L] = img; repaint(); }; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
        } catch (e) { /* no picture: the card simply shows its words */ }
      });
    })();
    /* where things sit on the screen (canvas px); one corner radius for every box, like the app (10px × 1.5) */
    const R = 15, X0 = 32, XW = CW - 64, CARD_Y = 236, CARD_H = 300, SOS_Y = 556, SOS_H = 112, LIST_Y = 688, LIST_H = 286, ROW0 = 768, ROWS = 64, BOX = 44, J_Y = 994;
    const pcard = (g, x, y, w, h) => { g.save(); g.shadowColor = 'rgba(16,40,30,.075)'; g.shadowBlur = 30; g.shadowOffsetY = 8; g.fillStyle = '#FFFFFF'; rr(g, x, y, w, h, R); g.fill(); g.restore(); };
    const tick = (g, x, y, s, color) => { g.save(); g.strokeStyle = color; g.lineWidth = s * 0.09; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x + s * 0.29, y + s * 0.52); g.lineTo(x + s * 0.44, y + s * 0.67); g.lineTo(x + s * 0.72, y + s * 0.36); g.stroke(); g.restore(); };
    const ITEM_X = X0 + 26 + BOX + 20;
    const screen = lcv(CW, CH, (g, w, h, L) => {
      const n = NAME[L];
      rr(g, 0, 0, w, h, SCR_R); g.clip();
      g.fillStyle = '#F3F5F3'; g.fillRect(0, 0, w, h);
      const top = g.createRadialGradient(w * 0.2, -40, 10, w * 0.2, -40, w * 1.05); top.addColorStop(0, 'rgba(201,236,214,.75)'); top.addColorStop(1, 'rgba(201,236,214,0)'); g.fillStyle = top; g.fillRect(0, 0, w, h * 0.45);
      statusBar(g, w);
      txt(g, n.hello, X0 + 4, 160, 44, 800, '#101614'); txt(g, n.lead, X0 + 4, 204, 22, 500, '#656D67');
      /* the vape character's card: the character on the left, its D-day and HP on the right */
      pcard(g, X0, CARD_Y, XW, CARD_H);
      g.fillStyle = '#EEF5F0'; rr(g, X0 + 18, CARD_Y + 18, 214, CARD_H - 36, R); g.fill();
      const pic = charPic[L]; if (pic) { const ph = 244, pw = ph * 0.75; g.drawImage(pic, X0 + 18 + (214 - pw) / 2, CARD_Y + CARD_H - 18 - ph - 4, pw, ph); }
      const rx = X0 + 256, rw = X0 + XW - 24 - rx;
      txt(g, n.dday, rx, CARD_Y + 92, 60, 800, '#0B7A4B'); txt(g, n.day, rx, CARD_Y + 134, 22, 700, '#101614'); txt(g, n.left, rx, CARD_Y + 166, 19, 500, '#656D67');
      txt(g, 'HP', rx, CARD_Y + 226, 17, 700, '#656D67');
      g.fillStyle = '#F4E6E1'; rr(g, rx, CARD_Y + 240, rw, 16, 8); g.fill();
      const hg = g.createLinearGradient(rx, 0, rx + rw * 0.4, 0); hg.addColorStop(0, '#E8866D'); hg.addColorStop(1, '#F3B7A3'); g.fillStyle = hg; rr(g, rx, CARD_Y + 240, rw * 0.4, 16, 8); g.fill();
      /* the SOS card, dark as in the app */
      const sg = g.createLinearGradient(X0, SOS_Y, X0 + XW, SOS_Y + SOS_H); sg.addColorStop(0, '#0E1A16'); sg.addColorStop(1, '#1F352D');
      g.fillStyle = sg; rr(g, X0, SOS_Y, XW, SOS_H, R); g.fill();
      txt(g, n.sos, X0 + 30, SOS_Y + 50, 23, 800, '#FFFFFF'); txt(g, n.sosD, X0 + 30, SOS_Y + 82, 18, 500, 'rgba(234,242,236,.7)');
      /* today's checklist: the first item is done, the second ticks itself (an overlay, see below) */
      pcard(g, X0, LIST_Y, XW, LIST_H);
      txt(g, n.list, X0 + 26, LIST_Y + 52, 24, 800, '#101614');
      n.items.forEach((label, i) => {
        const y = ROW0 + i * ROWS, done = i === 0;
        if (done) { g.fillStyle = '#19B374'; rr(g, X0 + 26, y, BOX, BOX, R); g.fill(); tick(g, X0 + 26, y, BOX, '#FFFFFF'); }
        else { g.fillStyle = '#FFFFFF'; g.strokeStyle = '#C9D1CB'; g.lineWidth = 3; rr(g, X0 + 27.5, y + 1.5, BOX - 3, BOX - 3, R - 1); g.fill(); g.stroke(); }
        txt(g, label, ITEM_X, y + 30, 22, 600, done ? '#8A928C' : '#101614');
      });
      /* the top of the next card: the page goes on under the tab bar */
      pcard(g, X0, J_Y, XW, 260); txt(g, n.journey, X0 + 26, J_Y + 52, 24, 800, '#101614');
      /* the tab bar, with the raised SOS button, and the home indicator */
      const ty = h - 182;
      g.fillStyle = 'rgba(255,255,255,.96)'; g.fillRect(0, ty, w, 182); g.fillStyle = 'rgba(16,22,20,.08)'; g.fillRect(0, ty, w, 1.5);
      ['home', 'coach', null, 'journey', 'menu'].forEach((id, i) => {
        const cx = 60 + i * 120, on = i === 0, c = on ? '#0B7A4B' : '#8A928C';
        if (!id) { g.save(); g.shadowColor = 'rgba(14,26,22,.28)'; g.shadowBlur = 20; g.shadowOffsetY = 8; g.fillStyle = '#101614'; rr(g, cx - 39, ty - 30, 78, 78, R); g.fill(); g.restore(); ico(g, ICO.sos, cx - 18, ty - 9, 36, '#7FE0B0', 2.2); txt(g, n.tabs[i], cx, ty + 84, 18, 700, '#101614', 'center'); return; }
        ico(g, ICO[id], cx - 17, ty + 22, 34, c, 2); txt(g, n.tabs[i], cx, ty + 84, 18, on ? 700 : 600, c, 'center');
      });
      g.fillStyle = '#101614'; rr(g, w / 2 - 90, h - 28, 180, 9, 4.5); g.fill();
    });
    /* the second checklist item ticking: a filled box that pops in, and a soft white veil that greys its words */
    const chkTex = cv(100, 100, (g) => { g.fillStyle = '#19B374'; rr(g, 6, 6, 88, 88, 30); g.fill(); tick(g, 6, 6, 88, '#FFFFFF'); });
    const veilTex = cv(64, 32, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.62)'; g.fillRect(0, 0, w, h); });
    const TS = BOX * KP * 100 / 88, VW = 400;
    const AP = {
      body: part(ap, iphone(PW, PH, PD), { ex: [0, -0.3, 0], d: 0.1 }),
      screen: part(ap, decal(SCR.w, SCR.h, screen), { ex: [0, 0, 0.8], d: 0.4 }),
      glare: part(ap, glare(SCR.w, SCR.h, SCR_R / CW), { ex: [0, 0, 0.8], d: 0.45 }),
      veil: part(ap, decal(VW * KP, 36 * KP, veilTex), { ex: [0, 0, 0.8], d: 0.4 }),
      tick: part(ap, decal(TS, TS, chkTex), { ex: [0, 0, 0.8], d: 0.4 })
    };
    AP.screen.mesh.renderOrder = 1; AP.veil.mesh.renderOrder = 2; AP.tick.mesh.renderOrder = 3; AP.glare.mesh.renderOrder = 4;   // see-through layers on one face, in a fixed order
    const wx = (x) => (x - CW / 2) * KP, wy = (y) => (CH / 2 - y) * KP;
    ap.fill = function (p, t) {
      /* a relaxed three-quarter pose: turned toward the text, leaning back a touch and tipped slightly, floating slowly (an upright, square-on phone looked stiff) */
      const sd = ap.side === 'l' ? 1 : -1;
      EU.set(0.08 + Math.sin(t * 0.5) * 0.03, sd * 0.34 + Math.sin(t * 0.42) * 0.07, -sd * 0.05 + Math.sin(t * 0.37) * 0.018); ap.root.rotation.copy(EU);
      ap.root.position.set(ap.off ? ap.off[0] : 0, (ap.off ? ap.off[1] : 0) + Math.sin(t * 0.8) * 0.08, 0);
      const fz = faceZ(PD);
      put(AP.body, 0, 0, 0); put(AP.screen, 0, 0, fz); put(AP.glare, 0, 0, fz + 0.004); glide(AP.glare, ap.root, t);
      /* every 7 s: the box pops in at 2.4 s, stays, and fades away just before the next round */
      const c = ((Math.max(0, t || 0) % 7) + 7) % 7, on = c < 2.4 ? 0 : c < 6.2 ? 1 : Math.max(0, 1 - (c - 6.2) / 0.6);
      const pop = c < 2.4 ? 0 : c < 2.8 ? eBack((c - 2.4) / 0.4) : 1;
      const y1 = ROW0 + ROWS + BOX / 2;
      AP.tick.mesh.material.opacity = on; AP.veil.mesh.material.opacity = on;
      put(AP.tick, wx(X0 + 26 + BOX / 2), wy(y1), fz + 0.0015, on > 0 ? Math.max(1e-3, c < 6.2 ? pop : 1) : 1e-3);
      put(AP.veil, wx(ITEM_X - 6 + VW / 2), wy(y1 - 4), fz + 0.001, on > 0 ? 1 : 1e-3);
    };
    k.phoneKit = { faceZ, screenOf, iphone, glare, glide, statusBar, lcv, txt, fontsFor, FONT };   // the safety scene builds the same phone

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
    const PK = k.phoneKit, LW = 2.0, LH = 4.16, LD = 0.18, LS = PK.screenOf(LW, LH), LSW = LS.w, LSH = LS.h, LCW = 520, LCH = Math.round(LCW * LSH / LSW), LCR = Math.round(LS.r * LCW / LSW);
    const LNAME = { ko: { title: '내 기록', sub: '광고에 쓰지 않아요', rows: ['하루 체크인', 'SOS 기록', '코치와의 대화', '나의 vape'] },
                    en: { title: 'My records', sub: 'Never used for ads', rows: ['Check-ins', 'SOS sessions', 'Coach chats', 'My Vape'] } };
    PK.fontsFor(LNAME.ko.title + LNAME.ko.sub + LNAME.ko.rows.join('') + LNAME.en.title + LNAME.en.sub + LNAME.en.rows.join(''));
    const localScreen = PK.lcv(LCW, LCH, (g, w, h, L) => {
      const n = LNAME[L];
      rr(g, 0, 0, w, h, LCR); g.clip();
      g.fillStyle = '#F3F5F3'; g.fillRect(0, 0, w, h);
      PK.statusBar(g, w);
      PK.txt(g, n.title, w / 2, 300, 50, 800, '#101614', 'center'); PK.txt(g, n.sub, w / 2, 346, 25, 500, '#656D67', 'center');
      n.rows.forEach((label, i) => {
        const y = 400 + i * 104;
        g.save(); g.shadowColor = 'rgba(16,22,20,.07)'; g.shadowBlur = 12; g.shadowOffsetY = 3; g.fillStyle = '#fff'; rr(g, 30, y, w - 60, 88, 14); g.fill(); g.restore();
        PK.txt(g, label, 58, y + 54, 27, 700, '#101614'); ico(g, ICO.lock, w - 84, y + 30, 28, '#8A928C', 2);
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
      glare: part(lc, PK.glare(LSW, LSH, LCR / LCW), { ex: [0, 0, 0.8], d: 0.45 }),
      shield: part(lc, mesh(shieldGeo, mat(HEX.green, { roughness: 0.2, clearcoat: 1, emissive: HEX.green, emissiveIntensity: 0.08 })), { d: 0.7 }),
      sc: part(lc, decal(0.9, 0.9, tickWhite), { d: 0.75 })
    };
    LC.screen.mesh.renderOrder = 1; LC.glare.mesh.renderOrder = 2;
    const DISC = [HEX.mint3, HEX.amber, HEX.mint].map((c, i) => part(lc, mesh(new T.CylinderGeometry(0.62, 0.62, 0.22, 44), mat(c, { roughness: 0.22 })), { d: 0.8 + i * 0.05 }));
    lc.fill = function (p, t) {
      sway(lc, t, 0.03, 0.24, 0.09);
      put(LC.body, 0.5, 0, 0, 1, 0, 0, -0.04); put(LC.screen, 0.5, 0, PK.faceZ(LD), 1, 0, 0, -0.04); put(LC.glare, 0.5, 0, PK.faceZ(LD) + 0.004, 1, 0, 0, -0.04);
      PK.glide(LC.glare, lc.root, t);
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

/* BREATH — the 3D stage shared by the landing page and the about page.
 *
 * One fixed canvas (three.js r159, vendored in /vendor/three, loaded only when WebGL exists) and a handful of smooth, properly modelled
 * objects: a polished little pod-vape character, a swell of urges, a staircase of days, a ring of breath, a cloud of calm pebbles.
 * While you scroll, the current object is taken apart (it slides open along its own axis, then its pieces drift off and shrink)
 * while the next one is put together from the same drifting pieces — and at the very end the ring's segments fuse into ONE smooth ring.
 * Sections declare what is on stage with  data-stage="shape:side"
 *   shape: device | wave | stairs | ring | drift | none     ("bubbles" is an alias of drift; none = the object steps aside)
 *   side:  l | r | c                                         which side of the screen the shape stands on (phones: always the top)
 * and the section's scroll progress drives the shape:
 *   wave    (automatic)         an "urge" swell travels across, peaks and flattens out — urges pass
 *   stairs  data-steps="N"      one more step for each highlighted step  (data-param="full": every step and the flag)
 *   ring    data-param="fuse"   the segments close ranks and melt into ONE ring with a breathing core (driven by how near the page end is)
 * Loading screen (js/intro.js, intro page only): the page calls  stage.hold()  before the scene is ready, so nothing builds behind it;
 *   the scene's materials are pre-compiled (compileAsync) while it is up, and  stage.entry()  — called when it starts to fade —
 *   lets the first object assemble itself over ~1.9 s. A 14 s timer starts it anyway if entry() never comes.
 *   data-seq="app:r,sos:l,home:r,…" on a pinned (.s-sticky) section: a tour — the section holds the screen while one shape after another takes the stage
 *     (each shape gets an equal share of the scroll, the change happens around the boundary between two shares), and each shape's own progress runs 0..1 over its share.
 *     The shapes of such a tour live in js/stage-features.js and js/stage-story.js, which plug in through BREATH.stageKits.
 *     A token may carry a third part, a number that scales the shape's own 0..1 progress:  "stairs:r:0.6"  (the staircase gets only its first steps).
 * Nothing here talks to a server. No WebGL / data-saver → class "no-gl" on <html> and the page shows its flat fallback.
 */
(function () {
  'use strict';
  const B = (window.BREATH = window.BREATH || {});
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, f) => a + (b - a) * f;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const eBack = (x) => { x = clamp(x, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function webglOK() {
    try {
      const c = document.createElement('canvas');
      const g = c.getContext('webgl2') || c.getContext('webgl');
      if (g && g.getExtension) { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
      return !!g;
    } catch (e) { return false; }
  }
  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); });
  }
  /* one download per file for the whole page (js/vape3d.js asks for the same ones): two copies of three.js racing each other would leave
     the one that ends up as window.THREE without the add-ons loaded into the other ("RoundedBoxGeometry is not a constructor") */
  const once = (key, src) => { const S = (B.__load = B.__load || {}); return S[key] || (S[key] = loadScript(src).catch((e) => { delete S[key]; throw e; })); };
  async function loadThree(base) {
    if (window.THREE && window.THREE.RoundedBoxGeometry && window.THREE.RoomEnvironment) return;
    const warn = console.warn;                                   // three r159's classic build prints a deprecation note on load; it is harmless
    console.warn = function (m) { if (typeof m === 'string' && m.indexOf('build/three') > -1) return; return warn.apply(console, arguments); };
    try {
      if (!window.THREE) await once('three', base + 'vendor/three/three.min.js');
      if (!window.THREE.RoundedBoxGeometry) await once('rbox', base + 'vendor/three/RoundedBoxGeometry.js');
      if (!window.THREE.RoomEnvironment) await once('room', base + 'vendor/three/RoomEnvironment.js');
    } finally { console.warn = warn; }
  }

  /* ------------------------------------------------------------------ the objects */
  const TAU = Math.PI * 2;
  const HEX = { coral: 0xFF6A4D, coral2: 0xFF9680, paper: 0xFFF6E9, ink: 0x18211D, green: 0x19B374, mint: 0xA9EBCB, mint2: 0xC9F1DE, mint3: 0x56D19B, amber: 0xFFB648, steel: 0xDCD8CF };

  function build(T) {
    const M = (color, o) => new T.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.3, metalness: 0, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 1 }, o || {}));
    /* the soft glow behind the object and the soft shadow under it are computed in the shader, NOT drawn into a 2D canvas and used as an
       alpha-gradient texture: phones un-premultiply those low-alpha texels with a little random error, which shows up as coloured speckle
       ("purple grains") across the whole backdrop. Here the colour is one constant and only the alpha falls off, so every channel stays valid. */
    const soft = (hex, peak, power, opacity) => new T.ShaderMaterial({
      uniforms: { uColor: { value: new T.Color(hex) }, uOpacity: { value: opacity }, uPeak: { value: peak }, uPow: { value: power } },
      transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform vec3 uColor; uniform float uOpacity, uPeak, uPow; varying vec2 vUv;',
        'void main() {',
        '  float r = length(vUv - 0.5) * 2.0;',
        '  float a = uPeak * pow(1.0 - smoothstep(0.0, 1.0, r), uPow) * uOpacity;',
        '  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);',      // one tiny noise value added to alpha only: a long soft fade never bands, and it cannot tint
        '  a = (a > 0.0015) ? clamp(a + (n - 0.5) / 255.0, 0.0, 1.0) : 0.0;',
        '  gl_FragColor = vec4(uColor, a);',
        '  #include <colorspace_fragment>',
        '}'
      ].join('\n')
    });
    const col = {}; Object.keys(HEX).forEach((k) => { col[k] = new T.Color(HEX[k]); });
    const IDQ = new T.Quaternion(), Qa = new T.Quaternion(), Qb = new T.Quaternion(), EU = new T.Euler(), V = new T.Vector3(), C = new T.Color(), C2 = new T.Color();
    const box = (w, h, d, r, s) => new T.RoundedBoxGeometry(w, h, d, s || 7, r);

    /* a tube swept along a circle — the same code makes a round-ended arc and the whole smooth ring */
    function sweep(nU, nV, closedU, fn) {
      const nu = closedU ? nU : nU + 1, pos = new Float32Array(nu * nV * 3), idx = [];
      for (let i = 0; i < nu; i++) for (let j = 0; j < nV; j++) { fn(i / nU, j / nV, V); const o = (i * nV + j) * 3; pos[o] = V.x; pos[o + 1] = V.y; pos[o + 2] = V.z; }
      for (let i = 0; i < nU; i++) { const i2 = (i + 1) % nu; for (let j = 0; j < nV; j++) { const j2 = (j + 1) % nV, a = i * nV + j, b = i2 * nV + j, c = i2 * nV + j2, d = i * nV + j2; idx.push(a, b, d, b, c, d); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
    }
    function arcTube(R, tube, a0, a1, nU, nV) {
      const cap = tube / R, s0 = a0 - cap, s1 = a1 + cap;
      return sweep(nU, nV, false, (f, g, o) => {
        const th = lerp(s0, s1, 0.5 - 0.5 * Math.cos(Math.PI * f));                 // denser at both ends → round caps
        const d = th < a0 ? (a0 - th) / cap : th > a1 ? (th - a1) / cap : 0, r = tube * Math.sqrt(Math.max(0, 1 - d * d)), ph = g * TAU, rr = R + r * Math.cos(ph);
        o.set(Math.cos(th) * rr, Math.sin(th) * rr, r * Math.sin(ph));
      });
    }
    const ringTube = (R, tube) => sweep(160, 40, true, (f, g, o) => { const th = f * TAU, ph = g * TAU, rr = R + tube * Math.cos(ph); o.set(Math.cos(th) * rr, Math.sin(th) * rr, tube * Math.sin(ph)); });

    /* ---- actors: a root group, a list of parts (each can be taken apart and put together), a fill(p, t, amt) that poses them ---- */
    const group = new T.Group(), actors = {}, rs = rng(5);
    const scatterOf = () => { V.set(rs() * 2 - 1, rs() * 1.4 - 0.5, rs() * 1.2 - 0.3).normalize().multiplyScalar(3.4 + rs() * 2.6); return V.clone(); };
    const tumbleOf = () => { V.set(rs() - 0.5, rs() - 0.5, rs() - 0.5).normalize(); return new T.Quaternion().setFromAxisAngle(V, 1.6 + rs() * 2.6); };
    function actor(name, meta) {
      const a = Object.assign({ name, root: new T.Group(), parts: [], on: false }, meta); a.root.visible = false; group.add(a.root); actors[name] = a; return a;
    }
    function part(a, mesh, o) {
      o = o || {};
      const pt = { mesh, hp: new T.Vector3(), hq: new T.Quaternion(), hs: new T.Vector3(1, 1, 1), ex: o.ex ? new T.Vector3(o.ex[0], o.ex[1], o.ex[2]) : null, sc: scatterOf(), tq: tumbleOf(), d: o.d != null ? o.d : rs(), off: false };
      mesh.visible = false; a.root.add(mesh); a.parts.push(pt); return pt;
    }
    const setH = (pt, x, y, z, s, q) => { pt.hp.set(x, y, z); if (s != null) { if (typeof s === 'number') pt.hs.set(s, s, s); else pt.hs.copy(s); } if (q) pt.hq.copy(q); };

    /* where a part is, given how assembled it is (a: 1 built · 0 gone):  first it slides apart along its own axis (if it has one), then it drifts away, spins and shrinks */
    function pose(pt, a, flat) {
      const m = pt.mesh;
      if (a <= 0.002) { m.visible = false; return; }
      m.visible = true;
      if (flat) { m.position.copy(pt.hp); m.quaternion.copy(pt.hq); const s = Math.max(1e-4, sstep(0.1, 0.9, a)); m.scale.copy(pt.hs).multiplyScalar(s); return; }
      const s = sstep(0, 1, a), way = 0.6 * (1 - s), far = pt.far == null ? 0.25 : pt.far;
      if (s < 0.004) { m.visible = false; return; }
      m.position.copy(pt.hp).addScaledVector(pt.sc, far * way);
      Qa.copy(IDQ).slerp(pt.tq, (pt.turn == null ? 0.25 : pt.turn) * way); m.quaternion.copy(Qa).multiply(pt.hq);
      m.scale.copy(pt.hs).multiplyScalar(s);
    }
    /* a = how built the part is, from where the scene is in its change (st: mode 0 stays · 1 leaves · 2 arrives, u 0..1, flat = reduced motion) */
    const amtOf = (st, d) => st.mode === 0 ? 1 : st.flat ? (st.mode === 1 ? 1 - st.u : st.u) : st.mode === 1 ? 1 - clamp((st.u - 0.3 * (1 - d)) / 0.7, 0, 1) : clamp((st.u - 0.3 * d) / 0.7, 0, 1);

    /* ======== device: a friendly, brand-less pod vape — and the "My Vape" character ======== */
    const dv = actor('device', { W: 2.5, H: 4.95, k: 1.02, km: 0.96, gy: -2.7, gw: 2.4, gc: 0xDCE8E1, gs: 8.5, sh: 1 });
    const faceTex = (blink) => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 368; const g = c.getContext('2d');
      const bg = g.createLinearGradient(0, 0, 0, 368); bg.addColorStop(0, '#1b2a24'); bg.addColorStop(1, '#0a100e'); g.fillStyle = bg; g.fillRect(0, 0, 256, 368);
      const sh = g.createRadialGradient(128, 150, 10, 128, 150, 210); sh.addColorStop(0, 'rgba(120,240,190,.14)'); sh.addColorStop(1, 'rgba(120,240,190,0)'); g.fillStyle = sh; g.fillRect(0, 0, 256, 368);
      g.shadowColor = 'rgba(120,255,200,.85)'; g.shadowBlur = 26; g.fillStyle = '#9CF5CF'; g.strokeStyle = '#9CF5CF'; g.lineCap = 'round';
      const eye = (x) => { if (blink) { g.lineWidth = 11; g.beginPath(); g.moveTo(x - 20, 134); g.lineTo(x + 20, 134); g.stroke(); } else { g.beginPath(); g.ellipse(x, 130, 19, 34, 0, 0, TAU); g.fill(); } };
      eye(82); eye(174);
      g.lineWidth = 13; g.beginPath(); g.arc(128, 206, 58, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
      g.shadowBlur = 0; g.fillStyle = 'rgba(255,120,92,.5)'; [[44, 196], [212, 196]].forEach((q) => { g.beginPath(); g.ellipse(q[0], q[1], 22, 14, 0, 0, TAU); g.fill(); });
      g.fillStyle = 'rgba(156,245,207,.55)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(78 + i * 25, 322, i === 0 ? 7 : 5, 0, TAU); g.fill(); }        // a little battery/progress row
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
    };
    const faceA = faceTex(false), faceB = faceTex(true), faceMat = new T.MeshBasicMaterial({ map: faceA, toneMapped: false });
    const ledMat = M(HEX.mint, { emissive: HEX.mint, emissiveIntensity: 0.7, roughness: 0.2 });
    const DY = 0.44, qd = IDQ;
    const prof = new T.SplineCurve([[0, 0], [0.3, 0], [0.315, 0.05], [0.3, 0.2], [0.268, 0.38], [0.238, 0.52], [0.225, 0.62], [0.205, 0.69], [0.15, 0.73], [0, 0.745]].map((q) => new T.Vector2(q[0], q[1]))).getPoints(48);
    function podRig(dv) {                                   // the character's pieces + how they sit; used for the hero object and for the "My Vape" feature picture
      const D = {
        body: part(dv, new T.Mesh(box(1.5, 3.0, 0.92, 0.27, 9), M(HEX.coral, { metalness: 0.28, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.08 })), { ex: [0, -0.28, 0], d: 0.1 }),
        bezel: part(dv, new T.Mesh(box(1.04, 1.4, 0.12, 0.12, 6), M(0x0d1512, { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.3 })), { ex: [0, 0, 0.8], d: 0.35 }),
        face: part(dv, new T.Mesh(new T.PlaneGeometry(0.78, 1.12), faceMat), { ex: [0, 0, 0.8], d: 0.35 }),
        btn: part(dv, new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.1, 40).rotateX(Math.PI / 2), M(HEX.paper, { roughness: 0.28 })), { ex: [0, -0.5, 0.55], d: 0.6 }),
        led: part(dv, new T.Mesh(new T.TorusGeometry(0.29, 0.03, 18, 64), ledMat), { ex: [0, -0.5, 0.55], d: 0.7 }),
        collar: part(dv, new T.Mesh(box(1.38, 0.24, 0.8, 0.11, 6), M(HEX.steel, { metalness: 1, roughness: 0.22, clearcoat: 0.3, envMapIntensity: 1.25 })), { ex: [0, 0.38, 0], d: 0.8 }),
        juice: part(dv, new T.Mesh(box(0.84, 0.68, 0.44, 0.2, 7), M(HEX.amber, { roughness: 0.16, emissive: HEX.amber, emissiveIntensity: 0.22 })), { ex: [0, 1.0, 0], d: 0.9 }),
        pod: part(dv, new T.Mesh(box(1.14, 1.16, 0.68, 0.3, 8), M(0xFFEBD0, { transparent: true, opacity: 0.27, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.7, depthWrite: false })), { ex: [0, 1.0, 0], d: 0.9 }),
        mouth: part(dv, new T.Mesh(new T.LatheGeometry(prof, 56), M(0x1B2622, { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2 })), { ex: [0, 1.75, 0], d: 1 }),
      };
      D.pod.mesh.renderOrder = 3; D.mouth.mesh.scale.set(1.6, 1, 0.95);
      dv.fill = function (p, t) {
        EU.set(Math.sin(t * 0.6) * 0.05, Math.sin(t * 0.45) * 0.4, -0.05 + Math.sin(t * 0.7) * 0.025); dv.root.rotation.copy(EU);
        const bob = Math.sin(t * 1.1) * 0.08; dv.root.position.y = bob;
        const set = (pt, y, z) => setH(pt, 0, y - DY, z || 0, null, qd);
        set(D.body, -0.55); set(D.bezel, -0.28, 0.46); set(D.face, -0.28, 0.527); set(D.btn, -1.52, 0.49); set(D.led, -1.52, 0.5);
        set(D.collar, 1.04); set(D.juice, 1.62); set(D.pod, 1.66); setH(D.mouth, 0, 2.23 - DY, 0, V.set(1.6, 1, 0.95), qd);
        D.led.hs.set(1, 1, 1); ledMat.emissiveIntensity = 0.5 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.1));
        const bl = (t % 4.3) < 0.14; if (faceMat.map !== (bl ? faceB : faceA)) faceMat.map = bl ? faceB : faceA;
      };
      return D;
    }
    const D = podRig(dv);

    /* ======== wave: urges rise, peak, and pass — a row of glossy capsules on a rail, one swell with a coral crest travelling through it ======== */
    const wv = actor('wave', { W: 7.0, H: 3.1, k: 0.92, km: 0.97, gy: -1.8, gw: 6.6, gc: 0xBFEBD3, gs: 9.5, sh: 1 });
    const WN = 13, WP = 0.5, WR = 0.2, WC = 7, WS = 28, WRINGS = 2 * (WC + 1);
    const wYb = new Float32Array(WRINGS), wTop = new Uint8Array(WRINGS), wRad = new Float32Array(WRINGS), wNor = new Float32Array(WRINGS * WS * 3), wIdx = [];
    for (let k = 0; k < WRINGS; k++) {
      const top = k > WC, kk = top ? k - (WC + 1) : k, ang = top ? (Math.PI / 2) * (kk / WC) : -Math.PI / 2 + (Math.PI / 2) * (kk / WC);
      wYb[k] = WR + WR * Math.sin(ang); wTop[k] = top ? 1 : 0; wRad[k] = WR * Math.cos(ang);
      for (let j = 0; j < WS; j++) { const ph = j / WS * TAU, o = (k * WS + j) * 3; wNor[o] = Math.cos(ang) * Math.cos(ph); wNor[o + 1] = Math.sin(ang); wNor[o + 2] = Math.cos(ang) * Math.sin(ph); }
    }
    for (let k = 0; k < WRINGS - 1; k++) for (let j = 0; j < WS; j++) { const a0 = k * WS + j, b0 = (k + 1) * WS + j, c0 = (k + 1) * WS + (j + 1) % WS, d0 = k * WS + (j + 1) % WS; wIdx.push(a0, b0, d0, b0, c0, d0); }
    const WBAR = [];
    for (let i = 0; i < WN; i++) {
      const g = new T.BufferGeometry(), pos = new Float32Array(WRINGS * WS * 3);
      for (let k = 0; k < WRINGS; k++) for (let j = 0; j < WS; j++) { const ph = j / WS * TAU, o = (k * WS + j) * 3; pos[o] = wRad[k] * Math.cos(ph); pos[o + 2] = wRad[k] * Math.sin(ph); }
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(wNor, 3)); g.setIndex(wIdx);
      const mesh = new T.Mesh(g, M(HEX.mint3, { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 })); mesh.frustumCulled = false;
      WBAR.push({ pt: part(wv, mesh, { d: i / (WN - 1) * 0.9 + 0.05 }), pos, g, x: (i - (WN - 1) / 2) * WP });
    }
    const PLINTH = part(wv, new T.Mesh(box(WN * WP + 0.12, 0.26, 1.0, 0.13, 8), M(HEX.mint2, { roughness: 0.26 })), { d: 0.5 });
    wv.fill = function (p, t) {
      EU.set(0.2, -0.32, 0); wv.root.rotation.copy(EU); wv.root.position.set(0, -1.15, 0);
      const hump = 1.95 * sstep(0, 0.3, p) * (1 - sstep(0.62, 0.98, p)), cx = lerp(-3.4, 3.4, p), wd = 1.0 + sstep(0.2, 0.9, p) * 0.9;
      setH(PLINTH, 0, -0.13, 0, 1, IDQ);
      WBAR.forEach((b, i) => {
        const x = b.x, xn = i / (WN - 1), dh = (x - cx) / wd, hh = 0.52 + 0.1 * Math.sin(t * 1.3 + x * 1.7) + hump * Math.exp(-dh * dh * 0.5), h = Math.max(2 * WR + 0.06, hh);
        for (let k = 0; k < WRINGS; k++) { const yv = wYb[k] + (wTop[k] ? h - 2 * WR : 0); for (let j = 0; j < WS; j++) b.pos[(k * WS + j) * 3 + 1] = yv; }
        b.g.attributes.position.needsUpdate = true;
        const urge = sstep(0.28, 0.7, clamp((hh - 0.95) / 1.2, 0, 1)), m = b.pt.mesh.material;
        m.color.copy(col.mint3).lerp(col.green, 0.2 + 0.45 * xn).lerp(col.coral, urge);
        setH(b.pt, x, 0, 0, 1, IDQ);
      });
    };

    /* ======== stairs: one more day, one more step ======== */
    const st = actor('stairs', { W: 5.2, H: 5.5, k: 0.9, km: 0.98, gy: -2.95, gw: 4.8, gc: 0xBFEBD3, gs: 9, sh: 1 });
    const SN = 7, STEP = [];
    for (let i = 0; i < SN; i++) {
      const c = i === SN - 1 ? col.coral : C2.copy(col.mint2).lerp(col.mint3, Math.min(1, i / 3)).lerp(col.green, Math.max(0, (i - 2) / 4)).clone();
      STEP.push(part(st, new T.Mesh(box(1.04, 0.38, 1.5, 0.18, 7), M(c, { roughness: 0.28 })), { d: i / SN * 0.8 + 0.1 }));
    }
    const POLE = part(st, new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1.55, 18), M(HEX.ink, { roughness: 0.3 })), { d: 0.9 });
    const KNOB = part(st, new T.Mesh(new T.SphereGeometry(0.1, 24, 16), M(HEX.amber, { roughness: 0.2, emissive: HEX.amber, emissiveIntensity: 0.25 })), { d: 0.95 });
    const fgeo = new T.PlaneGeometry(0.78, 0.5, 14, 6); fgeo.translate(0.39, 0, 0);
    const fbase = Float32Array.from(fgeo.attributes.position.array);
    const FLAG = part(st, new T.Mesh(fgeo, M(HEX.coral, { roughness: 0.35, side: T.DoubleSide })), { d: 1 });
    st.fill = function (p, t) {
      EU.set(0.06, -0.5 + Math.sin(t * 0.4) * 0.05, 0); st.root.rotation.copy(EU); st.root.position.set(0.05, -2.62, 0);
      const k = p * SN, ff = eBack(clamp((k - 6.55) / 0.5, 0, 1));
      for (let i = 0; i < SN; i++) {
        const f = eBack(clamp((k - i) * 1.6, 0, 1)), g = clamp(f, 0, 1), m = STEP[i].mesh.material;      // a step that is not reached yet waits as a pale ghost, then rises into place
        m.opacity = 0.16 + 0.84 * g; m.transparent = m.opacity < 0.999; m.depthWrite = g > 0.6;
        setH(STEP[i], (i - 3) * 0.66, i * 0.53 + 0.19 - 0.3 * (1 - g) + Math.sin(t * 1.2 + i * 0.6) * 0.03, 0, 0.86 + 0.14 * Math.max(0, f), IDQ);
      }
      const tx = 3 * 0.66 - 0.2, ty = 6 * 0.53 + 0.38;
      setH(POLE, tx, ty + 0.775, 0.1, Math.max(1e-3, ff), IDQ); setH(KNOB, tx, ty + 1.58 * ff, 0.1, Math.max(1e-3, ff), IDQ); setH(FLAG, tx + 0.04, ty + 1.2, 0.1, Math.max(1e-3, ff), IDQ);
      const fp = fgeo.attributes.position;
      for (let v = 0; v < fp.count; v++) { const x0 = fbase[v * 3], y0 = fbase[v * 3 + 1], xn = x0 / 0.78; fp.setXYZ(v, x0, y0 * (1 - 0.42 * xn), Math.sin(t * 3.2 + xn * 4.5) * 0.055 * xn); }
      fp.needsUpdate = true; fgeo.computeVertexNormals();
    };

    /* ======== ring: breathe in, breathe out — and (fuse) become one single smooth ring ======== */
    const rg = actor('ring', { W: 5.8, H: 5.3, k: 1, km: 0.92, gy: -2.75, gw: 4.3, gc: 0x9FE8C4, gs: 10, sh: 1 });
    const RN = 10, R0 = 1.75, TB = 0.3, pitch = TAU / RN, span = pitch * 0.84, arcGeo = arcTube(R0, TB, -span / 2, span / 2, 40, 32);
    const SEG = [];
    for (let j = 0; j < RN; j++) SEG.push(part(rg, new T.Mesh(arcGeo, M(HEX.green, { roughness: 0.22 })), { d: rs() }));
    const torus = new T.Mesh(ringTube(R0, TB), M(HEX.green, { roughness: 0.22, emissive: HEX.green, emissiveIntensity: 0.1, transparent: true, opacity: 0 }));
    const TOR = part(rg, torus, { d: 0.5 });
    const core = new T.Mesh(new T.SphereGeometry(1, 48, 32), M(HEX.mint, { transparent: true, opacity: 0.55, roughness: 0.08, clearcoat: 1, envMapIntensity: 1.4, depthWrite: false })); core.renderOrder = 1;
    const CORE = part(rg, core, { d: 0.3 });
    const BEAD = [], rb = rng(3);
    for (let k = 0; k < 7; k++) BEAD.push({ pt: part(rg, new T.Mesh(new T.SphereGeometry(1, 28, 20), M(k % 3 === 0 ? HEX.coral : HEX.mint, { roughness: 0.2 })), { d: rb() }), a: k / 7 * TAU + 0.4, rad: 2.3 + rb() * 0.45, sp: (0.16 + rb() * 0.16) * (k % 2 ? -1 : 1), s: 0.07 + rb() * 0.1, tilt: (rb() - 0.5) * 0.9 });
    rg.fuse = 0; let ringBr = 0.5;
    rg.fill = function (fz, t) {
      const br = 0.5 + 0.5 * Math.sin(t * 1.05), sc = 0.95 + br * 0.1; ringBr = br; rg.fuse = fz;
      EU.set(0.35 + Math.sin(t * 0.3) * 0.08, -0.35 + Math.sin(t * 0.25) * 0.2, 0); rg.root.rotation.copy(EU); rg.root.scale.setScalar(sc); rg.root.position.set(0, 0, 0);
      const grow = sstep(0, 0.55, fz), spin = t * 0.12, ta = sstep(0.5, 0.86, fz);
      for (let j = 0; j < RN; j++) {
        Qa.setFromAxisAngle(V.set(0, 0, 1), j * pitch + spin); setH(SEG[j], 0, 0, 0, 1, Qa);
        const m = SEG[j].mesh.material; m.color.copy(col.green).lerp(col.mint3, (j % 2) * 0.3 * (1 - grow)); if (j === 5) m.color.lerp(col.coral, 0.9 * (1 - grow));
      }
      setH(TOR, 0, 0, 0, 1, IDQ); torus.material.opacity = ta; torus.material.depthWrite = ta > 0.6;
      const cs = (0.4 + 0.6 * sstep(0.1, 0.8, fz)) * (0.82 + br * 0.3); setH(CORE, 0, 0, 0, cs, IDQ); core.material.opacity = (0.22 + 0.33 * sstep(0.1, 0.8, fz)) * (0.7 + br * 0.5);
      BEAD.forEach((b, k) => {
        const a = b.a + t * b.sp, rad = b.rad * (1 - 0.35 * grow) * (0.97 + br * 0.05), s = b.s * (0.9 + br * 0.2) * (1 - sstep(0.5, 0.88, fz));
        setH(b.pt, Math.cos(a) * rad, Math.sin(a) * rad * 0.9, Math.sin(a * 1.7 + k) * 0.45 + b.tilt * 0.4, Math.max(1e-3, s * 1.45), IDQ);
      });
    };

    /* ======== drift: a quiet cloud of glossy pebbles, bubbles and rings, turning slowly ======== */
    const df = actor('drift', { W: 5.8, H: 5.6, k: 1, km: 1, gy: -2.7, gw: 4, gc: 0xCFEFDD, gs: 9, sh: 0 });
    const rd = rng(77), DR = [];
    const G = { sph: new T.SphereGeometry(1, 36, 24), cap: new T.CapsuleGeometry(0.5, 0.9, 10, 24), tor: new T.TorusGeometry(0.62, 0.22, 20, 48), pil: box(1.1, 0.7, 1.1, 0.34, 7) };
    const kinds = ['sph', 'sph', 'sph', 'sph', 'sph', 'sph', 'cap', 'cap', 'cap', 'tor', 'tor', 'tor', 'pil', 'pil', 'pil', 'sph'];
    const dpal = ['mint', 'mint2', 'mint', 'paper', 'mint2', 'green', 'mint', 'coral', 'mint2', 'mint3', 'paper', 'mint', 'mint2', 'coral2', 'mint', 'mint2'];
    kinds.forEach((kd, i) => {
      let best = null, bd = -1;
      for (let c = 0; c < 18; c++) {                                                                          // best-candidate sampling → evenly spread, no clumps
        const a = rd() * TAU, u = rd() * 2 - 1, q = Math.cbrt(rd()), s = Math.sqrt(1 - u * u), px = Math.cos(a) * s * q * 2.6, py = u * q * 2.3, pz = Math.sin(a) * s * q * 1.5;
        let m = 1e9; DR.forEach((d) => { const dd = Math.hypot(px - d.x, py - d.y, pz - d.z); if (dd < m) m = dd; });
        if (m > bd) { bd = m; best = [px, py, pz]; }
      }
      const sz = kd === 'sph' ? 0.2 + Math.pow(rd(), 1.4) * 0.42 : kd === 'cap' ? 0.2 + rd() * 0.12 : kd === 'tor' ? 0.34 + rd() * 0.16 : 0.3 + rd() * 0.14;
      DR.push({ x: best[0], y: best[1], z: best[2], s: sz, ph: rd() * TAU, w1: 0.4 + rd() * 0.5, w2: 0.35 + rd() * 0.5, w3: 0.3 + rd() * 0.4, r1: (rd() - 0.5) * 0.7, r2: (rd() - 0.5) * 0.7, r3: (rd() - 0.5) * 0.5, pt: part(df, new T.Mesh(G[kd], M(col[dpal[i]], { roughness: kd === 'sph' ? 0.18 : 0.26 })), { d: rd() }) });
    });
    df.fill = function (p, t) {
      EU.set(0, t * 0.08, 0); df.root.rotation.copy(EU); df.root.position.set(0, 0, 0);
      DR.forEach((d) => {
        EU.set(t * d.r1 + d.ph, t * d.r2 + d.ph * 2, t * d.r3); Qb.setFromEuler(EU);
        setH(d.pt, d.x + Math.sin(t * d.w1 + d.ph) * 0.12, d.y + Math.sin(t * d.w2 + d.ph * 1.7) * 0.14, d.z + Math.sin(t * d.w3 + d.ph * 0.6) * 0.1, d.s * (0.96 + Math.sin(t * 1.3 + d.ph) * 0.04), Qb);
      });
    };

    /* extra shapes (the pictures of a pinned tour) are plugged in by other files through BREATH.stageKits; one that fails to build is simply left out */
    const kit = { T, M, box, part, actor, setH, HEX, col, TAU, clamp, lerp, sstep, eBack, rng, EU, V, Qa, Qb, IDQ, pod: podRig, shared: {} };     // shared: the first kit leaves its small helpers here for the kits after it
    (B.stageKits || []).forEach((fn) => { try { fn(kit); } catch (e) { if (window.console) console.warn('[stage] a picture could not be built:', e && e.message); } });
    window.PAGE3D.kit = kit;
    Object.keys(actors).forEach((k) => { if (typeof actors[k].fill !== 'function') { group.remove(actors[k].root); delete actors[k]; } });

    const glow = new T.Mesh(new T.PlaneGeometry(1, 1), soft(0xffffff, 1, 1.6, 0.8)); glow.position.z = -3; glow.renderOrder = -2;
    const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), soft(0x20241f, 0.55, 1.3, 0.16)); shadow.position.z = -0.6; shadow.renderOrder = -1;
    group.add(shadow);

    /* e: { t, na, nb, pa, pb, b, hideA, hideB, reduced } — shape A, shape B, how far along (0..1); hide = that end is "no shape" */
    function update(e) {
      const t = e.t, bb = e.b, flat = !!e.reduced, A = actors[e.na], Bq = actors[e.nb];
      const leave = e.hideA ? null : e.na, arrive = e.hideB ? null : e.nb, sm = sstep(0.3, 0.7, bb), lin = 0.5 - Math.sin(Math.asin(clamp(1 - 2 * bb, -1, 1)) / 3);      // lin: the change at an even pace
      if (leave && e.sa) A.side = e.sa; if (arrive && e.sb) Bq.side = e.sb;                      // which side of the page each shape stands on (a shape may turn toward the middle)
      const S = {};
      const en = e.entry == null ? 1 : e.entry;
      if (leave && leave === arrive) S[leave] = en < 1 ? { mode: 2, u: en, p: lerp(e.pa, e.pb, bb), flat } : { mode: 0, u: 0, p: lerp(e.pa, e.pb, bb), flat };
      else {
        if (leave) S[leave] = { mode: 1, u: flat ? sm : clamp(lin / 0.74, 0, 1), p: e.pa, flat };
        if (arrive) S[arrive] = { mode: 2, u: flat ? sm : clamp((lin - 0.24) / 0.76, 0, 1), p: e.pb, flat };
      }
      Object.keys(actors).forEach((k) => {
        const a = actors[k], s = S[k]; a.root.visible = !!s; if (!s) return;
        a.fill(s.p, t);
        if (k !== 'app' && s.mode) { const e = sstep(0, 1, s.mode === 1 ? s.u : 1 - s.u); a.root.position.y += (s.mode === 1 ? 0.45 : -0.45) * e; if (s.mode === 1) a.root.position.z -= 1.5 * e; }
        a.parts.forEach((pt) => pose(pt, amtOf(s, pt.d), s.flat));
      });
      /* the ring's own fade-in of the single smooth object: hide what is fully behind it, and the torus when it is not needed */
      if (S.ring) { TOR.mesh.visible = TOR.mesh.visible && torus.material.opacity > 0.003; const solid = torus.material.opacity > 0.995 && S.ring.mode === 0; SEG.forEach((q) => { if (solid) q.mesh.visible = false; }); BEAD.forEach((b) => { if (S.ring.p > 0.9) b.pt.mesh.visible = false; }); }

      const rwA = e.na === 'ring' && !e.hideA ? 1 - bb : 0, rwB = e.nb === 'ring' && !e.hideB ? bb : 0, rw = rwA + rwB;
      const fz = rw > 0.001 ? (rwA * e.pa + rwB * e.pb) / rw : 0;
      /* backdrop: a soft glow behind, a soft shadow under */
      const fa = e.hideA ? 0 : 1, fb = e.hideB ? 0 : 1, vis = ((1 - bb) * fa + bb * fb) * sstep(0, 0.7, en);
      glow.material.uniforms.uColor.value.setHex(A.gc).lerp(C.setHex(Bq.gc), bb); glow.material.uniforms.uOpacity.value = 0.4 * vis;     // only a hint of light behind the object, not a big blurry halo glow.scale.setScalar(lerp(A.gs, Bq.gs, bb));
      const gw = lerp(A.gw, Bq.gw, bb); shadow.position.y = lerp(A.gy, Bq.gy, bb); shadow.scale.set(gw, gw * 0.22, 1); shadow.material.uniforms.uOpacity.value = 0.16 * vis * lerp(A.sh, Bq.sh, bb) * (1 - 0.9 * sstep(0.3, 1, fz) * rw);
    }

    return { group, update, layouts: actors };
  }

  /* ------------------------------------------------------------------ engine */
  function start(opts) {
    opts = opts || {};
    const base = opts.base || '';
    const doc = document, root = doc.documentElement;
    const reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const host = doc.createElement('div'); host.className = 's-stage'; host.setAttribute('aria-hidden', 'true');
    const canvas = doc.createElement('canvas'); host.appendChild(canvas); doc.body.appendChild(host);
    let alive = true, raf = 0, ro = null;
    const listeners = [];
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); listeners.push([t, ev, fn, o]); };
    const api = { destroy() { alive = false; cancelAnimationFrame(raf); listeners.forEach(([t, ev, fn, o]) => t.removeEventListener(ev, fn, o)); if (ro) ro.disconnect(); host.remove(); if (api.renderer) {                                   // wait for the shader pre-compile to finish first: disposing under it throws "isReady" inside three.js
        const r = api.renderer; let done = false;
        const fin = () => { if (done) return; done = true; try { r.dispose(); r.forceContextLoss && r.forceContextLoss(); } catch (e) { /* already gone */ } };
        if (api.pre && api.pre.then) { api.pre.then(fin, fin); setTimeout(fin, 3000); } else fin();
      }
      root.classList.remove('has-gl'); }, ready: null };

    /* the opening film (js/intro.js) can ask the stage to hold back: nothing is drawn until entry() — then the first object builds itself from its pieces */
    let holdEntry = false, entryT0 = 0;
    api.hold = () => { holdEntry = true; entryT0 = 0; setTimeout(() => { if (holdEntry && !entryT0) entryT0 = performance.now(); }, 14000); };   // never stay empty, whatever happens to the film
    api.entry = () => { if (holdEntry && !entryT0) entryT0 = performance.now(); };

    const conn = navigator.connection || {};
    if (!webglOK() || conn.saveData) { host.remove(); root.classList.add('no-gl'); api.ready = Promise.resolve(false); return api; }
    root.classList.remove('no-gl');

    api.ready = loadThree(base).then(() => { if (alive) init(); return alive; }).catch((e) => { if (window.console) console.warn('[stage] 3D unavailable:', e && e.message); host.remove(); root.classList.add('no-gl'); return false; });
    return api;

    function init() {
      const T = window.THREE;
      const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
      api.renderer = renderer; renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = T.SRGBColorSpace;
      const scene = new T.Scene(), pm = new T.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(new T.RoomEnvironment(renderer), 0.04).texture;
      const FOV = 28, CAMZ = 13, camera = new T.PerspectiveCamera(FOV, 1, 0.1, 100); camera.position.set(0, 0, CAMZ);
      scene.add(new T.HemisphereLight(0xffffff, 0xe9dcc8, 0.55));
      const key = new T.DirectionalLight(0xffffff, 1.0); key.position.set(3, 5, 6); scene.add(key);
      const rim = new T.DirectionalLight(0xBFF3DA, 0.7); rim.position.set(-5, 2.5, -4); scene.add(rim);

      const field = build(T), LY = field.layouts, holder = new T.Group(); holder.add(field.group); scene.add(holder);
      root.classList.add('has-gl');
      try { const pre = renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera)); pre.catch(() => {}); api.pre = pre; } catch (e) { /* the first frame compiles them instead */ }

      let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);                // up to 2× on phones too (1.6× left the phone's words soft on sharp screens)
      function resize() {
        const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
        if (w === W && Math.abs(h - H) < 4) return; W = w; H = h; phoneF = null;
        renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); measure(); need = true;
      }
      const ALIAS = { bubbles: 'drift' };
      let scenes = [], sheets = [], docH = 0, need = true, tNow = 0, spos = -1, spm = -1, sp = [], lastPl = { x: 0, y: 0, fit: 1 };
      function measure() {
        const sy = window.scrollY || 0;
        const vh = window.innerHeight || 800, real = [];
        Array.prototype.forEach.call(doc.querySelectorAll('[data-stage], [data-seq]'), (el) => {
          const r = el.getBoundingClientRect(), top = r.top + sy;
          if (el.dataset.seq) {                                                  // a pinned tour: one scene per step, each owning an equal share of the pinned scroll
            const toks = el.dataset.seq.split(','), snap = mqStack.matches && !document.documentElement.classList.contains('no-gl');
            /* desktop: each step owns an equal share of the pinned scroll. Phones: the page snaps one full screen at a time (css/about.css), step j settles at top + j·L, L = one screen */
            const seg = snap ? r.height / toks.length : Math.max(1, r.height - vh) / toks.length;
            toks.forEach((tok, j) => {
              const pr = tok.trim().split(':'), a = ALIAS[pr[0]] || pr[0], mul = pr[2] != null && isFinite(parseFloat(pr[2])) ? parseFloat(pr[2]) : 1;
              real.push({ el, actor: a && a !== 'none' && LY[a] ? a : null, side: pr[1] || 'r', variant: '', top, h: r.height, sticky: true, param: '', steps: 0, leave: [], tp: 0, vi: j, vn: toks.length, segL: seg, mul, snap, seg: snap ? [top + (j - 0.5) * seg, top + j * seg - 0.04 * seg] : [top + j * seg, top + (j + 1) * seg] });
            });
            return;
          }
          const parts = el.dataset.stage.split(':'), a = ALIAS[parts[0]] || parts[0];
          real.push({ el, actor: a && a !== 'none' && LY[a] ? a : null, side: parts[1] || 'r', variant: el.dataset.slot || '', top, h: r.height, sticky: el.classList.contains('s-sticky'), param: el.dataset.param || '', steps: +el.dataset.steps || 0, leave: (el.dataset.leave || '').split(',').map(Number), tp: 0 });
        });
        scenes = [];
        real.forEach((s, i) => {                                                 // a long stretch of plain page between two shapes: crumble into a cloud first, build the next shape when it arrives
          scenes.push(s); const nx = real[i + 1];
          if (nx && s.actor && nx.actor && s.actor !== 'drift' && nx.actor !== 'drift' && nx.top - (s.top + s.h) > vh * 0.9) scenes.push({ el: null, pseudo: true, actor: 'drift', side: s.side, variant: '', top: s.top + s.h, h: 0, sticky: false, param: '', steps: 0, tp: 0 });
        });
        /* when each change of shape happens (in page y of the viewport centre): a shape is built while its section arrives, and taken apart while its section leaves */
        const mob = mqStack.matches, arrive = (z) => { const fz = z.param === 'fuse', f0 = fz ? (mob ? 0.75 : 0.92) : (mob ? 0.62 : 0.75), f1 = fz ? (mob ? 0.3 : 0.45) : (mob ? 0.08 : 0.2); z.f1 = f1; return [z.top + (0.5 - f0) * vh, z.top + (0.5 - f1) * vh]; };
        let prev = -1e9;
        scenes.forEach((s, i) => {
          const nx = scenes[i + 1]; if (!nx) return;
          const e = s.top + s.h, lv = s.leave && s.leave.length === 2 && isFinite(s.leave[0]) && isFinite(s.leave[1]);
          const tour = s.vn && nx.el === s.el && nx.vi === s.vi + 1;                                                                                         // the next step of the same pinned tour: change around the boundary between the two shares
          const w = tour ? (s.snap ? [s.top + vh / 2 + (nx.vi - 0.8) * s.segL, s.top + vh / 2 + (nx.vi - 0.2) * s.segL] : [s.top + vh / 2 + (nx.vi - 0.22) * s.segL, s.top + vh / 2 + (nx.vi + 0.22) * s.segL]) : lv ? [s.top + (s.leave[0] + 0.5) * vh, s.top + (s.leave[1] + 0.5) * vh] : nx.pseudo ? [e - 0.45 * vh, e + 0.1 * vh] : arrive(nx);       // data-leave="a,b": the object comes apart while the page scrolls a..b viewport-heights past the section's top
          const w0 = Math.max(w[0], prev), w1 = Math.max(w[1], w0 + 1); s.win = [w0, w1]; prev = w1;
        });
        sheets = Array.prototype.slice.call(doc.querySelectorAll(mob ? '.s-sheet, .ft' : '.s-sheet'));     // phones: the phone-card sections are opaque too
        docH = Math.max(doc.documentElement.scrollHeight, doc.body ? doc.body.scrollHeight : 0);
        if (sp.length !== scenes.length) spos = -1;                           // the page was re-rendered → start from where the scroll is
      }
      api.refresh = () => { measure(); need = true; };                       // call after the page re-renders its sections
      api.phase = () => (reduced || Math.cos(tNow * 1.05) > 0 ? 'in' : 'out');   // which half of the ring's breath it is in
      on(window, 'resize', resize); on(window, 'load', () => { measure(); need = true; });
      on(window, 'scroll', () => { need = true; }, { passive: true });
      if (window.ResizeObserver) { let tm = 0; ro = new ResizeObserver(() => { clearTimeout(tm); tm = setTimeout(() => { measure(); need = true; }, 120); }); ro.observe(doc.body); }
      if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => { measure(); need = true; });
      const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
      if (!reduced) on(window, 'pointermove', (e) => { if (e.pointerType === 'touch') return; ptr.tx = (e.clientX / innerWidth - 0.5) * 2; ptr.ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
      on(doc, 'visibilitychange', () => { last = performance.now(); });

      const vH = 2 * CAMZ * Math.tan((FOV / 2) * Math.PI / 180);
      const mqStack = window.matchMedia ? matchMedia('(max-width: 900px)') : { matches: false };                   // same breakpoints as css/site.css
      let phoneF = null;
      function phoneFrac() {                                                    // how much of the top of a phone the stage keeps — read from the same CSS variables the text sheet uses
        if (phoneF) return phoneF;
        const el = doc.querySelector('.site') || doc.body, cs = getComputedStyle(el), vhp = window.innerHeight || 800;
        const pct = (v, d) => { const n = parseFloat(v); return isFinite(n) ? n / 100 : d; };
        const hh = parseFloat(cs.getPropertyValue('--hh')); phoneF = { st: pct(cs.getPropertyValue('--st'), 0.5), ss: pct(cs.getPropertyValue('--ss'), 0.3), hh: (isFinite(hh) ? hh : 60) / vhp };
        return phoneF;
      }
      function slot(side, aspect, variant) {
        const vW = vH * aspect;
        if (mqStack.matches) {                                                    // phones: the object takes the top of the screen (under the header, down to where the text sheet starts), text sits below
          const f = phoneFrac(), top = f.hh + 0.012, bot = (variant === 'strip' ? f.ss : f.st) + 0.012, h = Math.max(0.2, bot - top), cy = 0.5 - (top + h / 2);
          return { x: 0, y: cy * vH, w: vW * 0.98, h: h * vH };
        }
        const wide = aspect > 1.9 ? 0.4 : 0.46;
        return { x: side === 'l' ? -vW * 0.26 : side === 'c' ? 0 : vW * 0.26, y: -vH * 0.01, w: vW * (side === 'c' ? 0.8 : wide), h: vH * 0.7 };
      }
      function place(s, aspect) {
        const A = LY[s.actor], sl = slot(s.side, aspect, s.variant);
        return { x: sl.x + (mqStack.matches ? 0 : (A.ox || 0) * vH * aspect), y: sl.y, fit: Math.min(sl.w / A.W, sl.h / A.H) * ((mqStack.matches && A.km) || A.k || 1) };
      }
      /* where along the row of scenes the page is: scene index + how far (0..1) the cubes are on their way to the next scene */
      function track(y) {
        const n = scenes.length; if (!n) return { i: 0, b: 0 };
        for (let i = 0; i < n - 1; i++) { const w = scenes[i].win; if (y < w[1]) return { i, b: sstep(0, 1, (y - w[0]) / (w[1] - w[0])) }; }
        return { i: n - 1, b: 0 };
      }
      function covered(vh) { for (let i = 0; i < sheets.length; i++) { const r = sheets[i].getBoundingClientRect(); if (r.top <= 2 && r.bottom >= vh - 2) return true; } return false; }

      let last = performance.now(), acc = 0, frames = 0;
      function frame(now) {
        if (!alive) return; raf = requestAnimationFrame(frame);
        if (doc.hidden) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (reduced && !need) return;
        resize();
        if (scenes.length && !scenes[0].el.isConnected) measure();               // the page was re-rendered (e.g. language switch)
        const vh = innerHeight, sy = window.scrollY || 0, cy = sy + vh / 2, aspect = W / H, n = scenes.length;
        if (covered(vh)) { need = false; return; }

        scenes.forEach((s) => {                                                  // what each scene wants its shape to do
          const p = s.sticky ? clamp((sy - s.top) / Math.max(1, s.h - vh), 0, 1) : clamp((cy - s.top) / s.h, 0, 1);
          let v = 0;
          if (s.seg) v = (s.snap ? clamp((sy - s.seg[0]) / (s.seg[1] - s.seg[0]), 0, 1) : clamp((clamp((sy - s.seg[0]) / (s.seg[1] - s.seg[0]), 0, 1) - 0.22) / 0.56, 0, 1)) * s.mul;       // a tour step: 0 once it has taken the stage → 1 just before it hands over (× the optional 3rd part of its token: "stairs:r:0.6" builds only the first steps)
          else if (s.param === 'full') v = 1.2;                                       // stairs: every step and the flag
          else if (s.param === 'fuse') v = sstep(0, 1, (sy - (s.top - (s.f1 || 0.4) * vh)) / Math.max(1, ((s.f1 || 0.4) - 0.03) * vh));   // ring: melts into ONE just after it has formed, as the section comes to fill the screen
          else if (s.actor === 'wave') v = sstep(0.12, 0.88, p);
          else if (s.actor === 'stairs') v = s.steps ? Math.min(s.steps, Math.floor(p * s.steps) + 1) / s.steps : sstep(0.15, 0.85, p);
          s.tp = v;
        });
        const kk = reduced ? 1 : 1 - Math.exp(-dt * 6.5), kv = reduced ? 1 : 1 - Math.exp(-dt * 10);
        const tr = track(cy), target = tr.i + tr.b;
        if (spos < 0 || sp.length !== n) { sp = scenes.map((s) => s.tp); spos = target; spm = target; }
        else {
          scenes.forEach((s, i) => { sp[i] += (s.tp - sp[i]) * kk; });
          if (Math.abs(target - spm) > 2.2) spm = target - Math.sign(target - spm) * 2.2;       // a long jump (menu link) sweeps through at most two shapes
          if (Math.abs(target - spos) > 2.2) spos = target - Math.sign(target - spos) * 2.2;
          spm += (target - spm) * kv; spos += (spm - spos) * kv;                                 // two soft steps in a row: the shape eases in as scrolling starts and eases out as it stops (one step starts abruptly)
        }
        ptr.x += (ptr.tx - ptr.x) * (1 - Math.exp(-dt * 4)); ptr.y += (ptr.ty - ptr.y) * (1 - Math.exp(-dt * 4));
        if (!reduced) tNow += dt; const t = reduced ? 1.7 : tNow;

        let ent = 1;
        if (holdEntry) { ent = entryT0 ? clamp((performance.now() - entryT0) / 1900, 0, 1) : 0; if (ent >= 1) holdEntry = false; }
        if (n) {
          const i0 = clamp(Math.floor(spos + 1e-6), 0, n - 1), bm = i0 >= n - 1 ? 0 : clamp(spos - i0, 0, 1), SA = scenes[i0], SB = bm > 0.0005 ? scenes[i0 + 1] : SA;
          const hideA = !SA.actor, hideB = !SB.actor, pA = SA.actor ? place(SA, aspect) : null, pB = SB.actor ? place(SB, aspect) : null;
          const plA = pA || pB || lastPl, plB = pB || pA || lastPl; if (pA || pB) lastPl = bm < 0.5 ? plA : plB;
          const na = SA.actor || SB.actor || 'drift', nb = SB.actor || SA.actor || 'drift';
          let qa = sp[i0], qb = SB === SA ? qa : sp[i0 + 1]; if (hideA) qa = qb; if (hideB) qb = qa;
          field.update({ t, na, nb, pa: qa, pb: qb, b: SB === SA ? 0 : bm, hideA, hideB, reduced, entry: ent, sa: SA.side, sb: SB.side });
          holder.position.set(lerp(plA.x, plB.x, bm), lerp(plA.y, plB.y, bm), 0);
          holder.scale.setScalar(Math.max(0.0001, lerp(plA.fit, plB.fit, bm)));
        }
        holder.visible = n > 0; holder.rotation.set(ptr.y * 0.12, ptr.x * 0.28, 0);
        renderer.render(scene, camera); need = false;
        // slow device? drop the pixel ratio a little
        acc += dt; frames++; if (frames >= 90) { const avg = acc / frames; if (avg > 0.034 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); W = 0; } acc = 0; frames = 0; }
      }
      resize(); raf = requestAnimationFrame(frame);
    }
  }

  window.PAGE3D = { build, load: () => loadThree('../') };
})();

(function () {
  'use strict';
  const TAU = Math.PI * 2, reduced = false, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, f) => a + (b - a) * f;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /* gentle waves over the skin (smooth everywhere: no grid, no facets) */
  const wob = (x, y, z, f, o) => Math.sin(x * f + o) * Math.sin(y * f * 0.9 + o * 1.7) * Math.sin(z * f * 1.1 + o * 0.6);
  /* round spots on the vaper's lungs (purple-grey patches and small dark specks), the same every time */
  function spotsFor(side) {
    let a = side > 0 ? 913 : 377;
    const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const out = [];
    for (let i = 0; i < 44; i++) {
      const u = r() * 2 - 1, ph = r() * TAU, q = Math.sqrt(1 - u * u), big = i < 18;
      out.push({ x: q * Math.cos(ph), y: u, z: q * Math.sin(ph), r: big ? 0.16 + r() * 0.2 : 0.05 + r() * 0.06, tar: !big });
    }
    return out;
  }
  const SPOTS = { '-1': spotsFor(-1), '1': spotsFor(1) };
  function spotAt(x, y, z, side) {                                             // how much of a patch and of a speck is at this point of the unit sphere (0..1 each)
    let pa = 0, ta = 0;
    SPOTS[side].forEach((q) => {
      const th = Math.acos(clamp(x * q.x + y * q.y + z * q.z, -1, 1)), w = 1 - sstep(q.r * 0.55, q.r, th);
      if (q.tar) ta = Math.max(ta, w); else pa = Math.max(pa, w);
    });
    return [pa, ta];
  }
  /* one lung from a point of a unit sphere: broad and rounded, a little narrower toward the top (which leans in toward the windpipe),
     a broad gently hollow base, a flatter side toward the middle, the notch where the heart sits (the lung on the right of the screen).
     The vaper's lung is lumpy and its patches are a little sunken. side: -1 the lung on the left of the screen, +1 on the right */
  function shape(x, y, z, side, sick, out) {
    const up = (y + 1) / 2, inner = x * side < 0;
    let X = x * 0.9 * (1 - 0.36 * Math.pow(up, 1.9)) * (inner ? 0.7 : 1);
    let Y = y * 1.38;
    const Z = z * 0.64 * (1 - 0.3 * Math.pow(up, 2));
    if (y < 0) { const b = Math.pow(-y, 2.5) * 0.7; Y = lerp(Y, -1.38 * 0.84 + 0.34 * (x * x + z * z), b); }
    X -= side * 0.16 * Math.pow(up, 2);
    if (side > 0 && inner) X += 0.2 * Math.exp(-Math.pow((y + 0.32) / 0.32, 2)) * Math.min(1, -x * 1.6);
    let k = 1 + 0.008 * wob(x, y, z, 3.2, side);
    if (sick) { const sp = spotAt(x, y, z, side); k += 0.03 * wob(x, y, z, 4.1, 2 + side) + 0.016 * wob(x, y, z, 8.3, 5 - side) - 0.022 * sp[0] - 0.012 * sp[1]; }
    out[0] = X * k; out[1] = Y * k; out[2] = Z * k; return out;
  }


  window.PAGE3D.lungs = function (T) {
    const M = (color, o) => new T.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.3, metalness: 0, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 1 }, o || {}));
    const soft = (hex, peak, power, opacity) => new T.ShaderMaterial({                 // the stage's soft glow / shadow: the alpha falls off in the shader
      uniforms: { uColor: { value: new T.Color(hex) }, uOpacity: { value: opacity }, uPeak: { value: peak }, uPow: { value: power } },
      transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform vec3 uColor; uniform float uOpacity, uPeak, uPow; varying vec2 vUv;',
        'void main() {',
        '  float r = length(vUv - 0.5) * 2.0;',
        '  float a = uPeak * pow(1.0 - smoothstep(0.0, 1.0, r), uPow) * uOpacity;',
        '  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);',
        '  a = (a > 0.0015) ? clamp(a + (n - 0.5) / 255.0, 0.0, 1.0) : 0.0;',
        '  gl_FragColor = vec4(uColor, a);',
        '  #include <colorspace_fragment>',
        '}'
      ].join('\n')
    });

    const C = new T.Color(), V = new T.Vector3(), V2 = new T.Vector3(), V3 = new T.Vector3(), Z = new T.Vector3(0, 0, 1), IDQ = new T.Quaternion(), Qa = new T.Quaternion(), Qb = new T.Quaternion(), EU = new T.Euler();
    const P0 = [0, 0, 0], P1 = [0, 0, 0], P2 = [0, 0, 0];
    const PINK = new T.Color(0xFF97A4), PINK_HI = new T.Color(0xFFC6CC), PINK_LO = new T.Color(0xEC7C8E);
    const ASH = new T.Color(0x968883), ASH_LO = new T.Color(0x75685F), BRUISE = new T.Color(0x553A52), TAR = new T.Color(0x2B2426);

    function lobeGeo(side, sick) {
      const g = new T.SphereGeometry(1, 104, 80), P = g.attributes.position, n = P.count, col = new Float32Array(n * 3), o = [0, 0, 0];
      for (let i = 0; i < n; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), up = (y + 1) / 2;
        shape(x, y, z, side, sick, o); P.setXYZ(i, o[0], o[1], o[2]);
        if (!sick) {
          C.copy(PINK).lerp(PINK_HI, 0.55 * Math.pow(up, 1.6)).lerp(PINK_LO, 0.45 * Math.pow(1 - up, 2.2));
          C.offsetHSL(0, 0, wob(x, y, z, 5, side) * 0.025);
        } else {
          const sp = spotAt(x, y, z, side);
          C.copy(ASH).lerp(ASH_LO, 0.5 * Math.pow(1 - up, 1.8)).offsetHSL(0, 0, wob(x, y, z, 6, side) * 0.03);
          C.lerp(BRUISE, 0.8 * sp[0]).lerp(TAR, 0.88 * sp[1]);
        }
        col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b;
      }
      g.setAttribute('color', new T.BufferAttribute(col, 3));
      g.computeVertexNormals();
      /* the sphere's seam and poles repeat the same points: give them one shared normal so no seam line shows */
      const N = g.attributes.normal, map = new Map();
      for (let i = 0; i < n; i++) { const kk = Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4); const l = map.get(kk); if (l) l.push(i); else map.set(kk, [i]); }
      map.forEach((l) => { if (l.length < 2) return; V.set(0, 0, 0); l.forEach((i) => V.add(V2.fromBufferAttribute(N, i))); V.normalize(); l.forEach((i) => N.setXYZ(i, V.x, V.y, V.z)); });
      N.needsUpdate = true;
      return g;
    }
    /* a point on a lung's skin (in that lung's own space) and the way its skin faces there, for the little faces */
    function skin(dx, dy, side, sick) {
      const d = V.set(dx, dy, 1).normalize(), t1 = V2.set(0, 1, 0).cross(d).normalize(), t2 = V3.copy(d).cross(t1).normalize(), e = 0.01;
      shape(d.x, d.y, d.z, side, sick, P0);
      const a = d.clone().addScaledVector(t1, e).normalize(), b = d.clone().addScaledVector(t2, e).normalize();
      shape(a.x, a.y, a.z, side, sick, P1); shape(b.x, b.y, b.z, side, sick, P2);
      const p = new T.Vector3(P0[0], P0[1], P0[2]), u = new T.Vector3(P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]), v = new T.Vector3(P2[0] - P0[0], P2[1] - P0[1], P2[2] - P0[2]);
      const nrm = u.cross(v).normalize(); if (nrm.dot(p) < 0) nrm.negate();
      return { p, n: nrm };
    }

    /* every piece flies in and out the same way in both pairs (same scatter, tumble and delay), so the two halves build together */
    let seed = 41;
    const rs = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const flights = [], parts = [];
    let fk = 0;
    function part(parent, obj, d) {
      const k = fk++;
      if (!flights[k]) {
        V.set(rs() * 2 - 1, rs() * 1.4 - 0.5, rs() * 1.2 - 0.3).normalize().multiplyScalar(3.4 + rs() * 2.6);
        const sc = V.clone(); V.set(rs() - 0.5, rs() - 0.5, rs() - 0.5).normalize();
        flights[k] = { sc, tq: new T.Quaternion().setFromAxisAngle(V, 1.6 + rs() * 2.6), d: d != null ? d : rs() };
      }
      const f = flights[k], pt = { obj, hp: obj.position.clone(), hq: obj.quaternion.clone(), hs: obj.scale.clone(), sc: f.sc, tq: f.tq, d: f.d };
      obj.visible = false; parent.add(obj); parts.push(pt); return pt;
    }
    function pose(pt, a) {                                                     // the stage's pose(): drift away, spin and shrink as it comes apart
      const m = pt.obj;
      if (a <= 0.002) { m.visible = false; return; }
      m.visible = true;
      if (reduced) { m.position.copy(pt.hp); m.quaternion.copy(pt.hq); m.scale.copy(pt.hs).multiplyScalar(Math.max(1e-4, sstep(0.1, 0.9, a))); return; }
      const u2 = 1 - a, s = Math.max(1e-4, sstep(0, 0.36, a)) * (1 + 0.05 * Math.sin(Math.PI * sstep(0.72, 1, a)));
      m.position.copy(pt.hp).addScaledVector(pt.sc, u2 * u2 * (3 - 2 * u2));
      Qa.copy(IDQ).slerp(pt.tq, u2); m.quaternion.copy(Qa).multiply(pt.hq);
      m.scale.copy(pt.hs).multiplyScalar(s);
    }

    const stage = new T.Group();
    const sphere = new T.SphereGeometry(1, 28, 20);
    function pair(sick) {
      fk = 0;
      const g = new T.Group(), lobes = [];
      const LOBE = M(0xffffff, sick ? { vertexColors: true, roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.5 } : { vertexColors: true, roughness: 0.32, clearcoat: 0.85, clearcoatRoughness: 0.14 });
      const AIR = M(sick ? 0xA8A09B : 0xF7C6C6, { roughness: sick ? 0.5 : 0.26 }), RINGM = M(sick ? 0xB9B1AC : 0xFCDCDB, { roughness: sick ? 0.5 : 0.24 });
      const INK = M(0x1B2622, { roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2 });
      const CHEEK = M(0xFF6F86, { transparent: true, opacity: 0.5, roughness: 0.4, depthWrite: false });
      /* the windpipe with its rings, and the two branches into the lungs */
      const pipe = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, 2.28, 0), new T.Vector3(0, 1.75, 0.01), new T.Vector3(0, 1.16, 0)]), 24, 0.19, 24, false), AIR);
      part(g, pipe, 0.95);
      const cap = new T.Mesh(sphere, AIR); cap.position.set(0, 2.28, 0); cap.scale.set(0.19, 0.08, 0.19); part(g, cap, 0.95);
      for (let i = 0; i < 5; i++) { const r = new T.Mesh(new T.TorusGeometry(0.2, 0.032, 12, 40), RINGM); r.rotation.x = Math.PI / 2; r.position.set(0, 1.36 + i * 0.19, 0); part(g, r, 0.86 - i * 0.02); }
      [-1, 1].forEach((sd) => {
        const br = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, 1.26, 0), new T.Vector3(sd * 0.3, 1.0, 0), new T.Vector3(sd * 0.6, 0.62, -0.02), new T.Vector3(sd * 0.78, 0.26, -0.06)]), 24, 0.14, 20, false), AIR);
        part(g, br, 0.8);
      });
      [-1, 1].forEach((sd) => {
        const lg = new T.Group(); lg.position.set(sd * 1.02, -0.42, 0); g.add(lg); lobes.push(lg);
        part(lg, new T.Mesh(lobeGeo(sd, sick), LOBE), 0.62);
        /* a small face on each lung: smiling on the healthy pair, tired on the other */
        const fx = sd * 0.1, eyeY = sick ? 0.02 : 0.05;
        [-1, 1].forEach((ex) => {
          const at = skin(fx + ex * 0.23, eyeY, sd, sick), eye = new T.Mesh(sphere, INK);
          eye.position.copy(at.p).addScaledVector(at.n, 0.006); Qb.setFromUnitVectors(Z, at.n);
          if (sick) { eye.quaternion.copy(Qb).multiply(Qa.setFromAxisAngle(Z, ex * -0.42)); eye.scale.set(0.085, 0.036, 0.03); }
          else { eye.quaternion.copy(Qb); eye.scale.set(0.072, 0.1, 0.045); }
          part(lg, eye, 0.16);
          if (!sick) {
            const ch = skin(fx + ex * 0.36, -0.16, sd, sick), c = new T.Mesh(sphere, CHEEK);
            c.position.copy(ch.p).addScaledVector(ch.n, 0.004); c.quaternion.setFromUnitVectors(Z, ch.n); c.scale.set(0.095, 0.058, 0.018);
            part(lg, c, 0.1);
          }
        });
        const pts = [];
        for (let i = 0; i <= 10; i++) { const f = i / 10, at = skin(fx + (f - 0.5) * 0.3, (sick ? -0.2 : -0.14) + (sick ? 0.055 : -0.075) * Math.sin(Math.PI * f), sd, sick); pts.push(at.p.addScaledVector(at.n, 0.012)); }
        const mouth = new T.Group(), tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 30, 0.024, 10, false), INK);
        mouth.add(tube); [pts[0], pts[pts.length - 1]].forEach((q) => { const e = new T.Mesh(sphere, INK); e.position.copy(q); e.scale.setScalar(0.024); mouth.add(e); });
        part(lg, mouth, 0.12);
      });
      stage.add(g);
      return { g, lobes };
    }
    const healthy = pair(false), sick = pair(true);

    const glow = new T.Mesh(new T.PlaneGeometry(1, 1), soft(0xffffff, 1, 1.6, 0.4)); glow.position.set(0, 0.1, -3); glow.scale.setScalar(9.5); glow.renderOrder = -2;
    const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), soft(0x20241f, 0.55, 1.3, 0.16)); shadow.position.set(0, -1.96, -0.6); shadow.scale.set(4.4, 0.9, 1); shadow.renderOrder = -1;
    stage.add(glow, shadow);
    const GLOW_OK = new T.Color(0xffffff), GLOW_SICK = new T.Color(0x8F8580);


    return { stage, healthy, sick, parts, pose, glow, shadow, GLOW_OK, GLOW_SICK, clamp, sstep };
  };
})();
