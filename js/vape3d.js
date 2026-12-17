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
  let loading = null;
  function loadThree() {
    if (window.THREE && window.THREE.RoomEnvironment) return Promise.resolve();
    if (loading) return loading;
    const warn = console.warn;                              // three r159's classic build prints a harmless deprecation note on load
    console.warn = function (m) { if (typeof m === 'string' && m.indexOf('build/three') > -1) return; return warn.apply(console, arguments); };
    loading = (async () => {
      try {
        if (!window.THREE) await loadScript(VENDOR + 'three.min.js');
        if (!window.THREE.RoomEnvironment) await loadScript(VENDOR + 'RoomEnvironment.js');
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
  function build(T, m, texF, texB) {
    const parts = m.parts;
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
      pod: phys({ color: C(B.vapeArt.mix(m.color, '#ffffff', 0.4)), transparent: true, opacity: 0.4, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.8, depthWrite: false, side: T.DoubleSide }),
      liquid: phys({ color: C(m.liquid), roughness: 0.14, metalness: 0, clearcoat: 0.8, emissive: C(m.liquid), emissiveIntensity: 0.2, transparent: true, opacity: 0.84, depthWrite: false }),
      coil: phys({ color: C('#3C4246'), roughness: 0.35, metalness: 0.8 }),
      wick: phys({ color: C('#F3EBDD'), roughness: 0.9 }),
      dark: phys({ color: C('#2C3438'), roughness: 0.3, metalness: 0.3, clearcoat: 0.6 }),
    };
    const decal = (tex, extra) => own(new T.MeshPhysicalMaterial(Object.assign({
      map: tex, transparent: true, alphaTest: 0.02, roughness: 0.5, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.3,   // a big flat face must not mirror the bright room: it would wash every colour out to pastel (a black vape looked grey)
      emissive: new T.Color(0xffffff), emissiveMap: tex, emissiveIntensity: 0.06, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }, extra || {})));
    const frontMat = decal(texF), backMat = decal(texB);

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
      return sh;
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
        const f = new T.ShapeGeometry(outline(p, bs), 10); setUV(f, planar); f.translate(0, 0, D * S / 2 + 0.0008); own(f); grp.add(new T.Mesh(f, o.front));
        const b = new T.ShapeGeometry(outline(p, bs), 10); setUV(b, planar); b.rotateY(Math.PI); b.translate(0, 0, -D * S / 2 - 0.0008); own(b); grp.add(new T.Mesh(b, o.back));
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
      if (o.front) { half(-Math.PI / 2, o.front, 1); half(Math.PI / 2, o.back, 1); } else half(0, material, 2);
      grp.userData.cx = X(cx);
      return grp;
    }

    /* -------- assemble -------- */
    let tipTop = new T.Vector3(0, Y(y0) + 0.05, 0);
    parts.forEach((p) => {
      if (p.k === 'body') {
        if (round) model.add(lathe(p, mat.body, 1, { front: frontMat, back: backMat }));
        else model.add(slab(p, bodyD, mat.body, { gradient: true, front: frontMat, back: backMat }));
      } else if (p.k === 'tip') {
        model.add(lathe(p, mat.tip, 0.82)); tipTop = new T.Vector3(X(p.x + p.w / 2), Y(p.y) + 0.03, 0);
      } else if (p.k === 'cap') model.add(lathe(p, mat.cap, 1));
      else if (p.k === 'ring') model.add(lathe(p, mat.accent, 1));
      else if (p.k === 'btn') model.add(slab(p, 15, mat.accent, { bs: 2.6, bt: 3.5 }));
      else if (p.fill === 'glass' || p.k === 'pod') {
        const isPod = p.k === 'pod', dep = isPod ? bodyD * 0.88 : p.w * 0.96;
        const shell = isPod ? slab(p, dep, mat.pod, { bs: 4, bt: 6 }) : lathe(p, mat.glass, 0.96);
        shell.traverse((o) => { if (o.isMesh) o.renderOrder = 5; });
        // the liquid inside (and the coil it wets), sized from the window of the flat drawing
        const w = m.win;
        if (w && w[0] + 1 >= p.x && w[0] + w[2] <= p.x + p.w + 1 && w[1] + 1 >= p.y && w[1] + w[3] <= p.y + p.h + 1) {
          const lh = Math.max(8, w[3] * (0.34 + 0.62 * m.hp)), lp = { x: w[0] + 1.5, y: w[1] + w[3] - lh, w: w[2] - 3, h: lh, rt: 3, rb: Math.min(w[4] || 6, 9) };
          const liq = isPod ? slab(lp, dep * 0.62, mat.liquid, { bs: 2, bt: 3 }) : lathe(lp, mat.liquid, 0.94);
          liq.traverse((o) => { if (o.isMesh) o.renderOrder = 4; }); model.add(liq);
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
    return { model, floorY, halfH, width: (x1 - x0) * S, height: (y1 - y0) * S, tipTop, dispose() { disposables.forEach((o) => o.dispose && o.dispose()); model.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } };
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
  async function mount(o) {
    if (!canGL() || !o || !o.host || !o.opts) return null;
    const A = B.vapeArt; if (!A || !A.model) return null;
    try { await loadThree(); } catch (e) { return null; }
    const T = window.THREE;
    const m = A.model(o.opts);
    const scale = innerWidth < 800 ? 3 : 4;
    let texF, texB;
    try {
      const [cf, cb] = await Promise.all([
        rasterize(A.svg(Object.assign({}, o.opts, { anim: false, flat3d: true, shadow: false, hit: false })), m.W, m.H, scale),
        rasterize(A.svg(Object.assign({}, o.opts, { anim: false, flat3d: true, shadow: false, hit: false, faceless: true })), m.W, m.H, scale),
      ]);
      texF = new T.CanvasTexture(cf); texB = new T.CanvasTexture(cb);
    } catch (e) { return null; }
    if (o.isAlive && !o.isAlive()) return null;

    const canvas = document.createElement('canvas'); canvas.className = 'spot-3d'; canvas.setAttribute('aria-hidden', 'true');
    let renderer;
    try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
    renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = T.SRGBColorSpace;
    const aniso = renderer.capabilities.getMaxAnisotropy();
    [texF, texB].forEach((t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, aniso); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; });
    let built;
    try { built = build(T, m, texF, texB); } catch (e) { if (window.console) console.error('[vape3d]', e && e.stack || e); renderer.dispose(); return null; }
    const scene = new T.Scene(), pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new T.RoomEnvironment(renderer), 0.04).texture;
    const FOV = 30, camera = new T.PerspectiveCamera(FOV, 1, 0.1, 60);
    scene.add(new T.HemisphereLight(0xffffff, 0xd9cdb8, 0.55));
    const key = new T.DirectionalLight(0xffffff, 1.05); key.position.set(2.4, 3.6, 5); scene.add(key);
    const rim = new T.DirectionalLight(new T.Color(o.tint || '#19B374').lerp(new T.Color(0xffffff), 0.45), 0.9); rim.position.set(-4, 2, -3.5); scene.add(rim);
    const rig = new T.Group(), holder = new T.Group(); holder.add(built.model); rig.add(holder); scene.add(rig);

    /* the soft shadow on the floor, computed in a shader */
    const shadow = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({
      uniforms: { uOp: { value: 0.5 } }, transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'varying vec2 vUv; uniform float uOp; void main(){ float r=length(vUv-0.5)*2.0; float a=pow(1.0-smoothstep(0.0,1.0,r),1.6)*uOp; gl_FragColor=vec4(0.0,0.0,0.0,a); \n#include <colorspace_fragment>\n}',
    }));
    shadow.renderOrder = 0; scene.add(shadow);
    const ring = new T.Mesh(new T.RingGeometry(0.92, 1, 72).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(o.tint || '#19B374').lerp(new T.Color(0xffffff), 0.5), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
    ring.visible = false; scene.add(ring);
    const sparks = particles(T, 220, true, true), mist = particles(T, 40, false, true); scene.add(mist.pts); scene.add(sparks.pts);

    /* camera: fit the whole model in the middle ~72% of the canvas height */
    const tanH = Math.tan(FOV * Math.PI / 360), dist = (built.height / 0.7) / (2 * tanH) + built.width * 0.25;
    camera.position.set(0, 0, dist); camera.lookAt(0, 0, 0);
    const fl = built.floorY - 0.02; shadow.position.y = fl; shadow.scale.set(Math.max(built.width, 1.1) * 1.25, 1, Math.max(built.width, 1.1) * 0.9); ring.position.y = fl + 0.01;
    const pal = ['#FFFFFF', '#FFD166', o.tint || '#19B374', B.vapeArt.mix(m.liquid, '#ffffff', 0.35), '#FF6A4D'].map((h) => new T.Color(h));

    let W = 0, Hh = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, innerWidth < 800 ? 1.6 : 2);
    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (w === W && h === Hh)) return; W = w; Hh = h;
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      const u = renderer.domElement.height / (2 * tanH); sparks.mt.uniforms.uScale.value = u; mist.mt.uniforms.uScale.value = u;
    }
    o.host.appendChild(canvas); resize();
    const ro = window.ResizeObserver ? new ResizeObserver(resize) : null; if (ro) ro.observe(canvas);

    /* ---------- life ---------- */
    const calm = !!o.calm, clock = { t0: performance.now(), last: performance.now() };
    let alive = true, raf = 0, yaw = 0, pitch = 0, vYaw = 0, idle = 99, drag = null, trick = null, glowPulse = 0, ringT = -1, mistT = 0, tapKey = 0;
    const rng = (() => { let a = 12345; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
    const wp = new T.Vector3();
    function burst(n, power, y) {
      for (let i = 0; i < n; i++) {
        const a = rng() * TAU, up = (rng() - 0.3) * power, sp = (0.5 + rng()) * power, c = pal[(rng() * pal.length) | 0];
        sparks.add({ x: Math.cos(a) * 0.2, y: y + (rng() - 0.5) * 0.3, z: Math.sin(a) * 0.2, vx: Math.cos(a) * sp, vy: up + 0.8, vz: Math.sin(a) * sp, r: c.r, g: c.g, b: c.b, size: 0.09 + rng() * 0.12, life: 0.7 + rng() * 0.7, drag: 0.965, grav: 1.6, a0: 1 });
      }
    }
    function shock() { ringT = 0; ring.visible = true; glowPulse = 1; if (o.onPulse) o.onPulse(); }
    function start(name) {
      if (calm) { burst(14, 1.6, 0); shock(); return; }
      trick = { name, t0: clock.last, dur: name === 'hop' ? 1.15 : name === 'intro' ? 1.5 : 1.05, landed: false };
      burst(name === 'intro' ? 46 : 26, name === 'intro' ? 3.4 : 2.6, 0.2); shock();
    }
    const tricks = ['spin', 'flip', 'hop'];
    function tap() { if (trick && trick.name !== 'intro' && clock.last - trick.t0 < 600) return; start(tricks[tapKey++ % tricks.length]); if (o.onTap) o.onTap(); }

    /* pointer: drag spins it in any direction, a tap on it does a trick, a tap beside it asks the view to close */
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    const hits = (e) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.intersectObject(built.model, true).length > 0; };
    const down = (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0 }; vYaw = 0; idle = 0; try { canvas.setPointerCapture(e.pointerId); } catch (er) { /* noop */ } };
    const move = (e) => {
      if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); idle = 0;
      yaw += dx * 0.0115; pitch = clamp(pitch + dy * 0.006, -0.7, 0.7); vYaw = dx * 0.0115 * 60 * 0.5 + vYaw * 0.5;
    };
    const up = (e) => {
      if (!drag) return; const d = drag; drag = null; idle = 0;
      if (d.moved < 8 && performance.now() - d.t < 450) { if (hits(e)) tap(); else if (o.onMiss) o.onMiss(); vYaw = 0; }
    };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { drag = null; });

    const Q = { x: 0, y: 0, z: 0 };
    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      /* dt is never negative: the first frame's timestamp can precede the moment mount() took its clock (a negative step made the flash grow instead of fade) */
      const dt = clamp((now - clock.last) / 1000, 0, 0.05); clock.last = now; const t = (now - clock.t0) / 1000;
      resize();
      /* user spin: inertia, then it drifts back to face you */
      if (!drag) {
        yaw += vYaw * dt; vYaw *= Math.exp(-2.6 * dt); idle += dt;
        if (idle > 1.8 && Math.abs(vYaw) < 0.15) { const target = Math.round(yaw / TAU) * TAU; yaw += (target - yaw) * (1 - Math.exp(-1.6 * dt)); pitch += (0 - pitch) * (1 - Math.exp(-1.6 * dt)); }
      }
      let ry = yaw, rx = pitch, y = 0, s = 1, sy = 1;
      if (!calm) { ry += Math.sin(t * 0.7) * 0.34; rx += Math.sin(t * 0.9 + 1) * 0.045; y += Math.sin(t * 1.4) * 0.035; }
      /* tricks */
      if (trick) {
        const u = (now - trick.t0) / 1000 / trick.dur;
        if (u >= 1) { burst(10, 1.5, 0); trick = null; }
        else if (trick.name === 'spin') { ry += eOut(u) * TAU; y += 0.32 * Math.sin(Math.PI * Math.pow(u, 0.7)); sy *= 1 - 0.1 * Math.sin(Math.PI * clamp(u * 6, 0, 1)) + 0.07 * Math.sin(Math.PI * clamp((u - 0.8) * 5, 0, 1)); }
        else if (trick.name === 'flip') { rx -= eOut(u) * TAU; y += 0.42 * Math.sin(Math.PI * Math.pow(u, 0.75)); sy *= 1 - 0.1 * Math.sin(Math.PI * clamp(u * 7, 0, 1)); }
        else if (trick.name === 'hop') {
          const k = u * 3, f = k - Math.floor(k), h = 0.36 * (1 - u) * Math.sin(Math.PI * f); y += h; ry += Math.sin(u * TAU * 1.5) * 0.35;
          sy *= 1 - 0.13 * (1 - u) * Math.max(0, 1 - Math.sin(Math.PI * f) * 5); if (f < 0.05 && !trick.landed) { trick.landed = true; burst(8, 1.4, 0); } if (f > 0.5) trick.landed = false;
        } else if (trick.name === 'intro') {
          ry += (1 - eOut(u)) * TAU * 1.5; s *= Math.max(0.01, eBack(clamp(u * 1.5, 0, 1))); y += 0.2 * Math.sin(Math.PI * clamp(u * 1.3, 0, 1)); rx += (1 - eOut(u)) * 0.5;
        }
      }
      const sx = (1 + (1 - sy) * 0.5) * s; sy *= s;
      rig.rotation.set(rx, ry, 0); rig.scale.set(sx, sy, sx); rig.position.y = y - (1 - sy) * built.halfH;
      shadow.material.uniforms.uOp.value = 0.5 * (1 - clamp((y + 0.05) / 0.7, 0, 0.6)) * (trick && trick.name === 'intro' ? clamp((now - trick.t0) / 600, 0, 1) : 1);
      shadow.scale.x = Math.max(built.width, 1.1) * 1.25 * (1 - clamp(y, 0, 0.6) * 0.3);
      /* flash + ring */
      glowPulse = clamp(glowPulse - dt * 2.2, 0, 1); key.intensity = 1.05 + glowPulse * 1.5;
      if (ringT >= 0) { ringT += dt; const f = ringT / 0.8; if (f >= 1) { ringT = -1; ring.visible = false; } else { const r = (0.5 + eOut(f) * 2.6) * Math.max(built.width, 1) * 0.9; ring.scale.set(r, 1, r); ring.material.opacity = 0.75 * Math.pow(1 - f, 1.5); } }
      /* a slow wisp of vapour from the mouthpiece */
      mistT -= dt;
      if (!calm && mistT <= 0) {
        mistT = 0.9 + rng() * 0.7; wp.copy(built.tipTop); holder.localToWorld(wp);
        const c = pal[0];
        mist.add({ x: wp.x, y: wp.y, z: wp.z, vx: (rng() - 0.5) * 0.06, vy: 0.22 + rng() * 0.1, vz: 0, r: lerp(c.r, 0.8, 0.2), g: lerp(c.g, 0.95, 0.2), b: c.b, size: 0.2, grow: 2.6, life: 3.2, drag: 0.995, a0: 0.16 });
      }
      sparks.step(dt); mist.step(dt);
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(frame);

    const api = {
      canvas, calm,
      intro() { yaw = 0; start('intro'); },
      tap() { tap(); },
      destroy() {
        if (!alive) return; alive = false; cancelAnimationFrame(raf); if (ro) ro.disconnect();
        canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up);
        try { built.dispose(); [texF, texB].forEach((x) => x.dispose()); sparks.dispose(); mist.dispose(); shadow.geometry.dispose(); shadow.material.dispose(); ring.geometry.dispose(); ring.material.dispose(); scene.environment && scene.environment.dispose(); pm.dispose(); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); } catch (e) { /* already gone */ }
        canvas.remove();
      },
    };
    return api;
  }

  B.vape3d = { available: canGL, mount };
})();
