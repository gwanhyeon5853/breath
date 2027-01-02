/* BREATH film — the grain over every frame: the app's own texture (img/grain.png), soft-light, moved to a new place every frame. It also keeps the dark colours from showing steps. */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL;
  let grain = null;
  F.scene({
    id: 'grain', start: 0, end: 999, z: 1000, always: true,
    build(el) { grain = L.grain(el, { opacity: 0.08 }); grain.el.style.mixBlendMode = 'soft-light'; },
    frame(lt, t) { L.css(grain.el, { opacity: t < TL.at('heal') ? '0.100' : '0.070' }); grain.set(F.i >= 0 ? F.i : Math.round(t * F.FPS)); },
  });
})();
