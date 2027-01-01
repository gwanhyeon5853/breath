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
        <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#36D9C6"/><stop offset="1" stop-color="#0D7F7B"/></linearGradient></defs>
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--ring-track, var(--well))" stroke-width="${stroke}"/>
        <circle class="ring-fg" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#rg)" stroke-width="${stroke}" stroke-linecap="round"
          stroke-dasharray="${circ.toFixed(1)}" style="--c:${circ.toFixed(1)};--o:${off.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
      </svg>
      <div class="ring-center">${raw(center.toString())}</div>
    </div>`;
  }

  function moodButtons(selected, name = 'mood') {
    return html`<div class="moods" role="radiogroup" aria-label="How are you feeling today?">${C().MOODS.map((m) => html`
      <button type="button" class="mood" role="radio" aria-checked="${u.tf(selected === m.v)}" data-${name}="${m.v}" style="--mc:${raw(m.color)}">
        <span>${m.label}</span>
      </button>`)}</div>`;
  }

  function header(title, sub, actions = '') {
    return html`<header class="page-head rise"><div><h1>${title}</h1>${sub ? html`<p class="muted">${sub}</p>` : ''}</div>${actions ? html`<div class="page-actions">${actions}</div>` : ''}</header>`;
  }

  function empty(ic, title, body, cta = '') {
    return html`<div class="empty"><h3>${title}</h3><p class="muted">${body}</p>${cta}</div>`;
  }

  /* 7-day mood bars (height = mood, dot = craving that day) */
  function weekBars(days) {
    const H = 120;
    return html`<div class="wbars" role="img" aria-label="Mood over the last 7 days">${days.map((d) => {
      const e = d.e; const m = e && e.mood;
      const mood = m && C().MOODS.find((x) => x.v === m);
      const hgt = m ? 22 + (m / 4) * (H - 22) : 8;
      const cr = e && e.craving > 0;
      return html`<div class="wbar-col" title="${u.fmtLong(d.key)}${e ? ', ' + B.t(mood ? mood.label : 'checked in') + (cr ? ', ' + B.t('craving: {level}', { level: B.t(C().CRAVING[e.craving].label).toLowerCase() }) : '') : ', ' + B.t('no check-in')}">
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
      return html`<span class="mdot ${m ? '' : 'none'}" style="${m ? 'background:' + m.color : ''}" title="${u.fmtDate(d.key)}, ${m ? B.t(m.label) : B.t('no check-in')}"></span>`;
    })}</div>`;
  }

  /* tiny inline sparkline of difficulty for stat tiles */
  function stat(label, value, sub = '', ic = '') {
    return html`<div class="stat"><div class="stat-top">${ic ? icon(ic) : ''}<span>${label}</span></div><div class="stat-val">${value}</div>${sub ? html`<div class="stat-sub">${sub}</div>` : ''}</div>`;
  }

  function badgeCard(b, earnedOn) {
    return html`<div class="badge ${earnedOn ? 'earned' : 'locked'}" title="${b.how}">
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
      // the highlight runs to the chosen tab (and follows a finger or the mouse dragged along the row): js/fx.js
      const sb = root.querySelector('.seg-bar');
      if (sb && B.fx) {
        const fits = () => sb.scrollWidth <= sb.clientWidth + 1;                 // a row too long for a small phone scrolls sideways instead
        sb.style.touchAction = fits() ? '' : 'pan-x pan-y';
        B.fx.lens(sb, { kind: 'seg', item: ':scope > .seg-b', active: () => sb.querySelector('.seg-b.on'), canDrag: fits }).sync();
      }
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
     The view itself lives in js/spotlight.js (shared with the intro page, which has no ui.js): B.ui.spotlight just calls it. */
  const spotlight = (o) => B.spotlight(o);

  B.ui = { spotlight, ring, moodButtons, header, empty, weekBars, moodStrip, stat, badgeCard, mailto, contactLinks, credits, seg };
})();
