/* BREATH — For teens: a private first step, and a path toward a trusted adult.
 *
 * Written for someone who wants to quit but is embarrassed or scared to ask for help.
 * Principles: normalise it, never shame, never promise secrecy we can't keep, make the first step
 * small and private, then help them work out who to tell and what to say. Resources are free
 * Korean services (1388, 1544-9030, school health/counseling rooms). */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, icon } = u;

  const THOUGHTS = [
    ['“I’ll get in trouble.”', 'Wanting to stop is different from getting caught. A lot of adults care more about helping than punishing — even if that’s hard to believe when you’re scared. You can also take small steps on your own first, then choose when, and who, to tell.'],
    ['“I should be able to do this on my own.”', 'Nicotine changes how the brain’s reward system works, and teen brains are still developing — so quitting is genuinely hard. It isn’t a willpower test. Asking for help is how most people get through it.'],
    ['“My friends will think I’m lame.”', 'You don’t have to announce anything. “I’m good, thanks” is a complete sentence. And more people around you than you’d think are quietly wanting out too.'],
  ];
  const STEPS = [
    ['Use a nickname.', 'BREATH never asks for your real name, school, phone number or address.'],
    ['Skip the account if you like.', 'Try it as a guest. Your records stay in this browser on this device, and you can delete them whenever you want.'],
    ['Keep Craving SOS handy.', 'When an urge hits: slow breathing, a ten-minute timer, or something to do with your hands. It takes a few minutes and nobody needs to know.'],
    ['Write down why.', 'One honest sentence about why you want this. It’s only for you — and it helps on harder days.'],
  ];
  const WHO = [
    ['School nurse or counselor', 'Helping students with things like this is part of their job. Ask first what stays private and what they might need to share.'],
    ['A parent or guardian', 'It can feel like the scariest option and be the most helpful. Pick a calm moment and use the words below.'],
    ['An older sibling or cousin', 'Someone closer to your age may understand faster and stay calmer than you expect.'],
    ['A doctor or pharmacist', 'They talk about this all the time and can explain the support that’s available.'],
    ['A coach, teacher or another trusted adult', 'Anyone who is steady, kind and unlikely to panic.'],
    ['A friend who supports you', 'Even one friend who knows can make parties and breaks easier.'],
  ];
  const SAY = [
    ['Straight to the point', 'I’ve been vaping and I want to stop. Can you help me figure out how?'],
    ['If you’re nervous', 'I need to tell you something and I’m nervous. Could you listen first, before you react?'],
    ['If you’re afraid of punishment', 'I’m not telling you to get in trouble — I’m telling you because I want help quitting.'],
    ['As a text message', 'Hey, can we talk later? It’s something I’ve been dealing with. It’s not an emergency, I just don’t want to carry it alone.'],
  ];
  const BEFORE = [
    'Pick a calm time — not right before an exam or when someone is rushing out the door.',
    'You can write it down or read it from your phone. That’s completely fine.',
    'If the first reaction is strong, you can say “I’ll give you some time, and we can talk again later.” First reactions aren’t always the last ones.',
    'Ask for something specific: help finding a quit program, a visit to the doctor, or just someone to check in on you.',
  ];

  function page(root) {
    const usr = B.store.user();
    root.innerHTML = html`
    <div class="tp">
      <header class="tp-top">
        <a href="${usr ? '#/dashboard' : '#/'}" aria-label="BREATH home">${u.logo()}</a>
        <div class="tp-top-r">
          ${B.i18n.switcher()}
          <button type="button" class="tp-leave" id="leave" title="Leaves this page right away">${icon('x')} Leave quickly</button>
        </div>
      </header>

      <section class="tp-hero">
        <span class="tag tag-ok">For teens</span>
        <h1>It’s okay to want to stop — and okay to feel awkward about it.</h1>
        <p class="lead muted">Lots of teens vape. Lots of them also want to quit and have no idea how to say it out loud. You’re not weak, strange or alone. This page is a quiet place to start.</p>
        <div class="tp-cta">
          <button type="button" class="btn btn-primary btn-lg" id="start">${usr ? 'Open my dashboard' : 'Start privately'} ${icon('arrow-right')}</button>
          <a class="btn btn-outline btn-lg" href="#say" data-scroll="#say">What could I say to someone?</a>
        </div>
        <p class="tp-lock">${icon('lock')}<span>${B.store.remote() ? 'No real name, school or phone number. Nobody at school, at home or among your friends can see what you do here.' : 'No real name, school or phone number. Nothing here leaves your device.'}</span></p>
        <p class="age14"><b>14+</b><span>BREATH is for ages 14 and older for now. If you’re younger, a parent, a school nurse or the youth line 1388 can help.</span></p>
      </section>

      <section class="tp-sec">
        <span class="eyebrow">Why it feels so hard</span>
        <h2>Three thoughts that keep people quiet</h2>
        <div class="tp-thoughts">
          ${THOUGHTS.map(([q, a]) => html`<div class="tp-thought"><b>${q}</b><p>${a}</p></div>`)}
        </div>
      </section>

      <section class="tp-sec">
        <span class="eyebrow">Start today</span>
        <h2>Four things you can do in private</h2>
        <ol class="tp-steps">${STEPS.map(([t, d]) => html`<li><div><b>${t}</b><span>${d}</span></div></li>`)}</ol>
        <div class="tp-tip">${icon('shield')}<div><b>On a shared phone or computer?</b>${B.store.remote() ? 'As a guest, BREATH keeps your records in this browser only. If other people use this device, open BREATH in a private window (your records disappear when you close it) — and if you have an account, use Log out when you’re done, which also removes your records from this device. ' : 'BREATH keeps your records in this browser only. If other people use this device, open BREATH in a private window (your records disappear when you close it), or use Settings → Delete my account and all data when you’re done. '}The “Leave quickly” button at the top takes you off this page instantly.</div></div>
      </section>

      <section class="tp-sec" id="say">
        <span class="eyebrow">When you’re ready</span>
        <h2>Telling one person can change how this feels</h2>
        <p class="lead muted">You don’t have to tell everyone. One person you trust is enough to start.</p>
        <h3 class="tp-sub">Who could it be?</h3>
        <div class="tp-who">${WHO.map(([t, d]) => html`<div><b>${t}</b><span>${d}</span></div>`)}</div>
        <h3 class="tp-sub">What you could say</h3>
        <div class="tp-say">${SAY.map(([l, s], i) => html`<figure><div><small>${l}</small><blockquote>${s}</blockquote></div><button type="button" class="btn btn-outline btn-sm" data-copy="${i}">${icon('copy')} Copy</button></figure>`)}</div>
        <h3 class="tp-sub">Before you talk</h3>
        <ul class="tp-before">${BEFORE.map((t) => html`<li>${t}</li>`)}</ul>
      </section>

      <section class="tp-sec">
        <span class="eyebrow">Not ready yet?</span>
        <h2>You can still get real support</h2>
        <p class="lead muted">These are free. You can ask how your information is handled before you share anything — and you can end a call whenever you want.</p>
        <div class="tp-help">
          <a class="support-item" href="tel:1388">${icon('phone')}<span><b>청소년전화 1388</b><small>Free counseling for teenagers, any time of day — for stress, family trouble, or just talking.</small></span></a>
          <a class="support-item" href="tel:1544-9030">${icon('phone')}<span><b>금연상담전화 1544-9030</b><small>Free quit-line with trained counselors.</small></span></a>
          <a class="support-item" href="https://www.nosmokeguide.go.kr/" target="_blank" rel="noopener noreferrer">${icon('globe')}<span><b>nosmokeguide.go.kr</b><small>Official quit-smoking guide: programs and services near you.</small></span></a>
          <div class="support-item">${icon('heart')}<span><b>Your school’s health room or counseling room</b><small>Walk in and say you’d like to talk about something private.</small></span></div>
          <div class="support-item">${icon('users')}<span><b>Your local youth counseling center (청소년상담복지센터)</b><small>You can find the nearest one by calling 1388.</small></span></div>
        </div>
        <div class="tp-safety"><b>If you ever feel unsafe at home, or you’re thinking about hurting yourself</b>Please reach out right now: 112 / 119 (emergency) · 1388 (youth line) · 109 (suicide prevention, 24 hours) · 1577-0199 (mental-health crisis line).</div>
      </section>

      <section class="tp-sec">
        <h3 class="tp-sub" style="margin-top:6px">If you slip, you haven’t failed</h3>
        <p class="muted">Almost everyone who quits has a rough patch. A slip tells you what to plan for next. BREATH never deletes your progress — you can start again any time.</p>
        ${usr ? html`<a class="link" href="#/learn/wd-slip">Read: Starting again is allowed ${icon('arrow-right')}</a>` : ''}
      </section>

      <div class="tp-final"><div class="tp-final-in">
        <h2>A quiet first step is still a step.</h2>
        <div class="tp-cta">
          <button type="button" class="btn btn-primary btn-lg" id="start2">${usr ? 'Open my dashboard' : 'Start privately'} ${icon('arrow-right')}</button>
          ${usr ? html`<a class="btn btn-outline btn-lg" style="color:#fff;border-color:rgba(255,255,255,.35)" href="#/learn?cat=teens">More for teens</a>` : ''}
        </div>
      </div></div>
    </div>`.s;

    const start = () => { if (!B.store.user()) { B.store.guest(); B.go('#/onboarding'); } else B.go('#/dashboard'); };
    u.$('#start', root).addEventListener('click', start);
    u.$('#start2', root).addEventListener('click', start);
    u.$('#leave', root).addEventListener('click', () => { document.body.innerHTML = ''; window.location.replace('https://www.google.com/'); });
    root.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-copy]'); if (!b) return;
      const ok = await u.copy(B.t(SAY[+b.dataset.copy][1]));
      u.toast(ok ? 'Copied.' : 'Couldn’t copy — select the text and copy it manually.', { icon: 'copy' });
    });
  }
  B.route('/teens', { layout: 'plain', title: 'For teens', cls: 'v-teens', page });
})();
