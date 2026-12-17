/* BREATH — Sign up / Log in (demo accounts live in this browser; with config apiBase they live on BREATH's server) */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, icon } = u;

  const aside = (title, text) => html`
    <aside class="auth-aside on-dark" aria-hidden="true">
      <div class="hero-bg"></div>
      <a href="#/" class="auth-logo">${u.logo()}</a>
      <div class="auth-aside-copy">
        <h2>${title}</h2>
        <p>${text}</p>
      </div>
      <div class="auth-aside-foot">${icon('lock')} ${B.store.remote() ? 'Your account is saved securely, so you can log in from any device.' : 'Your records stay on your device in this demo.'}</div>
    </aside>`;

  function eyeToggle(root) {
    const btn = u.$('#pw-toggle', root), inp = u.$('#pw', root);
    btn.addEventListener('click', () => {
      const show = inp.type === 'password'; inp.type = show ? 'text' : 'password';
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); btn.firstElementChild.style.opacity = show ? 1 : .6;
    });
  }
  const pwField = (auto) => html`
    <div class="field"><label for="pw">Password</label>
      <div class="pw-wrap"><input class="input" id="pw" type="password" autocomplete="${auto}" enterkeyhint="go" autocapitalize="none" autocorrect="off" spellcheck="false" required minlength="8" placeholder="At least 8 characters"><button type="button" id="pw-toggle" class="pw-toggle" aria-label="Show password">${icon('eye')}</button></div>
    </div>`;

  function guestBtn(root) {
    u.$('#guest', root).addEventListener('click', () => { B.store.guest(); B.go('#/onboarding'); });
  }

  function signup(root) {
    root.innerHTML = html`
    <div class="auth">
      ${aside('Start with one small decision.', 'A few gentle questions, a plan built around you, and support whenever you want it.')}
      <main class="auth-main">
        <a href="#/" class="auth-back">${icon('arrow-left')} Back</a>
        ${B.i18n.switcher()}
        <div class="auth-box">
          <a href="#/" class="auth-mlogo">${u.logo()}</a>
          <h1>Create your account</h1>
          <p class="muted">Free to use. We only ask for what we need.</p>
          <form id="f" class="auth-form" novalidate>
            <div class="field"><label for="name">Name or nickname</label><input class="input" id="name" autocomplete="nickname" required placeholder="What should we call you?"><span class="hint">A nickname is perfectly fine — no real name needed.</span></div>
            <div class="field"><label for="email">Email</label><input class="input" id="email" type="email" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="email" required placeholder="you@example.com"></div>
            ${pwField('new-password')}
            <div class="field"><span class="label" id="age-l">Age group</span>
              <div class="seg seg-full" role="radiogroup" aria-labelledby="age-l" id="age">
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
            <button class="btn btn-primary btn-lg btn-block" id="go" type="submit">Create account ${icon('arrow-right')}</button>
          </form>
          <div class="auth-or"><span>or</span></div>
          <button class="btn btn-outline btn-block" id="guest">${icon('sparkles')} Explore the demo without an account</button>
          <p class="auth-alt muted small">Already have an account? <a class="link" href="#/login">Log in</a></p>
          <p class="auth-keep xs muted">${icon('lock')} ${B.store.remote() ? 'Your account is saved securely, so you can log in from any device.' : 'Your records stay on your device in this demo.'}</p>
        </div>
      </main>
    </div>`.s;
    eyeToggle(root); guestBtn(root);
    let age = '';
    const goBtn = u.$('#go', root);
    u.$('#age', root).addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]'); if (!b) return; age = b.dataset.v;
      u.$$('#age button', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      u.$('#teen-hint', root).hidden = age !== 'under18';
      u.$('#age-block', root).hidden = age !== 'under14';
      goBtn.disabled = age === 'under14';
      if (age) { err.hidden = true; }
    });
    const err = u.$('#err', root);
    const showErr = () => { try { err.scrollIntoView({ block: 'center', behavior: B.u.reduceMotion && B.u.reduceMotion() ? 'auto' : 'smooth' }); } catch (e) { /* old browser */ } };
    u.$('#f', root).addEventListener('submit', async (e) => {
      e.preventDefault(); err.hidden = true;
      const fields = { name: u.$('#name', root).value, email: u.$('#email', root).value, password: u.$('#pw', root).value, ageGroup: age };
      const fail = (m) => { err.textContent = m; err.hidden = false; showErr(); };
      try { B.store.validateSignup(fields); } catch (ex) { fail(ex.message); return; }
      if (!u.$('#consent', root).checked) { fail('Please agree to the Privacy Policy to continue.'); return; }
      const c2 = u.$('#consent2', root);
      if (c2 && !c2.checked) { fail('Please agree to both consents to continue.'); return; }
      goBtn.disabled = true;
      try {
        await B.store.signup(Object.assign({}, fields, { consent: { privacy: true, health: c2 ? c2.checked : false } }));
        B.go('#/onboarding');
      } catch (ex) { err.textContent = ex.message; err.hidden = false; goBtn.disabled = false; showErr(); }
    });
  }

  function login(root, _p, query) {
    root.innerHTML = html`
    <div class="auth">
      ${aside('Welcome back.', 'Every small step matters. Pick up exactly where you left off.')}
      <main class="auth-main">
        <a href="#/" class="auth-back">${icon('arrow-left')} Back</a>
        ${B.i18n.switcher()}
        <div class="auth-box">
          <a href="#/" class="auth-mlogo">${u.logo()}</a>
          <h1>Log in</h1>
          <p class="muted">Good to see you again.</p>
          <form id="f" class="auth-form" novalidate>
            <div class="field"><label for="email">Email</label><input class="input" id="email" type="email" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="email" required placeholder="you@example.com"></div>
            ${pwField('current-password')}
            <p class="error-text" id="err" role="alert" hidden></p>
            <button class="btn btn-primary btn-lg btn-block" id="go" type="submit">Log in ${icon('arrow-right')}</button>
          </form>
          <div class="auth-or"><span>or</span></div>
          <button class="btn btn-outline btn-block" id="guest">${icon('sparkles')} Explore the demo without an account</button>
          <p class="auth-alt muted small">New to BREATH? <a class="link" href="#/signup">Create an account</a></p>
          <p class="xs muted center" style="margin-top:14px">${B.store.remote() ? 'There’s no password reset yet, so please keep your password somewhere safe.' : 'Demo accounts are stored in this browser only, so there’s no password reset.'}</p>
          <p class="xs muted center age-note">BREATH is for ages 14 and older for now.</p>
        </div>
      </main>
    </div>`.s;
    eyeToggle(root); guestBtn(root);
    const err = u.$('#err', root);
    u.$('#f', root).addEventListener('submit', async (e) => {
      e.preventDefault(); err.hidden = true;
      const btn = u.$('#go', root); btn.disabled = true;
      try {
        await B.store.login(u.$('#email', root).value, u.$('#pw', root).value);
        const next = query.next && /^#\//.test(query.next) ? query.next : '#/dashboard';
        B.go(B.store.p().onboarded ? next : '#/onboarding');
      } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; try { err.scrollIntoView({ block: 'center' }); } catch (e2) { /* old browser */ } }
    });
  }

  B.route('/signup', { layout: 'plain', title: 'Sign up', guestOnly: true, page: signup });
  B.route('/login', { layout: 'plain', title: 'Log in', guestOnly: true, page: login });
})();
