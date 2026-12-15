/* BREATH — Landing page */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const { html, raw, icon } = u;

  const STEPS = [
    { ic: 'eye', t: 'Understand yourself.', d: 'A few gentle questions about why, when and how you vape — nothing you can’t skip.' },
    { ic: 'activity', t: 'Discover your patterns.', d: 'Quick check-ins reveal what triggers urges and what actually helps you.' },
    { ic: 'sparkles', t: 'Get personalized support.', d: 'A plan, a coach and in-the-moment tools shaped around your answers.' },
    { ic: 'sprout', t: 'Build healthier habits.', d: 'Small daily actions and milestones that add up to lasting change.' },
  ];
  const FEATURES = [
    { ic: 'chat', t: 'AI Personal Coach', d: 'A calm, non-judgmental companion for the moments you want to talk it through.' },
    { ic: 'buoy', t: 'Craving SOS', d: 'One tap for guided breathing, urge timers and quick activities when an urge hits.' },
    { ic: 'bars', t: 'Progress Dashboard', d: 'Vape-free days, goals and mood in one clear, kind view.' },
    { ic: 'calendar-check', t: 'Daily Check-in', d: 'Thirty seconds a day. No long journaling required.' },
    { ic: 'mountain', t: 'Personalized Journey', d: 'Milestones, badges and insights drawn only from your own records.' },
    { ic: 'steth', t: 'Expert Support', d: 'Direct links to free counseling, including 금연상담전화 1544-9030.' },
  ];

  function page(root) {
    const usr = B.store.user();
    const cta = usr ? '#/dashboard' : '#/signup';
    root.innerHTML = html`
    <div class="landing">
      <header class="lnav" id="lnav">
        <div class="container lnav-in">
          <a href="#/" class="lnav-logo" aria-label="BREATH home">${u.logo()}</a>
          <nav class="lnav-links" aria-label="Main">
            <a href="#how" data-scroll="#how">How it works</a>
            <a href="#why" data-scroll="#why">Why BREATH</a>
            <a href="#support" data-scroll="#support">Support</a>
            <a href="#/teens" class="lnav-teen">For teens</a>
          </nav>
          <div class="lnav-cta">
            ${B.i18n.switcher()}
            ${usr ? '' : html`<a href="#/login" class="btn btn-ghost btn-sm lnav-login">Log in</a>`}
            <a href="${cta}" class="btn btn-primary btn-sm">${usr ? 'Open dashboard' : 'Get Started'}</a>
            <button class="icon-btn lnav-burger" id="burger" aria-label="Menu" aria-expanded="false">${icon('menu')}</button>
          </div>
        </div>
        <div class="lnav-sheet" id="lsheet" hidden>
          <a href="#how" data-scroll="#how">How it works</a><a href="#why" data-scroll="#why">Why BREATH</a><a href="#support" data-scroll="#support">Support</a><a href="#/teens">For teens</a>
          ${usr ? '' : html`<a href="#/login">Log in</a>`}
          ${B.i18n.switcher('lang-dark')}
        </div>
      </header>

      <section class="hero on-dark">
        <div class="hero-bg" aria-hidden="true"></div>
        <div class="container hero-grid">
          <div class="hero-copy">
            <span class="hero-pill rise"><i></i>A healthier relationship with yourself.</span>
            <h1 class="rise" style="--d:1">Take a breath.<br><span class="accent">Take back control.</span></h1>
            <p class="hero-lead rise" style="--d:2">A new beginning starts with one small decision.</p>
            <p class="hero-sub rise" style="--d:3">Breaking free from vaping doesn’t happen overnight. BREATH helps you understand your habits, manage cravings, and build a healthier lifestyle — one day at a time.</p>
            <div class="hero-cta rise" style="--d:4">
              <a href="${cta}" class="btn btn-primary btn-lg">${usr ? 'Open your dashboard' : 'Start Your Journey'} ${icon('arrow-right')}</a>
              <a href="#why" data-scroll="#why" class="btn btn-outline btn-lg">Discover BREATH</a>
            </div>
            <p class="age14 rise" style="--d:5"><b>14+</b><span>BREATH is for ages 14 and older for now.</span></p>
          </div>
          <div class="hero-visual rise" style="--d:2">
            <canvas id="orb" aria-hidden="true"></canvas>
            <div class="orb-label" aria-hidden="true"><span id="orb-word">Breathe in</span></div>
          </div>
        </div>
      </section>

      <section class="trust" aria-label="Trust">
        <div class="container">
          <div class="trust-card">
            <p class="trust-head">${icon('lock')} Private by design. Free to try — no payment, no card.</p>
            <div class="trust-grid">
              <div class="trust-cell"><span class="trust-ic">${icon('shield')}</span><span><b>Private by design.</b> Your records stay yours.</span></div>
              <div class="trust-cell"><span class="trust-ic">${icon('book')}</span><span><b>Evidence-based.</b> Information from public health sources.</span></div>
              <div class="trust-cell"><span class="trust-ic">${icon('heart')}</span><span><b>Never shame.</b> Restarting is part of the process.</span></div>
            </div>
          </div>
        </div>
      </section>

      <section class="sec" id="why">
        <div class="container">
          <div class="sec-head reveal">
            <span class="eyebrow">Why BREATH?</span>
            <h2>Quitting is personal.<br>Your support should be too.</h2>
            <p class="muted lead">People vape for different reasons — stress, boredom, friends, work or school, anxiety, a break in the day. What helps one person can do nothing for another. So BREATH starts by listening, then shapes everything around you.</p>
          </div>
          <div class="why-demo reveal" style="--d:1">
            <div class="why-pick">
              <div class="label">Try it — when do you most feel the urge?</div>
              <div class="chips" id="why-chips" role="group" aria-label="Pick a trigger">
                ${['stress', 'bored', 'friends', 'breaks', 'work', 'anxiety', 'meals', 'night'].map((k, i) => html`<button class="chip" aria-pressed="${u.tf(i === 0)}" data-k="${k}">${raw(B.content.labelOf(B.content.TRIGGERS, k))}</button>`)}
              </div>
            </div>
            <div class="why-card" id="why-card" aria-live="polite"></div>
          </div>
        </div>
      </section>

      <section class="sec sec-tint" id="how">
        <div class="container">
          <div class="sec-head reveal"><span class="eyebrow">How it works</span><h2>Four small steps.<br>One steady direction.</h2></div>
          <ol class="steps">
            ${STEPS.map((s, i) => html`<li class="step reveal" style="--d:${i}"><div class="step-n">0${i + 1}</div><div class="step-ic">${icon(s.ic)}</div><h3>${s.t}</h3><p class="muted">${s.d}</p></li>`)}
          </ol>
        </div>
      </section>

      <section class="sec" id="features">
        <div class="container">
          <div class="sec-head reveal"><span class="eyebrow">Core features</span><h2>Everything you need,<br>nothing you don’t.</h2></div>
          <div class="feat-grid">
            ${FEATURES.map((f, i) => html`<article class="feat reveal" style="--d:${i % 3}"><div class="feat-ic">${icon(f.ic)}</div><h3>${f.t}</h3><p class="muted">${f.d}</p></article>`)}
          </div>
        </div>
      </section>

      <section class="sec sec-peek">
        <div class="container peek">
          <div class="peek-copy reveal">
            <span class="eyebrow">Your dashboard</span>
            <h2>Every small step,<br>made visible.</h2>
            <p class="muted lead">See your days, your goal and your mood at a glance. When an urge hits, SOS is one tap away.</p>
            <a href="${cta}" class="btn btn-dark">${usr ? 'Open dashboard' : 'Try it free'} ${icon('arrow-right')}</a>
          </div>
          <div class="peek-mock reveal" style="--d:1" aria-hidden="true">
            <div class="mock">
              <div class="mock-h">Welcome back.<small>Every small step matters.</small></div>
              <div class="mock-card">
                <div class="mock-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" fill="none" stroke="#E4EAE3" stroke-width="9"/><circle cx="60" cy="60" r="50" fill="none" stroke="#77B995" stroke-width="9" stroke-linecap="round" stroke-dasharray="314" stroke-dashoffset="110" transform="rotate(-90 60 60)"/></svg><b>12</b><small>days</small></div>
                <div class="mock-meta"><b>Goal: 30 days</b><span>Your longest stretch so far</span><div class="bar"><i style="width:40%"></i></div></div>
              </div>
              <div class="mock-moods"><span style="background:#77B995"></span><span style="background:#A8D3BB"></span><span style="background:#E9DDB0"></span><span style="background:#E6B8A8"></span></div>
              <div class="mock-sos">I NEED SUPPORT RIGHT NOW</div>
            </div>
          </div>
        </div>
      </section>

      <section class="sec philosophy on-dark" id="philosophy">
        <div class="container">
          <div class="sec-head reveal">
            <span class="eyebrow eyebrow-dark">Our philosophy</span>
            <h2>No judgment. No pressure.<br><span class="accent">Just progress.</span></h2>
          </div>
          <div class="phil-grid">
            <div class="phil reveal"><h3>We never shame.</h3><p>Vaping is common, and so is finding it hard to stop. You’ll never be scolded or scared into anything here.</p></div>
            <div class="phil reveal" style="--d:1"><h3>Small steps count.</h3><p>A single check-in, one slow breath, one urge ridden out. Every bit is recognised.</p></div>
            <div class="phil reveal" style="--d:2"><h3>Starting again is allowed.</h3><p>A hard day never wipes your history or badges. You can begin again whenever you’re ready.</p></div>
          </div>
        </div>
      </section>

      <section class="sec sec-teen" id="teens">
        <div class="container">
          <div class="sec-head reveal">
            <span class="eyebrow">For teens</span>
            <h2>Want to quit, but too embarrassed to ask for help?</h2>
            <p class="muted lead">That feeling is more common than you’d think. You can start here, quietly — no real name, no school, no one watching. ${B.store.remote() ? 'Nobody at school, at home or among your friends can see what you do here.' : 'Nothing you do here leaves your device.'}</p>
          </div>
          <div class="feat-grid">
            <article class="feat reveal"><div class="feat-ic">${icon('lock')}</div><h3>Start in private</h3><p class="muted">Use a nickname, or try the demo without an account. Nothing is shared with friends, school or family.</p></article>
            <article class="feat reveal" style="--d:1"><div class="feat-ic">${icon('buoy')}</div><h3>Get through tonight</h3><p class="muted">When an urge hits, SOS gives you something to do for the next few minutes — no explaining needed.</p></article>
            <article class="feat reveal" style="--d:2"><div class="feat-ic">${icon('users')}</div><h3>Find your person, at your pace</h3><p class="muted">When you’re ready, we help you work out who to tell and what to say. One trusted adult makes quitting easier.</p></article>
          </div>
          <div class="teen-cta reveal">
            <a href="#/teens" class="btn btn-primary btn-lg">Read the teen guide ${icon('arrow-right')}</a>
            ${usr ? '' : html`<button class="btn btn-outline btn-lg" id="teen-demo">Try it privately</button>`}
          </div>
          <p class="teen-note reveal"><b>BREATH is for ages 14 and older for now.</b> It can be your private first step — it isn’t meant to replace people. If things ever feel too heavy, 청소년전화 1388 is free and open 24 hours.</p>
        </div>
      </section>

      <section class="sec" id="support">
        <div class="container">
          <div class="support-card reveal">
            <div>
              <span class="eyebrow">Support</span>
              <h2>You don’t have to do this alone.</h2>
              <p class="muted lead">BREATH is a self-help tool, not a replacement for professional care. Free, confidential counseling is available in Korea any time you want to talk to a person.</p>
            </div>
            <div class="support-links">
              <a class="support-item" href="tel:1544-9030">${icon('phone')}<span><b>금연상담전화 1544-9030</b><small>Free quit-line</small></span></a>
              <a class="support-item" href="https://www.nosmokeguide.go.kr/" target="_blank" rel="noopener noreferrer">${icon('globe')}<span><b>nosmokeguide.go.kr</b><small>Official quit-smoking guide</small></span></a>
            </div>
          </div>
        </div>
      </section>

      <section class="final on-dark">
        <div class="hero-bg" aria-hidden="true"></div>
        <div class="container final-in reveal">
          <h2>Your next chapter starts<br>with one breath.</h2>
          <div class="final-cta">
            <a href="${cta}" class="btn btn-primary btn-lg">Get Started ${icon('arrow-right')}</a>
            ${usr ? '' : html`<button class="btn btn-outline btn-lg" id="try-demo">Explore the demo</button>`}
          </div>
          <p class="age14"><b>14+</b><span>BREATH is for ages 14 and older for now.</span></p>
        </div>
      </section>

      <footer class="lfoot">
        <div class="container lfoot-in">
          <div><div class="lfoot-logo">${u.logo()}</div><p class="muted small">Take a breath. Take back control.</p></div>
          <nav class="lfoot-links" aria-label="Footer">
            <a href="#how" data-scroll="#how">How it works</a><a href="#why" data-scroll="#why">Why BREATH</a><a href="${location.protocol === 'file:' ? 'about/index.html' : 'about/'}">About BREATH</a><a href="#/teens">For teens</a><a href="#/privacy">Privacy</a><a href="#/login">Log in</a>
          </nav>
        </div>
        <div class="container lfoot-contact">
          <div class="lfoot-made">
            <div class="label">Made by</div>
            ${B.ui.credits()}
          </div>
          <div class="lfoot-talk">
            <div class="label">Feedback, requests or questions?</div>
            <p class="small muted">Tell me what helped, what didn’t, or what you wish BREATH could do. I read every message.</p>
            ${B.ui.contactLinks()}
            <p class="lfoot-mail"><a href="mailto:${B.cfg.contactEmail}">${B.cfg.contactEmail}</a></p>
            <p class="xs muted">Please don’t put health details or personal information in an email. This is not an emergency line — if you are in crisis, call 1388 (youth) or 119.</p>
          </div>
        </div>
        <div class="container"><p class="xs muted lfoot-note">BREATH offers general information and self-help tools. It does not provide medical advice, diagnosis or treatment. If you are in crisis, contact local emergency services (Korea: 119 / 112).</p></div>
      </footer>
    </div>`.s;

    // nav on scroll
    const nav = u.$('#lnav');
    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 24);
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
    // mobile menu
    const burger = u.$('#burger'), sheet = u.$('#lsheet');
    burger.addEventListener('click', () => { const open = sheet.hidden; sheet.hidden = !open; burger.setAttribute('aria-expanded', String(open)); nav.classList.toggle('menu-open', open); });
    sheet.addEventListener('click', (e) => { if (e.target.closest('a')) { sheet.hidden = true; nav.classList.remove('menu-open'); } });
    // orb
    const word = u.$('#orb-word');
    const o = B.orb(u.$('#orb'), { onPhase: (ph) => { word.textContent = ph === 'in' ? 'Breathe in' : 'Breathe out'; word.dataset.ph = ph; } });
    // personalization demo
    const card = u.$('#why-card');
    const show = (k) => {
      const s = B.plan.STRATEGY[k];
      card.innerHTML = html`<div class="why-card-in"><div class="why-card-ic">${icon(s.icon)}</div><div><div class="eyebrow">Your BREATH plan would start with</div><h3>${s.title}</h3><p class="muted">${s.body}</p><div class="chips">${s.tools.map((t) => html`<span class="tag tag-ok">${t}</span>`)}</div></div></div>`.s;
      card.firstElementChild.classList.remove('swap'); void card.offsetWidth; card.firstElementChild.classList.add('swap');
    };
    show('stress');
    u.$('#why-chips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      u.$$('#why-chips .chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
      show(b.dataset.k);
    });
    ['#try-demo', '#teen-demo'].forEach((sel) => { const d = u.$(sel); if (d) d.addEventListener('click', () => { B.store.guest(); B.go('#/onboarding'); }); });

    return () => { window.removeEventListener('scroll', onScroll); o.destroy(); };
  }

  B.route('/', { layout: 'plain', title: '', cls: 'v-landing', page });
  // deep link used by about.html ("Try BREATH"): start a demo session right away, no sign-up
  B.route('/try', { layout: 'plain', title: '', page: () => { if (!B.store.user()) B.store.guest(); B.go('#/dashboard'); } });
})();
