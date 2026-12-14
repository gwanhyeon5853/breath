/* BREATH — about page 3D stage.
 * Plain WebGL (no library, no network): one fixed canvas whose scene follows the scroll.
 *   scene 0  a vape device (designed here from rounded boxes — generic, no brand) with grey smoke
 *   scene 1  the device dissolves into smooth pebbles around a breathing orb
 *   scene 2  pebbles orbit the orb (calm)
 *   scene 3  pebbles climb a spiral — one more day each
 *   scene 4  a settled ring around the orb
 * Falls back to a flat illustration when WebGL is unavailable. Respects prefers-reduced-motion.
 */
(function () {
  'use strict';
  const root = document.documentElement;
  const canvas = document.getElementById('gl');
  const glowEl = document.getElementById('glow');
  if (!canvas) return;

  const reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let gl = null;
  try { gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' }); } catch (e) { gl = null; }
  if (!gl) { root.classList.add('no-gl'); return; }

  /* ---------- small math ---------- */
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const ease = (f) => f * f * (3 - 2 * f);
  const lerp = (a, b, f) => a + (b - a) * f;
  const KEYS = 5;
  const seg = (t) => { const i = clamp(Math.floor(t), 0, KEYS - 2); return [i, ease(clamp(t - i, 0, 1))]; };
  const keyed = (arr, t) => { const [i, f] = seg(t); return lerp(arr[i], arr[i + 1], f); };

  const M = {
    ident: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
    mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
    T(x, y, z) { const m = M.ident(); m[12] = x; m[13] = y; m[14] = z; return m; },
    S(s) { const m = M.ident(); m[0] = m[5] = m[10] = s; return m; },
    SY(f) { const m = M.ident(); m[5] = f; return m; },
    RX(a) { const c = Math.cos(a), s = Math.sin(a), m = M.ident(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; },
    RY(a) { const c = Math.cos(a), s = Math.sin(a), m = M.ident(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; },
    RZ(a) { const c = Math.cos(a), s = Math.sin(a), m = M.ident(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; },
    persp(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2), m = new Float32Array(16); m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = (2 * f * n) / (n - f); return m; },
  };

  /* ---------- shaders ---------- */
  const PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  const VS_MESH = `
    attribute vec3 aPos; attribute vec3 aNor;
    uniform mat4 uProj, uView, uModel;
    varying vec3 vN, vP;
    void main() {
      vec4 w = uModel * vec4(aPos, 1.0);
      vP = w.xyz;
      vN = mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz) * aNor;
      gl_Position = uProj * uView * w;
    }`;
  const FS_MESH = PREC + `
    varying vec3 vN, vP;
    uniform vec3 uCam, uBase, uEmis, uRim;
    uniform float uSpec, uShine, uRimK;
    void main() {
      vec3 N = normalize(vN);
      vec3 V = normalize(uCam - vP);
      vec3 L1 = normalize(vec3(-0.55, 0.85, 0.62));
      vec3 L2 = normalize(vec3(0.85, 0.15, 0.45));
      float d1 = clamp((dot(N, L1) + 0.35) / 1.35, 0.0, 1.0);
      float d2 = clamp((dot(N, L2) + 0.2) / 1.2, 0.0, 1.0);
      vec3 amb = mix(vec3(0.60, 0.70, 0.64), vec3(1.0, 0.985, 0.94), N.y * 0.5 + 0.5) * 0.58;
      vec3 col = uBase * (amb + vec3(1.0, 0.97, 0.92) * d1 * 0.78 + vec3(0.72, 0.86, 1.0) * d2 * 0.26);
      vec3 H = normalize(L1 + V);
      float sp = pow(max(dot(N, H), 0.0), uShine) * uSpec;
      vec3 H2 = normalize(L2 + V);
      sp += pow(max(dot(N, H2), 0.0), uShine * 0.6) * uSpec * 0.25;
      float fr = pow(1.0 - max(dot(N, V), 0.0), 3.0);
      col += vec3(sp) + uRim * fr * uRimK + uEmis;
      gl_FragColor = vec4(col, 1.0);
    }`;
  const VS_PART = `
    attribute vec4 aP; attribute vec4 aC;
    uniform mat4 uProj, uView; uniform float uPx;
    varying vec4 vC;
    void main() {
      vec4 v = uView * vec4(aP.xyz, 1.0);
      gl_Position = uProj * v;
      gl_PointSize = clamp(aP.w * uPx / max(0.1, -v.z), 1.0, 220.0);
      vC = aC;
    }`;
  const FS_PART = PREC + `
    varying vec4 vC;
    void main() {
      vec2 c = gl_PointCoord - 0.5;
      float r = length(c) * 2.0;
      float a = 1.0 - smoothstep(0.0, 1.0, r);
      a *= a;
      float al = vC.a * a;
      gl_FragColor = vec4(vC.rgb * al, al);
    }`;

  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.console) console.warn('[about-gl] shader:', gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  function program(vs, fs, attribs, uniforms) {
    const a = compile(gl.VERTEX_SHADER, vs), b = compile(gl.FRAGMENT_SHADER, fs);
    if (!a || !b) return null;
    const p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (window.console) console.warn('[about-gl] link:', gl.getProgramInfoLog(p)); return null; }
    const o = { p, a: {}, u: {} };
    attribs.forEach((n) => { o.a[n] = gl.getAttribLocation(p, n); });
    uniforms.forEach((n) => { o.u[n] = gl.getUniformLocation(p, n); });
    return o;
  }
  const PM = program(VS_MESH, FS_MESH, ['aPos', 'aNor'], ['uProj', 'uView', 'uModel', 'uCam', 'uBase', 'uEmis', 'uRim', 'uSpec', 'uShine', 'uRimK']);
  const PP = program(VS_PART, FS_PART, ['aP', 'aC'], ['uProj', 'uView', 'uPx']);
  if (!PM || !PP) { root.classList.add('no-gl'); return; }

  /* ---------- geometry: super-ellipsoids (rounded boxes, capsules, pebbles, spheres) ---------- */
  const sgn = (x) => (x < 0 ? -1 : 1);
  const sp = (x, e) => sgn(x) * Math.pow(Math.abs(x), e);
  function superEllipsoid(a, b, c, e1, e2, nu, nv) {
    const verts = [], idx = [];
    for (let i = 0; i <= nu; i++) {
      const u = -Math.PI / 2 + (Math.PI * i) / nu, cu = Math.cos(u), su = Math.sin(u);
      for (let j = 0; j <= nv; j++) {
        const v = -Math.PI + (2 * Math.PI * j) / nv, cv = Math.cos(v), sv = Math.sin(v);
        const px = a * sp(cu, e1) * sp(cv, e2), py = b * sp(su, e1), pz = c * sp(cu, e1) * sp(sv, e2);
        let nx = sp(cu, 2 - e1) * sp(cv, 2 - e2) / a, ny = sp(su, 2 - e1) / b, nz = sp(cu, 2 - e1) * sp(sv, 2 - e2) / c;
        const l = Math.hypot(nx, ny, nz) || 1;
        verts.push(px, py, pz, nx / l, ny / l, nz / l);
      }
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = i * (nv + 1) + j; idx.push(p, p + nv + 1, p + 1, p + 1, p + nv + 1, p + nv + 2); }
    const vbo = gl.createBuffer(), ibo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return { vbo, ibo, n: idx.length };
  }

  const G = {
    body: superEllipsoid(0.50, 1.18, 0.30, 0.17, 0.34, 40, 64),      // the slab
    cap: superEllipsoid(0.34, 0.30, 0.22, 0.28, 0.42, 28, 48),       // base of the mouthpiece
    tip: superEllipsoid(0.26, 0.20, 0.15, 0.4, 0.55, 24, 40),        // the mouthpiece
    window: superEllipsoid(0.31, 0.56, 0.035, 0.28, 0.3, 24, 32),    // the pod window
    band: superEllipsoid(0.52, 0.045, 0.32, 0.4, 0.34, 16, 48),      // a trim ring
    led: superEllipsoid(0.15, 0.032, 0.03, 0.5, 0.5, 14, 24),        // the little light
    btn: superEllipsoid(0.11, 0.11, 0.035, 1, 1, 18, 28),            // button
    pebble: superEllipsoid(1.0, 0.8, 0.92, 0.9, 0.9, 18, 28),
    orb: superEllipsoid(1, 1, 1, 1, 1, 36, 56),
  };

  function useMesh(g) {
    gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo);
    gl.enableVertexAttribArray(PM.a.aPos); gl.vertexAttribPointer(PM.a.aPos, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(PM.a.aNor); gl.vertexAttribPointer(PM.a.aNor, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ibo);
  }

  /* ---------- scene data ---------- */
  const D = 11, FOV = (28 * Math.PI) / 180;
  const N = 30;
  const PALETTE = [[0.62, 0.83, 0.71], [0.46, 0.68, 0.56], [0.97, 0.96, 0.9], [0.72, 0.84, 0.92], [0.95, 0.86, 0.7], [0.82, 0.9, 0.62]];
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const peb = [];
  for (let i = 0; i < N; i++) peb.push({ ph: (i / N) * Math.PI * 2 + rnd() * 0.5, r: rnd(), s: 0.15 + rnd() * 0.13, c: PALETTE[i % PALETTE.length], spin: 0.4 + rnd() * 0.8, ax: rnd() * 6 });

  function pebPos(k, i, time) {
    const q = peb[i];
    switch (k) {
      case 0: return [0, -0.1, 0];
      case 1: { const a = q.ph + time * 0.28 * (1 + (i % 3) * 0.12), R = 1.6 + q.r * 0.45; return [Math.cos(a) * R, Math.sin(a * 1.7 + i) * 0.55, Math.sin(a) * R]; }
      case 2: { const ring = i % 2, a = q.ph + time * (0.22 + ring * 0.08) * (ring ? -1 : 1), R = 1.8 + q.r * 0.35 + ring * 0.4, tilt = ring ? 0.55 : -0.35, x = Math.cos(a) * R, z0 = Math.sin(a) * R; return [x, z0 * Math.sin(tilt), z0 * Math.cos(tilt)]; }
      case 3: { const a = i * 0.5 + time * 0.12; return [Math.cos(a) * 1.5, -2.1 + (i / N) * 3.0, Math.sin(a) * 1.5]; }
      default: { const a = q.ph + time * 0.14, R = 2.0 + q.r * 0.25; return [Math.cos(a) * R, Math.sin(a * 2 + i) * 0.18, Math.sin(a) * R]; }
    }
  }
  const GLOW = [[244, 190, 160], [169, 220, 192], [176, 222, 214], [205, 228, 170], [160, 214, 184]];
  const LAYOUT_X = [0.46, -0.54, 0.54, -0.38, 0.46];
  const OBJ_S = [1, 0.9, 0.82, 0.95, 1];   // keep the pebble cloud clear of the text column

  /* ---------- particles (grey smoke -> mint breath) ---------- */
  const MAXP = 240;
  const P = [];
  const pbuf = gl.createBuffer();
  const pdata = new Float32Array(MAXP * 8);
  let acc = { smoke: 0, mote: 0 };
  function spawn(kind, vape, orbY, orbR, t) {
    if (P.length >= MAXP) return;
    if (kind === 'smoke') {
      P.push({ k: 0, x: (Math.random() - 0.5) * 0.12, y: 1.85 * vape.s + vape.lift, z: (Math.random() - 0.5) * 0.12, vx: (Math.random() - 0.5) * 0.12, vy: 0.42 + Math.random() * 0.25, vz: (Math.random() - 0.5) * 0.12, age: 0, life: 3.2 + Math.random() * 1.8, s0: 0.28 + Math.random() * 0.14, s1: 1.0 + Math.random() * 0.6, a: 0.34, seed: Math.random() * 6.28 });
    } else {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), r = orbR * (1.1 + Math.random() * 0.9);
      P.push({ k: 1, x: Math.sin(ph) * Math.cos(th) * r, y: orbY + Math.cos(ph) * r, z: Math.sin(ph) * Math.sin(th) * r, vx: (Math.random() - 0.5) * 0.06, vy: 0.08 + Math.random() * 0.12, vz: (Math.random() - 0.5) * 0.06, age: 0, life: 4 + Math.random() * 3, s0: 0.07 + Math.random() * 0.07, s1: 0.12 + Math.random() * 0.1, a: 0.5, seed: Math.random() * 6.28 });
    }
  }

  /* ---------- state ---------- */
  const st = { cur: 0, target: 0, ptr: { x: 0, y: 0 }, sp: { x: 0, y: 0 } };
  const scenes = Array.from(document.querySelectorAll('[data-scene]'));
  const viewH = () => root.clientHeight || innerHeight;
  function calcT() {
    if (typeof window.__aboutT === 'number') return window.__aboutT; // test hook
    const H = viewH(); let t = 0;
    scenes.forEach((s, i) => { if (!i) return; const top = s.getBoundingClientRect().top; t += clamp((H * 1.1 - top) / H, 0, 1); });
    return t;
  }
  addEventListener('scroll', () => { st.target = calcT(); }, { passive: true });
  addEventListener('pointermove', (e) => { if (e.pointerType && e.pointerType !== 'mouse') return; st.ptr.x = e.clientX / innerWidth - 0.5; st.ptr.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  let W = 1, H = 1, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    st.target = calcT();
  }
  addEventListener('resize', resize);
  resize(); st.cur = st.target;

  /* ---------- draw helpers ---------- */
  const proj = new Float32Array(16), view = M.T(0, 0, -D);
  function setMat(base, emis, spec, shine, rim, rimK) {
    gl.uniform3fv(PM.u.uBase, base); gl.uniform3fv(PM.u.uEmis, emis); gl.uniform3fv(PM.u.uRim, rim || [1, 1, 1]);
    gl.uniform1f(PM.u.uSpec, spec); gl.uniform1f(PM.u.uShine, shine); gl.uniform1f(PM.u.uRimK, rimK == null ? 0.25 : rimK);
  }
  function drawMesh(g, model) {
    useMesh(g);
    gl.uniformMatrix4fv(PM.u.uModel, false, model);
    gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0);
  }
  const mix3 = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];

  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    const time = reduced ? 0.0 : now / 1000;

    st.target = calcT();
    st.cur += (st.target - st.cur) * (reduced ? 1 : Math.min(1, dt * 5));
    st.sp.x += (st.ptr.x - st.sp.x) * Math.min(1, dt * 3); st.sp.y += (st.ptr.y - st.sp.y) * Math.min(1, dt * 3);
    const t = clamp(st.cur, 0, KEYS - 1);

    /* layout */
    const wide = innerWidth > 860, aspect = W / H;
    const halfH = Math.tan(FOV / 2) * D, halfW = halfH * aspect;
    let ax, ay, sc;
    if (wide) { ax = keyed(LAYOUT_X, t) * halfW; ay = 0; sc = clamp(aspect / 1.55, 0.78, 1.12) * keyed(OBJ_S, t); }
    else { ax = 0; ay = halfH * 0.4; sc = clamp(aspect * 1.05, 0.5, 0.74); }
    const bob = Math.sin(time * 0.9) * 0.07;

    /* glow follows the object */
    const gx = (ax / halfW * 0.5 + 0.5) * W, gy = (0.5 - (ay + bob) / halfH * 0.5) * H;
    glowEl.style.transform = 'translate3d(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px,0) translate(-50%,-50%)';
    const [gi, gf] = seg(t);
    root.style.setProperty('--g', mix3(GLOW[gi], GLOW[gi + 1], gf).map(Math.round).join(','));

    /* actors */
    const vs = 1 - smooth(0.1, 0.82, t), lift = smooth(0.1, 0.82, t) * 0.9;
    const tone = smooth(0.0, 0.8, t);
    const orbS = smooth(0.3, 1.0, t) * keyed([0, 1, 1.12, 0.4, 1.3], t) * (1 + Math.sin(time * 1.25) * 0.035);
    const orbY = keyed([0, 0, 0, 1.6, 0], t);

    /* particles */
    if (!reduced) {
      acc.smoke += (1 - smooth(0.12, 0.7, t)) * 20 * dt;
      acc.mote += smooth(0.4, 1.0, t) * 14 * dt;
      while (acc.smoke >= 1) { acc.smoke -= 1; spawn('smoke', { s: Math.max(vs, 0.2), lift }, orbY, orbS, t); }
      while (acc.mote >= 1) { acc.mote -= 1; spawn('mote', { s: vs, lift }, orbY, Math.max(orbS, 0.4), t); }
    }
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.age += dt;
      if (p.age >= p.life) { P.splice(i, 1); continue; }
      p.x += (p.vx + Math.sin(time * 0.8 + p.seed) * 0.08) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vy *= 1 - 0.1 * dt;
    }

    /* frame setup */
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    proj.set(M.persp(FOV, aspect, 0.1, 60));

    gl.useProgram(PM.p);
    gl.uniformMatrix4fv(PM.u.uProj, false, proj); gl.uniformMatrix4fv(PM.u.uView, false, view);
    gl.uniform3fv(PM.u.uCam, [0, 0, D]);

    const A = M.mul(M.T(ax, ay + bob, 0), M.S(sc));

    /* vape */
    if (vs > 0.01) {
      const yaw = 0.55 + Math.sin(time * 0.35) * 0.28 + st.sp.x * 0.7 + t * 1.6;
      const pitch = -0.08 + st.sp.y * 0.3 + Math.sin(time * 0.5) * 0.03;
      const V = M.mul(M.mul(A, M.T(0, lift - 0.1, 0)), M.mul(M.mul(M.RY(yaw), M.RX(pitch)), M.S(vs)));
      const part = (g, x, y, z) => drawMesh(g, M.mul(V, M.T(x, y, z)));
      const graphite = mix3([0.16, 0.19, 0.19], [0.52, 0.72, 0.62], tone);
      const led = mix3([1.0, 0.42, 0.12], [0.45, 1.0, 0.72], smooth(0.05, 0.6, t));
      setMat(graphite, [0.0, 0.0, 0.0], 0.62, 42, [0.65, 0.92, 0.82], 0.3); part(G.body, 0, 0, 0);
      setMat([0.1, 0.12, 0.12], [0, 0, 0], 0.75, 60, [0.6, 0.85, 0.8], 0.25); part(G.cap, 0, 1.30, 0); part(G.tip, 0, 1.62, 0);
      setMat(mix3([0.86, 0.6, 0.28], [0.7, 0.92, 0.78], tone), mix3([0.16, 0.09, 0.02], [0.03, 0.12, 0.07], tone), 0.95, 90, [1, 0.9, 0.7], 0.35); part(G.window, 0, 0.32, 0.285);
      setMat([0.78, 0.8, 0.78], [0, 0, 0], 0.6, 50, [1, 1, 1], 0.2); part(G.band, 0, -0.96, 0); part(G.band, 0, 0.98, 0);
      setMat([0.88, 0.88, 0.86], [0, 0, 0], 0.7, 70, [1, 1, 1], 0.2); part(G.btn, 0, -0.42, 0.29);
      setMat(led, led.map((c) => c * 0.9), 0.2, 20, led, 0.1); part(G.led, 0, -0.8, 0.30);
    }

    /* orb */
    if (orbS > 0.01) {
      const O = M.mul(M.mul(A, M.T(0, orbY, 0)), M.S(orbS));
      setMat([0.72, 0.9, 0.8], [0.05, 0.14, 0.09], 0.9, 70, [1, 1, 1], 0.6);
      drawMesh(G.orb, O);
    }

    /* pebbles */
    const [pk, pf] = seg(t);
    const burst = smooth(0.18, 0.9, t);
    for (let i = 0; i < N; i++) {
      const q = peb[i];
      const a = pebPos(pk, i, time), b = pebPos(pk + 1, i, time);
      const x = lerp(a[0], b[0], pf), y = lerp(a[1], b[1], pf), z = lerp(a[2], b[2], pf);
      const grow = keyed([0, 1, 1, 0.62 + 0.38 * (i / N), 1], t) * burst;
      if (grow < 0.01) continue;
      const s = q.s * grow * 1.0;
      const w3 = clamp(1 - Math.abs(t - 3), 0, 1);               // scene 3: flat steps that only turn, not tumble
      const R = M.mul(M.RY(time * q.spin * (1 - 0.6 * w3) + q.ax), M.RX((q.ax * 0.7 + time * 0.3 * q.spin) * (1 - w3)));
      const Mp = M.mul(M.mul(A, M.T(x, y, z)), M.mul(M.mul(M.SY(1 - 0.45 * w3), M.S(s * 1.9)), R));
      setMat(q.c, [0.012, 0.018, 0.014], 0.7, 48, [1, 1, 1], 0.38);
      drawMesh(G.pebble, Mp);
    }

    /* particles */
    if (P.length) {
      let n = 0;
      const mint = [0.6, 0.85, 0.72], grey = [0.74, 0.76, 0.75], mixT = smooth(0.18, 0.95, t);
      for (let i = 0; i < P.length && n < MAXP; i++) {
        const p = P[i], f = p.age / p.life;
        const al = p.a * smooth(0, 0.14, f) * (1 - smooth(0.45, 1, f));
        const col = p.k === 0 ? mix3(grey, mint, mixT) : mix3([0.78, 0.94, 0.84], [1, 1, 1], p.seed / 6.3);
        const o = n * 8;
        pdata[o] = ax + p.x * sc; pdata[o + 1] = ay + bob + p.y * sc; pdata[o + 2] = p.z * sc;
        pdata[o + 3] = lerp(p.s0, p.s1, f) * sc;
        pdata[o + 4] = col[0]; pdata[o + 5] = col[1]; pdata[o + 6] = col[2]; pdata[o + 7] = al;
        n++;
      }
      gl.useProgram(PP.p);
      gl.uniformMatrix4fv(PP.u.uProj, false, proj); gl.uniformMatrix4fv(PP.u.uView, false, view);
      gl.uniform1f(PP.u.uPx, canvas.height / (2 * Math.tan(FOV / 2)));
      gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); gl.bufferData(gl.ARRAY_BUFFER, pdata.subarray(0, n * 8), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(PP.a.aP); gl.vertexAttribPointer(PP.a.aP, 4, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(PP.a.aC); gl.vertexAttribPointer(PP.a.aC, 4, gl.FLOAT, false, 32, 16);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.drawArrays(gl.POINTS, 0, n);
      gl.depthMask(true); gl.disable(gl.BLEND);
      gl.disableVertexAttribArray(PP.a.aP); gl.disableVertexAttribArray(PP.a.aC);
    }
  }
  requestAnimationFrame(frame);
})();
