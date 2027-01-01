/* BREATH — numbers that roll and wheels that turn. Loaded right after js/fx.js; adds to B.fx.
 *
 *   B.fx.odo(el, { value, group })                  an odometer: set(v) rolls every digit to its new number, one number at a time, blurring while it
 *                                                   moves (the higher digits a beat later). A new digit slides in from nothing, a lost one folds away.
 *                                                   group: thousands separators (15,000). Decorative: put the value in words on the control itself.
 *   B.fx.wheel(el, { items, value, label, onChange })   one wheel to pick from, like a phone's date picker. Swipe it, drag it with the mouse, scroll it,
 *                                                   tap a row or use the arrow keys. The row in the middle is big and sharp; rows further away shrink,
 *                                                   fade and blur, as on a turning drum. onChange(v) runs as soon as another row reaches the middle.
 *   B.fx.datePick(el, { value, min, max, onChange })    three wheels for a YYYY-MM-DD date (year, month, day; in English month, day, year).
 * With reduced motion the digits and wheels jump straight to their place. */
(function () {
  const B = window.BREATH;
  const fx = B.fx;
  const calm = fx.calm;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const H = 1.18;                                          // one digit cell of the odometer, in em

  /* ---------- the odometer ---------- */
  function odo(el, o) {
    const opt = Object.assign({ value: 0, group: false }, o);
    el.classList.add('odo'); el.setAttribute('aria-hidden', 'true'); el.setAttribute('data-i18n-skip', '');
    el.innerHTML = '';
    const cells = (() => { let s = ''; for (let k = 0; k < 40; k++) s += '<span>' + (k % 10) + '</span>'; return s; })();
    const cols = [];                                       // cols[0] is the ones
    let value = null;

    function makeCol(i) {
      const w = document.createElement('span'); w.className = 'odo-w';
      w.innerHTML = '<span class="odo-c"><span class="odo-s">' + cells + '</span></span>' + (opt.group && i > 0 && i % 3 === 0 ? '<span class="odo-sep">,</span>' : '');
      const c = w.firstChild;
      return { w, c, s: c.firstChild, pos: 10, anim: null, blur: null };
    }
    const place = (col, p) => { col.s.style.transform = 'translateY(' + (-p * H).toFixed(3) + 'em)'; };
    function now(col) {                                    // where the strip is right now, in cells (it may be half way)
      if (!col.anim) return col.pos;
      const cs = getComputedStyle(col.s), m = cs.transform, fs = parseFloat(cs.fontSize) || 16;
      if (!m || m === 'none') return col.pos;
      const ty = parseFloat(m.slice(m.indexOf('(') + 1).split(',')[5]);
      return isFinite(ty) ? -ty / fs / H : col.pos;
    }
    function roll(col, d, dir, delay) {
      const cd = ((Math.round(col.pos) % 10) + 10) % 10;
      if (cd === d) return;
      const steps = dir >= 0 ? (d - cd + 10) % 10 : -((cd - d + 10) % 10);
      let from = now(col), to = col.pos + steps;
      const shift = Math.floor((to - 10) / 10) * 10;      // the strip repeats every ten cells: stay in the middle of it
      from -= shift; to -= shift;
      col.pos = to;
      if (col.anim) { col.anim.cancel(); col.anim = null; }
      if (col.blur) { col.blur.cancel(); col.blur = null; }
      if (calm() || !el.isConnected || !col.s.animate) { place(col, to); return; }
      place(col, to);
      const dist = Math.abs(to - from), dur = clamp(360 + dist * 70, 360, 980);
      const a = col.s.animate([{ transform: 'translateY(' + (-from * H).toFixed(3) + 'em)' }, { transform: 'translateY(' + (-to * H).toFixed(3) + 'em)' }],
        { duration: dur, delay, easing: 'cubic-bezier(.22,.8,.2,1)', fill: 'backwards' });
      const bl = Math.min(2.8, .7 + dist * .34).toFixed(2);
      col.blur = col.c.animate([{ filter: 'blur(0px)' }, { filter: 'blur(' + bl + 'px)', offset: .28 }, { filter: 'blur(0px)' }], { duration: dur, delay, easing: 'ease-out' });
      col.anim = a;
      a.onfinish = () => { if (col.anim === a) col.anim = null; };
    }
    function set(v, instant) {
      v = Math.max(0, Math.round(+v || 0));
      if (v === value && !instant) return;
      const first = value == null || instant, dir = value == null || v >= value ? 1 : -1;
      value = v;
      const str = String(v), n = str.length, still = calm() || !el.isConnected;
      while (cols.length < n) {                            // a new digit on the left: it opens up from nothing
        const c = makeCol(cols.length); cols.push(c);
        el.insertBefore(c.w, el.firstChild);
        place(c, 10);
        if (!first && !still && c.w.animate) {
          const w = c.w.getBoundingClientRect().width;
          c.w.animate([{ width: '0px', opacity: 0 }, { width: w + 'px', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.3,1.1,.4,1)' });
        }
      }
      while (cols.length > n) {                            // a lost digit folds away
        const c = cols.pop();
        if (first || still || !c.w.animate) { c.w.remove(); continue; }
        const w = c.w.getBoundingClientRect().width;
        roll(c, 0, -1, 0);
        const a = c.w.animate([{ width: w + 'px', opacity: 1 }, { width: '0px', opacity: 0 }], { duration: 340, easing: 'ease-in', fill: 'forwards' });
        a.onfinish = () => c.w.remove();
      }
      for (let i = 0; i < n; i++) {
        const d = +str[n - 1 - i], c = cols[i];
        if (first) { if (c.anim) { c.anim.cancel(); c.anim = null; } c.pos = 10 + d; place(c, c.pos); continue; }
        roll(c, d, dir, i * 38);
      }
    }
    set(opt.value, true);
    return { set, get: () => value, el };
  }

  /* ---------- one wheel ---------- */
  const ROW = 32;                                          // px: one row (css/fx.css .wh-i)
  function wheel(el, o) {
    const opt = Object.assign({ items: [], value: null, label: '', onChange: null, rows: 5 }, o);
    el.classList.add('wh'); el.tabIndex = 0;
    el.setAttribute('role', 'spinbutton'); el.setAttribute('data-i18n-skip', '');
    if (opt.label) el.setAttribute('aria-label', opt.label);
    el.innerHTML = '<div class="wh-s"></div>';
    const s = el.firstChild, pad = ROW * (opt.rows - 1) / 2;
    s.style.padding = pad + 'px 0';
    el.style.height = ROW * opt.rows + 'px';
    let items = [], idx = 0, raf = 0, drag = null, noClick = false;

    function aria() {
      const it = items[idx]; if (!it) return;
      el.setAttribute('aria-valuenow', String(it.v)); el.setAttribute('aria-valuetext', it.text || it.label);
      el.setAttribute('aria-valuemin', String(items[0].v)); el.setAttribute('aria-valuemax', String(items[items.length - 1].v));
    }
    function build(list, v) {
      items = list;
      s.innerHTML = list.map((it, i) => '<div class="wh-i" data-i="' + i + '">' + it.label + '</div>').join('');
      const j = list.findIndex((it) => it.v === v);
      idx = j < 0 ? clamp(idx, 0, list.length - 1) : j;
      el.scrollTop = idx * ROW;
      aria(); paint();
    }
    function paint() {
      raf = 0;
      const c = el.scrollTop / ROW, kids = s.children;
      const lo = Math.max(0, Math.floor(c) - 4), hi = Math.min(kids.length - 1, Math.ceil(c) + 4);
      for (let i = lo; i <= hi; i++) {
        const d = i - c, a = Math.min(Math.abs(d), 3), k = kids[i];
        k.style.transform = 'rotateX(' + (-d * 19).toFixed(1) + 'deg) scale(' + (1 - a * .13).toFixed(3) + ')';   // the drum turns: away from the middle, smaller
        k.style.opacity = (1 - a * .3).toFixed(3);
        k.style.filter = a > .04 ? 'blur(' + (a * .7).toFixed(2) + 'px)' : 'none';
        k.classList.toggle('on', a < .5);
      }
      const ni = clamp(Math.round(c), 0, items.length - 1);
      if (ni !== idx) { idx = ni; aria(); if (opt.onChange) opt.onChange(items[idx].v, idx); }
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint); };
    function go(i, smooth) {
      i = clamp(i, 0, items.length - 1);
      el.scrollTo({ top: i * ROW, behavior: smooth && !calm() ? 'smooth' : 'auto' });
      if (!smooth || calm()) paint();
    }
    el.addEventListener('scroll', onScroll, { passive: true });
    /* the mouse: drag the wheel like a finger, with a little glide when let go */
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      e.preventDefault(); el.focus({ preventScroll: true });
      const t = performance.now();
      drag = { y: e.clientY, top: el.scrollTop, moved: false, v: 0, ly: e.clientY, lt: t, id: e.pointerId };
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dy) > 3) { drag.moved = true; el.classList.add('wh-drag'); try { el.setPointerCapture(e.pointerId); } catch (er) { /* gone */ } }
      if (!drag.moved) return;
      el.scrollTop = drag.top - dy;
      const t = performance.now(), dt = t - drag.lt;
      if (dt > 0) { drag.v = drag.v * .5 + ((e.clientY - drag.ly) / dt) * .5; drag.ly = e.clientY; drag.lt = t; }
    });
    const up = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      if (!d.moved) return;
      el.classList.remove('wh-drag');
      noClick = true; setTimeout(() => { noClick = false; }, 0);
      const glide = performance.now() - d.lt < 80 ? d.v * 170 : 0;
      go(Math.round((el.scrollTop - glide) / ROW), true);
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('click', (e) => { if (noClick) return; const r = e.target.closest('.wh-i'); if (r) go(+r.dataset.i, true); });
    /* the keyboard: up turns the wheel up (the next one comes to the middle), as on a spin button */
    el.addEventListener('keydown', (e) => {
      const k = e.key; let n = null;
      if (k === 'ArrowUp') n = idx + 1; else if (k === 'ArrowDown') n = idx - 1;
      else if (k === 'PageUp') n = idx + 5; else if (k === 'PageDown') n = idx - 5;
      else if (k === 'Home') n = 0; else if (k === 'End') n = items.length - 1;
      if (n == null) return;
      e.preventDefault(); go(n, true);
    });
    build(opt.items, opt.value);
    return {
      el, get: () => (items[idx] ? items[idx].v : null), count: () => items.length,
      set(v, smooth) { const j = items.findIndex((it) => it.v === v); if (j >= 0) go(j, smooth); },
      setItems(list, v) { build(list, v); },
    };
  }

  /* ---------- a date: three wheels ---------- */
  function datePick(el, o) {
    const opt = Object.assign({ value: null, min: null, max: null, onChange: null }, o);
    const ko = B.i18n.isKo(), loc = B.i18n.locale();
    const parse = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; };
    const today = parse(B.u.today());
    const v = parse(opt.value) || today, lo = parse(opt.min) || { y: today.y - 5 }, hi = parse(opt.max) || { y: today.y + 1 };
    const dim = (y, m) => new Date(y, m, 0).getDate();
    const mShort = new Intl.DateTimeFormat(loc, { month: 'short' }), mLong = new Intl.DateTimeFormat(loc, { month: 'long' });
    const years = []; for (let y = lo.y; y <= hi.y; y++) years.push({ v: y, label: ko ? y + '년' : String(y) });
    const months = Array.from({ length: 12 }, (_, i) => ({ v: i + 1, label: ko ? (i + 1) + '월' : mShort.format(new Date(2000, i, 1)), text: mLong.format(new Date(2000, i, 1)) }));
    const days = (y, m) => Array.from({ length: dim(y, m) }, (_, i) => ({ v: i + 1, label: ko ? (i + 1) + '일' : String(i + 1) }));
    el.classList.add('dp');
    const order = ko ? ['y', 'm', 'd'] : ['m', 'd', 'y'];
    el.innerHTML = '<span class="dp-band" aria-hidden="true"></span>' + order.map((k) => '<div data-k="' + k + '"></div>').join('');
    el.style.gridTemplateColumns = order.map((k) => (k === 'y' ? '1.2fr' : '1fr')).join(' ');
    const cur = { y: clamp(v.y, lo.y, hi.y), m: v.m, d: v.d };
    let want = cur.d, quiet = false, quietT = 0;          // want: the day picked last, kept when a short month passes by
    const key = () => cur.y + '-' + String(cur.m).padStart(2, '0') + '-' + String(cur.d).padStart(2, '0');
    const emit = () => { if (opt.onChange) opt.onChange(key()); };
    const W = {};
    function fixDays() {
      const n = dim(cur.y, cur.m);
      cur.d = Math.min(want, n);
      if (W.d && W.d.count() !== n) W.d.setItems(days(cur.y, cur.m), cur.d);
    }
    W.y = wheel(el.querySelector('[data-k="y"]'), { items: years, value: cur.y, label: B.t('Year'), onChange: (y) => { cur.y = y; if (!quiet) fixDays(); emit(); } });
    W.m = wheel(el.querySelector('[data-k="m"]'), { items: months, value: cur.m, label: B.t('Month'), onChange: (m) => { cur.m = m; if (!quiet) fixDays(); emit(); } });
    W.d = wheel(el.querySelector('[data-k="d"]'), { items: days(cur.y, cur.m), value: cur.d, label: B.t('Day'), onChange: (d) => { cur.d = d; if (!quiet) want = d; emit(); } });
    return {
      el, get: key,
      set(s, smooth) {                                     // e.g. "Today": the wheels turn to it
        const p = parse(s); if (!p) return;
        want = p.d; clearTimeout(quietT);
        if (W.d.count() !== dim(p.y, p.m)) W.d.setItems(days(p.y, p.m), Math.min(cur.d, dim(p.y, p.m)));
        quiet = !!smooth;
        W.y.set(p.y, smooth); W.m.set(p.m, smooth); W.d.set(p.d, smooth);
        const end = () => { quiet = false; cur.y = W.y.get(); cur.m = W.m.get(); cur.d = W.d.get(); want = cur.d; emit(); };
        if (smooth) quietT = setTimeout(end, 700); else end();
      },
    };
  }

  Object.assign(fx, { odo, wheel, datePick });
})();
