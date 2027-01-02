# -*- coding: utf-8 -*-
"""BREATH film — make film/page3d.js, the film's copy of the introduction page's 3D pictures, from js/stage.js, js/stage-features.js,
js/stage-story.js and js/about-lungs.js (the page's own files are only read).

  python3 film/tools/page3d_copy.py

Edit this script, not the copy. Every place it needs must be found in the page's files exactly once; if a file has changed there, it says so and stops.
What the copy gives the film (film/world.js uses it):
  PAGE3D.load()          three.js and its two add-ons, from vendor/three
  PAGE3D.build(T)        every picture of the page: { group, update({ t, na, nb, pa, pb, b, … }), layouts }, exactly the page's own code
  PAGE3D.kit             the page's drawing helpers, once it is built (the phone, its status bar)
  PAGE3D.lungs(T)        the healthy and the vaper's lungs as { stage, healthy, sick, parts, pose, glow, shadow, … } without the page's divider and scrolling
"""
import os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
read = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read()


def once(src, old, new, name):
    n = src.count(old)
    if n != 1:
        sys.exit('%s: expected 1 of %r, found %d' % (name, old[:80], n))
    return src.replace(old, new)


def between(src, a, b, name):
    for m in (a, b):
        if src.count(m) != 1:
            sys.exit('%s: expected 1 of %r, found %d' % (name, m[:80], src.count(m)))
    return src[src.index(a):src.index(b)]


stage = once(read('js/stage.js'), '  B.stage = { start };\n', '  window.PAGE3D = { build, load: () => loadThree(\'../\') };\n', 'stage.js')
kits = read('js/stage-features.js') + '\n' + read('js/stage-story.js')
# the film puts real app screens into the page's phone: it needs the page's own drawing helpers (the status bar, the rounded corners)
stage = once(stage, "    Object.keys(actors).forEach((k) => { if (typeof actors[k].fill !== 'function')", "    window.PAGE3D.kit = kit;\n    Object.keys(actors).forEach((k) => { if (typeof actors[k].fill !== 'function')", 'stage.js')
# a calmer change of picture: a piece goes only a quarter as far as on the page (its own way and turn may be set: pt.far), and it has shrunk away within the
# first 60 percent of its way; the large body comes first and goes last. Every piece has about half of the change for itself (the page's three easings on top of
# each other would squeeze it into a fifth of a second, a pop); the two pictures cross at half their size, the old one a little higher and behind, so no frame is
# empty and nothing stands inside something else
stage = once(stage, """      const hasEx = !!pt.ex, u1 = hasEx ? 1 - sstep(0.58, 1, a) : 0, u2 = 1 - sstep(0, hasEx ? 0.58 : 1, a);
      const s = Math.max(1e-4, sstep(0, 0.36, a)) * (1 + 0.05 * Math.sin(Math.PI * sstep(0.72, 1, a)));
      m.position.copy(pt.hp); if (hasEx) m.position.addScaledVector(pt.ex, u1); m.position.addScaledVector(pt.sc, u2 * u2 * (3 - 2 * u2));
      Qa.copy(IDQ).slerp(pt.tq, u2); m.quaternion.copy(Qa).multiply(pt.hq);
""", """      const s = sstep(0, 1, a), way = 0.6 * (1 - s), far = pt.far == null ? 0.25 : pt.far;
      if (s < 0.004) { m.visible = false; return; }
      m.position.copy(pt.hp).addScaledVector(pt.sc, far * way);
      Qa.copy(IDQ).slerp(pt.tq, (pt.turn == null ? 0.25 : pt.turn) * way); m.quaternion.copy(Qa).multiply(pt.hq);
""", 'stage.js')
stage = once(stage, "st.mode === 1 ? 1 - clamp((st.u - 0.4 * d) / 0.6, 0, 1) : clamp((st.u - 0.4 * (1 - d)) / 0.6, 0, 1);", "st.mode === 1 ? 1 - clamp((st.u - 0.3 * (1 - d)) / 0.7, 0, 1) : clamp((st.u - 0.3 * d) / 0.7, 0, 1);", 'stage.js')
stage = once(stage, "u: flat ? sm : clamp(bb / 0.62, 0, 1)", "u: flat ? sm : clamp(lin / 0.74, 0, 1)", 'stage.js')
stage = once(stage, "u: flat ? sm : clamp((bb - 0.38) / 0.62, 0, 1)", "u: flat ? sm : clamp((lin - 0.24) / 0.76, 0, 1)", 'stage.js')
stage = once(stage, "sm = sstep(0.3, 0.7, bb);", "sm = sstep(0.3, 0.7, bb), lin = 0.5 - Math.sin(Math.asin(clamp(1 - 2 * bb, -1, 1)) / 3);      // lin: the change at an even pace", 'stage.js')
stage = once(stage, "        a.fill(s.p, t);\n", """        a.fill(s.p, t);
        if (k !== 'app' && s.mode) { const e = sstep(0, 1, s.mode === 1 ? s.u : 1 - s.u); a.root.position.y += (s.mode === 1 ? 0.45 : -0.45) * e; if (s.mode === 1) a.root.position.z -= 1.5 * e; }
""", 'stage.js')
# no light behind a picture, only the soft shadow under it
stage = once(stage, '    group.add(glow, shadow);', '    group.add(shadow);', 'stage.js')
lungs = read('js/about-lungs.js')
shapes = between(lungs, '  /* gentle waves over the skin', '  /* ------------------------------------------------------------------ the scene */', 'about-lungs.js')
body = between(lungs, '    const M = (color, o) =>', '    try { const pre = renderer.compileAsync', 'about-lungs.js')
body = once(body, '    const stage = new T.Group(); scene.add(stage);', '    const stage = new T.Group();', 'about-lungs.js')

out = '''/* BREATH film — the introduction page's 3D pictures, for the film (made by tools/page3d_copy.py from the page's own files; do not edit this copy,
 * and the page's files are never changed). film/world.js drives it on the film's clock. */
''' + kits + '\n' + stage + '''
(function () {
  'use strict';
  const TAU = Math.PI * 2, reduced = false, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, f) => a + (b - a) * f;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
''' + shapes + '''
  window.PAGE3D.lungs = function (T) {
''' + body + '''
    return { stage, healthy, sick, parts, pose, glow, shadow, GLOW_OK, GLOW_SICK, clamp, sstep };
  };
})();
'''
open(os.path.join(ROOT, 'film/page3d.js'), 'w', encoding='utf-8').write(out)
print('film/page3d.js', len(out))
