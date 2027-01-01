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
      const hasEx = !!pt.ex, u1 = hasEx ? 1 - sstep(0.58, 1, a) : 0, u2 = 1 - sstep(0, hasEx ? 0.58 : 1, a);
      const s = Math.max(1e-4, sstep(0, 0.36, a)) * (1 + 0.05 * Math.sin(Math.PI * sstep(0.72, 1, a)));
      m.position.copy(pt.hp); if (hasEx) m.position.addScaledVector(pt.ex, u1); m.position.addScaledVector(pt.sc, u2 * u2 * (3 - 2 * u2));
      Qa.copy(IDQ).slerp(pt.tq, u2); m.quaternion.copy(Qa).multiply(pt.hq);
      m.scale.copy(pt.hs).multiplyScalar(s);
    }
    /* a = how built the part is, from where the scene is in its change (st: mode 0 stays · 1 leaves · 2 arrives, u 0..1, flat = reduced motion) */
    const amtOf = (st, d) => st.mode === 0 ? 1 : st.flat ? (st.mode === 1 ? 1 - st.u : st.u) : st.mode === 1 ? 1 - clamp((st.u - 0.4 * d) / 0.6, 0, 1) : clamp((st.u - 0.4 * (1 - d)) / 0.6, 0, 1);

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
    Object.keys(actors).forEach((k) => { if (typeof actors[k].fill !== 'function') { group.remove(actors[k].root); delete actors[k]; } });

    const glow = new T.Mesh(new T.PlaneGeometry(1, 1), soft(0xffffff, 1, 1.6, 0.8)); glow.position.z = -3; glow.renderOrder = -2;
    const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), soft(0x20241f, 0.55, 1.3, 0.16)); shadow.position.z = -0.6; shadow.renderOrder = -1;
    group.add(glow, shadow);

    /* e: { t, na, nb, pa, pb, b, hideA, hideB, reduced } — shape A, shape B, how far along (0..1); hide = that end is "no shape" */
    function update(e) {
      const t = e.t, bb = e.b, flat = !!e.reduced, A = actors[e.na], Bq = actors[e.nb];
      const leave = e.hideA ? null : e.na, arrive = e.hideB ? null : e.nb, sm = sstep(0.3, 0.7, bb);
      if (leave && e.sa) A.side = e.sa; if (arrive && e.sb) Bq.side = e.sb;                      // which side of the page each shape stands on (a shape may turn toward the middle)
      const S = {};
      const en = e.entry == null ? 1 : e.entry;
      if (leave && leave === arrive) S[leave] = en < 1 ? { mode: 2, u: en, p: lerp(e.pa, e.pb, bb), flat } : { mode: 0, u: 0, p: lerp(e.pa, e.pb, bb), flat };
      else {
        if (leave) S[leave] = { mode: 1, u: flat ? sm : clamp(bb / 0.62, 0, 1), p: e.pa, flat };
        if (arrive) S[arrive] = { mode: 2, u: flat ? sm : clamp((bb - 0.38) / 0.62, 0, 1), p: e.pb, flat };
      }
      Object.keys(actors).forEach((k) => {
        const a = actors[k], s = S[k]; a.root.visible = !!s; if (!s) return;
        a.fill(s.p, t);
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

  B.stage = { start };
})();
