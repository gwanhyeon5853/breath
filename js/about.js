/* BREATH — about page: language toggle (KO default markup, EN dictionary), reveal on scroll, credits + contact from js/config.js */
(function () {
  'use strict';
  const root = document.documentElement;
  root.classList.add('js');
  const cfg = window.BREATH_CONFIG || {};
  const KEY = 'breath.lang'; // same key as the app, so the choice carries over

  /* Korean is written in the HTML; English lives here. Keys match data-i attributes. */
  const EN = {
    'skip': 'Skip to content',
    'nav.what': 'About', 'nav.meet': 'My Vape', 'nav.facts': 'Facts', 'nav.how': 'How it starts', 'nav.teens': 'For teens',
    'cta.try': 'Try BREATH',
    'fg.a': 'Every day', 'fg.b': 'When it’s hard', 'fg.c': 'Learn & plan',
    'dock.what': 'About', 'dock.meet': 'My Vape', 'dock.facts': 'Facts', 'dock.how': 'Start', 'dock.try': 'Try it',
    'hero.pill': 'Turn your vape into a character — and beat it, one day at a time',
    'hero.sub': 'Urges pass.<br>With your own vape character, one breath at a time.',
    'hero.meet': 'Meet your vape',
    'hud.streak': '7-day streak',
    'hero.note': 'Look around without signing up · Free · Your records stay on your device',
    'age.note': 'BREATH is for ages 14 and older for now.',
    'what.h': 'You don’t have to<br>white-knuckle it',
    'what.lead': 'BREATH is a web app that helps people quitting vaping ride out urges, understand their own patterns, and build up one day at a time. Now your vape becomes a character that fights alongside you.',
    'f0.t': 'My Vape', 'f0.d': 'Turn the vape you’re leaving behind into a character. It checks in every day, cracks as you do the work, and shatters on your goal day.', 'tag.new': 'NEW',
    'fL.t': 'Today’s checklist', 'fL.d': 'Changes every day around your triggers. Tick one and your character takes a hit',
    'f8.t': 'Collect badges', 'f8.d': '9 of them, from First Step to Vape Shattered',
    'f1.t': 'Craving SOS', 'f1.d': 'Get through a few minutes with breathing, a timer or a small activity',
    'f2.t': 'Talk to the coach', 'f2.d': 'No judgment — it listens and finds what you can do right now',
    'f3.t': 'Daily check-in', 'f3.d': 'Log your mood and urges in 30 seconds',
    'f4.t': 'My journey', 'f4.d': 'Streaks, money and time saved, a calendar, insights',
    'f5.t': 'Learn', 'f5.d': 'Facts about your body, 30 articles, links to official sources',
    'f6.t': 'Teen guide', 'f6.d': 'A quiet way to start when it’s hard to say out loud',
    'f7.t': 'Your own plan', 'f7.d': 'A starting plan shaped around your triggers — stress, work or school, anxiety, nights…',
    'what.fine': 'BREATH is not a medical service. It doesn’t diagnose or prescribe, and points you to the quit-line (1544-9030 in Korea) when you need a person.',
    'facts.h': 'No scare tactics.<br>Just the facts.',
    'facts.lead': 'Only what official health agencies say, with sources. When something isn’t known, we say so.',
    'fa1.t': 'It’s not just water vapor', 'fa1.d': 'The aerosol can contain nicotine, chemicals and very small particles.',
    'fa2.t': 'Your heart works harder each time', 'fa2.d': 'Nicotine raises your heart rate and blood pressure every time you take it.',
    'fa3.t': 'Urges pass', 'fa3.d': 'Most urges peak and fade within minutes.',
    'facts.fine': '“Less harmful than cigarettes” is not the same as “safe.” Long-term effects are still being studied.',
    'how.h': 'Start small',
    's1.t': 'Look around', 's1.d': 'Try the demo first, no sign-up.',
    's2.t': 'Your story', 's2.d': 'Answer a few questions. You can skip any of them.',
    's3.t': 'Your plan', 's3.d': 'A starting plan built around your triggers, and a goal in days.',
    's4.t': 'Meet your vape', 's4.d': 'Pick a shape, colour and flavour to turn your vape into a character. You can do it later.',
    's5.t': 'One day at a time', 's5.d': 'Answer your character’s questions and tick the checklist. Tap SOS when an urge hits.',
    'safe.h': 'Safety and privacy',
    'sa1.t': 'We don’t ask', 'sa1.d': 'A nickname is enough. No real name, school, phone number, address or birth date.',
    'sa2.t': 'Records stay on your device', 'sa2.d': 'This version has no server: check-ins, chats and your character are saved only in this browser. You can download or delete them in Settings.',
    'sa3.t': 'Never used for ads', 'sa3.d': 'Your chats and mood records are never used for advertising or sold.',
    'sa4.t': 'A person, when it’s hard', 'sa4.d': 'In a crisis it points you to people: youth line 1388 · quit-line 1544-9030 · emergency 119 (Korea).',
    'g.pill': 'NEW · Quit like a game', 'g.h': 'Meet your vape',
    'g.lead': 'Turn the vape you’re leaving behind into a character. It talks to you every day, takes a hit each time you finish a checklist item, cracks — and shatters on your goal day. Try it below.',
    'g.s1': '1 · Make it yours', 'g.s2': '2 · Today’s checklist', 'g.s2d': 'Every item you tick lands a hit on your character (−1 HP).',
    'l1.t': 'Make it', 'l1.d': '6 shapes, 44 colours, 13 flavours and a name. Make it look like the one you used.',
    'l2.t': 'It talks to you', 'l2.d': 'Each visit it asks about your day, how often you vaped, cravings and how quitting feels. Answers are saved to your check-in.',
    'l3.t': 'Hit it, one at a time', 'l3.d': 'One checklist item is −1 HP; each day that passes is −7 HP. The D-day and its cheer change daily.',
    'l4.t': 'Shatter!', 'l4.d': 'On your goal day it breaks with a K.O. and you earn the “Vape Shattered” badge. A tougher challenger can follow.',
    'y.h': 'Why play it like a game?',
    'y1.t': 'Progress you can see', 'y1.d': 'Instead of just a number of days, your character’s face and cracks show what you did today.',
    'y2.t': 'Small things add up', 'y2.d': 'One checklist item is one hit. It doesn’t have to be perfect — one today is enough.',
    'y3.t': 'No scolding', 'y3.d': 'A slip has no penalty. Only the HP lost to days comes back; the hits you landed stay.',
    'y.fine': 'The game is just a way to help you stay motivated. HP is a game score, not a health measure, and nothing here promises you will quit or any medical effect.',
    'g.cta': 'Meet your vape for real', 'g.ctanote': 'You can build it right away in the demo — no sign-up.',
    'ft.h': 'Log in, and<br>all of this is yours', 'ft.lead': 'The no-sign-up demo has all of it too.',
    'c1.t': 'My Vape (the game)',
    'c1.a': 'Turn your vape into a character — 6 shapes, 44 colours plus mix-your-own, 13 flavours',
    'c1.b': 'D-day and HP, with a cheer that changes every day',
    'c1.c': 'Four quick daily questions, asked each visit',
    'c1.d': 'Cracks and changing faces — then a K.O. on goal day',
    'c1.e': 'Take on a tougher challenger next',
    'c2.t': 'Today’s checklist',
    'c2.a': '6–7 ideas picked from your triggers and recent check-ins',
    'c2.b': 'Want to vape? Chocolate, a jelly, breathing, a walk…',
    'c2.c': 'Tick one and it clears — your character takes a hit',
    'c2.d': 'Swap any idea for a different one',
    'c3.t': 'When it’s hard',
    'c3.a': 'Craving SOS — breathing, a timer, small activities',
    'c3.b': 'Chat with the coach (Korean or English)',
    'c3.c': 'A 2-minute reality check',
    'c3.d': 'Teen guide and where to find help',
    'c4.t': 'Records that add up',
    'c4.a': 'A 30-second daily check-in',
    'c4.b': 'Streaks, money and time saved, a calendar',
    'c4.c': 'Insights about your own patterns',
    'c4.d': '9 badges — from First Step to Vape Shattered',
    'c5.t': 'Learn',
    'c5.a': 'Facts about your body, without scare tactics',
    'c5.b': '30 articles and links to official sources',
    'c5.c': 'A “Did you know?” fact each day',
    'c6.t': 'Made yours',
    'c6.a': 'Korean · English',
    'c6.b': 'A daily check-in reminder',
    'c6.c': 'Turn coach personalisation on or off',
    'c6.d': 'Download or delete your data — it stays on your device',
    'q7.q': 'Is the My Vape character an AI?',
    'q7.a': 'No. Its lines and questions are picked by built-in rules on your own device, which keeps it free and private. Its look and your progress are saved only in this browser.',
    'q8.q': 'What happens if I slip?',
    'q8.a': 'There’s no penalty. If you choose “Start again today”, only the HP taken by days comes back, and the hits you landed on the checklist stay. It never restarts on its own.',
    'q9.q': 'Will playing the game make me quit?',
    'q9.a': 'It can’t promise that. The game makes what you did today visible, to help with motivation. HP is a game score, not a health measure, and nothing here promises a medical effect.',
    'q10.q': 'Won’t picking a flavour make me want to vape?',
    'q10.a': 'A flavour only changes your character’s colour and personality. It never uses a brand or candy name, and the character never says anything that pushes you to vape.',
    'faq.h': 'Frequently asked questions',
    'q1.q': 'Does BREATH replace a doctor or treatment?',
    'q1.a': 'No. It offers general information and self-help tools. It doesn’t diagnose or prescribe. Talk to a doctor or pharmacist about medication or nicotine replacement.',
    'q2.q': 'Is it really free? Do I need to sign up?',
    'q2.a': 'This version is free. You can look around with the demo without signing up. If you do sign up, it only uses a nickname, a login email and a password.',
    'q3.q': 'Is the coach a real AI?',
    'q3.a': 'In this version the coach answers on your own device using built-in rules. That keeps it free and private, but it can do less than a real AI. It is built so a live AI can be connected later.',
    'q4.q': 'Can teenagers use it?',
    'q4.a': 'Yes, if you’re 14 or older. BREATH can’t be used by anyone under 14 yet. There is a separate teen guide for when it’s hard or embarrassing to ask for help. BREATH doesn’t replace people — when you’re ready, try talking to a trusted adult too.',
    'q5.q': 'Where are my records stored?',
    'q5.a': 'Only in your device’s browser for now. They disappear if you clear browser data or switch devices, so download a copy in Settings.',
    'q6.q': 'Does it work on my phone?',
    'q6.a': 'Yes. It runs in the browser on phones and computers with the same screens.',
    'cta.h': 'Start again<br>with one breath',
    'cta.sub': 'You can look around first, without signing up. You can even create your vape character right away.',
    'cta.signup': 'Sign up',
    'cta.home': 'Go to the BREATH app home',
    'foot.contact': 'Feedback & contact',
    'foot.mailnote': 'Please don’t put health details or personal information in an email. This is not an emergency line.',
    'foot.privacy': 'Privacy policy', 'foot.teens': 'Teen guide', 'foot.app': 'BREATH app',
    'foot.fine': 'BREATH is for ages 14 and older for now. BREATH offers general information and self-help tools. It does not provide medical advice, diagnosis or treatment. If you are in crisis, contact local emergency services (Korea: 119 / 112).',
    'credit.developer': 'Developer', 'credit.idea': 'Idea', 'credit.design': 'Design',
    'mail.subject': '[BREATH] Feedback or question',
  };
  const KO_EXTRA = { 'credit.developer': '개발자', 'credit.idea': '아이디어', 'credit.design': '디자인', 'mail.subject': '[BREATH] 의견 · 문의' };

  /* Once the account server is switched on (config apiBase), these lines describe saving to an account instead of "this browser only". */
  const ACCT = {
    'hero.note': ['가입 없이 둘러볼 수 있어요 · 무료 · 계정을 만들면 어느 기기에서든 이어서 써요', 'Look around without signing up · Free · An account lets you continue on any device'],
    'c6.d': ['내 데이터 내려받기·삭제', 'Download or delete your data'],
    'sa2.t': ['기록은 내 계정에', 'Your records live in your account'],
    'sa2.d': ['계정을 만들면 체크인과 내 캐릭터가 BREATH 서버에 안전하게 저장돼서 어느 기기에서든 이어서 쓸 수 있어요. 코치와의 대화는 이 기기에만 남아요. 가입 없이 둘러볼 때는 이 브라우저에만 저장돼요. 설정에서 내려받거나 지울 수 있어요.', 'With an account, your check-ins and character are saved on BREATH’s server, so you can continue on any device. Chats with the coach stay on this device. If you just look around, everything stays in this browser. You can download or delete it all in Settings.'],
    'q2.a': ['지금 버전은 무료예요. 가입 없이 데모로 둘러볼 수 있고, 가입할 때는 닉네임, 로그인용 이메일, 비밀번호, 연령대(만 14–17세 또는 만 18세 이상)만 써요.', 'This version is free. You can look around with the demo without signing up. If you do sign up, it only asks for a nickname, a login email, a password and an age group (14–17 or 18+).'],
    'q5.a': ['계정을 만들면 기록이 BREATH 서버에 저장돼서 다른 기기에서 로그인해도 이어서 쓸 수 있어요. 코치와의 대화는 언제나 이 기기에만 남아요. 가입 없이 둘러보는 경우에는 이 브라우저에만 저장돼요. 설정에서 내려받거나 계정과 함께 지울 수 있어요.', 'With an account, your records are saved on BREATH’s server, so you can log in on another device and continue. Chats with the coach always stay on this device. If you just look around, records stay in this browser. You can download them or delete them with your account in Settings.'],
    'q7.a': ['아니요. 대사와 질문은 내 기기 안에 정해진 규칙으로 골라요. 그래서 무료이고 비공개예요. 캐릭터의 모습과 진행도는 계정에 저장돼요(가입 없이 둘러볼 때는 이 브라우저에만).', 'No. Its lines and questions are picked by built-in rules on your own device, which keeps it free and private. Its look and your progress are saved to your account (or only in this browser if you’re just looking around).'],
  };

  const els = Array.from(document.querySelectorAll('[data-i]'));
  els.forEach((el) => { el.__ko = el.innerHTML; });
  if (cfg.apiBase) els.forEach((el) => { const o = ACCT[el.dataset.i]; if (o) { el.__ko = o[0]; EN[el.dataset.i] = o[1]; } });
  const t = (key, lang) => (lang === 'en' ? EN[key] : (KO_EXTRA[key] || null));

  let lang = 'ko';
  function detect() {
    try { const s = localStorage.getItem(KEY); if (s === 'ko' || s === 'en') return s; } catch (e) { /* private mode */ }
    return /^ko/i.test(navigator.language || '') ? 'ko' : 'en';
  }
  function setLang(l, persist) {
    lang = l === 'en' ? 'en' : 'ko';
    root.lang = lang;
    els.forEach((el) => { const v = lang === 'en' ? EN[el.dataset.i] : el.__ko; if (v != null) el.innerHTML = v; });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    document.title = lang === 'en' ? 'BREATH — About the vape-quitting companion' : 'BREATH — 전자담배 끊기 도우미 소개';
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.content = lang === 'en' ? 'BREATH is a calm companion for people who want to quit vaping: turn your vape into a character you beat day by day, ride out urges and understand your patterns.' : 'BREATH는 전자담배를 끊고 싶은 사람을 위한 조용한 동반자예요. 내 전담을 캐릭터로 만들어 하루씩 이겨 가고, 충동을 넘기고, 내 패턴을 이해해요.';
    fillFooter();
    document.dispatchEvent(new CustomEvent('about:lang', { detail: lang }));   // the game section redraws its own text
    if (persist) { try { localStorage.setItem(KEY, lang); } catch (e) { /* ignore */ } }
  }
  document.querySelector('.lang').addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang, true); });

  /* credits + contact come from js/config.js so there is one place to edit */
  function fillFooter() {
    const c = cfg.credits || {};
    const label = (k) => (lang === 'en' ? EN[k] : KO_EXTRA[k]);
    const ul = document.getElementById('credits');
    ul.innerHTML = '';
    [['credit.developer', c.developer], ['credit.idea', c.idea], ['credit.design', c.design]].forEach(([k, name]) => {
      if (!name) return;
      const li = document.createElement('li');
      const s = document.createElement('span'); s.textContent = label(k);
      const b = document.createElement('b'); b.textContent = name;
      li.append(s, b); ul.append(li);
    });
    const mail = document.getElementById('mail');
    if (cfg.contactEmail) {
      mail.textContent = cfg.contactEmail;
      mail.href = 'mailto:' + cfg.contactEmail + '?subject=' + encodeURIComponent(label('mail.subject'));
    } else { mail.hidden = true; }
  }

  setLang(detect(), false);

  /* reveal on scroll */
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets = Array.from(document.querySelectorAll('.panel, .sheet .box, .cards'));
  if (reduced || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('in', 'seen'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in', 'seen'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    targets.forEach((el) => io.observe(el));
    // the hero is visible on load
    const hero = document.querySelector('.hero .panel'); if (hero) hero.classList.add('in');
  }

  /* phone dock: highlight the section that is currently on screen */
  (function dockActive() {
    const dock = document.getElementById('dock'); if (!dock) return;
    const map = [['what', 'what'], ['meet', 'meet'], ['facts', 'facts'], ['how', 'how']];
    const links = {}; dock.querySelectorAll('[data-dock]').forEach((a) => { links[a.dataset.dock] = a; });
    let ticking = false;
    function update() {
      ticking = false;
      const line = innerHeight * 0.4; let cur = '';
      map.forEach(([id, key]) => { const e = document.getElementById(id); if (e && e.getBoundingClientRect().top <= line) cur = key; });
      /* after "how" the page moves on to features/FAQ/CTA: stop highlighting */
      const feat = document.getElementById('features');
      if (cur === 'how' && feat && feat.getBoundingClientRect().top <= line) cur = '';
      Object.keys(links).forEach((k) => links[k].classList.toggle('on', k === cur));
    }
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update); update();
  })();
})();
