/* BREATH — the 3D stage shared by the landing page and the about page.
 *
 * One fixed canvas (three.js r159, vendored in /vendor/three, loaded only when WebGL exists) and ONE pool of 72 soft cubes.
 * While you scroll, the very same cubes are taken apart and put together again — a little vape character → a wave of urges
 * → a staircase of days → a ring of breath → a cloud of calm — and at the very end the ring melts into one smooth object.
 * Sections declare what the cubes build with  data-stage="shape:side"
 *   shape: device | wave | stairs | ring | drift | none     ("bubbles" is an alias of drift; none = the cubes step aside)
 *   side:  l | r | c                                         which side of the screen the shape stands on (phones: always the top)
 * and the section's scroll progress drives the shape:
 *   wave    (automatic)         an "urge" hump travels across the columns, peaks and flattens out — urges pass
 *   stairs  data-steps="N"      one more step for each highlighted step  (data-param="full": every step and the flag)
 *   ring    data-param="fuse"   the cubes close ranks and melt into ONE ring with a breathing core (driven by how near the page end is)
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

  /* ------------------------------------------------------------------ the cubes */
  const N = 72;                         // cubes in the pool
  const E = 0.40, P = 0.44;             // cube edge and grid pitch (world units; the stage scales the whole field to fit its slot)
  const ST = 13;                        // floats per cube in a layout buffer:  x y z · sx sy sz · qx qy qz qw · r g b
  const TAU = Math.PI * 2;
  const HEX = { coral: 0xFF6A4D, coral2: 0xFF9680, paper: 0xFFF6E9, ink: 0x18211D, green: 0x19B374, mint: 0xA9EBCB, mint2: 0xC9F1DE, mint3: 0x56D19B, amber: 0xFFB648 };

  function build(T) {
    const M = (color, o) => new T.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.3, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.16, envMapIntensity: 0.9 }, o || {}));
    const tex = (stops) => {
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
      const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach((s) => r.addColorStop(s[0], s[1]));
      g.fillStyle = r; g.fillRect(0, 0, 256, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    };
    const glowTex = tex([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]);
    const shadowTex = tex([[0, 'rgba(0,0,0,.55)'], [0.55, 'rgba(0,0,0,.18)'], [1, 'rgba(0,0,0,0)']]);
    const col = {}; Object.keys(HEX).forEach((k) => { col[k] = new T.Color(HEX[k]); });
    const IDQ = new T.Quaternion(), Qp = new T.Quaternion(), Qa = new T.Quaternion(), Qb = new T.Quaternion(), Qc = new T.Quaternion();
    const EU = new T.Euler(), V = new T.Vector3(), Vs = new T.Vector3(), Vt = new T.Vector3(), C = new T.Color(), Mx = new T.Matrix4(), ZAX = new T.Vector3(0, 0, 1);
    const ringPose = new T.Quaternion(); let ringSc = 1, ringBr = 0.5;

    const put = (buf, i, x, y, z, sx, sy, sz, q, c) => {
      const o = i * ST;
      buf[o] = x; buf[o + 1] = y; buf[o + 2] = z; buf[o + 3] = sx; buf[o + 4] = sy; buf[o + 5] = sz;
      buf[o + 6] = q.x; buf[o + 7] = q.y; buf[o + 8] = q.z; buf[o + 9] = q.w; buf[o + 10] = c.r; buf[o + 11] = c.g; buf[o + 12] = c.b;
    };
    const home = (buf, i) => put(buf, i, 0, 0, 0, 0, 0, 0, IDQ, col.mint);       // a cube this shape does not need waits, invisible, in the middle

    const L = {};

    /* ---- device: a friendly, brand-less pod vape — also the "My Vape" character ---- */
    const dev = [];
    for (let row = 0; row < 7; row++) for (let gx = -2; gx <= 2; gx++) dev.push({ gx, row, c: 'coral', sx: 1.06, sy: 1.06, sz: 1.7 });
    const cell = (gx, row) => dev.find((q) => q.gx === gx && q.row === row);
    [[-1, 5], [1, 5]].forEach((a) => { const q = cell(a[0], a[1]); q.c = 'ink'; q.eye = true; });         // eyes
    [[-1, 3], [0, 2], [1, 3]].forEach((a) => { cell(a[0], a[1]).c = 'ink'; });                            // smile
    [[-2, 4], [2, 4]].forEach((a) => { cell(a[0], a[1]).c = 'coral2'; });                                 // cheeks
    cell(0, 0).c = 'paper'; cell(0, 6).c = 'mint';                                                         // button and LED
    [-1, 0, 1].forEach((gx) => dev.push({ gx, row: 7, c: 'paper', sx: 1, sy: 1, sz: 1.45 }));            // collar
    [8, 9].forEach((row) => [-1, 0, 1].forEach((gx) => dev.push({ gx, row, c: gx === 0 ? 'amber' : 'paper', sx: 1, sy: 1, sz: 1.3 })));   // pod + juice window
    dev.push({ gx: 0, row: 10, c: 'ink', sx: 0.92, sy: 0.92, sz: 1.15 });                                 // mouthpiece
    dev.sort((a, b) => a.row - b.row || a.gx - b.gx);                                                       // rank = bottom → top, so cubes keep their height order when they regroup
    L.device = {
      W: 2.7, H: 5.3, k: 1, km: 0.9, sh: 1, gy: -2.8, gw: 2.6, gc: 0xFFC8AE, gs: 8.5,
      fill(buf, p, t) {
        EU.set(Math.sin(t * 0.6) * 0.06, Math.sin(t * 0.45) * 0.42, Math.sin(t * 0.7) * 0.03); Qp.setFromEuler(EU);
        const bob = Math.sin(t * 1.1) * 0.09, blink = (t % 4.3) < 0.14 ? 0.12 : 1;
        for (let i = 0; i < N; i++) {
          const c = dev[i]; if (!c) { home(buf, i); continue; }
          V.set(c.gx * P, (c.row - 5) * P + bob, 0).applyQuaternion(Qp);
          put(buf, i, V.x, V.y, V.z, E * c.sx, E * c.sy * (c.eye ? blink : 1), E * c.sz, Qp, col[c.c]);
        }
      },
    };

    /* ---- wave: urges rise, peak, and pass ---- */
    const WC = 12, WR = 6, WPX = 0.5;
    L.wave = {
      W: 6.2, H: 3.2, k: 0.9, ox: -0.03, sh: 1, gy: -1.8, gw: 6.6, gc: 0xBFEBD3, gs: 9.5,
      fill(buf, p, t) {
        EU.set(0, -0.28, 0); Qp.setFromEuler(EU);
        const hump = 3.6 * sstep(0, 0.3, p) * (1 - sstep(0.62, 0.98, p)), cx = lerp(-3.4, 3.4, p), wd = 1.0 + sstep(0.2, 0.9, p) * 0.9, y0 = -1.5;
        for (let j = 0; j < WC; j++) {
          const x = (j - (WC - 1) / 2) * WPX, dx = (x - cx) / wd;
          const h = 1.5 + 0.4 * Math.sin(t * 1.2 + j * 0.55) + hump * Math.exp(-dx * dx * 0.5), urge = clamp((h - 2.1) / 3.2, 0, 1);
          for (let k = 0; k < WR; k++) {
            const i = k * WC + j, f = clamp(h - k, 0, 1), r = k / (WR - 1);
            C.copy(col.mint3).lerp(col.green, 0.25 + 0.55 * r).lerp(col.coral, urge * (0.2 + 0.8 * r));
            V.set(x, y0 + k * P + (E * f) / 2, 0).applyQuaternion(Qp);
            put(buf, i, V.x, V.y, V.z, E * Math.min(1, f * 18), E * f, E * 1.3 * Math.min(1, f * 18), Qp, C);
          }
        }
      },
    };

    /* ---- stairs: one more day, one more step ---- */
    const SN = 7, stp = [];
    for (let r = 0; r < SN; r++) for (let s = r; s < SN; s++) stp.push({ s, r });                            // 28 cubes, row by row
    L.stairs = {
      W: 4.1, H: 4.9, k: 0.86, km: 1, ox: -0.035, sh: 1, gy: -2.45, gw: 4.4, gc: 0xBFEBD3, gs: 9,
      fill(buf, p, t) {
        EU.set(0, -0.38 + Math.sin(t * 0.4) * 0.05, 0); Qp.setFromEuler(EU);
        const k = p * SN, x0 = -0.34, y0 = -2.2, ff = eBack(clamp((k - 6.55) / 0.5, 0, 1));
        for (let i = 0; i < N; i++) {
          if (i < stp.length) {
            const q = stp[i], f = Math.max(0.17, eBack(clamp((k - q.s) * 1.6 - q.r * 0.2, 0, 1)));
            if (q.s === SN - 1) C.copy(col.coral2).lerp(col.coral, q.r / 6); else C.copy(col.mint2).lerp(col.green, q.s / 5);
            V.set((q.s - 3) * P + x0, y0 + (q.r + 0.5) * P + Math.sin(t * 1.2 + q.s * 0.6) * 0.012, 0).applyQuaternion(Qp);
            put(buf, i, V.x, V.y, V.z, E * 1.04 * f, E * 1.04 * f, E * 1.6 * f, Qp, C);
          } else if (i < stp.length + 3) {                                                                    // flag pole
            const m = i - stp.length, f = Math.max(0, ff);
            V.set((SN - 1 - 3) * P + x0, y0 + (SN + m + 0.5) * P, 0).applyQuaternion(Qp);
            put(buf, i, V.x, V.y, V.z, E * 0.26 * f, E * 1.08 * f, E * 0.26 * f, Qp, col.ink);
          } else if (i < stp.length + 5) {                                                                    // flag cloth
            const c = i - stp.length - 3, f = Math.max(0, ff);
            V.set((SN - 1 - 3) * P + x0 + 0.3 + c * 0.38, y0 + (SN + 2 + 0.5) * P - 0.02 + Math.sin(t * 2.4 + c * 1.1) * 0.025 * (1 + c), 0).applyQuaternion(Qp);
            put(buf, i, V.x, V.y, V.z, E * 0.95 * f, E * 0.74 * f, E * 0.24 * f, Qp, col.coral);
          } else home(buf, i);
        }
      },
    };

    /* ---- ring: breathe in, breathe out — and (fuse) become one single ring ---- */
    const RN = 22, BN = 8, R0 = 1.75, rr = rng(3);
    const ringOrder = Array.from({ length: RN }, (_, j) => j).sort((a, b) => Math.sin(a / RN * TAU) - Math.sin(b / RN * TAU) || a - b);   // bottom of the ring first
    const bead = Array.from({ length: BN }, (_, k) => ({ a: k / BN * TAU + 0.4, rad: 2.3 + rr() * 0.4, sp: (0.16 + rr() * 0.16) * (k % 2 ? -1 : 1), s: 0.4 + rr() * 0.5, tilt: (rr() - 0.5) * 0.9, c: k % 3 === 0 ? 'coral' : 'mint' }));
    L.ring = {
      W: 5.8, H: 5.2, k: 1, km: 0.88, ox: -0.025, sh: 1, gy: -2.7, gw: 4.2, gc: 0x9FE8C4, gs: 10,
      fill(buf, fz, t) {
        const br = 0.5 + 0.5 * Math.sin(t * 1.05), sc = 0.95 + br * 0.1;
        EU.set(0.35 + Math.sin(t * 0.3) * 0.08, -0.35 + Math.sin(t * 0.25) * 0.2, 0); Qp.setFromEuler(EU); ringPose.copy(Qp); ringSc = sc; ringBr = br;
        const grow = sstep(0, 0.55, fz), melt = 1 - sstep(0.62, 0.93, fz), spin = t * 0.12;
        const edge = E * 1.16 * (1 + 0.22 * grow) * sc * melt, R = R0 * sc * (1 - 0.02 * grow);
        for (let r = 0; r < RN; r++) {
          const j = ringOrder[r], th = (j / RN) * TAU + spin;
          V.set(Math.cos(th) * R, Math.sin(th) * R, 0).applyQuaternion(Qp);
          Qa.setFromAxisAngle(ZAX, th + Math.PI / 2); Qb.copy(Qp).multiply(Qa);
          C.copy(col.green).lerp(col.mint3, (j % 2) * 0.35 * (1 - grow)); if (j === 5) C.lerp(col.coral, 0.9 * (1 - grow));
          put(buf, r, V.x, V.y, V.z, edge, edge, edge * 1.05, Qb, C);
        }
        for (let k = 0; k < BN; k++) {
          const b = bead[k], a = b.a + t * b.sp, rad = b.rad * (1 - 0.35 * grow) * (0.97 + br * 0.05), s = E * b.s * (0.9 + br * 0.2) * (1 - sstep(0.5, 0.88, fz));
          V.set(Math.cos(a) * rad, Math.sin(a) * rad * 0.9, Math.sin(a * 1.7 + k) * 0.45 + b.tilt * 0.4).applyQuaternion(Qp);
          put(buf, RN + k, V.x, V.y, V.z, s, s, s, Qp, b.c === 'coral' ? col.coral : col.mint);
        }
        for (let i = RN + BN; i < N; i++) home(buf, i);
      },
    };

    /* ---- drift: a quiet cloud of cubes, turning slowly ---- */
    const rd = rng(77), drift = [];
    const dpal = ['mint', 'mint', 'mint', 'mint', 'mint2', 'mint2', 'mint2', 'paper', 'paper', 'green', 'mint3', 'coral'], DN = 44;
    for (let i = 0; i < DN; i++) {
      let best = null, bd = -1;
      for (let c = 0; c < 18; c++) {                                                                          // best-candidate sampling → evenly spread, no clumps
        const a = rd() * TAU, u = rd() * 2 - 1, q = Math.cbrt(rd()), s = Math.sqrt(1 - u * u), px = Math.cos(a) * s * q * 2.7, py = u * q * 2.5, pz = Math.sin(a) * s * q * 1.7;
        let m = 1e9; drift.forEach((d) => { const dd = Math.hypot(px - d.x, py - d.y, pz - d.z); if (dd < m) m = dd; });
        if (m > bd) { bd = m; best = [px, py, pz]; }
      }
      drift.push({ x: best[0], y: best[1], z: best[2], s: 0.35 + Math.pow(rd(), 1.5) * 0.8, ph: rd() * TAU, w1: 0.4 + rd() * 0.5, w2: 0.35 + rd() * 0.5, w3: 0.3 + rd() * 0.4, r1: (rd() - 0.5) * 0.7, r2: (rd() - 0.5) * 0.7, r3: (rd() - 0.5) * 0.5, c: dpal[Math.floor(rd() * dpal.length)] });
    }
    drift.sort((a, b) => a.y - b.y);
    L.drift = {
      W: 5.8, H: 5.6, k: 1, sh: 0, gy: -2.6, gw: 4, gc: 0xCFEFDD, gs: 9,
      fill(buf, p, t) {
        EU.set(0, t * 0.08, 0); Qp.setFromEuler(EU);
        for (let i = 0; i < N; i++) {
          const d = drift[i]; if (!d) { home(buf, i); continue; }
          V.set(d.x + Math.sin(t * d.w1 + d.ph) * 0.12, d.y + Math.sin(t * d.w2 + d.ph * 1.7) * 0.14, d.z + Math.sin(t * d.w3 + d.ph * 0.6) * 0.1).applyQuaternion(Qp);
          EU.set(t * d.r1 + d.ph, t * d.r2 + d.ph * 2, t * d.r3); Qa.setFromEuler(EU); Qb.copy(Qp).multiply(Qa);
          const s = E * d.s * (0.94 + Math.sin(t * 1.3 + d.ph) * 0.06);
          put(buf, i, V.x, V.y, V.z, s, s, s, Qb, col[d.c]);
        }
      },
    };

    /* ---- the pool ---- */
    const group = new T.Group();
    const mesh = new T.InstancedMesh(new T.RoundedBoxGeometry(1, 1, 1, 4, 0.2), M(0xFFFFFF, { roughness: 0.3 }), N);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.frustumCulled = false;
    for (let i = 0; i < N; i++) mesh.setColorAt(i, col.mint);
    group.add(mesh);

    /* the one smooth object the cubes melt into at the very end: a ring with a breathing core */
    const fused = new T.Group();
    const torus = new T.Mesh(new T.TorusGeometry(R0, 0.3, 48, 160), M(HEX.green, { roughness: 0.22, emissive: HEX.green, emissiveIntensity: 0.1, transparent: true, opacity: 0 }));
    const core = new T.Mesh(new T.SphereGeometry(1, 48, 32), M(HEX.mint, { transparent: true, opacity: 0.55, roughness: 0.08, clearcoat: 1, envMapIntensity: 1.4, depthWrite: false })); core.renderOrder = 1;
    fused.add(torus, core); fused.visible = false; group.add(fused);

    const glow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false })); glow.position.z = -3; glow.renderOrder = -2;
    const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: shadowTex, color: 0x20241f, transparent: true, opacity: 0.16, depthWrite: false })); shadow.position.z = -0.6; shadow.renderOrder = -1;
    group.add(glow, shadow);

    /* per-cube randomness for the flight between two shapes: when it leaves (stagger), how it arcs, how it tumbles */
    const r2 = rng(21), dl = new Float32Array(N), arc = new Float32Array(N * 3), tum = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      dl[i] = 0.55 * r2() + 0.45 * (i / (N - 1));
      arc[i * 3] = (r2() - 0.5) * 2.6; arc[i * 3 + 1] = (r2() - 0.3) * 2.0; arc[i * 3 + 2] = 0.6 + r2() * 1.8;
      V.set(r2() - 0.5, r2() - 0.5, r2() - 0.5).normalize(); tum[i * 4] = V.x; tum[i * 4 + 1] = V.y; tum[i * 4 + 2] = V.z; tum[i * 4 + 3] = (r2() - 0.5) * 3.4;
    }
    const bufA = new Float32Array(N * ST), bufB = new Float32Array(N * ST);

    /* e: { t, na, nb, pa, pb, b, hideA, hideB, reduced } — shape A, shape B, how far along (0..1); hide = that end is "no shape" (cubes shrink away) */
    function update(e) {
      const t = e.t, bb = e.b, rdc = e.reduced, la = L[e.na], lb = L[e.nb], same = e.na === e.nb && !e.hideA && !e.hideB;
      la.fill(bufA, same ? lerp(e.pa, e.pb, bb) : e.pa, t);
      if (!same) lb.fill(bufB, e.pb, t);
      const A = bufA, Bq = same ? bufA : bufB, D = rdc ? 0 : 0.5, fa = e.hideA ? 0 : 1, fb = e.hideB ? 0 : 1, sm = sstep(0.3, 0.7, bb);
      for (let i = 0; i < N; i++) {
        const o = i * ST, i3 = i * 3, i4 = i * 4; let ee = 0, ak = 0, ec = 0;
        if (!same) {
          const u = D ? clamp((bb - D * dl[i]) / (1 - D), 0, 1) : bb;
          ee = rdc ? sm : u * u * (3 - 2 * u); ak = rdc ? 0 : Math.sin(Math.PI * u); ec = rdc ? sm : sstep(0.36, 0.64, u);      // the colour changes quickly mid-flight (a slow blend turns muddy)
        }
        const pu = 1 + 0.2 * ak;
        Vt.set(A[o] + (Bq[o] - A[o]) * ee + arc[i3] * ak, A[o + 1] + (Bq[o + 1] - A[o + 1]) * ee + arc[i3 + 1] * ak, A[o + 2] + (Bq[o + 2] - A[o + 2]) * ee + arc[i3 + 2] * ak);
        Vs.set((A[o + 3] * fa + (Bq[o + 3] * fb - A[o + 3] * fa) * ee) * pu, (A[o + 4] * fa + (Bq[o + 4] * fb - A[o + 4] * fa) * ee) * pu, (A[o + 5] * fa + (Bq[o + 5] * fb - A[o + 5] * fa) * ee) * pu);
        Qa.set(A[o + 6], A[o + 7], A[o + 8], A[o + 9]);
        if (ee > 0) { Qb.set(Bq[o + 6], Bq[o + 7], Bq[o + 8], Bq[o + 9]); Qa.slerp(Qb, ee); }
        if (ak > 0) { V.set(tum[i4], tum[i4 + 1], tum[i4 + 2]); Qc.setFromAxisAngle(V, tum[i4 + 3] * ak); Qa.multiply(Qc); }
        Mx.compose(Vt, Qa, Vs); mesh.setMatrixAt(i, Mx);
        C.setRGB(A[o + 10] + (Bq[o + 10] - A[o + 10]) * ec, A[o + 11] + (Bq[o + 11] - A[o + 11]) * ec, A[o + 12] + (Bq[o + 12] - A[o + 12]) * ec); mesh.setColorAt(i, C);
      }
      mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;

      /* the single object at the end */
      const rwA = e.na === 'ring' && !e.hideA ? 1 - bb : 0, rwB = e.nb === 'ring' && !e.hideB ? bb : 0, rw = rwA + rwB;
      const fz = rw > 0.001 ? (rwA * e.pa + rwB * e.pb) / rw : 0;
      const ta = rw * sstep(0.5, 0.86, fz), ca = rw * (0.5 + 0.5 * sstep(0.1, 0.8, fz));
      fused.visible = ta > 0.003 || ca > 0.003;
      if (fused.visible) {
        fused.quaternion.copy(ringPose);
        torus.scale.setScalar(ringSc); torus.material.opacity = ta; torus.material.depthWrite = ta > 0.6;
        core.scale.setScalar((0.4 + 0.6 * sstep(0.1, 0.8, fz)) * (0.82 + ringBr * 0.3)); core.material.opacity = (0.22 + 0.33 * sstep(0.1, 0.8, fz)) * (0.7 + ringBr * 0.5) * rw;
      }

      /* backdrop: a soft glow behind, a soft shadow under */
      const vis = (1 - bb) * fa + bb * fb;
      glow.material.color.setHex(la.gc).lerp(C.setHex(lb.gc), bb); glow.material.opacity = 0.8 * vis; glow.scale.setScalar(lerp(la.gs, lb.gs, bb));
      const gw = lerp(la.gw, lb.gw, bb); shadow.position.y = lerp(la.gy, lb.gy, bb); shadow.scale.set(gw, gw * 0.22, 1); shadow.material.opacity = 0.16 * vis * lerp(la.sh, lb.sh, bb) * (1 - 0.9 * sstep(0.3, 1, fz) * rw);
    }

    return { group, update, layouts: L };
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

      const field = build(T), LY = field.layouts, holder = new T.Group(); holder.add(field.group); scene.add(holder);
      root.classList.add('has-gl');

      let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, innerWidth < 800 ? 1.6 : 2);
      function resize() {
        const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
        if (w === W && Math.abs(h - H) < 4) return; W = w; H = h;
        renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); measure(); need = true;
      }
      const ALIAS = { bubbles: 'drift' };
      let scenes = [], sheets = [], docH = 0, need = true, tNow = 0, spos = -1, sp = [], lastPl = { x: 0, y: 0, fit: 1 };
      function measure() {
        const sy = window.scrollY || 0;
        const vh = window.innerHeight || 800, real = Array.prototype.map.call(doc.querySelectorAll('[data-stage]'), (el) => {
          const r = el.getBoundingClientRect(); const parts = el.dataset.stage.split(':'), a = ALIAS[parts[0]] || parts[0];
          return { el, actor: a && a !== 'none' && LY[a] ? a : null, side: parts[1] || 'r', variant: el.dataset.slot || '', top: r.top + sy, h: r.height, sticky: el.classList.contains('s-sticky'), param: el.dataset.param || '', steps: +el.dataset.steps || 0, tp: 0 };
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
          const e = s.top + s.h, w = nx.pseudo ? [e - 0.45 * vh, e + 0.1 * vh] : arrive(nx);
          const w0 = Math.max(w[0], prev), w1 = Math.max(w[1], w0 + 1); s.win = [w0, w1]; prev = w1;
        });
        sheets = Array.prototype.slice.call(doc.querySelectorAll('.s-sheet'));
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
      const mqShort = window.matchMedia ? matchMedia('(max-width: 900px) and (max-height: 740px)') : { matches: false };
      function slot(side, aspect, variant) {
        const vW = vH * aspect;
        if (mqStack.matches) {                                                    // phones: the cubes take the top of the screen, text sits below
          const sh = mqShort.matches;
          if (variant === 'strip') return sh ? { x: 0, y: vH * 0.345, w: vW * 0.96, h: vH * 0.15 } : { x: 0, y: vH * 0.33, w: vW * 0.96, h: vH * 0.2 };
          return sh ? { x: 0, y: vH * 0.27, w: vW * 0.88, h: vH * 0.31 } : { x: 0, y: vH * 0.205, w: vW * 0.9, h: vH * 0.4 };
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
          if (s.param === 'full') v = 1.2;                                       // stairs: every step and the flag
          else if (s.param === 'fuse') v = sstep(0, 1, (sy - (s.top - (s.f1 || 0.4) * vh)) / Math.max(1, ((s.f1 || 0.4) - 0.03) * vh));   // ring: melts into ONE just after it has formed, as the section comes to fill the screen
          else if (s.actor === 'wave') v = sstep(0.12, 0.88, p);
          else if (s.actor === 'stairs') v = s.steps ? Math.min(s.steps, Math.floor(p * s.steps) + 1) / s.steps : sstep(0.15, 0.85, p);
          s.tp = v;
        });
        const kk = reduced ? 1 : 1 - Math.exp(-dt * 6.5), kv = reduced ? 1 : 1 - Math.exp(-dt * 7);
        const tr = track(cy), target = tr.i + tr.b;
        if (spos < 0 || sp.length !== n) { sp = scenes.map((s) => s.tp); spos = target; }
        else {
          scenes.forEach((s, i) => { sp[i] += (s.tp - sp[i]) * kk; });
          if (Math.abs(target - spos) > 2.2) spos = target - Math.sign(target - spos) * 2.2;     // a long jump (menu link) sweeps through at most two shapes
          spos += (target - spos) * kv;
        }
        ptr.x += (ptr.tx - ptr.x) * (1 - Math.exp(-dt * 4)); ptr.y += (ptr.ty - ptr.y) * (1 - Math.exp(-dt * 4));
        if (!reduced) tNow += dt; const t = reduced ? 1.7 : tNow;

        if (n) {
          const i0 = clamp(Math.floor(spos + 1e-6), 0, n - 1), bm = i0 >= n - 1 ? 0 : clamp(spos - i0, 0, 1), SA = scenes[i0], SB = bm > 0.0005 ? scenes[i0 + 1] : SA;
          const hideA = !SA.actor, hideB = !SB.actor, pA = SA.actor ? place(SA, aspect) : null, pB = SB.actor ? place(SB, aspect) : null;
          const plA = pA || pB || lastPl, plB = pB || pA || lastPl; if (pA || pB) lastPl = bm < 0.5 ? plA : plB;
          const na = SA.actor || SB.actor || 'drift', nb = SB.actor || SA.actor || 'drift';
          let qa = sp[i0], qb = SB === SA ? qa : sp[i0 + 1]; if (hideA) qa = qb; if (hideB) qb = qa;
          field.update({ t, na, nb, pa: qa, pb: qb, b: SB === SA ? 0 : bm, hideA, hideB, reduced });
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
