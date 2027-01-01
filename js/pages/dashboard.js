/* BREATH — Personal dashboard
 *
 * Top: "your vape" — the character the person designed. It counts down to the goal, cheers, asks how
 * the day went, and cracks as days pass and checklist items get ticked, until it breaks on goal day.
 * Below: today's checklist, SOS, the journey ring, insights.
 */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, raw, icon } = u;
  const C = () => B.content;

  function page(root) {
    const usr = B.store.user(); const p = B.store.p();
    const A = B.vapeArt, V = B.vape;
    let reaction = null;            // what the character just said back to an answer
    let sinceMsg = null;            // "since your last visit I've lost N HP"
    let seenChecked = false;
    let stopShatter = null, shattering = false;
    const seg = B.ui.seg(root, 'home', [['today', 'Today'], ['journey', 'My journey']]);     // phones: two short screens instead of one very long page
    /* one Features button instead of a row of shortcuts: pressed, the links fan out of it one after another (js/fx.js B.fx.fan) */
    const FEATURES = [
      { href: '#/coach', icon: 'chat', label: 'Talk to AI' },
      { href: '#/journey', icon: 'trend', label: 'My Progress' },
      { href: '#/checkin', icon: 'calendar-check', label: 'Daily Check-in' },
      { href: '#/play', icon: 'gamepad', label: 'Mini games' },
      { href: '#/vape', icon: 'vape', label: 'My Vape' },
      { href: '#/learn', icon: 'book', label: 'Learn & Discover' },
      { href: '#/community', icon: 'users', label: 'Support' },
    ];
    let fanApi = null;
    /* computers: on a big window the whole Home scales up (CSS `zoom`) so the character and the buttons fill the space instead of sitting in
       a narrow column. The layout's natural size is --need-w / --need-h in css/desktop.css; the scale never goes below 1 and never makes it scroll. */
    let fitRaf = 0;
    const fitHome = () => {
      const w = root.querySelector('.wrap.dash'); if (!w) return;
      let z = 1;
      if (window.matchMedia && window.matchMedia('(min-width: 1160px)').matches) {
        w.style.zoom = '';
        const cs = getComputedStyle(w), nw = parseFloat(cs.getPropertyValue('--need-w')) || 0, nh = parseFloat(cs.getPropertyValue('--need-h')) || 0;
        const top = document.querySelector('.mtop'), th = top ? top.offsetHeight : 0;      // the top bar takes its share of the height
        if (nw && nh) z = Math.max(1, Math.min(1.8, root.clientWidth / nw, (window.innerHeight - th) / nh));
      }
      w.style.zoom = z > 1.02 ? String(Math.round(z * 100) / 100) : '';
    };
    const onFit = () => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(fitHome); };
    window.addEventListener('resize', onFit);
    const timers = [];
    const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

    /* ---------- Today's checklist ---------- */
    let planOpen = false;           // phones: false = only the first three ideas are shown
    const planInner = () => {
      const r = B.routine.view(p, usr);
      const vs = V.status(p);
      return html`
        <div class="plan-head"><h2 class="plan-title" id="pt" tabindex="-1">Today’s checklist</h2><span class="plan-count" aria-live="polite">${r.doneN} of ${r.total} done</span></div>
        ${vs && !vs.defeated
          ? html`<p class="plan-sub muted small">${B.t('Built from your answers and recent check-ins — nothing to type first. Tick an item and it hits {name} for 1 HP.', { name: vs.name })}</p>`
          : html`<p class="plan-sub muted small">Suggested for you from your answers and recent check-ins — nothing to type first. Tap the circle when you’ve done one, and it clears from the list.</p>`}
        ${r.basis.length ? html`<div class="plan-basis"><span class="xs muted">Based on</span>${r.basis.map((b) => html`<span class="tag">${b}</span>`)}</div>` : html`<p class="xs muted plan-basis">Check in a few times and these suggestions get more personal.</p>`}
        <div class="bar plan-bar" role="progressbar" aria-labelledby="pt" aria-valuemin="0" aria-valuemax="${r.total}" aria-valuenow="${r.doneN}"><i style="width:${r.total ? Math.round((r.doneN / r.total) * 100) : 0}%"></i></div>
        ${r.pending.length ? html`<ul class="plan-list${planOpen ? ' all' : ''}">${r.pending.map((it) => html`
          <li class="plan-item" data-id="${it.id}">
            <button class="plan-check" data-act="plan-done" data-id="${it.id}" aria-label="Mark as done" aria-describedby="pi-${it.id}">${icon('check')}</button>
            <div class="plan-main">
              <span class="plan-when">${it.whenLabel}</span>
              <h3 id="pi-${it.id}" data-act="plan-open" data-id="${it.id}">${it.title}</h3>
              <p class="muted">${it.body}</p>
              <div class="plan-meta"><span class="tag">${icon('clock')} about ${it.min} min</span>${it.go ? html`<button class="btn btn-soft btn-sm" data-act="plan-go" data-id="${it.id}">${it.goLabel}</button>` : ''}</div>
            </div>
            ${it.when === 'start' ? html`<span></span>` : html`<button class="plan-swap" data-act="plan-swap" data-id="${it.id}" aria-label="Show a different idea" title="Show a different idea">${icon('refresh')}</button>`}
          </li>`)}</ul>
          ${r.pending.length > 3 ? html`<button type="button" class="plan-toggle" data-act="plan-all" aria-expanded="${planOpen ? 'true' : 'false'}">${planOpen ? B.t('Show fewer') : B.t('Show all {n}', { n: r.pending.length })}</button>` : ''}`
          : html`<div class="plan-clear">${icon('sprout')}<b>All clear for today.</b><p class="muted small">That counts. If an urge shows up later, SOS is one tap away.</p></div>`}
        ${r.done.length ? html`<details class="plan-done"><summary>Done today <b>${r.done.length}</b></summary><ul>${r.done.map((it) => html`<li>${icon('check')}<span>${it.title}</span>${it.auto ? '' : html`<button class="btn btn-ghost btn-sm" data-act="plan-undo" data-id="${it.id}">Undo</button>`}</li>`)}</ul></details>` : ''}
        <div class="plan-foot">${r.canMore ? html`<button class="btn btn-outline btn-sm" data-act="plan-more">${icon('plus')} Add another idea</button>` : ''}<p class="xs muted">General wellbeing ideas, not medical advice.</p></div>`;
    };
    const runGo = (it) => {
      if (it.go === 'reason') B.flows.addReason(() => { const before = V.status(p); B.routine.complete(p, it.id); refreshPlan(); if (before && !before.defeated) hitFx(before); });
      else if (it.go === 'journey') B.flows.editJourney(() => view());
      else if (it.go) B.go(it.go);
    };
    const refreshPlan = (focus = true) => { const el = root.querySelector('#plan'); if (el) { el.innerHTML = planInner().s; const h = el.querySelector('#pt'); if (h && focus) h.focus({ preventScroll: true }); } };

    /* ---------- the character ---------- */
    const chip = (c) => (c.go ? html`<button class="chip" data-go="${c.go}">${c.label}</button>` : html`<button class="chip" data-act="${c.act}">${c.label}</button>`);
    const fillN = (tpl, n) => B.t(tpl, { n });
    const dayWord = (n) => u.plural(n, 'day');

    function bubble(st, q, sp) {
      if (reaction) {
        return html`<div class="vh-bubble" aria-live="polite">
          <p class="vh-line">${fillN(reaction.text, reaction.n)}</p>
          ${reaction.note ? html`<p class="vh-sub xs muted">${reaction.note}</p>` : ''}
          ${reaction.chips && reaction.chips.length ? html`<div class="chips vh-chips">${reaction.chips.map(chip)}</div>` : ''}
          ${q ? questionBlock(q) : ''}
        </div>`;
      }
      return html`<div class="vh-bubble" aria-live="polite">
        <p class="vh-cheer">${sp.cheer}</p>
        <p class="vh-line">${fillN(sp.line, sp.n)}</p>
        ${sinceMsg ? html`<p class="vh-sub">${fillN(V.L.since, sinceMsg)}</p>` : ''}
        ${sp.sub ? html`<p class="vh-sub">${fillN(sp.sub, sp.subN)}</p>` : ''}
        ${sp.chips.length ? html`<div class="chips vh-chips">${sp.chips.map(chip)}</div>` : ''}
        ${q ? questionBlock(q) : (p.vape.skipDate === u.today() && !V.answered(p)
          ? html`<p class="vh-sub xs muted">${V.L.skipped} <button class="vh-link" data-act="vape-unskip">Answer today’s questions</button></p>`
          : V.answered(p) ? html`<p class="vh-done">${icon('check-circle')}<span>${V.L.allAnswered}</span> <a class="vh-link" href="#/checkin">Add more details</a></p>` : '')}
      </div>`;
    }
    const questionBlock = (q) => html`<div class="vh-q" role="group" aria-labelledby="vq-t">
      <p class="vh-qt" id="vq-t">${q.text}</p>
      <div class="chips">${q.opts.map(([v, label]) => html`<button class="chip" data-act="vape-ans" data-q="${q.id}" data-v="${v}">${label}</button>`)}<button class="chip chip-quiet" data-act="vape-skip">Not now</button></div>
    </div>`;

    function heroEmpty() {
      return html`
        <div class="vh-stage vh-empty"><div class="vh-char vh-ghost">${raw(A.svg({ design: 'pod', color: '#D5DCD6', accent: '#EEF2EF', pattern: 'none', flavor: 'other', dmg: 0, anim: true, label: B.t('An empty outline where your vape character will stand.') }))}</div></div>
        <div class="vh-main vh-intro">
          <span class="pill pill-dot">New</span>
          <h2 class="vh-h">Meet your vape</h2>
          <p class="lead muted">Turn the vape you’re leaving behind into a character you’ll beat. Pick its shape, colour and flavour, give it a name — then watch it crack as your days and checklist add up, until it breaks on your goal day.</p>
          <ul class="vh-points">
            <li>${icon('flag')}<span>It counts down your days to the goal (D-day).</span></li>
            <li>${icon('chat')}<span>It asks how your day went — so you don’t have to ask the AI first.</span></li>
            <li>${icon('check-circle')}<span>Every checklist item you tick hits it. On your last day, it shatters.</span></li>
          </ul>
          <div class="row"><a class="btn btn-primary btn-lg" href="#/vape?first=1">${icon('vape')} Design my vape</a></div>
        </div>`;
    }

    function heroAlive(st, o) {
      const v = p.vape; const j = st.j; const fl = A.flavorOf(v.flavor);
      const q = st.reached ? null : V.nextQuestion(p);
      const sp = st.reached ? { cheer: V.L.working, line: V.L.workingLine, sub: '', chips: [], n: 0, subN: 0 } : V.speak(p, st);
      const pct = Math.round((st.hp / st.max) * 100);
      const from = o.prevHp != null ? Math.round((o.prevHp / st.max) * 100) : pct;
      const dtext = st.active
        ? html`<b>${B.t('Day {n} of {total}', { n: j.days, total: st.target })}</b><span>${st.left === 0 ? B.t('Goal day') : B.t('{n} to go', { n: dayWord(st.left) })}</span>`
        : j.state === 'upcoming'
          ? html`<b>${j.daysToStart === 1 ? B.t('Starts tomorrow') : B.t('Starts in {n} days', { n: j.daysToStart })}</b><span>${B.t('Goal: {n}', { n: dayWord(st.target) })}</span>`
          : html`<b>No start date yet</b><span>${B.t('Goal: {n}', { n: dayWord(st.target) })}</span>`;
      return html`
        <div class="vh-stage">
          <div class="vh-char" id="vh-char" data-act="vape-zoom" role="button" tabindex="0" aria-label="See my vape up close">${raw(A.svg(V.artOpts(p, st, { anim: true, hit: !!o.hit, fresh0: o.f0 || 0, fresh1: o.f1 || 0 })))}<span class="vh-zoom" aria-hidden="true">${icon('expand')}</span></div>
          <div class="vh-tag"><b data-i18n-skip>${st.name}</b><span>${A.flavorName(fl, v.ice, B.t)}</span></div>
        </div>
        <div class="vh-main">
          <div class="vh-top">
            <div class="vh-dday" role="img" aria-label="${st.active ? B.t('{n} to go', { n: dayWord(st.left) }) : st.dday}">${st.dday}</div>
            <div class="vh-dtext">${dtext}</div>
            <a class="vh-edit" href="#/vape" aria-label="Edit my vape">${icon('pencil')}<span>Edit</span></a>
          </div>
          <div class="vh-hp"><div class="vh-hp-top"><span>HP</span><b class="vh-hp-n">${st.hp} / ${st.max}</b></div>
            <div class="bar vh-bar" role="progressbar" aria-label="Character HP" aria-valuemin="0" aria-valuemax="${st.max}" aria-valuenow="${st.hp}"><i id="vh-bar-i" style="width:${from}%"></i></div></div>
          ${bubble(st, q, sp)}
          <ul class="vh-stats">
            <li><span class="vh-sv">${st.streak}</span><span class="vh-sl">Checklist streak</span></li>
            <li><span class="vh-sv">${st.hitsToday}</span><span class="vh-sl">Hits today</span></li>
            <li><span class="vh-sv">${st.hits}</span><span class="vh-sl">Total hits</span></li>
          </ul>
          <details class="vh-how"><summary>How does this work?</summary>
            <ul>
              <li>${B.t('Total HP is {n} — 10 for every day of your goal.', { n: st.max })}</li>
              <li>Every vape-free day takes 7 HP off.</li>
              <li>Every checklist item you tick takes 1 HP off (up to 3 per goal day).</li>
              <li>On your goal day, your vape breaks for good.</li>
              <li>If you start again after a slip, the days part heals — your checklist hits stay.</li>
              <li>It’s a game on top of your real progress. It isn’t medical advice, and it doesn’t judge.</li>
            </ul></details>
        </div>`;
    }

    function heroDefeated(st) {
      const j = st.j; const saved = B.stats.money(p); const goal = st.v.shatteredGoal || st.target;
      return html`
        <div class="vh-stage vh-ko">
          <div class="vh-char" id="vh-char" data-act="vape-zoom" role="button" tabindex="0" aria-label="See my vape up close">${raw(A.pile(V.artOpts(p, st, {})))}<span class="vh-zoom" aria-hidden="true">${icon('expand')}</span></div>
          <div class="vh-banner" aria-hidden="true">K.O.</div>
        </div>
        <div class="vh-main vh-victory">
          <h2 class="vh-win">${B.t(V.WIN.title, { name: st.name })}</h2>
          <p class="vh-line">${B.t(V.WIN.body, { n: goal })}</p>
          <ul class="vh-stats">
            <li><span class="vh-sv">${j.state === 'active' ? j.days : goal}</span><span class="vh-sl">Vape-free days</span></li>
            <li><span class="vh-sv">${st.hits}</span><span class="vh-sl">Total hits</span></li>
            ${saved !== null ? html`<li><span class="vh-sv">≈ ${saved.toLocaleString()}</span><span class="vh-sl">Kept in your pocket</span></li>` : html`<li><span class="vh-sv">${st.streak}</span><span class="vh-sl">Checklist streak</span></li>`}
          </ul>
          <div class="row vh-cta"><button class="btn btn-primary" data-act="vape-next">${icon('flag')} ${V.WIN.again}</button><button class="btn btn-outline" data-act="vape-replay">${icon('play')} ${V.WIN.replay}</button></div>
          <p class="xs muted">Still need support? SOS and the coach stay right here, and starting again is always allowed.</p>
        </div>`;
    }

    const heroInner = (o = {}) => {
      const st = V.status(p);
      if (!st) return heroEmpty();
      return st.defeated ? heroDefeated(st) : heroAlive(st, o);
    };

    function noteSeen(st) {                 // remember what the character looked like, to say what changed next time
      const v = p.vape; if (!v || !st) return;
      const t = u.today();
      if (!seenChecked) {
        seenChecked = true;
        const prev = v.seen;
        if (prev && prev.date !== t && !st.defeated && !st.reached && Math.round(st.dmg - (prev.dmg || 0)) >= 1) sinceMsg = Math.round(st.dmg - prev.dmg);
      }
      rememberSeen(st);
    }
    function rememberSeen(st) {
      const v = p.vape; if (!v || !st) return;
      const t = u.today();
      if (!v.seen || v.seen.date !== t || Math.abs((v.seen.dmg || 0) - st.dmg) > 0.5) { v.seen = { date: t, dmg: st.dmg }; B.store.save(); }
    }

    function refreshHero(o = {}) {
      const el = root.querySelector('#vh'); if (!el) return;
      const st = V.status(p);
      el.innerHTML = heroInner(o).s;
      el.classList.toggle('vh-victory-on', !!(st && st.defeated));
      const bar = el.querySelector('#vh-bar-i');
      if (bar && st) { const pct = Math.round((st.hp / st.max) * 100); requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = pct + '%'; })); }
      if (o.hit) {
        const host = el.querySelector('#vh-char');
        if (host) { const pop = document.createElement('span'); pop.className = 'vh-pop'; pop.textContent = '−1 HP'; pop.setAttribute('aria-hidden', 'true'); host.appendChild(pop); later(() => pop.remove(), 1300); }
      }
      if (o.celebrate) { A.confetti(el); }
    }

    /* a small "−1 HP" that floats up from the button that was just ticked */
    function flyPop(btn) {
      const st = V.status(p); if (!st || st.defeated) return;
      const r = btn.getBoundingClientRect(); if (!r.width) return;
      const pop = document.createElement('span');
      pop.className = 'vh-pop vh-pop-fly'; pop.textContent = '−1 HP'; pop.setAttribute('aria-hidden', 'true');
      pop.style.left = (r.left + r.width / 2) + 'px'; pop.style.top = (r.top - 6) + 'px';
      document.body.appendChild(pop);
      setTimeout(() => pop.remove(), 1300);   // not tied to the page timers, so it never gets stuck if you leave quickly
    }

    /* a tick on the checklist = a hit */
    function hitFx(before) {
      const st = V.status(p); if (!st || st.defeated) return;
      before = before || st;
      refreshHero({ hit: true, prevHp: before.hp, f0: A.crackCount(before.ratio), f1: A.crackCount(st.ratio) });
      rememberSeen(st);
      if (A.crackCount(st.ratio) > A.crackCount(before.ratio)) later(() => u.toast(B.t('A new crack on {name}!', { name: st.name }), { icon: 'zap' }), 350);
    }

    function startVictory() {
      if (shattering) return; shattering = true;
      later(() => {
        const st = V.status(p); const host = root.querySelector('#vh-char'); if (!st || !host) { shattering = false; return; }
        stopShatter = A.shatter(host, V.artOpts(p, st, {}), () => {
          stopShatter = null; shattering = false;
          p.vape.shatteredAt = u.today(); p.vape.shatteredGoal = st.target; B.store.save();
          B.stats.checkBadges();
          refreshHero({ celebrate: true });
          u.toast(B.t('You beat {name}!', { name: st.name }), { icon: 'award', ms: 5200 });
        });
      }, 700);
    }

    /* ---------- the page ---------- */
    const view = () => {
      B.routine.view(p, usr);              // settles the self-clearing items first, so the character sees every hit
      const j = B.stats.journey(p);
      const t = u.today();
      const ci = p.checkins[t];
      const ins = B.stats.insights(p);
      const saved = B.stats.money(p);
      const hasVape = !!p.vape;
      const phone = !!(window.matchMedia && window.matchMedia('(max-width: 760px)').matches);
      const showReminder = p.settings.reminderOn && !ci && new Date().toTimeString().slice(0, 5) >= (p.settings.reminderTime || '20:00');
      const enc = C().ENCOURAGEMENTS[u.hash(t) % C().ENCOURAGEMENTS.length];
      const fact = C().FACTS.length ? C().FACTS[Math.abs(u.diffDays('2026-01-01', t)) % C().FACTS.length] : null; // one per day

      const center = j.state === 'active'
        ? html`<div class="ring-num">${j.days}</div><div class="ring-cap">vape-free ${j.days === 1 ? 'day' : 'days'}</div>`
        : j.state === 'upcoming' ? html`<div class="ring-num">${j.daysToStart}</div><div class="ring-cap">${j.daysToStart === 1 ? 'day' : 'days'} to go</div>`
          : html`<div class="ring-num dim">—</div><div class="ring-cap">not started</div>`;

      const st0 = V.status(p);
      if (st0) noteSeen(st0);

      root.innerHTML = html`
      <div class="wrap dash">
        <header class="dash-head rise">
          <div>
            <p class="muted small">${u.fmtLong(t)}</p>
            <h1>${usr.guest ? B.t('Welcome back.') : B.th('Welcome back, {name}.', { name: html`<span class="accent-ink">${usr.name}</span>` })}</h1>
            <p class="lead muted">Every small step matters.</p>
          </div>
        </header>
        ${seg.bar()}

        ${usr.ageGroup === 'under18' ? html`<div class="banner rise" data-seg="today" style="--d:1">${icon('users')}<div><b>Does asking for help feel awkward?</b><span class="muted small"> That’s really common. Here’s how to start quietly, and what to say when you’re ready.</span></div><a class="btn btn-sm btn-dark" href="#/teens">Teen guide</a></div>` : ''}
        ${showReminder && !hasVape ? html`<div class="banner rise" data-seg="today" style="--d:1">${icon('calendar-check')}<div><b>Time for your daily check-in</b><span class="muted small"> It only takes thirty seconds.</span></div><a class="btn btn-sm btn-dark" href="#/checkin">Check in</a></div>` : ''}

        <section class="card vh rise ${hasVape ? '' : 'vh-none'}" data-seg="today" style="--d:1" id="vh" aria-label="${hasVape ? 'Your vape character' : 'Meet your vape'}">${heroInner()}</section>

        <div class="dash-grid">
          <div class="col">
            <section class="card plan rise" data-seg="today" style="--d:2" id="plan" aria-labelledby="pt">${planInner()}</section>

            <a href="#/sos" class="sos-card rise" data-seg="today" style="--d:2" aria-label="Craving SOS: I need support right now">
              <span class="sos-copy"><span class="sos-label">I NEED SUPPORT RIGHT NOW</span><span class="sos-sub">Guided breathing, urge timers and quick activities — one tap away.</span></span>
              <span class="sos-go">${icon('arrow-right')}</span>
            </a>

            <section class="card journey rise" data-seg="journey" style="--d:3" aria-labelledby="jt">
              <div class="journey-ring">${B.ui.ring({ pct: j.state === 'active' ? j.pct : 0, size: phone ? 150 : 210, stroke: phone ? 12 : 15, center, label: j.state === 'active' ? `${j.days} of ${j.target} days` : 'Journey not started' })}</div>
              <div class="journey-meta">
                <h2 id="jt" class="card-title">Your journey</h2>
                ${j.state === 'none' ? html`
                  <p class="big-line">Ready when you are.</p>
                  <p class="muted">Set a start date to begin counting vape-free days — or just check in for now and learn your patterns first.</p>
                  <div class="row"><button class="btn btn-primary" data-act="edit">${icon('flag')} Set my start date</button></div>`
                  : j.state === 'upcoming' ? html`
                  <p class="big-line">Your start date is ${u.fmtDate(j.quitAt, { weekday: 'long', month: 'short', day: 'numeric' })}.</p>
                  <p class="muted">Until then, check-ins and the coach can help you prepare.</p>
                  <div class="row"><button class="btn btn-outline btn-sm" data-act="edit">Edit</button></div>`
                  : html`
                  <p class="big-line">${j.reached ? 'You reached your goal.' : j.days === 0 ? 'Day one. You’re here — that’s the hard part.' : `Day ${j.days} of your ${j.target}-day goal.`}</p>
                  <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${j.target}" aria-valuenow="${Math.min(j.days, j.target)}"><i style="width:${Math.round(j.pct * 100)}%"></i></div>
                  <dl class="facts">
                    <div><dt>Started</dt><dd>${u.fmtDate(j.quitAt)}</dd></div>
                    <div><dt>Goal</dt><dd>${j.target} days · ${Math.round(j.pct * 100)}%</dd></div>
                    <div><dt>Longest stretch</dt><dd>${u.plural(j.longest, 'day')}</dd></div>
                    ${saved !== null ? html`<div><dt>Kept in your pocket</dt><dd>≈ ${saved.toLocaleString()}</dd></div>` : ''}
                  </dl>
                  <div class="row"><button class="btn btn-outline btn-sm" data-act="edit">${icon('pencil')} Edit goal</button><button class="btn btn-ghost btn-sm" data-act="restart">${icon('undo')} Start again</button></div>`}
              </div>
            </section>

            ${hasVape ? '' : html`<section class="card ci rise" data-seg="today" style="--d:4" aria-labelledby="cit">
              <div class="ci-head"><h2 id="cit">How are you feeling today?</h2>${ci ? html`<span class="tag tag-ok">${icon('check')} Logged today</span>` : ''}</div>
              ${B.ui.moodButtons(ci && ci.mood)}
              <div class="ci-more" id="ci-more" ${ci && ci.mood ? '' : 'hidden'}>
                <div class="ci-q"><div class="label">Have you experienced any cravings today?</div>
                  <div class="chips" id="ci-cr" role="radiogroup" aria-label="Cravings today">${C().CRAVING.map((c) => html`<button class="chip" role="radio" data-cr="${c.v}" aria-pressed="${u.tf(ci && ci.craving === c.v)}">${c.label}</button>`)}</div></div>
                <div class="ci-q"><div class="label">Would you like some support?</div>
                  <div class="chips"><button class="chip" data-go="#/coach">${icon('chat')} Talk to AI</button><button class="chip" data-go="#/sos">${icon('buoy')} Craving SOS</button><button class="chip" data-act="nosupport" aria-pressed="${u.tf(!!(ci && ci.support === false))}">Not right now</button></div></div>
                <a class="link small" href="#/checkin">Add more details ${icon('arrow-right')}</a>
              </div>
            </section>`}
          </div>

          <div class="col">
            <section class="card quick-card fan-card rise" data-seg="today" style="--d:3" aria-label="Features">
              <button type="button" class="fan-btn swap" id="fan-btn" aria-expanded="false" aria-controls="fan">
                <span class="fan-t"><b>Features</b><small>Coach, progress, check-in, games and more</small></span>
                <span class="fan-plus">${raw(B.fx.swapIcons(icon('plus'), icon('x')))}</span>
              </button>
              <div class="fan" id="fan" role="group" aria-label="Features" hidden>
                ${FEATURES.map((f, i) => html`<a href="${f.href}" class="fan-i" style="--i:${i}">${icon(f.icon)}<span>${f.label}</span></a>`)}
              </div>
            </section>

            <section class="card card-soft rise" data-seg="journey" style="--d:4" aria-label="Insight">
              ${ins.list.length ? html`<div class="insight-top">${icon(ins.list[0].icon)}<span class="card-title" style="color:var(--accent-ink)">Insight</span></div><p class="insight-text">${ins.list[0].text}</p><p class="xs" style="color:var(--accent-ink)">${ins.list[0].evidence}</p><a class="link small" href="#/journey">See all insights ${icon('arrow-right')}</a>`
                : html`<div class="insight-top">${icon('bulb')}<span class="card-title" style="color:var(--accent-ink)">Insights</span></div><p class="insight-text">${ins.total >= 3 ? 'Keep checking in — patterns will appear as you log cravings and what helps.' : `Check in ${ins.needed} more ${ins.needed === 1 ? 'time' : 'times'} and BREATH will start showing your patterns.`}</p><p class="xs" style="color:var(--accent-ink)">Insights only use what you record.</p>`}
            </section>
            ${fact ? html`<section class="card fact-card rise" data-seg="journey" style="--d:5" aria-label="Did you know?">
              <div class="insight-top">${icon('info')}<span class="card-title">Did you know?</span></div>
              <p class="fact-text">${fact.text}</p>
              <p class="xs muted">Source: ${fact.src}</p>
              <div class="fact-actions"><a class="link small" href="#/learn/${fact.article}">Read more ${icon('arrow-right')}</a><a class="link small" href="#/sos?activity=facts">Feeling an urge? Reality check ${icon('arrow-right')}</a></div>
            </section>` : ''}
            <p class="enc rise" data-seg="journey" style="--d:6">“<span>${enc}</span>”</p>
          </div>
        </div>
      </div>`.s;

      seg.apply();
      fitHome();
      if (fanApi) fanApi.destroy();
      const fb = root.querySelector('#fan-btn'), fp = root.querySelector('#fan');
      fanApi = fb && fp ? B.fx.fan(fb, fp) : null;
      const el = root.querySelector('#vh');
      if (el && st0 && st0.defeated) el.classList.add('vh-victory-on');
      const bar = root.querySelector('#vh-bar-i');
      if (bar && st0) { const pct = Math.round((st0.hp / st0.max) * 100); bar.style.width = '0%'; requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = pct + '%'; })); }
      if (st0 && st0.reached && !st0.defeated) startVictory();
      if (!counted) { counted = true; countUp(root.querySelector('.journey-ring .ring-num:not(.dim)')); }
    };

    /* the big day number counts up once when Home opens (not on every redraw); plain number with reduced motion */
    let counted = false;
    function countUp(el) {
      const n = el ? parseInt(el.textContent, 10) : NaN;
      if (!el || !(n > 0) || u.reduceMotion()) return;
      const t0 = performance.now(), dur = Math.min(900, 420 + n * 12);
      el.classList.add('num-pop'); el.textContent = '0';
      const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = String(Math.round(n * e)); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }

    view();
    const rerender = () => view();

    /* tap the character → it comes up big on its own stage (just for fun) */
    function zoomVape() {
      if (shattering) return;
      const st = V.status(p); if (!st) return;
      const v = p.vape, fl = A.flavorOf(v.flavor);
      B.ui.spotlight({
        svg: () => (st.defeated ? A.pile(V.artOpts(p, st, {})) : A.svg(V.artOpts(p, st, { anim: true }))),
        name: st.name, sub: A.flavorName(fl, v.ice, B.t), tint: v.color, vape3d: st.defeated ? null : () => V.artOpts(p, st, {}), fruit: st.defeated ? null : () => ({ id: v.flavor, ice: !!v.ice }),
        chips: st.defeated ? [] : [st.dday, 'HP ' + st.hp + ' / ' + st.max], flat: !!st.defeated,
      });
    }
    root.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.vh-char[data-act="vape-zoom"]')) { e.preventDefault(); zoomVape(); }
    });

    root.addEventListener('click', (e) => {
      const m = e.target.closest('[data-mood]');
      if (m) {
        B.store.upsertCheckin(u.today(), { mood: +m.dataset.mood });
        B.stats.checkBadges(); view(); u.toast('Check-in saved.'); return;
      }
      const cr = e.target.closest('[data-cr]');
      if (cr) {
        const v = +cr.dataset.cr; B.store.upsertCheckin(u.today(), { craving: v });
        B.stats.checkBadges(); view();
        if (v >= 2) u.toast('Thanks for being honest. SOS is here if you want it.', { icon: 'heart' });
        return;
      }
      const a = e.target.closest('[data-act]'); if (!a) return;
      const act = a.dataset.act;
      if (act === 'edit') B.flows.editJourney(rerender);
      else if (act === 'restart') B.flows.restart(rerender);
      else if (act === 'nosupport') { B.store.upsertCheckin(u.today(), { support: false }); view(); }
      else if (act === 'plan-done') {
        const id = a.dataset.id, li = a.closest('.plan-item');
        if (li && li.classList.contains('clearing')) return;
        const item = B.routine.find(id);
        if (item && item.auto) { runGo(item); return; }   // these clear themselves once you really do them
        if (!u.reduceMotion()) flyPop(a);                  // a "−1 HP" that rises from the tick, so the hit is felt even when the character is off-screen
        const finish = () => {
          const before = V.status(p);
          B.routine.complete(p, id); refreshPlan();
          const left = B.routine.view(p, usr).pending.length;
          if (before && !before.defeated) { hitFx(before); u.toast(B.t('Hit! {name} lost 1 HP.', { name: before.name }), { icon: 'zap' }); }
          else u.toast(left ? 'Cleared. Nice work.' : 'All clear for today. That counts.', { icon: 'sprout' });
        };
        if (li && !u.reduceMotion()) { li.classList.add('clearing'); later(finish, 340); } else finish();
      }
      else if (act === 'plan-all') {
        const was = (root.querySelector('.plan-toggle') || {}).textContent || '';
        planOpen = !planOpen; refreshPlan(false); const b = root.querySelector('.plan-toggle');
        if (b) { const to = B.t(b.textContent.trim()); if (was.trim()) { B.fx.paint(b, was.trim()); B.fx.morph(b, to); } b.focus({ preventScroll: true }); }
      }
      else if (act === 'plan-open') { const li = a.closest('.plan-item'); if (li) li.classList.toggle('open'); }
      else if (act === 'plan-undo') { B.routine.undo(p, a.dataset.id); refreshPlan(); refreshHero({}); rememberSeen(V.status(p)); }
      else if (act === 'plan-swap') { B.routine.swap(p, usr, a.dataset.id); refreshPlan(); }
      else if (act === 'plan-more') { B.routine.more(p, usr); refreshPlan(); }
      else if (act === 'plan-go') { const it = B.routine.find(a.dataset.id); if (it) runGo(it); }
      /* the character */
      else if (act === 'vape-zoom') zoomVape();
      else if (act === 'vape-ans') {
        const r = V.answer(p, a.dataset.q, a.dataset.v);
        reaction = r; refreshHero({}); refreshPlan(false);
        const bub = root.querySelector('.vh-bubble'); if (bub) { bub.setAttribute('tabindex', '-1'); bub.focus({ preventScroll: true }); }
      }
      else if (act === 'vape-skip') { V.skipToday(p); reaction = null; refreshHero({}); }
      else if (act === 'vape-unskip') { V.unskip(p); reaction = null; refreshHero({}); }
      else if (act === 'vape-dismiss') { reaction = null; refreshHero({}); }
      else if (act === 'vape-restart') B.flows.restart(() => { reaction = null; sinceMsg = null; view(); });
      else if (act === 'vape-start') B.flows.editJourney(rerender);
      else if (act === 'vape-next') B.go('#/vape?next=1');
      else if (act === 'vape-replay') {
        if (shattering) return; shattering = true;
        const st = V.status(p); const host = root.querySelector('#vh-char'); if (!st || !host) { shattering = false; return; }
        stopShatter = A.shatter(host, V.artOpts(p, st, {}), () => { stopShatter = null; shattering = false; refreshHero({ celebrate: true }); });
      }
    });

    return () => { timers.forEach(clearTimeout); if (stopShatter) stopShatter(); seg.destroy(); if (fanApi) fanApi.destroy(); window.removeEventListener('resize', onFit); cancelAnimationFrame(fitRaf); };
  }

  B.route('/dashboard', { layout: 'app', title: 'Home', auth: true, needsOnboarding: true, page });
})();
