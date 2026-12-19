/* BREATH — intro page (about/): language toggle (Korean is in the markup, English in the EN dictionary below), credits + contact from js/config.js, and the start-up of the scroll behaviours and the 3D stage */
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
    'nav.meet': 'My Vape', 'nav.inside': 'Features', 'nav.how': 'How to start', 'nav.safe': 'Safety', 'nav.faq': 'FAQ', 'nav.login': 'Log in',
    'cta.try': 'Try BREATH', 'dock.try': 'Try it',
    'hero.sub': 'A free web app for people<br>who want to quit vaping.',
    'hero.meet': 'Meet your vape',
    'hero.note': 'Look around for free, without signing up. Your records stay on your device.',
    'age.note': 'BREATH is for ages 14 and older for now.',
    /* 01 · the studio */
    'e.play': 'Try it',
    'm0.h': 'Meet<br>your vape',
    'g.lead': 'Turn the vape you used into a character. Each time you finish a checklist item it takes a hit and cracks. On your goal day it shatters.',
    'g.tip': 'Drag to spin it, tap for a trick.',
    'm1.t': 'Type', 'm1.h': 'What does it look like?', 'm1.d': 'Pick one of seven. Give it a name too.',
    'm2.t': 'Flavour', 'm2.h': 'Which flavour?', 'm2.d': 'All 54 are 3D. Flavours are decoration only.',
    'm3.t': 'Colour', 'm3.h': 'Which colour?', 'm3.d': '56 solid colours and 24 two-tones. Nothing you like? Mix your own.',
    'm4.t': 'Pattern', 'm4.h': 'Pattern & details', 'm4.d': 'Seventeen finishes, from stripes and hearts to marble and holographic, plus a detail colour for the band, button and ring.', 'm4.l': 'Detail colour', 'm4.ls': 'band, button, ring',
    'm5.t': 'Day by day', 'm5.h': 'Let the days pass', 'm5.d': 'Every item you tick lands a hit. Every day that passes takes more HP.',
    'g.fine': 'The game is just a way to help you stay motivated. HP is a game score, not a health measure. Flavours and colours are decoration. Nothing here pushes you to vape, promises you will quit, or claims a medical effect.',
    /* 02 · what is inside */
    'e.inside': 'Features',
    'inside.h': 'Here’s what’s<br>inside the app',
    'inside.lead': 'Six of the things you’ll use most.',
    'f1.t': 'Craving SOS', 'f1.h': 'Urge coming?<br>Start here', 'f1.d': 'One tap opens guided breathing, a timer and a short activity.',
    'f2.t': 'Home', 'f2.h': 'Today’s tasks,<br>all in one place', 'f2.d': 'Today’s checklist, the 30-second check-in and your days kept, on one screen.',
    'f3.t': 'Coach', 'f3.h': 'Want to talk?<br>Ask the coach', 'f3.d': 'It answers on your own device, using set rules. It isn’t a real AI, so it can do less.',
    'f4.t': 'My Journey', 'f4.h': 'See your days<br>add up', 'f4.d': 'A calendar, milestones, badges and your patterns, all built from your own entries.',
    'f5.t': 'Learn', 'f5.h': 'Short reads<br>and 1-minute games', 'f5.d': 'Short pieces on nicotine, cravings and withdrawal, with sources to check. There are card and quiz games that take a minute, too.',
    'f6.t': 'Support', 'f6.h': 'Get help<br>when you need it', 'f6.d': 'Free counseling lines, your own reasons for quitting, and a letter to your future self.',
    /* 03 · how it starts */
    'e.how': 'How to start', 'how.h': 'Here’s how to start',
    'how1.t': 'Look around first', 'how1.d': 'You can try every feature in the demo without signing up.',
    'how2.t': 'Answer a few questions', 'how2.d': 'Pick a quit date and how long your goal is. Skip anything you’d rather not answer.',
    'how3.t': 'Take it one day at a time', 'how3.d': 'Do one checklist item each day, and tap SOS when you want to vape.',
    /* 04 · what we keep to */
    'e.safe': 'Safety & privacy', 'safe.h': 'What we stick to',
    'sf1.t': 'We only use official sources', 'sf1.d': 'Each fact comes from a health agency, with its source.',
    'sf2.t': 'A nickname is enough', 'sf2.d': 'We don’t ask for your name, school or phone number, and never use your records for ads.',
    'sf3.t': 'For ages 14 and up', 'sf3.d': 'For now, people under 14 can’t use BREATH.',
    'sf4.t': 'Talk to a person when it’s hard', 'sf4.d': 'Counsellors at 1388 (youth) and 1544-9030 (quit line, Korea) will listen.',
    /* 05 · questions */
    'e.faq': 'FAQ', 'faq.h': 'Frequently asked questions',
    'q1.q': 'Does BREATH replace a doctor or treatment?',
    'q1.a': 'No. It offers general information and self-help tools. It doesn’t diagnose or prescribe. Talk to a doctor or pharmacist about medication or nicotine replacement.',
    'q2.q': 'Is it free? Do I need to sign up?',
    'q2.a': 'This version is free. You can look around with the demo without signing up. If you do sign up, it only uses a nickname, a login email and a password.',
    'q3.q': 'Is the coach a real AI?',
    'q3.a': 'No. It answers on your own device using set rules. That keeps it free and private, but it can do less than a real AI. Your My Vape character’s lines work the same way.',
    'q4.q': 'Where are my records stored?',
    'q4.a': 'Only in your device’s browser for now. They disappear if you clear browser data or switch devices, so download a copy in Settings.',
    'q5.q': 'What if I slip?',
    'q5.a': 'There’s no penalty. If you choose “Start again today”, only the HP taken by days comes back, and the hits you landed on the checklist stay. It never restarts on its own.',
    /* 06 · last screen */
    'e.start': 'Get started',
    'cta.h': 'Try it before<br>you sign up',
    'cta.sub': 'You can even make your vape character in the demo.',
    'cta.signup': 'Sign up', 'cta.have': 'Already have an account?', 'cta.login': 'Log in',
    /* footer */
    'foot.tag': 'A companion for quitting vaping',
    'foot.contact': 'Feedback & contact',
    'foot.mailnote': 'Please don’t put health details or personal information in an email. This is not an emergency line.',
    'foot.privacy': 'Privacy policy', 'foot.teens': 'Teen guide', 'foot.app': 'Log in to the BREATH app',
    'foot.fine': 'BREATH is for ages 14 and older for now. BREATH offers general information and self-help tools. It does not provide medical advice, diagnosis or treatment. If you are in crisis, contact local emergency services (Korea: 119 / 112).',
    'credit.developer': 'Developer', 'credit.idea': 'Idea', 'credit.design': 'Design',
    'mail.subject': '[BREATH] Feedback or question',
  };
  const KO_EXTRA = { 'credit.developer': '개발자', 'credit.idea': '아이디어', 'credit.design': '디자인', 'mail.subject': '[BREATH] 의견과 문의' };

  /* Once the account server is switched on (config apiBase), these lines describe saving to an account instead of "this browser only". */
  const ACCT = {
    'hero.note': ['가입 없이 무료로 둘러볼 수 있고, 계정을 만들면 어느 기기에서든 이어서 써요.', 'Look around for free, without signing up. An account lets you continue on any device.'],
    'q2.a': ['지금 버전은 무료예요. 가입 없이 데모로 둘러볼 수 있고, 가입할 땐 닉네임, 이메일, 비밀번호, 연령대(만 14–17세 또는 만 18세 이상)만 써요.', 'This version is free. You can look around with the demo without signing up. If you do sign up, it only asks for a nickname, a login email, a password and an age group (14–17 or 18+).'],
    'q4.a': ['계정을 만들면 기록이 BREATH 서버에 저장돼서 다른 기기에서도 이어 쓸 수 있어요. 코치와의 대화는 늘 이 기기에만 남고, 가입 없이 둘러볼 땐 이 브라우저에만 저장돼요. 설정에서 내려받거나 계정과 함께 지울 수 있어요.', 'With an account, your records are saved on BREATH’s server, so you can continue on another device. Chats with the coach always stay on this device, and without an account records stay in this browser. You can download them or delete them with your account in Settings.'],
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
    document.title = lang === 'en' ? 'BREATH — A free web app for quitting vaping' : 'BREATH — 전자담배 끊기 도우미 소개';
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.content = lang === 'en' ? 'BREATH is a free web app for people who want to quit vaping. Turn your vape into a character you beat day by day, and tap SOS when an urge hits.' : '전자담배를 끊으려는 사람을 위한 무료 웹 도우미, BREATH. 쓰던 전담을 캐릭터로 만들어 하루씩 이겨 가고, 충동이 오면 SOS를 눌러요.';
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

  /* scroll behaviours (header, reveal, sticky step lists, rail) + the 3D stage */
  if (window.BREATH && BREATH.site) BREATH.site.init(document);
  if (window.BREATH && BREATH.stage) {
    const st = BREATH.stage.start({ base: '../' }), film = window.BreathIntro;       // the loading screen (js/intro.js): while it is up the 3D scene waits, then builds itself as it lifts
    if (film && film.active && st.hold) st.hold();
    st.ready.then((ok) => { if (ok && st.refresh) st.refresh(); if (film) film.stageReady(); });
    if (film) film.onReveal(() => { if (st.entry) st.entry(); });
  }
})();
