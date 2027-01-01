/* BREATH — My Journey: stats, weekly progress, calendar, insights, badges */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, raw, icon } = u;
  const C = () => B.content;

  const MILESTONES = [[1, 'The first day'], [3, 'Three days'], [7, 'One week'], [14, 'Two weeks'], [30, 'One month'], [60, 'Two months'], [90, 'Three months']];
  const SUPPORT_LABEL = { breathing: 'Breathing exercise', break: 'Urge timer', activity: 'Activity', talk: 'Talked with the coach' };

  function page(root, _p, query) {
    const p = B.store.p();
    let month = u.today().slice(0, 7); let sel = u.today();
    const foldOpen = {};      // phones: long lists show 3 rows and a "Show all" button
    const foldBtn = (id, n) => (n > 3 ? html`<button type="button" class="fold-toggle" data-fold="${id}" data-n="${n}" aria-expanded="${foldOpen[id] ? 'true' : 'false'}">${foldOpen[id] ? B.t('Show fewer') : B.t('Show all {n}', { n })}</button>` : '');
    const seg = B.ui.seg(root, 'journey', [['week', 'This week'], ['cal', 'Calendar'], ['ach', 'Achievements']]);     // phones: three short screens
    const label = (list, id) => C().labelOf(list, id);

    const inStretch = (key) => (p.attempts || []).some((a) => key >= a.start && key <= (a.end ? u.addDays(a.end, -1) : u.today()));
    const isReset = (key) => (p.resets || []).some((r) => r.at === key);

    function calendar() {
      const first = u.parseKey(month + '-01'); const startDow = first.getDay();
      const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      const cells = [];
      for (let i = 0; i < startDow; i++) cells.push('<span class="cal-pad"></span>');
      for (let d = 1; d <= days; d++) {
        const key = `${month}-${u.pad(d)}`; const e = p.checkins[key]; const m = e && C().MOODS.find((x) => x.v === e.mood);
        const future = key > u.today();
        cells.push(`<button class="cal-d ${inStretch(key) ? 'stretch' : ''} ${isReset(key) ? 'reset' : ''} ${key === u.today() ? 'today' : ''} ${key === sel ? 'sel' : ''} ${future ? 'future' : ''}" data-d="${key}" ${future ? 'disabled' : ''} aria-label="${[u.fmtLong(key), m ? B.t('mood {mood}', { mood: B.t(m.label) }) : '', isReset(key) ? B.t('fresh start') : ''].filter(Boolean).join(', ')}"><span>${d}</span>${m ? `<i style="background:${m.color}"></i>` : ''}</button>`);
      }
      return cells.join('');
    }
    function detail() {
      const e = p.checkins[sel]; const m = e && C().MOODS.find((x) => x.v === e.mood);
      const sos = p.sos.filter((s) => u.dateKey(new Date(s.at)) === sel);
      const reset = (p.resets || []).find((r) => r.at === sel);
      const state = isReset(sel) ? 'A fresh start' : inStretch(sel) ? 'Part of a vape-free stretch' : '';
      return html`
        <div class="det-head"><div><h3>${u.fmtLong(sel)}</h3>${state ? html`<span class="tag ${isReset(sel) ? '' : 'tag-ok'}">${state}</span>` : ''}</div>
          <a class="btn btn-outline btn-sm" href="#/checkin?date=${sel}">${icon('pencil')} ${e ? 'Edit' : 'Add check-in'}</a></div>
        ${reset && reset.note ? html`<p class="muted small" style="margin-top:10px">“${reset.note}”</p>` : ''}
        ${e ? html`<dl class="det">
          <div><dt>Mood</dt><dd>${m ? html`<span class="dot" style="background:${raw(m.color)}"></span>${m.label}` : '—'}</dd></div>
          <div><dt>Difficulty</dt><dd>${e.difficulty ? `${e.difficulty} / 5` : '—'}</dd></div>
          <div><dt>Cravings</dt><dd>${e.craving != null ? C().CRAVING[e.craving].label : '—'}${e.cravingContext && e.cravingContext.length ? html` · ${e.cravingContext.map((c) => B.t(label(C().TRIGGERS, c))).join(', ')}` : ''}</dd></div>
          <div><dt>What helped</dt><dd>${e.helped && e.helped.length ? e.helped.map((h) => B.t(label(C().HELPED, h))).join(', ') : '—'}</dd></div>
          ${(e.improveTags && e.improveTags.length) || e.improve ? html`<div><dt>To improve</dt><dd>${[...(e.improveTags || []).map((t) => B.t(t)), e.improve].filter(Boolean).join(', ')}</dd></div>` : ''}
        </dl>` : html`<p class="muted small" style="margin-top:12px">No check-in for this day.</p>`}
        ${sos.length ? html`<div class="det-sos">${sos.map((s) => html`<div class="mini">${icon('buoy')}<span>${B.t('SOS at {time} · {feeling} · urge {n1}→{n2}', { time: new Date(s.at).toLocaleTimeString(B.i18n.locale(), { hour: 'numeric', minute: '2-digit' }), feeling: B.t(label(C().SOS_FEELINGS, s.feeling)), n1: s.intensityBefore, n2: s.intensityAfter })}</span></div>`)}</div>` : ''}`;
    }

    function view() {
      const j = B.stats.journey(p); const wk = B.stats.week(p); const ins = B.stats.insights(p);
      const earned = B.stats.BADGES.filter((b) => p.badges[b.id]).length;
      const m30 = B.stats.series(p, 30);
      const acts = Object.keys(p.actions).filter((k) => p.actions[k].done).sort().reverse().slice(0, 4).map((k) => ({ at: Date.parse(k + 'T12:00:00'), kind: 'action', act: C().ACTIONS.find((a) => a.id === p.actions[k].id) })).filter((x) => x.act);
      const routineDone = B.routine ? B.routine.recentDone(p, 6).map((x) => ({ at: x.at, kind: 'action', act: x.act })) : [];
      const sosDone = p.sos.filter((s) => s.done).slice().reverse().slice(0, 6).map((s) => ({ at: s.at, kind: 'sos', s }));
      const recent = [...acts, ...routineDone, ...sosDone].sort((a, b) => b.at - a.at).slice(0, 6);
      const nextMs = MILESTONES.find(([d]) => d > j.days);
      const monthLabel = u.parseKey(month + '-01').toLocaleDateString(B.i18n.locale(), { month: 'long', year: 'numeric' });

      root.innerHTML = html`
      <div class="wrap">
        ${B.ui.header('My Journey', 'Your own records, patterns and progress — nothing else.', html`<button class="btn btn-outline btn-sm" id="edit">${icon('pencil')} Journey & goal</button><button class="btn btn-ghost btn-sm" id="restart">${icon('undo')} Start again</button>`)}

        ${seg.bar()}

        <div class="stats rise" data-seg="week" style="--d:1">
          ${B.ui.stat('Vape-free days', j.state === 'active' ? j.days : '—', j.state === 'active' ? `Goal: ${j.target} days` : j.state === 'upcoming' ? `Starts in ${j.daysToStart} d` : 'Not started', 'leaf')}
          ${B.ui.stat('Longest stretch', u.plural(j.longest, 'day'), j.restarts ? `${u.plural(j.restarts, 'fresh start')}` : 'So far', 'mountain')}
          ${B.ui.stat('Check-ins', Object.keys(p.checkins).length, `${B.stats.checkinRun(p)} in a row`, 'calendar-check')}
          ${B.ui.stat('SOS sessions', p.sos.filter((s) => s.done).length, 'urges practised', 'buoy')}
          ${B.ui.stat('Small actions', Object.values(p.actions).filter((a) => a.done).length + (B.routine ? B.routine.doneTotal(p) : 0), 'completed', 'check-circle')}
        </div>

        <div class="jgrid">
          <div class="col" data-seg="week">
            <section class="card rise" style="--d:2" aria-labelledby="wp"><div class="card-title" id="wp">Weekly progress</div>
              ${B.ui.weekBars(wk.days)}
              <div class="legend"><span><i style="background:var(--m-great)"></i>Great</span><span><i style="background:var(--m-good)"></i>Good</span><span><i style="background:var(--m-okay)"></i>Okay</span><span><i style="background:var(--m-hard)"></i>Difficult</span><span><i class="ld"></i>Craving</span></div>
              <p class="muted small week-sum">${wk.checkins ? [
                B.t(wk.checkins === 1 ? '{n} check-in this week' : '{n} check-ins this week', { n: wk.checkins }),
                wk.avgMood ? B.t('average mood “{mood}”', { mood: B.t(C().MOODS.reduce((a, m) => (Math.abs(m.v - wk.avgMood) < Math.abs(a.v - wk.avgMood) ? m : a)).label) }) : '',
                B.t(wk.cravingDays === 1 ? 'cravings on {n} day' : 'cravings on {n} days', { n: wk.cravingDays }),
                u.plural(wk.sos, 'SOS session'),
              ].filter(Boolean).join(' · ') : 'No check-ins yet this week. One quick check-in starts the chart.'}</p>
            </section>

            <section class="card rise" style="--d:3" aria-labelledby="mh"><div class="card-title" id="mh">Mood history · last 30 days</div>${B.ui.moodStrip(m30)}<p class="xs muted" style="margin-top:10px">Each dot is a day. Empty dots are days without a check-in.</p></section>

            <section class="card rise" style="--d:4" aria-labelledby="pi"><div class="card-title" id="pi">Progress insights</div>
              ${ins.list.length ? html`<div class="ins-list fold${foldOpen.ins ? ' fold-open' : ''}">${ins.list.map((i) => html`<div class="ins"><div><b>${i.title}</b><p>${i.text}</p><span class="xs muted">${i.evidence}</span></div></div>`)}</div>${foldBtn('ins', ins.list.length)}<p class="xs muted" style="margin-top:14px">${icon('shield')} Insights are calculated only from what you’ve recorded, on this device.</p>`
                : B.ui.empty('bulb', 'Your patterns will show up here', ins.total >= 3 ? 'Keep logging cravings and what helped — insights need a few more details.' : `Log ${ins.needed} more ${ins.needed === 1 ? 'check-in' : 'check-ins'} to unlock your first insights.`, html`<a class="btn btn-primary btn-sm" href="#/checkin">Check in now</a>`)}
            </section>

            <section class="card rise" style="--d:5" aria-labelledby="ca"><div class="card-title" id="ca">Recent activity</div>
              ${recent.length ? html`<ul class="act-list fold${foldOpen.act ? ' fold-open' : ''}">${recent.map((r) => r.kind === 'sos' ? html`<li>${icon('buoy')}<div><b>${SUPPORT_LABEL[r.s.support] || 'SOS session'}</b><span class="xs muted">${B.t('{feeling} · urge {n1} → {n2}', { feeling: B.t(label(C().SOS_FEELINGS, r.s.feeling)), n1: r.s.intensityBefore, n2: r.s.intensityAfter })}</span></div><time class="xs muted">${u.fmtDate(u.dateKey(new Date(r.at)))}</time></li>` : html`<li>${icon(r.act.icon)}<div><b>${r.act.title}</b><span class="xs muted">Daily action</span></div><time class="xs muted">${u.fmtDate(u.dateKey(new Date(r.at)))}</time></li>`)}</ul>${foldBtn('act', recent.length)}`
                : html`<p class="muted small">Completed SOS sessions and daily actions will appear here.</p>`}
            </section>
          </div>

          <div class="col" data-seg="cal">
            <section class="card rise" style="--d:2" aria-labelledby="cal">
              <div class="cal-head"><button class="icon-btn" id="pm" aria-label="Previous month">${icon('chevron-left')}</button><h2 id="cal">${monthLabel}</h2><button class="icon-btn" id="nm" aria-label="Next month" ${month >= u.today().slice(0, 7) ? 'disabled' : ''}>${icon('chevron-right')}</button></div>
              <div class="cal-dow" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6].map((i) => html`<span>${new Date(2023, 0, 1 + i).toLocaleDateString(B.i18n.locale(), { weekday: 'narrow' })}</span>`)}</div>
              <div class="cal-grid" id="cg">${raw(calendar())}</div>
              <div class="legend" style="margin-top:14px"><span><i class="lb"></i>Vape-free stretch</span><span><i class="lr"></i>Fresh start</span><span><i style="background:var(--m-good)"></i>Mood logged</span></div>
              <div class="cal-detail" id="cdet" aria-live="polite">${detail()}</div>
            </section>

            <section class="card rise" style="--d:3" aria-labelledby="ml"><div class="card-title" id="ml">Personal milestones</div>
              <ol class="mile">${MILESTONES.map(([d, t]) => html`<li class="${j.longest >= d ? 'reached' : nextMs && nextMs[0] === d && j.state === 'active' ? 'next' : ''}"><span class="mile-dot">${j.longest >= d ? icon('check') : ''}</span><div><b>${t}</b><span class="xs muted">${j.longest >= d ? 'Reached' : nextMs && nextMs[0] === d && j.state === 'active' ? `${d - j.days} ${d - j.days === 1 ? 'day' : 'days'} to go` : `${d} days`}</span></div></li>`)}</ol>
            </section>
          </div>
        </div>

        <section class="rise" data-seg="ach" style="--d:2;margin-top:28px" aria-labelledby="ach"><div class="sec-row"><h2 id="ach">Achievements</h2><span class="muted small">${earned} of ${B.stats.BADGES.length} earned</span></div>
          <div class="badges">${B.stats.BADGES.map((b) => B.ui.badgeCard(b, p.badges[b.id]))}</div>
          <p class="xs muted" style="margin-top:12px">Badges are never taken away — not even if you start again.</p></section>

        ${(p.resets || []).length ? html`<section class="card card-soft rise" data-seg="ach" style="margin-top:28px"><div class="card-title" style="color:var(--accent-ink)">Fresh starts</div><p>${B.t('You’ve started again {times}. Each one is part of the story — and every stretch taught you something.', { times: u.plural(p.resets.length, 'time') })}</p><ul class="resets">${p.resets.slice().reverse().map((r) => html`<li><b>${u.fmtDate(r.at, { month: 'short', day: 'numeric', year: 'numeric' })}</b>${r.prevDays ? ', ' + B.t('after {days}', { days: u.plural(r.prevDays, 'day') }) : ''}${r.note ? html` <i>“${r.note}”</i>` : ''}</li>`)}</ul></section>` : ''}
      </div>`.s;

      seg.apply();
      u.$('#edit', root).addEventListener('click', () => B.flows.editJourney(view));
      root.querySelectorAll('[data-fold]').forEach((b) => b.addEventListener('click', () => {
        const id = b.dataset.fold; foldOpen[id] = !foldOpen[id];
        const list = b.previousElementSibling; if (list) list.classList.toggle('fold-open', !!foldOpen[id]);
        b.setAttribute('aria-expanded', foldOpen[id] ? 'true' : 'false');
        B.fx.morph(b, foldOpen[id] ? B.t('Show fewer') : B.t('Show all {n}', { n: b.dataset.n }));     // the letters the two labels share slide over
      }));
      u.$('#restart', root).addEventListener('click', () => B.flows.restart(view));
      u.$('#pm', root).addEventListener('click', () => { const d = u.parseKey(month + '-01'); d.setMonth(d.getMonth() - 1); month = u.dateKey(d).slice(0, 7); view(); });
      u.$('#nm', root).addEventListener('click', () => { const d = u.parseKey(month + '-01'); d.setMonth(d.getMonth() + 1); month = u.dateKey(d).slice(0, 7); view(); });
      u.$('#cg', root).addEventListener('click', (e) => {
        const b = e.target.closest('[data-d]'); if (!b) return; sel = b.dataset.d;
        u.$$('.cal-d', root).forEach((x) => x.classList.toggle('sel', x === b));
        u.$('#cdet', root).innerHTML = detail().s;
      });
    }
    view();
    if (query.restart) setTimeout(() => B.flows.restart(view), 250);
    return () => seg.destroy();
  }

  B.route('/journey', { layout: 'app', title: 'My Journey', auth: true, needsOnboarding: true, page });
})();
