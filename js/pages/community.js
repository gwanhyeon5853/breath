/* BREATH — Community & Support.
 * Launch scope (per product plan): expert resources + official counselling links are live.
 * The public community stays CLOSED until moderation / safety tooling exists. */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, raw, icon } = u;
  const C = () => B.content;

  const KR = [
    { ic: 'phone', t: '금연상담전화 1544-9030', d: 'Free, confidential counseling from trained staff.', href: 'tel:1544-9030', cta: 'Call', tag: 'Korea' },
    { ic: 'globe', t: '금연길라잡이 · nosmokeguide.go.kr', d: 'Official guide with information, programs and local services.', href: 'https://www.nosmokeguide.go.kr/', cta: 'Visit', ext: true, tag: 'Korea' },
    { ic: 'steth', t: '보건소 금연클리닉', d: 'Many local public health centers (보건소) offer quit counseling. Ask your district office what’s available.', tag: 'Korea' },
    { ic: 'users', t: '청소년상담전화 1388', d: 'Free counseling for teenagers and young people — for stress, relationships and more.', href: 'tel:1388', cta: 'Call', tag: 'Korea · under 24' },
  ];
  const CRISIS = [
    { ic: 'heart', t: '자살예방상담전화 109', d: 'If you’re having thoughts of harming yourself. Call any time.', href: 'tel:109', cta: 'Call' },
    { ic: 'heart', t: '정신건강위기상담전화 1577-0199', d: 'Mental-health crisis counseling.', href: 'tel:1577-0199', cta: 'Call' },
    { ic: 'alert', t: 'Emergency: 119 / 112', d: 'If you or someone else is in immediate danger.', href: 'tel:119', cta: 'Call 119' },
  ];
  const INTL = [
    { t: 'Smokefree.gov (U.S.)', d: 'Quit tools and text programs. U.S. quit-line: 1-800-QUIT-NOW.', href: 'https://smokefree.gov/' },
    { t: 'NHS — Stop smoking / vaping (U.K.)', d: 'Free local stop-smoking services and advice.', href: 'https://www.nhs.uk/better-health/quit-smoking/' },
    { t: 'WHO — Tobacco', d: 'Global health information on tobacco and nicotine.', href: 'https://www.who.int/health-topics/tobacco' },
  ];
  const ASK = ['What options are there for support — counseling, programs or medication — and which suits me?', 'Are any medicines or nicotine replacement products appropriate for my age and health?', 'How can I handle withdrawal symptoms like sleep trouble or irritability?', 'Who can I contact if things feel too hard between appointments?'];
  const SAFETY = [
    ['Anonymous by default', 'Nicknames only. No real names, schools, photos or locations.'],
    ['Moderated before it’s public', 'Posts are reviewed first. Harassment, shaming and promotion of vaping are blocked.'],
    ['Report & block everywhere', 'One tap on any post or message, with human review.'],
    ['Crisis-aware', 'Posts that mention self-harm trigger resources and a human check.'],
    ['Age-appropriate spaces', 'Stricter rules and moderation for under-18s.'],
    ['Never used for ads', 'Community activity, chats and mood records are never used for advertising.'],
  ];

  const card = (r) => html`<div class="res"><div class="res-b"><b>${r.t}</b>${r.tag ? html` <span class="tag">${r.tag}</span>` : ''}<p class="muted small">${r.d}</p></div>${r.href ? html`<a class="btn btn-outline btn-sm" href="${r.href}" ${r.ext ? raw('target="_blank" rel="noopener noreferrer"') : ''}>${r.cta}${r.ext ? icon('external') : ''}</a>` : ''}</div>`;

  function summaryText(p, usr) {
    const j = B.stats.journey(p); const wk = B.stats.week(p); const ins = B.stats.insights(p);
    const T = B.t;
    const lines = [T('BREATH summary — prepared by me, on my device ({date})', { date: u.fmtDate(u.today(), { year: 'numeric', month: 'long', day: 'numeric' }) }), ''];
    lines.push(j.state === 'active' ? '• ' + T('Vape-free for {days} (goal: {goal}); longest stretch {longest}; started again {times}.', { days: u.plural(j.days, 'day'), goal: j.target, longest: u.plural(j.longest, 'day'), times: u.plural(j.restarts, 'time') }) : '• ' + T('I have not set a quit date yet.'));
    lines.push('• ' + T('Check-ins: {n1} total; {n2} in the last 7 days; cravings on {n3} of those days.', { n1: Object.keys(p.checkins).length, n2: wk.checkins, n3: wk.cravingDays }));
    lines.push('• ' + T('Urge-support (SOS) sessions: {n}.', { n: p.sos.filter((s) => s.done).length }));
    if (p.plan && p.plan.tags && p.plan.tags.length) lines.push('• ' + T('Situations where I tend to feel the urge: {list}.', { list: p.plan.tags.map((t) => T(C().labelOf(C().TRIGGERS, t))).join(', ') }));
    ins.list.slice(0, 3).forEach((i) => lines.push(`• ${T(i.text)}`));
    if (p.reasons.length) { lines.push(''); lines.push(T('Why this matters to me:')); p.reasons.slice(0, 3).forEach((r) => lines.push(`– ${r}`)); }
    lines.push('', T('Questions I’d like to ask:')); ASK.slice(0, 3).forEach((q) => lines.push(`– ${T(q)}`));
    return lines.join('\n');
  }
  const copy = u.copy;

  function page(root, _params, query) {
    const p = B.store.p(); const usr = B.store.user();
    let tab = ['help', 'cheer', 'story', 'anon'].includes(query.tab) ? query.tab : 'help';
    let encIdx = u.hash(u.today()) % C().ENCOURAGEMENTS.length;

    const TABS = [['help', 'Expert resources', 'steth'], ['cheer', 'Encouragement', 'sun'], ['story', 'Personal stories', 'pen'], ['anon', 'Anonymous support', 'users']];
    function body() {
      if (tab === 'help') return html`
        <div class="res-sec" data-find="talk"><h2>Talk to a person</h2><p class="muted">BREATH is a self-help tool. Trained counselors can offer what an app can’t.</p><div class="res-list">${KR.map(card)}</div></div>
        <div class="res-sec card" data-find="teen"><h2>Too embarrassed to ask for help?</h2><p class="muted">Lots of teens feel this way. The teen guide shows how to start in private, who you could tell and exactly what you could say.</p><a class="btn btn-primary" href="#/teens">Open the teen guide ${icon('arrow-right')}</a></div>
        <div class="res-sec" data-find="crisis"><h2>If you’re struggling emotionally</h2><div class="res-list">${CRISIS.map(card)}</div></div>
        <div class="res-sec card" data-find="prepare"><h2>Preparing for a conversation</h2><p class="muted">Bring a short summary of your own records to a counselor or doctor. It’s created on this device and only shared if you copy it.</p>
          <ul class="ask">${ASK.map((q) => html`<li>${icon('message')}<span>${q}</span></li>`)}</ul><button class="btn btn-primary" id="summary">${icon('file')} Create my summary</button></div>
        <div class="res-sec" data-find="intl"><h2>Outside Korea</h2><div class="res-list">${INTL.map((r) => html`<div class="res"><div class="res-b"><b>${r.t}</b><p class="muted small">${r.d}</p></div><a class="btn btn-outline btn-sm" href="${r.href}" target="_blank" rel="noopener noreferrer">Visit ${icon('external')}</a></div>`)}</div></div>`;
      if (tab === 'cheer') {
        const earned = B.stats.BADGES.filter((b) => p.badges[b.id]);
        return html`
        <div class="cheer card card-dark"><div class="cheer-q">“${C().ENCOURAGEMENTS[encIdx]}”</div><button class="btn btn-outline btn-sm" id="another">${icon('refresh')} Another</button></div>
        <div class="res-sec" data-find="moments"><h2>Moments worth celebrating</h2>
          ${earned.length ? html`<div class="badges">${earned.map((b) => B.ui.badgeCard(b, p.badges[b.id]))}</div>` : html`<p class="muted">Your first badge is closer than you think — a single check-in is enough.</p>`}</div>
        <div class="res-sec card card-soft" data-find="people"><h2>Support from people around you</h2><p>Choose someone calm and non-judgmental and tell them how to help: “I don’t need advice — could you check in on me on Friday night?” <a class="link" href="#/learn/stay-tell">Read more ${icon('arrow-right')}</a></p></div>`;
      }
      if (tab === 'story') return html`
        <div class="res-sec card" data-find="reasons"><div class="sec-row"><h2>Your reasons</h2><button class="btn btn-outline btn-sm" id="add">${icon('plus')} Add</button></div>
          ${p.reasons.length ? html`<ul class="reasons">${p.reasons.map((r, i) => html`<li><span>${r}</span><button class="icon-btn" data-del="${i}" aria-label="Remove reason">${icon('trash')}</button></li>`)}</ul>` : html`<p class="muted">Write one honest sentence about why this matters. It will show up in SOS when you need it.</p>`}
        </div>
        <div class="res-sec card" data-find="letter"><h2>A letter to your future self</h2><p class="muted small">${B.store.account() ? 'Private. Saved only to your account.' : 'Private. Stored on this device only.'}</p><textarea class="textarea" id="letter" rows="6" maxlength="1500" placeholder="Dear future me…">${p.letter || ''}</textarea><div class="row" style="margin-top:10px"><span class="xs muted" id="lsaved"></span></div></div>
        <div class="res-sec card card-soft" data-find="stories"><h2>Stories from others</h2><p>We’ll share stories only with the author’s clear consent, with names and details removed, once our moderation tools are ready. Until then, we won’t show anything we can’t stand behind.</p></div>`;
      return html`
        <div class="lock-card card card-dark"><div><h2>Anonymous support is not open yet</h2><p>We’d rather open late than open unsafe. The community will switch on only after the safeguards below are in place and tested.</p></div></div>
        <div class="res-sec"><h2>The standards it has to meet</h2><div class="safe-list">${SAFETY.map(([t, d]) => html`<div class="safe"><div><b>${t}</b><p class="muted small">${d}</p></div><span class="tag">In design</span></div>`)}</div></div>
        <p class="muted small">${B.th('In the meantime, counselors at {tel} can offer real conversations — for free.', { tel: html`<a class="link" href="tel:1544-9030">1544-9030</a>` })}</p>`;
    }

    function view() {
      root.innerHTML = html`
      <div class="wrap wrap-narrow-lg">
        ${B.ui.header('Community & Support', 'You don’t have to do this alone.')}
        <div class="tabs rise" style="--d:1" role="tablist" aria-label="Support sections">${TABS.map(([id, t, ic]) => html`<button role="tab" class="tab" id="tab-${id}" aria-selected="${u.tf(tab === id)}" data-tab="${id}">${icon(ic)}<span>${t}</span></button>`)}</div>
        <div class="tabpanel rise" style="--d:2" role="tabpanel" aria-labelledby="tab-${tab}">${body()}</div>
      </div>`.s;
      if (window.matchMedia && window.matchMedia('(max-width: 760px)').matches) {      // phones: only the first block is open, the others fold up under their heading
        u.$$('.res-sec', root).forEach((s, i) => { if (!s.querySelector('h2')) return; s.classList.add('fold'); if (i === 0) s.classList.add('open'); });
      }
    }
    view();

    root.addEventListener('click', (e) => {
      const fh = e.target.closest('.res-sec.fold h2');
      if (fh && !e.target.closest('button, a')) { const sec = fh.closest('.res-sec'); sec.classList.toggle('open'); return; }
      const t = e.target.closest('[data-tab]');
      if (t) { tab = t.dataset.tab; history.replaceState(null, '', `#/community?tab=${tab}`); view(); return; }
      if (e.target.closest('#another')) { encIdx = (encIdx + 1) % C().ENCOURAGEMENTS.length; view(); return; }
      if (e.target.closest('#add')) { B.flows.addReason(view); return; }
      const del = e.target.closest('[data-del]');
      if (del) { p.reasons.splice(+del.dataset.del, 1); B.store.save(); view(); return; }
      if (e.target.closest('#summary')) {
        const text = summaryText(p, usr);
        const m = u.modal({ title: 'My summary', wide: true, body: html`<p class="muted small" style="margin-bottom:12px">Built from your own records on this device. Edit it before sharing if you like.</p><textarea class="textarea" id="sumtext" rows="14" style="font-size:14px">${text}</textarea>`, actions: [{ label: 'Close', kind: 'btn-outline' }, { label: 'Copy to clipboard', kind: 'btn-primary', keepOpen: true, onClick: async (box) => { u.toast((await copy(u.$('#sumtext', box).value)) ? 'Copied.' : 'Couldn’t copy — select the text and copy it manually.', { icon: 'copy' }); return false; } }] });
      }
    });
    root.addEventListener('input', u.debounce((e) => {
      if (e.target.id === 'letter') { p.letter = e.target.value; B.store.save(); const s = u.$('#lsaved', root); if (s) B.fx.morph(s, B.t(B.store.account() ? 'Saved to your account' : 'Saved on this device')); }
    }, 400));
  }

  B.route('/community', { layout: 'app', title: 'Community & Support', auth: true, needsOnboarding: true, page });
  B.help = { KR, CRISIS, INTL };                  // the help lines, for the search in the top bar (js/search.js)
})();
