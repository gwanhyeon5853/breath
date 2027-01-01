/* BREATH — hash router + app shell */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, icon } = u;
  B.tint = '#36D9C6';          // the app's accent light for the 3D scenes and the confetti (turquoise; the about page keeps its green)

  const routes = [];
  B.route = (path, opts) => {
    const keys = [];
    const re = new RegExp('^' + path.replace(/:[a-z]+/gi, (m) => { keys.push(m.slice(1)); return '([^/]+)'; }) + '$');
    routes.push(Object.assign({ path, re, keys }, opts));
  };
  const parse = () => {
    const h = (location.hash || '#/').replace(/^#/, '');
    const [path, qs] = h.split('?');
    return { path: path || '/', query: Object.fromEntries(new URLSearchParams(qs || '')) };
  };
  B.go = (to) => { if (location.hash === to) render(); else location.hash = to; };
  B.refresh = () => render();
  B.resetShell = () => { layout = null; };

  const NAV = [
    { href: '#/dashboard', label: 'Home', icon: 'home', match: /^\/dashboard/ },
    { href: '#/vape', label: 'My Vape', icon: 'vape', match: /^\/vape/ },
    { href: '#/play', label: 'Mini games', icon: 'gamepad', match: /^\/play/ },
    { href: '#/coach', label: 'AI Coach', icon: 'chat', match: /^\/coach/ },
    { href: '#/checkin', label: 'Daily Check-in', icon: 'calendar-check', match: /^\/checkin/ },
    { href: '#/journey', label: 'My Journey', icon: 'mountain', match: /^\/journey/ },
    { href: '#/learn', label: 'Learn & Discover', icon: 'book', match: /^\/learn/ },
    { href: '#/community', label: 'Support', icon: 'users', match: /^\/community/ },
    { href: '#/settings', label: 'Settings & Privacy', icon: 'sliders', match: /^\/settings/ },
  ];

  let cleanup = null, layout = null, mainEl = null;
  const app = () => document.getElementById('app');

  function shell() {
    const usr = B.store.user();
    app().innerHTML = html`
      <div class="shell">
        <aside class="side" aria-label="Primary">
          <a href="#/dashboard" class="side-logo">${u.logo()}</a>
          <a href="#/sos" class="side-sos">${icon('buoy')}<span>Craving SOS</span></a>
          <nav class="side-nav">${NAV.map((n) => html`<a href="${n.href}" data-nav="${n.href}">${icon(n.icon)}<span>${n.label}</span></a>`)}</nav>
          <div class="side-foot">
            ${B.theme.prefs()}
            <div class="side-user"><span class="avatar">${(usr.name || 'F').trim().charAt(0).toUpperCase()}</span><div><div class="side-name">${usr.guest ? 'Guest' : usr.name}</div><div class="xs muted">${usr.guest ? 'Demo session' : 'Signed in'}</div></div></div>
            ${usr.remote ? html`<button type="button" class="tag tag-ok tag-btn" id="demo-info" title="Where is my data?">Saved to your account ${icon('info')}</button>` : html`<button type="button" class="tag tag-demo tag-btn" id="demo-info" title="What does this mean?">Demo mode · stays on this device ${icon('info')}</button>`}
          </div>
        </aside>
        <div class="content">
          <header class="mtop"><a href="#/dashboard">${u.logo()}</a><span class="mtop-r">${B.theme.prefs()}<a href="#/settings" class="icon-btn" aria-label="Settings">${icon('sliders')}</a></span></header>
          <main id="main" tabindex="-1"></main>
        </div>
        <nav class="tabbar" aria-label="Primary">
          <a href="#/dashboard" data-nav="#/dashboard">${icon('home')}<span>Home</span></a>
          <a href="#/coach" data-nav="#/coach">${icon('chat')}<span>Coach</span></a>
          <a href="#/sos" class="tab-sos" aria-label="Craving SOS"><span class="tab-sos-btn">${icon('buoy')}</span><span>SOS</span></a>
          <a href="#/journey" data-nav="#/journey">${icon('mountain')}<span>Journey</span></a>
          <button id="more-btn" data-nav="more">${icon('menu')}<span>More</span></button>
        </nav>
      </div>`.s;
    mainEl = document.getElementById('main');
    document.getElementById('more-btn').addEventListener('click', openMore);
    const di = document.getElementById('demo-info'); if (di) di.addEventListener('click', explainDemo);
  }
  function explainDemo() {
    if (B.store.account()) return u.modal({
      title: 'Where is my data?',
      body: html`<ul class="doc-list">
          <li><b>Saved to your account.</b> Your check-ins, plan and vape character are saved on BREATH’s server a moment after each change, so you can log in from any device and continue.</li>
          <li><b>Coach chats stay on this device.</b> They are never sent to the server.</li>
          <li><b>Only you.</b> We don’t sell your records, use them for advertising or share them with anyone.</li>
          <li><b>No password reset yet.</b> BREATH doesn’t send emails, so please keep your password somewhere safe.</li>
          <li><b>You’re in control.</b> Download or delete everything in Settings. Logging out removes the copy from this device.</li>
        </ul>`,
      actions: [{ label: 'Privacy policy', onClick: () => { B.go('#/privacy'); } }, { label: 'Got it', kind: 'btn-primary' }],
    });
    u.modal({
      title: 'What is demo mode?',
      body: html`<p>BREATH is running as a self-contained demo. That means:</p>
        <ul class="doc-list">
          <li><b>${B.store.remote() ? 'Guest sessions stay here.' : 'No server, no database.'}</b> ${B.store.remote() ? 'As a guest, your check-ins and chats are saved only in this browser, on this device. If you clear your browser data or switch devices, they won’t follow you. Create an account to keep them across devices.' : 'Your account, check-ins and chats are saved only in this browser, on this device. If you clear your browser data or switch devices, they won’t follow you.'}</li>
          <li><b>The coach is not a live AI.</b> It is a set of built-in, rule-based replies that run on your device. That keeps it free, private and available offline — but more limited than a real AI.</li>
          <li><b>Accounts are for the demo.</b> There is no email verification or password reset, so please don’t reuse a password from another site.</li>
          <li><b>Nothing you type is sent anywhere.</b> Not to the developer, and not to any other service.</li>
        </ul>`,
      actions: [{ label: 'Privacy policy', onClick: () => { B.go('#/privacy'); } }, { label: 'Got it', kind: 'btn-primary' }],
    });
  }
  function openMore() {
    const items = ['#/vape', '#/play', '#/checkin', '#/learn', '#/community', '#/settings'].map((h) => NAV.find((n) => n.href === h));
    const m = u.modal({
      title: 'More',
      body: html`<div class="more-list">${items.map((n) => html`<a href="${n.href}" class="more-item" data-close-more>${icon(n.icon)}<span>${n.label}</span>${icon('chevron-right')}</a>`)}<a href="#/privacy" class="more-item" data-close-more>${icon('shield')}<span>Privacy policy</span>${icon('chevron-right')}</a><button class="more-item" id="more-out">${icon('logout')}<span>Log out</span>${icon('chevron-right')}</button></div>`,
    });
    m.el.addEventListener('click', (e) => { if (e.target.closest('[data-close-more]')) m.close(); });
    m.el.querySelector('#more-out').addEventListener('click', async () => { m.close(); await B.store.logout(); B.resetShell(); B.go('#/'); u.toast(B.t('You’ve been logged out.'), { icon: 'logout' }); });
  }
  function markNav(path) {
    u.$$('[data-nav]').forEach((a) => {
      const href = a.getAttribute('data-nav');
      const n = NAV.find((x) => x.href === href);
      const on = n ? n.match.test(path) : false;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const more = document.getElementById('more-btn');
    if (more) more.classList.toggle('active', /^\/(vape|play|checkin|learn|community|settings)/.test(path));
  }

  function render() {
    const { path, query } = parse();
    if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
    document.querySelectorAll('#modal-root .modal-back').forEach((m) => m.remove());
    document.body.style.overflow = '';

    const route = routes.find((r) => r.re.test(path)) || routes.find((r) => r.path === '/404');
    const usr = B.store.user();
    const p = usr ? B.store.p() : null;

    // guards
    if (route.auth && !usr) return B.go('#/login?next=' + encodeURIComponent(location.hash));
    if (usr && route.guestOnly) return B.go(p.onboarded ? '#/dashboard' : '#/onboarding');
    if (usr && route.auth && route.needsOnboarding && !p.onboarded) return B.go('#/onboarding');
    if (usr && route.path === '/onboarding' && p.onboarded && !query.redo) return B.go('#/dashboard');

    const params = {}; const mt = path.match(route.re);
    route.keys.forEach((k, i) => (params[k] = decodeURIComponent(mt[i + 1])));

    let host;
    if (route.layout === 'app') {
      if (layout !== 'app') { shell(); layout = 'app'; }
      host = mainEl;
      markNav(path);
    } else {
      if (layout !== 'plain') { app().innerHTML = '<div id="view"></div>'; layout = 'plain'; }
      host = document.getElementById('view');
    }
    // a fresh container per navigation keeps page listeners from piling up
    const root = document.createElement('div');
    root.className = 'pv page-in' + (route.cls ? ' ' + route.cls : '');
    host.replaceChildren(root);
    document.title = route.title ? B.t(route.title) + ' · BREATH' : B.t('BREATH — Take a breath. Take back control.');
    window.scrollTo(0, 0);
    try {
      cleanup = route.page(root, params, query) || null;
    } catch (e) {
      console.error(e);
      root.innerHTML = `<div class="container-narrow" style="padding:80px 24px"><h2>${B.t('Something went wrong')}</h2><p class="muted">${B.t('Please refresh the page. Your data is safe on this device.')}</p></div>`;
    }
    u.observeReveals(root);
    if (route.layout === 'app') mainEl.focus({ preventScroll: true });
  }

  // global click helpers
  document.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    if (go) { e.preventDefault(); B.go(go.getAttribute('data-go')); return; }
    const skip = e.target.closest('a.skip');                       // "Skip to content": a plain #main link would be read by the hash router as a page
    if (skip) {
      e.preventDefault();
      const t = document.getElementById('main') || document.querySelector('#app h1') || app();
      if (t) { if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); t.focus(); }
      return;
    }
    const sc = e.target.closest('[data-scroll]');
    if (sc) {
      e.preventDefault();
      const el = document.querySelector(sc.getAttribute('data-scroll'));
      if (el) el.scrollIntoView({ behavior: u.reduceMotion() ? 'auto' : 'smooth', block: 'start' });
    }
  });

  B.start = () => {
    window.addEventListener('hashchange', render);
    render();
  };
})();
