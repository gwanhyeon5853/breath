/* BREATH — shared UI pieces (progress ring, mood picker, charts, headers) */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, raw, icon } = u;
  const C = () => B.content;

  /* animated SVG progress ring; `center` is Safe html shown in the middle */
  function ring({ pct = 0, size = 220, stroke = 14, center = '', label = '' }) {
    const r = (size - stroke) / 2, circ = 2 * Math.PI * r, off = circ * (1 - u.clamp(pct, 0, 1));
    return html`<div class="ring" style="width:${size}px;height:${size}px" role="img" aria-label="${label || Math.round(pct * 100) + '% of goal'}">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
        <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7FE0B0"/><stop offset="1" stop-color="#5FA882"/></linearGradient></defs>
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--ring-track, #E4EAE3)" stroke-width="${stroke}"/>
        <circle class="ring-fg" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#rg)" stroke-width="${stroke}" stroke-linecap="round"
          stroke-dasharray="${circ.toFixed(1)}" style="--c:${circ.toFixed(1)};--o:${off.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
      </svg>
      <div class="ring-center">${raw(center.toString())}</div>
    </div>`;
  }

  function moodButtons(selected, name = 'mood') {
    return html`<div class="moods" role="radiogroup" aria-label="How are you feeling today?">${C().MOODS.map((m) => html`
      <button type="button" class="mood" role="radio" aria-checked="${u.tf(selected === m.v)}" data-${name}="${m.v}" style="--mc:${raw(m.color)}">
        <span class="mood-ic">${icon(m.icon)}</span><span>${m.label}</span>
      </button>`)}</div>`;
  }

  function header(title, sub, actions = '') {
    return html`<header class="page-head rise"><div><h1>${title}</h1>${sub ? html`<p class="muted">${sub}</p>` : ''}</div>${actions ? html`<div class="page-actions">${actions}</div>` : ''}</header>`;
  }

  function empty(ic, title, body, cta = '') {
    return html`<div class="empty"><div class="empty-ic">${icon(ic)}</div><h3>${title}</h3><p class="muted">${body}</p>${cta}</div>`;
  }

  /* 7-day mood bars (height = mood, dot = craving that day) */
  function weekBars(days) {
    const H = 120;
    return html`<div class="wbars" role="img" aria-label="Mood over the last 7 days">${days.map((d) => {
      const e = d.e; const m = e && e.mood;
      const mood = m && C().MOODS.find((x) => x.v === m);
      const hgt = m ? 22 + (m / 4) * (H - 22) : 8;
      const cr = e && e.craving > 0;
      return html`<div class="wbar-col" title="${u.fmtLong(d.key)}${e ? ' — ' + B.t(mood ? mood.label : 'checked in') + (cr ? ', ' + B.t('craving: {level}', { level: B.t(C().CRAVING[e.craving].label).toLowerCase() }) : '') : ' — ' + B.t('no check-in')}">
        <div class="wbar-dot" style="opacity:${cr ? 1 : 0}"></div>
        <div class="wbar-track" style="height:${H}px"><div class="wbar ${m ? '' : 'wbar-empty'}" style="height:${hgt}px;${mood ? 'background:' + mood.color : ''}"></div></div>
        <div class="wbar-day ${d.key === u.today() ? 'today' : ''}">${u.weekday(d.key, 'narrow')}</div>
      </div>`;
    })}</div>`;
  }

  /* 30-day mood dots */
  function moodStrip(days) {
    return html`<div class="mstrip" role="img" aria-label="Mood over the last ${days.length} days">${days.map((d) => {
      const m = d.e && d.e.mood && C().MOODS.find((x) => x.v === d.e.mood);
      return html`<span class="mdot ${m ? '' : 'none'}" style="${m ? 'background:' + m.color : ''}" title="${u.fmtDate(d.key)} — ${m ? B.t(m.label) : B.t('no check-in')}"></span>`;
    })}</div>`;
  }

  /* tiny inline sparkline of difficulty for stat tiles */
  function stat(label, value, sub = '', ic = '') {
    return html`<div class="stat"><div class="stat-top">${ic ? icon(ic) : ''}<span>${label}</span></div><div class="stat-val">${value}</div>${sub ? html`<div class="stat-sub">${sub}</div>` : ''}</div>`;
  }

  function badgeCard(b, earnedOn) {
    return html`<div class="badge ${earnedOn ? 'earned' : 'locked'}" title="${b.how}">
      <div class="badge-ic">${icon(earnedOn ? b.icon : 'lock')}</div>
      <div class="badge-t">${b.title}</div>
      <div class="badge-s">${earnedOn ? 'Earned ' + u.fmtDate(earnedOn) : b.how}</div>
    </div>`;
  }

  /* ---------- contact (mailto only — no form, no tracking, nothing is stored by BREATH) ---------- */
  const CONTACT_KINDS = {
    feedback: { label: 'Feedback', subject: '[BREATH] Feedback', lines: ['Hi! Here is my feedback about BREATH:', '', ''] },
    feature: { label: 'Feature request', subject: '[BREATH] Feature request', lines: ['Hi! I would love to see this in BREATH:', '', ''] },
    bug: { label: 'Bug report', subject: '[BREATH] Bug report', lines: ['What happened:', '', '', 'What I expected:', '', '', 'Page, device and browser (optional):', '', ''] },
    other: { label: 'Question or partnership', subject: '[BREATH] Question or partnership', lines: ['Hi! I have a question:', '', ''] },
  };
  function mailto(kind) {
    const k = CONTACT_KINDS[kind] || CONTACT_KINDS.other;
    const body = k.lines.map((l) => (l ? B.t(l) : '')).concat(['—', B.t('Please do not put health details or personal information in this email.')]).join('\n');
    return 'mailto:' + B.cfg.contactEmail + '?subject=' + encodeURIComponent(B.t(k.subject)) + '&body=' + encodeURIComponent(body);
  }
  function contactLinks(cls = '') {
    return html`<div class="contact-links ${cls}">${Object.keys(CONTACT_KINDS).map((k) => html`<a class="chip chip-link" href="${mailto(k)}">${CONTACT_KINDS[k].label}</a>`)}</div>`;
  }
  function credits() {
    const c = B.cfg.credits || {};
    return html`<ul class="credits" aria-label="Credits">
      <li><span class="muted">Developer</span> <b>${c.developer}</b></li>
      <li><span class="muted">Idea</span> <b>${c.idea}</b></li>
      <li><span class="muted">Design</span> <b>${c.design}</b></li>
    </ul>`;
  }

  /* ---------- phone "screens inside a page" ----------
     On a phone or a computer a long page becomes a few short screens: a sticky row of chips (.seg-bar) and sections tagged data-seg="id" (several ids may be
     space-separated). Only the chosen group is shown. The chip bar is styled in css/mobile.css (phones) and css/desktop.css (tablets and computers).
       const seg = B.ui.seg(root, 'home', [['today', 'Today'], ['journey', 'My journey']]);     // once per page visit
       ... ${seg.bar()} in the template, data-seg="today" on the sections ...;  seg.apply() after every render;  seg.destroy() in the page's clean-up */
  const segMQ = null;      // the screens are used at every width now (phone, tablet, computer); only the CSS differs (css/mobile.css, css/desktop.css)
  function seg(root, key, tabs, def) {
    const KEY = 'breath.seg.' + key;
    let cur = def || tabs[0][0];
    try { const s = sessionStorage.getItem(KEY); if (s && tabs.some((t) => t[0] === s)) cur = s; } catch (e) { /* private mode */ }
    const phone = () => true;
    function apply() {
      const on = phone();
      root.querySelectorAll('[data-seg]').forEach((el) => el.classList.toggle('seg-off', on && el.dataset.seg.split(' ').indexOf(cur) < 0));
      if (on) {                                  // the sticky bars stack under each other: tell the CSS how tall the ones above are
        const mt = document.querySelector('.mtop'), bar = root.querySelector('.seg-bar'), st = document.documentElement.style;
        if (mt) st.setProperty('--mtop-h', mt.offsetHeight + 'px'); if (bar) st.setProperty('--seg-h', bar.offsetHeight + 'px');
      }
      root.querySelectorAll('[data-seg-go]').forEach((b) => { const sel = b.dataset.segGo === cur; b.setAttribute('aria-selected', sel ? 'true' : 'false'); b.classList.toggle('on', sel); b.tabIndex = sel ? 0 : -1; });
    }
    function go(id, keepScroll) {
      if (id === cur) return; cur = id;
      try { sessionStorage.setItem(KEY, id); } catch (e) { /* private mode */ }
      apply();
      if (keepScroll) return;
      const bar = root.querySelector('.seg-bar'); if (!bar) return;
      const mt = document.querySelector('.mtop'), top = (mt ? mt.offsetHeight : 0) + 4, y = bar.getBoundingClientRect().top + (window.scrollY || 0) - top;
      if ((window.scrollY || 0) > y) window.scrollTo({ top: Math.max(0, y), behavior: 'auto' });
    }
    const onClick = (e) => { const b = e.target.closest('[data-seg-go]'); if (b && root.contains(b)) go(b.dataset.segGo); };
    const onKey = (e) => {
      const b = e.target.closest('[data-seg-go]'); if (!b || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      const ids = tabs.map((t) => t[0]), i = ids.indexOf(b.dataset.segGo), n = ids[(i + (e.key === 'ArrowRight' ? 1 : ids.length - 1)) % ids.length];
      go(n, true); const nb = root.querySelector('[data-seg-go="' + n + '"]'); if (nb) nb.focus();
    };
    const onMQ = () => apply();
    root.addEventListener('click', onClick); root.addEventListener('keydown', onKey);
    if (segMQ) { if (segMQ.addEventListener) segMQ.addEventListener('change', onMQ); else if (segMQ.addListener) segMQ.addListener(onMQ); }
    return {
      bar: () => html`<div class="seg-bar" role="tablist" aria-label="Sections">${tabs.map((t) => html`<button type="button" class="seg-b${t[0] === cur ? ' on' : ''}" role="tab" data-seg-go="${t[0]}" aria-selected="${t[0] === cur ? 'true' : 'false'}" tabindex="${t[0] === cur ? '0' : '-1'}">${t[1]}</button>`)}</div>`,
      apply, go, get current() { return cur; },
      destroy() { root.removeEventListener('click', onClick); root.removeEventListener('keydown', onKey); if (segMQ) { if (segMQ.removeEventListener) segMQ.removeEventListener('change', onMQ); else if (segMQ.removeListener) segMQ.removeListener(onMQ); } },
    };
  }

  /* ---------- "up close" view of the vape character (tap the character on Home or in the studio) ----------
     B.ui.spotlight({ svg: () => '<svg…>', name, sub, chips: ['D-12', 'HP 127 / 300'], tint: '#FF6A4D' })
     A full-screen stage with the character big in the middle. Just for fun: it tilts towards the pointer / your finger, and a tap makes it bounce
     (with a few sparkles). Closes with the X, a tap outside the character, or Esc. `svg` is called once, so every opening draws a fresh copy. */
  let spotOpen = null;
  function spotlight({ svg, name = '', sub = '', chips = [], tint = '#19B374', flat = false, vape3d = null } = {}) {
    if (spotOpen) return spotOpen;
    const calm = u.reduceMotion();
    const last = document.activeElement;
    const el = document.createElement('div');
    el.className = 'spot' + (flat ? ' spot-flat' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', B.t('Your vape, up close'));
    el.style.setProperty('--tint', /^#[0-9a-f]{3,8}$/i.test(tint) ? tint : '#19B374');
    el.innerHTML = html`
      <button type="button" class="spot-x" aria-label="Close" data-close>${icon('x')}</button>
      <div class="spot-glow" aria-hidden="true"></div>
      <div class="spot-stage">
        <div class="spot-tilt"><div class="spot-char" role="button" tabindex="0" aria-label="Tap to make it bounce">${raw(svg())}</div></div>
        <div class="spot-floor" aria-hidden="true"></div>
      </div>
      <div class="spot-cap">
        ${name ? html`<b class="spot-name" data-i18n-skip>${name}</b>` : ''}
        ${sub ? html`<span class="spot-sub">${sub}</span>` : ''}
        ${chips.length ? html`<span class="spot-chips">${chips.map((c) => html`<i data-i18n-skip>${c}</i>`)}</span>` : ''}
        <small class="spot-hint">Tap it, tilt it — just for fun.</small>
      </div>`.s;
    document.body.appendChild(el);
    const prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const tilt = el.querySelector('.spot-tilt'), ch = el.querySelector('.spot-char'), stage = el.querySelector('.spot-stage'), hint = el.querySelector('.spot-hint');
    let closed = false, three = null;
    const glow = el.querySelector('.spot-glow');
    const close = () => {
      if (closed) return; closed = true; spotOpen = null; if (three) { three.destroy(); three = null; }
      document.removeEventListener('keydown', onKey); window.removeEventListener('hashchange', close);
      document.body.style.overflow = prevOverflow;
      const done = () => { el.remove(); if (last && last.focus) try { last.focus({ preventScroll: true }); } catch (e) { /* noop */ } };
      if (calm) done(); else { el.classList.add('out'); setTimeout(done, 200); }
    };
    const aim = (e) => {                                   // tilt towards the pointer (mouse hover, or a finger held down)
      if (three || calm || (e.pointerType !== 'mouse' && !e.buttons && e.pressure === 0)) return;
      const r = stage.getBoundingClientRect(); if (!r.width) return;
      const nx = u.clamp((e.clientX - (r.left + r.width / 2)) / (r.width * .7), -1, 1), ny = u.clamp((e.clientY - (r.top + r.height / 2)) / (r.height * .7), -1, 1);
      tilt.style.setProperty('--ry', (nx * 16).toFixed(1) + 'deg'); tilt.style.setProperty('--rx', (-ny * 11).toFixed(1) + 'deg');
    };
    const rest = () => { tilt.style.setProperty('--ry', '0deg'); tilt.style.setProperty('--rx', '0deg'); };
    const bump = () => {
      if (hint) hint.classList.add('gone');
      if (three) { three.tap(); return; }
      if (calm) return;
      ch.classList.remove('bump'); void ch.offsetWidth; ch.classList.add('bump');
      const cols = ['#FFFFFF', '#19B374', '#FF6A4D', '#FFD166', 'var(--tint)'];
      for (let i = 0; i < 9; i++) {
        const sp = document.createElement('i'); sp.className = 'spot-sp'; sp.setAttribute('aria-hidden', 'true');
        const ang = (Math.PI * 2 * i) / 9 + Math.random() * .5, dist = 90 + Math.random() * 70;
        sp.style.cssText = `--dx:${(Math.cos(ang) * dist).toFixed(0)}px;--dy:${(Math.sin(ang) * dist - 30).toFixed(0)}px;--c:${cols[i % cols.length]};--s:${(6 + Math.random() * 7).toFixed(0)}px`;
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
        let o3; try { o3 = vape3d(); } catch (e) { return; }
        B.vape3d.mount({
          host: stage, opts: o3, tint, calm, isAlive: () => !closed, onMiss: close,
          onPulse: () => { if (glow) { glow.classList.remove('pulse'); void glow.offsetWidth; glow.classList.add('pulse'); } },
        }).then((api) => {
          if (!api) return;
          if (closed) { api.destroy(); return; }
          three = api; el.classList.add('is3d');
          if (hint) { hint.textContent = B.t('Drag to spin it, tap it for a trick.'); hint.classList.remove('gone'); }
          api.intro();
        }).catch(() => { /* keep the flat picture */ });
      }, 260);
    }
    return spotOpen;
  }

  B.ui = { spotlight, ring, moodButtons, header, empty, weekBars, moodStrip, stat, badgeCard, mailto, contactLinks, credits, seg };
})();
