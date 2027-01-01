/* BREATH — the "up close" view of the vape character (a dark full-screen stage, just for fun).
 *
 *   B.spotlight({ svg: () => '<svg…>', name, sub, chips: ['D-12', 'HP 127 / 300'], tint: '#FF6A4D', flat: false, vape3d: () => artOptions, fruit: () => ({ id, ice }) })
 *
 * With `fruit`, the 3D view also puts that flavour's 3D fruit beside the vape (ice cubes round it when ice is on). js/fruit3d.js is fetched only then,
 * from the same folder as this file, so the app does not load it up front.
 * The character sits big in the middle; it tilts towards the pointer / your finger, a tap makes it bounce (with a few sparkles). If `vape3d` is given and the
 * device can do WebGL, js/vape3d.js swaps the flat picture for a real 3D model of the same vape (drag to spin, tap for a trick). Closes with the X, a tap
 * outside the character, or Esc. `svg` is called once, so every opening draws a fresh copy.
 *
 * It lives in its own file, and depends on nothing but B.vapeArt / B.vape3d, so BOTH sites use it: the app (B.ui.spotlight just calls this) and the intro page
 * (/about, where the character in "Meet my vape" opens it). Its three text strings come from B.t() when the app's translator is there, else from the small
 * table below, keyed by <html lang>.
 */
