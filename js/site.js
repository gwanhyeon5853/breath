/* BREATH — behaviours shared by the landing page and the about page (header, reveal, sticky step lists, rail, dock).
 * No dependencies. Call BREATH.site.init(rootElement) once the markup is in the page; it returns { destroy() }. */
(function () {
  'use strict';
  const B = (window.BREATH = window.BREATH || {});
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const qsa = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* flat illustration shown instead of the 3D stage when WebGL is unavailable: the coral vape character (intro page), or the segmented breathing ring (app) */
  const deviceArt = () => '<svg viewBox="0 0 240 360" role="presentation">' +
    '<ellipse cx="120" cy="344" rx="78" ry="10" fill="#101614" opacity=".14"/>' +
    '<path d="M90 50C90 32 96 17 106 10Q120 5 134 10C144 17 150 32 150 50Z" fill="#1B2622"/>' +
    '<rect x="72" y="42" width="96" height="82" rx="26" fill="#FFEBD0" fill-opacity=".72" stroke="#fff" stroke-opacity=".8" stroke-width="2"/><rect x="88" y="62" width="64" height="44" rx="15" fill="#FFB648"/>' +
    '<rect x="62" y="118" width="116" height="16" rx="8" fill="#DCD8CF"/>' +
    '<rect x="58" y="128" width="124" height="212" rx="36" fill="#FF6A4D"/><rect x="68" y="146" width="8" height="150" rx="4" fill="#fff" opacity=".22"/>' +
    '<rect x="74" y="156" width="92" height="116" rx="13" fill="#0D1512"/>' +
    '<ellipse cx="101" cy="196" rx="6.5" ry="11.5" fill="#9CF5CF"/><ellipse cx="139" cy="196" rx="6.5" ry="11.5" fill="#9CF5CF"/>' +
    '<path d="M102 228q18 17 36 0" fill="none" stroke="#9CF5CF" stroke-width="5" stroke-linecap="round"/>' +
    '<ellipse cx="88" cy="226" rx="8" ry="5" fill="#FF6A4D" opacity=".55"/><ellipse cx="152" cy="226" rx="8" ry="5" fill="#FF6A4D" opacity=".55"/>' +
    '<circle cx="120" cy="304" r="16" fill="#FFF6E9"/><circle cx="120" cy="304" r="22" fill="none" stroke="#FFF6E9" stroke-width="4"/></svg>';
  const ringArt = () => {
    const R = 84, C = 2 * Math.PI * R, W = 27, pitch = C / 10, dash = Math.max(2, pitch * 0.84 - W);       // ten rounded pieces, one of them coral — the same ring the 3D scene builds
    let a = '', hl = '';
    for (let i = 0; i < 10; i++) {
      const rot = i * 36 - 90, col = i === 5 ? '#FF6A4D' : i % 2 ? '#2FCB8B' : '#19B374';
      a += '<circle cx="120" cy="120" r="' + R + '" fill="none" stroke="' + col + '" stroke-width="' + W + '" stroke-linecap="round" stroke-dasharray="' + dash.toFixed(1) + ' ' + (C - dash).toFixed(1) + '" transform="rotate(' + rot + ' 120 120)"/>';
      hl += '<circle cx="120" cy="120" r="' + (R - 6) + '" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + (dash * 0.9).toFixed(1) + ' ' + (2 * Math.PI * (R - 6) - dash * 0.9).toFixed(1) + '" transform="rotate(' + (rot + 1.5) + ' 120 120)"/>';
    }
    return '<svg viewBox="0 0 240 240" role="presentation"><defs><radialGradient id="fbg"><stop offset="0" stop-color="#A9EBCB" stop-opacity=".95"/><stop offset="1" stop-color="#A9EBCB" stop-opacity=".1"/></radialGradient></defs>' +
      '<circle cx="120" cy="120" r="112" fill="#A9EBCB" opacity=".09"/><circle cx="120" cy="120" r="44" fill="url(#fbg)" opacity=".7"/>' + a + hl +
      '<circle cx="214" cy="70" r="6" fill="#FF6A4D"/><circle cx="34" cy="168" r="5" fill="#A9EBCB"/><circle cx="196" cy="198" r="4" fill="#A9EBCB"/></svg>';
  };
  const fallbackArt = (kind) => '<div class="s-fallback' + (kind === 'ring' ? ' fb-ring' : '') + '" aria-hidden="true">' + (kind === 'ring' ? ringArt() : deviceArt()) + '</div>';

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
      const io = new IntersectionObserver((es) => { es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { threshold: 0.06, rootMargin: '0px 0px 9% 0px' });
      rs.forEach((e) => io.observe(e)); cleanups.push(() => io.disconnect());
    }

    /* ---- header turns solid once the page moves ---- */
    const head = root.querySelector('.s-head');
    /* ---- sticky step lists ---- */
    const stickies = qsa('.s-sticky', root).map((sec) => {
      const items = qsa('.s-steps li', sec), imgs = qsa('.s-phone img', sec), phone = qsa('.s-phone', sec)[0] || null;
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
      return { sec, items, imgs, phone, prog, idx: -1 };
    });

    /* desktop: keep each list the same height whichever row is open (the tallest case), so the heading above it and the phone beside it
       never shift while rows open and close. Measured with transitions off, then restored. Phones (one item at a time) are left alone. */
    const desk = window.matchMedia ? window.matchMedia('(min-width: 901px)') : { matches: true };
    function holdHeight(s) {
      const ol = s.items[0] && s.items[0].parentNode; if (!ol) return;
      ol.style.minHeight = '';
      if (!desk.matches || s.items.length < 2) return;
      const keep = s.items.findIndex((li) => li.classList.contains('on'));
      ol.classList.add('s-measure');
      let mx = 0;
      s.items.forEach((_, i) => { s.items.forEach((li, j) => li.classList.toggle('on', j === i)); mx = Math.max(mx, ol.getBoundingClientRect().height); });
      s.items.forEach((li, j) => li.classList.toggle('on', j === keep));
      void ol.offsetHeight;                                                   // settle the restored state while transitions are still off
      ol.style.minHeight = Math.ceil(mx) + 'px'; ol.classList.remove('s-measure');
    }
    const holdAll = () => stickies.forEach(holdHeight);
    let holdT = 0;
    on(window, 'resize', () => { clearTimeout(holdT); holdT = setTimeout(holdAll, 140); });
    cleanups.push(() => { clearTimeout(holdT); stickies.forEach((s) => { const ol = s.items[0] && s.items[0].parentNode; if (ol) ol.style.minHeight = ''; }); });
    requestAnimationFrame(holdAll);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (stickies.length) holdAll(); }, () => {});
    function stepUpdate() {
      stickies.forEach((s) => {
        const r = s.sec.getBoundingClientRect(), span = Math.max(1, r.height - innerHeight);
        const n = s.items.length; if (!n) return;
        const p = clamp(-r.top / span, 0, 1), t = p * n;
        let idx = s.idx < 0 ? clamp(Math.floor(t), 0, n - 1) : s.idx;
        if (t < idx - 0.07 || t >= idx + 1.07) idx = clamp(Math.floor(t), 0, n - 1);          // a little slack at each edge: a hand resting on a boundary does not make it flicker
        if (s.phone) s.phone.style.setProperty('--tp', p.toFixed(3));                          // the phone turns a few degrees toward you as the tour goes on
        s.items[idx].style.setProperty('--sp', clamp(t - idx, 0, 1).toFixed(3));              // how far through the open row you are (the thin line under it)
        if (idx === s.idx) return; s.idx = idx;
        s.items.forEach((li, i) => li.classList.toggle('on', i === idx));
        s.imgs.forEach((im, i) => im.classList.toggle('on', i === idx));
        if (s.prog) Array.prototype.forEach.call(s.prog.children, (b, i) => { b.className = i < idx ? 'done' : i === idx ? 'on' : ''; });
        s.sec.dataset.step = idx;
      });
    }

    /* ---- swipe rows (phones): the card in the middle is the live one — its caption shows, its dot lights up, the others step back; tapping a dot scrolls to its card ---- */
    qsa('[data-swipe]', root).forEach((row) => {
      const track = row.querySelector('.fm-track'), cards = qsa('.fm-card', track || row), dots = qsa('.fm-dots button', row), caps = qsa('.fm-cap', row);
      if (!track || !cards.length) return;
      let raf = 0, cur = -1;
      const sync = () => {
        raf = 0; const mid = track.scrollLeft + track.clientWidth / 2; let k = 0, best = Infinity;
        cards.forEach((c, i) => {
          const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < best) { best = d; k = i; }
          c.style.setProperty('--a', Math.min(1, d / (c.offsetWidth + 14)).toFixed(3));
        });
        if (k === cur) return; cur = k;
        dots.forEach((d, i) => d.classList.toggle('on', i === k));
        caps.forEach((c, i) => c.classList.toggle('on', i === k));
      };
      on(track, 'scroll', () => { if (!raf) raf = requestAnimationFrame(sync); }, { passive: true });
      on(window, 'resize', () => { cur = -1; sync(); });
      dots.forEach((d, i) => on(d, 'click', () => track.scrollTo({ left: cards[i].offsetLeft - (track.clientWidth - cards[i].offsetWidth) / 2, behavior: reduced() ? 'auto' : 'smooth' })));
      sync();
    });

    /* ---- tap a phone screen → the same screen at full size (a small viewer; Esc, the × or a tap closes it) ---- */
    let zoom = null;
    function closeZoom(quick) {
      if (!zoom) return; const z = zoom; zoom = null;
      document.removeEventListener('keydown', z.key, true); html.classList.remove('fm-lock');
      const done = () => { z.el.remove(); if (z.from && z.from.isConnected) z.from.focus({ preventScroll: true }); };
      if (quick || reduced()) done(); else { z.el.classList.add('out'); setTimeout(done, 190); }
    }
    function openZoom(src, label, from, tall) {                       // tall = on a computer: the screen at full length, scrollable
      if (zoom) return;
      const el = document.createElement('div'); el.className = 'fm-zoom' + (tall ? ' tall' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label || '');
      const img = document.createElement('img'); img.src = src; img.alt = ''; img.decoding = 'async';
      const x = document.createElement('button'); x.type = 'button'; x.className = 'fm-zoom-x'; x.setAttribute('aria-label', 'Close'); x.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
      const cap = document.createElement('p'); cap.className = 'fm-zoom-cap'; cap.textContent = label || '';
      let body = null;
      if (tall) { body = document.createElement('div'); body.className = 'fm-zoom-body'; body.tabIndex = 0; body.setAttribute('aria-label', label || ''); body.appendChild(cap); body.appendChild(img); el.appendChild(body); }
      else { el.appendChild(img); el.appendChild(cap); }
      el.appendChild(x);
      const key = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); closeZoom(); } else if (ev.key === 'Tab') { ev.preventDefault(); (body && document.activeElement === x ? body : x).focus({ preventScroll: true }); } };
      document.addEventListener('keydown', key, true);
      el.addEventListener('click', (ev) => { if (!tall || ev.target === el || ev.target === body || (ev.target.closest && ev.target.closest('.fm-zoom-x'))) closeZoom(); });
      zoom = { el, key, from }; html.classList.add('fm-lock'); document.body.appendChild(el); (body || x).focus({ preventScroll: true });
    }
    on(root, 'click', (e) => {
      const t = e.target; if (!t.closest || zoom) return;
      const b = t.closest('[data-zoom]');
      if (b) { openZoom(b.getAttribute('data-zoom'), b.getAttribute('aria-label') || '', b, false); return; }
      const live = t.closest('[data-zoom-live]');                       // the big pinned phone: the screen that is showing right now
      if (live) {
        const st = stickies.find((s) => s.sec.contains(live)), i = st ? Math.max(0, st.idx) : -1, im = st && st.imgs[i], li = st && st.items[i], ti = li && li.querySelector('b');
        if (im) openZoom(im.currentSrc || im.src, ti ? ti.textContent : '', live, true);
      }
    });
    cleanups.push(() => closeZoom(true));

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
      const rail = root.querySelector('.s-rail');
      if (rail) rail.classList.toggle('dark', darks.some((d) => { const r = d.getBoundingClientRect(); return r.top <= innerHeight / 2 && r.bottom > innerHeight / 2; }));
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
