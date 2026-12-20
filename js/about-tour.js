/* BREATH — about page: the pinned stories (every section with class "fx-pin": 01 the studio "meet your vape", 02 the features).
 *
 * A story holds the screen for a while; js/stage.js (data-seq) changes the 3D picture one step after another, and this file shows the matching
 * words — one step at a time, on the side opposite the picture — and, on phones, a thin progress bar.
 * Step i of N owns the i-th N-th of the pinned scroll, the same split the stage uses, so words and picture always change together.
 * PHONES (like a one-screen-per-scene page): every step is one full screen, and the page snaps from one screen to the next (css/about.css) — a swipe moves
 * exactly one step, nothing is skipped. This file adds one invisible snap point per step (step i settles at the section's top + i screens) and changes the words
 * in the middle of the swipe, at the same moment the stage changes the picture (js/stage.js, "snap").
 * Nothing here talks to a server.
 */
(function () {
  'use strict';
  const secs = Array.prototype.slice.call(document.querySelectorAll('.fx-pin'));
  if (!secs.length) return;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const phoneMQ = window.matchMedia ? matchMedia('(max-width: 900px)') : { matches: false };
  const snapOn = () => phoneMQ.matches && !document.documentElement.classList.contains('no-gl');          // the same test as js/stage.js and the css

  function tour(sec) {
    const steps = Array.prototype.slice.call(sec.querySelectorAll('.fx-step')), n = steps.length;     // step 0 is the opening, the rest are the points
    if (n < 2) return null;
    const prog = sec.querySelector('.fx-prog');
    const segs = [];

    for (let i = 0; i < n; i++) { const a = document.createElement('i'); a.className = 'fx-snap'; a.setAttribute('aria-hidden', 'true'); a.style.setProperty('--k', i); sec.appendChild(a); }
    steps.forEach((st, i) => {
      if (!i) return;
      if (prog) { const s = document.createElement('i'); prog.appendChild(s); segs.push(s); }
    });

    let cur = -1;
    function update() {
      const r = sec.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < -80 || r.top > vh + 80) return;           // far off screen: nothing to show right now (it is brought up to date when it comes near)
      let idx;
      if (snapOn()) {                                          // phones: step i sits at i screens from the top; it changes half way between two
        const tt = clamp(-r.top / (r.height / n), 0, n - 1);
        idx = cur < 0 ? clamp(Math.round(tt), 0, n - 1) : cur;
        if (tt < idx - 0.58 || tt > idx + 0.58) idx = clamp(Math.round(tt), 0, n - 1);
      } else {
        const span = Math.max(1, r.height - vh), t = clamp(-r.top / span, 0, 1) * n;
        idx = cur < 0 ? clamp(Math.floor(t), 0, n - 1) : cur;
        if (t < idx - 0.07 || t >= idx + 1.07) idx = clamp(Math.floor(t), 0, n - 1);         // a little slack at each edge: a hand resting on a boundary does not make it flicker
      }
      if (idx === cur) return; cur = idx;
      steps.forEach((s, i) => { s.classList.toggle('on', i === idx); s.classList.toggle('past', i < idx); });
      segs.forEach((s, j) => { const k = j + 1; s.className = k < idx ? 'done' : k === idx ? 'on' : ''; });
      sec.dataset.step = idx;
    }
    return { update, reset() { cur = -1; } };
  }

  const tours = secs.map(tour).filter(Boolean);
  let tick = false;
  const onScroll = () => { if (tick) return; tick = true; requestAnimationFrame(() => { tick = false; tours.forEach((t) => t.update()); }); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { tours.forEach((t) => { t.reset(); }); onScroll(); });
  tours.forEach((t) => t.update());
})();
