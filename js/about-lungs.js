/* BREATH — intro page (about/): two pairs of 3D lungs, before and after, split by a divider you drag.
 *
 * No words on purpose: the picture says it. Left of the divider: healthy lungs (pink, smooth and glossy, breathing deeply, smiling).
 * Right of it: a vaper's lungs (grey-brown, lumpy, with dark spots, breathing short and shallow, tired). Both pairs stand in exactly
 * the same place and the divider only decides which one each side of the screen shows (two renders with a scissor), so dragging it
 * wipes one into the other.
 * The look is the page's own 3D stage (js/stage.js): the same light and environment, the same glossy material, the same soft glow behind
 * and soft shadow under (computed in the shader), and the same way of building itself from drifting pieces as it scrolls in and taking
 * itself apart as it scrolls out. It is its own small canvas inside an opaque sheet (the page's stage is covered and pauses meanwhile),
 * drawn only while the section is near the screen. three.js is the copy the stage already loaded for the page.
 * Drag anywhere on it sideways (a finger moving up or down still scrolls the page), tap or click a spot, or focus the handle and use the
 * arrow keys. The first time it is seen it sweeps once by itself, to show that it moves. Reduced motion: no floating, breathing or sweep.
 * No WebGL → the section is left out (css/about.css).
 */
