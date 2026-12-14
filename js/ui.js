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
        <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9FD3B2"/><stop offset="1" stop-color="#5FA882"/></linearGradient></defs>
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

  B.ui = { ring, moodButtons, header, empty, weekBars, moodStrip, stat, badgeCard, mailto, contactLinks, credits };
})();
