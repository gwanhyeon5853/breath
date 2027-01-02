/* BREATH film — the 3D world: one canvas behind the words, where the introduction page's own pictures stand.
 *
 * The page's picture comes calmly apart while you scroll and the next one is built from the same pieces. Here the same happens in time.
 *   WORLD.page({ actor, from, to, slot: { x, y, w, h }, p: [[t, v], …], turn })     one picture, from `from` until the next page's `from`
 *     actor   a picture of the page (film/page3d.js), 'lungs', or null (nothing stands there)
 *     slot    where it stands, film pixels: its centre and the box it has to fit in
 *     p       its own story (0‥1) as keyframes of film time
 *     swap    how long the change to this picture takes (seconds, default 0.8; the change is centred on `from`)
 *     screen  for the phone (actor 'app'): what it shows, as [[t, name], …], real app screens from film/shots/ (p_<name>_light, tools/shots.py --phone),
 *             each fading into the next over a quarter of a second; or a function draw(g, w, h, t) after the name that paints over it (the breathing circle)
 *     turn    how the phone stands: [x, y, z] in radians, instead of the page's slanted pose
 * Everything is a pure function of the film's time.
 */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, clamp = L.clamp, lerp = L.lerp;
  const FOV = 28, CAMZ = 13, VH = 2 * CAMZ * Math.tan((FOV / 2) * Math.PI / 180), U = VH / F.H;       // U: world units in one film pixel
  const W = (window.WORLD = { pages: [], T: null });
  W.page = (o) => { W.pages.push(Object.assign({ swap: 0.8, p: [[0, 0], [1, 0]], slot: { x: 540, y: 655, w: 960, h: 800 }, side: 'l' }, o)); return o; };
  let renderer, scene, camera, field, holder, lungs;

  W.init = async (canvas, o = {}) => {
    await PAGE3D.load();
    const T = (W.T = window.THREE);
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.setPixelRatio(o.dpr || 1); renderer.setSize(F.W, F.H, false);
    scene = new T.Scene(); scene.environment = new T.PMREMGenerator(renderer).fromScene(new T.RoomEnvironment(renderer), 0.04).texture;
    camera = new T.PerspectiveCamera(FOV, F.W / F.H, 0.1, 100); camera.position.set(0, 0, CAMZ);
    /* the page's own light */
    scene.add(new T.HemisphereLight(0xffffff, 0xe9dcc8, 0.55));
    const key = new T.DirectionalLight(0xffffff, 1.0); key.position.set(3, 5, 6); scene.add(key);
    const rim = new T.DirectionalLight(0xBFF3DA, 0.7); rim.position.set(-5, 2.5, -4); scene.add(rim);
    field = PAGE3D.build(T); if (window.OBJECTS) OBJECTS.tune(field.layouts, PAGE3D.kit, T);      // film/objects.js: the pictures as the film wants them
    holder = new T.Group(); holder.add(field.group); scene.add(holder);
    if (W.pages.some((p) => p.actor === 'lungs')) { lungs = PAGE3D.lungs(T); scene.add(lungs.stage); }
    W.pages.sort((a, b) => a.from - b.from);
    await phoneReady();
  };
  /* ---------- the phone with real app screens ---------- */
  const SW = 1170, BAR = 162, SHOT = 2334, SH = BAR + SHOT, FADE = 0.25;     // the screen in pixels: the page's status bar, then a shot of 390 x 778 points at 3x
  const imgs = {}; let ph = null;
  const shotUrl = (n) => `shots/p_${n}_light${F.lang === 'en' ? '_en' : ''}.jpg`;
  async function phoneReady() {
    const list = []; W.pages.forEach((p) => (p.screen || []).forEach((s) => list.push(s[1]))); if (!list.length) return;
    await Promise.all(Array.from(new Set(list)).map((n) => new Promise((ok) => { const im = new Image(); im.onload = () => im.decode().then(ok, ok); im.onerror = () => { console.error('[film] no screen ' + n); ok(); }; im.src = shotUrl(n); imgs[n] = im; })));
    const T = W.T, c = document.createElement('canvas'); c.width = SW; c.height = SH;
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 16;
    const [body, screen, glare, veil, tick] = field.layouts.app.parts;
    ph = { c, g: c.getContext('2d'), tex, key: '', body, screen, own: screen.mesh.material.map, veil, tick, glare, part: false, mats: [] };
    const seen = new Set(); [screen, body, glare].forEach((pt) => pt.mesh.traverse((m) => { if (m.material && !seen.has(m.material)) { seen.add(m.material); ph.mats.push([m.material, { transparent: m.material.transparent, opacity: m.material.opacity, depthWrite: m.material.depthWrite }]); } }));
    body.mesh.children.forEach((m, i) => { m.renderOrder = i === 1 ? 2 : 3; });                 // the glass before the frame, the screen (1) before both: see fadePhone
  }
  function paintPhone(pg, t) {
    const A = field.layouts.app;
    if (!pg || !pg.screen || !ph) { if (ph) { ph.screen.mesh.material.map = ph.own; fadePhone(1); field.layouts.app.root.scale.setScalar(1); ph.veil.mesh.material.visible = ph.tick.mesh.material.visible = true; } return; }
    ph.screen.mesh.material.map = ph.tex; ph.veil.mesh.material.visible = ph.tick.mesh.material.visible = false;
    let i = 0; const S = pg.screen; while (i < S.length - 1 && t >= S[i + 1][0]) i++;
    const f = i ? L.smooth(0, FADE, t - S[i][0]) : 1, live = S[i][2] || (f < 1 && S[i - 1][2]), key = S[i][1] + f.toFixed(3) + (live ? t.toFixed(4) : '');
    if (key !== ph.key) {
      ph.key = key; const g = ph.g, kit = PAGE3D.kit.phoneKit, one = (s, a) => {
        const im = imgs[s[1]]; if (!im || !im.naturalWidth) return; g.globalAlpha = a;
        g.drawImage(im, 0, 0, im.naturalWidth, 1, 0, 0, SW, BAR + 1); g.drawImage(im, 0, BAR, SW, SHOT); if (s[2]) { g.save(); g.translate(0, BAR); s[2](g, SW, SHOT, t); g.restore(); } g.globalAlpha = 1;
      };
      g.save(); g.clearRect(0, 0, SW, SH); g.beginPath(); g.roundRect(0, 0, SW, SH, 200); g.clip();
      if (f < 1) one(S[i - 1], 1); one(S[i], f); kit.statusBar(g, SW); g.restore(); ph.tex.needsUpdate = true;
    }
    /* it comes and goes in one piece, fading and growing a little where it stands: the page's way (every part tumbling off by itself) would send the real
       screen flying and cut it with the phone's body. Going, it leaves behind the card that stands before it, and the card after it */
    const next = W.pages[W.pages.indexOf(pg) + 1], k = L.P(t, pg.from - 0.24, pg.from + 0.16, 'inOutSine') * (next ? 1 - L.P(t, next.from - 0.42, next.from - 0.06, 'inOutSine') : 1);
    [ph.body, ph.screen, ph.glare].forEach((pt) => { const m = pt.mesh; m.visible = k > 0.004; m.position.copy(pt.hp); m.quaternion.copy(pt.hq); m.scale.copy(pt.hs); });
    fadePhone(k);
    const q = pg.turn || [0.08, -0.34, 0.05];
    A.root.scale.setScalar(L.lerp(0.9, 1, k)); A.root.position.y *= 0.35;                      // it floats a third as far as on the page: a card stands before it
    A.root.rotation.set(q[0] + Math.sin(t * 0.5) * 0.02, q[1] + Math.sin(t * 0.42) * 0.04, q[2] + Math.sin(t * 0.37) * 0.008);
  }
  /* how solid the phone is. Half there, every pixel shows only what is nearest to us (the screen is drawn first and keeps its place): no black glass shines through it */
  function fadePhone(k) {
    const part = k < 0.999; if (!part && !ph.part) return; ph.part = part;
    ph.mats.forEach(([m, o]) => {
      const see = part || o.transparent, cut = part && m === ph.screen.mesh.material ? Math.max(0.001, 0.5 * k) : 0;       // cut: the empty corners of the screen hide nothing
      if (m.transparent !== see || m.alphaTest > 0 !== cut > 0) m.needsUpdate = true;
      m.transparent = see; m.alphaTest = cut;
      m.opacity = o.opacity * k; m.depthWrite = part && m !== ph.glare.mesh.material ? true : o.depthWrite;
    });
  }
  W.layouts = () => field.layouts;
  W.renderer = () => renderer;

  const place = (pg) => {
    const A = pg.actor === 'lungs' ? { W: 4.1, H: 4.3, k: 1 } : field.layouts[pg.actor], s = pg.slot;
    return { x: (s.x - F.W / 2) * U, y: (F.H / 2 - s.y) * U, fit: Math.min(s.w * U / A.W, s.h * U / A.H) * (A.k || 1) };
  };
  const pAt = (pg, t) => L.K(t, pg.p);

  W.frame = (t) => {
    const n = W.pages.length; let i = 0;
    while (i < n - 1 && t >= W.pages[i + 1].from + W.pages[i + 1].swap / 2) i++;
    const A = W.pages[i], B = W.pages[i + 1];
    const b = B ? L.smooth(B.from - B.swap / 2, B.from + B.swap / 2, t) : 0, entry = i === 0 && A.entry ? L.P(t, A.from, A.from + A.entry, 'linear') : 1;
    const PB = b > 0 ? B : A;
    /* the page's pictures (a change to or from the lungs, or to nothing, is a change with one empty side) */
    const real = (p) => p.actor && p.actor !== 'lungs', hideA = !real(A), hideB = !real(PB);
    if (!(hideA && hideB)) {
      const na = hideA ? PB.actor : A.actor, nb = hideB ? A.actor : PB.actor, pa = pAt(hideA ? PB : A, t), pb = pAt(hideB ? A : PB, t);
      field.update({ t: t + (A.tOff || 0), na, nb, pa, pb, b, hideA, hideB, reduced: false, entry, sa: A.side, sb: PB.side });
      paintPhone([A, PB].find((p) => p.actor === 'app'), t);
      const la = place(hideA ? PB : A), lb = place(hideB ? A : PB);
      holder.position.set(lerp(la.x, lb.x, b), lerp(la.y, lb.y, b), 0); holder.scale.setScalar(Math.max(1e-4, lerp(la.fit, lb.fit, b)));
      holder.visible = true;
    } else holder.visible = false;
    const LP = A.actor === 'lungs' ? A : PB.actor === 'lungs' ? PB : null;
    renderer.setScissorTest(false); renderer.clear();
    renderer.autoClear = false;
    if (!LP) { if (lungs) lungs.stage.visible = false; renderer.render(scene, camera); return; }
    /* the lungs: the healthy pair left of the divider, the vaper's right of it, as on the page */
    const a = (A === LP && PB !== LP ? 1 - L.clamp(b / 0.62) : A === LP ? 1 : L.clamp((b - 0.38) / 0.62)) * (A === LP ? entry : 1), q = lungs, pl = place(LP), ss = q.sstep;
    q.stage.visible = a > 0.002;
    q.parts.forEach((pt) => q.pose(pt, clamp((a - 0.4 * (1 - pt.d)) / 0.6)));
    const TAU = Math.PI * 2, ok = 0.5 - 0.5 * Math.cos(t * TAU / 4.4), sk = 0.5 - 0.5 * Math.cos(t * TAU / 2.3);
    q.healthy.lobes.forEach((g) => g.scale.set(1 + 0.05 * ok, 1 + 0.028 * ok, 1 + 0.05 * ok)); q.sick.lobes.forEach((g) => g.scale.set(1 + 0.014 * sk, 1 + 0.008 * sk, 1 + 0.014 * sk));
    q.stage.rotation.set(0.06 + Math.sin(t * 0.5) * 0.03, Math.sin(t * 0.33) * 0.16, 0); q.stage.position.set(pl.x, pl.y + Math.sin(t * 1.1) * 0.06 * pl.fit, 0); q.stage.scale.setScalar(pl.fit);
    const vis = ss(0, 0.7, a), split = LP.split ? L.K(t, LP.split) : 0.5, sx = Math.round(split * F.W);
    q.shadow.material.uniforms.uOpacity.value = 0.16 * vis;
    renderer.setScissorTest(true);
    q.healthy.g.visible = true; q.sick.g.visible = false; q.glow.material.uniforms.uColor.value.copy(q.GLOW_OK); q.glow.material.uniforms.uOpacity.value = 0.4 * vis;
    renderer.setScissor(0, 0, sx, F.H); renderer.render(scene, camera);
    q.healthy.g.visible = false; q.sick.g.visible = true; q.glow.material.uniforms.uColor.value.copy(q.GLOW_SICK); q.glow.material.uniforms.uOpacity.value = 0.34 * vis;
    renderer.setScissor(sx, 0, F.W - sx, F.H); renderer.render(scene, camera);
    renderer.setScissorTest(false);
  };
})();
