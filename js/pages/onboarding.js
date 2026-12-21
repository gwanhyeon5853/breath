/* BREATH — Getting started: your vape character asks, one question at a time
 *
 * Right after an account is made (or the demo starts), the vape you're about to quit introduces itself and asks
 * everything from a speech bubble, in its own voice (a cheeky rival that's on your side):
 *   hello → (demo only) age group → where you're at → its look: type, colour, flavour, name →
 *   what matters to you → when the urge comes → what makes it hard → the help you'd like → your plan.
 * The character changes as you design it, and answers your last answer in a short line before the next question.
 * The look becomes your character on Home (My Vape can change it, and adds patterns, two-tone, details).
 * A real account's age group is asked on the sign-up form, before anything is saved, so it isn't asked again here.
 * Settings → answer again (#/onboarding?redo=1) asks the questions only, with your own character.
 */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, raw, icon } = u;

  /* what the character says on each step: the question in its own words and one line under it */
  const SAY = {
    hello: ['Hi. I’m the vape you’re about to quit.', 'I’ll ask a few things and build your plan. You get to decide what I look like, too.'],
    age: ['First things first. How old are you?', 'Just the age group. I never ask for your birth date.'],
    why: ['Be honest. Where are you at right now?', 'There’s no wrong answer.'],
    type: ['Make me look like the one you use.', 'Pick the closest type. It only changes how I look.'],
    color: ['What colour am I?', 'Patterns, two-tone and details can come later in My Vape.'],
    flavor: ['And my flavour?', 'It only tints the liquid. It also gives me a personality.'],
    name: ['Last thing about me: give me a name.', 'Something you’ll enjoy beating. Leave it empty and I’m Puff.'],
    motivation: ['What matters most to you?', 'Pick any that fit. They’ll help on the hard days.'],
    triggers: ['When do you reach for me most?', 'Pick any that fit. We’ll plan for those moments.'],
    hard: ['What makes it hard to put me down?', 'Pick any that fit.'],
    support: ['How should BREATH help you?', 'You can change it any time in Settings.'],
  };
  /* …and how it answers what you just said (shown above the next question) */
  const REPLY_WHY = {
    quit: 'Okay. I’m already a little nervous.',
    thinking: 'Thinking about it is a start. We’ll take it slow.',
    understand: 'Fair. Let’s get to know me properly first.',
  };
  const AGES = [['under14', 'Under 14'], ['under18', 'Ages 14–17'], ['18plus', '18 or older']];
  const DESIGN_STEPS = ['type', 'color', 'flavor', 'name'];

  function page(root, _params, query) {
    const redo = !!query.redo;
    const p = B.store.p(); const usr = B.store.user();
    const A = B.vapeArt, V = B.vape;
    const Q = B.plan.QUESTIONS, QB = {};
    Q.forEach((q) => { QB[q.id] = q; });
    const a = JSON.parse(JSON.stringify(redo ? p.answers || {} : {}));
    const skipped = new Set(redo ? p.skipped || [] : []);
    let startChoice = redo ? 'keep' : 'today', startDate = u.today(), goal = p.goalDays || 30;

    /* the character's look: your saved vape, or a starting look picked from your id (the same one My Vape offers) */
    const h = u.hash(usr.id || 'x');
    const pickable = A.FLAVORS.filter((f) => f.id !== 'other');
    const d = Object.assign({}, V.DEFAULTS, {
      design: A.DESIGNS[h % A.DESIGNS.length].id,
      color: A.PALETTE[(h >>> 3) % A.PALETTE.length].hex,
      accent: A.ACCENTS[(h >>> 7) % A.ACCENTS.length].hex,
      flavor: pickable[(h >>> 5) % pickable.length].id,
    }, p.vape || {});
    d.design = A.normDesign(d.design); d.name = d.name || ''; d.color2 = d.color2 || ''; d.pattern = d.pattern || 'none'; d.ice = !!d.ice;
    let fgroup = A.flavorOf(d.flavor).g;

    /* the steps of this visit */
    const steps = [];
    if (!redo) steps.push('hello');
    if (!redo && usr.guest && !usr.ageGroup) steps.push('age');
    if (QB.why) steps.push('why');
    if (!redo) steps.push(...DESIGN_STEPS);
    Q.forEach((q) => { if (!steps.includes(q.id)) steps.push(q.id); });
    const counted = steps.filter((s) => s !== 'hello');
    let idx = 0, dir = 1, timers = [], busy = false;
    const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
    const clearLater = () => { timers.forEach(clearTimeout); timers = []; busy = false; };

    const val = (id) => a[id];
    const answered = (id) => { const q = QB[id]; return q ? (q.multi ? (val(id) || []).length > 0 : !!val(id)) : false; };
    const same = (x, y) => String(x).toLowerCase() === String(y).toLowerCase();
    const flName = () => A.flavorName(A.flavorOf(d.flavor), d.ice, B.t);

    /* ---------- the character and its speech bubble ---------- */
    const face = (stage) => A.svg({ design: d.design, color: d.color, color2: d.color2, accent: d.accent, pattern: d.pattern, flavor: d.flavor, ice: d.ice, flavorLabel: flName(), stage: stage || 0, dmg: 0, bottle: false });
    let stageNow = 0;
    function bubble({ t, s, re, big, stage, tag }) {
      stageNow = stage || 0;
      return html`
        <div class="cb${big ? ' cb-big' : ''}">
          <div class="cb-char" id="cb-char" aria-hidden="true">${raw(face(stageNow))}</div>
          <div class="cb-bubble" data-i18n-skip>
            ${re ? html`<p class="cb-re">${re}</p>` : ''}
            ${tag === 'p' ? html`<p class="cb-t" id="qt">${t}</p>` : html`<h1 id="qt">${t}</h1>`}
            ${s ? html`<p class="cb-sub" id="qs">${s}</p>` : ''}
          </div>
        </div>`;
    }
    const nervous = () => dir > 0 && idx > 0 && steps[idx - 1] === 'why' && a.why === 'quit';     // "I’m already a little nervous" shows on its face too
    const say = (id, extra) => Object.assign({ t: B.t(SAY[id][0]), s: B.t(SAY[id][1]), re: reply(), stage: nervous() ? 1 : 0 }, extra);
    const redraw = () => { const c = u.$('#cb-char', root); if (c) c.innerHTML = face(stageNow); };
    const hop = () => { const c = u.$('#cb-char', root); if (!c) return; c.classList.remove('hop'); void c.offsetWidth; c.classList.add('hop'); };

    /* a short answer to the step you just finished (only when moving forward, never after a skip) */
    function reply() {
      if (dir < 0 || idx === 0) return '';
      const prev = steps[idx - 1];
      if (skipped.has(prev)) return '';
      switch (prev) {
        case 'age': return usr.ageGroup === 'under18' ? B.t('Got it. Nothing here is shared with your school, friends or family.') : '';
        case 'why': return REPLY_WHY[a.why] ? B.t(REPLY_WHY[a.why]) : '';
        case 'type': return B.t('Yep, that’s me.');
        case 'color': return B.t('Oh, I like that.');
        case 'flavor': return B.t('With that flavour, my personality is {t}.', { t: B.t(A.flavorOf(d.flavor).trait) });
        case 'name': return B.t('Nice to meet you. From today, my name is {name}.', { name: d.name.trim() || 'Puff' });
        case 'motivation': return answered(prev) ? B.t('Good reasons. Hold on to them.') : '';
        case 'triggers': return answered(prev) ? B.t('Got it. Those are the moments I usually win.') : '';
        case 'hard': return answered(prev) ? B.t('Thanks for being honest.') : '';
        default: return '';
      }
    }

    /* ---------- the page around each step ---------- */
    function frame(inner, { prog = true, back = true, skip = false } = {}) {
      const n = counted.indexOf(steps[idx]);
      root.innerHTML = html`
      <div class="ob">
        <header class="ob-top">
          <button class="icon-btn ${back && idx > 0 ? '' : 'invis'}" id="back" aria-label="Back">${icon('arrow-left')}</button>
          <a href="#/" class="ob-logo">${u.logo()}</a>
          ${redo ? html`<a class="btn btn-ghost btn-sm" href="#/settings">Cancel</a>` : skip ? html`<button class="btn btn-ghost btn-sm" id="skip">Skip</button>` : html`<span class="ob-gap"></span>`}
        </header>
        ${prog && n >= 0 ? html`<div class="ob-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${counted.length}" aria-valuenow="${n + 1}" aria-label="Question ${n + 1} of ${counted.length}">${counted.map((_, i) => html`<i class="${i < n ? 'done' : i === n ? 'cur' : ''}"></i>`)}</div>` : ''}
        <main class="ob-main">${inner}</main>
      </div>`.s;
      const bk = u.$('#back', root);
      if (bk) bk.addEventListener('click', () => { if (idx > 0) { dir = -1; idx--; show(); } });
      const sk = u.$('#skip', root);
      if (sk) sk.addEventListener('click', () => { const id = steps[idx]; if (QB[id]) { skipped.add(id); delete a[id]; } advance(); });
    }
    const foot = (on, label, note) => html`
      <div class="ob-foot">
        <button class="btn btn-primary btn-lg" id="next" ${on ? '' : 'disabled'}>${label} ${icon('arrow-right')}</button>
        ${note ? html`<p class="xs muted">${icon('lock')} Skip anything you’d rather not answer. We never ask for your birth date, school or address.</p>` : ''}
      </div>`;
    const anim = () => (dir > 0 ? 'from-r' : 'from-l');
    const wireNext = () => { const b = u.$('#next', root); if (b) b.addEventListener('click', () => advance()); };
    /* single choice: the character hops, then the next question comes by itself */
    const soon = () => { if (busy) return; busy = true; later(() => { busy = false; advance(); }, 560); };

    function show() {
      clearLater();
      const id = steps[idx];
      if (id === 'hello') hello();
      else if (id === 'age') age();
      else if (id === 'type') pickType();
      else if (id === 'color') pickColor();
      else if (id === 'flavor') pickFlavor();
      else if (id === 'name') pickName();
      else question(QB[id]);
    }
    function advance() { dir = 1; if (idx < steps.length - 1) { idx++; show(); } else building(); }

    /* ---------- steps ---------- */
    function hello() {
      frame(html`
        <section class="ob-step ob-hello ${anim()}" aria-labelledby="qt">
          ${bubble(say('hello', { big: true, re: '' }))}
          <div class="ob-go"><button class="btn btn-primary btn-lg" id="next">Let’s go ${icon('arrow-right')}</button></div>
        </section>`, { prog: false, back: false });
      wireNext();
    }

    function age() {
      frame(html`
        <section class="ob-step ${anim()}" aria-labelledby="qt">
          ${bubble(say('age'))}
          <div class="ob-cards" role="radiogroup" aria-labelledby="qt">
            ${AGES.map(([v, label]) => html`<button type="button" class="ob-card" role="radio" aria-checked="${u.tf(usr.ageGroup === v)}" data-age="${v}">${label}</button>`)}
          </div>
        </section>`);
      u.$('.ob-cards', root).addEventListener('click', (e) => {
        const b = e.target.closest('[data-age]'); if (!b || busy) return;
        u.$$('.ob-card', root).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
        if (b.dataset.age === 'under14') { busy = true; later(tooYoung, 380); return; }
        usr.ageGroup = b.dataset.age; B.store.save();
        hop(); soon();
      });
    }
    /* a demo visitor under 14: a kind stop, with someone to talk to */
    function tooYoung() {
      busy = false;
      frame(html`
        <section class="ob-step ob-hello from-r" aria-labelledby="qt">
          ${bubble({ t: B.t('Sorry. BREATH is only for ages 14 and up for now.'), s: B.t('If you’d like to talk to someone, the youth line 1388 is free, any time. You can also ask a parent or a school nurse.'), big: true, stage: 1 })}
          <div class="ob-go"><a class="btn btn-primary btn-lg" href="tel:1388">Call 1388</a><button type="button" class="btn btn-ghost" id="leave">Back to the start</button></div>
        </section>`, { prog: false });
      u.$('#leave', root).addEventListener('click', async () => { await B.store.logout(); B.go('#/login'); });
      const bk = u.$('#back', root), nb = bk.cloneNode(true);     // back = the age question again (a tap can land on the wrong card)
      bk.replaceWith(nb); nb.addEventListener('click', () => { dir = -1; show(); });
    }

    function question(q) {
      const sel = val(q.id);
      const isSel = (id) => (q.multi ? (sel || []).includes(id) : sel === id);
      const words = SAY[q.id] ? say(q.id) : { t: B.t(q.title), s: B.t(q.sub), re: reply() };
      const last = idx === steps.length - 1;
      frame(html`
        <section class="ob-step ${anim()}" aria-labelledby="qt">
          ${bubble(words)}
          <div class="ob-cards" role="${q.multi ? 'group' : 'radiogroup'}" aria-labelledby="qt" aria-describedby="qs">
            ${q.options.map((o) => html`<button type="button" class="ob-card" role="${q.multi ? 'checkbox' : 'radio'}" aria-checked="${u.tf(isSel(o.id))}" data-id="${o.id}">${o.label}</button>`)}
          </div>
          ${q.other ? html`<div class="ob-other" id="other" ${isSel('other') ? '' : 'hidden'}><input class="input" id="other-in" maxlength="140" placeholder="Tell us in a few words (optional)" value="${a[q.id + 'Other'] || ''}"></div>` : ''}
          ${foot(answered(q.id), last ? 'Create my plan' : 'Continue', true)}
        </section>`, { skip: true });

      u.$('.ob-cards', root).addEventListener('click', (e) => {
        const b = e.target.closest('[data-id]'); if (!b || (busy && !q.multi)) return;
        const id = b.dataset.id;
        if (q.multi) { const s = new Set(a[q.id] || []); s.has(id) ? s.delete(id) : s.add(id); a[q.id] = [...s]; }
        else a[q.id] = id;
        skipped.delete(q.id);
        u.$$('.ob-card', root).forEach((x) => x.setAttribute('aria-checked', String(q.multi ? (a[q.id] || []).includes(x.dataset.id) : a[q.id] === x.dataset.id)));
        if (q.other) { const o = u.$('#other', root); o.hidden = !(q.multi ? (a[q.id] || []).includes('other') : a[q.id] === 'other'); if (!o.hidden) u.$('#other-in', root).focus(); }
        u.$('#next', root).disabled = !answered(q.id);
        hop();
        if (!q.multi && !(q.other && id === 'other')) soon();
      });
      if (q.other) u.$('#other-in', root).addEventListener('input', (e) => { a[q.id + 'Other'] = e.target.value; });
      wireNext();
    }

    /* ---------- designing the character ---------- */
    const thumb = (id) => A.svg({ design: id, color: d.color, color2: d.color2, accent: d.accent, pattern: d.pattern, flavor: d.flavor, ice: d.ice, dmg: 0, bottle: false, shadow: false, label: '' });
    const pick = () => { redraw(); hop(); };

    function pickType() {
      frame(html`
        <section class="ob-step ob-design ${anim()}" aria-labelledby="qt">
          ${bubble(say('type'))}
          <div class="ob-cards ob-types" role="radiogroup" aria-labelledby="qt">
            ${A.DESIGNS.map((x) => html`<button type="button" class="ob-card" role="radio" aria-checked="${u.tf(d.design === x.id)}" data-design="${x.id}"><span class="ob-thumb" aria-hidden="true">${raw(thumb(x.id))}</span><span class="ob-card-t">${x.label}</span></button>`)}
          </div>
          ${foot(true, 'Continue')}
        </section>`, { skip: true });
      u.$('.ob-types', root).addEventListener('click', (e) => {
        const b = e.target.closest('[data-design]'); if (!b) return;
        d.design = b.dataset.design;
        u.$$('.ob-types [data-design]', root).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
        pick();
      });
      wireNext();
    }

    function pickColor() {
      frame(html`
        <section class="ob-step ob-design ${anim()}" aria-labelledby="qt">
          ${bubble(say('color'))}
          <div class="vs-swatches ob-swatches" role="radiogroup" aria-labelledby="qt">
            ${A.PALETTE.map((c) => html`<button type="button" class="vs-sw" role="radio" style="--c:${c.hex}" aria-checked="${u.tf(!d.color2 && same(d.color, c.hex))}" aria-label="${c.name}" title="${c.name}" data-color="${c.hex}"></button>`)}
          </div>
          ${foot(true, 'Continue')}
        </section>`, { skip: true });
      u.$('.ob-swatches', root).addEventListener('click', (e) => {
        const b = e.target.closest('[data-color]'); if (!b) return;
        d.color = b.dataset.color; d.color2 = '';
        u.$$('.ob-swatches [data-color]', root).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
        pick();
      });
      wireNext();
    }

    function pickFlavor() {
      const chips = () => html`${A.FLAVORS.filter((f) => f.g === fgroup).map((x) => html`<button type="button" class="chip vs-fchip" role="radio" aria-pressed="${u.tf(d.flavor === x.id)}" data-flavor="${x.id}"><span class="vs-fi">${raw(A.fruit(x.id, 22))}</span>${x.label}</button>`)}`.s;
      frame(html`
        <section class="ob-step ob-design ${anim()}" aria-labelledby="qt">
          ${bubble(say('flavor'))}
          <div class="ob-flavors">
            <div class="vs-tabs" role="tablist" aria-label="Flavour type" id="ob-ftabs">${A.FLAVOR_GROUPS.map((g) => html`<button type="button" class="vs-tab" role="tab" aria-selected="${u.tf(fgroup === g.id)}" data-fg="${g.id}">${g.label}</button>`)}</div>
            <div class="chips vs-flavors" role="radiogroup" aria-labelledby="qt" id="ob-fl">${raw(chips())}</div>
          </div>
          ${foot(true, 'Continue')}
        </section>`, { skip: true });
      u.$('.ob-flavors', root).addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.fg) {
          fgroup = b.dataset.fg;
          u.$$('#ob-ftabs [data-fg]', root).forEach((x) => x.setAttribute('aria-selected', String(x === b)));
          u.$('#ob-fl', root).innerHTML = chips();
        } else if (b.dataset.flavor) {
          d.flavor = b.dataset.flavor;
          u.$$('#ob-fl [data-flavor]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          pick();
        }
      });
      wireNext();
    }

    function pickName() {
      frame(html`
        <section class="ob-step ob-design ${anim()}" aria-labelledby="qt">
          ${bubble(say('name'))}
          <div class="ob-name"><input class="input" id="ob-nm" maxlength="20" placeholder="Puff" value="${d.name}" autocomplete="off" aria-labelledby="qt" data-i18n-skip></div>
          ${foot(true, 'Continue')}
        </section>`, { skip: true });
      const inp = u.$('#ob-nm', root);
      inp.addEventListener('input', () => { d.name = inp.value; });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); advance(); } });
      if (window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) inp.focus({ preventScroll: true });
      wireNext();
    }

    /* ---------- the plan ---------- */
    function building() {
      clearLater();
      frame(html`
        <section class="ob-step ob-hello from-r" aria-live="polite">
          ${bubble({ t: B.t('Give me a second. I’m putting your plan together.'), big: true, tag: 'p' })}
        </section>`, { prog: false, back: false });
      later(() => { const t = u.$('#qt', root); if (t) t.textContent = B.t('Picking what to try when the urge is strongest…'); }, 1100);
      later(summary, 2300);
    }

    function summary() {
      const plan = B.plan.build(a);
      const showStart = !redo;
      if (!redo) { goal = plan.goalSuggestion; startChoice = plan.mode === 'quit' ? 'today' : 'later'; }
      const sec = (title, cards) => html`<div class="plan-sec"><h2>${title}</h2><div class="plan-grid">${cards.map((c) => html`<div class="plan-card"><div><h3>${c.title}</h3><p class="muted">${c.body}</p>${c.tools ? html`<div class="chips" style="margin-top:10px">${c.tools.map((t) => html`<span class="tag tag-ok">${t}</span>`)}</div>` : ''}</div></div>`)}</div></div>`;
      frame(html`
        <section class="ob-plan rise">
          ${bubble({ t: B.t(redo ? 'Here’s your updated plan.' : 'All done. Here’s your plan.'), s: redo ? '' : B.t('Pick when to start, and the fight begins.'), stage: redo ? 0 : 1, tag: 'p' })}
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
            <div class="chips" id="goals" role="radiogroup" aria-label="Goal in days">${[7, 14, 30, 60, 90].map((n) => html`<button class="chip" role="radio" data-d="${n}" aria-pressed="${u.tf(goal === n)}">${n} days</button>`)}</div>
          </div>` : ''}
          <div class="ob-foot">
            <button class="btn btn-primary btn-lg" id="finish">${redo ? 'Save my plan' : 'Let’s begin'} ${icon('arrow-right')}</button>
          </div>
        </section>`, { prog: false, back: false });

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
          V.saveDesign(p, { name: d.name, design: d.design, color: d.color, color2: d.color2 || '', accent: d.accent, pattern: d.pattern || 'none', flavor: d.flavor, ice: !!d.ice });
        }
        B.stats.awardBadges(p); B.store.save();
        u.toast(redo ? 'Your plan was updated.' : `Welcome${usr.guest ? '' : ', ' + usr.name}. Your plan is ready.`);
        B.go('#/dashboard');
      });
    }

    show();
    return () => timers.forEach(clearTimeout);
  }

  B.route('/onboarding', { layout: 'plain', title: 'Welcome', auth: true, cls: 'v-ob', page });
})();
