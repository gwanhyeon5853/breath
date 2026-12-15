/* BREATH — the 3D stage shared by the landing page and the about page.
 *
 * One fixed canvas (three.js r159, vendored in /vendor/three, loaded only when WebGL exists).
 * Sections declare what stands on the stage with  data-stage="actor:side"  (actor: device | ring | wave | stairs | bubbles | none,
 * side: l | r | c). Scrolling cross-fades between the sections' actors; per-section progress drives the animation:
 *   device  data-param="shatter"  the vape character trembles, bursts into pieces and turns into breath bubbles
 *   wave    p                      an "urge" hump travels across a row of bars, peaks and flattens out — urges pass
 *   stairs  data-steps="N"         one more block for each step that is highlighted (data-param="full": all of them, with the flag)
 *   ring    (always)               a ring that breathes in and out
 * Nothing here talks to a server. No WebGL / data-saver → class "no-gl" on <html> and the page shows its flat fallback.
 */
(function () {
  'use strict';
  const B = (window.BREATH = window.BREATH || {});
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, f) => a + (b - a) * f;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const eOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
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
  async function loadThree(base) {
    if (window.THREE && window.THREE.RoundedBoxGeometry && window.THREE.RoomEnvironment) return;
    const warn = console.warn;                                   // three r159's classic build prints a deprecation note on load; it is harmless
    console.warn = function (m) { if (typeof m === 'string' && m.indexOf('build/three') > -1) return; return warn.apply(console, arguments); };
    try {
      if (!window.THREE) await loadScript(base + 'vendor/three/three.min.js');
      if (!window.THREE.RoundedBoxGeometry) await loadScript(base + 'vendor/three/RoundedBoxGeometry.js');
      if (!window.THREE.RoomEnvironment) await loadScript(base + 'vendor/three/RoomEnvironment.js');
    } finally { console.warn = warn; }
  }

  /* ------------------------------------------------------------------ actors */
  function build(T) {
    const M = (color, o) => new T.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.3, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.16, envMapIntensity: 0.9 }, o || {}));
    const RB = (w, h, d, r, s) => new T.RoundedBoxGeometry(w, h, d, s || 5, r);
    const tex = (stops) => {
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
      const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach((s) => r.addColorStop(s[0], s[1]));
      g.fillStyle = r; g.fillRect(0, 0, 256, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    };
    const glowTex = tex([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]);
    const shadowTex = tex([[0, 'rgba(0,0,0,.55)'], [0.55, 'rgba(0,0,0,.18)'], [1, 'rgba(0,0,0,0)']]);
    const glow = (color, size) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity: 0.8, depthWrite: false })); m.scale.set(size, size, 1); m.position.z = -3; m.renderOrder = -2; m.userData.glow = true; return m; };
    const shadow = (w, y) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: shadowTex, color: 0x20241f, transparent: true, opacity: 0.16, depthWrite: false })); m.scale.set(w, w * 0.22, 1); m.position.set(0, y, -0.6); m.renderOrder = -1; return m; };
    const CORAL = 0xFF6A4D, CORAL2 = 0xFF9680, PAPER = 0xFFF6E9, INK = 0x18211D, GREEN = 0x19B374, MINT = 0xA9EBCB;

    /* ---- bubbles: the breath that is left when the vape is gone ---- */
    function makeBubbles(n, spread, seed) {
      const g = new T.Group(); const r = rng(seed); const mat = M(MINT, { transparent: true, opacity: 0.62, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.5, depthWrite: false });
      const geo = new T.SphereGeometry(1, 28, 20); const list = [];
      for (let i = 0; i < n; i++) {
        const m = new T.Mesh(geo, mat); m.renderOrder = 2; g.add(m);
        const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * spread;
        list.push({ m, x: Math.cos(a) * rad, y: (r() - 0.35) * spread * 1.3, z: (r() - 0.5) * spread * 0.8, s: 0.07 + Math.pow(r(), 2) * 0.3, ph: r() * 6.28, sp: 0.5 + r() * 0.8 });
      }
      return { group: g, update(u, t) { list.forEach((b) => { const k = clamp((u - 0.05 * (b.s * 10)) / 0.7, 0, 1); const e = eOut(k); b.m.visible = k > 0.001; b.m.position.set(b.x * e, b.y * e + Math.sin(t * b.sp + b.ph) * 0.1 + (1 - e) * -0.2, b.z * e); b.m.scale.setScalar(b.s * e * (1 + Math.sin(t * 1.3 + b.ph) * 0.05)); }); } };
    }

    /* ---- device: a friendly, brand-less pod vape that is also the "My Vape" character ---- */
    function makeDevice() {
      const g = new T.Group(), pv = new T.Group(); g.add(pv); pv.position.y = -0.55;
      const coral = M(CORAL), coral2 = M(CORAL2), paper = M(PAPER, { roughness: 0.4 }), ink = M(INK, { roughness: 0.4, clearcoat: 0.4 });
      const amber = M(0xFFB648, { emissive: 0xFF9A1F, emissiveIntensity: 0.2 }), led = M(0x8BF5C0, { emissive: GREEN, emissiveIntensity: 0.8 });
      const parts = [];
      const put = (geo, mat, x, y, z, o) => { o = o || {}; const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (o.rz) m.rotation.z = o.rz; if (o.rx) m.rotation.x = o.rx; if (o.sz) m.scale.z = o.sz; pv.add(m); const p = { m, h: m.position.clone(), r: m.rotation.clone(), s: m.scale.clone(), chunk: !!o.chunk, whole: !!o.whole }; parts.push(p); return p; };
      put(RB(1.2, 2.0, 0.72, 0.3, 6), coral, 0, 0, 0, { whole: true });                   // body (one piece at rest)
      [-0.68, 0, 0.68].forEach((y) => put(RB(1.2, 0.7, 0.72, 0.15, 4), coral, 0, y, 0, { chunk: true })); // …three chunks once it cracks
      put(RB(0.92, 0.9, 0.58, 0.22, 5), paper, 0, 1.38, 0);                                // pod
      put(RB(0.52, 0.5, 0.62, 0.12, 4), amber, 0, 1.38, 0);                                // juice window
      put(RB(0.58, 0.36, 0.4, 0.14, 4), ink, 0, 2.05, 0);                                  // mouthpiece
      const eye = new T.SphereGeometry(0.085, 20, 14);
      put(eye, ink, -0.25, 0.3, 0.37, { sz: 0.5 }); put(eye, ink, 0.25, 0.3, 0.37, { sz: 0.5 });
      put(new T.TorusGeometry(0.13, 0.03, 8, 24, Math.PI), ink, 0, 0.14, 0.37, { rz: Math.PI });   // smile
      const cheek = new T.SphereGeometry(0.1, 16, 12);
      put(cheek, coral2, -0.4, 0.13, 0.35, { sz: 0.45 }); put(cheek, coral2, 0.4, 0.13, 0.35, { sz: 0.45 });
      put(new T.CylinderGeometry(0.1, 0.1, 0.05, 28), paper, 0, -0.68, 0.37, { rx: Math.PI / 2 });  // button
      put(new T.SphereGeometry(0.055, 16, 12), led, 0, 0.72, 0.37);                         // LED
      const r = rng(11), debris = [];
      for (let i = 0; i < 18; i++) {
        const m = new T.Mesh(RB(0.14 + r() * 0.2, 0.12 + r() * 0.2, 0.1 + r() * 0.14, 0.04, 2), [coral, coral2, paper, ink, coral][i % 5]); m.scale.setScalar(0); pv.add(m);
        const h = new T.Vector3((r() - 0.5) * 1.0, (r() - 0.5) * 2.2, (r() - 0.5) * 0.5);
        debris.push({ m, h, dir: new T.Vector3(h.x * 1.4 + (r() - 0.5), h.y * 0.8 + (r() - 0.3), 0.05 + r() * 0.5).normalize(), spin: new T.Vector3(r() * 5, r() * 5, r() * 5), d: 1.5 + r() * 2.2 });
      }
      parts.forEach((p) => {
        p.dir = p.h.clone(); if (p.dir.lengthSq() < 0.01) p.dir.set(0, 0.2, 1); p.dir.add(new T.Vector3((r() - 0.5) * 0.6, (r() - 0.3) * 0.6, 0.1 + r() * 0.3)).normalize();
        p.spin = new T.Vector3((r() - 0.5) * 7, (r() - 0.5) * 7, (r() - 0.5) * 7); p.d = 1.3 + r() * 1.7;
      });
      const bub = makeBubbles(30, 1.9, 5); bub.group.position.y = 0.4; g.add(bub.group);
      const gl = glow(0xFFC8AE, 8.5), sh = shadow(2.2, -2.15); g.add(gl, sh);
      return {
        name: 'device', W: 2.3, H: 3.3, k: 0.84, group: g, glow: gl, glowColor: 0xFFC8AE,
        update(e) {
          const s = e.param, t = e.t, sp = e.spread || 1;
          const shake = sstep(0.0, 0.1, s) * (1 - sstep(0.12, 0.16, s)), u = clamp((s - 0.12) / 0.88, 0, 1), burst = s > 0.12;
          pv.rotation.set(Math.sin(t * 0.6) * 0.06, Math.sin(t * 0.45) * 0.42 + (burst ? u * 1.4 : 0), Math.sin(t * 0.7) * 0.03 + Math.sin(t * 38) * 0.05 * shake);
          pv.position.y = -0.55 + Math.sin(t * 1.1) * 0.11 + Math.sin(t * 47) * 0.02 * shake;
          const k = eOut(u);
          parts.forEach((p) => {
            const show = p.whole ? !burst : p.chunk ? burst : true; p.m.visible = show;
            if (burst) { p.m.position.copy(p.h).addScaledVector(p.dir, k * p.d * sp); p.m.position.y += k * (1 - sp) * 1.3; p.m.rotation.set(p.r.x + p.spin.x * k, p.r.y + p.spin.y * k, p.r.z + p.spin.z * k); p.m.scale.copy(p.s).multiplyScalar(1 - sstep(0.62, 0.95, u) * 0.97); }
            else { p.m.position.copy(p.h); p.m.rotation.copy(p.r); p.m.scale.copy(p.s); }
          });
          debris.forEach((d) => { const f = clamp((s - 0.12) / 0.06, 0, 1); d.m.visible = burst; d.m.position.copy(d.h).addScaledVector(d.dir, k * d.d * sp); d.m.position.y += k * (1 - sp) * 1.3; d.m.rotation.set(d.spin.x * k, d.spin.y * k, d.spin.z * k); d.m.scale.setScalar(f * (1 - sstep(0.55, 0.9, u))); });
          bub.group.scale.setScalar(0.45 + 0.55 * sp); bub.update(sstep(0.3, 1, u), t);
          sh.material.opacity = 0.16 * (1 - u * 0.9); sh.position.y = -2.15 + Math.sin(t * 1.1) * -0.06;
        },
      };
    }

    /* ---- wave: urges rise, peak, and pass ---- */
    function makeWave() {
      const g = new T.Group(), N = 25, R = 0.14, SP = 0.34, Y0 = -1.75;
      const m = M(0xFFFFFF, { roughness: 0.28 });
      const cyl = new T.InstancedMesh(new T.CylinderGeometry(R, R, 1, 24, 1, true), m, N), top = new T.InstancedMesh(new T.SphereGeometry(R, 24, 16), m, N), bot = new T.InstancedMesh(new T.SphereGeometry(R, 24, 16), m, N);
      [cyl, top, bot].forEach((x) => { x.frustumCulled = false; g.add(x); });
      const d = new T.Object3D(), cG = new T.Color(GREEN), cC = new T.Color(CORAL), cm = new T.Color(), cMint = new T.Color(0x56D19B);
      const gl = glow(0xBFEBD3, 9), sh = shadow(8, Y0 - 0.3); g.add(gl, sh);
      return {
        name: 'wave', W: (N - 1) * SP + 0.5, H: 4.4, k: 0.8, group: g, glow: gl, glowColor: 0xBFEBD3,
        update(e) {
          const p = e.param, t = e.t;
          const hump = 0.55 + 3.0 * sstep(0.0, 0.3, p) * (1 - sstep(0.62, 0.98, p));       // how tall the urge is right now
          const c = lerp(-3.4, 3.4, sstep(0.0, 1.0, p)), wd = 1.0 + sstep(0.2, 0.9, p) * 0.9;
          for (let i = 0; i < N; i++) {
            const x = (i - (N - 1) / 2) * SP, dx = (x - c) / wd;
            const h = 0.3 + 0.22 * Math.sin(t * 1.2 + i * 0.5) + (hump - 0.55) * Math.exp(-dx * dx * 0.5) + 0.25 * sstep(0.7, 1, p) * 0;
            const k = clamp((h - 0.5) / 2.6, 0, 1);
            d.rotation.set(0, 0, 0); d.scale.set(1, h, 1); d.position.set(x, Y0 + h / 2, 0); d.updateMatrix(); cyl.setMatrixAt(i, d.matrix);
            d.scale.set(1, 1, 1); d.position.set(x, Y0 + h, 0); d.updateMatrix(); top.setMatrixAt(i, d.matrix);
            d.position.set(x, Y0, 0); d.updateMatrix(); bot.setMatrixAt(i, d.matrix);
            cm.copy(cMint).lerp(cG, 0.4).lerp(cC, sstep(0.1, 0.9, k)); cyl.setColorAt(i, cm); top.setColorAt(i, cm); bot.setColorAt(i, cm);
          }
          [cyl, top, bot].forEach((x) => { x.instanceMatrix.needsUpdate = true; x.instanceColor.needsUpdate = true; });
          g.rotation.y = -0.28; g.position.y = 0.1;
        },
      };
    }

    /* ---- stairs: one more day, one more block ---- */
    function makeStairs() {
      const g = new T.Group(), N = 7, blocks = [];
      const c0 = new T.Color(0xB8EDD2), c1 = new T.Color(GREEN), c2 = new T.Color(CORAL);
      for (let i = 0; i < N; i++) {
        const h = 0.7 + i * 0.5, col = i === N - 1 ? c2 : c0.clone().lerp(c1, i / (N - 2));
        const m = new T.Mesh(RB(0.86, h, 0.86, 0.17, 5), M(col.getHex(), { roughness: 0.26 })); m.position.set((i - (N - 1) / 2) * 0.92, -2.1 + h / 2, 0); g.add(m); blocks.push({ m, y: m.position.y, h });
      }
      const flag = new T.Group(); const pole = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.9, 12), M(INK)); pole.position.y = 0.45;
      const cloth = new T.Mesh(RB(0.55, 0.34, 0.05, 0.02, 2), M(CORAL)); cloth.position.set(0.3, 0.73, 0); flag.add(pole, cloth);
      flag.position.set((N - 1) / 2 * 0.92, -2.1 + blocks[N - 1].h, 0); g.add(flag);
      const gl = glow(0xBFEBD3, 9), sh = shadow(6.4, -2.25); g.add(gl, sh);
      return {
        name: 'stairs', W: N * 0.92 + 0.4, H: 4.6, k: 0.84, ox: -0.035, group: g, glow: gl, glowColor: 0xBFEBD3,
        update(e) {
          const k = e.param * N, t = e.t;                                       // param 0..1 → how many blocks are standing
          blocks.forEach((b, i) => { const f = eBack(clamp(k - i, 0, 1)); b.m.visible = f > 0.003; b.m.scale.set(1, Math.max(0.001, f), 1); b.m.position.y = -2.1 + (b.h * Math.max(0.001, f)) / 2 + Math.sin(t * 1.2 + i * 0.6) * 0.03; });
          const ff = eBack(clamp(k - (N - 0.4), 0, 1)); flag.visible = ff > 0.01; flag.scale.setScalar(Math.max(0.001, ff)); flag.position.y = -2.1 + blocks[N - 1].h + 0.02; cloth.rotation.y = Math.sin(t * 2.4) * 0.25;
          g.rotation.y = -0.38 + Math.sin(t * 0.4) * 0.05; g.position.y = 0.55;
        },
      };
    }

    /* ---- ring: breathe in, breathe out ---- */
    function makeRing() {
      const g = new T.Group(), ring = new T.Mesh(new T.TorusGeometry(1.55, 0.46, 48, 140), M(GREEN, { roughness: 0.22, emissive: GREEN, emissiveIntensity: 0.1 }));
      const core = new T.Mesh(new T.SphereGeometry(0.98, 48, 32), M(MINT, { transparent: true, opacity: 0.55, roughness: 0.08, clearcoat: 1, envMapIntensity: 1.4, depthWrite: false })); core.renderOrder = 1;
      g.add(ring, core);
      const beads = []; const r = rng(3);
      for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.SphereGeometry(1, 20, 14), M(i % 3 === 0 ? CORAL : MINT, { roughness: 0.2 })); g.add(m); beads.push({ m, a: (i / 9) * 6.283, rad: 2.5 + r() * 0.5, sp: 0.18 + r() * 0.18, s: 0.1 + r() * 0.14, tilt: (r() - 0.5) * 0.9 }); }
      const gl = glow(0x9FE8C4, 10), sh = shadow(4, -2.5); g.add(gl, sh);
      return {
        name: 'ring', W: 5.8, H: 5.2, group: g, glow: gl, glowColor: 0x9FE8C4,
        update(e) {
          const t = e.t, br = 0.5 + 0.5 * Math.sin(t * 1.05);
          const sc = 0.94 + br * 0.12; ring.scale.setScalar(sc); core.scale.setScalar(0.82 + br * 0.3); core.material.opacity = 0.4 + br * 0.25;
          g.rotation.set(0.35 + Math.sin(t * 0.3) * 0.08, -0.35 + Math.sin(t * 0.25) * 0.2, 0); ring.rotation.z = t * 0.12;
          beads.forEach((b) => { const a = b.a + t * b.sp; b.m.position.set(Math.cos(a) * b.rad * (0.97 + br * 0.05), Math.sin(a * 1.3) * b.rad * 0.4 + b.tilt, Math.sin(a) * b.rad * 0.6); b.m.scale.setScalar(b.s * (0.9 + br * 0.2)); });
        },
      };
    }

    /* ---- bubbles: quiet, private ---- */
    function makeBubbleCloud() {
      const g = new T.Group(), b = makeBubbles(34, 2.7, 9); g.add(b.group);
      const gl = glow(0xCFEFDD, 9); g.add(gl);
      return { name: 'bubbles', W: 5.4, H: 5.4, group: g, glow: gl, glowColor: 0xCFEFDD, update(e) { b.update(1, e.t); b.group.rotation.y = e.t * 0.08; } };
    }

    return { device: makeDevice(), wave: makeWave(), stairs: makeStairs(), ring: makeRing(), bubbles: makeBubbleCloud() };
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
    const api = { destroy() { alive = false; cancelAnimationFrame(raf); listeners.forEach(([t, ev, fn, o]) => t.removeEventListener(ev, fn, o)); if (ro) ro.disconnect(); host.remove(); if (api.renderer) { api.renderer.dispose(); api.renderer.forceContextLoss && api.renderer.forceContextLoss(); } root.classList.remove('has-gl'); }, ready: null };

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

      const actors = build(T); const holders = {}; const st = {};
      Object.keys(actors).forEach((k) => { const h = new T.Group(); h.add(actors[k].group); h.visible = false; scene.add(h); holders[k] = h; st[k] = { vis: 0, x: 0, y: 0, fit: 1, param: 0, side: 1 }; });
      root.classList.add('has-gl');

      let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, innerWidth < 800 ? 1.6 : 2);
      function resize() {
        const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
        if (w === W && Math.abs(h - H) < 4) return; W = w; H = h;
        renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); measure(); need = true;
      }
      let scenes = [], sheets = [], need = true, tNow = 0;
      function measure() {
        const sy = window.scrollY || 0;
        scenes = Array.prototype.map.call(doc.querySelectorAll('[data-stage]'), (el) => {
          const r = el.getBoundingClientRect(); const [a, s] = el.dataset.stage.split(':');
          return { el, actor: a && a !== 'none' ? a : null, side: s || 'r', variant: el.dataset.slot || '', top: r.top + sy, h: r.height, sticky: el.classList.contains('s-sticky'), param: el.dataset.param || '', steps: +el.dataset.steps || 0 };
        });
        sheets = Array.prototype.slice.call(doc.querySelectorAll('.s-sheet'));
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
      const mqShort = window.matchMedia ? matchMedia('(max-width: 900px) and (max-height: 740px)') : { matches: false };
      function slot(side, aspect, variant) {
        const vW = vH * aspect;
        if (mqStack.matches) {                                                    // phones: the actor takes the top of the screen, text sits below
          const sh = mqShort.matches;
          if (variant === 'strip') return sh ? { x: 0, y: vH * 0.345, w: vW * 0.96, h: vH * 0.15 } : { x: 0, y: vH * 0.33, w: vW * 0.96, h: vH * 0.2 };
          return sh ? { x: 0, y: vH * 0.27, w: vW * 0.88, h: vH * 0.31 } : { x: 0, y: vH * 0.205, w: vW * 0.9, h: vH * 0.4 };
        }
        const wide = aspect > 1.9 ? 0.4 : 0.46;
        return { x: side === 'l' ? -vW * 0.26 : side === 'c' ? 0 : vW * 0.26, y: -vH * 0.01, w: vW * (side === 'c' ? 0.8 : wide), h: vH * 0.7 };
      }
      function weights(y, vh) {
        const n = scenes.length, out = new Array(n).fill(0); if (!n) return out;
        scenes.forEach((s) => { s.m = Math.min(s.h * 0.25, vh * 0.2); s.a = s.top + s.m; s.b = s.top + s.h - s.m; });
        if (y <= scenes[0].b) { out[0] = 1; return out; }
        for (let i = 0; i < n - 1; i++) {
          if (y <= scenes[i + 1].a) { const t = sstep(0, 1, (y - scenes[i].b) / Math.max(1, scenes[i + 1].a - scenes[i].b)); out[i] = 1 - t; out[i + 1] = t; return out; }
          if (y <= scenes[i + 1].b) { out[i + 1] = 1; return out; }
        }
        out[n - 1] = 1; return out;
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
        const vh = innerHeight, sy = window.scrollY || 0, cy = sy + vh / 2, aspect = W / H;
        if (covered(vh)) { need = false; return; }
        const wt = weights(cy, vh);
        const tgt = {}; Object.keys(actors).forEach((k) => { tgt[k] = { w: 0, x: 0, y: 0, fit: 0, param: 0 }; });
        scenes.forEach((s, i) => {
          if (!s.actor || !tgt[s.actor] || wt[i] <= 0.0005) return;
          const A = actors[s.actor], sl = slot(s.side, aspect, s.variant), tg = tgt[s.actor], w = wt[i];
          const p = s.sticky ? clamp((sy - s.top) / Math.max(1, s.h - vh), 0, 1) : clamp((cy - s.top) / s.h, 0, 1);
          let param = 0;
          if (s.param === 'shatter') param = sstep(0.22, 0.86, p);
          else if (s.param === 'full') param = 1.2;                                  // stairs: every block and the flag
          else if (s.actor === 'wave') param = sstep(0.12, 0.88, p);
          else if (s.actor === 'stairs') param = s.steps ? Math.min(s.steps, Math.floor(p * s.steps) + 1) / s.steps : sstep(0.15, 0.85, p);
          tg.w += w; tg.x += w * (sl.x + (mqStack.matches ? 0 : (A.ox || 0) * vH * aspect)); tg.y += w * sl.y; tg.fit += w * Math.min(sl.w / A.W, sl.h / A.H) * (A.k || 1); tg.param += w * param;
        });
        const kk = reduced ? 1 : 1 - Math.exp(-dt * 6.5), kv = reduced ? 1 : 1 - Math.exp(-dt * 8);
        ptr.x += (ptr.tx - ptr.x) * (1 - Math.exp(-dt * 4)); ptr.y += (ptr.ty - ptr.y) * (1 - Math.exp(-dt * 4));
        if (!reduced) tNow += dt; const t = reduced ? 1.7 : tNow;
        Object.keys(actors).forEach((k) => {
          const A = actors[k], s = st[k], g = tgt[k], h = holders[k];
          const has = g.w > 0.0005; const vis = Math.min(1, g.w);
          s.vis += (vis - s.vis) * kv;
          if (has) { s.x += (g.x / g.w - s.x) * (s.vis < 0.02 ? 1 : kk); s.y += (g.y / g.w - s.y) * (s.vis < 0.02 ? 1 : kk); s.fit += (g.fit / g.w - s.fit) * (s.vis < 0.02 ? 1 : kk); s.param += (g.param / g.w - s.param) * kk; }
          const vv = sstep(0.32, 1, s.vis);
          h.visible = vv > 0.004; if (!h.visible) return;
          h.position.set(s.x, s.y, 0); h.scale.setScalar(Math.max(0.0001, s.fit * vv));
          h.rotation.set(ptr.y * 0.12, (1 - vv) * 1.2 + ptr.x * 0.28, 0);
          A.update({ t, param: s.param, vis: vv, spread: mqStack.matches ? 0.4 : 1 });
          A.glow.material.opacity = 0.8 * vv;
        });
        renderer.render(scene, camera); need = false;
        // slow device? drop the pixel ratio a little
        acc += dt; frames++; if (frames >= 90) { const avg = acc / frames; if (avg > 0.034 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); W = 0; } acc = 0; frames = 0; }
      }
      resize(); raf = requestAnimationFrame(frame);
    }
  }

  B.stage = { start };
})();
