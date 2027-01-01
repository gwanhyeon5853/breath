/* BREATH — reusable modal flows (edit journey, restart, add reason) */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, icon } = u;

  /* the journey dialog: the start date on three wheels (the middle row big and sharp, the others shrinking away), and the goal and the weekly
     spend as big numbers that roll digit by digit (odometer) while you drag the slider under them. Tap a number to type it exactly. */
  function editJourney(done) {
    const p = B.store.p();
    const today = u.today();
    const GOALS = [7, 14, 30, 60, 90];
    const SP = B.i18n.isKo() ? { max: 100000, step: 1000 } : { max: 200, step: 1 };   // the slider's range; any amount can be typed
    let decided = !!p.quitAt, pick = p.quitAt || today;
    let goal = u.clamp(p.goalDays || 30, 1, 3650), spend = Math.max(0, p.weeklySpend || 0);
    const m = u.modal({
      title: 'Your journey',
      body: html`
        <p class="muted jd-lead">Set the date you started (or will start) and a goal that feels right. You can change these any time.</p>
        <section class="jd" aria-labelledby="jd-dl">
          <div class="jd-h"><span class="label" id="jd-dl">Start date</span><span class="jd-sum" aria-live="polite"><span class="jd-pre"></span><span class="jd-n" id="jd-n"></span><span class="jd-suf"></span></span></div>
          <div class="dp" id="jd-date"></div>
          <div class="chips jd-qs"><button type="button" class="chip" id="jd-today">${icon('calendar')} Today</button><button type="button" class="chip" id="jd-none" aria-pressed="${u.tf(!decided)}">Not decided yet</button></div>
        </section>
        <section class="jd">
          <div class="jd-h"><label class="label" for="jd-gr">Goal</label>
            <button type="button" class="jd-big" id="jd-gb" aria-label="Type the goal in days"><span id="jd-g"></span><span class="jd-u" id="jd-gu"></span></button></div>
          <input type="range" class="jd-range" id="jd-gr" min="1" max="365" step="1" value="${Math.min(goal, 365)}">
          <div class="chips" id="gc" role="radiogroup" aria-label="Goal in days">${GOALS.map((d) => html`<button type="button" class="chip" role="radio" data-d="${d}" aria-pressed="${u.tf(goal === d)}">${d} days</button>`)}</div>
        </section>
        <section class="jd">
          <div class="jd-h"><label class="label" for="jd-sr">Weekly spend on vaping <span class="muted" style="font-weight:400">(optional)</span></label>
            <button type="button" class="jd-big" id="jd-sb" aria-label="Type the weekly amount"><span id="jd-s"></span></button></div>
          <input type="range" class="jd-range" id="jd-sr" min="0" max="${SP.max}" step="${SP.step}" value="${Math.min(spend, SP.max)}">
          <span class="hint">${B.store.account() ? 'Only used to show how much you’ve kept. Saved to your account. Currency is up to you.' : 'Only used to show how much you’ve kept. Stored on this device. Currency is up to you.'}</span>
        </section>`,
      actions: [{ label: 'Cancel', kind: 'btn-outline' }, {
        label: 'Save', kind: 'btn-primary',
        onClick: () => {
          p.goalDays = u.clamp(goal, 1, 3650);
          p.weeklySpend = spend > 0 ? spend : null;
          B.store.setQuitDate(decided ? pick : null);
          B.stats.checkBadges();
          u.toast('Journey updated.');
          if (done) done();
        },
      }],
    });
    const box = m.el, $ = (sel) => u.$(sel, box);
    box.classList.add('modal-jd');

    /* the start date and what it means: "12 days vape-free so far", "Starts in 3 days" */
    const dn = B.fx.odo($('#jd-n'), { value: 0 });
    const sum = () => {
      let t, n = null;
      if (!decided) t = 'No start date yet';
      else {
        const d = u.diffDays(pick, today);
        if (d > 0) { n = d; t = d === 1 ? '{n} day vape-free so far' : '{n} days vape-free so far'; }
        else if (d === 0) t = 'Starting today';
        else { n = -d; t = n === 1 ? 'Starts in {n} day' : 'Starts in {n} days'; }
      }
      const parts = B.t(t).split('{n}');
      B.fx.morph($('.jd-pre'), parts[0]); B.fx.morph($('.jd-suf'), n == null ? '' : parts[1] || '');
      $('#jd-n').hidden = n == null;
      if (n != null) dn.set(n);
    };
    const dp = B.fx.datePick($('#jd-date'), { value: pick, min: u.addDays(today, -365 * 5), max: u.addDays(today, 365), onChange: (k) => { pick = k; sum(); } });
    const setDecided = (on) => { decided = on; $('#jd-date').classList.toggle('off', !on); $('#jd-none').setAttribute('aria-pressed', String(!on)); sum(); };
    ['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach((ev) => $('#jd-date').addEventListener(ev, () => { if (!decided) setDecided(true); }, { passive: true }));
    $('#jd-today').addEventListener('click', () => { if (!decided) setDecided(true); dp.set(today, true); });
    $('#jd-none').addEventListener('click', () => setDecided(!decided));
    setDecided(decided);

    /* a big number with a slider under it */
    function number(o) {
      const od = B.fx.odo($(o.num), { value: o.get(), group: o.group });
      const r = $(o.range);
      const fill = () => r.style.setProperty('--p', ((+r.value - +r.min) / (+r.max - +r.min) * 100).toFixed(2) + '%');
      const show = () => { od.set(o.get()); fill(); r.setAttribute('aria-valuetext', o.text()); if (o.after) o.after(); };
      r.addEventListener('input', () => { o.put(+r.value); show(); });
      /* tap the number to type it exactly (also past the end of the slider) */
      const btn = $(o.btn);
      btn.addEventListener('click', () => {
        if (btn.querySelector('input')) return;
        const inp = document.createElement('input');
        inp.type = 'number'; inp.inputMode = 'numeric'; inp.className = 'jd-in'; inp.min = String(o.min); inp.max = String(o.max); inp.value = String(o.get() || '');
        inp.setAttribute('aria-label', btn.getAttribute('aria-label'));
        btn.classList.add('typing'); btn.appendChild(inp); inp.focus(); inp.select();
        let fin = false;
        const end = (keep) => {
          if (fin) return; fin = true;                       // Enter removes the field, and that blurs it: only once
          const v = parseInt(inp.value, 10);
          inp.remove(); btn.classList.remove('typing');
          if (keep && isFinite(v)) { o.put(u.clamp(v, o.min, o.max)); r.value = String(Math.min(o.get(), +r.max)); show(); }
          btn.focus({ preventScroll: true });
        };
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); end(true); }
          else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false); }
        });
        inp.addEventListener('blur', () => end(true));
      });
      show();
      return { show };
    }
    const unit = () => { const t = B.t(goal === 1 ? '{n} day' : '{n} days').split('{n}'); B.fx.morph($('#jd-gu'), t[1] || ''); };
    const chips = () => u.$$('#gc .chip', box).forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.d === goal)));
    const G = number({ num: '#jd-g', range: '#jd-gr', btn: '#jd-gb', min: 1, max: 3650, get: () => goal, put: (v) => { goal = v; },
      text: () => B.t(goal === 1 ? '{n} day' : '{n} days', { n: goal }), after: () => { unit(); chips(); } });
    $('#gc').addEventListener('click', (e) => {
      const b = e.target.closest('[data-d]'); if (!b) return;
      goal = +b.dataset.d; $('#jd-gr').value = String(goal); G.show();
    });
    number({ num: '#jd-s', range: '#jd-sr', btn: '#jd-sb', min: 0, max: 100000000, group: true, get: () => spend, put: (v) => { spend = v; },
      text: () => spend.toLocaleString() });
  }

  function restart(done) {
    const p = B.store.p();
    const j = B.stats.journey(p);
    u.modal({
      title: 'Start again — whenever you’re ready',
      body: html`
        <p class="muted">A hard day doesn’t erase your progress. Starting again begins a fresh count from today. Your check-ins, badges and insights stay exactly as they are${j.days > 0 ? html` — and your ${j.days}-day stretch stays in your history` : ''}.</p>
        <div class="field" style="margin-top:18px"><label for="rn">What would you like to remember from this time? <span class="muted" style="font-weight:400">(optional)</span></label><textarea class="textarea" id="rn" maxlength="200" placeholder="e.g. Late nights with friends are the hardest."></textarea></div>`,
      actions: [{ label: 'Not now', kind: 'btn-outline' }, {
        label: 'Start again today', kind: 'btn-primary',
        onClick: (box) => {
          B.store.restart(u.$('#rn', box).value.trim());
          B.stats.checkBadges();
          u.toast('A fresh start. You’re still here — that matters.', { icon: 'sprout', ms: 4200 });
          if (done) done();
        },
      }],
    });
  }

  function addReason(done) {
    const p = B.store.p();
    u.modal({
      title: 'Why does this matter to you?',
      body: html`<p class="muted" style="margin-bottom:14px">One honest sentence. It will be there for you on harder days.</p><textarea class="textarea" id="rs" maxlength="160" placeholder="e.g. I want to run without getting out of breath."></textarea>`,
      actions: [{ label: 'Cancel', kind: 'btn-outline' }, {
        label: 'Save', kind: 'btn-primary',
        onClick: (box) => {
          const v = u.$('#rs', box).value.trim();
          if (!v) { u.$('#rs', box).focus(); return false; }
          p.reasons.unshift(v); B.store.save(); u.toast('Saved to your reasons.', { icon: 'heart' });
          if (done) done();
        },
      }],
    });
  }

  B.flows = { editJourney, restart, addReason };
})();
