/* BREATH — Privacy policy (plain-language DRAFT; needs legal review before public launch) */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, icon } = u;

  function page(root) {
    root.innerHTML = html`
    <div class="doc">
      <header class="doc-top"><a href="#/" class="doc-logo">${u.logo()}</a><span class="tp-top-r">${B.i18n.switcher()}<a class="btn btn-ghost btn-sm" href="${B.store.user() ? '#/settings' : '#/'}">${icon('arrow-left')} Back</a></span></header>
      <main class="doc-main">
        <span class="tag tag-demo">Draft — to be reviewed by legal counsel before public launch</span>
        <h1>Privacy policy</h1>
        <p class="lead muted">The short version: BREATH collects as little as possible, keeps it private, and never uses your chats or mood records for advertising.</p>

        <h2>In plain words</h2>
        <ul class="doc-list">
          <li>We only keep what you choose to enter.</li>
          <li>We never ask for your birth date, school, address, phone number or precise location.</li>
          <li>${B.th('Your AI conversations, check-ins and mood records are {never} used for advertising or sold.', { never: html`<b>${B.t('never')}</b>` })}</li>
          <li>You can download or delete your data at any time in Settings.</li>
          <li>Nothing you record is ever shown publicly. The community is closed until safety tools are ready.</li>
        </ul>

        <h2>What we collect</h2>
        <p>Only what you enter: a nickname, an email address (to log in), an optional age group, your onboarding answers, daily check-ins, checklist ticks, SOS sessions, coach conversations, the look and name you give your vape character, and personal notes such as reasons for quitting.</p>
        <p>${B.th('We do {not} collect contacts, location, advertising identifiers or anything from your device that you haven’t typed in.', { not: html`<b>${B.t('not')}</b>` })}</p>

        <h2>Where it’s stored</h2>
        <p>${B.th('{who} stores everything in your browser’s local storage, on your device. Nothing is sent to a server. Clearing your browser data removes it.', { who: html`<b>${B.t('This demo version')}</b>` })}</p>
        <p>${B.th('{who} would store data in an encrypted database with strict per-user access rules, hashed passwords and encrypted connections. This policy will be updated to describe the exact setup before launch.', { who: html`<b>${B.t('A production version')}</b>` })}</p>

        <h2>AI conversations</h2>
        <p>In demo mode the coach runs on your device. If an AI service is connected, your messages — and, only if you allow personalisation, a small amount of context such as your triggers and day count — are sent to that service through our own server so the API key is never exposed in your browser. They’re used to answer you, not for advertising.</p>
        <p>The coach is not a doctor or counselor. It doesn’t diagnose, recommend medication or replace professional care. If you mention thoughts of self-harm, it will point you to people who can help.</p>

        <h2>Your choices</h2>
        <ul class="doc-list">
          <li>${B.th('{verb} a copy of your data (Settings → Privacy & data).', { verb: html`<b>${B.t('Download')}</b>` })}</li>
          <li>${B.th('{verb} your conversations, your journey data, or your whole account.', { verb: html`<b>${B.t('Delete')}</b>` })}</li>
          <li>${B.th('{verb} personalisation of the coach at any time.', { verb: html`<b>${B.t('Turn off')}</b>` })}</li>
          <li>${B.th('{verb} any onboarding question.', { verb: html`<b>${B.t('Skip')}</b>` })}</li>
        </ul>

        <h2>Young people</h2>
        <p>We add extra care for people under 18: gentle guidance to involve a trusted adult or health professional, no public community, and a strict minimum of personal information.</p>
        <p>${B.th('If you’re under 18 and not sure how to ask for help, the {link} explains how to start privately and what to say.', { link: html`<a class="link" href="#/teens">${B.t('teen guide')}</a>` })}</p>

        <h2>Support and safety</h2>
        <p>If you need a person: 금연상담전화 1544-9030 · nosmokeguide.go.kr · 청소년상담전화 1388 · 자살예방상담전화 109 · emergencies 119 / 112.</p>

        <h2>Links to other sites</h2>
        <p>Some articles and the “Watch, read and check” list link to other websites (health agencies, news outlets, videos). They open in a new tab and are not part of BREATH: we don’t embed their players, copy their content or share anything about you with them, and each site has its own privacy practices. Pages can move or change after we last checked.</p>

        <h2>Contact</h2>
        <p>${B.th('Questions, privacy requests, feedback or ideas — email {mail}. Your email app sends it from your own account, so the message and your address reach the developer’s inbox; that is separate from the data in this app. Please don’t include health details or other personal information.', { mail: html`<a class="link" href="mailto:${B.cfg.contactEmail}">${B.cfg.contactEmail}</a>` })}</p>
        ${B.ui.contactLinks()}
        ${B.ui.credits()}
      </main>
    </div>`.s;
  }
  B.route('/privacy', { layout: 'plain', title: 'Privacy policy', cls: 'v-doc', page });
  B.route('/404', { layout: 'plain', title: 'Not found', page: (root) => { root.innerHTML = html`<div class="doc"><main class="doc-main center" style="padding-top:20vh"><h1>This page took a breath.</h1><p class="muted">We couldn’t find what you were looking for.</p><a class="btn btn-primary" href="#/">Back home</a></main></div>`.s; } });
})();
