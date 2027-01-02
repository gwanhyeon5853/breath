/* BREATH film — the 54 flavours rush past in 3D: one e-liquid bottle for each of them (the app's own bottle: js/vape3d.js), with the flavour's name, fruit and
 * colour on it. They come from far away on the right, pass behind and in front of the opponent, and leave close to us on the left; fast at first, slower in the
 * middle (so that some can be read), fast again. Every flavour passes exactly once. Everything is a pure function of the film's time.
 *
 *   FLY.from, FLY.to     when it happens (film/scenes/30-rounds.js and film/score.js keep to it)
 *   MARK('bottle', …)    the moment each one passes the middle: k (0‥53, in the order they pass), near (it is in front), pan
 */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, { clamp, el, css } = L, A = BREATH.vapeArt, D = Math.PI / 180, W = F.W, HH = F.H, U = 100;       // U: pixels for one unit, at the opponent's distance
  const from = TL.at('make') + 0.86, to = TL.at('make') + 3.06, FLY = (window.FLY = { from, to });
  const FOV = 40, CAM = HH / U / 2 / Math.tan(FOV * D / 2);

  /* six lanes: y (pixels), z (units; below 0 behind the opponent), h (the bottle's height in pixels at that place), gap (units between two), and who is in it, in
     the order they pass. The best known ones are in the middle of a lane: that is where it is slow */
  const LANES = [
    { y: 180, z: -2, h: 232, gap: 2.3, ids: ['yuzu', 'cranberry', 'honeydew', 'mandarin', 'lychee', 'blackberry', 'green-apple', 'guava', 'menthol'] },
    { y: 755, z: -7, h: 250, gap: 2.55, ids: ['citrus', 'blue-razz', 'apricot', 'korean-melon', 'plum', 'papaya', 'green-grape', 'pomegranate', 'other'] },
    { y: 1010, z: -6, h: 270, gap: 2.7, ids: ['fruit', 'mango-peach', 'berry', 'tropical', 'fig', 'pear', 'dragon-fruit', 'cantaloupe', 'tobacco'] },
    { y: 1275, z: -5, h: 285, gap: 2.7, ids: ['pineapple-coconut', 'raspberry', 'passion-fruit', 'coffee', 'lime', 'persimmon', 'coconut', 'strawberry-kiwi', 'vanilla'] },
    { y: 1492, z: 1.5, h: 306, gap: 2.3, ids: ['grapefruit', 'kiwi', 'cola', 'peach', 'blueberry', 'lemon', 'strawberry', 'pineapple', 'shine-muscat'] },
    { y: 1744, z: 4, h: 272, gap: 2.2, ids: ['strawberry-banana', 'apple', 'banana', 'melon', 'grape', 'mango', 'mint', 'cherry', 'orange'] },
  ];
  const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const SPEED = 0.52, S = (u) => u + SPEED * Math.sin(2 * Math.PI * u) / (2 * Math.PI);                 // how far the stream has come (0‥1): faster at both ends
  const LIST = []; LANES.forEach((l, j) => l.ids.forEach((id, k) => LIST.push({ id, l, j, k, n: LIST.length })));
  const IN = 9.2, OUT = 7.6, SLOPE = 0.34;
  const place = (b, t) => {
    const l = b.l, u = (t - from) / (to - from), q = -IN - (b.j % 3) * 0.5 + S(u) * (IN + OUT + 1 + (l.ids.length - 1) * l.gap) - b.k * l.gap, z = l.z + q * SLOPE, per = CAM / (CAM - l.z);
    const r1 = rnd(b.n), r2 = rnd(b.n + 60), r3 = rnd(b.n + 120), w = t * (2.6 + r2 * 1.6) + r1 * 6.3;
    return { q, x: -q / per, y: (HH / 2 - l.y) / U * (CAM - z) / CAM + (r3 - 0.5) * 0.36 + 0.12 * Math.sin(w), z, s: l.h / U / per / 119, rx: 0.16 + 0.1 * Math.sin(w * 0.9 + 1), ry: (r1 - 0.5) * 0.5 + 0.28 * Math.sin(w * 0.8), rz: -0.2 + (r2 - 0.5) * 0.3 + 0.1 * Math.sin(w * 1.1 + 2) };
  };
  /* when each one passes the middle, for the sound */
  const pass = LIST.map((b) => { let a = from, c = to; for (let i = 0; i < 30; i++) { const m = (a + c) / 2; if (place(b, m).q < 0) a = m; else c = m; } return { t: a, near: b.l.z > 0, j: b.j }; }).sort((a, b) => a.t - b.t);
  pass.forEach((p, k) => MARK('bottle', p.t, { k, near: p.near, j: p.j }));

  const nameOf = (id) => F.tr(PARTS.KO[id], A.flavorOf(id).label);
  if (A.FLAVORS.length !== 54 || new Set(LIST.map((b) => b.id)).size !== 54 || LIST.some((b) => !A.FLAVORS.some((f) => f.id === b.id) || !nameOf(b.id))) console.error('[film flavours] the bottles are not the 54 flavours of the app');
  F.extraText.push(LIST.map((b) => nameOf(b.id)).join(''));

  /* ---------- the label: the app's (js/vape-art.js, bottleSvg), drawn on a canvas of 54.2 x 50 of its units ---------- */
  const LW = 54.2, LH = 50, PX = 9;
  const lines = (s) => { const ws = s.split(/\s+/); if (ws.length < 2 || s.length <= 9) return [s]; let best = 1, bd = 1e9; for (let i = 1; i < ws.length; i++) { const d = Math.abs(ws.slice(0, i).join(' ').length - ws.slice(i).join(' ').length); if (d < bd) { bd = d; best = i; } } return [ws.slice(0, best).join(' '), ws.slice(best).join(' ')]; };
  const picture = (svg) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('fruit')); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); });
  async function label(id) {
    const f = A.flavorOf(id), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(LW * PX); c.height = LH * PX; g.scale(PX, PX);
    g.fillStyle = A.mix(f.color, '#ffffff', 0.86); g.fillRect(0, 0, LW, LH); g.fillStyle = f.color; g.fillRect(0, 0, LW, 4.5); g.fillRect(0, LH - 4.5, LW, 4.5);
    g.drawImage(await picture(A.fruit(id, 256)), LW / 2 - 12.6, 7, 25.2, 25.2);
    const ln = lines(nameOf(id)); g.fillStyle = A.shade(f.color, -0.42, 0.08); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    ln.forEach((s, i) => { let fs = ln.length > 1 ? 7.2 : 9.4; const set = () => { g.font = `800 ${fs}px "Pretendard Variable", sans-serif`; }; set(); const w = g.measureText(s).width; if (w > 42) { fs *= 42 / w; set(); } g.fillText(s, LW / 2, ln.length > 1 ? 36.2 + i * 7.4 : 41.4); });
    return c;
  }

  /* ---------- the bottles ---------- */
  let T = null, rd = null, scene, cam, env, pm, back, front, bg, fg, kit = [], trash = [];
  async function make() {
    await BREATH.vape3d.load(); T = window.THREE; const own = (o) => { trash.push(o); return o; }, C = (h) => new T.Color(h), V2 = (x, y) => new T.Vector2(x, y);
    const cv = document.createElement('canvas'); rd = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); rd.setPixelRatio(1.25); rd.setSize(W, HH, false); rd.setClearColor(0, 0); rd.outputColorSpace = T.SRGBColorSpace;
    scene = new T.Scene(); pm = new T.PMREMGenerator(rd); env = pm.fromScene(new T.RoomEnvironment(rd), 0.04); scene.environment = env.texture; cam = new T.PerspectiveCamera(FOV, W / HH, 0.5, 120); cam.position.z = CAM;
    scene.add(new T.HemisphereLight(0xffffff, 0xd9cdb8, 0.55)); const key = new T.DirectionalLight(0xffffff, 1.05); key.position.set(2.4, 3.6, 5); scene.add(key); const rim = new T.DirectionalLight(0xcff5ec, 0.9); rim.position.set(-4, 2, -3.5); scene.add(rim);
    const bez = (a, c, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 1 - t; return V2(s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]); });
    const shellG = own(new T.LatheGeometry([V2(0, 0), V2(15, 0)].concat(bez([15, 0], [27, 0], [27, 12], 6), [V2(27, 62)], bez([27, 62], [27, 76], [12, 80], 6), [V2(10, 84), V2(0, 84)]), 40));
    const top = 66, liqG = own(new T.LatheGeometry([V2(0, 1.6), V2(15, 1.6)].concat(bez([15, 1.6], [24.8, 1.6], [24.8, 12], 5), [V2(24.8, 62), V2(24.2, top), V2(0, top)]), 36));
    const capG = own(new T.CylinderGeometry(12, 12, 23, 28)), nozG = own(new T.CylinderGeometry(2, 3.4, 15, 16)), arc = 1.38, labG = own(new T.CylinderGeometry(27.5, 27.5, LH, 30, 1, true, -arc, arc * 2)); capG.translate(0, 92.5, 0); nozG.translate(0, 111.5, 0); labG.translate(0, 39, 0);
    { const p = labG.attributes.position, uv = labG.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / LW + 0.5, (p.getY(i) - 14) / LH); }
    const phys = (o) => own(new T.MeshPhysicalMaterial(o)), glass = phys({ color: C('#ffffff'), transparent: true, opacity: 0.2, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.7, depthWrite: false }), dark = phys({ color: C('#2C3438'), roughness: 0.3, metalness: 0.3, clearcoat: 0.6 });
    const labels = await Promise.all(LIST.map((b) => label(b.id))), many = rd.capabilities.getMaxAnisotropy();
    kit = LIST.map((b, i) => {
      const liq = A.model({ design: 'boxmod', flavor: b.id }).liquid, tex = own(new T.CanvasTexture(labels[i])); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = Math.min(8, many);
      const juice = phys({ color: C(A.shade(liq, -0.12, 0.14)), roughness: 0.16, clearcoat: 0.8, clearcoatRoughness: 0.08, envMapIntensity: 0.28, emissive: C(A.shade(liq, -0.08, 0.1)), emissiveIntensity: 0.2 });
      const paper = phys({ map: tex, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.3, emissive: C('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.06, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      const g = new T.Group(), body = new T.Group(); body.position.y = -59; [[liqG, juice], [capG, dark], [nozG, dark], [labG, paper], [shellG, glass]].forEach(([q, m]) => body.add(new T.Mesh(q, m))); g.add(body); scene.add(g); return { b, g };
    });
  }
  const draw = (t, ctx, behind) => { kit.forEach((k) => { const p = k.p; k.g.visible = p.on && (p.z < 0) === behind; }); rd.render(scene, cam); ctx.clearRect(0, 0, W, HH); ctx.drawImage(rd.domElement, 0, 0, W, HH); };
  const frame = (t) => {
    if (!rd) return; const q = window.ROOM.quakeAt(t);
    kit.forEach((k) => { const p = (k.p = place(k.b, t)); p.on = Math.abs(p.x) * CAM / (CAM - p.z) < W / U / 2 + 3; k.g.position.set(p.x, p.y, p.z); k.g.rotation.set(p.rx, p.ry, p.rz); k.g.scale.setScalar(p.s); });
    draw(t, bg, true); draw(t, fg, false); [back, front].forEach((c) => css(c, { transform: `translate(${(q[0] * 0.7).toFixed(2)}px,${(q[1] * 0.7).toFixed(2)}px)` }));
  };
  const sheet = (e) => { const c = el('canvas', 'cv', e); c.width = W; c.height = HH; css(c, { filter: 'drop-shadow(26px -14px 22px rgba(3, 16, 12, .34))' }); return c; };
  F.scene({ id: 'flavors-back', start: from, end: to, z: 12, uses3d: true, build(e) { back = sheet(e); bg = back.getContext('2d'); }, async enter() { await make(); },
    exit() { trash.forEach((o) => o.dispose()); trash = []; kit = []; if (rd) { env.dispose(); pm.dispose(); rd.dispose(); rd.forceContextLoss(); } rd = null; } });
  F.scene({ id: 'flavors-front', start: from, end: to, z: 30, build(e) { front = sheet(e); fg = front.getContext('2d'); }, frame(lt, t) { frame(t); } });
})();
