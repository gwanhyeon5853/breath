/* BREATH — Getting started: your vape, in 3D, asks a few questions and you make it yours
 *
 * Right after an account is made (or the demo starts) a PLAIN vape — no colour, no pattern, no flavour yet — says hello from a 3D stage
 * and asks, from a speech bubble, only what helps us get to know you: (demo only) the age group, where you're at, what matters to you,
 * when the urge comes. Then you design it the same way as on the intro page (js/about-game.js): type · colour (one colour, two-tone,
 * or your own mix) · pattern and detail colour · flavour (the fruit appears beside it in 3D, the e-liquid bottle gets its label) · name.
 * The 3D model (js/vape3d.js, studio mode) is mounted once and stays while the steps change around it; it can be dragged round.
 * Without WebGL (or with data saver on) the flat drawing of js/vape-art.js stands in, with the same steps.
 * A real account's age group is asked on the sign-up form, before anything is saved, so it isn't asked again here.
 * Settings → answer again (#/onboarding?redo=1) asks all the plan questions, with your own vape on the stage.
 */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, raw, icon } = u;

  /* the vape before you've made it yours: a plain silver pod, nothing chosen */
  const PLAIN = { design: 'pod', color: '#C3CAD0', color2: '', accent: '#D6DCE0', pattern: 'none', flavor: 'other', ice: false, name: '' };
  const ASK = ['why', 'motivation', 'triggers'];                 // the first visit only asks what helps us get to know you
  const DESIGN_STEPS = ['type', 'color', 'pattern', 'flavor', 'name'];
  const AGES = [['under14', 'Under 14'], ['under18', 'Ages 14–17'], ['18plus', '18 or older']];

  /* what the vape says on each step: the question in its own words and one line under it */
  const SAY = {
    hello: ['Hi. I’m the vape you’re about to quit.', 'Nothing about me is decided yet. Answer a few questions, then make me look like yours.'],
    age: ['First things first. How old are you?', 'Just the age group. I never ask for your birth date.'],
    why: ['Be honest. Where are you at right now?', 'There’s no wrong answer.'],
    motivation: ['What matters most to you?', 'Pick any that fit. They’ll help on the hard days.'],
    triggers: ['When do you reach for me most?', 'Pick any that fit. We’ll plan for those moments.'],
    hard: ['What makes it hard to put me down?', 'Pick any that fit.'],
    support: ['How should BREATH help you?', 'You can change it any time in Settings.'],
    type: ['Now make me look like the one you use.', 'Pick the closest type. It only changes how I look.'],
    color: ['What colour am I?', 'One colour or two-tone. You can mix your own, too.'],
    pattern: ['Any pattern? And the details?', 'The details are the bands, buttons and ring.'],
    flavor: ['And my flavour?', 'It only changes how I look. It also gives me a personality.'],
    name: ['Last thing about me: give me a name.', 'Something you’ll enjoy beating. Leave it empty and I’m Puff.'],
  };
  const REPLY_WHY = {
    quit: 'Okay. I’m already a little nervous.',
    thinking: 'Thinking about it is a start. We’ll take it slow.',
    understand: 'Fair. Let’s get to know me properly first.',
  };

  /* js/fruit3d.js lives with the intro page; here it is fetched when the 3D vape is up (same folder, same version mark as js/vape3d.js) */
  let fruitLoad = null;
  function loadFruit() {
    if (B.fruit3d) return Promise.resolve(B.fruit3d);
    if (!fruitLoad) fruitLoad = new Promise((res, rej) => {
      const me = document.querySelector('script[src*="js/vape3d.js"]');
      if (!me) { rej(new Error('no path')); return; }
      const s = document.createElement('script'); s.src = me.src.replace(/vape3d\.js(\?.*)?$/, 'fruit3d.js$1'); s.async = true;
      s.onload = () => (B.fruit3d ? res(B.fruit3d) : rej(new Error('fruit3d'))); s.onerror = () => { fruitLoad = null; rej(new Error('load')); };
      document.head.appendChild(s);
    });
    return fruitLoad;
  }

  function page(root, _params, query) {
    const redo = !!query.redo;
    const p = B.store.p(); const usr = B.store.user();
    const A = B.vapeArt, V = B.vape;
    const Q = B.plan.QUESTIONS, QB = {};
    Q.forEach((q) => { QB[q.id] = q; });
    const a = JSON.parse(JSON.stringify(redo ? p.answers || {} : {}));
    const skipped = new Set(redo ? p.skipped || [] : []);
    let startChoice = redo ? 'keep' : 'today', startDate = u.today(), goal = p.goalDays || 30;

    /* the look: your own vape when you answer again, the plain one on a first visit */
    const d = Object.assign({}, V.DEFAULTS, PLAIN, p.vape || {});
    d.design = A.normDesign(d.design); d.name = d.name || ''; d.color2 = d.color2 || ''; d.pattern = d.pattern || 'none'; d.ice = !!d.ice;
    let tasted = !!p.vape;                                     // a flavour is chosen: the e-liquid bottle and the fruit appear
    let cmode = d.color2 ? 'grad' : 'solid', group = tasted ? A.flavorOf(d.flavor).g : A.FLAVOR_GROUPS[0].id;

    /* the steps of this visit */
    const steps = [];
    if (!redo) steps.push('hello');
    if (!redo && usr.guest && !usr.ageGroup) steps.push('age');
    (redo ? Q.map((q) => q.id) : ASK.filter((id) => QB[id])).forEach((id) => steps.push(id));
    if (!redo) steps.push(...DESIGN_STEPS);
    const counted = steps.filter((s) => s !== 'hello');
    let idx = 0, dir = 1, timers = [], busy = false, alive = true;
    const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
    const clearLater = () => { timers.forEach(clearTimeout); timers = []; busy = false; };

    const answered = (id) => { const q = QB[id]; return q ? (q.multi ? (a[id] || []).length > 0 : !!a[id]) : false; };
    const same = (x, y) => String(x || '').toLowerCase() === String(y || '').toLowerCase();
    const flName = () => A.flavorName(A.flavorOf(d.flavor), d.ice, B.t);

    /* ---------- the page: header, progress, the stage (kept) and the panel (changes) ---------- */
    root.innerHTML = html`
      <div class="ob ob2" id="ob2">
        <header class="ob-top">
          <button class="icon-btn invis" id="back" aria-label="Back">${icon('arrow-left')}</button>
          <a href="#/" class="ob-logo">${u.logo()}</a>
          <span class="ob-act" id="ob-act"></span>
        </header>
        <div class="ob-prog" id="ob-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${counted.length}"></div>
        <main class="ob2-main">
          <div class="ob2-stage" id="ob-stage" aria-hidden="true"><div class="ob2-char" id="ob-char"><div class="ob2-flat" id="ob-flat"></div></div></div>
          <div class="ob2-panel" id="ob-panel"></div>
        </main>
      </div>`.s;
    const shell = u.$('#ob2', root), panel = u.$('#ob-panel', root), stageEl = u.$('#ob-stage', root), charEl = u.$('#ob-char', root), flat = u.$('#ob-flat', root);
    u.$('#back', root).addEventListener('click', () => {
      if (steps[idx] === 'age' && u.$('#leave', root)) { dir = -1; show(); return; }     // from the "under 14" note: back to the age question
      if (idx > 0) { dir = -1; idx--; show(); }
    });

    /* ---------- the vape: 3D when the device can, the flat drawing otherwise ---------- */
    /* the e-liquid bottle stands beside a refillable type from the moment you start designing (blank label until a flavour is chosen) */
    let face = 0, v3 = null, v3Busy = false, v3Fail = false;
    const designFrom = steps.indexOf('type');
    const withBottle = () => tasted || (designFrom >= 0 && idx >= designFrom);
    let bottleOn = withBottle();
    const look = (extra) => Object.assign({ design: d.design, color: d.color, color2: d.color2, accent: d.accent, pattern: d.pattern, flavor: d.flavor, ice: d.ice,
      flavorLabel: tasted ? flName() : ' ', dmg: 0, stage: face, bottle: bottleOn, label: '' }, extra);
    function draw() {
      if (v3) { v3.update(look()); return; }
      flat.innerHTML = A.svg(look({ anim: !u.reduceMotion() }));
    }
    const setFace = (n) => { const b = withBottle(); if (n !== face || b !== bottleOn) { face = n; bottleOn = b; draw(); } };
    function withFruit() {
      if (!v3 || !tasted) return;
      loadFruit().then(() => { if (v3 && tasted) v3.setFruit(d.flavor, d.ice); }, () => { /* the vape alone is fine */ });
    }
    function mount3d() {
      if (v3 || v3Busy || v3Fail) return;
      if (!(B.vape3d && B.vape3d.available())) { v3Fail = true; return; }
      v3Busy = true;
      B.vape3d.mount({ host: charEl, opts: look(), tint: '#19B374', studio: true, className: 'ob2-canvas', calm: u.reduceMotion(), isAlive: () => alive }).then((api) => {
        v3Busy = false;
        if (!api) { v3Fail = true; return; }
        if (!alive) { api.destroy(); return; }
        v3 = api; stageEl.classList.add('is-3d'); flat.hidden = true;
        api.update(look());                                   // anything chosen while it was loading
        api.intro(); withFruit();
      }).catch(() => { v3Busy = false; v3Fail = true; });
    }
    draw(); mount3d();
    const hop = () => { if (v3) return; flat.classList.remove('hop'); void flat.offsetWidth; flat.classList.add('hop'); };

    /* ---------- the speech bubble ---------- */
    function bubble({ t, s, re, tag }) {
      return html`<div class="ob2-say" data-i18n-skip>
        ${re ? html`<p class="ob2-re">${re}</p>` : ''}
        ${tag === 'p' ? html`<p class="ob2-t" id="qt">${t}</p>` : html`<h1 class="ob2-t" id="qt">${t}</h1>`}
        ${s ? html`<p class="ob2-sub" id="qs">${s}</p>` : ''}
      </div>`;
    }
    const say = (id) => bubble({ t: B.t(SAY[id][0]), s: B.t(SAY[id][1]), re: reply() });
    /* a short answer to the step you just finished (only when moving forward, never after a skip) */
    function reply() {
      if (dir < 0 || idx === 0) return '';
      const prev = steps[idx - 1];
      if (skipped.has(prev)) return '';
      switch (prev) {
        case 'age': return usr.ageGroup === 'under18' ? B.t('Got it. Nothing here is shared with your school, friends or family.') : '';
        case 'why': return REPLY_WHY[a.why] ? B.t(REPLY_WHY[a.why]) : '';
        case 'motivation': return answered(prev) ? B.t('Good reasons. Hold on to them.') : '';
        case 'triggers': return answered(prev) ? B.t('Got it. Those are the moments I usually win.') : '';
        case 'hard': return answered(prev) ? B.t('Thanks for being honest.') : '';
        case 'type': return B.t('Yep, that’s me.');
        case 'color': return B.t('Oh, I like that.');
        case 'pattern': return B.t('Looking sharp.');
        case 'flavor': return tasted ? B.t('With that flavour, my personality is {t}.', { t: B.t(A.flavorOf(d.flavor).trait) }) : '';
        default: return '';
      }
    }

    /* ---------- moving between steps ---------- */
    function chrome(kind, { skip = false, back = true } = {}) {
      shell.dataset.kind = kind;
      const n = counted.indexOf(steps[idx]), prog = u.$('#ob-prog', root);
      prog.hidden = n < 0 || kind === 'plan';
      if (n >= 0) {
        prog.setAttribute('aria-valuenow', String(n + 1)); prog.setAttribute('aria-label', B.t('Question {n} of {n2}', { n: n + 1, n2: counted.length }));
        prog.innerHTML = counted.map((_, i) => '<i class="' + (i < n ? 'done' : i === n ? 'cur' : '') + '"></i>').join('');
      }
      u.$('#back', root).classList.toggle('invis', !(back && idx > 0));
      const act = u.$('#ob-act', root);
      act.innerHTML = redo && kind !== 'plan' ? html`<a class="btn btn-ghost btn-sm" href="#/settings">Cancel</a>`.s : skip ? html`<button class="btn btn-ghost btn-sm" id="skip">Skip</button>`.s : '';
      const sk = u.$('#skip', root);
      if (sk) sk.addEventListener('click', () => { const id = steps[idx]; if (QB[id]) { skipped.add(id); delete a[id]; } advance(); });
    }
    function put(inner) {
      panel.innerHTML = html`<section class="ob2-step ${dir > 0 ? 'from-r' : 'from-l'}" aria-labelledby="qt">${inner}</section>`.s;
      if (window.innerWidth < 900 && window.scrollY > 0) window.scrollTo(0, 0);       // the stage sits on top here: start each step from there
    }
    const foot = (on, label, note) => html`
      <div class="ob-foot">
        <button class="btn btn-primary btn-lg" id="next" ${on ? '' : 'disabled'}>${label} ${icon('arrow-right')}</button>
        ${note ? html`<p class="xs muted">${icon('lock')} Skip anything you’d rather not answer. We never ask for your birth date, school or address.</p>` : ''}
      </div>`;
    const wireNext = () => { const b = u.$('#next', root); if (b) b.addEventListener('click', () => advance()); };
    const soon = () => { if (busy) return; busy = true; later(() => { busy = false; advance(); }, 560); };   // single choice: on to the next by itself

    function show() {
      clearLater();
      const id = steps[idx];
      setFace(id === 'motivation' && dir > 0 && a.why === 'quit' && !skipped.has('why') ? 1 : 0);
      if (id === 'hello') hello();
      else if (id === 'age') age();
      else if (id === 'type') pickType();
      else if (id === 'color') pickColor();
      else if (id === 'pattern') pickPattern();
      else if (id === 'flavor') pickFlavor();
      else if (id === 'name') pickName();
      else question(QB[id]);
    }
    function advance() { dir = 1; if (idx < steps.length - 1) { idx++; show(); } else building(); }

    /* ---------- hello, age, the questions ---------- */
    /* the first screen also has a way out for someone who already has an account (the site sends any visitor who started but didn't
       finish back here): leave this unfinished start and open the login card */
    function hello() {
      chrome('hello', { back: false });
      put(html`${say('hello')}<div class="ob2-go"><button class="btn btn-primary btn-lg" id="next">Let’s go ${icon('arrow-right')}</button></div>
        <div class="ob2-login"><span>Already have an account?</span><button type="button" class="btn btn-outline" id="ob-login">Log in</button></div>`);
      u.$('#ob-login', panel).addEventListener('click', async (e) => { e.currentTarget.disabled = true; clearLater(); await B.store.logout(); B.go('#/login'); });
      wireNext();
    }

    function age() {
      chrome('ask');
      put(html`${say('age')}
        <div class="ob-cards" role="radiogroup" aria-labelledby="qt">
          ${AGES.map(([v, label]) => html`<button type="button" class="ob-card" role="radio" aria-checked="${u.tf(usr.ageGroup === v)}" data-age="${v}">${label}</button>`)}
        </div>`);
      u.$('.ob-cards', panel).addEventListener('click', (e) => {
        const b = e.target.closest('[data-age]'); if (!b || busy) return;
        u.$$('.ob-card', panel).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
        if (b.dataset.age === 'under14') { busy = true; later(tooYoung, 380); return; }
        usr.ageGroup = b.dataset.age; B.store.save();
        hop(); soon();
      });
    }
    /* a demo visitor under 14: a kind stop, with someone to talk to */
    function tooYoung() {
      busy = false; setFace(1);
      chrome('ask');
      put(html`${bubble({ t: B.t('Sorry. BREATH is only for ages 14 and up for now.'), s: B.t('If you’d like to talk to someone, the youth line 1388 is free, any time. You can also ask a parent or a school nurse.') })}
        <div class="ob2-go"><a class="btn btn-primary btn-lg" href="tel:1388">Call 1388</a><button type="button" class="btn btn-ghost" id="leave">Back to the start</button></div>`);
      u.$('#leave', panel).addEventListener('click', async () => { await B.store.logout(); B.go('#/login'); });
    }

    function question(q) {
      const sel = a[q.id];
      const isSel = (id) => (q.multi ? (sel || []).includes(id) : sel === id);
      const words = SAY[q.id] ? say(q.id) : bubble({ t: B.t(q.title), s: B.t(q.sub), re: reply() });
      chrome('ask', { skip: true });
      put(html`${words}
        <div class="ob-cards" role="${q.multi ? 'group' : 'radiogroup'}" aria-labelledby="qt" aria-describedby="qs">
          ${q.options.map((o) => html`<button type="button" class="ob-card" role="${q.multi ? 'checkbox' : 'radio'}" aria-checked="${u.tf(isSel(o.id))}" data-id="${o.id}">${o.label}</button>`)}
        </div>
        ${q.other ? html`<div class="ob-other" id="other" ${isSel('other') ? '' : 'hidden'}><input class="input" id="other-in" maxlength="140" placeholder="Tell us in a few words (optional)" value="${a[q.id + 'Other'] || ''}"></div>` : ''}
        ${foot(answered(q.id), 'Continue', true)}`);
      u.$('.ob-cards', panel).addEventListener('click', (e) => {
        const b = e.target.closest('[data-id]'); if (!b || (busy && !q.multi)) return;
        const id = b.dataset.id;
        if (q.multi) { const s = new Set(a[q.id] || []); s.has(id) ? s.delete(id) : s.add(id); a[q.id] = [...s]; }
        else a[q.id] = id;
        skipped.delete(q.id);
        u.$$('.ob-card', panel).forEach((x) => x.setAttribute('aria-checked', String(q.multi ? (a[q.id] || []).includes(x.dataset.id) : a[q.id] === x.dataset.id)));
        if (q.other) { const o = u.$('#other', panel); o.hidden = !(q.multi ? (a[q.id] || []).includes('other') : a[q.id] === 'other'); if (!o.hidden) u.$('#other-in', panel).focus(); }
        u.$('#next', panel).disabled = !answered(q.id);
        hop();
        if (!q.multi && !(q.other && id === 'other')) soon();
      });
      if (q.other) u.$('#other-in', panel).addEventListener('input', (e) => { a[q.id + 'Other'] = e.target.value; });
      wireNext();
    }

    /* ---------- making it yours (the same choices as the intro page) ---------- */
    const changed = () => { draw(); hop(); };
    const swatch = (attr, val, c, c2, name, on) => html`<button type="button" class="ob-sw${c2 ? ' ob-sw-g' : ''}" role="radio" data-${attr}="${val}" style="--c:${c}${c2 ? ';--c2:' + c2 : ''}" aria-checked="${u.tf(on)}" aria-label="${name}" title="${name}"></button>`;

    function pickType() {
      chrome('design', { skip: true });
      /* no names under the pictures: the ones without e-liquid on one side, the refillable ones (with their bottle) on the other */
      const thumb = (x) => A.svg(look({ design: x.id, bottle: !!x.refill, shadow: false, stage: 0 }));
      const tile = (x) => html`<button type="button" class="ob-shape" role="radio" aria-checked="${u.tf(d.design === x.id)}" data-design="${x.id}" aria-label="${x.label}"><span class="ob-shape-pic" aria-hidden="true">${raw(thumb(x))}</span></button>`;
      const side = (refill, label) => { const list = A.DESIGNS.filter((x) => !!x.refill === refill); return html`<div class="ob-shape-g" role="group" aria-label="${label}" style="--n:${list.length}">${list.map(tile)}</div>`; };
      put(html`${say('type')}
        <div class="ob-shapes" role="radiogroup" aria-labelledby="qt">${side(false, 'Pre-filled — no refills')}${side(true, 'Refillable with e-liquid')}</div>
        ${foot(true, 'Continue')}`);
      u.$('.ob-shapes', panel).addEventListener('click', (e) => {
        const b = e.target.closest('[data-design]'); if (!b) return;
        d.design = b.dataset.design;
        u.$$('[data-design]', panel).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
        changed();
      });
      wireNext();
    }

    function pickColor() {
      chrome('design', { skip: true });
      put(html`${say('color')}
        <div class="ob-seg" role="tablist" aria-label="Colour type" id="ob-cmode">
          <button type="button" role="tab" data-mode="solid" aria-selected="${u.tf(cmode === 'solid')}">One colour</button>
          <button type="button" role="tab" data-mode="grad" aria-selected="${u.tf(cmode === 'grad')}">Two-tone</button>
        </div>
        <div class="ob-swatches" id="ob-solid" role="radiogroup" aria-label="Body colour" ${cmode === 'solid' ? '' : 'hidden'}>
          ${A.PALETTE.map((c) => swatch('color', c.hex, c.hex, '', c.name, !d.color2 && same(d.color, c.hex)))}
        </div>
        <div class="ob-swatches" id="ob-grad" role="radiogroup" aria-label="Two-tone" ${cmode === 'grad' ? '' : 'hidden'}>
          ${A.GRADIENTS.map((g, i) => swatch('grad', String(i), g.hex, g.hex2, g.name, !!d.color2 && same(d.color, g.hex) && same(d.color2, g.hex2)))}
        </div>
        <div class="ob-row">
          <label class="ob-mix"><input type="color" id="ob-mix" value="${d.color}" aria-label="Mix your own"><span>Mix your own</span></label>
          <button type="button" class="ob-rand" id="ob-rand">Surprise me</button>
        </div>
        ${foot(true, 'Continue')}`);
      const mark = () => {
        u.$$('#ob-solid [data-color]', panel).forEach((b) => b.setAttribute('aria-checked', String(!d.color2 && same(b.dataset.color, d.color))));
        u.$$('#ob-grad [data-grad]', panel).forEach((b) => { const g = A.GRADIENTS[+b.dataset.grad]; b.setAttribute('aria-checked', String(!!d.color2 && same(d.color, g.hex) && same(d.color2, g.hex2))); });
        u.$$('#ob-cmode [data-mode]', panel).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.mode === cmode)));
        u.$('#ob-solid', panel).hidden = cmode !== 'solid'; u.$('#ob-grad', panel).hidden = cmode !== 'grad';
        const mx = u.$('#ob-mix', panel); if (!same(mx.value, d.color)) mx.value = d.color;
      };
      u.$('.ob2-step', panel).addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.mode) { cmode = b.dataset.mode; mark(); }
        else if (b.dataset.color) { d.color = b.dataset.color; d.color2 = ''; mark(); changed(); }
        else if (b.dataset.grad) { const g = A.GRADIENTS[+b.dataset.grad]; d.color = g.hex; d.color2 = g.hex2; mark(); changed(); }
        else if (b.id === 'ob-rand') {
          const r = (x) => x[Math.floor(Math.random() * x.length)];
          if (Math.random() < 0.4) { const g = r(A.GRADIENTS); d.color = g.hex; d.color2 = g.hex2; cmode = 'grad'; } else { d.color = r(A.PALETTE).hex; d.color2 = ''; cmode = 'solid'; }
          mark(); changed();
        }
      });
      let mixT = 0;                                                    // the colour wheel fires a lot while you drag: redraw about ten times a second at most
      u.$('#ob-mix', panel).addEventListener('input', (e) => { d.color = e.target.value.toUpperCase(); d.color2 = ''; cmode = 'solid'; if (!mixT) mixT = setTimeout(() => { mixT = 0; if (alive) { mark(); draw(); } }, 110); });
      wireNext();
    }

    function pickPattern() {
      chrome('design', { skip: true });
      put(html`${say('pattern')}
        <div class="ob-pats" id="ob-pats" role="radiogroup" aria-label="Pattern & finish" style="--pc:${d.color}">
          ${A.PATTERNS.map((x) => html`<button type="button" class="ob-pat" role="radio" aria-checked="${u.tf(d.pattern === x.id)}" data-pattern="${x.id}"><i class="ob-pv ob-pv-${x.id}" aria-hidden="true"></i><span>${x.label}</span></button>`)}
        </div>
        <p class="ob-lbl">Details <span class="muted">(bands, buttons, ring)</span></p>
        <div class="ob-swatches ob-swatches-a" id="ob-acc" role="radiogroup" aria-label="Detail colour">
          ${A.ACCENTS.map((c) => swatch('accent', c.hex, c.hex, '', c.name, same(d.accent, c.hex)))}
        </div>
        <div class="ob-row"><label class="ob-mix"><input type="color" id="ob-mix2" value="${d.accent}" aria-label="Detail colour"><span>Mix your own</span></label></div>
        ${foot(true, 'Continue')}`);
      u.$('.ob2-step', panel).addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.pattern) { d.pattern = b.dataset.pattern; u.$$('[data-pattern]', panel).forEach((x) => x.setAttribute('aria-checked', String(x === b))); changed(); }
        else if (b.dataset.accent) { d.accent = b.dataset.accent; u.$$('[data-accent]', panel).forEach((x) => x.setAttribute('aria-checked', String(x === b))); u.$('#ob-mix2', panel).value = d.accent; changed(); }
      });
      let mixT = 0;
      u.$('#ob-mix2', panel).addEventListener('input', (e) => {
        d.accent = e.target.value.toUpperCase(); u.$$('[data-accent]', panel).forEach((x) => x.setAttribute('aria-checked', 'false'));
        if (!mixT) mixT = setTimeout(() => { mixT = 0; if (alive) draw(); }, 110);
      });
      wireNext();
    }

    /* flavour: group tabs, the fruit of the group (little 3D photos, baked one at a time; the flat drawing stands in until each is ready) */
    const baked = {}, failed = new Set(); let baking = false;
    function paintFruit(id) {
      const pic = panel.querySelector('[data-flavor="' + id + '"] .ob-fv-pic'); if (!pic || !baked[id] || pic.querySelector('img')) return;
      const img = new Image(); img.alt = ''; img.draggable = false; img.src = baked[id]; pic.appendChild(img); requestAnimationFrame(() => pic.classList.add('is3d'));
    }
    function bakeNext() {
      if (baking || !alive || steps[idx] !== 'flavor' || !B.fruit3d || !B.fruit3d.available()) return;
      const f = A.FLAVORS.filter((x) => x.g === group).concat(A.FLAVORS).find((x) => !baked[x.id] && !failed.has(x.id));
      if (!f) return;
      baking = true;
      B.fruit3d.thumb(f.id, 144).then((url) => { baked[f.id] = url; paintFruit(f.id); }, () => { failed.add(f.id); }).then(() => { baking = false; if (alive) setTimeout(bakeNext, 40); });
    }
    function pickFlavor() {
      chrome('design', { skip: true });
      const grid = () => html`${A.FLAVORS.filter((f) => f.g === group).map((f) => html`<button type="button" class="ob-fv" role="radio" data-flavor="${f.id}" style="--c:${f.color}" aria-checked="${u.tf(tasted && d.flavor === f.id)}"><span class="ob-fv-pic" aria-hidden="true">${raw(A.fruit(f.id, 44))}</span><span class="ob-fv-t">${f.label}</span></button>`)}`.s;
      put(html`${say('flavor')}
        <div class="ob-tabs" role="tablist" aria-label="Flavour type" id="ob-tabs">${A.FLAVOR_GROUPS.map((g) => html`<button type="button" class="ob-tab" role="tab" aria-selected="${u.tf(group === g.id)}" data-group="${g.id}">${g.label}</button>`)}</div>
        <div class="ob-fl" id="ob-fl" role="radiogroup" aria-label="Flavour">${raw(grid())}</div>
        <div class="ob-row ob-fl-row"><span class="ob-fl-name" id="ob-flname" data-i18n-skip>${tasted ? flName() : ''}</span><button type="button" class="ob-ice" id="ob-ice" role="switch" aria-checked="${u.tf(d.ice)}">Ice</button></div>
        ${foot(true, 'Continue')}`);
      const paintAll = () => Object.keys(baked).forEach(paintFruit);
      const named = () => { u.$('#ob-flname', panel).textContent = tasted ? flName() : ''; };
      u.$('.ob2-step', panel).addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.group) {
          group = b.dataset.group;
          u.$$('[data-group]', panel).forEach((x) => x.setAttribute('aria-selected', String(x === b)));
          u.$('#ob-fl', panel).innerHTML = grid(); paintAll(); bakeNext();
        } else if (b.dataset.flavor) {
          d.flavor = b.dataset.flavor; tasted = true;
          u.$$('[data-flavor]', panel).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
          named(); changed(); withFruit();
        } else if (b.id === 'ob-ice') {
          d.ice = !d.ice; b.setAttribute('aria-checked', String(d.ice));
          if (tasted) { named(); changed(); withFruit(); }
        }
      });
      paintAll();
      if (v3) loadFruit().then(() => bakeNext(), () => {});
      wireNext();
    }

    function pickName() {
      chrome('design', { skip: true });
      put(html`${say('name')}
        <div class="ob-name"><input class="input" id="ob-nm" maxlength="20" placeholder="Puff" value="${d.name}" autocomplete="off" aria-labelledby="qt" data-i18n-skip></div>
        ${foot(true, 'Continue')}`);
      const inp = u.$('#ob-nm', panel);
      inp.addEventListener('input', () => { d.name = inp.value; });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); advance(); } });
      if (window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) inp.focus({ preventScroll: true });
      wireNext();
    }

    /* ---------- the plan ---------- */
    function building() {
      clearLater();
      chrome('plan', { back: false });
      const re = redo ? '' : B.t('Nice to meet you. From today, my name is {name}.', { name: d.name.trim() || 'Puff' });
      put(html`<div aria-live="polite">${bubble({ t: B.t('Give me a second. I’m putting your plan together.'), re, tag: 'p' })}</div>`);
      later(() => { const t = u.$('#qt', panel); if (t) t.textContent = B.t('Picking what to try when the urge is strongest…'); }, 1100);
      later(summary, 2400);
    }

    function summary() {
      const plan = B.plan.build(a);
      if (!redo) { goal = plan.goalSuggestion; startChoice = plan.mode === 'quit' ? 'today' : 'later'; }
      setFace(redo ? 0 : 1);
      chrome('plan', { back: false });
      const cards = (list) => html`<div class="plan-grid">${list.map((c) => html`<div class="plan-card"><div><h3>${c.title}</h3><p class="muted">${c.body}</p>${c.tools ? html`<div class="chips" style="margin-top:10px">${c.tools.map((t) => html`<span class="tag tag-ok">${t}</span>`)}</div>` : ''}</div></div>`)}</div>`;
      put(html`
        ${bubble({ t: B.t(redo ? 'Here’s your updated plan.' : 'All done. Here’s your plan.'), s: redo ? '' : B.t('Pick when to start, and the fight begins.'), tag: 'p' })}
        <div class="ob-plan">
          <h1>${plan.headline}</h1>
          <p class="muted lead">${plan.intro}</p>
          ${redo ? html`<div class="plan-sec"><h2>What we’ll focus on</h2>${cards(plan.focus)}</div>` : ''}
          <div class="plan-sec"><h2>For the moments that matter</h2>${cards(plan.strategies)}</div>
          ${redo ? html`<div class="plan-sec"><h2>How we’ll support you</h2>${cards(plan.support)}</div>` : html`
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
          </div>`}
        </div>
        <div class="ob-foot"><button class="btn btn-primary btn-lg" id="finish">${redo ? 'Save my plan' : 'Let’s begin'} ${icon('arrow-right')}</button></div>`);

      if (!redo) {
        u.$('#start', panel).addEventListener('click', (e) => {
          const b = e.target.closest('[data-v]'); if (!b) return; startChoice = b.dataset.v;
          u.$$('#start button', panel).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          u.$('#date-wrap', panel).hidden = startChoice !== 'date';
        });
        u.$('#date', panel).addEventListener('change', (e) => { startDate = e.target.value || u.today(); });
        u.$('#goals', panel).addEventListener('click', (e) => {
          const b = e.target.closest('[data-d]'); if (!b) return; goal = +b.dataset.d;
          u.$$('#goals .chip', panel).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        });
      }
      u.$('#finish', panel).addEventListener('click', () => {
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
    return () => { alive = false; timers.forEach(clearTimeout); if (v3) { v3.destroy(); v3 = null; } };
  }

  B.route('/onboarding', { layout: 'plain', title: 'Welcome', auth: true, cls: 'v-ob', page });
})();
