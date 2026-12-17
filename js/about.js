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
    'cue': 'Scroll', 'r.top': 'Top', 'r.start': 'Start',
    'e.what': 'What is BREATH', 'e.play': 'Try it', 'e.how': 'How it starts', 'e.safe': 'Safety & privacy', 'e.faq': 'FAQ',
    'nav.what': 'About', 'nav.meet': 'My Vape', 'nav.how': 'How it starts', 'nav.safe': 'Safety', 'nav.teens': 'For teens',
    'cta.try': 'Try BREATH',
    'dock.what': 'About', 'dock.meet': 'My Vape', 'dock.how': 'Start', 'dock.safe': 'Safety', 'dock.try': 'Try it',
    'hero.pill': 'Turn your vape into a character — and beat it, one day at a time',
    'hero.sub': 'Urges pass.<br>With your own vape character, one breath at a time.',
    'hero.meet': 'Meet your vape',
    'hero.note': 'Look around without signing up · Free · Your records stay on your device',
    'age.note': 'BREATH is for ages 14 and older for now.',
    'what.h': 'You don’t have to<br>white-knuckle it',
    'what.lead': 'BREATH is a web app that helps people quitting vaping ride out urges, understand their own patterns, and build up one day at a time.',
    'p1.t': 'My Vape', 'p1.d': 'Turn the vape you’re leaving behind into a character. It cracks as you do the work and shatters on your goal day.',
    'p2.t': 'A little every day', 'p2.d': 'Today’s checklist and a 30-second check-in. When it’s hard, Craving SOS and the coach are right there.',
    'p3.t': '1-minute mini games', 'p3.d': 'Cards, quizzes and would-you-rather games — learn something new in a minute.',
    'what.fine': 'BREATH is not a medical service. It doesn’t diagnose or prescribe, and points you to the quit-line (1544-9030 in Korea) when you need a person.',
    'p1.h': 'Your vape<br>becomes a character', 'p2.h': 'A little each day,<br>no pressure', 'p3.h': 'One minute,<br>one new thing',
    'g.lead': 'Turn the vape you’re leaving behind into a character. Every checklist item you finish lands a hit, it cracks — and shatters on your goal day.',
    'g.tip': 'Drag it to spin it, tap it to make it do tricks.',
    'm0.h': 'Meet<br>your vape',
    'm1.t': 'Type', 'm1.h': 'What does it look like?', 'm1.d': 'Pick one of seven. Give it a name too.',
    'm2.t': 'Flavour', 'm2.h': 'Which flavour?', 'm2.d': 'All 54 are 3D. Flavours are decoration only.',
    'm3.t': 'Colour', 'm3.h': 'Which colour?', 'm3.d': '56 solid colours and 14 two-tones. Nothing you like? Mix your own.',
    'm4.t': 'Pattern', 'm4.h': 'Pattern & details', 'm4.d': 'Nine finishes — stripes, dots, carbon and more — plus a detail colour for the band, button and ring.', 'm4.l': 'Detail colour', 'm4.ls': 'band · button · ring',
    'm5.t': 'Day by day', 'm5.h': 'Let the days pass', 'm5.d': 'Every item you tick lands a hit. Every day that passes takes more HP.',
    'g.fine': 'The game is just a way to help you stay motivated. HP is a game score, not a health measure. Flavours and colours are decoration — nothing here pushes you to vape, promises you will quit, or claims a medical effect.',
    'nav.inside': 'Features', 'e.inside': 'What’s inside',
    'inside.h': 'Here’s what’s<br>inside the app',
    'inside.lead': 'Ten parts of the app, one at a time. Just keep scrolling.',
    'in1.t': 'Craving SOS', 'in2.t': 'Home', 'in3.t': 'My Vape', 'in4.t': 'Mini games', 'in5.t': 'AI Coach',
    'in6.t': 'Daily Check-in', 'in7.t': 'My Journey', 'in8.t': 'Learn &amp; Discover', 'in9.t': 'Support', 'in10.t': 'Settings &amp; Privacy',
    'f1.h': 'Tap once<br>when an urge hits', 'f1.d': 'Guided breathing, a timer and a quick activity appear right away.',
    'f2.h': 'Today,<br>at a glance', 'f2.d': 'Today’s checklist, your days kept and your goal, on one screen.',
    'f3.h': 'It cracks<br>as you go', 'f3.d': 'Turn the vape you used into a character. It shatters on your goal day. Tap it to spin it around in 3D.',
    'f4.h': 'Done in a<br>minute or two', 'f4.d': 'Cards, quizzes and match-ups. You finish knowing one true thing.',
    'f5.h': 'Want to talk?<br>Just say it', 'f5.d': 'No judgment. It answers calmly on your own device, using set rules.',
    'f6.h': '30 seconds<br>is enough', 'f6.d': 'Log your mood, your cravings and what helped.',
    'f7.h': 'See your days<br>add up', 'f7.d': 'A calendar, milestones, badges and your patterns, built only from your own records.',
    'f8.h': 'Short reads,<br>easy to follow', 'f8.d': 'Nicotine, cravings and withdrawal in short pieces, with sources and video links.',
    'f9.h': 'Help is there<br>when you need it', 'f9.d': 'Free counseling lines, your own reasons and a letter to your future self.',
    'f10.h': 'Your records,<br>your call', 'f10.d': 'You choose the check-in reminder, personal settings, and when to download or delete your records.',
    'how.h': 'Start small', 'how.lead': 'It’s easy. Just three steps.',
    's1.h': 'Look around<br>before you sign up', 's2.h': 'Just a few<br>questions', 's3.h': 'One day,<br>one step',
    's1.t': 'Look around', 's1.d': 'Try the demo first, no sign-up.',
    's2.t': 'Your story and plan', 's2.d': 'Answer a few questions and get a starting plan built around your triggers, with a goal in days. You can skip any of them.',
    's3.t': 'One day at a time', 's3.d': 'Tick the checklist, tap SOS when an urge hits, and play a mini game on a break. You can make your vape whenever you like.',
    'safe.h': 'No scare tactics.<br>Just the facts.', 'safe.lead': 'Four promises we keep.',
    'sa0.h': 'Only sources<br>you can check', 'sa1.h': 'A nickname<br>is all it takes', 'sa2.h': 'Your records<br>are yours', 'sa4.h': 'When it’s hard,<br>talk to a person',
    'sa0.t': 'Official sources only', 'sa0.d': 'Only public material from official health agencies, with sources. When something isn’t known, we say so.',
    'sa1.t': 'We don’t ask', 'sa1.d': 'A nickname is enough. No real name, school, phone number, address or birth date. Your chats and mood records are never used for ads.',
    'sa2.t': 'Records stay on your device', 'sa2.d': 'This version has no server: check-ins, chats and your character are saved only in this browser. You can download or delete them in Settings.',
    'sa4.t': 'A person, when it’s hard', 'sa4.d': 'In a crisis it points you to people: youth line 1388 · quit-line 1544-9030 · emergency 119 (Korea).',
    'safe.fine': '“Less harmful than cigarettes” is not the same as “safe.” BREATH is for ages 14 and older and is not medical advice.',
    'faq.h': 'Frequently asked questions', 'faq.lead': 'Short answers, one at a time.',
    'fq1.t': 'Medical care', 'fq2.t': 'Free &amp; sign-up', 'fq3.t': 'The coach', 'fq4.t': 'Teens', 'fq5.t': 'Your records', 'fq8.t': 'If you slip',
    'q1.q': 'Does BREATH replace a doctor or treatment?',
    'q1.a': 'No. It offers general information and self-help tools. It doesn’t diagnose or prescribe. Talk to a doctor or pharmacist about medication or nicotine replacement.',
    'q2.q': 'Is it really free? Do I need to sign up?',
    'q2.a': 'This version is free. You can look around with the demo without signing up. If you do sign up, it only uses a nickname, a login email and a password.',
    'q3.q': 'Is the coach a real AI?',
    'q3.a': 'In this version the coach answers on your own device using built-in rules. That keeps it free and private, but it can do less than a real AI. Your My Vape character’s lines work the same way.',
    'q4.q': 'Can teenagers use it?',
    'q4.a': 'Yes, if you’re 14 or older. BREATH can’t be used by anyone under 14 yet. There is a separate teen guide for when it’s hard or embarrassing to ask for help. BREATH doesn’t replace people. When you’re ready, try talking to a trusted adult too.',
    'q5.q': 'Where are my records stored?',
    'q5.a': 'Only in your device’s browser for now. They disappear if you clear browser data or switch devices, so download a copy in Settings.',
    'q8.q': 'What happens if I slip?',
    'q8.a': 'There’s no penalty. If you choose “Start again today”, only the HP taken by days comes back, and the hits you landed on the checklist stay. It never restarts on its own.',
    'e.start': 'Get started',
    'cta.h': 'Start again<br>with one breath',
    'cta.sub': 'You can look around first, without signing up. You can even create your vape character right away.',
    'cta.signup': 'Sign up',
    'cta.home': 'Go to the BREATH app home',
    'foot.tag': 'Take a breath. Take back control.',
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
    'sa2.t': ['기록은 내 계정에', 'Your records live in your account'],
    'sa2.d': ['계정을 만들면 체크인과 내 캐릭터가 BREATH 서버에 저장돼서 어느 기기에서든 이어 쓸 수 있어요. 코치와의 대화는 이 기기에만 남고, 가입 없이 둘러볼 땐 이 브라우저에만 저장돼요. 설정에서 내려받거나 지울 수 있어요.', 'With an account, your check-ins and character are saved on BREATH’s server, so you can continue on any device. Chats with the coach stay on this device, and without an account everything stays in this browser. You can download or delete it all in Settings.'],
    'q2.a': ['지금 버전은 무료예요. 가입 없이 데모로 둘러볼 수 있고, 가입할 땐 닉네임, 이메일, 비밀번호, 연령대(만 14–17세 또는 만 18세 이상)만 써요.', 'This version is free. You can look around with the demo without signing up. If you do sign up, it only asks for a nickname, a login email, a password and an age group (14–17 or 18+).'],
    'q5.a': ['계정을 만들면 기록이 BREATH 서버에 저장돼서 다른 기기에서도 이어 쓸 수 있어요. 코치와의 대화는 늘 이 기기에만 남고, 가입 없이 둘러볼 땐 이 브라우저에만 저장돼요. 설정에서 내려받거나 계정과 함께 지울 수 있어요.', 'With an account, your records are saved on BREATH’s server, so you can continue on another device. Chats with the coach always stay on this device, and without an account records stay in this browser. You can download them or delete them with your account in Settings.'],
  };

  const els = Array.from(document.querySelectorAll('[data-i]'));
  els.forEach((el) => { el.__ko = el.innerHTML; });
  if (cfg.apiBase) els.forEach((el) => { const o = ACCT[el.dataset.i]; if (o) { el.__ko = o[0]; EN[el.dataset.i] = o[1]; } });
  const t = (key, lang) => (lang === 'en' ? EN[key] : (KO_EXTRA[key] || null));
  /* screen-reader labels: the markup holds the English text, Korean is swapped in */
  const ARIA_KO = { 'Features': '기능', 'Steps': '단계', 'Sections': '페이지 구간', 'Page sections': '페이지 구간', 'Language': '언어', 'Type': '종류', 'Colour': '색', 'Your vape character': '내 vape 캐릭터', 'Credits': '만든 사람', 'Footer': '푸터' };
  const labelled = Array.from(document.querySelectorAll('[aria-label]')).filter((el) => ARIA_KO[el.getAttribute('aria-label')]);
  labelled.forEach((el) => { el.__en = el.getAttribute('aria-label'); });

  let lang = 'ko';
  function detect() {
    try { const s = localStorage.getItem(KEY); if (s === 'ko' || s === 'en') return s; } catch (e) { /* private mode */ }
    return /^ko/i.test(navigator.language || '') ? 'ko' : 'en';
  }
  function setLang(l, persist) {
    lang = l === 'en' ? 'en' : 'ko';
    root.lang = lang;
    els.forEach((el) => { const v = lang === 'en' ? EN[el.dataset.i] : el.__ko; if (v != null) el.innerHTML = v; });
    labelled.forEach((el) => el.setAttribute('aria-label', lang === 'en' ? el.__en : ARIA_KO[el.__en]));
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

  /* flat art for browsers without WebGL */
  const hero = document.getElementById('top');
  if (hero && window.BREATH && BREATH.site) hero.insertAdjacentHTML('beforeend', BREATH.site.fallbackArt());

  /* scroll behaviours (header, reveal, sticky step lists, rail, dock) + the 3D stage */
  if (window.BREATH && BREATH.site) BREATH.site.init(document);
  if (window.BREATH && BREATH.stage) {
    const st = BREATH.stage.start({ base: '../' }), film = window.BreathIntro;       // the opening film (js/intro.js): while it plays the 3D scene waits, then builds itself as the film lifts
    if (film && film.active && st.hold) st.hold();
    st.ready.then((ok) => { if (ok && st.refresh) st.refresh(); if (film) film.stageReady(); });
    if (film) film.onReveal(() => { if (st.entry) st.entry(); });
  }
})();
