/* BREATH film — a copy of the app's js/vape3d.js for the film only (made by tools/vape3d_copy.py from the app's file; the app's own file is never changed).
 *
 * The same model, lights, tricks, hits and shatter, with these differences, so the film keeps to its rules (no vapour, no sparkles, calm light):
 *   - no vapour wisp from the mouthpiece, ever
 *   - no sparks: every burst (intro, tricks, hits, a new fruit, the shatter, the bounces) draws nothing (o.film.sparks = true would bring them back)
 *   - the shock ring on the floor is at most 35 % opaque (the app: 75 %), the key-light flash 30 % of the app's (o.film.ring, o.film.flash; api.fx({ ring, flash }) at any time)
 *   - a new fruit pops in over 0.2 s (the app: 0.6 s) so fruits can change on 8th notes (o.film.fruitPop)
 *   - api.fruitScale(k): 0‥1, shrinks the fruit (and its shadow) away, e.g. at the K.O. (the app has no way to take a fruit away)
 *   - api.lockFit(on): while on, the camera keeps its distance and centre (a new shape or fruit does not re-frame the picture)
 *   - api.trick(name): start one named trick ('spin', 'flip', 'hop', 'intro', 'hit') instead of the next one in turn
 *   - o.film.dpr: the drawing's pixel ratio (the app: up to 2)
 *   - api.state(): { dist, cx, yaw, trick } for checking
 *   - the rounded slabs (bodies, pods, buttons) are cut from a clean outline: where a straight side met a round corner the app's outline has two
 *     points almost on top of each other, and the bevel went the wrong way there (sides sunk in, corners sticking out, a broken-looking button)
 *   - the liquid is richer (less of the bright room mirrored in it, a little deeper and denser) and the pod's plastic clearer, so a grape tank
 *     reads as grape from across the room
 *   - the liquid fills its tank (or pod) to the glass, with a thin metal chimney down the middle of a glass tank; its level can be set (o.film.level or
 *     api.fx({ level }), 0‥1 of the level the HP gives) for a tank that fills up, and its surface stays level a moment late when the body tips or spins
 *   - o.film.pop: false = a new look swaps in without the little pop (for quick runs of looks)
 *   - o.film.tex: how finely the face is drawn (the app: 4 × the flat drawing; the film: 6 ×)
 *   - the tube mod's side button sits on its body (in the flat drawing it stands a little away from it)
 *   - o.film.pose / api.fx({ pose }): the picture is set for one moment instead of living on its own (film/villain.js), so any second can be
 *     drawn without the seconds before it (see posed() below). Every shape stands on the same floor at the same size.
 *   - the body can come apart into pieces of its own (pose.brk: seconds since the break), with pale, dry insides; they fall, and lie still
 *   - o.film.plain: a duller surface, for an opponent and not for a shop window
 *   - looks may carry liquid (its colour), stage (which of the app's faces), faceK (how large the face is), cracks (lines across the body, 0‥1), face: false, drops: false, bandage: false
 *   - mask: 'boxmod': the face is a layer of its own on the front, always the one of this shape, put where pose.face says ({ y, w, o }: the line of its
 *     eyes and half the distance between them, in the flat drawing, and how solid it is). Two looks that dissolve into each other then share one face, and only the body round it changes
 *   - o.film.face: a canvas the film draws its own face on (film/villain.js), 150 x 150 units of the flat drawing with pose.face = { x, y, s, o } as its middle and size;
 *     looks still say mask, so that the flat drawing leaves its own face out. api.faceDrawn() after every change to the canvas
 *   - o.film.also({ T, scene, x, floor }): called before every picture, so other things can stand in the same room (film/flavors.js); x, floor: where the vape's middle and the floor are
 * Everything runs on the film's clock (film/clock.js), so every render is the same.
 */
/* BREATH — "My vape" in real 3D.
 *
 * The up-close view (B.ui.spotlight, js/ui.js) calls  B.vape3d.mount({ host, opts, tint, calm, onTap, onMiss })  to swap the flat picture for a 3D model of the
 * very same vape: same shape (the parts of js/vape-art.js become real solids — lathe-turned cylinders for pens, tubes, tanks, caps and mouthpieces, rounded
 * slabs for boxes and pods), same colours, same liquid level, same face and cracks (the flat drawing is wrapped onto the front, a plain copy without the face onto the back).
 * It is lit by a soft room reflection, floats, sways, can be dragged round in every direction, and a tap makes it do a trick (spin · flip · hop) with a shock ring,
 * sparkles and a flash. Everything is cosmetic: nothing here touches the game state.
 *
 * three.js (r159, /vendor/three) is only fetched the first time somebody opens this view, and only when the device can do WebGL (and data saver is off).
 * If anything fails the caller simply keeps the flat picture:  mount() resolves to null.
 * All glow / shadow / sparkle fades are computed in shaders (never drawn into a 2D canvas as alpha gradients) — see the note in js/stage.js about phone speckle.
 */
