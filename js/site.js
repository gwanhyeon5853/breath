/* BREATH — behaviours shared by the landing page and the about page (header, reveal, sticky step lists, rail, dock).
 * No dependencies. Call BREATH.site.init(rootElement) once the markup is in the page; it returns { destroy() }. */
(function () {
  'use strict';
  const B = (window.BREATH = window.BREATH || {});
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const qsa = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* flat illustration shown instead of the 3D stage when WebGL is unavailable */
  const fallbackArt = () => '<div class="s-fallback" aria-hidden="true"><svg viewBox="0 0 240 360" role="presentation">' +
    '<ellipse cx="120" cy="336" rx="74" ry="11" fill="#101614" opacity=".13"/>' +
    '<rect x="62" y="104" width="116" height="226" rx="34" fill="#FF6A4D"/>' +
    '<rect x="78" y="40" width="84" height="84" rx="22" fill="#FFF6E9"/><rect x="94" y="56" width="52" height="54" rx="12" fill="#FFB648"/>' +
    '<rect x="92" y="6" width="56" height="44" rx="16" fill="#18211D"/>' +
    '<ellipse cx="96" cy="188" rx="8" ry="9" fill="#18211D"/><ellipse cx="144" cy="188" rx="8" ry="9" fill="#18211D"/>' +
    '<path d="M104 214q16 14 32 0" fill="none" stroke="#18211D" stroke-width="5" stroke-linecap="round"/>' +
    '<circle cx="82" cy="212" r="9" fill="#FF9680"/><circle cx="158" cy="212" r="9" fill="#FF9680"/>' +
    '<circle cx="120" cy="142" r="5" fill="#19B374"/></svg></div>';

  function init(root, opts) {
    opts = opts || {};
    root = root || document;
    const html = document.documentElement;
    html.classList.add('has-site', 's-js');
    const cleanups = [];
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); cleanups.push(() => t.removeEventListener(ev, fn, o)); };

    /* ---- reveal on scroll ---- */
    qsa('.s-panel, .s-box', root).forEach((box) => {
      qsa(':scope > *', box).forEach((c, i) => { if (!c.hasAttribute('data-r') && !c.classList.contains('s-fallback')) { c.setAttribute('data-r', ''); c.style.setProperty('--i', Math.min(i, 6)); } });
    });
    qsa('.s-visual', root).forEach((v) => v.setAttribute('data-r', ''));
    const rs = qsa('[data-r]', root);
    if (reduced() || !('IntersectionObserver' in window)) rs.forEach((e) => e.classList.add('in'));
    else {
      const io = new IntersectionObserver((es) => { es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
      rs.forEach((e) => io.observe(e)); cleanups.push(() => io.disconnect());
    }

    /* ---- header turns solid once the page moves ---- */
    const head = root.querySelector('.s-head');
    /* ---- sticky step lists ---- */
    const stickies = qsa('.s-sticky', root).map((sec) => {
      const items = qsa('.s-steps li', sec), imgs = qsa('.s-phone img', sec);
      if (items.length) sec.style.setProperty('--n', items.length);   // sections without a list keep the --n they declare
      let prog = null;
      if (items.length > 1 && items[0].parentNode.classList.contains('solo-m')) {   // phones show one item at a time + a progress bar
        prog = document.createElement('div'); prog.className = 's-prog'; prog.setAttribute('aria-hidden', 'true');
        prog.innerHTML = items.map(() => '<i></i>').join(''); items[0].parentNode.parentNode.insertBefore(prog, items[0].parentNode);
        cleanups.push(() => prog.remove());
      }
      items.forEach((li, i) => li.addEventListener('click', () => {
        const top = sec.getBoundingClientRect().top + scrollY, span = sec.offsetHeight - innerHeight;
        scrollTo({ top: top + ((i + 0.5) / items.length) * span, behavior: reduced() ? 'auto' : 'smooth' });
      }));
      return { sec, items, imgs, prog, idx: -1 };
    });
    function stepUpdate() {
      stickies.forEach((s) => {
        const r = s.sec.getBoundingClientRect(), span = Math.max(1, r.height - innerHeight);
        const p = clamp(-r.top / span, 0, 1), idx = clamp(Math.floor(p * s.items.length), 0, s.items.length - 1);
        if (idx === s.idx) return; s.idx = idx;
        s.items.forEach((li, i) => li.classList.toggle('on', i === idx));
        s.imgs.forEach((im, i) => im.classList.toggle('on', i === idx));
        if (s.prog) Array.prototype.forEach.call(s.prog.children, (b, i) => { b.className = i < idx ? 'done' : i === idx ? 'on' : ''; });
        s.sec.dataset.step = idx;
      });
    }

    /* ---- swipe rows (phones): the dots follow the card in the middle, and tapping a dot scrolls to its card ---- */
    qsa('[data-swipe]', root).forEach((row) => {
      const track = row.querySelector('.fm-track'), cards = qsa('.fm-card', track || row), dots = qsa('.fm-dots button', row);
      if (!track || !cards.length) return;
      let raf = 0;
      const sync = () => {
        raf = 0; const mid = track.scrollLeft + track.clientWidth / 2; let k = 0, best = Infinity;
        cards.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < best) { best = d; k = i; } });
        dots.forEach((d, i) => d.classList.toggle('on', i === k));
      };
      on(track, 'scroll', () => { if (!raf) raf = requestAnimationFrame(sync); }, { passive: true });
      dots.forEach((d, i) => on(d, 'click', () => track.scrollTo({ left: cards[i].offsetLeft - (track.clientWidth - cards[i].offsetWidth) / 2, behavior: reduced() ? 'auto' : 'smooth' })));
    });

    /* ---- which section is on screen → rail dots + dock pills ---- */
    const marks = qsa('.s-rail a, .s-dock a[data-sec]', root);
    const secs = [];
    marks.forEach((a) => { const id = (a.getAttribute('data-sec') || a.getAttribute('href') || '').replace(/^#/, ''); if (id && !secs.includes(id)) secs.push(id); });
    const secEls = secs.map((id) => document.getElementById(id));
    function navUpdate() {
      const line = innerHeight * 0.42; let cur = '';
      secEls.forEach((el, i) => { if (el && el.getBoundingClientRect().top <= line) cur = secs[i]; });
      const end = root.querySelector('[data-nav-end]');             // after the last listed section the highlight clears
      if (end && end.getBoundingClientRect().top <= line) cur = '';
      marks.forEach((a) => { const id = (a.getAttribute('data-sec') || a.getAttribute('href') || '').replace(/^#/, ''); a.classList.toggle('on', id === cur); });
    }

    const darks = qsa('.s-dark', root);
    function headUpdate() {
      if (!head) return;
      head.classList.toggle('scrolled', scrollY > 12);
      const mid = head.offsetHeight / 2;
      head.classList.toggle('dark', darks.some((d) => { const r = d.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }));
    }
    let tick = false;
    function onScroll() { if (tick) return; tick = true; requestAnimationFrame(() => { tick = false; headUpdate(); stepUpdate(); navUpdate(); }); }
    on(window, 'scroll', onScroll, { passive: true }); on(window, 'resize', onScroll);
    if (window.ResizeObserver) { const ro = new ResizeObserver(onScroll); ro.observe(document.body); cleanups.push(() => ro.disconnect()); }
    onScroll();

    /* ---- in-page links inside the single-page app (the hash router must not see them) ---- */
    on(root, 'click', (e) => {
      const a = e.target.closest && e.target.closest('[data-scroll]'); if (!a) return;
      const el = document.querySelector(a.getAttribute('data-scroll')); if (!el) return;
      e.preventDefault(); el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    });

    return { destroy() { cleanups.forEach((f) => f()); html.classList.remove('has-site', 's-js'); }, update: onScroll };
  }

  B.site = { init, fallbackArt };
})();
