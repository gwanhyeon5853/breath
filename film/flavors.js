/* BREATH film — the flavours rush past.
 *
 * While the caption says how many flavours there are, the app's own flavours fly through the room in 3D: its e-liquid bottles (the same solid as in
 * js/vape3d.js, with the label js/vape-art.js draws on it) and its fruits (js/fruit3d.js). They are in the opponent's own space, under its light, so some pass
 * behind it and some in front of its feet, and they throw a shadow on the wall as it does. They never cover its face or the words.
 *
 *   FLAVORS.pass(a, b)      from a to b (seconds) they rush in, drift by, and rush out again; every one of the 54 flavours comes by
 *
 * A place is written down as it is seen: where on the picture (film pixels) and how large (pixels to one unit of the model); from that comes its place in the
 * room. Everything is a pure function of the film's time.
 */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, V = window.VILLAIN, { clamp, lerp } = L, D = Math.PI / 180;

  /* ---------- who comes by: lanes, each a row of flavours on the same way through the room ---------- *
   * way: where it leads, [u, x, y, size] from u = 0 (out of sight) to u = 1 (out of sight again); gap: how far apart they are (in u); turn: how they are
   * turned at both ends of the way (in degrees); row: 'name' a bottle, '*name' the fruit */
  const LANES = [
    { way: [[0, 1400, 1520, 290], [0.5, 560, 1605, 372], [1, -380, 1530, 520]], gap: 0.235, turn: [34, -34], row: ['strawberry', '*blueberry', 'blueberry', '*mango', 'melon', '*strawberry'] },
    { way: [[0, -260, 790, 180], [0.5, 540, 740, 205], [1, 1340, 800, 240]], gap: 0.165, turn: [32, -32], row: ['*lemon', 'grape', '*cherry', 'peach', '*kiwi', 'shine-muscat', '*pineapple', 'berry', '*orange', 'strawberry-banana', '*apple', 'lime'] },
    { way: [[0, 1300, 1010, 120], [0.5, 540, 990, 132], [1, -220, 1010, 150]], gap: 0.13, turn: [30, -30], row: ['tropical', '*raspberry', 'green-apple', '*banana', 'blue-razz', '*green-grape', 'cola', '*lychee', 'yuzu', '*plum', 'mango-peach', '*fig', 'coffee'] },
    { way: [[0, -220, 1210, 140], [0.5, 540, 1190, 155], [1, 1300, 1230, 175]], gap: 0.14, turn: [30, -30], row: ['*cranberry', 'mandarin', '*pomegranate', 'grapefruit', '*pear', 'mint', '*persimmon', 'strawberry-kiwi', '*coconut', 'honeydew', '*guava', 'tobacco'] },
    { way: [[0, 1320, 1400, 190], [0.5, 540, 1420, 215], [1, -240, 1400, 250]], gap: 0.175, turn: [30, -30], row: ['citrus', 'papaya', '*dragon-fruit', '*korean-melon', 'passion-fruit', '*apricot', 'cantaloupe', '*blackberry', 'menthol', '*fruit', 'pineapple-coconut', 'other', 'vanilla'] },
  ];

  /* ---------- the e-liquid bottle: the app's own (js/vape3d.js), at the size of its flat drawing ---------- */
  const A = () => BREATH.vapeArt, name = (id) => F.tr(window.PARTS.KO[id.replace('*', '')], A().flavorOf(id.replace('*', '')).label), U = 0.011;                                  // one unit of the flat bottle in the room (the app: 1.1 x 0.01)
  const LAB = { x: 28, y0: 13, y1: 65, k: 12 };                               // the part of the flat bottle that is the label, and how finely it is drawn
  async function labelTex(T, id) {
    const a = A(), opts = { design: 'boxmod', flavor: id, flavorLabel: name(id), flat3d: true, shadow: false, hit: false, anim: false, faceless: true, bottle: true }, m = a.model(opts), w = 2 * LAB.x, h = LAB.y1 - LAB.y0;
    const d = document.createElement('div'); d.innerHTML = a.svg(opts); const s = d.querySelector('svg'), words = Array.from(d.querySelectorAll('.vc-bottle text')).map((x) => { const q = { s: x.textContent, fill: x.getAttribute('fill') }; x.remove(); return q; }); d.querySelectorAll('.vc-bottle > path[fill="none"]').forEach((x) => x.remove());      // (its outline would be a dark bar at the ends of the label)
    s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('viewBox', [m.bx - LAB.x * 1.1, m.GROUND - LAB.y1 * 1.1, w * 1.1, h * 1.1].join(' ')); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('width', w * LAB.k); s.setAttribute('height', h * LAB.k);
    const img = new Image(); await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('label ' + id)); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s)); });
    const c = document.createElement('canvas'); c.width = w * LAB.k; c.height = h * LAB.k; const g = c.getContext('2d'); g.drawImage(img, -20, 0, c.width + 40, c.height); g.drawImage(img, 0, 0);      // (twice: once a little wider, so the ends of the label have no empty rim, which would be a dark line)
    /* the name in the film's own letters (a picture inside a picture has no fonts of its own) */
    const two = words.length > 1, font = (px) => { g.font = `800 ${px * LAB.k}px "Pretendard Variable"`; }, wide = (px) => { font(px); return Math.max(...words.map((q) => g.measureText(q.s).width)) / LAB.k; }, size = two ? 6.5 : 8.6; font(size * Math.min(1, 42 / wide(size)));
    g.textAlign = 'center'; words.forEach((q, i) => { g.fillStyle = q.fill; g.fillText(q.s, LAB.x * LAB.k, (LAB.y1 - (two ? 26.4 - 6.6 * i : 21.5)) * LAB.k); });
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return [t, m];
  }
  async function bottle(T, id) {
    const [tex, m] = await labelTex(T, id), a = A(), g = new T.Group(), C = (h) => new T.Color(h), phys = (o) => new T.MeshPhysicalMaterial(o), P = (x, y) => new T.Vector2(x, y);
    const bez = (p, c, q, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return P((1 - t) * (1 - t) * p[0] + 2 * (1 - t) * t * c[0] + t * t * q[0], (1 - t) * (1 - t) * p[1] + 2 * (1 - t) * t * c[1] + t * t * q[1]); });
    const liquid = a.shade(m.liquid, -0.06, 0.12), add = (geo, mat, order) => { const o = new T.Mesh(geo, mat); o.userData.order = order; g.add(o); return o; };
    const dark = phys({ color: C('#2C3438'), roughness: 0.3, metalness: 0.3, clearcoat: 0.6 });
    add(new T.LatheGeometry([P(0, 1.6), P(15, 1.6)].concat(bez([15, 1.6], [24.6, 1.6], [24.6, 12], 8), [P(24.6, 72.56), P(0, 72.56)]), 48), phys({ color: C(liquid), roughness: 0.16, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.08, envMapIntensity: 0.4, emissive: C(liquid), emissiveIntensity: 0.24, transparent: true, opacity: 0.94, depthWrite: false }), 0);
    add(new T.LatheGeometry([P(0, 0), P(15, 0)].concat(bez([15, 0], [27, 0], [27, 12], 8), [P(27, 62)], bez([27, 62], [27, 76], [12, 80], 8), [P(10, 84), P(0, 84)]), 56), phys({ color: C('#ffffff'), transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.7, depthWrite: false, side: T.DoubleSide }), 2);
    { const q = new T.CylinderGeometry(12, 12, 23, 36); q.translate(0, 92.5, 0); add(q, dark, 0); } { const q = new T.CylinderGeometry(2, 3.4, 15, 20); q.translate(0, 111.5, 0); add(q, dark, 0); }
    /* the label, wrapped round its front: seen from straight ahead it is the flat drawing */
    const arc = 1.38, lab = new T.CylinderGeometry(27.6, 27.6, 50, 40, 1, true, -arc, arc * 2); lab.translate(0, 39, 0);
    { const p = lab.attributes.position, uv = lab.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + LAB.x) / (2 * LAB.x), (p.getY(i) - LAB.y0) / (LAB.y1 - LAB.y0)); }
    add(lab, phys({ map: tex, transparent: true, alphaTest: 0.02, roughness: 0.6, metalness: 0, clearcoat: 0.2, clearcoatRoughness: 0.4, envMapIntensity: 0.35, emissive: new T.Color(0xffffff), emissiveMap: tex, emissiveIntensity: 0.22, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 1);
    g.children.forEach((o) => o.geometry.translate(0, -56, 0)); const o = new T.Group(); g.scale.setScalar(U); o.add(g); o.userData.free = () => { tex.dispose(); g.children.forEach((q) => { q.geometry.dispose(); q.material.dispose(); }); }; return o;
  }
  async function fruit(T, id) {
    const g = await BREATH.fruit3d.make(id), o = new T.Group(), crown = id === 'persimmon' || id === 'fruit' ? 4 : 0; let n = 0; g.scale.multiplyScalar(0.92);
    /* the persimmon's four crown leaves lie half inside it, which shows from above: up a little (the app's own model stays as it is) */
    if (crown) g.traverse((m) => { if (m.isMesh && m.geometry.attributes.position.count === 105 && Math.abs(m.position.x) < 1e-6 && Math.abs(m.position.y - 0.2904) < 0.002) { m.position.y += 0.04; n++; } }); if (n !== crown) console.error('[film flavours] ' + id + ': ' + n + ' crown leaves');
    o.add(g); o.userData.free = () => BREATH.fruit3d.dispose(g); return o;
  }

  const FLAT = new Set(['kiwi', 'orange', 'coconut', 'guava', 'dragon-fruit', 'persimmon', 'fruit', 'blueberry']);      // these turn only a little: the cut ones, and those whose leaves look torn from above

  /* ---------- the way through the room ---------- */
  let win = null, root = null, all = [], T = null;
  const along = (way, u) => { u = clamp(u); let i = 0; while (i < way.length - 2 && u > way[i + 1][0]) i++; const at = (k) => way[clamp(k, 0, way.length - 1)], a = at(i), b = at(i + 1), f = (u - a[0]) / (b[0] - a[0]); return [1, 2, 3].map((k) => { const s0 = i ? (b[k] - at(i - 1)[k]) / 2 : b[k] - a[k], s1 = i < way.length - 2 ? (at(i + 2)[k] - a[k]) / 2 : b[k] - a[k], f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * a[k] + (f3 - 2 * f2 + f) * s0 + (3 * f2 - 2 * f3) * b[k] + (f3 - f2) * s1; }); };
  /* fast at both ends, slow in the middle (slow: how fast it is there, 1 = as on average; rush: how sudden the change is) */
  const flow = (x, slow, rush) => { const q = 2 * x - 1; return lerp(0.5 + 0.5 * Math.sign(q) * Math.abs(q) ** rush, x, slow); };
  const FLAVORS = (window.FLAVORS = {
    LANES, slow: 0.34, rush: 4,
    pass(a, b) {
      const all54 = new Set(A().FLAVORS.map((f) => f.id)); LANES.forEach((l) => l.row.forEach((id) => all54.delete(id.replace('*', '')))); if (all54.size) console.error('[film flavours] missing: ' + [...all54]);
      win = [a, b]; MARK('flavors', a, { len: b - a }); F.extraText.push(LANES.flatMap((l) => l.row.map((id) => name(id))).join(''));
      const d = b - a; F.scene({ id: 'flavors', start: a, end: b, pre: 0, post: 0, z: 21, uses3d: true, enter, exit, blurOwn: true, blur: [[0, d * 0.2, 96], [d * 0.83, d, 96]] });      // (a blur only where they are fast: the slow middle stays sharp)
    },
    /* when each of them comes through the middle of the picture (for the sound) */
    mids: () => LANES.flatMap((l, k) => { const total = 1 + (l.row.length - 1) * l.gap; return l.row.map((id, i) => { let a = 0, b = 1; for (let n = 0; n < 30; n++) { const m = (a + b) / 2; if (flow(m, FLAVORS.slow, FLAVORS.rush) * total < 0.5 + i * l.gap) a = m; else b = m; } return { k, id, fruit: id[0] === '*', t: win[0] + a * (win[1] - win[0]), way: Math.sign(l.way[2][1] - l.way[0][1]) }; }); }).sort((p, q) => p.t - q.t),
    /* the places of everything at one moment */
    at(t) {
      if (!win) return []; const x = (t - win[0]) / (win[1] - win[0]); if (x <= 0 || x >= 1) return [];
      const out = []; LANES.forEach((l, k) => { const total = 1 + (l.row.length - 1) * l.gap, q = flow(x, FLAVORS.slow, FLAVORS.rush) * total; l.row.forEach((id, i) => { const u = q - i * l.gap; if (u <= 0 || u >= 1) return; const p = along(l.way, u); out.push({ k, i, id, u, x: p[0], y: p[1], s: p[2] }); }); }); return out;
    },
  });
  async function enter() {
    await BREATH.vape3d.load(); T = window.THREE; root = new T.Group(); all = [];
    await Promise.all(LANES.flatMap((l, k) => l.row.map(async (id, i) => { const isF = id[0] === '*', o = isF ? await fruit(T, id.slice(1)) : await bottle(T, id); o.visible = false; all.push({ k, i, o, isF, id: id.replace('*', '') }); root.add(o); })));
    all.sort((a, b) => a.k - b.k || a.i - b.i);
  }
  function exit() { if (!root) return; if (root.parent) root.parent.remove(root); all.forEach((q) => q.o.userData.free()); root = null; all = []; }

  V.others.push((s, t) => {
    if (!root) return; if (root.parent !== s.scene) s.scene.add(root); root.position.set(s.x, s.floor, 0);
    /* the opponent's camera (film/vape3d-film.js, posed): it stands low and looks up */
    const p = V.poseAt(t).pose, half = Math.tan((p.fov * D) / 2), far = F.H / 2 / p.px / half, f = F.H / 2 / half, c = Math.cos(p.tilt), n = Math.sin(p.tilt), mid = p.floor - p.ey * p.px, cam = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), p.tilt), now = new Map(FLAVORS.at(t + F.shutter).map((q) => [q.k + ':' + q.i, q]));
    const seen = []; all.forEach((q) => {
      const a = now.get(q.k + ':' + q.i); q.o.visible = !!a; if (!a) return;
      const z = f / a.s, xv = ((a.x - p.x) * z) / f, yv = ((mid - a.y) * z) / f; q.z = z; seen.push(q);
      q.o.position.set(xv, p.ey - n * far + n * z + c * yv, c * far - c * z + n * yv);
      const r = (j) => L.rand(q.k * 31 + q.i, j) * 2 - 1, tn = LANES[q.k].turn, v = a.u - 0.5;
      const k = FLAT.has(q.id) ? 0.22 : 1, way = tn[0] > 0 === LANES[q.k].way[0][1] > 540 ? -1 : 1;
      if (q.isF) q.o.quaternion.copy(cam).multiply(new T.Quaternion().setFromEuler(new T.Euler(0.3 + (0.4 * r(1) + v * 2 * r(2)) * k, (r(3) * 1.2 + v * 4.6 * way) * k, (0.4 * r(4) + v * 1.4 * r(5)) * Math.max(k, 0.6), 'ZXY')));
      else q.o.quaternion.copy(cam).multiply(new T.Quaternion().setFromEuler(new T.Euler(0.16 + 0.12 * r(1), lerp(tn[0], tn[1], a.u) * D, 0.16 * r(2) + v * 0.5 * (r(3) > 0 ? 1 : -1), 'ZXY')));
    });
    /* what is see-through is drawn from the far end to the near one; the opponent's own glass comes in between */
    seen.sort((a, b) => b.z - a.z).forEach((q, i) => { const base = q.z > far ? -400 + i * 4 : 40 + i * 4; q.o.traverse((m) => { if (m.isMesh) m.renderOrder = base + (m.userData.order || 0); }); });
  });
})();