(function () {
  'use strict';
  const sec = document.getElementById('lungs'); if (!sec) return;
  const host = sec.querySelector('.lg-view'), line = sec.querySelector('.lg-div'), knob = sec.querySelector('.lg-knob');
  if (!host || !line || !knob) return;
  const root = document.documentElement, reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, f) => a + (b - a) * f;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const TAU = Math.PI * 2;

  /* ------------------------------------------------------------------ the divider */
  let split = 0.5, touched = false, need = true, sweepT = -1;
  function setSplit(x, byHand) {
    const m = 30 / Math.max(120, sec.clientWidth || innerWidth);                // the handle always stays whole on the screen
    split = clamp(x, m, 1 - m);
    if (byHand) { touched = true; sweepT = -1; }
    line.style.setProperty('--x', split.toFixed(4)); knob.setAttribute('aria-valuenow', String(Math.round(split * 100))); need = true;
  }
  let drag = null;
  const xOf = (e) => { const r = sec.getBoundingClientRect(); return (e.clientX - r.left) / Math.max(1, r.width); };
  const grab = (e) => { drag.on = true; try { sec.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } sec.classList.add('drag'); };
  sec.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, moved: false };
    if (e.pointerType === 'mouse' || e.target === knob) { grab(e); setSplit(xOf(e), true); if (e.pointerType === 'mouse') e.preventDefault(); }
  });
  sec.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) drag.moved = true;
    if (!drag.on) { if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) grab(e); else return; }   // a finger: sideways drags the divider, up and down still scrolls
    setSplit(xOf(e), true);
  });
  const stop = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    if (e && e.type === 'pointerup' && !drag.on && !drag.moved) setSplit(xOf(e), true);      // a tap: the divider jumps there
    drag = null; sec.classList.remove('drag');
  };
  sec.addEventListener('pointerup', stop); sec.addEventListener('pointercancel', () => { drag = null; sec.classList.remove('drag'); });
  sec.addEventListener('lostpointercapture', () => { if (drag && drag.on) { drag = null; sec.classList.remove('drag'); } });
  knob.addEventListener('keydown', (e) => {
    const k = e.key, st = e.shiftKey ? 0.1 : 0.04;
    if (k === 'ArrowLeft' || k === 'ArrowDown') setSplit(split - st, true);
    else if (k === 'ArrowRight' || k === 'ArrowUp') setSplit(split + st, true);
    else if (k === 'Home') setSplit(0, true);
    else if (k === 'End') setSplit(1, true);
    else return;
    e.preventDefault();
  });

  /* ------------------------------------------------------------------ start when it comes near, with the stage's three.js */
  function three() {
    if (window.THREE && window.THREE.RoomEnvironment) return Promise.resolve(window.THREE);
    return new Promise((res, rej) => {                                       // the page's 3D stage is already loading it for the whole page
      let n = 0;
      const iv = setInterval(() => {
        if (window.THREE && window.THREE.RoomEnvironment) { clearInterval(iv); res(window.THREE); }
        else if (root.classList.contains('no-gl') || ++n > 300) { clearInterval(iv); rej(new Error('no 3D')); }
      }, 100);
    });
  }
  let started = false, near = false, wake = () => {};
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
    es.forEach((en) => {
      near = en.isIntersecting;
      if (near && !started) { started = true; three().then(init).catch(() => sec.classList.add('lg-off')); }
      if (near) wake();
    });
  }, { rootMargin: '50% 0px' }) : null;
  if (io) io.observe(sec); else { started = true; near = true; three().then(init).catch(() => sec.classList.add('lg-off')); }

  /* ------------------------------------------------------------------ shapes */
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

  /* ------------------------------------------------------------------ the scene */
  function init(T) {
    if (!T) return;
    const W0 = host.clientWidth, H0 = host.clientHeight; if (!W0 || !H0) { /* laid out later */ }
    const canvas = document.createElement('canvas'); host.appendChild(canvas);
    let renderer;
    try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
    catch (e) { canvas.remove(); sec.classList.add('lg-off'); return; }
    renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = T.SRGBColorSpace;
    const scene = new T.Scene(), pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new T.RoomEnvironment(renderer), 0.04).texture;
    const FOV = 28, CAMZ = 13, camera = new T.PerspectiveCamera(FOV, 1, 0.1, 100); camera.position.set(0, 0, CAMZ);
    scene.add(new T.HemisphereLight(0xffffff, 0xe9dcc8, 0.55));
    const key = new T.DirectionalLight(0xffffff, 1.0); key.position.set(3, 5, 6); scene.add(key);
    const rim = new T.DirectionalLight(0xBFF3DA, 0.7); rim.position.set(-5, 2.5, -4); scene.add(rim);
    const vH = 2 * CAMZ * Math.tan((FOV / 2) * Math.PI / 180);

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

    const stage = new T.Group(); scene.add(stage);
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

    try { const pre = renderer.compileAsync ? renderer.compileAsync(scene, camera) : null; if (pre && pre.catch) pre.catch(() => {}); } catch (e) { /* the first frame compiles them */ }

    /* ---- size, place, draw ---- */
    let W = 0, H = 0, fit = 1, dy = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    function resize() {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h || (w === W && h === H)) return;
      W = w; H = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      const hh = parseFloat(getComputedStyle(sec).getPropertyValue('--hh')) || 64, usable = (h - hh) / h, vW = vH * camera.aspect;
      fit = Math.min(0.74 * vH * usable / 4.3, 0.94 * vW / 4.1);                 // the lungs are about 4.1 wide and 4.3 tall (with room to breathe)
      dy = -(hh / 2) / h * vH;                                                    // centred in the part of the screen below the page header
      need = true;
    }
    const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    if (!reduced) window.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; ptr.tx = (e.clientX / innerWidth - 0.5) * 2; ptr.ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(() => { need = true; }).observe(host);

    let raf = 0, last = performance.now(), t = 0, A = 0, shownOnce = false;
    function frame(now) {
      raf = 0;
      if (!near || document.hidden) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
      resize(); if (!W || !H) return;
      const r = sec.getBoundingClientRect(), vh = innerHeight || 800;
      /* how built it is: it builds itself while the section comes up, and comes apart while it leaves */
      const want = Math.min(sstep(0.92, 0.28, r.top / vh), sstep(0.1, 0.58, r.bottom / vh));
      const A0 = A; A = reduced ? (want > 0.5 ? 1 : 0) : A + (want - A) * (1 - Math.exp(-dt * 7)); if (Math.abs(want - A) < 0.001) A = want;
      if (!reduced) t += dt;
      if (A > 0.97 && !shownOnce) { shownOnce = true; if (!touched && !reduced) sweepT = 0; }
      if (sweepT >= 0) {                                                          // the first look: it sweeps right, left and back by itself
        sweepT += dt; const u = clamp(sweepT / 2.6, 0, 1), e = u * u * (3 - 2 * u);
        setSplit(0.5 + 0.17 * Math.sin(TAU * e) * (1 - 0.3 * e), false); if (u >= 1) { sweepT = -1; setSplit(0.5, false); }
      }
      sec.style.setProperty('--a', A.toFixed(3));
      if (reduced && !need && A === A0) return;

      parts.forEach((pt) => pose(pt, clamp((A - 0.4 * (1 - pt.d)) / 0.6, 0, 1)));
      /* breathing: the healthy pair slow and deep, the other one short and shallow */
      const bOk = reduced ? 0.5 : 0.5 - 0.5 * Math.cos(t * TAU / 4.4), bSick = reduced ? 0.5 : 0.5 - 0.5 * Math.cos(t * TAU / 2.3);
      healthy.lobes.forEach((lg) => lg.scale.set(1 + 0.05 * bOk, 1 + 0.028 * bOk, 1 + 0.05 * bOk));
      sick.lobes.forEach((lg) => lg.scale.set(1 + 0.014 * bSick, 1 + 0.008 * bSick, 1 + 0.014 * bSick));
      ptr.x += (ptr.tx - ptr.x) * (1 - Math.exp(-dt * 4)); ptr.y += (ptr.ty - ptr.y) * (1 - Math.exp(-dt * 4));
      EU.set(0.06 + Math.sin(t * 0.5) * 0.03 + ptr.y * 0.12, Math.sin(t * 0.33) * 0.2 + ptr.x * 0.28, 0); stage.rotation.copy(EU);
      stage.position.set(0, dy + Math.sin(t * 1.1) * 0.06 * fit, 0); stage.scale.setScalar(fit);
      const vis = sstep(0, 0.7, A); shadow.material.uniforms.uOpacity.value = 0.16 * vis;

      /* two renders: the healthy pair left of the divider, the other pair right of it */
      const sx = Math.round(split * W);
      renderer.setScissorTest(true);
      healthy.g.visible = true; sick.g.visible = false; glow.material.uniforms.uColor.value.copy(GLOW_OK); glow.material.uniforms.uOpacity.value = 0.4 * vis;
      renderer.setScissor(0, 0, sx, H); renderer.setViewport(0, 0, W, H); renderer.render(scene, camera);
      healthy.g.visible = false; sick.g.visible = true; glow.material.uniforms.uColor.value.copy(GLOW_SICK); glow.material.uniforms.uOpacity.value = 0.34 * vis;
      renderer.setScissor(sx, 0, W - sx, H); renderer.render(scene, camera);
      renderer.setScissorTest(false);
      need = false;
    }
    wake = () => { if (!raf && near && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    document.addEventListener('visibilitychange', wake);
    sec.classList.add('lg-on');
    wake();
  }
})();
