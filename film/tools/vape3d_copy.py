# -*- coding: utf-8 -*-
"""BREATH film — make film/vape3d-film.js, the film's copy of the app's 3D vape, from js/vape3d.js (the app's file is only read).

  python3 film/tools/vape3d_copy.py

Edit this script, not the copy. Every change below must find its place in the app's file exactly once; if the app's file has changed there, it says so and stops.
"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
src = open(ROOT + '/js/vape3d.js', encoding='utf-8').read()

HEAD = '''/* BREATH film — a copy of the app's js/vape3d.js for the film only (made by tools/vape3d_copy.py from the app's file; the app's own file is never changed).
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
'''

# the body cut into pieces along straight cuts (the cells around SEEDS), each with the wall the cut leaves
FRACTURE = '''    /* ---------- the body in pieces ---------- *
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
'''

# one moment of the picture, from nothing but its numbers
POSED = '''    /* ---------- one moment (o.film.pose) ---------- *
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

'''

def rep(old, new, count=1):
    global src
    n = src.count(old)
    if n != count:
        sys.exit('expected %d of %r, found %d' % (count, old[:80], n))
    src = src.replace(old, new)

# fruit3d.js lives in the app's js/ folder
rep("s.src = HERE.replace(/vape3d\\.js(\\?.*)?$/, 'fruit3d.js$1');", "s.src = new URL('../js/fruit3d.js', HERE).href;")
# film options
rep("    const T = window.THREE, studio = !!o.studio;\n",
    "    const T = window.THREE, studio = !!o.studio;\n    const FO = Object.assign({ sparks: false, mist: false, ring: 0.35, flash: 0.3, fruitPop: 0.2, dpr: 0, tex: 6, level: 1, pop: true }, o.film || {});\n    let fitLocked = false;\n")
# camera lock
rep("    function fit(snap) {\n", "    function fit(snap) {\n      if (fitLocked && !snap) return;\n")
# pixel ratio
rep("const dpr = Math.min(window.devicePixelRatio || 1, innerWidth < 800 ? 1.6 : 2);", "const dpr = FO.dpr || Math.min(window.devicePixelRatio || 1, innerWidth < 800 ? 1.6 : 2);")
# fruit scale multiplier
rep("fr = { rig: new T.Group(), spin: new T.Group(), group: null,", "fr = { k: 1, rig: new T.Group(), spin: new T.Group(), group: null,")
rep("const u = clamp(fr.age / 0.6, 0, 1), sc = eBack(u) * fr.size;", "const u = clamp(fr.age / FO.fruitPop, 0, 1), sc = eBack(u) * fr.size * fr.k;")
rep("fr.shadow.material.uniforms.uOp.value = 0.38 * clamp(1 - hy * 1.4, 0.3, 1) * u;", "fr.shadow.material.uniforms.uOp.value = 0.38 * clamp(1 - hy * 1.4, 0.3, 1) * u * fr.k; fr.rig.visible = fr.k > 0.002;")
# no sparks
rep("    function burstAt(x, y, z, n, power, cols) {\n", "    function burstAt(x, y, z, n, power, cols) {\n      if (!FO.sparks) return;\n")
# calmer flash and ring
rep("key.intensity = 1.05 + glowPulse * 1.5;", "key.intensity = 1.05 + glowPulse * 1.5 * FO.flash;")
rep("ring.material.opacity = 0.75 * Math.pow(1 - f, 1.5);", "ring.material.opacity = FO.ring * Math.pow(1 - f, 1.5);")
# no vapour
rep("if (!calm && !shattered && mistT <= 0) {", "if (FO.mist && !calm && !shattered && mistT <= 0) {")
# a clean outline for the slabs (near-duplicate points at the joins made the bevel go the wrong way)
rep("      sh.absarc(X(x + rt), Y(y + rt), rt * S, Math.PI, Math.PI / 2, true);\n      return sh;\n",
    "      sh.absarc(X(x + rt), Y(y + rt), rt * S, Math.PI, Math.PI / 2, true);\n"
    "      const raw = sh.getPoints(16), pts = [];\n"
    "      raw.forEach((q) => { const l = pts[pts.length - 1]; if (!l || l.distanceTo(q) > 1e-5) pts.push(q); });\n"
    "      while (pts.length > 3 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-5) pts.pop();\n"
    "      return new T.Shape(pts);\n")
# a richer liquid, a clearer pod
rep("liquid: phys({ color: C(m.liquid), roughness: 0.14, metalness: 0, clearcoat: 0.8, emissive: C(m.liquid), emissiveIntensity: 0.2, transparent: true, opacity: 0.84, depthWrite: false }),",
    "liquid: phys({ color: C(B.vapeArt.shade(m.liquid, -0.12, 0.14)), roughness: 0.16, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.08, envMapIntensity: 0.28, emissive: C(B.vapeArt.shade(m.liquid, -0.08, 0.1)), emissiveIntensity: 0.2, transparent: true, opacity: 0.93, depthWrite: false }),")
rep("pod: phys({ color: C(B.vapeArt.mix(m.color, '#ffffff', 0.4)), transparent: true, opacity: 0.4,",
    "pod: phys({ color: C(B.vapeArt.mix(m.color, '#ffffff', 0.55)), transparent: true, opacity: 0.2,")
# the liquid fills the glass, and remembers its shape so its level and surface can move
rep("    let tipTop = new T.Vector3(0, Y(y0) + 0.05, 0);\n", "    let tipTop = new T.Vector3(0, Y(y0) + 0.05, 0); const liquids = [];\n")
rep("          const lh = Math.max(8, w[3] * (0.34 + 0.62 * m.hp)), lp = { x: w[0] + 1.5, y: w[1] + w[3] - lh, w: w[2] - 3, h: lh, rt: 3, rb: Math.min(w[4] || 6, 9) };\n"
    "          const liq = isPod ? slab(lp, dep * 0.62, mat.liquid, { bs: 2, bt: 3 }) : lathe(lp, mat.liquid, 0.94);\n"
    "          liq.traverse((o) => { if (o.isMesh) o.renderOrder = 4; }); model.add(liq);\n",
    "          const inX = isPod ? 5 : 2.6, bot = p.y + p.h - (isPod ? 4 : 5), room = bot - p.y - (isPod ? 8 : 9);\n"
    "          const lh = Math.max(8, room * (0.34 + 0.62 * m.hp)), lp = { x: p.x + inX, y: bot - lh, w: p.w - 2 * inX, h: lh, rt: isPod ? clamp(p.rt - 6 - (room - lh), 2.5, 14) : 2.5, rb: isPod ? Math.max(3, p.rb) : Math.max(3, p.rb - 2) };\n"
    "          const liq = isPod ? slab(lp, dep - 12, mat.liquid, { bs: 2, bt: 3 }) : lathe(lp, mat.liquid, 0.92);\n"
    "          liq.traverse((o) => { if (o.isMesh) o.renderOrder = 4; }); model.add(liq);\n"
    "          liquids.push({ meshes: liq.children.map((me) => ({ me, g: me.geometry, base: me.geometry.attributes.position.array.slice() })), x0: X(p.x + p.w / 2), yb: Y(bot), yt: Y(bot - lh) });\n"
    "          if (!isPod) model.add(lathe({ x: p.x + p.w / 2 - 3.2, y: p.y + 4, w: 6.4, h: w[1] + w[3] - 4 - p.y - w[3] * 0.62 * (m.coil || 1), rt: 1, rb: 1 }, mat.cap, 1));\n")
rep("    return { model, floorY, halfH,", "    return { model, liquids, floorY, halfH,")
rep("    const wp = new T.Vector3();\n",
    "    const wp = new T.Vector3();\n"
    "    const sl = { x: 0, v: 0, sx: 9, sk: -1, b: null };                // the liquid's surface: slope, its speed, and what is drawn now\n"
    "    function pour(level, slope) {\n"
    "      if (built === sl.b && Math.abs(slope - sl.sx) < 1e-4 && Math.abs(level - sl.sk) < 1e-4) return;\n"
    "      sl.b = built; sl.sx = slope; sl.sk = level;\n"
    "      built.liquids.forEach((q) => q.meshes.forEach((me) => {\n"
    "        const pos = me.g.attributes.position, a = pos.array, b = me.base, H = q.yt - q.yb;\n"
    "        for (let i = 0; i < b.length; i += 3) { const u = clamp((b[i + 1] - q.yb) / H, 0, 1); a[i + 1] = q.yb + (b[i + 1] - q.yb) * Math.max(0.02, level) + slope * (b[i] - q.x0) * u * Math.min(1, level * 3); }\n"
    "        pos.needsUpdate = true;\n"
    "      }));\n"
    "    }\n")
rep("      rig.rotation.set(rx, ry, rz); rig.scale.set(sx, sy, sx); rig.position.y = y - (1 - sy) * built.halfH;\n",
    "      rig.rotation.set(rx, ry, rz); rig.scale.set(sx, sy, sx); rig.position.y = y - (1 - sy) * built.halfH;\n"
    "      sl.v += ((clamp(-Math.tan(rz), -0.5, 0.5) - sl.x) * 130 - sl.v * 7) * dt; sl.x += sl.v * dt; pour(FO.level, sl.x);\n")
rep("      if (name === 'hit') burst(14, 2.3, 0.3, hitPal); else", "      if (name === 'spin' || name === 'hop' || name === 'intro') sl.v += 2.4;\n      if (name === 'hit') burst(14, 2.3, 0.3, hitPal); else")
rep("place(); popT = 0;\n", "place(); popT = FO.pop ? 0 : -1;\n")
# the light from the sky, by name
rep("    scene.add(new T.HemisphereLight(0xffffff, 0xd9cdb8, 0.55));\n", "    const amb = new T.HemisphereLight(0xffffff, 0xd9cdb8, 0.55); scene.add(amb);\n")
# the tube mod's button touches its body
rep("else if (p.k === 'btn') model.add(slab(p, 15, mat.accent, { bs: 2.6, bt: 3.5 }));",
    "else if (p.k === 'btn') model.add(slab(m.design === 'tube' ? Object.assign({}, p, { x: 127.5 }) : p, 15, mat.accent, { bs: 2.6, bt: 3.5 }));")
# finer faces
rep("const scale = innerWidth < 800 ? 3 : 4;", "const scale = FO.tex || (innerWidth < 800 ? 3 : 4);")
# api additions
rep("      hit() { if (!shattered) start('hit'); },\n",
    "      hit() { if (!shattered) start('hit'); },\n"
    "      trick(name) { if (!shattered) { if (name === 'intro') yaw = 0; start(name); } },\n"
    "      fruitScale(k) { fr.k = clamp(k, 0, 1); },\n"
    "      lockFit(on) { fitLocked = !!on; },\n"
    "      fx(p) { Object.assign(FO, p || {}); },\n      faceDrawn() { if (ownFace) ownFace.needsUpdate = true; },\n"
    "      state() { return { dist, cx, distT, cxT, yaw, trick: trick && trick.name, fruit: fr.id, shattered }; },\n")


# ---------- version 3 of the film: one moment at a time (no history), and a body that breaks into pieces ----------
rep("  function build(T, m, texF, texB) {\n    const parts = m.parts;\n", "  function build(T, m, texF, texB, FO) {\n    const parts = m.parts, PLAIN = !!(FO && FO.plain);\n")
rep("try { built = build(T, m, texF, texB); }", "try { built = build(T, m, texF, texB, FO); }")
rep("try { nb = build(T, m2, tf, tb); }", "try { nb = build(T, m2, tf, tb, FO); }")
rep("ring: 0.35, flash: 0.3, fruitPop: 0.2, dpr: 0, tex: 6, level: 1, pop: true }", "ring: 0.35, flash: 0.3, fruitPop: 0.2, dpr: 0, tex: 6, level: 1, pop: true, pose: null, plain: false, face: null }")
# a duller surface
rep("    const frontMat = decal(texF), backMat = decal(texB);\n",
    "    const frontMat = decal(texF), backMat = decal(texB);\n"
    "    if (PLAIN) {\n"
    "      Object.assign(mat.body, { roughness: 0.62, metalness: 0, clearcoat: 0.18, clearcoatRoughness: 0.5, envMapIntensity: 0.6 }); mat.body.color.copy(m.color2 ? C('#ffffff') : C(m.color)).multiplyScalar(0.84);   /* a two-tone was coloured twice, so its edges shone */ Object.assign(mat.tip, { roughness: 0.6, metalness: 0, clearcoat: 0.15 });\n"
    "      Object.assign(mat.accent, { roughness: 0.6, metalness: 0, clearcoat: 0.15 }); Object.assign(mat.cap, { roughness: 0.46, metalness: 0.85, clearcoat: 0, envMapIntensity: 0.95 });\n"
    "      Object.assign(mat.glass, { envMapIntensity: 1.0, clearcoat: 0.4, opacity: 0.42, color: C('#B9C8C6') }); Object.assign(mat.pod, { envMapIntensity: 0.9, clearcoat: 0.4, opacity: 0.5, color: C('#AEBDBB') });\n"
    "      [frontMat, backMat].forEach((x) => Object.assign(x, { roughness: 0.7, clearcoat: 0.1, envMapIntensity: 0.25 }));\n"
    "    }\n"
    "    const FT = texF.face, faceMat = FT ? decal(FT.tex, { polygonOffsetFactor: -4, polygonOffsetUnits: -4, roughness: FT.own ? 1 : 0.7, clearcoat: FT.own ? 0 : 0.1, specularIntensity: FT.own ? 0.15 : 1, envMapIntensity: FT.own ? 0.12 : 0.25 }) : null;\n"
    "    const putFace = (q) => { if (!faceMat) return; faceMat.opacity = q.o == null ? 1 : q.o; faceMat.visible = faceMat.opacity > 0.02; faceMat.emissiveIntensity = q.glow == null ? 0.06 : q.glow; if (FT.own) { const r = 150 * (q.s || 1); FT.tex.repeat.set(m.W / r, m.H / r); FT.tex.offset.set((m.vx - q.x + r / 2) / r, 1 - (m.H - q.y + r / 2) / r); return; } const k = q.w / FT.w, x = m.face[0]; FT.tex.repeat.set(1 / k, 1 / k); FT.tex.offset.set((m.vx / k + FT.x - x / k - FT.vx) / m.W, 1 - 1 / k - (FT.y - q.y / k) / m.H); };\n")
# the look's own liquid colour and face
rep("    let m = A.model(o.opts), curOpts = o.opts;\n",
    "    const modelOf = (q) => { const r = A.model(q); if (q.liquid) r.liquid = q.liquid; return r; };\n"
    "    /* parts of the flat face a look leaves out (face: the whole face, drops: sweat and tears, bandage: the plaster) */\n"
    "    const trim = (svg, q) => {\n"
    "      if (q.face !== false && q.drops !== false && q.bandage !== false && !q.cracks && !q.faceK) return svg;\n"
    "      const d = document.createElement('div'); d.innerHTML = svg;\n"
    "      if (q.drops === false) d.querySelectorAll('.vc-sweat, .vc-tear').forEach((x) => x.parentNode.remove());\n"
    "      const f = d.querySelector('.vc-face'), b = f && f.nextElementSibling;\n"
    "      if (b && q.bandage === false) b.remove();\n"
    "      if (q.cracks) {                                                      // the film's cracks run round the face, not through it: the same pen as the app's\n"
    "        d.querySelectorAll('.vc-crack').forEach((x) => x.remove()); const bd = A.model(q).body;\n"
    "        const line = (pl, st, wd, sh) => '<polyline points=\"' + pl.map((c) => (bd.x + c[0] * bd.w).toFixed(1) + ',' + (bd.y + c[1] * bd.h).toFixed(1)).join(' ') + '\" fill=\"none\" stroke=\"' + st + '\" stroke-width=\"' + wd + '\" stroke-linecap=\"round\" stroke-linejoin=\"round\"' + (sh ? ' transform=\"translate(1.2 1.2)\"' : '') + '/>';\n"
    "        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = q.cracks.map((pl) => line(pl, 'rgba(255,255,255,.6)', 1.5, 1) + line(pl, 'rgba(38,28,48,.82)', 2.5)).join(''); if (f) f.parentNode.insertBefore(g, f);\n"
    "      }\n"
    "      if (f && q.faceK) { const c = A.model(q).face; f.setAttribute('transform', 'translate(' + c[0] + ' ' + c[1] + ') scale(' + q.faceK + ') translate(' + -c[0] + ' ' + -c[1] + ')'); }\n"
    "      if (f && (q.face === false || q.mask)) f.remove();\n"
    "      if (FO.face && q.mask) d.querySelectorAll('g[clip-path]').forEach((g) => { if (/b\\)$/.test(g.getAttribute('clip-path'))) g.remove(); });      // room for the film's own face: no little display on the body\n"
    "      return d.innerHTML;\n"
    "    };\n"
    "    /* the face alone, for a layer of its own (mask) */\n"
    "    const faceOnly = (q) => {\n"
    "      const d = document.createElement('div'); d.innerHTML = A.svg(Object.assign({}, q, { design: q.mask, anim: false, flat3d: true, shadow: false, hit: false }));\n"
    "      d.querySelectorAll('.vc-sweat, .vc-tear').forEach((x) => x.parentNode.remove()); const s = d.querySelector('svg'), f = d.querySelector('.vc-face');\n"
    "      s.textContent = ''; s.appendChild(f); return d.innerHTML;\n"
    "    };\n"
    "    let m = modelOf(o.opts), curOpts = o.opts;\n")
rep("        rasterize(A.svg(Object.assign({}, opts, { anim: false, flat3d: true, shadow: false, hit: false })), mm.W, mm.H, scale),\n",
    "        rasterize(trim(A.svg(Object.assign({}, opts, { anim: false, flat3d: true, shadow: false, hit: false })), opts), mm.W, mm.H, scale),\n")
rep("      return [new T.CanvasTexture(cf), new T.CanvasTexture(cb)];\n",
    "      const front = new T.CanvasTexture(cf); if (opts.mask && FO.face) front.face = { tex: ownFace || (ownFace = cfgTex(new T.CanvasTexture(FO.face))), own: true }; else if (opts.mask) { const fm = A.model(Object.assign({}, opts, { design: opts.mask })), ft = cfgTex(new T.CanvasTexture(await rasterize(faceOnly(opts), fm.W, fm.H, scale))); front.face = { tex: ft, x: fm.face[0], y: fm.face[1] - 6 * fm.face[3], w: fm.face[2], vx: fm.vx }; front.addEventListener('dispose', () => ft.dispose()); }\n"
    "      return [front, new T.CanvasTexture(cb)];\n")
# (its settings are needed a little earlier than in the app's file)
rep("    const mkTex = async (opts, mm) => {\n", "    let aniso = 1, ownFace = null; const cfgTex = (t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, aniso); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; };\n    const mkTex = async (opts, mm) => {\n")
rep("    const aniso = renderer.capabilities.getMaxAnisotropy();\n    const cfgTex = (t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, aniso); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; };\n",
    "    aniso = renderer.capabilities.getMaxAnisotropy(); if (texF.face) cfgTex(texF.face.tex);\n")
# the face layer: the front's own surface once more, with the face's picture moved to where the pose wants it
rep("setUV(f, planar); f.translate(0, 0, D * S / 2 + 0.0008); own(f); grp.add(new T.Mesh(f, o.front));\n",
    "setUV(f, planar); f.translate(0, 0, D * S / 2 + 0.0008); own(f); grp.add(new T.Mesh(f, o.front)); if (faceMat) { const q = new T.Mesh(f, faceMat); q.renderOrder = 1; q.userData.face = true; grp.add(q); }\n")
rep("if (o.front) { half(-Math.PI / 2, o.front, 1); half(Math.PI / 2, o.back, 1); }",
    "if (o.front) { half(-Math.PI / 2, o.front, 1); half(Math.PI / 2, o.back, 1); if (faceMat) { const q = half(-Math.PI / 2, faceMat, 1); q.renderOrder = 1; q.userData.face = true; } }")
rep("const tok = ++updTok, m2 = A.model(newOpts);", "const tok = ++updTok, m2 = modelOf(newOpts);")
# every solid remembers which part of the vape it is
rep("    parts.forEach((p) => {\n      if (p.k === 'body') {\n",
    "    let now = null; model.add = (x) => { x.userData.part = now; return T.Group.prototype.add.call(model, x); };      // every solid remembers which part it belongs to\n"
    "    parts.forEach((p) => {\n      now = p;\n      if (p.k === 'body') {\n")
rep("    return { model, liquids, floorY, halfH,", "    const bodyX = X(bp.x + bp.w / 2);\n" + FRACTURE + "    return { model, putFace, skin: [frontMat, backMat], liquids, bodyX, bodyW: bp.w * S, bodyD: bodyD * S, pieces, floorY, halfH,")
rep("    function frame(now) {\n      if (!alive || paused) return;\n      raf = requestAnimationFrame(frame);\n",
    POSED + "    function frame(now) {\n      if (!alive || paused) return;\n      raf = requestAnimationFrame(frame);\n"
    "      if (FO.pose) { if (FO.pose.hide) return; resize(); posed(FO.pose); if (FO.also) FO.also({ T, scene, x: built.bodyX, floor: built.floorY }); renderer.render(scene, camera); return; }\n")
rep("clearDebris(); holder.remove(built.model); const old = built,", "clearDebris(); clearBreak(); holder.remove(built.model); const old = built,")
rep("          clearDebris(); if (fr.group", "          clearDebris(); clearBreak(); if (fr.group")

open(ROOT + '/film/vape3d-film.js', 'w', encoding='utf-8').write(HEAD + src)
print('ok', len(src))
