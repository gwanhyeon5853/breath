/* BREATH — Landing page ("/")
 *
 * A scroll story: one fixed 3D stage (js/stage.js) whose actor changes from scene to scene, built from the shared
 * site components (css/site.css, js/site.js). The English text is the same as before, so the Korean dictionary
 * (js/i18n-ko-*.js) still translates it; the few new words live in js/i18n-ko-site.js.
 */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, raw, icon } = u;

  const BRAND = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 5v22"/><path d="M9 5h5a5 5 0 0 1 0 10H9"/><path d="M9 15h6a6 6 0 0 1 0 12H9"/><circle cx="25.5" cy="7" r="1.8"/></svg><b>BREATH<i>.</i></b>';
  const ARROW = '<svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const ZOOM = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6"/></svg>';
  const OUT = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';

  const STEPS = [
    { t: 'Understand yourself.', d: 'A few gentle questions about why, when and how you vape — nothing you can’t skip.' },
    { t: 'Discover your patterns.', d: 'Quick check-ins reveal what triggers urges and what actually helps you.' },
    { t: 'Get personalized support.', d: 'A plan, a coach and in-the-moment tools shaped around your answers.' },
    { t: 'Build healthier habits.', d: 'Small daily actions and milestones that add up to lasting change.' },
  ];
  // shot = the app screen (img/app/<lang>/<shot>.webp) shown in the phone while that feature is highlighted
  const FEATURES = [
    { t: 'AI Personal Coach', d: 'A calm, non-judgmental companion for the moments you want to talk it through.', shot: '06-coach' },
    { t: 'Craving SOS', d: 'One tap for guided breathing, urge timers and quick activities when an urge hits.', shot: '07-sos' },
    { t: 'Progress Dashboard', d: 'Vape-free days, goals and mood in one clear, kind view.', shot: '01-home' },
    { t: 'Daily Check-in', d: 'Thirty seconds a day. No long journaling required.', shot: '08-checkin' },
    { t: 'Personalized Journey', d: 'A calendar, milestones, badges and insights drawn only from your own records.', shot: '09-journey' },
    { t: 'Expert Support', d: 'Free counselors you can call (금연상담전화 1544-9030), plus your own reasons and a letter to your future self.', shot: '10-support' },
  ];
  // the rest of the app's menu: a second tour, so every tab of the app is on this page (same screens-in-a-phone idea)
  const MORE = [
    { t: 'Today’s checklist', d: 'A short list for today, made from your own answers. Tick one off and it moves to “done.” Small, doable, no pressure.', shot: '05-today' },
    { t: 'My Vape', d: 'Turn the vape you’re leaving behind into a character. Every item you tick lands a hit — and on your goal day, it shatters.', shot: '04-vape' },
    { t: 'Mini games', d: 'Five short rounds — flip cards, true or myth, match-ups and more. A minute or two each, and you learn something true every time.', shot: '11-play' },
    { t: 'Learn & Discover', d: 'Short, plain-language reads on nicotine, cravings and withdrawal, with sources — plus videos and reports to check for yourself.', shot: '12-learn' },
    { t: 'Settings & Privacy', d: 'See exactly what’s stored, set a check-in reminder, switch personalization off, and download or delete it all whenever you like.', shot: '13-settings' },
  ];

  /* The 3D stage outlives a re-render (language switch) but not the page: it is torn down only if the next page is not the landing. */
  let stage = null, killer = 0;
  const stageUp = () => { clearTimeout(killer); if (!stage) stage = B.stage.start({ base: '' }); return stage; };
  const stageDown = () => { clearTimeout(killer); killer = setTimeout(() => { if (stage && !document.querySelector('.landing')) { stage.destroy(); stage = null; } }, 80); };

  function page(root) {
    const usr = B.store.user();
    const cta = usr ? '#/dashboard' : '#/signup';
    const lang = B.i18n.lang();
    const L = (en, ko) => (lang === 'ko' ? ko : en);              // the few labels that exist only on this page
    const shot = (n) => 'img/app/' + (lang === 'ko' ? 'ko' : 'en') + '/' + n + '.webp';
    const about = location.protocol === 'file:' ? 'about/index.html' : 'about/';

    const steps = (list) => html`<ol class="s-steps solo-m">${list.map((s, i) => html`<li class="${i === 0 ? 'on' : ''}"><span class="n">0${i + 1}</span><b>${s.t}</b><span class="d">${s.d}</span></li>`)}</ol>`;

    /* a pinned phone tour: the list on one side, the real app screen in a big phone on the other (desktop); a swipe row of whole phones with captions (phones).
       left = the phone on the left. Tapping the phone (or its round button) opens that screen at full length. */
    const tour = (o) => html`
        <section class="s-sticky ft${o.left ? ' ft-l' : ''}" id="${o.id}" data-stage="none" style="--n:${o.list.length}">
          <div class="s-pin">
            <div class="s-wrap">
              <div class="s-panel${o.left ? '' : ' w'}">
                <p class="s-eyebrow"><i>${o.num}</i><span>${o.eyebrow}</span></p>
                <h2 class="s-h2">${o.h2}</h2>
                ${steps(o.list)}
              </div>
              <div class="s-visual${o.left ? ' l' : ''}">
                <div class="s-phone" data-zoom-live><div class="screen">
                  ${o.list.map((f, i) => html`<img src="${shot(f.shot)}" alt="" width="585" height="1266" loading="lazy" class="${i === 0 ? 'on' : ''}">`)}
                </div></div>
                <div class="s-zoom-pos"><button type="button" class="s-zoom" data-zoom-live aria-haspopup="dialog" aria-label="Enlarge this screen">${raw(ZOOM)}</button></div>
              </div>
            </div>
          </div>
          <!-- phones: a pinned phone is too small to read, so the same features become a swipe row — each one a WHOLE phone, as big as the screen allows, with its caption underneath (tap a phone to see its screen at full size) -->
          <div class="feat-m" data-swipe>
            <div class="fm-head">
              <p class="s-eyebrow"><i>${o.num}</i><span>${o.eyebrow}</span></p>
              <h2 class="s-h2">${o.h2}</h2>
            </div>
            <div class="fm-stage">
              <ul class="fm-track" role="list" tabindex="0" aria-label="${o.eyebrow}">
                ${o.list.map((f, i) => html`<li class="fm-card">
                  <button type="button" class="fm-phone" data-zoom="${shot(f.shot)}" aria-haspopup="dialog" aria-label="${f.t}">
                    <span class="fm-screen"><img src="${shot(f.shot)}" alt="" width="585" height="1266" loading="lazy" decoding="async"></span>
                    <span class="fm-mag" aria-hidden="true">${raw(ZOOM)}</span>
                  </button>
                </li>`)}
              </ul>
            </div>
            <div class="fm-dots" aria-hidden="true">${o.list.map((f, i) => html`<button type="button" tabindex="-1" class="${i === 0 ? 'on' : ''}"></button>`)}</div>
            <div class="fm-caps">
              ${o.list.map((f, i) => html`<div class="fm-cap ${i === 0 ? 'on' : ''}"><span class="n">0${i + 1}</span><b>${f.t}</b><span class="d">${f.d}</span></div>`)}
            </div>
          </div>
        </section>`;

    root.innerHTML = html`
    <div class="landing site">
      <header class="s-head" id="nav">
        <a class="s-brand" href="#/" data-scroll="#top" aria-label="BREATH home">${raw(BRAND)}</a>
        <nav class="s-nav" aria-label="Main">
          <a href="#why" data-scroll="#why">Why BREATH</a>
          <a href="#how" data-scroll="#how">How it works</a>
          <a href="#features" data-scroll="#features">Features</a>
          <a href="#support" data-scroll="#support">Support</a>
          <a href="#/teens">For teens</a>
        </nav>
        <div class="s-head-r">
          ${B.i18n.switcher('s-lang')}
          ${usr ? '' : html`<a href="#/login" class="s-login">Log in</a>`}
          <a href="${cta}" class="s-btn s-btn-ink s-btn-sm">${usr ? 'Open dashboard' : 'Get Started'}</a>
        </div>
      </header>

      <nav class="s-rail" aria-label="Page sections">
        <a href="#top" data-scroll="#top" data-sec="top"><span>${L('Top', '처음')}</span></a>
        <a href="#why" data-scroll="#why" data-sec="why"><span>Why BREATH</span></a>
        <a href="#how" data-scroll="#how" data-sec="how"><span>How it works</span></a>
        <a href="#features" data-scroll="#features" data-sec="features"><span>Core features</span></a>
        <a href="#more" data-scroll="#more" data-sec="more"><span>More to explore</span></a>
        <a href="#philosophy" data-scroll="#philosophy" data-sec="philosophy"><span>Our philosophy</span></a>
        <a href="#teens" data-scroll="#teens" data-sec="teens"><span>For teens</span></a>
        <a href="#support" data-scroll="#support" data-sec="support"><span>Support</span></a>
        <a href="#start" data-scroll="#start" data-sec="start"><span>Get Started</span></a>
      </nav>

      <main id="main">
        <!-- hero: a deep-forest scene with the breathing ring (the intro page opens on paper with the coral vape character, so the two never look alike) -->
        <section class="s-scene s-dark s-hero" id="top" data-stage="ring:r" data-leave="0.04,0.52">
          <div class="s-wrap">
            <div class="s-panel h">
              <p class="s-hot">A healthier relationship with yourself.</p>
              <h1 class="s-h1 sm">Take a breath.<br><em>Take back control.</em></h1>
              <p class="s-sub">A new beginning starts with one small decision.</p>
              <p class="s-lead">Breaking free from vaping doesn’t happen overnight. BREATH helps you understand your habits, manage cravings, and build a healthier lifestyle — one day at a time.</p>
              <div class="s-btns">
                <a href="${cta}" class="s-btn s-btn-green s-btn-lg"><span>${usr ? 'Open your dashboard' : 'Start Your Journey'}</span> ${raw(ARROW)}</a>
                <a href="#why" data-scroll="#why" class="s-btn s-btn-ghost-l s-btn-lg">Discover BREATH</a>
              </div>
              <p class="s-age"><b>14+</b><span>BREATH is for ages 14 and older for now.</span></p>
            </div>
          </div>
          <p class="s-breath" aria-hidden="true"><i></i><span class="breath-word" data-i18n-skip>${L('Breathe in', '들이쉬세요')}</span></p>
          <a class="s-cue" href="#why" data-scroll="#why"><span>${L('Scroll', '스크롤')}</span></a>
        </section>

        <!-- trust: one box, three cells -->
        <section class="s-band" aria-label="Trust">
          <div class="s-band-in">
            <p class="s-band-h">${icon('lock')} <span>Private by design. Free to try — no payment, no card.</span></p>
            <ul class="s-band-g">
              <li><span class="ic">${icon('shield')}</span><span><b>Private by design.</b> Your records stay yours.</span></li>
              <li><span class="ic">${icon('book')}</span><span><b>Evidence-based.</b> Information from public health sources.</span></li>
              <li><span class="ic">${icon('heart')}</span><span><b>Never shame.</b> Restarting is part of the process.</span></li>
            </ul>
          </div>
        </section>

        <!-- why: pick a trigger, see where your plan would start -->
        <div class="s-sheet s-why" id="why">
          <div class="s-box">
            <div class="why">
              <div class="why-copy">
                <p class="s-eyebrow"><i>01</i><span>Why BREATH?</span></p>
                <h2 class="s-h2">Quitting is personal.<br>Your support should be too.</h2>
                <p class="s-lead">People vape for different reasons — stress, boredom, friends, work or school, anxiety, a break in the day. What helps one person can do nothing for another. So BREATH starts by listening, then shapes everything around you.</p>
              </div>
              <div class="why-demo">
                <div class="why-pick">
                  <p class="why-label">Try it — when do you most feel the urge?</p>
                  <div class="chips" id="why-chips" role="group" aria-label="Pick a trigger">
                    ${['stress', 'bored', 'friends', 'breaks', 'work', 'anxiety', 'meals', 'night'].map((k, i) => html`<button type="button" class="chip" aria-pressed="${u.tf(i === 0)}" data-k="${k}">${raw(B.content.labelOf(B.content.TRIGGERS, k))}</button>`)}
                  </div>
                </div>
                <div class="why-card" id="why-card" aria-live="polite"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- how it works: the stairs grow one block per step -->
        <section class="s-sticky" id="how" data-stage="stairs:r" data-steps="4" style="--n:4">
          <div class="s-pin">
            <div class="s-wrap has-3d">
              <div class="s-panel">
                <p class="s-eyebrow"><i>02</i><span>How it works</span></p>
                <h2 class="s-h2">Four small steps.<br>One steady direction.</h2>
                ${steps(STEPS)}
              </div>
            </div>
          </div>
        </section>

        <!-- the dashboard: the staircase is finished -->
        <section class="s-scene" id="dash" data-stage="stairs:r" data-param="full">
          <div class="s-wrap">
            <div class="s-panel">
              <p class="s-eyebrow"><i>03</i><span>Your dashboard</span></p>
              <h2 class="s-h2">Every small step,<br>made visible.</h2>
              <p class="s-lead">See your days, your goal and your mood at a glance. When an urge hits, SOS is one tap away.</p>
              <div class="s-btns"><a href="${cta}" class="s-btn s-btn-ink"><span>${usr ? 'Open dashboard' : 'Try it free'}</span> ${raw(ARROW)}</a></div>
            </div>
          </div>
        </section>

        <!-- core features: the phone shows the real app screen for each one -->
        ${tour({ id: 'features', num: '04', eyebrow: 'Core features', h2: html`Everything you need,<br>nothing you don’t.`, list: FEATURES })}

        <!-- the rest of the app's menu (checklist, My Vape, mini games, learn, settings): a second tour, phone on the left -->
        ${tour({ id: 'more', num: '05', eyebrow: 'More to explore', h2: html`And plenty more<br>to explore.`, list: MORE, left: true })}

        <!-- philosophy (dark) -->
        <section class="s-scene s-dark" id="philosophy" data-stage="ring:r">
          <div class="s-wrap">
            <div class="s-panel w">
              <p class="s-eyebrow"><i>06</i><span>Our philosophy</span></p>
              <h2 class="s-h2">No judgment. No pressure.<br><em>Just progress.</em></h2>
              <ul class="phil">
                <li><h3 class="s-h3">We never shame.</h3><p>Vaping is common, and so is finding it hard to stop. You’ll never be scolded or scared into anything here.</p></li>
                <li><h3 class="s-h3">Small steps count.</h3><p>A single check-in, one slow breath, one urge ridden out. Every bit is recognised.</p></li>
                <li><h3 class="s-h3">Starting again is allowed.</h3><p>A hard day never wipes your history or badges. You can begin again whenever you’re ready.</p></li>
              </ul>
            </div>
          </div>
        </section>

        <!-- for teens -->
        <section class="s-scene" id="teens" data-stage="bubbles:r">
          <div class="s-wrap">
            <div class="s-panel w">
              <p class="s-eyebrow"><i>07</i><span>For teens</span></p>
              <h2 class="s-h2 md">Want to quit, but too embarrassed to ask for help?</h2>
              <p class="s-lead">That feeling is more common than you’d think. You can start here, quietly — no real name, no school, no one watching. ${B.store.remote() ? 'Nobody at school, at home or among your friends can see what you do here.' : 'Nothing you do here leaves your device.'}</p>
              <div class="s-btns">
                <a href="#/teens" class="s-btn s-btn-ink s-btn-lg"><span>Read the teen guide</span> ${raw(ARROW)}</a>
                ${usr ? '' : html`<button type="button" class="s-btn s-btn-line s-btn-lg" id="teen-demo">Try it privately</button>`}
              </div>
            </div>
          </div>
        </section>
        <div class="s-sheet s-teens">
          <div class="s-box">
            <div class="teen-grid">
              <article><span class="ic">${icon('lock')}</span><h3 class="s-h3">Start in private</h3><p>Use a nickname, or try the demo without an account. Nothing is shared with friends, school or family.</p></article>
              <article><span class="ic">${icon('buoy')}</span><h3 class="s-h3">Get through tonight</h3><p>When an urge hits, SOS gives you something to do for the next few minutes — no explaining needed.</p></article>
              <article><span class="ic">${icon('users')}</span><h3 class="s-h3">Find your person, at your pace</h3><p>When you’re ready, we help you work out who to tell and what to say. One trusted adult makes quitting easier.</p></article>
            </div>
            <p class="teen-note"><b>BREATH is for ages 14 and older for now.</b> It can be your private first step — it isn’t meant to replace people. If things ever feel too heavy, 청소년전화 1388 is free and open 24 hours.</p>
          </div>
        </div>

        <!-- support -->
        <div class="s-sheet s-support" id="support">
          <div class="s-box">
            <div class="s-help">
              <div>
                <p class="s-eyebrow"><i>08</i><span>Support</span></p>
                <h2 class="s-h2 md">You don’t have to do this alone.</h2>
                <p class="s-lead">BREATH is a self-help tool, not a replacement for professional care. Free, confidential counseling is available in Korea any time you want to talk to a person.</p>
              </div>
              <div class="s-help-links">
                <a class="s-help-link" href="tel:1544-9030">${icon('phone')}<span><b>금연상담전화 1544-9030</b><small>Free quit-line</small></span>${raw(OUT)}</a>
                <a class="s-help-link" href="https://www.nosmokeguide.go.kr/" target="_blank" rel="noopener noreferrer">${icon('globe')}<span><b>nosmokeguide.go.kr</b><small>Official quit-smoking guide</small></span>${raw(OUT)}</a>
              </div>
            </div>
          </div>
        </div>

        <!-- final call (dark) -->
        <section class="s-scene s-dark" id="start" data-stage="ring:r" data-param="fuse" data-nav-end>
          <div class="s-wrap">
            <div class="s-panel">
              <h2 class="s-h2">Your next chapter starts<br>with one breath.</h2>
              <div class="s-btns">
                <a href="${cta}" class="s-btn s-btn-light s-btn-lg"><span>Get Started</span> ${raw(ARROW)}</a>
                ${usr ? '' : html`<button type="button" class="s-btn s-btn-ghost-l s-btn-lg" id="try-demo">Explore the demo</button>`}
              </div>
              <p class="s-age"><b>14+</b><span>BREATH is for ages 14 and older for now.</span></p>
            </div>
          </div>
          <p class="s-breath" aria-hidden="true"><i></i><span class="breath-word" data-i18n-skip>${L('Breathe in', '들이쉬세요')}</span></p>
        </section>
      </main>

      <footer class="s-foot">
        <div class="s-foot-in">
          <div class="s-foot-brand">
            <a class="s-brand" href="#/" data-scroll="#top" aria-label="BREATH home">${raw(BRAND)}</a>
            <p>Take a breath. Take back control.</p>
          </div>
          <div class="s-made">
            <b class="s-foot-h">Made by</b>
            ${B.ui.credits()}
          </div>
          <div class="s-contact">
            <b class="s-foot-h">Feedback, requests or questions?</b>
            <p>Tell me what helped, what didn’t, or what you wish BREATH could do. I read every message.</p>
            ${B.ui.contactLinks()}
            <a class="s-mail" href="mailto:${B.cfg.contactEmail}">${B.cfg.contactEmail}</a>
            <small>Please don’t put health details or personal information in an email. This is not an emergency line — if you are in crisis, call 1388 (youth) or 119.</small>
          </div>
          <nav class="s-links" aria-label="Footer">
            <a href="#why" data-scroll="#why">Why BREATH</a>
            <a href="#how" data-scroll="#how">How it works</a>
            <a href="${about}">About BREATH</a>
            <a href="#/teens">For teens</a>
            <a href="#/privacy">Privacy</a>
            <a href="#/login">Log in</a>
          </nav>
        </div>
        <p class="s-foot-fine">BREATH offers general information and self-help tools. It does not provide medical advice, diagnosis or treatment. If you are in crisis, contact local emergency services (Korea: 119 / 112).</p>
        <div class="s-foot-word" aria-hidden="true">BREATH</div>
      </footer>

      <!-- phones: floating dock with the section links the top bar hides -->
      <nav class="s-dock" aria-label="Sections">
        <a href="#why" data-scroll="#why" data-sec="why">${L('Why', '이유')}</a>
        <a href="#how" data-scroll="#how" data-sec="how">${L('How', '방법')}</a>
        <a href="#teens" data-scroll="#teens" data-sec="teens">${L('Teens', '청소년')}</a>
        <a href="#support" data-scroll="#support" data-sec="support">${L('Help', '도움')}</a>
        <span class="sep" aria-hidden="true"></span>
        <a class="cta" href="${cta}"><span>${usr ? L('Dashboard', '대시보드') : 'Get Started'}</span><i aria-hidden="true">${raw(OUT)}</i></a>
      </nav>
    </div>`.s;

    /* ---- shared behaviour + the 3D stage ---- */
    root.querySelector('#top').insertAdjacentHTML('beforeend', B.site.fallbackArt('ring'));   // flat artwork, shown only when WebGL is unavailable (html.no-gl)
    const site = B.site.init(root);
    const st = stageUp();
    const film = window.BreathIntro;                                                    // the opening film (js/intro.js): while it plays the 3D scene waits, then builds itself as the film lifts
    if (film && film.active && st.hold) st.hold();
    st.ready.then((ok) => { if (ok && st.refresh) st.refresh(); if (film) film.stageReady(); });
    if (film) film.onReveal(() => { if (st.entry) st.entry(); });

    /* the breathing labels next to the ring (first and last screen) */
    const words = u.$$('.breath-word'); let lastPh = 'in';
    const breathTimer = setInterval(() => {
      const ph = st.phase ? st.phase() : lastPh;
      if (ph === lastPh) return;
      lastPh = ph; words.forEach((w) => { w.textContent = ph === 'in' ? L('Breathe in', '들이쉬세요') : L('Breathe out', '내쉬세요'); });
    }, 250);

    /* the ring stays put while the page slides over it, so a label is only shown while its scene is at rest */
    const tags = u.$$('.s-breath'); let tick = false;
    const place = () => { tick = false; tags.forEach((tg) => { const sec = tg.parentElement; tg.classList.toggle('live', !!sec && Math.abs(sec.getBoundingClientRect().top) < innerHeight * 0.2); }); };
    const onScroll = () => { if (!tick) { tick = true; requestAnimationFrame(place); } };
    window.addEventListener('scroll', onScroll, { passive: true }); place();

    /* ---- “pick a trigger” demo ---- */
    const card = u.$('#why-card');
    const show = (k) => {
      const s = B.plan.STRATEGY[k];
      card.innerHTML = html`<div class="why-card-in"><div class="why-card-ic">${icon(s.icon)}</div><div><p class="why-label">Your BREATH plan would start with</p><h3>${s.title}</h3><p class="why-body">${s.body}</p><div class="why-tools">${s.tools.map((t) => html`<span class="tag tag-ok">${t}</span>`)}</div></div></div>`.s;
    };
    show('stress');
    u.$('#why-chips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      u.$$('#why-chips .chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
      show(b.dataset.k);
    });
    ['#try-demo', '#teen-demo'].forEach((sel) => { const d = u.$(sel); if (d) d.addEventListener('click', () => { B.store.guest(); B.go('#/onboarding'); }); });

    return () => { clearInterval(breathTimer); window.removeEventListener('scroll', onScroll); site.destroy(); stageDown(); };
  }

  B.route('/', { layout: 'plain', title: '', cls: 'v-landing', page });
  // deep link used by about.html ("Try BREATH"): start a demo session right away, no sign-up
  B.route('/try', { layout: 'plain', title: '', page: () => { if (!B.store.user()) B.store.guest(); B.go('#/dashboard'); } });
})();