(function () {
  'use strict';
  const B = (window.BREATH = window.BREATH || {});

  const KO = {
    'Your vape, up close': '내 vape 크게 보기',
    'Tap it, tilt it — just for fun.': '눌러 보고 기울여 보세요. 그냥 재미로 만든 기능이에요.',
    'Drag to spin it, tap it for a trick.': '끌어서 돌려 보고, 눌러서 묘기를 부려 보세요.',
    'Tap to make it bounce': '눌러서 통통 튀게 하기',
    'Close': '닫기',
  };
  const t = (s) => (typeof B.t === 'function' ? B.t(s) : (document.documentElement.lang === 'ko' && KO[s]) || s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const X = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';

  /* js/fruit3d.js, fetched once and only when a fruit is wanted (the intro page already has it) */
  const HERE = (document.currentScript && document.currentScript.src) || '';
  let fruitLoad = null;
  const loadFruit = () => {
    if (B.fruit3d) return Promise.resolve(B.fruit3d);
    if (!fruitLoad) fruitLoad = new Promise((res, rej) => {
      if (!HERE) { rej(new Error('no path')); return; }
      const s = document.createElement('script'); s.src = HERE.replace(/spotlight\.js(\?.*)?$/, 'fruit3d.js$1'); s.async = true;
      s.onload = () => (B.fruit3d ? res(B.fruit3d) : rej(new Error('no fruit3d'))); s.onerror = () => { fruitLoad = null; rej(new Error('load')); };
      document.head.appendChild(s);
    });
    return fruitLoad;
  };

  let spotOpen = null;
  function spotlight({ svg, name = '', sub = '', chips = [], tint = B.tint || '#19B374', flat = false, vape3d = null, fruit = null, onClose = null } = {}) {
    if (spotOpen) return spotOpen;
    const calm = reduced();
    const last = document.activeElement;
    const el = document.createElement('div');
    el.className = 'spot' + (flat ? ' spot-flat' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t('Your vape, up close'));
    el.style.setProperty('--tint', /^#[0-9a-f]{3,8}$/i.test(tint) ? tint : (B.tint || '#19B374'));
    el.innerHTML =
      '<button type="button" class="spot-x" aria-label="' + esc(t('Close')) + '" data-close>' + X + '</button>' +
      '<div class="spot-glow" aria-hidden="true"></div>' +
      '<div class="spot-stage">' +
        '<div class="spot-tilt"><div class="spot-char" role="button" tabindex="0" aria-label="' + esc(t('Tap to make it bounce')) + '">' + svg() + '</div></div>' +
        '<div class="spot-floor" aria-hidden="true"></div>' +
      '</div>' +
      '<div class="spot-cap">' +
        (name ? '<b class="spot-name" data-i18n-skip>' + esc(name) + '</b>' : '') +
        (sub ? '<span class="spot-sub">' + esc(sub) + '</span>' : '') +
        (chips.length ? '<span class="spot-chips">' + chips.map((c) => '<i data-i18n-skip>' + esc(c) + '</i>').join('') + '</span>' : '') +
        '<small class="spot-hint">' + esc(t('Tap it, tilt it — just for fun.')) + '</small>' +
      '</div>';
    document.body.appendChild(el);
    const prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const tilt = el.querySelector('.spot-tilt'), ch = el.querySelector('.spot-char'), stage = el.querySelector('.spot-stage'), hint = el.querySelector('.spot-hint');
    let closed = false, three = null;
    const glow = el.querySelector('.spot-glow');
    const close = () => {
      if (closed) return; closed = true; spotOpen = null; if (three) { three.destroy(); three = null; }
      if (onClose) try { onClose(); } catch (e) { /* the caller's own business */ }
      document.removeEventListener('keydown', onKey); window.removeEventListener('hashchange', close);
      document.body.style.overflow = prevOverflow;
      const done = () => { el.remove(); if (last && last.focus) try { last.focus({ preventScroll: true }); } catch (e) { /* noop */ } };
      if (calm) done(); else { el.classList.add('out'); setTimeout(done, 200); }
    };
    const aim = (e) => {                                   // tilt towards the pointer (mouse hover, or a finger held down)
      if (three || calm || (e.pointerType !== 'mouse' && !e.buttons && e.pressure === 0)) return;
      const r = stage.getBoundingClientRect(); if (!r.width) return;
      const nx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width * .7), -1, 1), ny = clamp((e.clientY - (r.top + r.height / 2)) / (r.height * .7), -1, 1);
      tilt.style.setProperty('--ry', (nx * 16).toFixed(1) + 'deg'); tilt.style.setProperty('--rx', (-ny * 11).toFixed(1) + 'deg');
    };
    const rest = () => { tilt.style.setProperty('--ry', '0deg'); tilt.style.setProperty('--rx', '0deg'); };
    const bump = () => {
      if (hint) hint.classList.add('gone');
      if (three) { three.tap(); return; }
      if (calm) return;
      ch.classList.remove('bump'); void ch.offsetWidth; ch.classList.add('bump');
      const cols = ['#FFFFFF', B.tint || '#19B374', '#FF6A4D', '#FFD166', 'var(--tint)'];
      for (let i = 0; i < 9; i++) {
        const sp = document.createElement('i'); sp.className = 'spot-sp'; sp.setAttribute('aria-hidden', 'true');
        const ang = (Math.PI * 2 * i) / 9 + Math.random() * .5, dist = 90 + Math.random() * 70;
        sp.style.cssText = '--dx:' + (Math.cos(ang) * dist).toFixed(0) + 'px;--dy:' + (Math.sin(ang) * dist - 30).toFixed(0) + 'px;--c:' + cols[i % cols.length] + ';--s:' + (6 + Math.random() * 7).toFixed(0) + 'px';
        stage.appendChild(sp); setTimeout(() => sp.remove(), 900);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') {                                // keep the focus on the two buttons
        const f = [el.querySelector('.spot-x'), ch], i = f.indexOf(document.activeElement);
        e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
      }
    };
    ch.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bump(); } });
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]')) return close();
      if (e.target.closest('.spot-3d')) return;                // the 3D view handles its own taps (a tap beside the vape asks it to close)
      if (e.target.closest('.spot-char')) return bump();
      if (!e.target.closest('.spot-cap')) close();       // a tap on the empty area closes it
    });
    el.addEventListener('pointermove', aim); el.addEventListener('pointerdown', aim);
    el.addEventListener('pointerleave', rest); el.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') rest(); });
    document.addEventListener('keydown', onKey); window.addEventListener('hashchange', close);
    requestAnimationFrame(() => el.classList.add('on'));
    setTimeout(() => { const x = el.querySelector('.spot-x'); if (x) x.focus({ preventScroll: true }); }, 60);
    spotOpen = { close, el };
    /* real 3D (js/vape3d.js): loads on demand; the flat picture stays if the device can't do it */
    if (vape3d && B.vape3d && B.vape3d.available()) {
      setTimeout(() => {
        if (closed) return;
        let o3, fr = null; try { o3 = vape3d(); fr = fruit ? fruit() : null; } catch (e) { return; }
        if (fr && fr.id) loadFruit().catch(() => { /* the vape alone is fine */ });
        B.vape3d.mount({
          host: stage, opts: o3, tint, calm, isAlive: () => !closed, onMiss: close, studio: !!(fr && fr.id),
          onPulse: () => { if (glow) { glow.classList.remove('pulse'); void glow.offsetWidth; glow.classList.add('pulse'); } },
        }).then((api) => {
          if (!api) return;
          if (closed) { api.destroy(); return; }
          three = api; el.classList.add('is3d');
          if (hint) { hint.textContent = t('Drag to spin it, tap it for a trick.'); hint.classList.remove('gone'); }
          api.intro();
          if (fr && fr.id) loadFruit().then(() => { if (!closed && three === api) api.setFruit(fr.id, !!fr.ice); }).catch(() => { /* no fruit, still fine */ });
        }).catch(() => { /* keep the flat picture */ });
      }, 260);
    }
    return spotOpen;
  }

  B.spotlight = spotlight;
})();
