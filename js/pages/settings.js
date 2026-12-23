/* BREATH — Settings & Privacy */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, icon } = u;
  const C = () => B.content;

  const STORED_ACCT = [
    ['Account', 'Nickname, email (to log in) and age group — saved on BREATH’s server'],
    ['Your answers', 'Onboarding answers and your plan — saved to your account'],
    ['Journey', 'Start date, goal, fresh starts, optional weekly spend — saved to your account'],
    ['Records', 'Daily check-ins and SOS sessions — saved to your account'],
    ['Conversations', 'Your chat with the coach — stays on this device only'],
    ['Personal notes', 'Reasons, letter to future self, saved articles — saved to your account'],
  ];
  const STORED = [
    ['Account', 'Nickname, email (to log in), optional age group'],
    ['Your answers', 'Onboarding answers and your plan'],
    ['Journey', 'Start date, goal, fresh starts, optional weekly spend'],
    ['Records', 'Daily check-ins and SOS sessions'],
    ['Conversations', 'Your chat with the coach'],
    ['Personal notes', 'Reasons, letter to future self, saved articles'],
  ];

  function page(root) {
    const p = B.store.p(); const usr = B.store.user();
    const seg = B.ui.seg(root, 'settings', [['me', 'Profile'], ['alerts', 'Reminders & coach'], ['data', 'Privacy & data']]);     // phones: three short screens
    const acct = !!usr.remote;                       // a server account (not a guest or a browser-only demo account)
    const view = () => {
      const q = B.plan.QUESTIONS;
      const lab = (qi, id) => (q[qi].options.find((o) => o.id === id) || { label: '—' }).label;
      const connected = B.coach.connected();
      root.innerHTML = html`
      <div class="wrap wrap-narrow-lg">
        ${B.ui.header('Settings & Privacy', 'You’re in control of your data.')}
        ${seg.bar()}

        <section class="card set rise" data-seg="me" style="--d:1"><h2>${icon('user')} Profile</h2>
          ${usr.guest ? html`<p class="muted small">You’re exploring as a guest. Everything is stored on this device only.</p>` : ''}
          ${acct ? html`<p class="muted small">Your account is saved on BREATH’s server, so you can log in from any device. Your chats with the coach stay on this device.</p>` : ''}
          <div class="field"><label for="nm">Name or nickname</label><div class="inline-in"><input class="input" id="nm" maxlength="40" value="${usr.name}" style="max-width:320px"><button class="btn btn-outline btn-sm" id="nm-save">Save</button></div></div>
          ${usr.guest ? '' : html`<div class="field"><span class="label">Email</span><span class="muted">${usr.email}</span></div>`}
          <div class="field"><span class="label">Age group ${usr.guest ? html`<span class="muted" style="font-weight:400">(optional)</span>` : ''}</span>
            <div class="seg seg-wrap" id="age" role="radiogroup" aria-label="Age group">${[['under18', 'Ages 14–17'], ['18plus', 'Ages 18+']].concat(usr.guest ? [['', 'Prefer not to say']] : []).map(([v, t]) => html`<button role="radio" data-v="${v}" aria-pressed="${u.tf((usr.ageGroup || '') === v)}">${t}</button>`)}</div>
            <span class="hint">Used only to add extra care in the coach and community. BREATH is for ages 14 and older for now.</span></div>
        </section>

        <section class="card set rise" data-seg="me" style="--d:1"><h2>${icon('globe')} Language and display</h2>
          <div class="set-row"><div><b>Display language</b><p class="muted small">Changes the whole app. The coach answers in the language you write in.</p></div>${B.i18n.switcher()}</div>
          <div class="set-row"><div><b>Display mode</b><p class="muted small">Light or dark. Saved on this device.</p></div>${B.theme.switcher()}</div>
        </section>

        <section class="card set rise" data-seg="me" style="--d:2"><h2>${icon('sprout')} Your plan</h2>
          <dl class="kv">
            <div><dt>Why you’re here</dt><dd>${p.answers.why ? lab(0, p.answers.why) : 'Skipped'}</dd></div>
            <div><dt>Urge triggers</dt><dd>${(p.answers.triggers || []).length ? p.answers.triggers.map((t) => C().labelOf(C().TRIGGERS, t)).join(', ') : 'Skipped'}</dd></div>
            <div><dt>Support style</dt><dd>${p.answers.support ? lab(4, p.answers.support) : 'Skipped'}</dd></div>
          </dl>
          <div class="row"><a class="btn btn-outline btn-sm" href="#/onboarding?redo=1">Retake the questions</a><button class="btn btn-outline btn-sm" id="journey">${icon('flag')} Journey & goal</button></div>
        </section>

        <section class="card set rise" data-seg="alerts" style="--d:3"><h2>${icon('calendar-check')} Reminders</h2>
          <div class="set-row"><div><b>Daily check-in reminder</b><p class="muted small">Shows a reminder on your dashboard after this time if you haven’t checked in. No notifications or tracking.</p></div><button class="toggle" id="rem" role="switch" aria-checked="${u.tf(p.settings.reminderOn)}" aria-label="Daily check-in reminder"></button></div>
          <div class="field" id="rem-time" ${p.settings.reminderOn ? '' : 'hidden'}><label for="rt">Remind me after</label><input class="input" type="time" id="rt" value="${p.settings.reminderTime}" style="max-width:160px"></div>
        </section>

        <section class="card set rise" data-seg="alerts" style="--d:4"><h2>${icon('chat')} AI coach & personalisation</h2>
          <div class="set-row"><div><b>Use my answers and records to personalise the coach</b><p class="muted small">Triggers, support style, journey totals${usr.guest ? '' : ' and your name'}. Never used for advertising.</p></div><button class="toggle" id="pers" role="switch" aria-checked="${u.tf(p.settings.aiPersonalize)}" aria-label="Personalise the coach"></button></div>
          <div class="mode ${connected ? 'on' : ''}">
            <span class="tag ${connected ? 'tag-ok' : 'tag-demo'}">${connected ? 'AI connected' : 'Demo mode'}</span>
            <p class="small muted">${connected ? 'Your messages (and the minimal context above, if enabled) go to your server’s AI endpoint. The API key lives on the server, never in this app.' : 'The coach runs on this device using a rule-based engine. Nothing is sent anywhere, and no API key or payment is needed. A real language-model backend can be connected later (see README).'}</p>
          </div>
        </section>

        <section class="card set rise" data-seg="data" style="--d:5"><h2>${icon('shield')} Privacy & data</h2>
          <p class="muted small">BREATH keeps the minimum it needs. We never ask for your birth date, school, address or phone number.</p>
          <ul class="stored">${(acct ? STORED_ACCT : STORED).map(([t, d]) => html`<li><b>${t}</b><span class="muted small">${d}</span></li>`)}</ul>
          <div class="row" style="margin-top:6px"><button class="btn btn-outline btn-sm" id="export">${icon('download')} Download my data</button><a class="btn btn-ghost btn-sm" href="#/privacy">Read the privacy policy</a></div>
          <hr class="sep">
          <div class="set-row"><div><b>Clear coach conversation</b><p class="muted small">${p.chat.length} saved ${p.chat.length === 1 ? 'message' : 'messages'}.</p></div><button class="btn btn-outline btn-sm" id="clearchat">Clear</button></div>
          <div class="set-row"><div><b>Reset journey data</b><p class="muted small">Removes check-ins, SOS sessions, badges and dates. Keeps your account, plan and your vape character’s look.</p></div><button class="btn btn-outline btn-sm" id="reset">Reset</button></div>
          <div class="set-row danger"><div><b>Delete my account and all data</b><p class="muted small">${acct ? 'Permanent. Removes everything BREATH holds about you — on the server and on this device.' : 'Permanent. Removes everything BREATH holds about you on this device.'}</p></div><button class="btn btn-dark btn-sm" id="delete">${icon('trash')} Delete</button></div>
        </section>

        <section class="card set rise" data-seg="data" style="--d:6"><h2>${icon('mail')} Feedback & contact</h2>
          <div class="set-row"><div><b>Tell the developer what you think</b><p class="muted small">Feedback, feature requests, bug reports or questions — each button opens your email app with a short template. Please don’t include health details or personal information. This is not an emergency line: if you are in crisis, call 1388 (youth) or 119.</p>${B.ui.contactLinks()}<p class="xs muted"><a class="link" href="mailto:${B.cfg.contactEmail}">${B.cfg.contactEmail}</a></p></div></div>
          <div class="set-row"><div><b>Made by</b>${B.ui.credits()}</div></div>
        </section>

        ${acct ? '' : html`<section class="card set rise" data-seg="data" style="--d:6"><h2>${icon('file')} Demo tools</h2>
          <div class="set-row"><div><b>Load three weeks of sample data</b><p class="muted small">Fills the app with example check-ins and SOS sessions so you can see charts, the calendar and insights. Replaces your current journey data.</p></div><button class="btn btn-outline btn-sm" id="seed">Load sample</button></div>
        </section>`}

        <div class="set-foot rise" data-seg="data" style="--d:7"><button class="btn btn-outline" id="logout">${icon('logout')} Log out</button><p class="xs muted">BREATH · ${B.store.remote() ? 'early version' : 'demo build'} · offers general information and self-help tools, not medical advice.</p></div>
      </div>`.s;
      seg.apply();
    };
    view();

    root.addEventListener('click', async (e) => {
      const id = (e.target.closest('[id]') || {}).id;
      const ageB = e.target.closest('#age [data-v]');
      if (ageB) {
        try { await B.store.updateUser({ ageGroup: ageB.dataset.v || null }); } catch (ex) { return u.toast(ex.message, { icon: 'alert' }); }
        view(); return u.toast('Saved.');
      }
      switch (id) {
        case 'nm-save': { const v = u.$('#nm', root).value.trim(); if (!v) return u.toast('Please enter a name.', { icon: 'alert' }); try { await B.store.updateUser({ name: v }); } catch (ex) { return u.toast(ex.message, { icon: 'alert' }); } B.resetShell(); u.toast('Saved.'); break; }
        case 'journey': B.flows.editJourney(view); break;
        case 'rem': p.settings.reminderOn = !p.settings.reminderOn; B.store.save(); view(); break;
        case 'pers': p.settings.aiPersonalize = !p.settings.aiPersonalize; B.store.save(); view(); break;
        case 'export': {
          const blob = new Blob([B.store.exportData()], { type: 'application/json' }); const a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = `breath-data-${u.today()}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          u.toast('Your data was downloaded.', { icon: 'download' }); break;
        }
        case 'clearchat': if (await u.confirm({ title: 'Clear the conversation?', body: html`<p class="muted">The chat history is removed from this device.</p>`, yes: 'Clear', danger: true })) { B.store.clearChat(); view(); u.toast('Conversation cleared.'); } break;
        case 'reset': if (await u.confirm({ title: 'Reset your journey data?', body: html`<p class="muted">Check-ins, SOS sessions, badges, dates and notes will be removed. Your account, plan and your vape character’s look stay (the fight starts over). This can’t be undone.</p>`, yes: 'Reset', danger: true })) { B.store.resetJourneyData(); B.go('#/dashboard'); u.toast('Journey data reset.'); } break;
        case 'delete': if (await u.confirm({ title: 'Delete your account?', body: html`<p class="muted">${acct ? 'Everything BREATH holds about you — on the server and on this device — will be permanently deleted. Consider downloading your data first.' : 'Everything BREATH holds about you on this device will be permanently deleted. Consider downloading your data first.'}</p>`, yes: 'Delete everything', danger: true })) {
          try { await B.store.deleteAccount(); } catch (ex) { return u.toast(ex.message, { icon: 'alert' }); }
          B.resetShell(); B.go('#/'); u.toast('Your account and data were deleted.', { icon: 'trash' });
        } break;
        case 'seed': if (await u.confirm({ title: 'Load sample data?', body: html`<p class="muted">This replaces your current check-ins, SOS sessions and dates with example data. You can reset it any time.</p>`, yes: 'Load sample' })) { B.store.seedDemo(); B.go('#/journey'); u.toast('Sample data loaded.', { icon: 'check-circle' }); } break;
        case 'logout': await B.store.logout(); B.resetShell(); B.go('#/'); u.toast('You’ve been logged out.', { icon: 'logout' }); break;
        default:
      }
    });
    root.addEventListener('change', (e) => { if (e.target.id === 'rt') { p.settings.reminderTime = e.target.value || '20:00'; B.store.save(); u.toast('Reminder time saved.'); } });
    return () => seg.destroy();
  }

  B.route('/settings', { layout: 'app', title: 'Settings & Privacy', auth: true, needsOnboarding: true, page });
})();
