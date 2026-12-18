/* BREATH — the first screen: log in / create an account.
 *
 * One plain card in the middle of the page, like a sign-in page. The address with nothing after it (…/breath/) shows it to anyone who is
 * logged out; #/login and #/signup open the same card on the matching tab. (The introduction lives on its own page, about/.)
 * Demo accounts live in this browser; with config apiBase they live on BREATH's server.
 */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, icon } = u;
  const ABOUT = location.protocol === 'file:' ? 'about/index.html' : 'about/';

  /* the eye: shows or hides the password (the icon swaps); a note appears while Caps Lock is on */
  function eyeToggle(root) {
    const btn = u.$('#pw-toggle', root), inp = u.$('#pw', root), caps = u.$('#caps', root);
    btn.addEventListener('click', () => {
      const show = inp.type === 'password'; inp.type = show ? 'text' : 'password';
      btn.classList.toggle('on', show); btn.setAttribute('aria-pressed', String(show));
      btn.setAttribute('aria-label', B.t(show ? 'Hide password' : 'Show password'));
    });
    const capsCheck = (e) => { if (caps && e.getModifierState) caps.hidden = !e.getModifierState('CapsLock'); };
    inp.addEventListener('keydown', capsCheck); inp.addEventListener('keyup', capsCheck);
    inp.addEventListener('blur', () => { if (caps) caps.hidden = true; });
  }
  const pwField = (auto, hint) => html`
    <div class="field"><label for="pw">Password</label>
      <div class="pw-wrap"><input class="input" id="pw" type="password" autocomplete="${auto}" enterkeyhint="go" autocapitalize="none" autocorrect="off" spellcheck="false" required minlength="8" placeholder="${hint}"><button type="button" id="pw-toggle" class="pw-toggle" aria-label="Show password" aria-pressed="false"><span class="pw-i pw-show">${icon('eye')}</span><span class="pw-i pw-hide">${icon('eye-off')}</span></button></div>
      <span class="hint au-caps" id="caps" hidden>Caps Lock is on.</span>
    </div>`;
  const emailField = () => html`<div class="field"><label for="email">Email</label><input class="input" id="email" type="email" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="email" required placeholder="you@example.com"></div>`;

  const loginForm = () => html`
    <form id="f" class="au-form" novalidate>
      ${emailField()}
      ${pwField('current-password', 'Your password')}
      <p class="error-text" id="err" role="alert" hidden></p>
      <button class="btn btn-primary btn-lg btn-block au-go" id="go" type="submit">Log in</button>
    </form>
    <p class="au-fine">${B.store.remote() ? 'There’s no password reset yet, so please keep your password somewhere safe.' : 'Demo accounts are stored in this browser only, so there’s no password reset.'}</p>`;

  const signupForm = () => html`
    <form id="f" class="au-form" novalidate>
      <div class="field"><label for="name">Name or nickname</label><input class="input" id="name" autocomplete="nickname" required placeholder="What should we call you?"><span class="hint">A nickname is perfectly fine — no real name needed.</span></div>
      ${emailField()}
      ${pwField('new-password', 'At least 8 characters')}
      <div class="field"><span class="label" id="age-l">Age group</span>
        <div class="seg au-seg3" role="radiogroup" aria-labelledby="age-l" id="age">
          <button type="button" role="radio" data-v="under14" aria-pressed="false">Under 14</button>
          <button type="button" role="radio" data-v="under18" aria-pressed="false">Ages 14–17</button>
          <button type="button" role="radio" data-v="18plus" aria-pressed="false">Ages 18+</button>
        </div>
        <span class="hint">BREATH is for ages 14 and older for now. We never ask for your birth date.</span>
        <span class="hint hint-teen" id="teen-hint" hidden>${B.th('Nickname only, please. Nothing here is shared with school, friends or family. The {link} has tips for starting quietly.', { link: html`<a class="link" href="#/teens">${B.t('teen guide')}</a>` })}</span>
        <div class="age-block" id="age-block" role="alert" hidden>${icon('info')}<div><b>BREATH is for ages 14 and older for now.</b> We can’t create an account for you yet. If you’d like to talk to someone, the youth line 1388 is free, any time — or ask a parent or a school nurse.</div></div>
      </div>
      <label class="check"><input type="checkbox" id="consent"><span>${B.th('I’ve read and agree to the {link}. My AI chats and mood records are never used for advertising.', { link: html`<a class="link" href="#/privacy" target="_blank">${B.t('Privacy Policy')}</a>` })}</span></label>
      ${B.store.remote() ? html`<label class="check"><input type="checkbox" id="consent2"><span>I agree that BREATH saves the health-related information I enter (check-ins, mood, cravings, vaping habits) on its server, so I can use it on my other devices. I can withdraw this at any time by deleting my account.</span></label>` : ''}
      <p class="error-text" id="err" role="alert" hidden></p>
      <button class="btn btn-primary btn-lg btn-block au-go" id="go" type="submit">Create account</button>
    </form>
    <p class="au-fine">${icon('lock')} ${B.store.remote() ? 'Your account is saved securely, so you can log in from any device.' : 'Your records stay on your device in this demo.'}</p>`;

  function page(root, _p, query, mode) {
    root.innerHTML = html`
    <div class="au">
      <div class="au-top">${B.i18n.switcher()}</div>
      <main class="au-main" id="main">
        <div class="au-card">
          <div class="au-brand">
            <span class="au-mark" aria-hidden="true"><img src="img/brand/favicon.svg" alt="" width="56" height="56"></span>
            <b>BREATH<i>.</i></b>
            <p class="au-tag">A companion for quitting vaping</p>
          </div>
          <div class="seg au-tabs" role="tablist" aria-label="Log in or create an account">
            <button type="button" role="tab" id="tab-login" aria-controls="au-body" data-m="login">Log in</button>
            <button type="button" role="tab" id="tab-signup" aria-controls="au-body" data-m="signup">Create account</button>
          </div>
          <div class="au-body" id="au-body" role="tabpanel"></div>
          <div class="auth-or"><span>or</span></div>
          <button class="btn btn-outline btn-block" id="guest" type="button">Explore the demo without an account</button>
        </div>
        <p class="au-age"><b>14+</b><span>BREATH is for ages 14 and older for now.</span></p>
        <nav class="au-links" aria-label="BREATH">
          <a href="${ABOUT}">About BREATH</a>
          <a href="#/privacy">Privacy</a>
          <a href="#/teens">Teen guide</a>
          <button type="button" id="credits">Credits &amp; contact</button>
        </nav>
      </main>
    </div>`.s;

    const body = u.$('#au-body', root), tabs = u.$$('.au-tabs [data-m]', root);
    const qs = (location.hash.split('?')[1] || '') ? '?' + location.hash.split('?')[1] : '';
    const fineBrowser = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;     // a keyboard is at hand: put the cursor in the first field (on a phone that would cover the card with the keyboard)
    let cur = '';

    function show(m, keepEmail, focus) {
      const email = keepEmail && u.$('#email', body) ? u.$('#email', body).value : '';
      cur = m;
      tabs.forEach((t) => { const on = t.dataset.m === m; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
      body.setAttribute('aria-labelledby', 'tab-' + m);
      body.innerHTML = (m === 'signup' ? signupForm() : loginForm()).s;
      if (email) u.$('#email', body).value = email;
      eyeToggle(body);
      (m === 'signup' ? wireSignup : wireLogin)(body, query);
      document.title = B.t(m === 'signup' ? 'Sign up' : 'Log in') + ' · BREATH';
      if (focus && fineBrowser) { const first = u.$(m === 'signup' ? '#name' : '#email', body); if (first) first.focus({ preventScroll: true }); }
    }
    tabs.forEach((t) => {
      t.addEventListener('click', () => { if (t.dataset.m === cur) return; show(t.dataset.m, true, true); try { history.replaceState(null, '', location.pathname + location.search + '#/' + t.dataset.m + qs); } catch (e) { /* file:// in some browsers */ } });
      t.addEventListener('keydown', (e) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); const o = tabs.find((x) => x !== t); o.click(); o.focus(); });
    });

    u.$('#guest', root).addEventListener('click', () => { B.store.guest(); B.go('#/onboarding'); });
    u.$('#credits', root).addEventListener('click', () => {
      u.modal({
        title: 'Credits & contact',
        body: html`${B.ui.credits()}
          <p class="small" style="margin:22px 0 4px"><b>Feedback, requests or questions?</b></p>
          <p class="muted small" style="margin:0">Tell me what helped, what didn’t, or what you wish BREATH could do. I read every message.</p>
          ${B.ui.contactLinks()}
          <p class="xs muted" style="margin:0">Please don’t put health details or personal information in an email. This is not an emergency line — if you are in crisis, call 1388 (youth) or 119.</p>`,
        actions: [{ label: 'Close', kind: 'btn-primary' }],
      });
    });
    /* the logo tile leans a little toward the mouse (computers only; nothing moves with reduced motion) */
    const mark = u.$('.au-mark', root), calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (mark && fineBrowser && !calm) {
      let raf = 0, tx = 0, ty = 0;
      root.addEventListener('pointermove', (e) => {
        const r = mark.getBoundingClientRect(); if (!r.width) return;
        tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 420)); ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 420));
        if (!raf) raf = requestAnimationFrame(() => { raf = 0; mark.style.setProperty('--ry', (tx * 18).toFixed(1) + 'deg'); mark.style.setProperty('--rx', (-ty * 14).toFixed(1) + 'deg'); });
      });
      root.addEventListener('pointerleave', () => { mark.style.setProperty('--ry', '0deg'); mark.style.setProperty('--rx', '0deg'); });
    }
    show(mode, false, true);
  }

  /* a wrong entry: the message comes into view and the card gives a small shake */
  const showErr = (err) => {
    const card = err.closest('.au-card');
    if (card) { card.classList.remove('au-shake'); void card.offsetWidth; card.classList.add('au-shake'); setTimeout(() => card.classList.remove('au-shake'), 500); }
    try { err.scrollIntoView({ block: 'center', behavior: B.u.reduceMotion && B.u.reduceMotion() ? 'auto' : 'smooth' }); } catch (e) { /* old browser */ }
  };
  /* it worked: the button turns into a check for a moment, then the next screen opens */
  const done = (btn, label, go) => {
    btn.classList.add('au-ok'); btn.innerHTML = icon('check') + '<span>' + u.esc(B.t(label)) + '</span>';
    setTimeout(go, B.u.reduceMotion && B.u.reduceMotion() ? 0 : 520);
  };

  function wireSignup(root) {
    let age = '';
    const goBtn = u.$('#go', root), err = u.$('#err', root);
    u.$('#age', root).addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]'); if (!b) return; age = b.dataset.v;
      u.$$('#age button', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      u.$('#teen-hint', root).hidden = age !== 'under18';
      u.$('#age-block', root).hidden = age !== 'under14';
      goBtn.disabled = age === 'under14';
      if (age) { err.hidden = true; }
    });
    u.$('#f', root).addEventListener('submit', async (e) => {
      e.preventDefault(); err.hidden = true;
      const fields = { name: u.$('#name', root).value, email: u.$('#email', root).value, password: u.$('#pw', root).value, ageGroup: age };
      const fail = (m) => { err.textContent = m; err.hidden = false; showErr(err); };
      try { B.store.validateSignup(fields); } catch (ex) { fail(ex.message); return; }
      if (!u.$('#consent', root).checked) { fail('Please agree to the Privacy Policy to continue.'); return; }
      const c2 = u.$('#consent2', root);
      if (c2 && !c2.checked) { fail('Please agree to both consents to continue.'); return; }
      goBtn.disabled = true;
      try {
        await B.store.signup(Object.assign({}, fields, { consent: { privacy: true, health: c2 ? c2.checked : false } }));
        done(goBtn, 'Account created', () => B.go('#/onboarding'));
      } catch (ex) { err.textContent = ex.message; err.hidden = false; goBtn.disabled = false; showErr(err); }
    });
  }

  function wireLogin(root, query) {
    const err = u.$('#err', root);
    u.$('#f', root).addEventListener('submit', async (e) => {
      e.preventDefault(); err.hidden = true;
      const btn = u.$('#go', root); btn.disabled = true;
      try {
        await B.store.login(u.$('#email', root).value, u.$('#pw', root).value);
        const next = query.next && /^#\//.test(query.next) ? query.next : '#/dashboard';
        done(btn, 'Logged in', () => B.go(B.store.p().onboarded ? next : '#/onboarding'));
      } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; showErr(err); }
    });
  }

  /* "#/" is the front door: the login card. Someone who is already logged in is sent on to their dashboard (guestOnly). */
  B.route('/', { layout: 'plain', title: '', cls: 'v-auth', guestOnly: true, page: (root, p, q) => page(root, p, q, 'login') });
  B.route('/login', { layout: 'plain', title: 'Log in', cls: 'v-auth', guestOnly: true, page: (root, p, q) => page(root, p, q, 'login') });
  B.route('/signup', { layout: 'plain', title: 'Sign up', cls: 'v-auth', guestOnly: true, page: (root, p, q) => page(root, p, q, 'signup') });
  // deep link used by the intro page ("Try BREATH"): start a demo session right away, no sign-up
  B.route('/try', { layout: 'plain', title: '', page: () => { if (!B.store.user()) B.store.guest(); B.go('#/dashboard'); } });
})();
