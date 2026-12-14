/* BREATH — Daily check-in (short on purpose) */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, icon } = u;
  const C = () => B.content;

  const IMPROVE = ['Sleep earlier', 'Take more breaks', 'Move a little more', 'Reach out sooner', 'Plan for social moments', 'Drink more water'];
  const DIFF = ['Easy', 'Manageable', 'Mixed', 'Hard', 'Very hard'];

  function page(root, _params, query) {
    const p = B.store.p();
    const key = /^\d{4}-\d{2}-\d{2}$/.test(query.date || '') && query.date <= u.today() ? query.date : u.today();
    const isToday = key === u.today();
    const e = Object.assign({ mood: null, difficulty: null, craving: null, cravingContext: [], helped: [], improveTags: [], improve: '' }, p.checkins[key] || {});
    e.cravingContext = (e.cravingContext || []).slice(); e.helped = (e.helped || []).slice(); e.improveTags = (e.improveTags || []).slice();
    const existed = !!p.checkins[key];

    const toggle = (arr, v) => { const i = arr.indexOf(v); i >= 0 ? arr.splice(i, 1) : arr.push(v); };

    function form() {
      root.innerHTML = html`
      <div class="wrap wrap-narrow">
        ${B.ui.header(isToday ? 'Daily check-in' : 'Check-in for ' + u.fmtDate(key, { month: 'long', day: 'numeric' }), isToday ? 'Thirty seconds. Skip anything you like.' : 'Filling in a past day — that’s welcome.', existed ? html`<span class="tag tag-ok">${icon('check')} Already logged — you can update it</span>` : '')}
        <form class="ci-form" id="ciform" novalidate>
          <section class="card q rise" style="--d:1"><h2>How are you feeling${isToday ? ' today' : ''}?</h2>${B.ui.moodButtons(e.mood)}</section>

          <section class="card q rise" style="--d:2"><h2>How difficult was ${isToday ? 'today' : 'that day'}?</h2>
            <div class="scale" role="radiogroup" aria-label="Difficulty">${DIFF.map((d, i) => html`<button type="button" class="scale-b" role="radio" data-diff="${i + 1}" aria-checked="${u.tf(e.difficulty === i + 1)}"><b>${i + 1}</b><span>${d}</span></button>`)}</div></section>

          <section class="card q rise" style="--d:3"><h2>Did you experience cravings?</h2>
            <div class="chips" id="cr" role="radiogroup" aria-label="Cravings">${C().CRAVING.map((c) => html`<button type="button" class="chip" role="radio" data-cr="${c.v}" aria-pressed="${u.tf(e.craving === c.v)}">${c.label}</button>`)}</div>
            <div id="ctx" ${e.craving > 0 ? '' : 'hidden'} style="margin-top:18px"><div class="label">What was going on?</div>
              <div class="chips">${C().TRIGGERS.map((t) => html`<button type="button" class="chip" data-ctx="${t.id}" aria-pressed="${u.tf(e.cravingContext.includes(t.id))}">${t.label}</button>`)}</div></div></section>

          <section class="card q rise" style="--d:4"><h2>What helped you ${isToday ? 'today' : 'that day'}?</h2>
            <div class="chips">${C().HELPED.map((h) => html`<button type="button" class="chip" data-help="${h.id}" aria-pressed="${u.tf(e.helped.includes(h.id))}">${icon(h.icon)} ${h.label}</button>`)}</div></section>

          <section class="card q rise" style="--d:5"><h2>What would you like to improve ${isToday ? 'tomorrow' : 'next time'}?</h2>
            <div class="chips">${IMPROVE.map((t) => html`<button type="button" class="chip" data-imp="${t}" aria-pressed="${u.tf(e.improveTags.includes(t))}">${t}</button>`)}</div>
            <input class="input" id="imp" maxlength="120" placeholder="Anything else? (optional, one line)" value="${e.improve || ''}" style="margin-top:14px"></section>

          <div class="ci-actions rise" style="--d:6"><button class="btn btn-primary btn-lg" id="save" type="submit" ${e.mood ? '' : 'disabled'}>${existed ? 'Update check-in' : 'Save check-in'} ${icon('check')}</button><span class="muted small" id="need" ${e.mood ? 'hidden' : ''}>Pick a mood to save.</span></div>
        </form>
      </div>`.s;

      u.$('#imp', root).addEventListener('input', (ev) => { e.improve = ev.target.value; });
      u.$('#ciform', root).addEventListener('submit', (ev) => {
        ev.preventDefault(); if (!e.mood) return;
        B.store.upsertCheckin(key, { mood: e.mood, difficulty: e.difficulty, craving: e.craving, cravingContext: e.cravingContext, helped: e.helped, improveTags: e.improveTags, improve: (e.improve || '').trim() });
        B.stats.checkBadges(); done();
      });
    }

    function onClick(ev) {
        const save = u.$('#save', root); if (!save) return;
        const mood = ev.target.closest('[data-mood]');
        if (mood) { e.mood = +mood.dataset.mood; u.$$('.mood', root).forEach((x) => x.setAttribute('aria-checked', String(x === mood))); save.disabled = false; u.$('#need', root).hidden = true; return; }
        const d = ev.target.closest('[data-diff]');
        if (d) { e.difficulty = +d.dataset.diff; u.$$('.scale-b', root).forEach((x) => x.setAttribute('aria-checked', String(x === d))); return; }
        const cr = ev.target.closest('[data-cr]');
        if (cr) { e.craving = +cr.dataset.cr; u.$$('#cr .chip', root).forEach((x) => x.setAttribute('aria-pressed', String(x === cr))); u.$('#ctx', root).hidden = e.craving === 0; if (e.craving === 0) e.cravingContext = []; return; }
        const pairs = [['[data-ctx]', 'ctx', e.cravingContext], ['[data-help]', 'help', e.helped], ['[data-imp]', 'imp', e.improveTags]];
        for (const [sel, name, arr] of pairs) {
          const b = ev.target.closest(sel);
          if (b) {
            let v = b.dataset[name];
            if (name === 'help' && v === 'nothing' && !arr.includes('nothing')) arr.length = 0;
            if (name === 'help' && v !== 'nothing') { const i = arr.indexOf('nothing'); if (i >= 0) arr.splice(i, 1); u.$$('[data-help="nothing"]', root).forEach((x) => x.setAttribute('aria-pressed', 'false')); }
            toggle(arr, v); b.setAttribute('aria-pressed', String(arr.includes(v)));
            if (name === 'help' && v === 'nothing') u.$$('[data-help]', root).forEach((x) => { if (x !== b) x.setAttribute('aria-pressed', 'false'); });
            return;
          }
        }
    }

    function done() {
      const hard = e.craving >= 2 || e.mood === 1;
      const run = B.stats.checkinRun(p);
      root.innerHTML = html`
      <div class="wrap wrap-narrow">
        <section class="card center done-card rise">
          <div class="done-ic">${icon(hard ? 'heart' : 'check')}</div>
          <h1>${hard ? 'Thank you for being honest.' : 'Check-in saved.'}</h1>
          <p class="muted lead">${hard ? 'Hard days are part of this — and writing them down is exactly how patterns become clear. Support is one tap away if you want it.' : run >= 2 ? `That’s ${run} days in a row. Steady attention builds self-awareness.` : 'Every check-in makes your insights a little sharper.'}</p>
          <div class="row row-center" style="margin-top:22px">
            ${hard ? html`<a class="btn btn-primary" href="#/sos">${icon('buoy')} Open Craving SOS</a><a class="btn btn-outline" href="#/coach">${icon('chat')} Talk to the coach</a>` : html`<a class="btn btn-primary" href="#/dashboard">Back to my day</a><a class="btn btn-outline" href="#/journey">See my journey</a>`}
          </div>
          <button class="btn btn-ghost btn-sm" id="edit" style="margin-top:12px">Edit this check-in</button>
        </section>
      </div>`.s;
      u.$('#edit', root).addEventListener('click', form);
    }

    root.addEventListener('click', onClick);
    form();
  }

  B.route('/checkin', { layout: 'app', title: 'Daily check-in', auth: true, needsOnboarding: true, page });
})();
