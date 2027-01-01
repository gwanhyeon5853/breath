# -*- coding: utf-8 -*-
"""BREATH film — make film/vape3d-film.js, the film's copy of the app's 3D vape, from js/vape3d.js (the app's file is only read).

  python3 film/tools/vape3d_copy.py

Edit this script, not the copy. Every change below must find its place in the app's file exactly once; if the app's file has changed there, it says so and stops.
Afterwards bake the stills again: python3 film/tools/wall.py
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
 * Everything runs on the film's clock (film/clock.js), so every render is the same.
 */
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
    "          liquids.push({ meshes: liq.children.map((me) => ({ g: me.geometry, base: me.geometry.attributes.position.array.slice() })), x0: X(p.x + p.w / 2), yb: Y(bot), yt: Y(bot - lh) });\n"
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
    "      fx(p) { Object.assign(FO, p || {}); },\n"
    "      state() { return { dist, cx, distT, cxT, yaw, trick: trick && trick.name, fruit: fr.id, shattered }; },\n")

open(ROOT + '/film/vape3d-film.js', 'w', encoding='utf-8').write(HEAD + src)
print('ok', len(src))
