/* BREATH — Personal onboarding: one question at a time → personalised plan */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, raw, icon } = u;

  function page(root, _params, query) {
    const redo = !!query.redo;
    const p = B.store.p(); const usr = B.store.user();
    const Q = B.plan.QUESTIONS;
    const a = JSON.parse(JSON.stringify(redo ? p.answers || {} : {}));
    const skipped = new Set(redo ? p.skipped || [] : []);
    let idx = 0, dir = 1, timers = [];
    let startChoice = redo ? 'keep' : 'today', startDate = u.today(), goal = p.goalDays || 30;
    const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); };

    const val = (q) => a[q.id];
    const hasAnswer = (q) => (q.multi ? (val(q) || []).length > 0 : !!val(q));

    function frame(inner, { step, showSkip = true, showBack = true } = {}) {
      root.innerHTML = html`
      <div class="ob">
        <header class="ob-top">
          <button class="icon-btn ${showBack && idx > 0 ? '' : 'invis'}" id="back" aria-label="Back">${icon('arrow-left')}</button>
          <a href="#/" class="ob-logo">${u.logo()}</a>
          ${redo ? html`<a class="btn btn-ghost btn-sm" href="#/settings">Cancel</a>` : showSkip ? html`<button class="btn btn-ghost btn-sm" id="skip">Skip</button>` : html`<span style="width:64px"></span>`}
        </header>
        ${step !== undefined ? html`<div class="ob-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${Q.length}" aria-valuenow="${step + 1}" aria-label="Question ${step + 1} of ${Q.length}">${Q.map((_, i) => html`<i class="${i < step ? 'done' : i === step ? 'cur' : ''}"></i>`)}</div>` : ''}
        <main class="ob-main">${inner}</main>
      </div>`.s;
    }

    function question() {
      const q = Q[idx]; const sel = val(q);
      const isSel = (id) => (q.multi ? (sel || []).includes(id) : sel === id);
      frame(html`
        <section class="ob-step ${dir > 0 ? 'from-r' : 'from-l'}" aria-labelledby="qt">
          <div class="eyebrow">Question ${idx + 1} of ${Q.length}</div>
          <h1 id="qt">${q.title}</h1>
          <p class="muted">${q.sub}</p>
          <div class="ob-opts" role="${q.multi ? 'group' : 'radiogroup'}" aria-labelledby="qt">
            ${q.options.map((o) => html`<button class="opt" role="${q.multi ? 'checkbox' : 'radio'}" aria-checked="${u.tf(isSel(o.id))}" data-id="${o.id}"><span class="opt-ic">${icon(o.icon)}</span><span class="opt-t">${o.label}</span><span class="opt-check">${icon('check')}</span></button>`)}
          </div>
          ${q.other ? html`<div class="ob-other" id="other" ${isSel('other') ? '' : 'hidden'}><input class="input" id="other-in" maxlength="140" placeholder="Tell us in a few words (optional)" value="${a[q.id + 'Other'] || ''}"></div>` : ''}
          <div class="ob-foot">
            <button class="btn btn-primary btn-lg" id="next" ${hasAnswer(q) ? '' : 'disabled'}>${idx === Q.length - 1 ? 'Create my plan' : 'Continue'} ${icon('arrow-right')}</button>
            <p class="xs muted">${icon('lock')} Skip anything you’d rather not answer. We never ask for your birth date, school or address.</p>
          </div>
        </section>`, { step: idx });

      u.$('.ob-opts', root).addEventListener('click', (e) => {
        const b = e.target.closest('[data-id]'); if (!b) return;
        const id = b.dataset.id;
        if (q.multi) { const s = new Set(a[q.id] || []); s.has(id) ? s.delete(id) : s.add(id); a[q.id] = [...s]; }
        else a[q.id] = id;
        skipped.delete(q.id);
        u.$$('.opt', root).forEach((x) => x.setAttribute('aria-checked', String(q.multi ? (a[q.id] || []).includes(x.dataset.id) : a[q.id] === x.dataset.id)));
        if (q.other) { const o = u.$('#other', root); o.hidden = !(q.multi ? (a[q.id] || []).includes('other') : a[q.id] === 'other'); if (!o.hidden) u.$('#other-in', root).focus(); }
        u.$('#next', root).disabled = !hasAnswer(q);
        if (!q.multi) later(() => advance(1), 280); // single-choice: gentle auto-advance
      });
      if (q.other) u.$('#other-in', root).addEventListener('input', (e) => { a[q.id + 'Other'] = e.target.value; });
      u.$('#next', root).addEventListener('click', () => advance(1));
      const sk = u.$('#skip', root); if (sk) sk.addEventListener('click', () => { skipped.add(q.id); delete a[q.id]; advance(1); });
      u.$('#back', root).addEventListener('click', () => { dir = -1; idx--; question(); });
    }

    function advance() {
      dir = 1;
      if (idx < Q.length - 1) { idx++; question(); } else building();
    }

    function building() {
      const phrases = ['Listening to your answers…', 'Matching strategies to your triggers…', 'Shaping your plan…'];
      frame(html`<section class="ob-build"><div class="ob-orb" aria-hidden="true"><i></i><i></i><i></i></div><h1 id="bt">${phrases[0]}</h1><p class="muted">Nothing here leaves your device.</p></section>`, { showSkip: false, showBack: false });
      const h = u.$('#bt', root);
      later(() => (h.textContent = phrases[1]), 900); later(() => (h.textContent = phrases[2]), 1800); later(summary, 2700);
    }

    function summary() {
      const plan = B.plan.build(a);
      const showStart = !redo;
      if (!redo) { goal = plan.goalSuggestion; startChoice = plan.mode === 'quit' ? 'today' : 'later'; }
      const sec = (title, cards) => html`<div class="plan-sec"><h2>${title}</h2><div class="plan-grid">${cards.map((c) => html`<div class="plan-card"><div class="plan-ic">${icon(c.icon)}</div><div><h3>${c.title}</h3><p class="muted">${c.body}</p>${c.tools ? html`<div class="chips" style="margin-top:10px">${c.tools.map((t) => html`<span class="tag tag-ok">${t}</span>`)}</div>` : ''}</div></div>`)}</div></div>`;
      frame(html`
        <section class="ob-plan rise">
          <span class="pill pill-dot">Your BREATH plan</span>
          <h1>${plan.headline}</h1>
          <p class="muted lead">${plan.intro}</p>
          ${sec('What we’ll focus on', plan.focus)}
          ${sec('For the moments that matter', plan.strategies)}
          ${sec('How we’ll support you', plan.support)}
          ${showStart ? html`
          <div class="plan-sec plan-start">
            <h2>${plan.firstStep.title}</h2><p class="muted">${plan.firstStep.body}</p>
            <div class="seg seg-wrap" role="radiogroup" aria-label="Start date" id="start">
              <button role="radio" data-v="today" aria-pressed="${u.tf(startChoice === 'today')}">Start today</button>
              <button role="radio" data-v="date" aria-pressed="${u.tf(startChoice === 'date')}">Pick a date</button>
              <button role="radio" data-v="later" aria-pressed="${u.tf(startChoice === 'later')}">Not yet</button>
            </div>
            <div id="date-wrap" ${startChoice === 'date' ? '' : 'hidden'} style="margin-top:12px;max-width:260px"><input type="date" class="input" id="date" value="${startDate}" aria-label="Quit date"></div>
            <div class="label" style="margin-top:22px">A first goal <span class="muted" style="font-weight:400">(you can change it any time)</span></div>
            <div class="chips" id="goals" role="radiogroup" aria-label="Goal in days">${[7, 14, 30, 60, 90].map((d) => html`<button class="chip" role="radio" data-d="${d}" aria-pressed="${u.tf(goal === d)}">${d} days</button>`)}</div>
          </div>` : ''}
          <div class="ob-foot">
            ${redo ? '' : html`<p class="xs muted">${icon('vape')}<span>One last step: turn the vape you’re leaving behind into a character you’ll beat. You can skip it and do it later.</span></p>`}
            <button class="btn btn-primary btn-lg" id="finish">${redo ? 'Save my plan' : 'Next: design my vape'} ${icon('arrow-right')}</button>
          </div>
        </section>`, { showSkip: false, showBack: false });

      if (showStart) {
        u.$('#start', root).addEventListener('click', (e) => {
          const b = e.target.closest('[data-v]'); if (!b) return; startChoice = b.dataset.v;
          u.$$('#start button', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          u.$('#date-wrap', root).hidden = startChoice !== 'date';
        });
        u.$('#date', root).addEventListener('change', (e) => { startDate = e.target.value || u.today(); });
        u.$('#goals', root).addEventListener('click', (e) => {
          const b = e.target.closest('[data-d]'); if (!b) return; goal = +b.dataset.d;
          u.$$('#goals .chip', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        });
      }
      u.$('#finish', root).addEventListener('click', () => {
        p.answers = a; p.skipped = [...skipped]; p.plan = plan; p.onboarded = true;
        if (!p.reasons.length) p.reasons = plan.reasons.slice();
        if (!redo) {
          p.goalDays = goal;
          if (startChoice === 'today') B.store.setQuitDate(u.today());
          else if (startChoice === 'date') B.store.setQuitDate(startDate || u.today());
        }
        B.stats.awardBadges(p); B.store.save();
        u.toast(redo ? 'Your plan was updated.' : `Welcome${usr.guest ? '' : ', ' + usr.name}. Your plan is ready.`);
        B.go(redo || p.vape ? '#/dashboard' : '#/vape?first=1');   // a first-timer goes on to design the vape they are beating
      });
    }

    question();
    return () => timers.forEach(clearTimeout);
  }

  B.route('/onboarding', { layout: 'plain', title: 'Welcome', auth: true, cls: 'v-ob', page });
})();
