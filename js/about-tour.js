/* BREATH — about page: the pinned stories (every section with class "fx-pin": 01 What, 03 Features, 04 How, 05 Safe, 06 FAQ).
 *
 * A story holds the screen for a while; js/stage.js (data-seq) changes the 3D picture one step after another, and this file shows the matching
 * words — one step at a time, on the side opposite the picture — plus a small button for each step (jump there) and, on phones, a thin progress bar.
 * Step i of N owns the i-th N-th of the pinned scroll, the same split the stage uses, so words and picture always change together.
 * Nothing here talks to a server.
 */
(function () {
  'use strict';
  const secs = Array.prototype.slice.call(document.querySelectorAll('.fx-pin'));
  if (!secs.length) return;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  function tour(sec) {
    const steps = Array.prototype.slice.call(sec.querySelectorAll('.fx-step')), n = steps.length;     // step 0 is the opening, the rest are the points
    if (n < 2) return null;
    const nav = sec.querySelector('.fx-nav'), prog = sec.querySelector('.fx-prog');
    const dots = [], segs = [];

    function go(i) {                                           // scroll to the middle of step i's share
      const top = sec.getBoundingClientRect().top + window.scrollY, span = Math.max(1, sec.offsetHeight - window.innerHeight);
      window.scrollTo({ top: top + ((i + 0.5) / n) * span, behavior: reduced() ? 'auto' : 'smooth' });
    }
    steps.forEach((st, i) => {
      if (!i) return;
      if (nav) {
        const b = document.createElement('button'), ic = st.querySelector('.ic svg');
        b.type = 'button'; if (ic) b.appendChild(ic.cloneNode(true)); else b.textContent = i;
        b.addEventListener('click', () => go(i)); nav.appendChild(b); dots.push(b);
      }
      if (prog) { const s = document.createElement('i'); prog.appendChild(s); segs.push(s); }
    });
    const label = () => dots.forEach((b, j) => { const t = steps[j + 1].querySelector('.fx-tag b'), name = t ? t.textContent : ''; b.setAttribute('aria-label', name); b.title = name; });
    label();
    document.addEventListener('about:lang', label);            // the names change with the language

    let cur = -1;
    function update() {
      const r = sec.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < -80 || r.top > vh + 80) return;           // far off screen: nothing to show right now (it is brought up to date when it comes near)
      const span = Math.max(1, r.height - vh), t = clamp(-r.top / span, 0, 1) * n;
      let idx = cur < 0 ? clamp(Math.floor(t), 0, n - 1) : cur;
      if (t < idx - 0.07 || t >= idx + 1.07) idx = clamp(Math.floor(t), 0, n - 1);         // a little slack at each edge: a hand resting on a boundary does not make it flicker
      if (idx === cur) return; cur = idx;
      steps.forEach((s, i) => { s.classList.toggle('on', i === idx); s.classList.toggle('past', i < idx); });
      dots.forEach((b, j) => { const k = j + 1; b.classList.toggle('on', k === idx); b.classList.toggle('done', k < idx); if (k === idx) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      segs.forEach((s, j) => { const k = j + 1; s.className = k < idx ? 'done' : k === idx ? 'on' : ''; });
      sec.dataset.step = idx;
    }
    return { update };
  }

  const tours = secs.map(tour).filter(Boolean);
  let tick = false;
  const onScroll = () => { if (tick) return; tick = true; requestAnimationFrame(() => { tick = false; tours.forEach((t) => t.update()); }); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  tours.forEach((t) => t.update());
})();
