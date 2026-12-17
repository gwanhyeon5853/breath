/* BREATH — the fifty-four flavours as little 3D fruit (and sweets, and herbs).
 *
 * B.fruit3d.make(id)  → Promise<THREE.Group>   one flavour as a solid, centred on 0,0,0 and sized to about one unit, standing upright (y is up, z faces you)
 * B.fruit3d.thumb(id) → Promise<dataURL>       the same fruit photographed once on a transparent square (used for the picker buttons), baked lazily, one at a time
 * B.fruit3d.dispose(group)                     free what make() made
 *
 * Every flavour already has a flat drawing in js/vape-art.js (B.vapeArt.FLAVORS[i].ic = [name, colour, …]). The 3D model is picked by that same name, so a
 * flavour looks like itself in both worlds: apple · pear · peach (round, with a seam and a blush) · strawberry (seeds, leafy cap) · berries · raspberry-like
 * drupes · grapes · cherries · banana · pineapple · mango · lemon · watermelon wedge · lychee · Korean melon · fig · mint · ice crystal · tobacco leaf · coffee
 * beans · ice-cream cone · cola · "?" … and the ten cut fruits (lime, orange, grapefruit, kiwi, guava, passion fruit, dragon fruit, cantaloupe, honeydew, coconut),
 * which are a half fruit whose cut face is the flat drawing wrapped on a disc (so seeds and segments are exactly right) next to a whole one.
 * Flavours are decoration only — nothing here is about vaping, it is just pictures of fruit.
 *
 * three.js is the same copy the 3D vape uses (B.vape3d.load()). Without WebGL (or with data saver on) available() is false and the flat drawings stay.
 */