(function () {
  'use strict';
  const B = (window.BREATH = window.BREATH || {});
  /* where /vendor lives, found from this script's own address (the app is at /, the intro page at /about/ — a relative path would only work from one of them) */
  const VENDOR = (() => { try { return new URL('../vendor/three/', document.currentScript.src).href; } catch (e) { return 'vendor/three/'; } })();
  const HERE = (document.currentScript && document.currentScript.src) || '';
  const TAU = Math.PI * 2, S = 0.01;                     // one flat-drawing unit = 0.01 world units
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, f) => a + (b - a) * f;
  const eOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  const eBack = (x) => { x = clamp(x, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

  /* ---------- can this device do it? ---------- */
  let glOK = null;
  function canGL() {
    if (glOK === null) {
      try {
        const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl');
        glOK = !!g; if (g && g.getExtension) { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
      } catch (e) { glOK = false; }
    }
    return glOK && !(navigator.connection && navigator.connection.saveData);
  }
  const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); });
  /* one download per file for the whole page: the intro page's 3D stage (js/stage.js) asks for the same files, and two copies of three.js
     racing each other would leave one of them without its add-ons */
  const once = (key, src) => { const S = (B.__load = B.__load || {}); return S[key] || (S[key] = loadScript(src).catch((e) => { delete S[key]; throw e; })); };
  let loading = null;
  function loadThree() {
    if (window.THREE && window.THREE.RoomEnvironment) return Promise.resolve();
    if (loading) return loading;
    const warn = console.warn;                              // three r159's classic build prints a harmless deprecation note on load
    console.warn = function (m) { if (typeof m === 'string' && m.indexOf('build/three') > -1) return; return warn.apply(console, arguments); };
    loading = (async () => {
      try {
        if (!window.THREE) await once('three', VENDOR + 'three.min.js');
        if (!window.THREE.RoomEnvironment) await once('room', VENDOR + 'RoomEnvironment.js');
      } finally { console.warn = warn; }
    })().catch((e) => { loading = null; throw e; });
    return loading;
  }

  /* the flat drawing (as an SVG string) → a canvas, to be used as the texture */
  function rasterize(svg, W, H, scale) {
    return new Promise((res, rej) => {
      const w = Math.round(W * scale), h = Math.round(H * scale);
      /* the picture is HTML-flavoured SVG: as a stand-alone image it has to be strict XML (value-less attributes are not allowed) */
      const src = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" ').replace(/ data-i18n-skip(?=[\s>\/])/g, ' data-i18n-skip="1"').replace(/&nbsp;/g, '&#160;');
      const img = new Image();
      img.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); res(c); };
      img.onerror = () => rej(new Error('picture'));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
    });
  }

  /* ---------- the model ---------- */
  function build(T, m, texF, texB, FO) {
    const parts = m.parts, PLAIN = !!(FO && FO.plain);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    parts.forEach((p) => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x + p.w); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y + p.h); });
    if (m.bottle) { x0 = Math.min(x0, m.bx - 31); x1 = Math.max(x1, m.bx + 31); }
    const px = (x0 + x1) / 2, py = (y0 + y1) / 2, X = (v) => (v - px) * S, Y = (v) => -(v - py) * S;
    const UV = (sx, sy) => [(sx - m.vx) / m.W, 1 - sy / m.H];
    const round = m.design === 'dpen' || m.design === 'pen' || m.design === 'tube';
    const bp = m.body, bodyD = round ? bp.w : bp.w * (m.design === 'dbox' ? 0.64 : 0.6);

    const model = new T.Group(), disposables = [];
    const own = (o) => { disposables.push(o); return o; };
    const phys = (o) => own(new T.MeshPhysicalMaterial(o));
    const C = (h) => new T.Color(h);
    const sideBody = m.clear ? { transparent: true, opacity: 0.4, depthWrite: false, side: T.DoubleSide } : {};
    const mat = {
      body: phys(Object.assign({ color: C(m.color), roughness: 0.34, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.9, vertexColors: !!m.color2 }, sideBody)),
      tip: phys({ color: C(m.tip), roughness: 0.42, metalness: 0.15, clearcoat: 0.5, clearcoatRoughness: 0.2 }),
      cap: phys({ color: C('#BAC2C7'), roughness: 0.26, metalness: 1, clearcoat: 0.2, envMapIntensity: 1.3 }),
      accent: phys({ color: C(m.accent), roughness: 0.34, metalness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.12 }),
      glass: phys({ color: C('#ffffff'), transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.1, depthWrite: false, side: T.DoubleSide }),
      pod: phys({ color: C(B.vapeArt.mix(m.color, '#ffffff', 0.55)), transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.8, depthWrite: false, side: T.DoubleSide }),
      liquid: phys({ color: C(B.vapeArt.shade(m.liquid, -0.12, 0.14)), roughness: 0.16, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.08, envMapIntensity: 0.28, emissive: C(B.vapeArt.shade(m.liquid, -0.08, 0.1)), emissiveIntensity: 0.2, transparent: true, opacity: 0.93, depthWrite: false }),
      coil: phys({ color: C('#3C4246'), roughness: 0.35, metalness: 0.8 }),
      wick: phys({ color: C('#F3EBDD'), roughness: 0.9 }),
      dark: phys({ color: C('#2C3438'), roughness: 0.3, metalness: 0.3, clearcoat: 0.6 }),
    };
    const decal = (tex, extra) => own(new T.MeshPhysicalMaterial(Object.assign({
      map: tex, transparent: true, alphaTest: 0.02, roughness: 0.5, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.3,   // a big flat face must not mirror the bright room: it would wash every colour out to pastel (a black vape looked grey)
      emissive: new T.Color(0xffffff), emissiveMap: tex, emissiveIntensity: 0.06, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }, extra || {})));
    const frontMat = decal(texF), backMat = decal(texB);
    if (PLAIN) {
      Object.assign(mat.body, { roughness: 0.62, metalness: 0, clearcoat: 0.18, clearcoatRoughness: 0.5, envMapIntensity: 0.6 }); mat.body.color.copy(m.color2 ? C('#ffffff') : C(m.color)).multiplyScalar(0.84);   /* a two-tone was coloured twice, so its edges shone */ Object.assign(mat.tip, { roughness: 0.6, metalness: 0, clearcoat: 0.15 });
      Object.assign(mat.accent, { roughness: 0.6, metalness: 0, clearcoat: 0.15 }); Object.assign(mat.cap, { roughness: 0.46, metalness: 0.85, clearcoat: 0, envMapIntensity: 0.95 });
      Object.assign(mat.glass, { envMapIntensity: 1.0, clearcoat: 0.4, opacity: 0.42, color: C('#B9C8C6') }); Object.assign(mat.pod, { envMapIntensity: 0.9, clearcoat: 0.4, opacity: 0.5, color: C('#AEBDBB') });
      [frontMat, backMat].forEach((x) => Object.assign(x, { roughness: 0.7, clearcoat: 0.1, envMapIntensity: 0.25 }));
    }
    const FT = texF.face, faceMat = FT ? decal(FT.tex, { polygonOffsetFactor: -4, polygonOffsetUnits: -4, roughness: FT.own ? 1 : 0.7, clearcoat: FT.own ? 0 : 0.1, specularIntensity: FT.own ? 0.15 : 1, envMapIntensity: FT.own ? 0.12 : 0.25 }) : null;
    const putFace = (q) => { if (!faceMat) return; faceMat.opacity = q.o == null ? 1 : q.o; faceMat.visible = faceMat.opacity > 0.02; faceMat.emissiveIntensity = q.glow == null ? 0.06 : q.glow; if (FT.own) { const r = 150 * (q.s || 1); FT.tex.repeat.set(m.W / r, m.H / r); FT.tex.offset.set((m.vx - q.x + r / 2) / r, 1 - (m.H - q.y + r / 2) / r); return; } const k = q.w / FT.w, x = m.face[0]; FT.tex.repeat.set(1 / k, 1 / k); FT.tex.offset.set((m.vx / k + FT.x - x / k - FT.vx) / m.W, 1 - 1 / k - (FT.y - q.y / k) / m.H); };

    /* smooth shading across the bevel: average the normals of the side faces that meet at one point (flat caps keep their own normal) */
    function smooth(g) {
      const pos = g.attributes.position, n = pos.count, out = new Float32Array(n * 3), acc = new Map(), A = new T.Vector3(), Bv = new T.Vector3(), Cv = new T.Vector3(), N = new T.Vector3();
      const key = (i) => Math.round(pos.getX(i) * 1e4) + ',' + Math.round(pos.getY(i) * 1e4) + ',' + Math.round(pos.getZ(i) * 1e4);
      const cap = [];
      for (let i = 0; i < n; i += 3) {
        A.fromBufferAttribute(pos, i); Bv.fromBufferAttribute(pos, i + 1); Cv.fromBufferAttribute(pos, i + 2);
        N.crossVectors(Bv.clone().sub(A), Cv.clone().sub(A));
        const flat = Math.abs(A.z - Bv.z) < 1e-6 && Math.abs(A.z - Cv.z) < 1e-6;
        cap[i / 3] = flat ? Math.sign(N.z || 1) : 0;
        if (flat) continue;
        N.normalize();
        for (let j = 0; j < 3; j++) { const k = key(i + j); const v = acc.get(k) || new T.Vector3(); v.add(N); acc.set(k, v); }
      }
      for (let i = 0; i < n; i += 3) {
        for (let j = 0; j < 3; j++) {
          const o = (i + j) * 3;
          if (cap[i / 3]) { out[o] = 0; out[o + 1] = 0; out[o + 2] = cap[i / 3]; continue; }
          const v = acc.get(key(i + j)); if (v) { v.normalize(); out[o] = v.x; out[o + 1] = v.y; out[o + 2] = v.z; } else out[o + 2] = 1;
        }
      }
      g.setAttribute('normal', new T.BufferAttribute(out, 3));
    }
    const setUV = (g, fn) => {
      const pos = g.attributes.position, uv = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) { const r = fn(pos.getX(i), pos.getY(i), pos.getZ(i)); uv[i * 2] = r[0]; uv[i * 2 + 1] = r[1]; }
      g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    };
    const planar = (x, y) => UV(x / S + px, -y / S + py);        // world (x, y) → texture

    /* a rounded rectangle (top radius rt, bottom radius rb) as a flat outline in world units, optionally shrunk by `inset` flat-drawing units */
    function outline(p, inset) {
      const x = p.x + inset, y = p.y + inset, w = p.w - 2 * inset, h = p.h - 2 * inset;
      const lim = Math.min(w, h) / 2 - 0.2, rt = clamp(p.rt - inset, 0.6, lim), rb = clamp(p.rb - inset, 0.6, lim), sh = new T.Shape();
      sh.moveTo(X(x + rt), Y(y)); sh.lineTo(X(x + w - rt), Y(y));
      sh.absarc(X(x + w - rt), Y(y + rt), rt * S, Math.PI / 2, 0, true); sh.lineTo(X(x + w), Y(y + h - rb));
      sh.absarc(X(x + w - rb), Y(y + h - rb), rb * S, 0, -Math.PI / 2, true); sh.lineTo(X(x + rb), Y(y + h));
      sh.absarc(X(x + rb), Y(y + h - rb), rb * S, -Math.PI / 2, -Math.PI, true); sh.lineTo(X(x), Y(y + rt));
      sh.absarc(X(x + rt), Y(y + rt), rt * S, Math.PI, Math.PI / 2, true);
      const raw = sh.getPoints(16), pts = [];
      raw.forEach((q) => { const l = pts[pts.length - 1]; if (!l || l.distanceTo(q) > 1e-5) pts.push(q); });
      while (pts.length > 3 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-5) pts.pop();
      return new T.Shape(pts);
    }
    /* a soft-edged slab: extruded outline with a rounded bevel; `front`/`back` are the flat-drawing materials wrapped onto its two faces */
    function slab(p, D, material, o) {
      o = o || {};
      const bs = o.bs != null ? o.bs : Math.min(5, p.w / 4, p.h / 4), bt = Math.min(o.bt != null ? o.bt : bs * 1.5, D / 2 * 0.92);
      const sh = outline(p, bs), g = new T.ExtrudeGeometry(sh, { depth: Math.max(0.001, D * S - 2 * bt * S), bevelEnabled: true, bevelThickness: bt * S, bevelSize: bs * S, bevelSegments: 6, curveSegments: 10 });
      g.translate(0, 0, -(D * S - 2 * bt * S) / 2); smooth(g);
      if (m.color2 && o.gradient) {                                      // a colour that fades from top to bottom
        const pos = g.attributes.position, col = new Float32Array(pos.count * 3), a = C(m.color), b = C(m.color2), t = new T.Color();
        for (let i = 0; i < pos.count; i++) { const f = clamp(((-pos.getY(i) / S + py) - bp.y) / bp.h, 0, 1); t.copy(a).lerp(b, f); col[i * 3] = t.r; col[i * 3 + 1] = t.g; col[i * 3 + 2] = t.b; }
        g.setAttribute('color', new T.BufferAttribute(col, 3));
      }
      own(g); const grp = new T.Group(); grp.add(new T.Mesh(g, material));
      if (o.front) {
        const f = new T.ShapeGeometry(outline(p, bs), 10); setUV(f, planar); f.translate(0, 0, D * S / 2 + 0.0008); own(f); grp.add(new T.Mesh(f, o.front)); if (faceMat) { const q = new T.Mesh(f, faceMat); q.renderOrder = 1; q.userData.face = true; grp.add(q); }
        const b = new T.ShapeGeometry(outline(p, bs), 10); setUV(b, planar); b.rotateY(Math.PI); b.translate(2 * X(p.x + p.w / 2), 0, -D * S / 2 - 0.0008); own(b);   /* turning it round mirrors it about x = 0: shift it back so it lies on the body's own back (bodies that stand off-centre next to the bottle showed a loose "second panel") */ grp.add(new T.Mesh(b, o.back));
      }
      return grp;
    }
    /* a turned cylinder: the outline spun round its upright axis (zk squashes it front-to-back); optionally with the flat drawing on its front half */
    function lathe(p, material, zk, o) {
      o = o || {};
      const r = p.w / 2, cx = p.x + r, yt = p.y, yb = p.y + p.h, rt = clamp(p.rt, 0.5, Math.min(r, p.h / 2)), rb = clamp(p.rb, 0.5, Math.min(r, p.h / 2));
      const pts = [new T.Vector2(0, Y(yb))], N = 7;
      for (let i = 0; i <= N; i++) { const a = lerp(Math.PI / 2, 0, i / N); pts.push(new T.Vector2((r - rb + rb * Math.cos(a)) * S, Y(yb - rb + rb * Math.sin(a)))); }
      for (let i = 0; i <= N; i++) { const a = lerp(0, -Math.PI / 2, i / N); pts.push(new T.Vector2((r - rt + rt * Math.cos(a)) * S, Y(yt + rt + rt * Math.sin(a)))); }
      pts.push(new T.Vector2(0, Y(yt)));
      const grp = new T.Group(), seg = o.seg || 44;
      const half = (start, mt, texOn) => {
        const g = new T.LatheGeometry(pts, seg, start, texOn === 2 ? TAU : Math.PI); g.translate(X(cx), 0, 0);
        if (texOn) setUV(g, planar); own(g); const me = new T.Mesh(g, mt); me.scale.z = zk; me.position.z = 0; grp.add(me); return me;
      };
      if (o.front) { half(-Math.PI / 2, o.front, 1); half(Math.PI / 2, o.back, 1); if (faceMat) { const q = half(-Math.PI / 2, faceMat, 1); q.renderOrder = 1; q.userData.face = true; } } else half(0, material, 2);
      grp.userData.cx = X(cx);
      return grp;
    }

    /* -------- assemble -------- */
    let tipTop = new T.Vector3(0, Y(y0) + 0.05, 0); const liquids = [];
    let now = null; model.add = (x) => { x.userData.part = now; return T.Group.prototype.add.call(model, x); };      // every solid remembers which part it belongs to
    parts.forEach((p) => {
      now = p;
      if (p.k === 'body') {
        if (round) model.add(lathe(p, mat.body, 1, { front: frontMat, back: backMat }));
        else model.add(slab(p, bodyD, mat.body, { gradient: true, front: frontMat, back: backMat }));
      } else if (p.k === 'tip') {
        model.add(lathe(p, mat.tip, 0.82)); tipTop = new T.Vector3(X(p.x + p.w / 2), Y(p.y) + 0.03, 0);
      } else if (p.k === 'cap') model.add(lathe(p, mat.cap, 1));
      else if (p.k === 'ring') model.add(lathe(p, mat.accent, 1));
      else if (p.k === 'btn') model.add(slab(m.design === 'tube' ? Object.assign({}, p, { x: 127.5 }) : p, 15, mat.accent, { bs: 2.6, bt: 3.5 }));
      else if (p.fill === 'glass' || p.k === 'pod') {
        const isPod = p.k === 'pod', dep = isPod ? bodyD * 0.88 : p.w * 0.96;
        const shell = isPod ? slab(p, dep, mat.pod, { bs: 4, bt: 6 }) : lathe(p, mat.glass, 0.96);
        shell.traverse((o) => { if (o.isMesh) o.renderOrder = 5; });
        // the liquid inside (and the coil it wets), sized from the window of the flat drawing
        const w = m.win;
        if (w && w[0] + 1 >= p.x && w[0] + w[2] <= p.x + p.w + 1 && w[1] + 1 >= p.y && w[1] + w[3] <= p.y + p.h + 1) {
          const inX = isPod ? 5 : 2.6, bot = p.y + p.h - (isPod ? 4 : 5), room = bot - p.y - (isPod ? 8 : 9);
          const lh = Math.max(8, room * (0.34 + 0.62 * m.hp)), lp = { x: p.x + inX, y: bot - lh, w: p.w - 2 * inX, h: lh, rt: isPod ? clamp(p.rt - 6 - (room - lh), 2.5, 14) : 2.5, rb: isPod ? Math.max(3, p.rb) : Math.max(3, p.rb - 2) };
          const liq = isPod ? slab(lp, dep - 12, mat.liquid, { bs: 2, bt: 3 }) : lathe(lp, mat.liquid, 0.92);
          liq.traverse((o) => { if (o.isMesh) o.renderOrder = 4; }); model.add(liq);
          liquids.push({ meshes: liq.children.map((me) => ({ me, g: me.geometry, base: me.geometry.attributes.position.array.slice() })), x0: X(p.x + p.w / 2), yb: Y(bot), yt: Y(bot - lh) });
          if (!isPod) model.add(lathe({ x: p.x + p.w / 2 - 3.2, y: p.y + 4, w: 6.4, h: w[1] + w[3] - 4 - p.y - w[3] * 0.62 * (m.coil || 1), rt: 1, rb: 1 }, mat.cap, 1));
          if (m.coil) {
            const cw = Math.max(8, w[2] * 0.2 * m.coil), ch = w[3] * 0.62 * m.coil, cy = w[1] + w[3] - ch - 2;
            model.add(lathe({ x: w[0] + w[2] / 2 - cw / 2, y: cy, w: cw, h: ch, rt: 3, rb: 3 }, mat.coil, 1));
            model.add(lathe({ x: w[0] + w[2] / 2 - cw * 0.85, y: cy + ch * 0.28, w: cw * 1.7, h: ch * 0.42, rt: 4, rb: 4 }, mat.wick, 1));
          }
        }
        model.add(shell);
      }
    });

    /* the e-liquid bottle next to refillable vapes (the label is the flat drawing wrapped round its front) */
    if (m.bottle) {
      const bg = new T.Group(), K = 1.1;
      const bez = (a, c, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return new T.Vector2((1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]); });
      const prof = [new T.Vector2(0, 0), new T.Vector2(15, 0)].concat(bez([15, 0], [27, 0], [27, 12], 6), [new T.Vector2(27, 62)], bez([27, 62], [27, 76], [12, 80], 6), [new T.Vector2(10, 84), new T.Vector2(0, 84)]);
      const shellG = own(new T.LatheGeometry(prof, 40)); const shell = new T.Mesh(shellG, mat.glass); shell.renderOrder = 5;
      const top = 10 + 68 * (0.3 + 0.62 * m.hp), lp = [new T.Vector2(0, 1.6), new T.Vector2(15, 1.6)].concat(bez([15, 1.6], [24.6, 1.6], [24.6, 12], 5), [new T.Vector2(24.6, top), new T.Vector2(0, top)]);
      const liqG = own(new T.LatheGeometry(lp, 36)); const liqM = new T.Mesh(liqG, mat.liquid); liqM.renderOrder = 4; bg.add(liqM); bg.add(shell);
      const capG = own(new T.CylinderGeometry(12, 12, 23, 28)); capG.translate(0, 92.5, 0); const capM = new T.Mesh(capG, mat.dark); bg.add(capM);
      const nzG = own(new T.CylinderGeometry(2, 3.4, 15, 16)); nzG.translate(0, 111.5, 0); bg.add(new T.Mesh(nzG, mat.dark));
      const arc = 1.38, labG = own(new T.CylinderGeometry(27.6, 27.6, 50, 30, 1, true, -arc, arc * 2)); labG.translate(0, 39, 0);
      setUV(labG, (x, y) => UV(m.bx + x * K, m.GROUND - y * K));
      bg.add(new T.Mesh(labG, decal(texF, { polygonOffsetFactor: -1, polygonOffsetUnits: -1 })));
      bg.scale.setScalar(K * S); bg.position.set(X(m.bx), Y(m.GROUND), 0); model.add(bg);
    }
    const floorY = Y(y1), halfH = (y1 - y0) / 2 * S;
    const bodyX = X(bp.x + bp.w / 2);
    /* ---------- the body in pieces ---------- *
     * Each piece is the real surface inside one cell around a seed point, so before it moves the whole looks exactly like the unbroken body.
     * A cut leaves a wall with the body's own cross-section; the inside is pale and dry, like clay. Other parts stay whole. */
    function pieces() {
      const out = [], D2 = bodyD / 2, bs = Math.min(5, bp.w / 4, bp.h / 4), bt = Math.min(bs * 1.5, D2 * 0.92), cyb = bp.y + bp.h / 2;
      const SEEDS = [[0.13, 0.15], [0.47, 0.1], [0.85, 0.2], [0.3, 0.42], [0.68, 0.5], [0.1, 0.72], [0.43, 0.76], [0.74, 0.83], [0.95, 0.62]].map((q) => [bp.x + q[0] * bp.w, bp.y + q[1] * bp.h]);
      const inset = (x, y) => { const r = y < cyb ? bp.rt : bp.rb, dx = Math.min(x - bp.x, bp.x + bp.w - x), dy = Math.min(y - bp.y, bp.y + bp.h - y); return dx < r && dy < r ? r - Math.hypot(r - dx, r - dy) : Math.min(dx, dy); };
      const deep = (d) => (d >= bs ? D2 : D2 - bt + bt * Math.sqrt(Math.max(0, 1 - (1 - Math.max(0, d) / bs) ** 2)));
      const planesOf = (i) => SEEDS.map((q, j) => (j === i ? null : { j, nx: q[0] - SEEDS[i][0], ny: q[1] - SEEDS[i][1], c: (q[0] * q[0] + q[1] * q[1] - SEEDS[i][0] ** 2 - SEEDS[i][1] ** 2) / 2 })).filter(Boolean);
      const solid = []; model.children.filter((g) => g.userData.part === bp).forEach((g) => g.traverse((q) => { if (q.isMesh && !q.userData.face) solid.push(q); }));
      const wallMat = phys({ color: C('#ffffff'), roughness: 0.9, metalness: 0, vertexColors: true, side: T.DoubleSide, envMapIntensity: 0.55 });
      const cut = (g, P) => {                                                // the triangles of g inside the cell, clipped at its edges
        const src = g.index ? g.toNonIndexed() : g, names = ['position', 'normal', 'uv', 'color'].filter((n) => src.attributes[n]), At = names.map((n) => src.attributes[n]), acc = names.map(() => []);
        for (let i = 0; i < src.attributes.position.count; i += 3) {
          let poly = [0, 1, 2].map((k) => At.map((a) => Array.from({ length: a.itemSize }, (_, c) => a.array[(i + k) * a.itemSize + c])));
          for (const h of P) {
            const side = (v) => h.nx * (v[0][0] / S + px) + h.ny * (-v[0][1] / S + py) - h.c, nx = [];
            for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length], da = side(a), db = side(b); if (da <= 0) nx.push(a); if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); nx.push(a.map((u, z) => u.map((w, c) => w + (b[z][c] - w) * t))); } }
            poly = nx; if (poly.length < 3) break;
          }
          for (let k = 1; k + 1 < poly.length; k++) [0, k, k + 1].forEach((z) => poly[z].forEach((u, n) => acc[n].push(...u)));
        }
        if (!acc[0].length) return null;
        const r = own(new T.BufferGeometry()); names.forEach((n, k) => r.setAttribute(n, new T.BufferAttribute(new Float32Array(acc[k]), At[k].itemSize))); return r;
      };
      SEEDS.forEach((s0, i) => {
        const P = planesOf(i), grp = new T.Group(), pos = [], nor = [], col = [], hull = [], a = C(m.color), b = C(m.color2 || m.color), pale = C('#F1E9EC'), t = new T.Color();
        solid.forEach((me) => { const g = cut(me.geometry, P); if (g) grp.add(new T.Mesh(g, me.material)); });
        P.forEach((h) => {
          const L = Math.hypot(h.nx, h.ny), ux = -h.ny / L, uy = h.nx / L, x0 = h.nx * h.c / (L * L), y0 = h.ny * h.c / (L * L); let lo = -900, hi = 900;
          P.forEach((k) => { if (k === h) return; const d = k.nx * ux + k.ny * uy, e = k.c - k.nx * x0 - k.ny * y0; if (Math.abs(d) < 1e-9) { if (e < 0) hi = lo; } else if (d > 0) hi = Math.min(hi, e / d); else lo = Math.max(lo, e / d); });
          const at = (v) => [x0 + ux * v, y0 + uy * v], ins = (v) => inset(...at(v)) > 0.02; if (hi <= lo) return;
          let v0 = null, v1 = null; for (let k = 0; k <= 300; k++) { const v = lo + (hi - lo) * k / 300; if (ins(v)) { if (v0 === null) v0 = k ? lo + (hi - lo) * (k - 1) / 300 : lo; v1 = k < 300 ? lo + (hi - lo) * (k + 1) / 300 : hi; } }
          if (v0 === null) return;
          const edge = (x, y) => { if (ins(x)) return x; for (let k = 0; k < 24; k++) { const mid = (x + y) / 2; if (ins(mid)) y = mid; else x = mid; } return y; }, c = (v0 + v1) / 2; v0 = edge(v0, c); v1 = edge(v1, c); if (v1 - v0 < 0.4) return;
          const N = 36, pts = []; for (let k = 0; k <= N; k++) { const q = at(v0 + (v1 - v0) * (0.5 - 0.5 * Math.cos(Math.PI * k / N))); pts.push([X(q[0]), Y(q[1]), deep(inset(q[0], q[1])) * S, q[1]]); }
          const put = (q, z) => { pos.push(q[0], q[1], z); nor.push(h.nx / L, -h.ny / L, 0); t.copy(a).lerp(b, clamp((q[3] - bp.y) / bp.h, 0, 1)).lerp(pale, 0.62); col.push(t.r, t.g, t.b); };
          for (let k = 0; k < N; k++) { const p0 = pts[k], p1 = pts[k + 1]; put(p0, -p0[2]); put(p1, -p1[2]); put(p1, p1[2]); put(p0, -p0[2]); put(p1, p1[2]); put(p0, p0[2]); }
        });
        if (pos.length) { const g = own(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); grp.add(new T.Mesh(g, wallMat)); }
        /* its corners, for standing on the floor: the outermost points in sixteen directions, front and back */
        const all = []; grp.children.forEach((me) => { const q = me.geometry.attributes.position; for (let k = 0; k < q.count; k++) all.push([q.getX(k), q.getY(k)]); });
        for (let k = 0; k < 16; k++) { const w = k / 16 * TAU, dx = Math.cos(w), dy = Math.sin(w); let best = all[0], bd = -1e9; all.forEach((q) => { const d = q[0] * dx + q[1] * dy; if (d > bd) { bd = d; best = q; } }); if (!hull.some((q) => Math.hypot(q[0] - best[0], q[1] - best[1]) < 0.02)) hull.push(best); }
        out.push({ obj: grp, pts: hull.flatMap((q) => [[q[0], q[1], D2 * S * 0.97], [q[0], q[1], -D2 * S * 0.97]]), body: true });
      });
      parts.forEach((p) => {
        if (p === bp) return; const mine = model.children.filter((g) => g.userData.part === p && !liquids.some((q) => q.meshes.some((z) => g.children.some((me) => me.geometry === z.g)))); if (!mine.length) return;
        const grp = new T.Group(); mine.forEach((g) => grp.add(g.clone())); const x = X(p.x + p.w / 2), r = p.w / 2 * S, pts = [], n = 14;
        if (p.k === 'btn') [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((q) => [-1, 1].forEach((z) => pts.push([x + q[0] * r, (Y(p.y) + Y(p.y + p.h)) / 2 + q[1] * p.h / 2 * S, z * 0.07])));
        else for (let k = 0; k < n; k++) { const w = k / n * TAU, top = p.k === 'tip' ? 0.72 : 1; pts.push([x + Math.cos(w) * r, Y(p.y + p.h), Math.sin(w) * r], [x + Math.cos(w) * r * top, Y(p.y), Math.sin(w) * r * top]); }
        out.push({ obj: grp, pts, body: false, kind: p.k });
      });
      return out;
    }
    return { model, putFace, skin: [frontMat, backMat], liquids, bodyX, bodyW: bp.w * S, bodyD: bodyD * S, pieces, floorY, halfH, width: (x1 - x0) * S, height: (y1 - y0) * S, tipTop, dispose() { disposables.forEach((o) => o.dispose && o.dispose()); model.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } };
  }

  /* ---------- soft round / sparkle points, drawn by a shader (no 2D-canvas textures) ---------- */
  function particles(T, max, star, additive) {
    const g = new T.BufferGeometry(), pos = new Float32Array(max * 3), col = new Float32Array(max * 3), siz = new Float32Array(max), alp = new Float32Array(max);
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aColor', new T.BufferAttribute(col, 3)); g.setAttribute('aSize', new T.BufferAttribute(siz, 1)); g.setAttribute('aAlpha', new T.BufferAttribute(alp, 1));
    const mt = new T.ShaderMaterial({
      uniforms: { uScale: { value: 400 }, uStar: { value: star ? 1 : 0 } }, transparent: true, depthWrite: false, toneMapped: false, blending: additive ? T.AdditiveBlending : T.NormalBlending,
      vertexShader: 'attribute vec3 aColor; attribute float aSize; attribute float aAlpha; varying vec3 vC; varying float vA; uniform float uScale; void main(){ vC=aColor; vA=aAlpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=aSize*uScale/max(0.1,-mv.z); }',
      fragmentShader: 'varying vec3 vC; varying float vA; uniform float uStar; void main(){ vec2 p=gl_PointCoord*2.0-1.0; float r=length(p); float a=1.0-smoothstep(0.0,1.0,r); a*=a; if(uStar>0.5){ float cr=exp(-abs(p.x)*13.0)*(1.0-abs(p.y))+exp(-abs(p.y)*13.0)*(1.0-abs(p.x)); a=clamp(a*1.15+cr*0.85,0.0,1.0);} if(a<0.004) discard; gl_FragColor=vec4(vC,a*vA); \n#include <colorspace_fragment>\n}',
    });
    const pts = new T.Points(g, mt); pts.frustumCulled = false; pts.renderOrder = 8;
    const live = [];
    return {
      pts, mt,
      add(q) { if (live.length < max) live.push(Object.assign({ age: 0, drag: 1, grav: 0, grow: 0, a0: 1 }, q)); },
      step(dt) {
        for (let i = live.length - 1; i >= 0; i--) {
          const q = live[i]; q.age += dt; if (q.age >= q.life) { live.splice(i, 1); continue; }
          q.vx *= Math.pow(q.drag, dt * 60); q.vy = q.vy * Math.pow(q.drag, dt * 60) - q.grav * dt; q.vz *= Math.pow(q.drag, dt * 60);
          q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
        }
        for (let i = 0; i < max; i++) {
          const q = live[i], o = i * 3;
          if (!q) { alp[i] = 0; siz[i] = 0; continue; }
          const f = q.age / q.life; pos[o] = q.x; pos[o + 1] = q.y; pos[o + 2] = q.z; col[o] = q.r; col[o + 1] = q.g; col[o + 2] = q.b;
          siz[i] = q.size * (1 + q.grow * f); alp[i] = q.a0 * Math.pow(1 - f, 1.4) * Math.min(1, f * 12);
        }
        g.attributes.position.needsUpdate = g.attributes.aColor.needsUpdate = g.attributes.aSize.needsUpdate = g.attributes.aAlpha.needsUpdate = true;
      },
      dispose() { g.dispose(); mt.dispose(); },
    };
  }

  /* ---------- mount: put the model on a canvas and make it alive ---------- */
  /* options:  host, opts (the vape, as for B.vapeArt.svg), tint, calm, onTap, onMiss, onPulse, isAlive      — the up-close view
   *           studio:true (the intro page's playground) adds: className, fruit (flavour id), ice, onFruit
   * the returned api:  canvas, calm, intro(), tap(), destroy()   and, for the studio:
   *           update(opts) → Promise     swap the vape for one with new shape / colour / flavour / cracks (the old one stays until the new one is ready)
   *           setFruit(id, ice)          a 3D fruit stands beside the vape (js/fruit3d.js), with ice cubes round it when ice is on
   *           hit()                      a wobble, a flash and sparks (the cracks arrive with the next update())
   *           shatter(done)              it bursts into pieces that fall, bounce and pile up; done() when they have settled
   *           pause() / resume()         stop drawing while it is scrolled out of sight */
  async function mount(o) {
    if (!canGL() || !o || !o.host || !o.opts) return null;
    const A = B.vapeArt; if (!A || !A.model) return null;
    try { await loadThree(); } catch (e) { return null; }
    const T = window.THREE, studio = !!o.studio;
    const FO = Object.assign({ sparks: false, mist: false, ring: 0.35, flash: 0.3, fruitPop: 0.2, dpr: 0, tex: 6, level: 1, pop: true, pose: null, plain: false, face: null }, o.film || {});
    let fitLocked = false;
    const modelOf = (q) => { const r = A.model(q); if (q.liquid) r.liquid = q.liquid; return r; };
    /* parts of the flat face a look leaves out (face: the whole face, drops: sweat and tears, bandage: the plaster) */
    const trim = (svg, q) => {
      if (q.face !== false && q.drops !== false && q.bandage !== false && !q.cracks && !q.faceK) return svg;
      const d = document.createElement('div'); d.innerHTML = svg;
      if (q.drops === false) d.querySelectorAll('.vc-sweat, .vc-tear').forEach((x) => x.parentNode.remove());
      const f = d.querySelector('.vc-face'), b = f && f.nextElementSibling;
      if (b && q.bandage === false) b.remove();
      if (q.cracks) {                                                      // the film's cracks run round the face, not through it: the same pen as the app's
        d.querySelectorAll('.vc-crack').forEach((x) => x.remove()); const bd = A.model(q).body;
        const line = (pl, st, wd, sh) => '<polyline points="' + pl.map((c) => (bd.x + c[0] * bd.w).toFixed(1) + ',' + (bd.y + c[1] * bd.h).toFixed(1)).join(' ') + '" fill="none" stroke="' + st + '" stroke-width="' + wd + '" stroke-linecap="round" stroke-linejoin="round"' + (sh ? ' transform="translate(1.2 1.2)"' : '') + '/>';
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = q.cracks.map((pl) => line(pl, 'rgba(255,255,255,.6)', 1.5, 1) + line(pl, 'rgba(38,28,48,.82)', 2.5)).join(''); if (f) f.parentNode.insertBefore(g, f);
      }
      if (f && q.faceK) { const c = A.model(q).face; f.setAttribute('transform', 'translate(' + c[0] + ' ' + c[1] + ') scale(' + q.faceK + ') translate(' + -c[0] + ' ' + -c[1] + ')'); }
      if (f && (q.face === false || q.mask)) f.remove();
      if (FO.face && q.mask) d.querySelectorAll('g[clip-path]').forEach((g) => { if (/b\)$/.test(g.getAttribute('clip-path'))) g.remove(); });      // room for the film's own face: no little display on the body
      return d.innerHTML;
    };
    /* the face alone, for a layer of its own (mask) */
    const faceOnly = (q) => {
      const d = document.createElement('div'); d.innerHTML = A.svg(Object.assign({}, q, { design: q.mask, anim: false, flat3d: true, shadow: false, hit: false }));
      d.querySelectorAll('.vc-sweat, .vc-tear').forEach((x) => x.parentNode.remove()); const s = d.querySelector('svg'), f = d.querySelector('.vc-face');
      s.textContent = ''; s.appendChild(f); return d.innerHTML;
    };
    let m = modelOf(o.opts), curOpts = o.opts;
    const scale = FO.tex || (innerWidth < 800 ? 3 : 4);
    let aniso = 1, ownFace = null; const cfgTex = (t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, aniso); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; };
    const mkTex = async (opts, mm) => {
      const [cf, cb] = await Promise.all([
        rasterize(trim(A.svg(Object.assign({}, opts, { anim: false, flat3d: true, shadow: false, hit: false })), opts), mm.W, mm.H, scale),
        rasterize(A.svg(Object.assign({}, opts, { anim: false, flat3d: true, shadow: false, hit: false, faceless: true })), mm.W, mm.H, scale),
      ]);
      const front = new T.CanvasTexture(cf); if (opts.mask && FO.face) front.face = { tex: ownFace || (ownFace = cfgTex(new T.CanvasTexture(FO.face))), own: true }; else if (opts.mask) { const fm = A.model(Object.assign({}, opts, { design: opts.mask })), ft = cfgTex(new T.CanvasTexture(await rasterize(faceOnly(opts), fm.W, fm.H, scale))); front.face = { tex: ft, x: fm.face[0], y: fm.face[1] - 6 * fm.face[3], w: fm.face[2], vx: fm.vx }; front.addEventListener('dispose', () => ft.dispose()); }
      return [front, new T.CanvasTexture(cb)];
    };
    let texF, texB;
    try { [texF, texB] = await mkTex(o.opts, m); } catch (e) { return null; }
    if (o.isAlive && !o.isAlive()) return null;

    const canvas = document.createElement('canvas'); canvas.className = o.className || 'spot-3d'; canvas.setAttribute('aria-hidden', 'true');
    let renderer;
    try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
    renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = T.SRGBColorSpace;
    aniso = renderer.capabilities.getMaxAnisotropy(); if (texF.face) cfgTex(texF.face.tex);
    cfgTex(texF); cfgTex(texB);
    let built;
    try { built = build(T, m, texF, texB, FO); } catch (e) { if (window.console) console.error('[vape3d]', e && e.stack || e); renderer.dispose(); return null; }
    const scene = new T.Scene(), pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new T.RoomEnvironment(renderer), 0.04).texture;
    const FOV = 30, camera = new T.PerspectiveCamera(FOV, 1, 0.1, 60);
    const amb = new T.HemisphereLight(0xffffff, 0xd9cdb8, 0.55); scene.add(amb);
    const key = new T.DirectionalLight(0xffffff, 1.05); key.position.set(2.4, 3.6, 5); scene.add(key);
    const rim = new T.DirectionalLight(new T.Color(o.tint || B.tint || '#19B374').lerp(new T.Color(0xffffff), 0.45), 0.9); rim.position.set(-4, 2, -3.5); scene.add(rim);
    const rig = new T.Group(), holder = new T.Group(); holder.add(built.model); rig.add(holder); scene.add(rig);

    /* the soft shadow on the floor, computed in a shader */
    const shadow = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({
      uniforms: { uOp: { value: 0.5 } }, transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'varying vec2 vUv; uniform float uOp; void main(){ float r=length(vUv-0.5)*2.0; float a=pow(1.0-smoothstep(0.0,1.0,r),1.6)*uOp; gl_FragColor=vec4(0.0,0.0,0.0,a); \n#include <colorspace_fragment>\n}',
    }));
    shadow.renderOrder = 0; scene.add(shadow);
    const ring = new T.Mesh(new T.RingGeometry(0.92, 1, 72).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(o.tint || B.tint || '#19B374').lerp(new T.Color(0xffffff), 0.5), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
    ring.visible = false; scene.add(ring);
    const sparks = particles(T, 220, true, true), mist = particles(T, 40, false, true); scene.add(mist.pts); scene.add(sparks.pts);
    const pal = ['#FFFFFF', '#FFD166', o.tint || B.tint || '#19B374', B.vapeArt.mix(m.liquid, '#ffffff', 0.35), '#FF6A4D'].map((h) => new T.Color(h));
    const hitPal = ['#FFFFFF', '#FFD166', '#FF6A4D', '#FF9680'].map((h) => new T.Color(h));

    /* camera: fit the whole model in the middle ~72% of the canvas height (the studio also leaves room for the fruit beside it and follows the canvas shape) */
    const tanH = Math.tan(FOV * Math.PI / 360);
    let dist = 6, distT = 6, cx = 0, cxT = 0, fl = 0, W = 0, Hh = 0;
    const fr = { k: 1, rig: new T.Group(), spin: new T.Group(), group: null, id: '', ice: false, size: 0.9, x: 1, z: 0.28, age: 9, hop: -1, tok: 0, shadow: null, color: new T.Color('#FFFFFF') };
    function fit(snap) {
      if (fitLocked && !snap) return;
      const aspect = camera.aspect || 1; let x0 = -built.width / 2, x1 = built.width / 2;
      if (studio && fr.group) { const mg = fr.ice ? 0.95 : 0.62; x0 = Math.min(x0, fr.x - fr.size * mg); x1 = Math.max(x1, fr.x + fr.size * mg); }      // ice cubes circle a little wider
      if (studio) { distT = Math.max((built.height * 1.1 / 0.82) / (2 * tanH), ((x1 - x0) / 0.84) / (2 * tanH * aspect)) + built.width * 0.25; cxT = (x0 + x1) / 2; }
      else { distT = (built.height / 0.7) / (2 * tanH) + built.width * 0.25; cxT = 0; }
      if (snap) { dist = distT; cx = cxT; }
    }
    function place() {
      fl = built.floorY - 0.02; shadow.position.y = fl; ring.position.y = fl + 0.01; shadow.scale.set(Math.max(built.width, 1.1) * 1.25, 1, Math.max(built.width, 1.1) * 0.9);
      fr.size = clamp(built.height * 0.4, 0.75, 1.2); fr.x = (m.bottle ? -1 : 1) * (built.width / 2 + fr.size * 0.58 + 0.08); fit(false);
    }
    place(); fit(true); camera.position.set(cx, 0, dist);

    const dpr = FO.dpr || Math.min(window.devicePixelRatio || 1, innerWidth < 800 ? 1.6 : 2);
    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (w === W && h === Hh)) return; const first = !W; W = w; Hh = h;
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); fit(first);
      const u = renderer.domElement.height / (2 * tanH); sparks.mt.uniforms.uScale.value = u; mist.mt.uniforms.uScale.value = u;
    }
    o.host.appendChild(canvas); resize();
    const ro = window.ResizeObserver ? new ResizeObserver(resize) : null; if (ro) ro.observe(canvas);

    /* ---------- (studio) a fruit beside the vape, ice cubes round it, and the pieces when it shatters ---------- */
    fr.rig.add(fr.spin); fr.rig.visible = false; scene.add(fr.rig);
    fr.shadow = new T.Mesh(shadow.geometry, shadow.material.clone()); fr.shadow.visible = false; fr.shadow.renderOrder = 0; scene.add(fr.shadow);
    const ice = { group: new T.Group(), cubes: [], k: 0, on: false, geo: null, mat: null };
    let debris = [], shattered = false, shatterDone = null, shatterT = 0, shatterW = 0;
    if (studio) {
      ice.geo = new T.BoxGeometry(1, 1, 1); ice.mat = new T.MeshPhysicalMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.58, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 2.2, depthWrite: false, emissive: new T.Color(0x9fd8ff), emissiveIntensity: 0.18 });
      for (let i = 0; i < 3; i++) { const c = new T.Mesh(ice.geo, ice.mat); c.renderOrder = 6; ice.cubes.push(c); ice.group.add(c); }
      fr.rig.add(ice.group);
    }
    function setFruit(id, wantIce) {
      ice.on = fr.ice = !!wantIce; fit(false);
      if (!studio || !id) return Promise.resolve();
      if (id === fr.id && fr.group) { if (wantIce && ice.k < 0.05) burstAt(fr.rig.position.x, fl + fr.size * 0.6, fr.rig.position.z, 14, 1.8, [new T.Color('#BFE9FF'), new T.Color('#FFFFFF')]); return Promise.resolve(); }
      const tok = ++fr.tok;
      if (!B.fruit3d || !B.fruit3d.make) return Promise.resolve();
      return B.fruit3d.make(id).then((g) => {
        if (!alive || tok !== fr.tok) { B.fruit3d.dispose(g); return; }
        if (fr.group) { fr.spin.remove(fr.group); B.fruit3d.dispose(fr.group); }
        fr.group = g; fr.id = id; fr.spin.add(g); fr.age = 0; fr.rig.visible = true; fr.shadow.visible = true;
        fr.color.set(A.flavorOf(id).color); place();
        fr.rig.position.set(fr.x, fl + fr.size / 2 + 0.05, fr.z);
        burstAt(fr.x, fl + fr.size * 0.55, fr.z, 22, 2.2, [fr.color, new T.Color('#FFFFFF'), new T.Color('#FFD166')]);
      }).catch(() => { /* no fruit — the vape alone is fine */ });
    }
    function mkShard(c, sz) {
      const g = new T.IcosahedronGeometry(1, 0), me = new T.Mesh(g, new T.MeshPhysicalMaterial({ color: c, roughness: 0.4, clearcoat: 0.6, flatShading: true }));
      me.scale.set(sz * (0.6 + rng()), sz * (0.4 + rng() * 0.6), sz * (0.3 + rng() * 0.5)); return me;
    }
    function clearDebris() {
      debris.forEach((d) => { scene.remove(d.obj); if (d.own) { d.obj.traverse((q) => { if (q.geometry) q.geometry.dispose(); if (q.material) q.material.dispose(); }); } });
      debris = []; shattered = false; shatterDone = null;
    }
    function shatter(done) {
      if (shattered) return; shattered = true; trick = null; shatterDone = done || null; shatterT = 0; shatterW = performance.now();
      rig.updateMatrixWorld(true); const kids = built.model.children.slice(), c0 = new T.Vector3(); new T.Box3().setFromObject(built.model).getCenter(c0);
      kids.forEach((ch) => {
        const bb = new T.Box3().setFromObject(ch), c = bb.getCenter(new T.Vector3()), sz = bb.getSize(new T.Vector3()), pv = new T.Group();
        pv.position.copy(c); scene.add(pv); pv.updateMatrixWorld(true); pv.attach(ch);
        const dir = c.clone().sub(c0); dir.y = 0; if (dir.lengthSq() < 0.01) dir.set(rng() - 0.5, 0, rng() - 0.5); dir.normalize();
        debris.push({ obj: pv, own: false, v: new T.Vector3(dir.x * (0.4 + rng() * 0.7), 2.6 + rng() * 2.0, dir.z * (0.4 + rng() * 0.7) + 0.3), w: new T.Vector3((rng() - 0.5) * 11, (rng() - 0.5) * 9, (rng() - 0.5) * 11), r: clamp(Math.max(sz.x, sz.y, sz.z) / 2, 0.06, 0.9), rest: false, hits: 0 });
      });
      const cols = [m.color, '#FFFFFF', m.liquid, m.accent, m.color];
      for (let i = 0; i < 18; i++) {
        const sh = mkShard(cols[i % cols.length], 0.07 + rng() * 0.08), a = rng() * TAU;
        sh.position.set(c0.x + Math.cos(a) * 0.25, c0.y + (rng() - 0.5) * built.height * 0.6, 0.1 + Math.sin(a) * 0.2); scene.add(sh);
        debris.push({ obj: sh, own: true, v: new T.Vector3(Math.cos(a) * (0.5 + rng() * 1.2), 2.6 + rng() * 3.0, Math.sin(a) * (0.5 + rng() * 1.2) + 0.4), w: new T.Vector3((rng() - 0.5) * 16, (rng() - 0.5) * 16, (rng() - 0.5) * 16), r: 0.1, rest: false, hits: 0 });
      }
      burst(60, 4, c0.y, hitPal); shock(); if (fr.group) fr.hop = 0;
    }
    function stepDebris(dt) {
      let live = 0; shatterT += dt; const hw = Math.max(1.1, tanH * distT * (camera.aspect || 1) * 0.82);
      debris.forEach((d) => {
        if (d.rest) return; live++;
        d.v.y -= 9 * dt; d.obj.position.addScaledVector(d.v, dt);
        d.obj.rotation.x += d.w.x * dt; d.obj.rotation.y += d.w.y * dt; d.obj.rotation.z += d.w.z * dt;
        const floor = fl + d.r * 0.5 + 0.02;
        if (d.obj.position.y < floor) {
          d.obj.position.y = floor;
          if (d.v.y < -1.1) { d.v.y = -d.v.y * 0.36; d.v.x *= 0.68; d.v.z *= 0.68; d.w.multiplyScalar(0.55); d.hits++; if (d.hits < 3) burst(2, 0.8, 0.05, hitPal); }
          else { d.v.y = 0; d.v.x *= 0.82; d.v.z *= 0.82; d.w.multiplyScalar(0.78); if (d.v.lengthSq() < 0.004 && d.w.lengthSq() < 0.06) d.rest = true; }
        }
        d.obj.position.x = clamp(d.obj.position.x, cxT - hw + d.r, cxT + hw - d.r); d.obj.position.z = clamp(d.obj.position.z, -1.0, 1.2);
      });
      /* a slow device (few frames a second) simulates slowly because dt is capped — after 6 real seconds the pieces that are still in the air simply drop to the floor */
      const late = performance.now() - shatterW > 6000;
      if (!live || shatterT > 3.2 || late) {
        debris.forEach((d) => { if (!d.rest && late) d.obj.position.y = fl + d.r * 0.5 + 0.02; d.rest = true; });
        if (shatterDone) { const f = shatterDone; shatterDone = null; f(); }
      }
    }

    /* ---------- life ---------- */
    const calm = !!o.calm, clock = { t0: performance.now(), last: performance.now() };
    let alive = true, paused = false, raf = 0, yaw = 0, pitch = 0, vYaw = 0, idle = 99, drag = null, trick = null, glowPulse = 0, ringT = -1, mistT = 0, tapKey = 0, popT = -1, updTok = 0;
    const rng = (() => { let a = 12345; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
    const wp = new T.Vector3();
    const sl = { x: 0, v: 0, sx: 9, sk: -1, b: null };                // the liquid's surface: slope, its speed, and what is drawn now
    function pour(level, slope) {
      if (built === sl.b && Math.abs(slope - sl.sx) < 1e-4 && Math.abs(level - sl.sk) < 1e-4) return;
      sl.b = built; sl.sx = slope; sl.sk = level;
      built.liquids.forEach((q) => q.meshes.forEach((me) => {
        const pos = me.g.attributes.position, a = pos.array, b = me.base, H = q.yt - q.yb;
        for (let i = 0; i < b.length; i += 3) { const u = clamp((b[i + 1] - q.yb) / H, 0, 1); a[i + 1] = q.yb + (b[i + 1] - q.yb) * Math.max(0.02, level) + slope * (b[i] - q.x0) * u * Math.min(1, level * 3); }
        pos.needsUpdate = true;
      }));
    }
    function burstAt(x, y, z, n, power, cols) {
      if (!FO.sparks) return;
      cols = cols || pal;
      for (let i = 0; i < n; i++) {
        const a = rng() * TAU, up = (rng() - 0.3) * power, sp = (0.5 + rng()) * power, c = cols[(rng() * cols.length) | 0];
        sparks.add({ x: x + Math.cos(a) * 0.2, y: y + (rng() - 0.5) * 0.3, z: z + Math.sin(a) * 0.2, vx: Math.cos(a) * sp, vy: up + 0.8, vz: Math.sin(a) * sp, r: c.r, g: c.g, b: c.b, size: 0.09 + rng() * 0.12, life: 0.7 + rng() * 0.7, drag: 0.965, grav: 1.6, a0: 1 });
      }
    }
    const burst = (n, power, y, cols) => burstAt(0, y, 0, n, power, cols);
    function shock() { ringT = 0; ring.visible = true; glowPulse = 1; if (o.onPulse) o.onPulse(); }
    function start(name) {
      if (calm) { burst(name === 'hit' ? 8 : 14, 1.6, 0, name === 'hit' ? hitPal : pal); shock(); return; }
      trick = { name, t0: clock.last, dur: name === 'hop' ? 1.15 : name === 'intro' ? 1.5 : name === 'hit' ? 0.62 : 1.05, landed: false };
      if (name === 'spin' || name === 'hop' || name === 'intro') sl.v += 2.4;
      if (name === 'hit') burst(14, 2.3, 0.3, hitPal); else burst(name === 'intro' ? 46 : 26, name === 'intro' ? 3.4 : 2.6, 0.2);
      shock();
    }
    const tricks = ['spin', 'flip', 'hop'];
    function tap() { if (trick && trick.name !== 'intro' && clock.last - trick.t0 < 600) return; start(tricks[tapKey++ % tricks.length]); if (o.onTap) o.onTap(); }

    /* pointer: drag spins it in any direction, a tap on it does a trick, a tap beside it asks the view to close */
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    const aim = (e) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); };
    const hits = (e) => { aim(e); return ray.intersectObject(built.model, true).length > 0; };
    const hitsFruit = (e) => { if (!studio || !fr.group) return false; aim(e); return ray.intersectObject(fr.rig, true).length > 0; };
    const down = (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0 }; vYaw = 0; idle = 0; try { canvas.setPointerCapture(e.pointerId); } catch (er) { /* noop */ } };
    const move = (e) => {
      if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); idle = 0;
      yaw += dx * 0.0115; pitch = clamp(pitch + dy * 0.006, -0.7, 0.7); vYaw = dx * 0.0115 * 60 * 0.5 + vYaw * 0.5;
    };
    const up = (e) => {
      if (!drag) return; const d = drag; drag = null; idle = 0;
      if (d.moved < 8 && performance.now() - d.t < 450) {
        if (hitsFruit(e)) { fr.hop = 0; burstAt(fr.rig.position.x, fr.rig.position.y, fr.rig.position.z, 16, 2, [fr.color, new T.Color('#FFFFFF')]); if (o.onFruit) o.onFruit(); }
        else if (hits(e)) { if (!shattered) tap(); } else if (o.onMiss) o.onMiss();
        vYaw = 0;
      }
    };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { drag = null; });

    /* ---------- one moment (o.film.pose) ---------- *
     * px: film pixels to one unit of the model, x, floor: where its middle and the floor lie (pixels in the picture); yaw, pitch, roll: how it stands,
     * tipping over its own bottom edge; hop: how high it is off the floor (units); sx, sy: squashed and stretched from the floor up; level: how full the tank is
     * (0‥1 of the whole glass); shade: the shadow; brk: seconds since it broke (below 0: whole), power: how hard it was hit then
     * the camera: fov (degrees), tilt (radians, above 0 it stands low and looks up), ey: how high over the floor it aims (units)
     * the light: amb, key, rim and env (1 = as in the app), under: a light from the floor in front, in the colour underC, glow: how much the face shines by itself */
    const under = new T.DirectionalLight(0xffffff, 0); under.position.set(0.4, -2.6, 4.2); scene.add(under);
    let brk = null, envOf = null, envK = 1;
    function clearBreak() { if (!brk) return; brk.forEach((b) => { scene.remove(b.g); scene.remove(b.sh); b.sh.material.dispose(); }); brk = null; }
    const qa = new T.Quaternion(), qb = new T.Quaternion(), va = new T.Vector3(), vb = new T.Vector3();
    function posed(q) {
      const fy = built.floorY, bx = built.bodyX, fov = q.fov || FOV, d = Hh / 2 / q.px / Math.tan(fov * Math.PI / 360), ey = q.ey == null ? 0.9 : q.ey, tilt = q.tilt || 0;
      camera.fov = fov; camera.position.set(bx, fy + ey - Math.sin(tilt) * d, Math.cos(tilt) * d); camera.rotation.set(tilt, 0, 0);
      camera.setViewOffset(W, Hh, W / 2 - (q.x == null ? W / 2 : q.x), Hh / 2 - (q.floor - ey * q.px), W, Hh);
      const on = (v) => (v == null ? 1 : v); amb.intensity = 0.55 * on(q.amb); built.skin.forEach((x) => { x.emissiveIntensity = 0.06 * on(q.amb); }); rim.intensity = 0.9 * on(q.rim); under.intensity = q.under || 0; if (q.underC) under.color.set(q.underC);
      if (envOf !== built || envK !== on(q.env)) { envOf = built; envK = on(q.env); built.model.traverse((o) => { const mt = o.material; if (mt && mt.envMapIntensity != null) { if (mt.userData.env0 == null) mt.userData.env0 = mt.envMapIntensity; mt.envMapIntensity = mt.userData.env0 * envK; } }); }
      const roll = q.roll || 0, pitch = q.pitch || 0; qa.setFromEuler(new T.Euler(pitch, 0, roll)); qb.setFromAxisAngle(va.set(0, 1, 0), q.yaw || 0);
      /* it tips over the edge it leans to, and never sinks into the floor */
      const px = bx + (roll > 0 ? -1 : 1) * built.bodyW * 0.36, pz = (pitch < 0 ? -1 : 1) * built.bodyD * 0.36; va.set(px, fy, pz);
      rig.quaternion.copy(qa).multiply(qb); rig.scale.setScalar(1); vb.set(bx, 0, 0).applyQuaternion(qb).negate().add(new T.Vector3(bx, 0, 0)).sub(va).applyQuaternion(qa).add(va); rig.position.copy(vb);
      const sx = on(q.sx), sy = on(q.sy); rig.scale.set(sx, sy, sx); rig.position.add(va.set(bx * (1 - sx), fy * (1 - sy), 0).applyQuaternion(rig.quaternion)); rig.position.y += q.hop || 0;
      const hp = 0.34 + 0.62 * m.hp, lv = clamp((q.level == null ? 1 : q.level) * 0.94 / hp, 0, 1.06); pour(lv, clamp(-Math.tan(roll) * 0.8 + (q.slosh || 0), -0.4, 0.4)); built.liquids.forEach((l) => l.meshes.forEach((x) => { x.me.visible = lv >= 0.03; }));
      built.putFace(q.face || { y: m.face[1] - 6 * m.face[3], w: m.face[2], o: 1 });
      key.intensity = 1.05 * on(q.key); ring.visible = false; fr.rig.visible = false; fl = fy - 0.005; shadow.scale.set(Math.max(built.bodyW, 0.9) * 1.5, 1, Math.max(built.bodyW, 0.9) * 0.95); shadow.position.set(bx, fl, 0);
      const broken = q.brk != null && q.brk >= 0; rig.visible = !broken; shadow.visible = !broken; shadow.material.uniforms.uOp.value = 0.34 * on(q.shade) / (1 + (q.hop || 0) * 2.2);
      if (!broken) { if (brk) brk.forEach((b) => { b.g.visible = b.sh.visible = false; }); return; }
      if (!brk) { rig.updateMatrixWorld(true); brk = collapse(built.pieces(), rig, q.power || 0); }
      const f = Math.min(q.brk * 60, brk[0].P.length - 1.001), i = Math.floor(f), u = f - i;
      brk.forEach((b) => {
        b.g.visible = b.sh.visible = true; b.g.position.fromArray(b.P[i]).lerp(va.fromArray(b.P[i + 1]), u); b.g.quaternion.fromArray(b.Q[i]).slerp(qa.fromArray(b.Q[i + 1]), u);
        const h = Math.max(0, b.g.position.y - fl - b.r * 0.6); b.sh.position.set(b.g.position.x, fl, b.g.position.z); b.sh.scale.set(b.r * 3.1 * (1 + h * 0.5), 1, b.r * 2.3 * (1 + h * 0.5)); b.sh.material.uniforms.uOp.value = 0.3 / (1 + h * 3.2) ** 2 * Math.min(1, b.r / 0.2);
      });
    }
    /* how it falls: every piece is a solid with its own weight, worked out once in small steps from the moment of the break (the same numbers every time),
       then read at any second. No push upwards: the pieces let go of each other, drop, tip over and lie still. */
    function collapse(list, from, pw) {
      const G = 7.2, DT = 1 / 480, EVERY = 8, LEN = 3.4, rnd = (() => { let a = 20270102; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
      const q0 = from.quaternion.clone(), ground = built.floorY;
      const B3 = list.map((c) => {
        const lo = [9, 9, 9], hi = [-9, -9, -9]; c.pts.forEach((p) => p.forEach((x, k) => { lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }));
        const mid = lo.map((x, k) => (x + hi[k]) / 2), e = lo.map((x, k) => (hi[k] - x) / 2), g = new T.Group(); c.obj.position.set(-mid[0], -mid[1], -mid[2]); g.add(c.obj); scene.add(g);
        const mass = Math.max(0.02, e[0] * e[1] * e[2] * 8) * (c.kind === 'tank' ? 0.5 : 1), I = [e[1] ** 2 + e[2] ** 2, e[0] ** 2 + e[2] ** 2, e[0] ** 2 + e[1] ** 2].map((x) => 1 / (mass * x / 3)), sh = new T.Mesh(shadow.geometry, shadow.material.clone()); sh.renderOrder = 0; scene.add(sh);
        const p = new T.Vector3(...mid).applyMatrix4(from.matrixWorld), side = clamp((mid[0] - built.bodyX) / (built.bodyW / 2), -1, 1), up = clamp((mid[1] - ground) / 2.6, 0, 1);
        const lean = c.kind === 'tip' ? -0.5 : c.kind === 'cap' ? 0.55 : c.kind === 'tank' ? 0.8 : 0;
        return { c, g, sh, r: Math.min(0.5, (e[0] + e[1] + e[2]) / 3), rs: Math.min(e[0], e[1], e[2]) * 0.92, m: mass, I, pts: c.pts.map((q) => new T.Vector3(q[0] - mid[0], q[1] - mid[1], q[2] - mid[2])), p, q: q0.clone(), still: 0,
          v: new T.Vector3(side * (c.body ? 0.55 + 0.4 * up : 0.3) + lean + (rnd() - 0.5) * 0.16 + pw * (side * (1.5 + rnd() * 1.1) + (rnd() - 0.5) * 0.7), pw * (1.1 + up * 1.7 + rnd() * 0.9), (rnd() - 0.7) * 0.34 + pw * (rnd() - 0.25) * 1.3), w: new T.Vector3((rnd() - 0.5) * 1.6 * (1 + pw * 3), (rnd() - 0.5) * 1.2 * (1 + pw * 3), (-side * (0.5 + rnd() * 0.9) - lean * 1.9) * (1 + pw * 2)), P: [], Q: [] };
      });
      const r = new T.Vector3(), vel = new T.Vector3(), tmp = new T.Vector3(), iq = new T.Quaternion(), dq = new T.Quaternion();
      const turn = (b, x, out) => { out.copy(x).applyQuaternion(iq.copy(b.q).invert()); out.set(out.x * b.I[0], out.y * b.I[1], out.z * b.I[2]).applyQuaternion(b.q); return out; };
      const push = (b, jx, jy, jz) => { b.v.x += jx / b.m; b.v.y += jy / b.m; b.v.z += jz / b.m; tmp.set(r.y * jz - r.z * jy, r.z * jx - r.x * jz, r.x * jy - r.y * jx); turn(b, tmp, tmp); b.w.add(tmp); };
      const ease = (b, nx, ny, nz) => { tmp.set(r.y * nz - r.z * ny, r.z * nx - r.x * nz, r.x * ny - r.y * nx); const c = tmp.clone(); turn(b, tmp, tmp); return 1 / b.m + tmp.dot(c); };
      for (let n = 0; n <= LEN / DT; n++) {
        if (n % EVERY === 0) B3.forEach((b) => { b.P.push(b.p.toArray()); b.Q.push(b.q.toArray()); });
        const t = n * DT, t0 = 0.95 + pw * 0.75, calmer = t > t0 ? 1 + (t - t0) * 26 : 0;
        B3.forEach((b) => { if (b.still < 60) b.v.y -= G * DT; });
        for (let a = 0; a < B3.length; a++) for (let c = a + 1; c < B3.length; c++) {        // pieces keep out of each other (as balls, which is enough here)
          const A1 = B3[a], B1 = B3[c]; if (A1.still >= 60 && B1.still >= 60) continue; tmp.copy(B1.p).sub(A1.p); const d = tmp.length(), pen = A1.rs + B1.rs - d; if (pen <= 0 || d < 1e-5) continue; tmp.divideScalar(d);
          const rel = (B1.v.x - A1.v.x) * tmp.x + (B1.v.y - A1.v.y) * tmp.y + (B1.v.z - A1.v.z) * tmp.z, want = Math.min(0.7, pen * 9); if (rel >= want) continue;
          const j = (want - rel) * 0.5 / (1 / A1.m + 1 / B1.m); A1.v.addScaledVector(tmp, -j / A1.m); B1.v.addScaledVector(tmp, j / B1.m);
        }
        B3.forEach((b) => {
          if (b.still >= 60) return; let touch = false;
          for (let k = 0; k < 5; k++) for (const pt of b.pts) {
            r.copy(pt).applyQuaternion(b.q); const pen = ground - (b.p.y + r.y); if (pen < 0) continue; touch = true;
            vel.copy(b.w).cross(r).add(b.v); const up = vel.y < -0.7 && k === 0 ? -vel.y * 0.16 : 0, want = Math.max(up, Math.min(0.5, Math.max(0, pen - 0.002) * 14)); if (vel.y >= want) continue;
            const jn = (want - vel.y) / ease(b, 0, 1, 0); push(b, 0, jn, 0); vel.copy(b.w).cross(r).add(b.v); const s = Math.hypot(vel.x, vel.z);
            if (s > 1e-5) { const jt = Math.min(0.55 * jn, s / ease(b, vel.x / s, 0, vel.z / s)); push(b, -vel.x / s * jt, 0, -vel.z / s * jt); }
          }
          const air = 1 - (touch ? 2.2 + calmer : 0.25) * DT; b.v.x *= air; b.v.z *= air; b.w.multiplyScalar(1 - (touch ? 3.2 + calmer : 0.3) * DT);
          b.p.addScaledVector(b.v, DT); const wl = b.w.length(); if (wl > 1e-6) b.q.premultiply(dq.setFromAxisAngle(tmp.copy(b.w).divideScalar(wl), wl * DT)).normalize();
          b.still = touch && b.v.length() < 0.05 && wl < 0.12 ? b.still + 1 : 0;
        });
      }
      return B3;
    }

    function frame(now) {
      if (!alive || paused) return;
      raf = requestAnimationFrame(frame);
      if (FO.pose) { if (FO.pose.hide) return; resize(); posed(FO.pose); if (FO.also) FO.also({ T, scene, x: built.bodyX, floor: built.floorY }); renderer.render(scene, camera); return; }
      /* dt is never negative: the first frame's timestamp can precede the moment mount() took its clock (a negative step made the flash grow instead of fade) */
      const dt = clamp((now - clock.last) / 1000, 0, 0.05); clock.last = now; const t = (now - clock.t0) / 1000;
      resize();
      const kk = 1 - Math.exp(-4 * dt); dist += (distT - dist) * kk; cx += (cxT - cx) * kk; camera.position.set(cx, 0, dist);
      /* user spin: inertia, then it drifts back to face you */
      if (!drag) {
        yaw += vYaw * dt; vYaw *= Math.exp(-2.6 * dt); idle += dt;
        if (idle > 1.8 && Math.abs(vYaw) < 0.15) { const target = Math.round(yaw / TAU) * TAU; yaw += (target - yaw) * (1 - Math.exp(-1.6 * dt)); pitch += (0 - pitch) * (1 - Math.exp(-1.6 * dt)); }
      }
      let ry = yaw, rx = pitch, rz = 0, y = 0, s = 1, sy = 1;
      if (!calm) { ry += Math.sin(t * 0.7) * 0.34; rx += Math.sin(t * 0.9 + 1) * 0.045; y += Math.sin(t * 1.4) * 0.035; }
      /* tricks */
      if (trick) {
        const u = (now - trick.t0) / 1000 / trick.dur;
        if (u >= 1) { if (trick.name !== 'hit') burst(10, 1.5, 0); trick = null; }
        else if (trick.name === 'spin') { ry += eOut(u) * TAU; y += 0.32 * Math.sin(Math.PI * Math.pow(u, 0.7)); sy *= 1 - 0.1 * Math.sin(Math.PI * clamp(u * 6, 0, 1)) + 0.07 * Math.sin(Math.PI * clamp((u - 0.8) * 5, 0, 1)); }
        else if (trick.name === 'flip') { rx -= eOut(u) * TAU; y += 0.42 * Math.sin(Math.PI * Math.pow(u, 0.75)); sy *= 1 - 0.1 * Math.sin(Math.PI * clamp(u * 7, 0, 1)); }
        else if (trick.name === 'hop') {
          const k = u * 3, f = k - Math.floor(k), h = 0.36 * (1 - u) * Math.sin(Math.PI * f); y += h; ry += Math.sin(u * TAU * 1.5) * 0.35;
          sy *= 1 - 0.13 * (1 - u) * Math.max(0, 1 - Math.sin(Math.PI * f) * 5); if (f < 0.05 && !trick.landed) { trick.landed = true; burst(8, 1.4, 0); } if (f > 0.5) trick.landed = false;
        } else if (trick.name === 'hit') {
          rz += Math.sin(u * Math.PI * 6) * 0.17 * (1 - u); ry += Math.sin(u * Math.PI * 4) * 0.14 * (1 - u); sy *= 1 - 0.1 * Math.sin(Math.PI * clamp(u * 3.5, 0, 1)) * (1 - u);
        } else if (trick.name === 'intro') {
          ry += (1 - eOut(u)) * TAU * 1.5; s *= Math.max(0.01, eBack(clamp(u * 1.5, 0, 1))); y += 0.2 * Math.sin(Math.PI * clamp(u * 1.3, 0, 1)); rx += (1 - eOut(u)) * 0.5;
        }
      }
      if (popT >= 0) { popT += dt; const u = popT / 0.5; if (u >= 1) popT = -1; else s *= 1 + 0.07 * Math.sin(Math.PI * u) * (1 - u * 0.5); }
      const sx = (1 + (1 - sy) * 0.5) * s; sy *= s;
      rig.rotation.set(rx, ry, rz); rig.scale.set(sx, sy, sx); rig.position.y = y - (1 - sy) * built.halfH;
      sl.v += ((clamp(-Math.tan(rz), -0.5, 0.5) - sl.x) * 130 - sl.v * 7) * dt; sl.x += sl.v * dt; pour(FO.level, sl.x);
      const fade = shattered ? 0.2 : 0.5 * (1 - clamp((y + 0.05) / 0.7, 0, 0.6)) * (trick && trick.name === 'intro' ? clamp((now - trick.t0) / 600, 0, 1) : 1);
      shadow.material.uniforms.uOp.value = fade;
      shadow.scale.x = Math.max(built.width, 1.1) * 1.25 * (1 - clamp(y, 0, 0.6) * 0.3);
      /* the fruit: pops in, bobs, turns; a tap makes it hop. Ice cubes drift round it. */
      if (fr.group) {
        fr.age += dt; const u = clamp(fr.age / FO.fruitPop, 0, 1), sc = eBack(u) * fr.size * fr.k;
        let hy = 0; if (fr.hop >= 0) { fr.hop += dt; const h = fr.hop / 0.7; if (h >= 1) fr.hop = -1; else { hy = 0.45 * Math.sin(Math.PI * h) * (1 - h * 0.4); fr.spin.rotation.y += dt * 9 * (1 - h); } }
        fr.rig.position.set(fr.x, fl + fr.size / 2 + 0.05 + hy + (calm ? 0 : Math.sin(t * 1.7 + 1) * 0.04), fr.z);
        fr.spin.scale.setScalar(Math.max(0.001, sc)); fr.spin.rotation.y += dt * (calm ? 0.25 : 0.9); fr.spin.rotation.x = Math.sin(t * 1.1) * 0.06;
        fr.shadow.position.set(fr.x, fl + 0.002, fr.z); fr.shadow.scale.set(fr.size * 1.15, 1, fr.size * 0.9); fr.shadow.material.uniforms.uOp.value = 0.38 * clamp(1 - hy * 1.4, 0.3, 1) * u * fr.k; fr.rig.visible = fr.k > 0.002;
      }
      if (studio) {
        const goal = ice.on && fr.group ? 1 : 0; ice.k += (goal - ice.k) * (1 - Math.exp(-5 * dt)); ice.group.visible = ice.k > 0.02;
        if (ice.group.visible) ice.cubes.forEach((c, i) => {
          const a = t * (calm ? 0.25 : 0.9) + i * TAU / 3, r = fr.size * 0.78;
          c.position.set(Math.cos(a) * r, Math.sin(t * 1.3 + i * 2) * 0.1 + (i - 1) * 0.12, Math.sin(a) * r);
          c.rotation.set(t * 0.7 + i, t * 0.9 + i * 2, t * 0.5); c.scale.setScalar(fr.size * (0.2 + 0.05 * i) * ice.k);
        });
      }
      if (debris.length) stepDebris(dt);
      /* flash + ring */
      glowPulse = clamp(glowPulse - dt * 2.2, 0, 1); key.intensity = 1.05 + glowPulse * 1.5 * FO.flash;
      if (ringT >= 0) { ringT += dt; const f = ringT / 0.8; if (f >= 1) { ringT = -1; ring.visible = false; } else { const r = (0.5 + eOut(f) * 2.6) * Math.max(built.width, 1) * 0.9; ring.scale.set(r, 1, r); ring.material.opacity = FO.ring * Math.pow(1 - f, 1.5); } }
      /* a slow wisp of vapour from the mouthpiece */
      mistT -= dt;
      if (FO.mist && !calm && !shattered && mistT <= 0) {
        mistT = 0.9 + rng() * 0.7; wp.copy(built.tipTop); holder.localToWorld(wp);
        const c = pal[0];
        mist.add({ x: wp.x, y: wp.y, z: wp.z, vx: (rng() - 0.5) * 0.06, vy: 0.22 + rng() * 0.1, vz: 0, r: lerp(c.r, 0.8, 0.2), g: lerp(c.g, 0.95, 0.2), b: c.b, size: 0.2, grow: 2.6, life: 3.2, drag: 0.995, a0: 0.16 });
      }
      sparks.step(dt); mist.step(dt);
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(frame);

    /* swap in a new vape (new shape, colour, flavour, cracks): rasterise the new faces first, then replace the old model in one go */
    async function update(newOpts) {
      if (!alive || !newOpts) return;
      const tok = ++updTok, m2 = modelOf(newOpts);
      let tf, tb; try { [tf, tb] = await mkTex(newOpts, m2); } catch (e) { return; }
      if (!alive || tok !== updTok) { tf.dispose(); tb.dispose(); return; }
      cfgTex(tf); cfgTex(tb);
      let nb; try { nb = build(T, m2, tf, tb, FO); } catch (e) { if (window.console) console.error('[vape3d]', e && e.stack || e); tf.dispose(); tb.dispose(); return; }
      clearDebris(); clearBreak(); holder.remove(built.model); const old = built, oldTex = [texF, texB]; built = nb; texF = tf; texB = tb; m = m2; curOpts = newOpts; holder.add(built.model);
      try { old.dispose(); oldTex.forEach((x) => x.dispose()); } catch (e) { /* already gone */ }
      pal[3] = new T.Color(B.vapeArt.mix(m.liquid, '#ffffff', 0.35)); place(); popT = FO.pop ? 0 : -1;
      if (fr.group) fr.rig.position.set(fr.x, fr.rig.position.y, fr.z);
    }

    const api = {
      canvas, calm,
      intro() { yaw = 0; start('intro'); },
      tap() { tap(); },
      update, setFruit, shatter,
      hit() { if (!shattered) start('hit'); },
      trick(name) { if (!shattered) { if (name === 'intro') yaw = 0; start(name); } },
      fruitScale(k) { fr.k = clamp(k, 0, 1); },
      lockFit(on) { fitLocked = !!on; },
      fx(p) { Object.assign(FO, p || {}); },
      faceDrawn() { if (ownFace) ownFace.needsUpdate = true; },
      state() { return { dist, cx, distT, cxT, yaw, trick: trick && trick.name, fruit: fr.id, shattered }; },
      cheer() { if (fr.group) { fr.hop = 0; burstAt(fr.rig.position.x, fr.rig.position.y, fr.rig.position.z, 20, 2.2, [fr.color, new T.Color('#FFD166'), new T.Color('#FFFFFF')]); } },
      pause() { if (!alive || paused) return; paused = true; cancelAnimationFrame(raf); raf = 0; },
      resume() { if (!alive || !paused) return; paused = false; clock.last = performance.now(); raf = requestAnimationFrame(frame); },
      destroy() {
        if (!alive) return; alive = false; cancelAnimationFrame(raf); if (ro) ro.disconnect();
        canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up);
        try {
          clearDebris(); clearBreak(); if (fr.group && B.fruit3d) B.fruit3d.dispose(fr.group); fr.shadow.material.dispose(); if (ice.geo) { ice.geo.dispose(); ice.mat.dispose(); }
          built.dispose(); [texF, texB].forEach((x) => x.dispose()); sparks.dispose(); mist.dispose(); shadow.geometry.dispose(); shadow.material.dispose(); ring.geometry.dispose(); ring.material.dispose(); scene.environment && scene.environment.dispose(); pm.dispose(); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss();
        } catch (e) { /* already gone */ }
        canvas.remove();
      },
    };
    return api;
  }

  /* js/fruit3d.js (the 3D fruit beside the vape and the fruit photos on the flavour buttons): fetched once, from this script's own folder with the same version mark */
  let fruitLoad = null;
  function loadFruit() {
    if (B.fruit3d) return Promise.resolve(B.fruit3d);
    if (!fruitLoad) fruitLoad = new Promise((res, rej) => {
      if (!HERE) { rej(new Error('no path')); return; }
      const s = document.createElement('script'); s.src = new URL('../js/fruit3d.js', HERE).href; s.async = true;
      s.onload = () => (B.fruit3d ? res(B.fruit3d) : rej(new Error('fruit3d'))); s.onerror = () => { fruitLoad = null; rej(new Error('load')); };
      document.head.appendChild(s);
    });
    return fruitLoad;
  }

  B.vape3d = { available: canGL, mount, load: loadThree, fruit: loadFruit };
})();
