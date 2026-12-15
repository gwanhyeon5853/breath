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
          <li>BREATH is for ages 14 and older for now.</li>
          <li>You can download or delete your data at any time in Settings.</li>
          <li>Nothing you record is ever shown publicly. The community is closed until safety tools are ready.</li>
        </ul>

        <h2>What we collect</h2>
        <p>Only what you enter: a nickname, an email address (to log in), ${B.store.remote() ? 'your age group (14–17 or 18+)' : 'an optional age group'}, your onboarding answers, daily check-ins, checklist ticks, SOS sessions, ${B.store.remote() ? '' : 'coach conversations, '}the look and name you give your vape character, and personal notes such as reasons for quitting.</p>
        <p>${B.th('We do {not} collect contacts, location, advertising identifiers or anything from your device that you haven’t typed in.', { not: html`<b>${B.t('not')}</b>` })}</p>

        <h2>Where it’s stored</h2>
        ${B.store.remote() ? html`
        <p>${B.th('{who} are saved on BREATH’s own server, and also kept in this browser so the app feels instant. Logging out removes the copy from this device.', { who: html`<b>${B.t('If you create an account, your records')}</b>` })}</p>
        <p>${B.th('{who} everything stays in this browser on your device and nothing is sent anywhere. Clearing your browser data removes it.', { who: html`<b>${B.t('If you only explore as a guest,')}</b>` })}</p>
        <p>Your conversations with the coach are never saved on the server — they stay on your device.</p>` : html`
        <p>${B.th('{who} stores everything in your browser’s local storage, on your device. Nothing is sent to a server. Clearing your browser data removes it.', { who: html`<b>${B.t('This demo version')}</b>` })}</p>
        <p>${B.th('{who} would store data in an encrypted database with strict per-user access rules, hashed passwords and encrypted connections. This policy will be updated to describe the exact setup before launch.', { who: html`<b>${B.t('A production version')}</b>` })}</p>`}

        ${B.store.remote() ? html`
        <h2>If you create an account</h2>
        <ul class="doc-list">
          <li>${B.th('{h} your nickname, your email, a scrambled one-way version of your password (we can’t read your password), your age group, the time you agreed, and the records you enter — onboarding answers, check-ins, mood, urges, your plan and your vape character.', { h: html`<b>${B.t('What we keep:')}</b>` })}</li>
          <li>${B.th('{h} so you can log in and continue on any device. Nothing else.', { h: html`<b>${B.t('Why:')}</b>` })}</li>
          <li>${B.th('{h} Mood, urges and vaping habits can count as sensitive health information. We save them only because you agree to it separately when you sign up. You can withdraw that agreement at any time by deleting your account.', { h: html`<b>${B.t('Health-related information.')}</b>` })}</li>
          <li>${B.th('{h} Only you can see your records in the app. We don’t sell them, use them for advertising or analytics, or share them with anyone. Whoever runs the server (the developer) can technically reach the database for maintenance.', { h: html`<b>${B.t('Who can see it.')}</b>` })}</li>
          <li>${B.th('{h} Until you delete your account. Deleting it (Settings → Delete my account and all data) removes it from the server right away. Backup copies disappear within 14 days.', { h: html`<b>${B.t('How long we keep it.')}</b>` })}</li>
          <li>${B.th('{h} There is no password reset yet, because we don’t send emails. Please keep your password somewhere safe.', { h: html`<b>${B.t('No password reset.')}</b>` })}</li>
          ${B.cfg.serverRegion ? html`<li>${B.th('Where the server is: {where}.', { where: B.cfg.serverRegion })}</li>` : ''}
        </ul>` : ''}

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
        <p><b>BREATH is for ages 14 and older for now.</b> We don’t yet have a way to ask a parent or guardian for permission, so we can’t create accounts for anyone under 14. If you’re younger, a parent, a school nurse or the youth line 1388 can help.</p>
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