(function () {
  'use strict';
  const B = (window.BREATH = window.BREATH || {});
  const PI = Math.PI, TAU = Math.PI * 2;
  const GR = '#4FAE5A', GR2 = '#2F8A4A', BRN = '#6B4B2A';
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  let T = null, A = null;
  const TX = {};                                                   // flat drawings of the cut fruits, as textures (filled in by prefetch)

  /* ---------- small helpers ---------- */
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const C = (h) => new T.Color(h);
  const shade = (h, d) => A.shade(h, d), mixc = (a, b, t) => A.mix(a, b, t);
  const grp = () => new T.Group();
  function mat(c, o) { return new T.MeshPhysicalMaterial(Object.assign({ color: C(c), roughness: 0.36, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.28, envMapIntensity: 0.9 }, o || {})); }
  const matte = (c, o) => mat(c, Object.assign({ roughness: 0.82, clearcoat: 0, envMapIntensity: 0.5 }, o || {}));
  const vcol = (o) => mat('#ffffff', Object.assign({ vertexColors: true }, o || {}));
  function ball(r, m, sx, sy, sz) { const o = new T.Mesh(new T.SphereGeometry(r, 36, 26), m); o.scale.set(sx || 1, sy || 1, sz || 1); return o; }
  const at = (o, x, y, z) => { o.position.set(x, y, z || 0); return o; };

  /* recompute smooth normals, averaging across the duplicated seam vertices of a spun shape */
  function weld(g) {
    g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, acc = new Map(), key = (i) => Math.round(p.getX(i) * 1e4) + ',' + Math.round(p.getY(i) * 1e4) + ',' + Math.round(p.getZ(i) * 1e4);
    for (let i = 0; i < p.count; i++) { const k = key(i); let v = acc.get(k); if (!v) acc.set(k, v = [0, 0, 0]); v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); }
    for (let i = 0; i < p.count; i++) { const v = acc.get(key(i)), l = Math.hypot(v[0], v[1], v[2]) || 1; n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }
    n.needsUpdate = true; return g;
  }
  /* an outline (radius, height) through the given points, smoothed — spun round the y axis it becomes a fruit body */
  const profile = (pts, n) => new T.SplineCurve(pts.map((p) => new T.Vector2(p[0], p[1]))).getPoints(n || 56).map((p) => new T.Vector2(Math.max(0, p.x), p.y));
  const spun = (pts, seg) => new T.LatheGeometry(profile(pts, 60), seg || 64);
  /* push the surface in or out: fn(radius, y, angle) → factor on the radius */
  function bump(g, fn) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-5) continue; const k = fn(r, y, Math.atan2(z, x)); p.setXYZ(i, x * k, y, z * k); }
    p.needsUpdate = true; return weld(g);
  }
  /* colour every vertex: fn(colour, x, y, z, radius, angle) edits the base colour in place */
  function paint(g, base, fn) {
    const p = g.attributes.position, n = p.count, arr = new Float32Array(n * 3), c = new T.Color(), b = C(base);
    for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); c.copy(b); fn(c, x, y, z, Math.hypot(x, z), Math.atan2(z, x)); arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T.BufferAttribute(arr, 3)); return g;
  }
  /* a leaf: flat lens-shaped blade, base at the origin, tip along +y, bent along its length (curl, towards +z) and folded along the midrib */
  function leaf(len, wid, color, o) {
    o = o || {}; const g = new T.PlaneGeometry(1, 1, 6, 14), p = g.attributes.position, curl = o.curl != null ? o.curl : 0.35, fold = o.fold != null ? o.fold : 0.5;
    for (let i = 0; i < p.count; i++) {
      const u = p.getY(i) + 0.5, hw = (wid / 2) * Math.pow(Math.max(0, Math.sin(PI * Math.pow(u, 0.8))), 0.9), x = p.getX(i) * 2 * hw;
      p.setXYZ(i, x, u * len, curl * len * u * u - fold * Math.abs(x));
    }
    g.computeVertexNormals();
    const lite = C(mixc(color, '#ffffff', 0.28)), base = C(color);
    paint(g, color, (c, x, y) => { const w = clamp(1 - Math.abs(x) / (wid * 0.05 + 1e-4), 0, 1); c.copy(base).lerp(lite, w * 0.7); });
    return new T.Mesh(g, vcol({ side: T.DoubleSide, roughness: 0.5, clearcoat: 0.35 }));
  }
  /* point an object's +y along dir and its +z as near to `up` as it can be */
  function orient(o, dir, up) {
    const y = dir.clone().normalize(), x = new T.Vector3().crossVectors(y, up).normalize(), z = new T.Vector3().crossVectors(x, y).normalize();
    o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); return o;
  }
  const facing = (o, n) => { o.quaternion.setFromUnitVectors(V(0, 0, 1), n.clone().normalize()); return o; };
  function stalk(pts, r, color) { return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2] || 0))), 14, r, 7, false), matte(color || BRN, { roughness: 0.7 })); }
  function beads(list, m, seg) {
    const im = new T.InstancedMesh(new T.SphereGeometry(1, seg || 14, Math.max(6, (seg || 14) - 4)), m, list.length), M = new T.Matrix4(), s = new T.Vector3(), q = new T.Quaternion();
    list.forEach((b, i) => { s.set(b.sx || b.r, b.sy || b.r, b.sz || b.r); M.compose(b.p, b.q || q.identity(), s); im.setMatrixAt(i, M); if (b.c) im.setColorAt(i, b.c); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; return im;
  }
  function fib(n) { const out = [], ga = PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * ga; out.push(V(Math.cos(a) * r, y, Math.sin(a) * r)); } return out; }
  function radAt(pr, y) { for (let i = 1; i < pr.length; i++) if (pr[i].y >= y) { const a = pr[i - 1], b = pr[i], t = (y - a.y) / ((b.y - a.y) || 1); return a.x + (b.x - a.x) * t; } return 0; }
  function star(r0, r1, n, color, depth) {
    const sh = new T.Shape(); for (let i = 0; i < n * 2; i++) { const a = i * PI / n - PI / 2, r = i % 2 ? r0 : r1; if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    sh.closePath(); const g = new T.ExtrudeGeometry(sh, { depth: depth || 0.012, bevelEnabled: false }); return new T.Mesh(g, matte(color, { roughness: 0.6 }));
  }
  /* a stem with a leaf on top, as on an apple */
  function sprig(x, y, h, c) { const g = grp(); g.add(stalk([[x, y - 0.02, 0], [x + 0.01, y + h * 0.55, 0], [x + 0.045, y + h, 0]], 0.02, BRN)); const L = leaf(0.3, 0.17, c || GR, { curl: 0.25 }); at(L, x + 0.04, y + h * 0.78, 0); L.rotation.z = -1.05; L.rotation.y = 0.25; g.add(L); return g; }

  /* ---------- round fruit: apple · plum · peach · apricot · mandarin · yuzu · persimmon · pomegranate ---------- */
  function round(c, o) {
    o = o || {}; const sy = o.dots ? 0.9 : o.cap ? 0.84 : 1, g = grp();
    const geo = spun([[0, -0.4], [0.2, -0.465], [0.38, -0.4], [0.49, -0.18], [0.5, 0.06], [0.43, 0.3], [0.27, 0.43], [0.11, 0.4], [0.05, 0.33], [0, 0.31]]);
    bump(geo, (r, y, a) => 1 + (o.cleft ? -0.075 * Math.exp(-Math.pow((a - PI / 2) / 0.24, 2)) * Math.sin(PI * clamp((y + 0.45) / 0.85, 0, 1)) : 0) + (o.dots ? 0.006 * Math.sin(a * 53 + y * 31) * Math.sin(a * 29 - y * 47) : 0));
    const dark = C(shade(c, -0.16)), bl = o.blush ? C(o.blush) : null;
    paint(geo, c, (col, x, y, z) => { const n = Math.hypot(x, y, z) || 1; col.lerp(dark, Math.pow(Math.abs(y) / 0.47, 3) * 0.7); if (bl) col.lerp(bl, clamp(((x * 0.6 + z * 0.75 + y * 0.25) / n - 0.1) / 0.6, 0, 1) * 0.75); });
    const bm = new T.Mesh(geo, vcol({ roughness: o.dots ? 0.5 : 0.3, clearcoat: o.dots ? 0.25 : 0.7 })); bm.scale.y = sy; g.add(bm);
    const ty = 0.31 * sy;
    if (o.crown) {
      const cm = matte(shade(c, -0.1), { roughness: 0.6 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, k = new T.Mesh(new T.ConeGeometry(0.06, 0.19, 8), cm); k.position.set(Math.cos(a) * 0.1, ty + 0.07, Math.sin(a) * 0.1); k.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); g.add(k); }
      g.add(at(new T.Mesh(new T.TorusGeometry(0.1, 0.03, 8, 20).rotateX(PI / 2), cm), 0, ty + 0.01, 0));
    } else if (o.cap) {
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, d = V(Math.cos(a) * 0.9, 0.5, Math.sin(a) * 0.9), l = leaf(0.36, 0.26, GR, { curl: -0.3, fold: 0.25 }); at(l, 0, ty + 0.03, 0); orient(l, d, V(0, 1, 0)); g.add(l); }
      g.add(stalk([[0, ty, 0], [0.01, ty + 0.07, 0], [0.03, ty + 0.12, 0]], 0.022, BRN));
    } else g.add(sprig(0, ty, 0.2, o.leaf));
    return g;
  }

  /* ---------- strawberry ---------- */
  function strawberry(c) {
    const g = grp(), pts = [[0, -0.5], [0.12, -0.48], [0.28, -0.38], [0.4, -0.16], [0.44, 0.06], [0.4, 0.26], [0.26, 0.38], [0.1, 0.4], [0, 0.39]], pr = profile(pts, 60), geo = new T.LatheGeometry(pr, 56);
    const tip = C(mixc(c, '#FF9C7A', 0.35)), top = C(mixc(c, '#F8D0B8', 0.3));
    paint(geo, c, (col, x, y) => { col.lerp(tip, sstep(-0.3, -0.5, y) * 0.7); col.lerp(top, sstep(0.22, 0.4, y) * 0.8); });
    weld(geo); g.add(new T.Mesh(geo, vcol({ roughness: 0.28, clearcoat: 0.8 })));
    const list = [], q = new T.Quaternion(), up = V(0, 1, 0), sc = C('#FFE9A0');
    fib(60).forEach((d) => { const y = -0.5 + (d.y + 1) / 2 * 0.88; if (y > 0.31) return; const r = radAt(pr, y), a = Math.atan2(d.z, d.x), n = V(Math.cos(a), 0.3 - y * 0.5, Math.sin(a)).normalize(); q.setFromUnitVectors(up, n); list.push({ p: V(Math.cos(a) * r, y, Math.sin(a) * r).addScaledVector(n, 0.004), q: q.clone(), sx: 0.017, sy: 0.03, sz: 0.017, c: sc }); });
    g.add(beads(list, mat('#ffffff', { roughness: 0.4, clearcoat: 0.5 }), 8));
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2, l = leaf(0.32, 0.16, GR2, { curl: -0.3, fold: 0.25 }); at(l, 0, 0.4, 0); orient(l, V(Math.cos(a) * 0.9, 0.5, Math.sin(a) * 0.9), V(0, 1, 0)); g.add(l); }
    g.add(stalk([[0, 0.38, 0], [0.01, 0.46, 0], [0.04, 0.53, 0]], 0.02, '#4F9A45'));
    return g;
  }

  /* ---------- blueberries / cranberries: a trio with little crowns ---------- */
  function berries(c) {
    const g = grp(), bm = mat(c, { roughness: 0.5, clearcoat: 0.3, sheen: 0.6, sheenColor: C(mixc(c, '#ffffff', 0.5)) }), dk = shade(c, -0.3);
    [[0.25, -0.17, 0.04, 0.27], [-0.25, -0.15, 0, 0.27], [0, 0.2, 0.0, 0.29]].forEach(([x, y, z, r]) => {
      const b = new T.Group(); b.position.set(x, y, z); b.add(ball(r, bm, 1, 0.96, 1));
      const n = V(0.1, 0.62, 0.78).normalize(), cr = star(r * 0.3, r * 0.14, 5, dk, 0.02); cr.position.copy(n.clone().multiplyScalar(r * 0.97)); facing(cr, n); b.add(cr);
      const rg = new T.Mesh(new T.TorusGeometry(r * 0.3, r * 0.045, 8, 20), matte(dk)); rg.position.copy(n.clone().multiplyScalar(r * 0.97)); facing(rg, n); b.add(rg);
      g.add(b);
    });
    const l = leaf(0.3, 0.15, GR, { curl: 0.2 }); at(l, 0.02, 0.44, 0); l.rotation.z = -0.9; g.add(l);
    return g;
  }

  /* ---------- raspberry · blackberry · blue raz: a cluster of tiny beads ---------- */
  function drupes(c) {
    const g = grp(), rn = rng(7), list = [], dk = shade(c, -0.1), lt = shade(c, 0.08);
    fib(54).forEach((d) => { const k = 1 + 0.12 * d.y, p = V(d.x * 0.3 * k, d.y * 0.37 - 0.02, d.z * 0.3 * k); const col = C(rn() > 0.5 ? c : lt); col.lerp(C(dk), rn() * 0.3); list.push({ p, r: 0.088, c: col }); });
    g.add(beads(list, mat('#ffffff', { roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.15 }), 14));
    g.add(new T.Mesh(new T.SphereGeometry(0.29, 20, 14), matte(shade(c, -0.18))));
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, l = leaf(0.24, 0.1, GR2, { curl: -0.4, fold: 0.3 }); at(l, 0, 0.33, 0); orient(l, V(Math.cos(a) * 0.9, 0.45, Math.sin(a) * 0.9), V(0, 1, 0)); g.add(l); }
    g.add(stalk([[0, 0.33, 0], [0.01, 0.4, 0], [0.03, 0.46, 0]], 0.018, '#5A9A45'));
    return g;
  }
  function mixberry() {
    const g = grp(), a = drupes('#D6336C'), b = berries('#4B58C8'); a.scale.setScalar(0.7); at(a, -0.22, -0.04, 0); b.scale.setScalar(0.62); at(b, 0.24, -0.1, 0.12); g.add(a); g.add(b); return g;
  }

  /* ---------- grapes ---------- */
  function grapes(c) {
    const g = grp(), rn = rng(11), list = [], lt = shade(c, 0.1), dk = shade(c, -0.1);
    const push = (x, y, z, r) => { const col = C(rn() > 0.5 ? c : lt); col.lerp(C(dk), rn() * 0.25); list.push({ p: V(x, y, z), r, c: col }); };
    for (let k = 0; k < 6; k++) { const y = 0.24 - k * 0.115, rho = 0.25 * (1 - k / 6.4), n = k === 5 ? 1 : Math.max(3, Math.round(rho * TAU / 0.2)); for (let i = 0; i < n; i++) { const a = i / n * TAU + k * 0.7; push(k === 5 ? 0 : Math.cos(a) * rho, y, k === 5 ? 0 : Math.sin(a) * rho, 0.118); } }
    push(0, 0.1, 0, 0.12); push(0, -0.06, 0, 0.11);
    g.add(beads(list, mat('#ffffff', { roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 }), 18));
    g.add(stalk([[0, 0.3, 0], [0.02, 0.4, 0], [0.07, 0.5, 0]], 0.022, BRN));
    const l = leaf(0.34, 0.24, GR, { curl: 0.2 }); at(l, 0.03, 0.4, 0); l.rotation.z = -1.1; l.rotation.y = 0.3; g.add(l);
    return g;
  }

  /* ---------- cherries ---------- */
  function cherry(c) {
    const g = grp(), m = mat(c, { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 });
    [[-0.2, -0.2, 0, 1], [0.24, -0.24, 0.04, 1]].forEach(([x, y, z], i) => {
      const geo = spun([[0, -0.27], [0.15, -0.265], [0.26, -0.15], [0.28, 0.03], [0.2, 0.2], [0.08, 0.26], [0.02, 0.22], [0, 0.2]]);
      const b = new T.Mesh(weld(geo), m); b.position.set(x, y, z); g.add(b);
      g.add(stalk([[x, y + 0.2, z], [x * 0.7, y + 0.5, z * 0.5], [x * 0.25, y + 0.78 + i * 0.01, 0]], 0.014, '#6E7B3A'));
    });
    const l = leaf(0.3, 0.16, GR, { curl: 0.3 }); at(l, 0.0, 0.54, 0); l.rotation.z = -0.9; g.add(l);
    return g;
  }

  /* ---------- banana: a ridged tube bent into a smile ---------- */
  function banana(c) {
    const g = grp(), pts = [], N = 40, R = 0.56, span = 1.8;
    for (let i = 0; i <= N; i++) { const t = i / N, r = 0.12 * Math.pow(Math.max(0.001, Math.sin(PI * (0.04 + 0.92 * t))), 0.5) * (1 - 0.12 * t); pts.push(new T.Vector2(i === 0 || i === N ? 0 : r, t - 0.5)); }
    const geo = new T.LatheGeometry(pts, 30), p = geo.attributes.position, body = C(c), stalkC = C('#7C8A3A'), nub = C('#4A3A22'), col = new Float32Array(p.count * 3), tmp = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ph = Math.atan2(z, x), k = 1 + 0.07 * Math.cos(ph * 5), t = y + 0.5, th = (t - 0.5) * span;
      const lx = x * k, lz = z * k, ox = R * Math.sin(th) + lx * Math.sin(th), oy = -R * Math.cos(th) + R * 0.5 - lx * Math.cos(th);
      p.setXYZ(i, ox, oy * 1.0, lz);
      tmp.copy(body).lerp(stalkC, sstep(0.86, 0.95, t)).lerp(nub, sstep(0.05, 0.0, t)); col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3)); weld(geo);
    const bm = new T.Mesh(geo, vcol({ roughness: 0.4, clearcoat: 0.5 })); bm.rotation.z = -0.15; g.add(bm);
    return g;
  }

  /* ---------- pineapple: diamond-patterned body, spiky crown ---------- */
  function pineapple(c) {
    const g = grp(), geo = new T.LatheGeometry(profile([[0, -0.45], [0.2, -0.43], [0.33, -0.32], [0.38, -0.1], [0.37, 0.12], [0.3, 0.3], [0.12, 0.4], [0, 0.41]], 70), 72);
    const lo = C(shade(c, -0.28)), mid = C(shade(c, -0.05));
    const cell = (a, y) => Math.sin(a * 7 + y * 17) * Math.sin(a * 7 - y * 17);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-4) continue; const k = 1 + 0.045 * cell(Math.atan2(z, x), y); p.setXYZ(i, x * k, y, z * k); }
    weld(geo);
    paint(geo, c, (col, x, y, z, r, a) => { const w = cell(a, y); col.lerp(lo, sstep(0.1, -0.7, w) * 0.85); col.lerp(mid, sstep(0.6, 1, w) * 0.3); col.lerp(C('#E8A53A'), sstep(-0.15, -0.45, y) * 0.35); });
    g.add(new T.Mesh(geo, vcol({ roughness: 0.45, clearcoat: 0.35 })));
    [[11, 0.6, 0.12, 0.15, 0.0], [9, 0.46, 0.3, 0.15, 0.2], [7, 0.34, 0.55, 0.14, 0.5]].forEach(([n, len, tilt, wd, off], ri) => {
      for (let i = 0; i < n; i++) { const a = i / n * TAU + off + ri * 0.5, l = leaf(len, wd, ri === 1 ? '#3E9B52' : GR, { curl: -0.18, fold: 0.7 }); at(l, 0, 0.38, 0); orient(l, V(Math.cos(a) * Math.sin(tilt + 0.15), Math.cos(tilt + 0.15), Math.sin(a) * Math.sin(tilt + 0.15)), V(Math.cos(a), 0, Math.sin(a))); g.add(l); }
    });
    return g;
  }

  /* ---------- mango ---------- */
  function mango(c) {
    const g = grp(), geo = spun([[0, -0.42], [0.2, -0.43], [0.36, -0.29], [0.43, -0.02], [0.38, 0.25], [0.2, 0.4], [0, 0.42]]);
    const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = (y + 0.42) / 0.84; p.setX(i, p.getX(i) + 0.1 * Math.sin(t * PI)); p.setZ(i, p.getZ(i) * 0.84); }
    weld(geo);
    const red = C('#FF5A3C'), grn = C('#9CC24A');
    paint(geo, c, (col, x, y, z) => { const n = Math.hypot(x, y, z) || 1; col.lerp(red, clamp(((x * 0.85 + z * 0.3) / n - 0.05) / 0.7, 0, 1) * 0.55); col.lerp(grn, sstep(0.18, 0.42, y) * 0.5); });
    const m = new T.Mesh(geo, vcol({ roughness: 0.34, clearcoat: 0.7 })); m.rotation.z = -0.4; g.add(m);
    const l = leaf(0.3, 0.15, GR, { curl: 0.25 }); at(l, 0.0, 0.42, 0); l.rotation.z = 0.5; l.rotation.y = 0.3; g.add(l);
    g.add(stalk([[0.0, 0.38, 0], [0.0, 0.43, 0], [0.01, 0.47, 0]], 0.022, BRN));
    return g;
  }

  /* ---------- pear ---------- */
  function pear(c) {
    const g = grp(), geo = spun([[0, -0.47], [0.2, -0.45], [0.38, -0.32], [0.43, -0.12], [0.34, 0.08], [0.2, 0.26], [0.14, 0.42], [0.07, 0.5], [0, 0.5]]);
    const bl = C('#F2A66B'); paint(geo, c, (col, x, y, z) => { const n = Math.hypot(x, y, z) || 1; col.lerp(bl, clamp(((x * 0.6 + z * 0.7) / n - 0.1) / 0.7, 0, 1) * 0.35 * sstep(0.2, -0.3, y)); });
    weld(geo); g.add(new T.Mesh(geo, vcol({ roughness: 0.4, clearcoat: 0.45 })));
    g.add(sprig(0, 0.49, 0.18, GR)); return g;
  }

  /* ---------- lemon (and "citrus") ---------- */
  function lemon(c) {
    const g = grp(), geo = spun([[0, -0.55], [0.06, -0.52], [0.2, -0.43], [0.34, -0.22], [0.39, 0], [0.34, 0.22], [0.2, 0.43], [0.06, 0.52], [0, 0.55]]);
    bump(geo, (r, y, a) => 1 + 0.012 * Math.sin(a * 29) * Math.sin(y * 33));
    const m = new T.Mesh(geo, mat(c, { roughness: 0.42, clearcoat: 0.45 })); g.add(m);
    const l = leaf(0.28, 0.15, GR, { curl: 0.2 }); at(l, 0.0, 0.5, 0); l.rotation.z = -0.8; g.add(l);
    g.rotation.z = 0.95; const o = grp(); o.add(g); return o;
  }

  /* ---------- cut fruit: a half with the flat drawing as its cut face, plus a whole one ---------- */
  const CUTS = { lime: '#5FA83A', orange: '#FF8F1F', grapefruit: '#F4A29C', kiwi: '#8A6038', guava: '#9CCB5A', passion: '#7A3FA0', dragon: '#E5398C', cantaloupe: '#B9D88A', honeydew: '#9CCF6A', coconut: '#7A4A2B' };
  function face(name, R, flesh, sx, sy) {
    const t = TX[name], side = R * 2 * (22 / 18);
    const m = t ? mat('#ffffff', { map: t, transparent: true, alphaTest: 0.04, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.25, emissive: C('#ffffff'), emissiveMap: t, emissiveIntensity: 0.12 }) : mat(flesh || '#ffffff');
    const o = new T.Mesh(t ? new T.PlaneGeometry(side, side) : new T.CircleGeometry(R * 0.9, 40), m); o.position.z = 0.004; o.scale.set(sx || 1, sy || 1, 1); return o;
  }
  function cutFruit(name) {
    const g = grp(), rind = CUTS[name], R = 0.42, half = grp(), coco = name === 'coconut', kiwi = name === 'kiwi';
    const rm = matte(rind, { roughness: coco ? 0.95 : 0.55, clearcoat: coco || kiwi ? 0 : 0.25, side: T.DoubleSide });
    half.add(new T.Mesh(new T.SphereGeometry(R, 44, 22, 0, TAU, 0, PI / 2).rotateX(-PI / 2), rm)); half.add(face(name, R, '#ffffff'));
    half.rotation.set(0.1, -0.5, 0); half.position.set(-0.1, 0.06, 0); g.add(half);
    const whole = grp(), wr = 0.25, wg = new T.SphereGeometry(wr, 32, 22);
    if (name === 'cantaloupe') paint(wg, rind, (c, x, y, z, r, a) => { if (Math.abs(Math.sin(a * 9)) < 0.14 || Math.abs(Math.sin(y * 22)) < 0.1) c.lerp(C('#E9DDB0'), 0.8); });
    const wm = name === 'cantaloupe' ? vcol({ roughness: 0.6, clearcoat: 0.1 }) : matte(rind, { roughness: coco ? 0.95 : 0.5, clearcoat: coco || kiwi ? 0 : 0.3 });
    const wb = new T.Mesh(wg, wm); if (kiwi || name === 'guava') wb.scale.set(0.9, 1.15, 0.9); whole.add(wb);
    if (name === 'dragon') { const cm = matte('#7BC24A', { roughness: 0.6 }); fib(22).forEach((d) => { const k = new T.Mesh(new T.ConeGeometry(0.035, 0.11, 6), cm); k.position.copy(d.clone().multiplyScalar(wr * 0.98)); orient(k, d, V(0, 1, 0)); whole.add(k); }); }
    if (name === 'lime' || name === 'orange' || name === 'grapefruit') { const l = leaf(0.2, 0.11, GR, { curl: 0.2 }); at(l, 0, wr * 0.95, 0); l.rotation.z = -0.9; whole.add(l); }
    if (name === 'coconut') whole.add(at(new T.Mesh(new T.SphereGeometry(0.05, 12, 8), matte('#3A2414')), 0.12, 0.17, 0.12));
    whole.position.set(0.3, -0.19, 0.22); g.add(whole);
    return g;
  }
  function papaya() {
    const g = grp(), R = 0.46, half = grp();
    const dome = new T.Mesh(new T.SphereGeometry(R, 44, 22, 0, TAU, 0, PI / 2).rotateX(-PI / 2), matte('#B7D857', { roughness: 0.5, clearcoat: 0.3, side: T.DoubleSide })); dome.scale.set(12.5 / 18, 1, 0.55); half.add(dome);
    half.add(face('papaya', R, '#FF9B4A', 1, 1)); half.rotation.set(0.1, -0.45, 0.2); g.add(half); return g;
  }

  /* ---------- watermelon wedge ---------- */
  function wedge() {
    const g = grp(), R = 0.5, D = 0.36;
    const half = (r) => { const s = new T.Shape(); s.absarc(0, 0, r, PI, TAU, false); s.closePath(); return s; };
    const ring = (r0, r1) => { const s = new T.Shape(); s.absarc(0, 0, r1, PI, TAU, false); s.lineTo(r0, 0); s.absarc(0, 0, r0, TAU, PI, true); s.closePath(); return s; };
    const ex = (s, d, b) => { const e = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 40 }); e.translate(0, 0, -d / 2); return e; };
    g.add(new T.Mesh(ex(half(R - 0.075), D, 0.012), mat('#FF5A6E', { roughness: 0.32, clearcoat: 0.7 })));
    g.add(new T.Mesh(ex(ring(R - 0.075, R - 0.04), D, 0.01), matte('#F4F7E6', { roughness: 0.6 })));
    g.add(new T.Mesh(ex(ring(R - 0.04, R), D, 0.012), mat('#3E9A55', { roughness: 0.4, clearcoat: 0.5 })));
    const sm = mat('#241616', { roughness: 0.3, clearcoat: 0.8 }), q = new T.Quaternion();
    const seeds = [[-0.22, -0.13, 15], [0, -0.2, 0], [0.22, -0.13, -15], [-0.1, -0.33, 8], [0.12, -0.34, -8], [-0.31, -0.02, 20], [0.31, -0.02, -20]].map(([x, y, r]) => ({ p: V(x, y, D / 2 + 0.012), q: q.clone().setFromEuler(new T.Euler(0, 0, r * PI / 180)), sx: 0.026, sy: 0.05, sz: 0.012 }));
    g.add(beads(seeds, sm, 10));
    g.rotation.set(0.12, -0.45, 0); const o = grp(); o.add(g); return o;
  }

  /* ---------- lychee ---------- */
  function lychee() {
    const g = grp(), geo = new T.SphereGeometry(0.29, 56, 40);
    const cell = (a, y) => Math.cos(a * 10) * Math.cos(y * 22);
    bump(geo, (r, y, a) => 1 + 0.03 * cell(a, y));
    const lo = C('#B83A4C'); paint(geo, '#E85A6A', (col, x, y, z, r, a) => { col.lerp(lo, sstep(0.2, -0.9, cell(a, y)) * 0.8); });
    const red = new T.Mesh(geo, vcol({ roughness: 0.5, clearcoat: 0.3 })); at(red, -0.2, -0.1, 0); g.add(red);
    g.add(at(stalk([[0, 0.27, 0], [0.01, 0.33, 0], [0.04, 0.38, 0]], 0.018, '#6B5A2A'), -0.2, -0.1, 0));
    const peeled = ball(0.25, mat('#FFF7EC', { roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.4, sheenColor: C('#ffffff') })); at(peeled, 0.24, 0.1, 0.06); g.add(peeled);
    g.add(at(ball(0.07, matte('#5C331E', { roughness: 0.4, clearcoat: 0.6 }), 0.9, 1.25, 0.9), 0.26, 0.31, 0.08));
    const l = leaf(0.24, 0.12, GR, { curl: 0.3 }); at(l, -0.18, 0.2, 0); l.rotation.z = 0.9; g.add(l);
    return g;
  }

  /* ---------- Korean melon: yellow, pale stripes ---------- */
  function koreanMelon(c) {
    const g = grp(), geo = spun([[0, -0.47], [0.14, -0.45], [0.3, -0.3], [0.36, -0.02], [0.3, 0.26], [0.14, 0.43], [0, 0.45]]), st = C('#FFF3C2');
    paint(geo, c, (col, x, y, z, r, a) => { const s = Math.abs(Math.sin(a * 5)); col.lerp(st, sstep(0.17, 0.05, s) * 0.85); });
    weld(geo); g.add(new T.Mesh(geo, vcol({ roughness: 0.38, clearcoat: 0.55 })));
    g.add(sprig(0, 0.44, 0.17, GR)); return g;
  }

  /* ---------- fig ---------- */
  function fig(c) {
    const g = grp(), geo = spun([[0, -0.44], [0.2, -0.42], [0.34, -0.28], [0.4, -0.05], [0.33, 0.17], [0.18, 0.33], [0.1, 0.45], [0.06, 0.52], [0, 0.52]]), lt = C(shade(c, 0.22)), neck = C('#7C6A8A');
    paint(geo, c, (col, x, y, z, r, a) => { col.lerp(lt, sstep(0.55, 1, Math.abs(Math.sin(a * 6.5))) * 0.4); col.lerp(neck, sstep(0.1, 0.4, y) * 0.55); });
    weld(geo); g.add(new T.Mesh(geo, vcol({ roughness: 0.45, clearcoat: 0.4 })));
    g.add(stalk([[0, 0.5, 0], [0.01, 0.57, 0], [0.04, 0.62, 0]], 0.022, '#6E7B3A')); return g;
  }

  /* ---------- mixed fruit & two-fruit mixes ---------- */
  function basket() {
    const g = grp(), a = round('#E8453C', { leaf: GR }), o = round('#FF9A2E', { cap: GR }), b = berries('#5B6BD6');
    a.scale.setScalar(0.62); at(a, -0.24, 0.04, -0.04); o.scale.setScalar(0.58); at(o, 0.26, 0.0, 0.0); b.scale.setScalar(0.5); at(b, 0.0, -0.27, 0.3);
    g.add(a); g.add(o); g.add(b); return g;
  }
  function mixpair(sa, sb) {
    const g = grp(), a = build(sa), b = build(sb);
    const fa = fit(a, 0.82), fb = fit(b, 0.82); at(fa, -0.2, 0.0, -0.06); fa.rotation.y = 0.3; at(fb, 0.2, -0.02, 0.14); fb.rotation.y = -0.3; g.add(fa); g.add(fb); return g;
  }

  /* ---------- classics ---------- */
  function mint(c) {
    const g = grp(); g.add(stalk([[0, -0.5, 0], [0.02, -0.15, 0], [0, 0.25, 0], [-0.01, 0.5, 0]], 0.018, '#3F9A5E'));
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1, len = 0.5 - i * 0.04, l = leaf(len, len * 0.62, i % 2 ? shade(c, 0.1) : c, { curl: 0.25, fold: 0.7 });
      at(l, 0, -0.34 + i * 0.15, 0); l.rotation.z = -side * 1.05; l.rotation.y = i * 0.8; g.add(l);
    }
    const t1 = leaf(0.26, 0.15, shade(c, 0.12), { curl: 0.2 }); at(t1, 0, 0.5, 0); t1.rotation.z = 0.35; g.add(t1);
    const t2 = leaf(0.26, 0.15, c, { curl: 0.2 }); at(t2, 0, 0.5, 0); t2.rotation.z = -0.35; t2.rotation.y = 0.5; g.add(t2);
    return g;
  }
  function snow(c) {
    const g = grp(), m = mat(c, { roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.86, emissive: C(c), emissiveIntensity: 0.28, flatShading: true });
    for (let i = 0; i < 3; i++) {
      const arm = grp(), bar = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1.0, 6), m); arm.add(bar);
      [1, -1].forEach((s) => { [0.22, 0.38].forEach((d, j) => [1, -1].forEach((sd) => { const br = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.2 - j * 0.05, 6), m); br.position.set(sd * 0.07 * (2 - j), s * d, 0); br.rotation.z = -sd * s * 1.05; arm.add(br); })); const tip = new T.Mesh(new T.OctahedronGeometry(0.06), m); tip.position.y = s * 0.5; arm.add(tip); });
      arm.rotation.z = i * PI / 3; g.add(arm);
    }
    g.add(new T.Mesh(new T.OctahedronGeometry(0.11), mat('#ffffff', { emissive: C('#ffffff'), emissiveIntensity: 0.35, roughness: 0.1 })));
    return g;
  }
  function leafy(c) {
    const g = grp(), geo = new T.PlaneGeometry(1, 1, 14, 30), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getY(i) + 0.5, hw = 0.3 * Math.pow(Math.max(0, Math.sin(PI * Math.pow(u, 0.85))), 0.8), x = p.getX(i) * 2 * hw; p.setXYZ(i, x, (u - 0.5) * 1.1, 0.16 * u * (1 - u) * 2 + 0.035 * Math.sin(u * 14 + Math.abs(x) * 12) * Math.abs(x) * 3 - 0.18 * Math.abs(x)); }
    geo.computeVertexNormals();
    const vein = C(shade(c, -0.18)), lite = C(shade(c, 0.1));
    paint(geo, c, (col, x, y) => { const u = y / 1.1 + 0.5, t = u * 8 - Math.abs(x) * 5.5, f = Math.abs(t - Math.round(t)); col.lerp(vein, sstep(0.1, 0.0, Math.abs(x)) * 0.85); col.lerp(vein, sstep(0.1, 0.02, f) * 0.5 * (1 - sstep(0.22, 0.3, Math.abs(x)) * 0.0)); col.lerp(lite, sstep(0.3, 0.5, f) * 0.1); });
    g.add(new T.Mesh(geo, vcol({ side: T.DoubleSide, roughness: 0.7, clearcoat: 0.1 })));
    g.add(stalk([[0, -0.57, 0.05], [0, -0.2, 0.04], [0, 0.2, 0.06], [0.0, 0.5, 0.02]], 0.017, shade(c, -0.25)));
    g.rotation.set(-0.2, 0.2, 0.25); const o = grp(); o.add(g); return o;
  }
  function beanOne(c) {
    const geo = new T.SphereGeometry(1, 40, 30), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 0.32, y = p.getY(i) * 0.45, z = p.getZ(i) * 0.24, cx = 0.05 * Math.sin(y * 9), d = Math.abs(x - cx); p.setXYZ(i, x, y, z - (z > 0 ? 0.06 * Math.exp(-Math.pow(d / 0.035, 2)) * (1 - Math.pow(y / 0.45, 2)) : 0)); }
    weld(geo); return new T.Mesh(geo, mat(c, { roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.12 }));
  }
  function bean(c) {
    const g = grp(), a = beanOne(c), b = beanOne(shade(c, -0.05));
    a.rotation.set(0.2, -0.3, -0.5); at(a, -0.12, 0.12, 0.1); b.rotation.set(0.3, 0.3, 0.9); at(b, 0.2, -0.2, 0); g.add(a); g.add(b); return g;
  }
  function cone(c) {
    const g = grp(), wf = new T.ConeGeometry(0.3, 0.68, 40, 1, true).rotateX(PI), wp = wf.attributes.position, wc = new Float32Array(wp.count * 3), t = new T.Color(), tan = C('#E9B26B'), line = C('#B8832F');
    for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), y = wp.getY(i), z = wp.getZ(i), a = Math.atan2(z, x), w = Math.min(Math.abs(Math.sin(a * 5 + y * 13)), Math.abs(Math.sin(a * 5 - y * 13))); t.copy(tan).lerp(line, sstep(0.22, 0.0, w) * 0.9); wc[i * 3] = t.r; wc[i * 3 + 1] = t.g; wc[i * 3 + 2] = t.b; }
    wf.setAttribute('color', new T.BufferAttribute(wc, 3)); wf.translate(0, -0.2, 0);
    g.add(new T.Mesh(wf, vcol({ side: T.DoubleSide, roughness: 0.75 })));
    const cream = mat(c, { roughness: 0.5, clearcoat: 0.3 });
    g.add(at(ball(0.3, cream), 0, 0.17, 0));
    g.add(at(new T.Mesh(new T.TorusGeometry(0.28, 0.065, 14, 40).rotateX(PI / 2), cream), 0, 0.1, 0));
    g.add(at(ball(0.085, mat('#E3384F', { roughness: 0.2, clearcoat: 1 })), 0.02, 0.5, 0));
    g.add(stalk([[0.02, 0.57, 0], [0.04, 0.64, 0], [0.09, 0.68, 0]], 0.01, '#6E7B3A'));
    return g;
  }
  function fizz(c) {
    const g = grp(), glass = mat('#ffffff', { transparent: true, opacity: 0.22, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2, side: T.DoubleSide, depthWrite: false });
    const cup = new T.Mesh(new T.LatheGeometry(profile([[0.2, -0.44], [0.24, -0.44], [0.3, 0.1], [0.33, 0.44], [0.335, 0.46]], 12), 44), glass); cup.renderOrder = 3; g.add(cup);
    const liq = new T.Mesh(new T.LatheGeometry([[0, -0.41], [0.2, -0.41], [0.25, -0.38], [0.3, 0.1], [0.32, 0.34], [0, 0.34]].map((q) => new T.Vector2(q[0], q[1])), 44), mat(c, { roughness: 0.2, clearcoat: 0.9 })); g.add(liq);
    const foam = mat('#F4EBDD', { roughness: 0.4, clearcoat: 0.3 }); [[0, 0.37, 0, 0.16], [0.14, 0.36, 0.08, 0.1], [-0.15, 0.36, -0.05, 0.11], [0.04, 0.4, -0.14, 0.09], [-0.06, 0.4, 0.15, 0.09]].forEach(([x, y, z, r]) => g.add(at(ball(r, foam), x, y, z)));
    g.add(stalk([[0.06, 0.0, 0], [0.12, 0.35, 0], [0.19, 0.64, 0]], 0.028, '#FF5A5A'));
    const bm = mat('#ffffff', { transparent: true, opacity: 0.55, roughness: 0.05, clearcoat: 1, depthWrite: false });
    [[-0.1, -0.1, 0.1, 0.035], [0.1, 0.05, 0.15, 0.03], [-0.05, 0.2, 0.08, 0.04], [0.12, -0.25, 0.1, 0.028], [-0.14, 0.02, -0.05, 0.025]].forEach(([x, y, z, r]) => { const b = ball(r, bm); b.renderOrder = 4; g.add(at(b, x, y, z)); });
    return g;
  }
  function question(c) {
    const g = grp(); g.add(ball(0.42, mat(c, { roughness: 0.45, clearcoat: 0.3, envMapIntensity: 0.55 })));
    const w = mat('#ffffff', { roughness: 0.25, clearcoat: 0.9, emissive: C('#ffffff'), emissiveIntensity: 0.15 }), q = grp();
    const arc = new T.Mesh(new T.TorusGeometry(0.115, 0.045, 14, 30, PI * 1.5), w); arc.rotation.z = -1.22; at(arc, 0, 0.12, 0); q.add(arc);
    q.add(at(new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.14, 14), w), 0.04, -0.04, 0));
    q.add(at(ball(0.058, w), 0.04, -0.2, 0)); q.scale.setScalar(1.15); at(q, 0, 0.02, 0.41); g.add(q); return g;
  }

  /* ---------- the table: icon name → builder ---------- */
  const BUILD = { round, strawberry, berries, drupes, mixberry, grapes, cherry, banana, pineapple, mango, pear, lemon, wedge, lychee, papaya, koreanMelon, fig, basket, mint, snow, leafy, bean, cone, fizz, question, mixpair };
  Object.keys(CUTS).forEach((n) => { BUILD[n] = () => cutFruit(n); });
  function build(spec) { return (BUILD[spec[0]] || question).apply(null, spec.slice(1)); }
  const BOOST = { lemon: 1.22, banana: 1.15, papaya: 1.12, wedge: 1.1, mint: 1.08, leafy: 1.1, bean: 1.08 };      // long or thin shapes look small next to round ones
  /* centre a model on the origin and scale it so its longest side is `size` (the extra wrapper keeps the original untouched) */
  function fit(g, size) {
    const b = new T.Box3().setFromObject(g), s = new T.Vector3(), c = new T.Vector3(); b.getSize(s); b.getCenter(c);
    const k = (size || 1) / Math.max(s.x, s.y, s.z * 0.92, 1e-3), o = grp(), inner = grp(); inner.add(g); inner.position.copy(c).multiplyScalar(-1); o.add(inner); o.scale.setScalar(k); o.userData.k = k; return o;
  }

  /* ---------- cut-fruit drawings as textures ---------- */
  function svgTex(name) {
    if (TX[name] !== undefined) return Promise.resolve(TX[name]);
    const f = A.FLAVORS.find((x) => x.ic.length === 1 && x.ic[0] === name);
    return new Promise((res) => {
      if (!f) { TX[name] = null; return res(null); }
      const svg = A.fruit(f.id, 256).replace(/ width="[^"]*" height="[^"]*"/, '').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" ');
      const img = new Image();
      img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(img, 0, 0, 256, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData.keep = true; TX[name] = t; res(t); };
      img.onerror = () => { TX[name] = null; res(null); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  const needs = (spec, out) => { out = out || []; if (spec[0] === 'mixpair') { needs(spec[1], out); needs(spec[2], out); } else if (CUTS[spec[0]] || spec[0] === 'papaya') out.push(spec[0]); return out; };

  let ensuring = null;
  function ensure() {
    if (T && A) return Promise.resolve();
    if (!ensuring) ensuring = (B.vape3d && B.vape3d.load ? B.vape3d.load() : Promise.reject(new Error('no vape3d'))).then(() => { T = window.THREE; A = B.vapeArt; }).catch((e) => { ensuring = null; throw e; });
    return ensuring;
  }
  async function make(id) {
    await ensure(); const f = A.flavorOf(id);
    await Promise.all(needs(f.ic).map(svgTex));
    return fit(build(f.ic), BOOST[f.ic[0]] || 1);
  }
  function dispose(root) {
    root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.isInstancedMesh && o.dispose) o.dispose();
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach((m) => { if (m.map && !m.map.userData.keep) m.map.dispose(); m.dispose(); });
    });
  }

  /* ---------- picker thumbnails: one tiny photo shoot per fruit, one at a time, on a single throw-away renderer ---------- */
  let rig = null, rigTimer = 0, queue = Promise.resolve();
  const THUMBS = new Map();
  function getRig(px) {
    if (rig && rig.px === px) return rig;
    if (rig) freeRig();
    const canvas = document.createElement('canvas'), renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.setSize(px, px, false); renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = T.SRGBColorSpace;
    const scene = new T.Scene(), pm = new T.PMREMGenerator(renderer), env = pm.fromScene(new T.RoomEnvironment(renderer), 0.04);
    scene.environment = env.texture;
    scene.add(new T.HemisphereLight(0xffffff, 0xd9cdb8, 0.6));
    const key = new T.DirectionalLight(0xffffff, 1.0); key.position.set(2.2, 3.4, 4.5); scene.add(key);
    const rim = new T.DirectionalLight(0xcfeede, 0.7); rim.position.set(-3, 1.5, -3); scene.add(rim);
    const cam = new T.PerspectiveCamera(26, 1, 0.1, 30); cam.position.set(0, 0.04, 3.05); cam.lookAt(0, 0, 0);
    rig = { px, canvas, renderer, scene, cam, pm, env };
    return rig;
  }
  function freeRig() { if (!rig) return; try { rig.env.dispose(); rig.pm.dispose(); rig.renderer.dispose(); rig.renderer.forceContextLoss && rig.renderer.forceContextLoss(); } catch (e) { /* gone */ } rig = null; }
  async function shoot(id, px) {
    const g = await make(id), r = getRig(px);
    g.rotation.set(0.3, -0.5, 0); r.scene.add(g); r.renderer.render(r.scene, r.cam);
    const url = r.canvas.toDataURL('image/png'); r.scene.remove(g); dispose(g);
    clearTimeout(rigTimer); rigTimer = setTimeout(freeRig, 2500);
    return url;
  }
  function thumb(id, px) {
    px = px || 144; const key = id + ':' + px;
    if (THUMBS.has(key)) return THUMBS.get(key);
    const p = (queue = queue.then(() => shoot(id, px), () => shoot(id, px)));
    THUMBS.set(key, p); p.catch(() => THUMBS.delete(key)); return p;
  }

  B.fruit3d = { available: () => !!(B.vape3d && B.vape3d.available()), make, thumb, dispose, ready: ensure };
})();
