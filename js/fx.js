/* BREATH — small motion helpers for the app (no library). Loaded after util.js, before ui.js and app.js.
 *
 *   B.fx.lens(bar, { item, active, kind })   the highlight of a tab bar or a row of tabs. Switching tabs, its front edge runs ahead and the back
 *                                            edge catches up, then it snaps into place (two springs). Press and drag along the bar with a finger or
 *                                            the mouse: a glass lens follows, the bar gives a little under it and the items near it grow; let go and
 *                                            it snaps to the nearest tab and opens it. Returns { sync(instant), destroy() }.
 *   B.fx.morph(el, text)                     changes a label: the letters the old and new words share slide to their new places, the others fade.
 *   B.fx.ring(btn)                           the login button's ring: spin() while waiting, done(label) closes the ring, turns it into a checkbox
 *                                            and draws the tick; reset(label) puts the button back.
 *   B.fx.langSwap(btn, done)                 the language toggle (EN | 한국어): its highlight runs over to the language picked, like the other
 *                                            rows of tabs, then done() switches the language while the page's words blur into the new ones.
 * Nothing moves with reduced motion: everything jumps straight to its end. */
(function () {
  const B = (window.BREATH = window.BREATH || {});
  const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const now = () => (window.performance && performance.now ? performance.now() : Date.now());

  /* ---------- the lens ---------- */
  function lens(bar, o) {
    if (!bar) return null;
    if (bar.__lens) return bar.__lens;
    const opt = Object.assign({ item: ':scope > a, :scope > button', active: null, kind: 'tab' }, o);
    const el = document.createElement('span');
    el.className = 'lens lens-' + opt.kind; el.setAttribute('aria-hidden', 'true');
    bar.insertBefore(el, bar.firstChild);
    bar.classList.add('has-lens');
    if (getComputedStyle(bar).position === 'static') bar.style.position = 'relative';

    const L = { x: 0, v: 0, t: 0 }, R = { x: 0, v: 0, t: 0 }, P = { x: 0, v: 0, t: 0 };   // left edge, right edge, how hard it is pressed (0..1)
    let kL = 420, cL = 30, kR = 420, cR = 30;
    let raf = 0, lastT = 0, placed = false, pressed = false, dragging = false, pid = null, x0 = 0, px = 0, vx = 0, lastPx = 0, lastMoveT = 0;
    let suppressUntil = 0, passing = false, top = 0, hgt = 0, downItem = null, settleT = 0;

    const items = () => Array.from(bar.querySelectorAll(opt.item)).filter((x) => x !== el && x.offsetWidth > 0);
    const box = (it) => ({ l: it.offsetLeft, r: it.offsetLeft + it.offsetWidth, c: it.offsetLeft + it.offsetWidth / 2, w: it.offsetWidth, t: it.offsetTop, h: it.offsetHeight });
    const activeItem = () => (opt.active ? opt.active() : bar.querySelector('.active, .on, [aria-selected="true"]'));
    const nearest = (x) => { let best = null, bd = 1e9; items().forEach((it) => { const b = box(it), d = Math.abs(b.c - x); if (d < bd) { bd = d; best = it; } }); return best; };

    function springs(leadRight) {          // the front edge is quick, the back edge follows a little later: the highlight stretches, then snaps
      const fast = [560, 30], slow = [190, 22];
      [kR, cR] = leadRight ? fast : slow; [kL, cL] = leadRight ? slow : fast;
    }
    function aim(it, instant) {
      if (!it) { el.style.opacity = '0'; return; }
      const b = box(it);
      springs(b.c > (L.x + R.x) / 2);
      L.t = b.l; R.t = b.r; top = b.t; hgt = b.h;
      if (instant || !placed || calm()) { L.x = L.t; R.x = R.t; L.v = R.v = 0; placed = true; }
      el.style.opacity = '';
      kick();
    }
    function kick() { if (!raf) { lastT = now(); raf = requestAnimationFrame(frame); } }
    function stepS(s, k, c, dt) { const a = k * (s.t - s.x) - c * s.v; s.v += a * dt; s.x += s.v * dt; }
    function frame() {
      raf = 0;
      if (!bar.isConnected) { destroy(); return; }
      const t = now(), dt = clamp((t - lastT) / 1000, 0, 1 / 30); lastT = t;
      if (calm()) { L.x = L.t; R.x = R.t; P.x = P.t; L.v = R.v = P.v = 0; }
      else {
        // small steps keep the stiff springs steady at low frame rates
        const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
        for (let i = 0; i < n; i++) { stepS(L, kL, cL, h); stepS(R, kR, cR, h); stepS(P, 300, 26, h); }
      }
      if (R.x < L.x + 8) { const m = (L.x + R.x) / 2; L.x = m - 4; R.x = m + 4; }
      draw();
      const rest = (s) => Math.abs(s.t - s.x) < 0.15 && Math.abs(s.v) < 0.4;
      if (pressed || !(rest(L) && rest(R) && rest(P))) raf = requestAnimationFrame(frame);
      else { L.x = L.t; R.x = R.t; P.x = P.t; draw(); }
    }
    function draw() {
      const p = clamp(P.x, 0, 1.2), w = R.x - L.x;
      const grow = opt.kind === 'tab' ? 7 : 4;                  // pressed, the lens swells past the bar a little
      el.style.transform = 'translate3d(' + (L.x - p * grow * 0.5).toFixed(2) + 'px,' + (top - p * grow * 0.5).toFixed(2) + 'px,0)';
      el.style.width = (w + p * grow).toFixed(2) + 'px';
      el.style.height = (hgt + p * grow).toFixed(2) + 'px';
      el.style.setProperty('--p', p.toFixed(3));
      // how much of each tab the highlight covers: the CSS fades the tab's colour in with it (--o)
      items().forEach((it) => {
        const b = box(it), ov = clamp((Math.min(R.x, b.r) - Math.max(L.x, b.l)) / b.w, 0, 1);
        it.style.setProperty('--o', ov.toFixed(3));
        if (opt.kind === 'tab' || opt.kind === 'seg') {
          const d = Math.abs(b.c - px) / Math.max(40, b.w), f = pressed ? clamp(1 - d / 1.3, 0, 1) : 0;   // items near the finger grow, like under a lens
          it.style.transform = f > 0.001 || p > 0.001 ? 'scale(' + (1 + (opt.kind === 'tab' ? 0.18 : 0.06) * f * clamp(p, 0, 1)).toFixed(3) + ')' : '';
        }
      });
      // the bar gives a little where it is pressed and leans with a quick drag
      if (p > 0.002) {
        const lean = clamp(vx * 0.0045, -3.5, 3.5) * clamp(p, 0, 1);
        bar.style.transformOrigin = px.toFixed(1) + 'px 50%';
        bar.style.transform = 'scale(' + (1 + 0.022 * p).toFixed(4) + ',' + (1 - 0.045 * p).toFixed(4) + ') skewX(' + (-lean).toFixed(2) + 'deg)';
      } else if (bar.style.transform) { bar.style.transform = ''; }
    }

    function localX(e) { const r = bar.getBoundingClientRect(); return (e.clientX - r.left) * (bar.offsetWidth / Math.max(1, r.width)); }
    function follow(x) {
      const list = items(); if (!list.length) return;
      const first = box(list[0]), last = box(list[list.length - 1]);
      const it = nearest(x), b = box(it), w = b.w * 1.08;
      const c = clamp(x, first.l + w / 2 - 6, last.r - w / 2 + 6);
      kL = kR = 760; cL = cR = 42;
      L.t = c - w / 2; R.t = c + w / 2; top = b.t; hgt = b.h;
      el.style.opacity = '';
      kick();
    }
    function onDown(e) {
      if (e.button !== 0 || pressed) return;
      const it = e.target.closest(opt.item.replace(/:scope > /g, ''));
      if (!it || !bar.contains(it) || it === el) return;
      if (opt.canDrag && !opt.canDrag()) return;
      pressed = true; dragging = false; pid = e.pointerId; downItem = it; x0 = px = lastPx = localX(e); vx = 0; lastMoveT = now();
      clearTimeout(settleT);
      P.t = 1; bar.classList.add('lens-live');
      follow(px);
    }
    function onMove(e) {
      if (!pressed || e.pointerId !== pid) return;
      const x = localX(e), t = now();
      if (!dragging && Math.abs(x - x0) > 7) {
        dragging = true;
        try { bar.setPointerCapture(pid); } catch (er) { /* old browser */ }
      }
      const dt = Math.max(1, t - lastMoveT); vx = vx * 0.6 + ((x - lastPx) / dt) * 1000 * 0.4; lastPx = x; lastMoveT = t;
      px = x; follow(x);
    }
    function release(e, cancelled) {
      if (!pressed || (e && e.pointerId !== pid)) return;
      pressed = false; P.t = 0; vx = 0; bar.classList.remove('lens-live');
      try { if (pid != null && bar.hasPointerCapture && bar.hasPointerCapture(pid)) bar.releasePointerCapture(pid); } catch (er) { /* fine */ }
      const wasDrag = dragging; dragging = false; pid = null;
      clearTimeout(settleT);
      if (cancelled) { sync(); return; }
      const target = wasDrag ? nearest(px) : downItem;
      aim(target);                                              // snap to the tab it was let go over (a tap: the tab that was tapped)
      if (wasDrag && target && target !== activeItem()) {
        suppressUntil = now() + 400;                            // the browser's own click after a drag would open the tab it started on
        setTimeout(() => { passing = true; try { target.click(); } finally { passing = false; } }, 0);
      }
      settleT = setTimeout(() => sync(), 480);                  // nothing opened (or it opened something else): back to the current tab
    }
    const onUp = (e) => release(e, false);
    const onCancel = (e) => release(e, true);
    const onClick = (e) => { if (!passing && now() < suppressUntil) { e.preventDefault(); e.stopPropagation(); } };
    const noDrag = (e) => e.preventDefault();
    const onResize = () => sync(true);
    bar.addEventListener('pointerdown', onDown);
    bar.addEventListener('pointermove', onMove);
    bar.addEventListener('pointerup', onUp);
    bar.addEventListener('pointercancel', onCancel);
    const onLost = (e) => { if (e.target === bar && pressed && dragging) release(e, false); };   // only the bar's own capture: a tab's bubbles up too
    bar.addEventListener('lostpointercapture', onLost);
    bar.addEventListener('click', onClick, true);
    bar.addEventListener('dragstart', noDrag);
    window.addEventListener('resize', onResize);

    function sync(instant) { if (!pressed) aim(activeItem(), instant); }
    function destroy() {
      cancelAnimationFrame(raf); raf = 0; clearTimeout(settleT);
      window.removeEventListener('resize', onResize);
      bar.removeEventListener('pointerdown', onDown); bar.removeEventListener('pointermove', onMove);
      bar.removeEventListener('pointerup', onUp); bar.removeEventListener('pointercancel', onCancel);
      bar.removeEventListener('click', onClick, true); bar.removeEventListener('dragstart', noDrag); bar.removeEventListener('lostpointercapture', onLost);
      delete bar.__lens;
    }
    const api = { sync, destroy, el };
    bar.__lens = api;
    requestAnimationFrame(() => sync(true));
    return api;
  }

  /* ---------- text morph ---------- */
  // the longest run of shared letters (in order), so "Log in" → "Logging in…" keeps L, o, g, space, i, n
  function lcs(a, b) {
    const n = a.length, m = b.length, d = [];
    for (let i = 0; i <= n; i++) { d.push(new Array(m + 1).fill(0)); }
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
    const pairs = []; let i = 0, j = 0;
    while (i < n && j < m) { if (a[i] === b[j]) { pairs.push([i, j]); i++; j++; } else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++; }
    return pairs;
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  function letters(text) { return Array.from(text).map((ch) => '<span class="mo-l">' + (ch === ' ' ? '&nbsp;' : esc(ch)) + '</span>').join(''); }
  function paint(el, text) {
    el.classList.add('mo'); el.setAttribute('data-i18n-skip', '');
    el.innerHTML = '<span class="sr-only">' + esc(text) + '</span><span class="mo-v" aria-hidden="true">' + letters(text) + '</span>';
    el.__mo = text;
  }
  function morph(el, to) {
    if (!el) return;
    to = String(to);
    const from = el.__mo != null ? el.__mo : el.textContent.trim();
    if (el.__moT) { clearTimeout(el.__moT); el.__moT = 0; }
    if (from === to && el.__mo != null) return;
    if (calm() || !el.isConnected || !el.offsetParent) { paint(el, to); return; }
    if (el.__mo == null) paint(el, from);
    const vis = el.querySelector('.mo-v'), base = el.getBoundingClientRect();
    const old = Array.from(vis.children).map((s) => { const r = s.getBoundingClientRect(); return { ch: s.textContent, x: r.left - base.left, y: r.top - base.top, w: r.width }; });
    const w0 = base.width;
    paint(el, to);
    const nv = el.querySelector('.mo-v'), nb = el.getBoundingClientRect();
    const fresh = Array.from(nv.children);
    const pairs = lcs(old.map((o) => o.ch), fresh.map((s) => s.textContent));
    const kept = new Set(pairs.map((p) => p[1])), gone = new Set(old.map((_, i) => i)); pairs.forEach((p) => gone.delete(p[0]));
    pairs.forEach(([i, j]) => {                                   // shared letters: start where they were, slide to where they are now
      const s = fresh[j], r = s.getBoundingClientRect(), dx = old[i].x - (r.left - nb.left), dy = old[i].y - (r.top - nb.top);
      if (Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3) s.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.22,.8,.24,1)' });
    });
    let k = 0;
    fresh.forEach((s, j) => {                                     // new letters fade in, one after another
      if (kept.has(j)) return;
      s.animate([{ opacity: 0, filter: 'blur(5px)', transform: 'translateY(.18em)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { duration: 380, delay: 90 + k++ * 22, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' });
    });
    gone.forEach((i) => {                                         // letters that are no longer there fade out where they stood
      const o = old[i], g = document.createElement('span');
      g.className = 'mo-ghost'; g.setAttribute('aria-hidden', 'true'); g.textContent = o.ch === ' ' ? '\u00a0' : o.ch;
      g.style.left = o.x + 'px'; g.style.top = o.y + 'px';
      el.appendChild(g);
      g.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(5px)', transform: 'translateY(-.18em)' }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).onfinish = () => g.remove();
    });
    if (Math.abs(nb.width - w0) > 0.5 && getComputedStyle(el).display.indexOf('inline') === 0) {
      el.animate([{ width: w0 + 'px' }, { width: nb.width + 'px' }], { duration: 420, easing: 'cubic-bezier(.22,.8,.24,1)' });
    }
  }

  /* ---------- ring → checkbox (the login button) ---------- */
  function ring(btn) {
    if (!btn) return null;
    let rc = btn.querySelector('.rc'), lab = btn.querySelector('.mo-host');
    if (!rc) {
      const text = btn.textContent.trim();
      btn.innerHTML = '<span class="rc" aria-hidden="true"><svg class="rc-ring" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/></svg><i class="rc-box"></i><svg class="rc-tick" viewBox="0 0 24 24"><path d="M7.4 12.4l3.1 3.1 6.2-6.6"/></svg></span><span class="mo-host"></span>';
      rc = btn.querySelector('.rc'); lab = btn.querySelector('.mo-host');
      paint(lab, text);
    }
    btn.classList.add('rc-btn');
    const wait = (ms) => new Promise((r) => setTimeout(r, calm() ? 0 : ms));
    let t0 = 0;
    return {
      spin(label) { t0 = now(); rc.className = 'rc on spin'; btn.classList.add('rc-busy'); btn.setAttribute('aria-busy', 'true'); if (label) morph(lab, label); },
      async done(label) {
        await wait(Math.max(0, 560 - (now() - t0)));               // the ring turns at least once, even when the answer comes at once
        rc.className = 'rc on spin close';                          // the ring closes …
        await wait(300);
        rc.className = 'rc on box';                                  // … becomes a checkbox …
        if (label) morph(lab, label);
        btn.classList.add('rc-ok');
        await wait(260);
        rc.className = 'rc on box tick';                             // … and draws its own tick
        btn.removeAttribute('aria-busy');
        await wait(520);
      },
      reset(label) { rc.className = 'rc'; btn.classList.remove('rc-busy', 'rc-ok'); btn.removeAttribute('aria-busy'); if (label) morph(lab, label); },
      label: lab,
    };
  }

  /* ---------- the features fan: one button; pressed, its links fly out of it one after another (stagger) and land in a glass panel ---------- */
  function fan(btn, panel) {
    let open = false, anims = [], closing = 0;
    const items = () => Array.from(panel.querySelectorAll('.fan-i'));
    const origin = () => { const o = (btn.querySelector('.fan-plus') || btn).getBoundingClientRect(); return [o.left + o.width / 2, o.top + o.height / 2]; };
    const stop = () => { anims.forEach((a) => { try { a.cancel(); } catch (e) { /* gone */ } }); anims = []; clearTimeout(closing); };
    function place() {                                 // below the button, or above it when the page has no room left under it
      panel.classList.remove('up');
      const r = btn.getBoundingClientRect(), ph = panel.offsetHeight;
      const tb = document.querySelector('.tabbar'), top = document.querySelector('.mtop');
      const lo = (tb && tb.offsetParent ? tb.getBoundingClientRect().top : window.innerHeight) - 8, hi = (top ? top.getBoundingClientRect().bottom : 0) + 8;
      if (r.bottom + 8 + ph > lo && r.top - 8 - ph > hi) panel.classList.add('up');
    }
    const outside = (e) => { if (!panel.contains(e.target) && !btn.contains(e.target)) hide(); };
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); hide(true); } };
    function show() {
      if (open) return; open = true; stop();
      panel.hidden = false; place();
      btn.classList.add('on'); btn.setAttribute('aria-expanded', 'true');
      document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', onKey);
      if (calm()) return;
      const [ox, oy] = origin();
      anims.push(panel.animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22,.8,.24,1)' }));
      items().forEach((it, i) => {
        const r = it.getBoundingClientRect(), dx = ox - (r.left + r.width / 2), dy = oy - (r.top + r.height / 2);
        anims.push(it.animate([
          { transform: 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(.2) rotate(' + (-28 + i * 4) + 'deg)', opacity: 0 },
          { opacity: 1, offset: 0.45 },
          { transform: 'none', opacity: 1 },
        ], { duration: 560, delay: 40 + i * 48, easing: 'cubic-bezier(.3,1.32,.5,1)', fill: 'backwards' }));
      });
    }
    function hide(focusBtn) {
      if (!open) return; open = false; stop();
      btn.classList.remove('on'); btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', onKey);
      if (focusBtn) btn.focus({ preventScroll: true });
      if (calm() || !panel.isConnected) { panel.hidden = true; return; }
      const [ox, oy] = origin(), list = items(), n = list.length;
      list.forEach((it, i) => {                          // back into the button, the last one first
        const r = it.getBoundingClientRect(), dx = ox - (r.left + r.width / 2), dy = oy - (r.top + r.height / 2);
        anims.push(it.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(.25) rotate(-20deg)', opacity: 0 }],
          { duration: 300, delay: (n - 1 - i) * 26, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }));
      });
      anims.push(panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, delay: 120 + n * 26, easing: 'ease-in', fill: 'forwards' }));
      closing = setTimeout(() => { if (!open) { panel.hidden = true; stop(); } }, 360 + n * 26);
    }
    btn.addEventListener('click', () => (open ? hide() : show()));
    panel.addEventListener('click', (e) => { if (e.target.closest('.fan-i')) { open = false; stop(); btn.classList.remove('on'); btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', onKey); } });
    return { show, hide, get open() { return open; }, destroy() { stop(); document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', onKey); } };
  }

  /* ---------- the language toggle ----------
     Its highlight is a lens too (it stretches over and snaps, and gives under a finger). It is made the first time the toggle is touched,
     because the toggle is drawn again on every page. Then the words change: in a View Transition where the browser has one (the old page
     blurs out while the new one blurs in, css/fx.css), otherwise a quick fade. The new page's own entrance animations are skipped. */
  function langLens(g) {
    if (g.__lens) return g.__lens;
    const lz = lens(g, { kind: 'lang', item: ':scope > button', active: () => g.querySelector('[aria-pressed="true"]') });
    lz.sync(true);                                     // at once on the current language, before the finger moves it
    return lz;
  }
  document.addEventListener('pointerdown', (e) => { const g = e.target.closest && e.target.closest('.lang'); if (g) langLens(g); }, true);
  function swapWords(done) {
    const root = document.documentElement;
    const settle = () => { try { document.getAnimations().forEach((a) => { if (a.animationName === 'rise' || a.animationName === 'pageIn') a.finish(); }); } catch (e) { /* old browser */ } };
    const go = () => { done(); settle(); };
    if (document.startViewTransition) {
      root.classList.add('vt-lang');
      let vt = null;
      try { vt = document.startViewTransition(go); } catch (e) { vt = null; }
      if (!vt) { root.classList.remove('vt-lang'); go(); return; }
      const end = () => root.classList.remove('vt-lang');
      vt.finished.then(end, end);
      return;
    }
    const app = document.getElementById('app') || document.body;
    const out = app.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-in', fill: 'forwards' });
    out.onfinish = () => { go(); out.cancel(); app.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.22,.8,.24,1)' }); };
  }
  function langSwap(btn, done) {
    const g = btn && btn.closest('.lang');
    if (!g || calm() || !g.isConnected || (!g.__t && btn.getAttribute('aria-pressed') === 'true')) { done(); return; }
    const l = btn.getAttribute('data-lang'), fresh = !g.__lens;
    g.__done = done; g.__to = l;                                           // a second press in flight wins: the last one counts
    langLens(g);
    const go = () => {
      document.querySelectorAll('.lang [data-lang]').forEach((x) => x.setAttribute('aria-pressed', String(x.getAttribute('data-lang') === l)));
      document.querySelectorAll('.lang').forEach((o) => { if (o.__lens) o.__lens.sync(); });
      clearTimeout(g.__t);
      g.__t = setTimeout(() => {                                           // the highlight lands first, then the words change
        g.__t = 0;
        const d = g.__done; g.__done = null;
        if (d && !(B.i18n && B.i18n.lang && B.i18n.lang() === g.__to)) swapWords(d);   // there and back again: nothing to change
      }, 340);
    };
    if (fresh) requestAnimationFrame(go); else go();                       // made just now (keyboard): let it settle on the old one first
  }

  /* ---------- the icon swap (≡ ↔ ×, settings ↔ ×): two icons stacked, the CSS blurs one into the other when .on changes ---------- */
  const swapIcons = (a, b) => '<span class="swap-i" aria-hidden="true"><span class="sw-a">' + a + '</span><span class="sw-b">' + b + '</span></span>';

  B.fx = { lens, morph, paint, ring, fan, swapIcons, langSwap, calm };
})();
