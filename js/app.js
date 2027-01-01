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
  let menuOpen = false, menuOpener = null, tabLens = null, lastPlace = '';
  const app = () => document.getElementById('app');
  const swap = (a, b) => u.raw(B.fx.swapIcons(a, b));

  /* the frame of every logged-in page: one top bar (menu, logo, display toggles, settings), the frosted glass menu that slides over the page,
     and on phones the floating tab bar. The menu opens from ≡ in the top bar (computers) or More in the tab bar (phones); both turn into ×. */
  function shell() {
    const usr = B.store.user();
    menuOpen = false;
    app().innerHTML = html`
      <div class="shell">
        <div class="content">
          <header class="mtop top">
            <div class="top-l">
              <button type="button" class="icon-btn top-menu swap" id="menu-btn" aria-expanded="false" aria-controls="gmenu" aria-label="Menu">${swap(icon('menu'), icon('x'))}</button>
              <a href="#/dashboard" class="top-logo">${u.logo()}</a>
            </div>
            <div class="top-r">
              <div class="srch" id="srch"></div>
              <a href="#/sos" class="top-sos">${icon('buoy')}<span>Craving SOS</span></a>
              ${B.theme.prefs()}
              <a href="#/settings" class="icon-btn top-set swap" id="set-btn" aria-label="Settings">${swap(icon('sliders'), icon('x'))}</a>
            </div>
          </header>
          <main id="main" tabindex="-1"></main>
        </div>
        <div class="gm-scrim" id="gm-scrim" aria-hidden="true"></div>
        <nav class="gmenu" id="gmenu" aria-label="Menu" inert>
          <a href="#/sos" class="gm-sos" data-gm>${icon('buoy')}<span>Craving SOS</span></a>
          <div class="gm-nav">${NAV.map((n, i) => html`<a href="${n.href}" data-nav="${n.href}" data-gm style="--i:${i}">${icon(n.icon)}<span>${n.label}</span></a>`)}</div>
          <div class="gm-foot">
            <div class="side-user"><span class="avatar">${(usr.name || 'F').trim().charAt(0).toUpperCase()}</span><div><div class="side-name">${usr.guest ? 'Guest' : usr.name}</div><div class="xs muted">${usr.guest ? 'Demo session' : 'Signed in'}</div></div></div>
            ${usr.remote ? html`<button type="button" class="tag tag-ok tag-btn" id="demo-info" title="Where is my data?">Saved to your account ${icon('info')}</button>` : html`<button type="button" class="tag tag-demo tag-btn" id="demo-info" title="What does this mean?">Demo mode · stays on this device ${icon('info')}</button>`}
            <div class="gm-links"><a href="#/privacy" data-gm>${icon('shield')}<span>Privacy policy</span></a><button type="button" id="gm-out">${icon('logout')}<span>Log out</span></button></div>
          </div>
        </nav>
        <nav class="tabbar" aria-label="Primary">
          <a href="#/dashboard" data-nav="#/dashboard">${icon('home')}<span>Home</span></a>
          <a href="#/coach" data-nav="#/coach">${icon('chat')}<span>Coach</span></a>
          <a href="#/sos" class="tab-sos" aria-label="Craving SOS"><span class="tab-sos-btn">${icon('buoy')}</span><span>SOS</span></a>
          <a href="#/journey" data-nav="#/journey">${icon('mountain')}<span>Journey</span></a>
          <button type="button" id="more-btn" class="swap" data-nav="more" aria-expanded="false" aria-controls="gmenu">${swap(icon('menu'), icon('x'))}<span>More</span></button>
        </nav>
      </div>`.s;
    mainEl = document.getElementById('main');
    const gm = document.getElementById('gmenu');
    document.getElementById('menu-btn').addEventListener('click', (e) => menu(!menuOpen, e.currentTarget));
    document.getElementById('more-btn').addEventListener('click', (e) => menu(!menuOpen, e.currentTarget));
    document.getElementById('gm-scrim').addEventListener('click', () => menu(false));
    gm.addEventListener('click', (e) => { if (e.target.closest('[data-gm]')) menu(false, null, true); });
    document.getElementById('gm-out').addEventListener('click', async () => { menu(false, null, true); await B.store.logout(); B.resetShell(); B.go('#/'); u.toast(B.t('You’ve been logged out.'), { icon: 'logout' }); });
    const di = document.getElementById('demo-info'); if (di) di.addEventListener('click', () => { menu(false, null, true); explainDemo(); });
    /* settings ↔ ×: on the settings page the same button closes it and goes back to the page before */
    document.getElementById('set-btn').addEventListener('click', (e) => {
      if (!/^#\/settings/.test(location.hash)) return;
      e.preventDefault(); B.go(lastPlace || '#/dashboard');
    });
    const tb = u.$('.tabbar');
    tabLens = B.fx.lens(tb, { kind: 'tab', active: () => (menuOpen ? document.getElementById('more-btn') : tb.querySelector(':scope > .active')) });
    if (B.search && B.search.mount) B.search.mount(document.getElementById('srch'));
  }
  function onMenuKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); menu(false); return; }
    if (e.key !== 'Tab') return;
    const gm = document.getElementById('gmenu'), opener = menuOpener;
    const f = u.$$('a, button', gm).filter((x) => x.offsetParent !== null); if (!f.length) return;
    // Tab stays between the menu and the button that opened it
    const ring = opener ? [opener].concat(f) : f, i = ring.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault(); ring[(i + (e.shiftKey ? ring.length - 1 : 1)) % ring.length].focus();
  }
  function menu(open, opener, quiet) {
    const gm = document.getElementById('gmenu'); if (!gm || open === menuOpen) return;
    menuOpen = open;
    gm.parentElement.classList.toggle('gm-open', open);
    if (open) gm.removeAttribute('inert'); else gm.setAttribute('inert', '');
    ['menu-btn', 'more-btn'].forEach((id) => {
      const b = document.getElementById(id); if (!b) return;
      b.classList.toggle('on', open); b.setAttribute('aria-expanded', String(open));
    });
    const mb = document.getElementById('menu-btn'); if (mb) mb.setAttribute('aria-label', B.t(open ? 'Close menu' : 'Menu'));
    if (open) {
      menuOpener = opener || document.activeElement;
      document.addEventListener('keydown', onMenuKey);
      const keyboard = opener && opener.matches && opener.matches(':focus-visible');
      if (keyboard) setTimeout(() => { const f = gm.querySelector('.gm-nav a.active') || gm.querySelector('a'); if (f) f.focus({ preventScroll: true }); }, 80);
    } else {
      document.removeEventListener('keydown', onMenuKey);
      if (!quiet && menuOpener && menuOpener.focus && (gm.contains(document.activeElement) || document.activeElement === document.body)) menuOpener.focus({ preventScroll: true });
      menuOpener = null;
    }
    if (tabLens) tabLens.sync();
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
    // settings ↔ ×
    const sb = document.getElementById('set-btn'), onSet = /^\/settings/.test(path);
    if (sb) { sb.classList.toggle('on', onSet); sb.setAttribute('aria-label', B.t(onSet ? 'Close settings' : 'Settings')); }
    if (tabLens) tabLens.sync();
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
      menu(false, null, true);
      if (!/^\/settings/.test(path)) lastPlace = location.hash;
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
