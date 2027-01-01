/* BREATH film — the grain over every frame: the app's own texture (img/grain.png), soft-light, moved to a new place every frame.
 * How strong it is follows the world on screen (the storyboard: 6–12 %). It stays still within one frame (the motion blur never smears it). */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL;
  /* [from second, opacity]: each world's grain, changing on its cut */
  const LEVEL = [[0, 0.07], [1.0, 0.08], [3.5, 0.08], [4.0, 0.12], [6.5, 0.08], [12.0, 0.10], [16.0, 0.10], [18.9, 0.08], [20.85, 0.10], [23.5, 0.08], [25.5, 0.08], [26.6, 0.10], [28.5, 0.10], [30.5, 0.07]];
  let grain = null;
  F.scene({
    id: 'grain', start: 0, end: 999, z: 1000, always: true,
    build(el) { grain = L.grain(el, { opacity: 0.08 }); grain.el.style.mixBlendMode = 'soft-light'; },
    frame(lt, t) {
      let op = LEVEL[0][1]; for (const [s, v] of LEVEL) if (t >= s) op = v;
      L.css(grain.el, { opacity: op.toFixed(3) });
      grain.set(F.i >= 0 ? F.i : Math.round(t * F.FPS));
    },
  });
})();
