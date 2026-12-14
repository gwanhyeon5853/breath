/* BREATH — Craving SOS: understand → choose support → do it → reflect.
 * It doesn't promise to remove an urge; it helps practise responding to one. */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, raw, icon } = u;
  const C = () => B.content;

  const SUPPORTS = [
    { id: 'talk', icon: 'chat', title: 'Talk to BREATH AI', body: 'Say what’s going on and get a calm, practical reply.' },
    { id: 'breathing', icon: 'wind', title: 'Try a breathing exercise', body: 'Follow a gentle circle for about a minute.' },
    { id: 'break', icon: 'timer', title: 'Take a short break', body: 'Ride the wave with a timer and a few reminders.' },
    { id: 'activity', icon: 'sparkles', title: 'Find another activity', body: 'Pick a quick thing for your hands or your head.' },
  ];
  const SUGGEST = { stress: 'breathing', anxiety: 'breathing', bored: 'activity', habit: 'activity', friends: 'break', other: 'talk' };
  const STEP_NAMES = ['Understand the moment', 'Choose your support', 'Do it together', 'Reflect'];

  function page(root, _params, query) {
    const p = B.store.p();
    const S = { step: 1, feeling: null, intensity: 3, support: null, t0: Date.now(), after: null, mood: null, activityId: null };
    const timers = []; let chatApi = null;
    const clearTimers = () => { timers.splice(0).forEach((t) => { clearInterval(t); clearTimeout(t); }); };
    const every = (fn, ms) => { const t = setInterval(fn, ms); timers.push(t); return t; };
    const after = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

    function frame(inner, { step, title, back } = {}) {
      clearTimers(); if (chatApi) { chatApi.destroy(); chatApi = null; }
      root.innerHTML = html`
      <div class="sos">
        <header class="sos-top">
          ${back ? html`<button class="icon-btn" id="sback" aria-label="Back">${icon('arrow-left')}</button>` : html`<span style="width:44px"></span>`}
          <div class="sos-steps" role="progressbar" aria-valuemin="1" aria-valuemax="4" aria-valuenow="${step || 4}" aria-label="Step ${step || 4} of 4: ${STEP_NAMES[(step || 4) - 1]}">
            ${[1, 2, 3, 4].map((i) => html`<i class="${i < (step || 5) ? 'done' : ''} ${i === step ? 'cur' : ''}"></i>`)}
          </div>
          <a class="icon-btn" href="#/dashboard" aria-label="Exit SOS">${icon('x')}</a>
        </header>
        <main class="sos-main">
          ${step ? html`<div class="sos-eyebrow">Step ${step} of 4 · ${STEP_NAMES[step - 1]}</div>` : ''}
          ${inner}
        </main>
        <footer class="sos-foot">Need a person? Free quit-line <a href="tel:1544-9030">1544-9030</a> · In an emergency call 119 / 112</footer>
      </div>`.s;
      const b = u.$('#sback', root); if (b) b.addEventListener('click', back);
    }

    /* ---------- 1. understand ---------- */
    function step1() {
      S.step = 1;
      frame(html`
        <section class="sos-step rise">
          <h1>What are you feeling right now?</h1>
          <p class="muted">There’s no wrong answer. Naming it is the first move.</p>
          <div class="feel-grid" role="radiogroup" aria-label="Feeling">${C().SOS_FEELINGS.map((f) => html`<button class="feel" role="radio" aria-checked="${u.tf(S.feeling === f.id)}" data-f="${f.id}">${icon(f.icon)}<span>${f.label}</span></button>`)}</div>
          <div class="intensity"><div class="label">How strong is the urge? <span class="muted" style="font-weight:400">(1 = mild, 5 = very strong)</span></div>
            <div class="chips" id="int" role="radiogroup" aria-label="Urge strength">${[1, 2, 3, 4, 5].map((n) => html`<button class="chip chip-num" role="radio" data-n="${n}" aria-pressed="${u.tf(S.intensity === n)}">${n}</button>`)}</div></div>
          <p class="xs muted center" style="margin-top:26px">This is practice, not a test. An urge doesn’t mean you’re failing.</p>
        </section>`, { step: 1 });
      u.$('#int', root).addEventListener('click', (e) => {
        const b = e.target.closest('[data-n]'); if (!b) return; S.intensity = +b.dataset.n;
        u.$$('#int .chip', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      });
      u.$('.feel-grid', root).addEventListener('click', (e) => {
        const b = e.target.closest('[data-f]'); if (!b) return; S.feeling = b.dataset.f;
        u.$$('.feel', root).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
        after(() => { if (query.activity && !S.picked) { S.picked = true; launch(query.activity); } else step2(); }, 260);
      });
    }

    /* ---------- 2. choose ---------- */
    function step2() {
      S.step = 2;
      const sug = SUGGEST[S.feeling] || 'breathing';
      frame(html`
        <section class="sos-step rise">
          <h1>Choose your support.</h1>
          <p class="muted">Pick what feels doable right now. You can try another one afterwards.</p>
          <div class="sup-grid">${SUPPORTS.map((s) => html`<button class="sup" data-s="${s.id}"><span class="sup-ic">${icon(s.icon)}</span><span><b>${s.title}</b><small>${s.body}</small></span>${s.id === sug ? html`<span class="tag tag-ok sup-tag">Suggested</span>` : ''}</button>`)}</div>
        </section>`, { step: 2, back: step1 });
      u.$('.sup-grid', root).addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) choose(b.dataset.s); });
    }
    function choose(id) { S.support = id; S.t0 = Date.now(); step3(); }
    function launch(a) {
      if (a === 'ground' || a === 'facts') { S.support = 'activity'; S.activityId = a; S.t0 = Date.now(); S.step = 3; return activity(); }
      if (['talk', 'breathing', 'break', 'activity'].includes(a)) return choose(a);
      step2();
    }

    /* ---------- 3. do ---------- */
    function step3() {
      S.step = 3;
      if (S.support === 'breathing') return breathing();
      if (S.support === 'break') return waitIt();
      if (S.support === 'activity') return activityList();
      return talk();
    }
    const toReflect = () => step4();
    const doneBtn = (label = 'I’m ready to continue') => html`<button class="btn btn-primary btn-lg" id="cont">${label} ${icon('arrow-right')}</button>`;

    function breathing() {
      const PAT = {
        calm: { label: 'Calm · in 4, out 6', ph: [['Breathe in', 4, 1], ['Breathe out', 6, 0.55]], cycles: 6 },
        box: { label: 'Box · 4-4-4-4', ph: [['Breathe in', 4, 1], ['Hold', 4, 1], ['Breathe out', 4, 0.55], ['Hold', 4, 0.55]], cycles: 4 },
      };
      let pat = 'calm';
      const intro = () => {
        frame(html`
        <section class="sos-step rise center">
          <h1>Let’s breathe together.</h1>
          <p class="muted">Follow the circle. There’s nothing to get right — just slow down.</p>
          <div class="seg seg-wrap" id="pat" role="radiogroup" aria-label="Breathing pattern" style="margin:8px auto 28px">${Object.entries(PAT).map(([k, v]) => html`<button role="radio" data-k="${k}" aria-pressed="${u.tf(pat === k)}">${v.label}</button>`)}</div>
          <div class="bcircle-wrap"><div class="bcircle idle"><span>Ready?</span></div></div>
          <button class="btn btn-primary btn-lg" id="start">${icon('play')} Begin</button>
        </section>`, { step: 3, back: step2 });
        u.$('#pat', root).addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; pat = b.dataset.k; u.$$('#pat button', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); });
        u.$('#start', root).addEventListener('click', run);
      };
      const run = () => {
        const P = PAT[pat]; let cyc = 1, pi = 0, left = 0, paused = false;
        frame(html`
        <section class="sos-step center">
          <div class="muted small" id="cy">Cycle 1 of ${P.cycles}</div>
          <div class="bcircle-wrap"><div class="bcircle" id="bc"><span id="bw">Get ready</span><small id="bn"></small></div></div>
          <div class="row row-center">
            <button class="btn btn-outline" id="pause">${icon('pause')} Pause</button>
            <button class="btn btn-ghost" id="end">I’m done</button>
          </div>
        </section>`, { step: 3 });
        const bc = u.$('#bc', root), bw = u.$('#bw', root), bn = u.$('#bn', root), cy = u.$('#cy', root);
        const phase = () => {
          const [name, secs, scale] = P.ph[pi]; left = secs;
          bw.textContent = name; bn.textContent = left;
          bc.style.transition = `transform ${secs}s ease-in-out`; bc.style.transform = `scale(${scale})`;
          cy.textContent = `Cycle ${cyc} of ${P.cycles}`;
        };
        bc.style.transform = 'scale(.55)';
        after(() => { phase(); every(() => {
          if (paused) return;
          left -= 0.25; bn.textContent = Math.max(1, Math.ceil(left));
          if (left <= 0) { pi++; if (pi >= P.ph.length) { pi = 0; cyc++; } if (cyc > P.cycles) return finish(); phase(); }
        }, 250); }, 700);
        const finish = () => { clearTimers(); frame(html`<section class="sos-step center rise"><div class="done-ic">${icon('check')}</div><h1>Nicely done.</h1><p class="muted">You just gave yourself a pause. That’s the skill.</p>${doneBtn()}</section>`, { step: 3 }); u.$('#cont', root).addEventListener('click', toReflect); };
        u.$('#pause', root).addEventListener('click', (e) => {
          paused = !paused;
          if (paused) { const m = getComputedStyle(bc).transform; bc.style.transition = 'none'; bc.style.transform = m; }
          else { bc.style.transition = `transform ${Math.max(0.3, left)}s ease-in-out`; bc.style.transform = `scale(${P.ph[pi][2]})`; }
          e.currentTarget.innerHTML = paused ? icon('play') + ' Resume' : icon('pause') + ' Pause';
        });
        u.$('#end', root).addEventListener('click', toReflect);
      };
      intro();
    }

    function waitIt() {
      let mins = 5;
      const intro = () => {
        frame(html`
        <section class="sos-step rise center">
          <h1>Let it pass.</h1>
          <p class="muted">Urges rise, peak and fall like a wave. Many people find the strongest part eases within a few minutes. Let’s wait it out together.</p>
          <div class="seg seg-wrap" id="mins" role="radiogroup" aria-label="Minutes" style="margin:8px auto 28px">${[3, 5, 10].map((m) => html`<button role="radio" data-m="${m}" aria-pressed="${u.tf(mins === m)}">${m} min</button>`)}</div>
          <button class="btn btn-primary btn-lg" id="start">${icon('timer')} Start the timer</button>
        </section>`, { step: 3, back: step2 });
        u.$('#mins', root).addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; mins = +b.dataset.m; u.$$('#mins button', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); });
        u.$('#start', root).addEventListener('click', run);
      };
      const run = () => {
        const total = mins * 60 * 1000; const t0 = Date.now(); let pi = 0;
        const reason = (p.reasons && p.reasons[0]) || '';
        frame(html`
        <section class="sos-step center">
          ${B.ui.ring({ pct: 1, size: 230, stroke: 10, center: html`<div class="ring-num" id="tm">${mins}:00</div><div class="ring-cap">remaining</div>`, label: 'Time remaining' })}
          <p class="urge-line" id="prompt" aria-live="polite">${C().URGE_PROMPTS[0]}</p>
          ${reason ? html`<div class="why-card why-mini"><div class="xs muted">You wrote:</div><p>“${reason}”</p></div>` : ''}
          <div class="row row-center"><button class="btn btn-ghost" id="end">I’m done</button></div>
        </section>`, { step: 3 });
        const fg = u.$('.ring-fg', root); fg.style.animation = 'none';
        const circ = parseFloat(fg.getAttribute('stroke-dasharray'));
        const tm = u.$('#tm', root), pr = u.$('#prompt', root);
        every(() => {
          const el = Date.now() - t0; const rem = Math.max(0, total - el);
          fg.style.strokeDashoffset = String(circ * Math.min(1, el / total));
          const s = Math.ceil(rem / 1000); tm.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
          const k = Math.floor(el / 30000) % C().URGE_PROMPTS.length; if (k !== pi) { pi = k; pr.textContent = C().URGE_PROMPTS[k]; }
          if (rem <= 0) { clearTimers(); frame(html`<section class="sos-step center rise"><div class="done-ic">${icon('check')}</div><h1>The wave has had its time.</h1><p class="muted">You waited it out. Let’s see how you feel now.</p>${doneBtn()}</section>`, { step: 3 }); u.$('#cont', root).addEventListener('click', toReflect); }
        }, 250);
        u.$('#end', root).addEventListener('click', toReflect);
      };
      intro();
    }

    function activityList() {
      const fits = C().ACTIVITIES.filter((a) => a.fits.includes(S.feeling));
      const ordered = [...fits, ...C().ACTIVITIES.filter((a) => !fits.includes(a))];
      frame(html`
        <section class="sos-step rise">
          <h1>Find another activity.</h1>
          <p class="muted">Pick one small thing to do for the next few minutes.</p>
          <div class="act-grid">${ordered.map((a, i) => html`<button class="act" data-a="${a.id}"><span class="act-ic">${icon(a.icon)}</span><span><b>${a.title}</b><small>about ${a.min} min</small></span>${i === 0 && fits.length ? html`<span class="tag tag-ok sup-tag">Suggested</span>` : ''}</button>`)}</div>
          <div class="row row-center" style="margin-top:20px"><button class="btn btn-outline" id="rand">${icon('sparkles')} Pick one for me</button></div>
        </section>`, { step: 3, back: step2 });
      const go = (id) => { S.activityId = id; activity(); };
      u.$('.act-grid', root).addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) go(b.dataset.a); });
      u.$('#rand', root).addEventListener('click', () => go((fits.length ? fits : C().ACTIVITIES)[Math.floor(Math.random() * (fits.length ? fits : C().ACTIVITIES).length)].id));
    }
    function activity() {
      const a = C().ACTIVITIES.find((x) => x.id === S.activityId); let i = 0;
      const draw = () => {
        frame(html`
        <section class="sos-step center rise">
          <div class="act-big">${icon(a.icon)}</div>
          <h1>${a.title}</h1>
          <div class="dots" aria-hidden="true">${a.steps.map((_, k) => html`<i class="${k <= i ? 'on' : ''}"></i>`)}</div>
          <p class="step-text" aria-live="polite">${a.steps[i]}</p>
          <div class="row row-center">
            ${i > 0 ? html`<button class="btn btn-outline" id="prev">Back</button>` : html`<button class="btn btn-outline" id="other">Choose another</button>`}
            ${i < a.steps.length - 1 ? html`<button class="btn btn-primary btn-lg" id="nx">Next ${icon('arrow-right')}</button>` : html`<button class="btn btn-primary btn-lg" id="fin">${icon('check')} I did it</button>`}
          </div>
        </section>`, { step: 3 });
        const on = (id, fn) => { const el = u.$(id, root); if (el) el.addEventListener('click', fn); };
        on('#prev', () => { i--; draw(); }); on('#nx', () => { i++; draw(); }); on('#other', activityList); on('#fin', toReflect);
      };
      draw();
    }

    function talk() {
      const f = C().SOS_FEELINGS.find((x) => x.id === S.feeling) || { label: 'a strong urge' };
      frame(html`
        <section class="sos-step sos-chat rise">
          <h1>Talk it through.</h1>
          <div class="card sos-chatcard"><div id="ch"></div></div>
          <div class="row row-center" style="margin-top:16px">${doneBtn('I feel ready to continue')}</div>
        </section>`, { step: 3, back: step2 });
      chatApi = B.ui.chat(u.$('#ch', root), { compact: true, say: S.talked ? '' : `I’m feeling ${f.label.toLowerCase()} and have an urge to vape (${S.intensity}/5).`, onGo: (to) => B.go(to) });
      S.talked = true;
      u.$('#cont', root).addEventListener('click', toReflect);
    }

    /* ---------- 4. reflect ---------- */
    function step4() {
      S.step = 4; S.after = S.after || S.intensity;
      frame(html`
        <section class="sos-step rise">
          <h1>How are you feeling now?</h1>
          <p class="muted">Your answer helps BREATH learn what works for you. Being honest is more useful than being positive.</p>
          <div class="label" style="margin-top:22px">How strong is the urge now? <span class="muted" style="font-weight:400">(before: ${S.intensity})</span></div>
          <div class="chips" id="int2" role="radiogroup" aria-label="Urge strength now">${[1, 2, 3, 4, 5].map((n) => html`<button class="chip chip-num" role="radio" data-n="${n}" aria-pressed="${u.tf(S.after === n)}">${n}</button>`)}</div>
          <div class="label" style="margin-top:22px">And your mood?</div>
          ${B.ui.moodButtons(S.mood)}
          <div class="ob-foot"><button class="btn btn-primary btn-lg" id="save">Save and finish ${icon('check')}</button></div>
        </section>`, { step: 4, back: step3 });
      u.$('#int2', root).addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (!b) return; S.after = +b.dataset.n; u.$$('#int2 .chip', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); });
      u.$('.moods', root).addEventListener('click', (e) => { const b = e.target.closest('[data-mood]'); if (!b) return; S.mood = +b.dataset.mood; u.$$('.mood', root).forEach((x) => x.setAttribute('aria-checked', String(x === b))); });
      u.$('#save', root).addEventListener('click', () => {
        B.store.addSos({ feeling: S.feeling, intensityBefore: S.intensity, intensityAfter: S.after, support: S.support, activity: S.activityId, moodAfter: S.mood, durationSec: Math.round((Date.now() - S.t0) / 1000), done: true });
        B.stats.checkBadges(); result();
      });
    }
    function result() {
      const d = S.intensity - S.after;
      const msg = d > 0 ? { t: `Your urge went from ${S.intensity} to ${S.after}.`, b: 'You just practised riding out an urge. That’s a real skill — and it gets easier each time.' }
        : d === 0 ? { t: 'The urge is about the same — and that’s okay.', b: 'You paused instead of reacting, and that counts. Some urges need more than one tool; you can try another or talk it through.' }
          : { t: 'It feels stronger right now. That happens.', b: 'Please be kind to yourself. Try a different activity, or reach out to a person — free counselors are available at 1544-9030.' };
      frame(html`
        <section class="sos-step center rise">
          <div class="done-ic">${icon(d > 0 ? 'sprout' : 'heart')}</div>
          <h1>${msg.t}</h1>
          <p class="muted lead">${msg.b}</p>
          <div class="result-row">${B.ui.stat('Before', S.intensity, 'out of 5')}${B.ui.stat('Now', S.after, 'out of 5')}${B.ui.stat('SOS sessions', p.sos.length, 'so far')}</div>
          <div class="row row-center" style="margin-top:26px">
            <a class="btn btn-primary btn-lg" href="#/dashboard">Back to my day</a>
            <button class="btn btn-outline btn-lg" id="again">Try another</button>
            ${S.after >= 4 ? html`<a class="btn btn-outline btn-lg" href="tel:1544-9030">${icon('phone')} Call 1544-9030</a>` : html`<a class="btn btn-outline btn-lg" href="#/coach">${icon('chat')} Talk to the coach</a>`}
          </div>
        </section>`, {});
      u.$('#again', root).addEventListener('click', () => { S.after = null; S.mood = null; step2(); });
    }

    step1();
    return () => { clearTimers(); if (chatApi) chatApi.destroy(); };
  }

  B.route('/sos', { layout: 'plain', title: 'Craving SOS', auth: true, needsOnboarding: true, cls: 'v-sos', page });
})();
