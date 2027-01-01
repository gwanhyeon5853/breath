/* BREATH — one search for the whole app, like the search in the Mac's System Settings: type one word and everything that goes with it
   comes up in one list (the features and settings, the Learn articles, the quick SOS activities, the mini games, the facts, the help lines
   and the trusted links), each with the page it lives on in grey under its name. Picking a setting opens its page on the right tab,
   scrolls to it and outlines it for a moment; a few results act straight away (dark mode, the language, the start date dialog,
   the Features panel, the K.O., the 3D view).
   Words are matched in the language on screen, in English and in Korean, with or without spaces, and against the page names too
   (so "설정" also lists every setting). A Korean syllable that is still being typed counts as well: 니코틴 passes through 닠 and 니콭 on the
   way, and those already find 니코틴, so the list doesn't blink empty between two keys.
   The magnifier in the top bar opens up into a search bar; ⌘K / Ctrl+K or "/" opens it. Mounted by js/app.js shell() into <div id="srch">. */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const C = () => B.content;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = (n) => String(u.icon(n));
  const low = (s) => String(s || '').toLowerCase();
  const compact = (s) => low(s).replace(/[\s.,·:;!?'"“”‘’()\-–—/]+/g, '');
  const calm = () => !!(B.fx && B.fx.calm && B.fx.calm());
  const LIMIT = 60;                    // results shown before "Show n more"
  const ORDER = { feat: 0, article: 1, act: 2, game: 3, fact: 4, help: 5, link: 6 };

  /* the pages, named as in the menu: [name, icon, address, the key its tabs are kept under] */
  const AT = {
    home: ['Home', 'home', '#/dashboard', 'home'],
    sos: ['Craving SOS', 'buoy', '#/sos'],
    vape: ['My Vape', 'vape', '#/vape', 'vape'],
    play: ['Mini games', 'gamepad', '#/play'],
    coach: ['AI Coach', 'chat', '#/coach'],
    checkin: ['Daily Check-in', 'calendar-check', '#/checkin'],
    journey: ['My Journey', 'mountain', '#/journey', 'journey'],
    learn: ['Learn & Discover', 'book', '#/learn'],
    support: ['Support', 'users', '#/community'],
    settings: ['Settings', 'sliders', '#/settings', 'settings'],
    teens: ['Teen guide', 'sprout', '#/teens'],
    privacy: ['Privacy policy', 'shield', '#/privacy'],
  };

  /* ---------- what can be found ---------- */
  /* the pages themselves: [page, name, one line, words that also find it] */
  const PAGES = [
    ['home', 'Home', 'Your day at a glance: days without vaping, money kept and today’s plan.', 'dashboard today streak days money saved plan features shortcuts'],
    ['sos', 'Craving SOS', 'Get through a craving right now, one step at a time.', 'craving urge help now emergency want to vape breathe wait it out'],
    ['vape', 'My Vape', 'Build a copy of the vape you used, then crack it and knock it out.', 'device pod liquid flavour flavor colour color design crack knock out fight 3d'],
    ['play', 'Mini games', 'One-minute rounds. Fun when you’re bored — and you pick up something true each time.', 'games quiz cards match would you rather story origin play bored'],
    ['coach', 'AI Coach', 'A calm, non-judgmental space to talk things through.', 'coach chat talk ask question advice ai assistant'],
    ['checkin', 'Daily Check-in', 'Thirty seconds. Skip anything you like.', 'check-in mood diary log record craving triggers how I feel today'],
    ['journey', 'My Journey', 'Your own records, patterns and progress — nothing else.', 'journey progress record calendar achievements badges week streak history start date goal'],
    ['learn', 'Learn & Discover', 'Short, plain-language information from public health sources.', 'learn articles read information health science'],
    ['support', 'Support', 'You don’t have to do this alone.', 'support help counseling counselor phone call hotline community encouragement stories anonymous'],
    ['settings', 'Settings & Privacy', 'You’re in control of your data.', 'settings account profile name age reminders notifications privacy data export delete language dark mode'],
    ['teens', 'Teen guide', 'It’s okay to want to stop — and okay to feel awkward about it.', 'teens teenager youth school parents friends student'],
    ['privacy', 'Privacy policy', 'What BREATH keeps, where, and how to delete it.', 'privacy policy data terms'],
  ];
  /* every feature and setting, one by one.
       at: the page it is on · tab: the tab inside that page · go: its address when it isn't the page's own
       spot: what to scroll to and outline (the first of several that is on screen) · up: the box to outline around it
       act: 'click' presses it, 'focus' puts the cursor in it (with a mouse only, so a phone's keyboard doesn't jump up)
       run: does something instead of opening a page */
  const FEATURES = [
    /* settings */
    { at: 'settings', tab: 'me', t: 'Profile', k: 'profile account my info email address login id me', spot: '#nm', up: 'section' },
    { at: 'settings', tab: 'me', t: 'Name or nickname', k: 'name nickname username call me rename change my name', spot: '#nm', up: '.field', act: 'focus' },
    { at: 'settings', tab: 'me', t: 'Age group', k: 'age group how old teen adult under 18 minor 14 17 18+', spot: '#age', up: '.field' },
    { at: 'settings', tab: 'me', t: 'Display language', k: 'display language korean english translate switch language', spot: '.set-row .lang', up: '.set-row' },
    { at: 'settings', tab: 'me', t: 'Display mode', k: 'display mode dark light theme night screen brightness colours', spot: '.set-row .tsw', up: '.set-row' },
    { at: 'settings', tab: 'me', t: 'Your plan', d: 'Why you’re here, your urge triggers and your support style.', k: 'plan why reasons triggers support style retake questions', spot: '#journey', up: 'section' },
    { at: 'settings', tab: 'me', t: 'Retake the questions', k: 'retake questions again redo getting started answers change answers', spot: 'a[href*="redo=1"]', up: '.row' },
    { at: 'settings', tab: 'alerts', t: 'Daily check-in reminder', d: 'A daily check-in reminder on your home screen after the time you pick.', k: 'reminder notification alarm time check-in', spot: '#rem', up: '.set-row' },
    { at: 'settings', tab: 'alerts', t: 'Remind me after', k: 'reminder time what time hour clock when', spot: ['#rem-time', '#rem'], up: '.field, .set-row' },
    { at: 'settings', tab: 'alerts', t: 'Personalise the coach', d: 'Whether the coach may use your answers and records.', k: 'coach personalise personalize personalisation personalization ai demo mode', spot: '#pers', up: '.set-row' },
    { at: 'settings', tab: 'alerts', t: 'Demo mode', k: 'demo mode rule based offline ai connected server api key', spot: '.set .mode' },
    { at: 'settings', tab: 'data', t: 'Privacy & data', d: 'Download your data, clear the coach chat, reset or delete everything.', k: 'privacy data download export clear chat reset delete account', spot: '.stored', up: 'section' },
    { at: 'settings', tab: 'data', t: 'Download my data', k: 'download export backup my data file json copy save', spot: '#export', up: '.row' },
    { at: 'settings', tab: 'data', t: 'Clear coach conversation', k: 'clear chat conversation history messages erase coach', spot: '#clearchat', up: '.set-row' },
    { at: 'settings', tab: 'data', t: 'Reset journey data', k: 'reset journey records check-ins start over wipe initialise', spot: '#reset', up: '.set-row' },
    { at: 'settings', tab: 'data', t: 'Delete my account and all data', k: 'delete account remove everything close account leave withdraw', spot: '#delete', up: '.set-row' },
    { at: 'settings', tab: 'data', t: 'Feedback & contact', d: 'Send feedback, feature requests or bug reports by email.', k: 'feedback contact email bug feature request developer', spot: '.set .contact-links', up: '.set-row' },
    { at: 'settings', tab: 'data', t: 'Made by', k: 'made by credits who made maker designer developer', spot: '.set .credits', up: '.set-row' },
    { at: 'settings', tab: 'data', t: 'Load three weeks of sample data', k: 'sample data demo example test fill three weeks', spot: '#seed', up: '.set-row' },
    { at: 'settings', tab: 'data', t: 'Log out', k: 'log out logout sign out leave', spot: '#logout', up: '.set-foot' },
    { run: 'theme', ic: 'moon', t: 'Dark mode', d: 'Switch between light and dark.', k: 'dark mode light mode night theme display screen' },
    { run: 'lang', ic: 'globe', t: 'Language', d: 'Switch between Korean and English.', k: 'language korean english 한국어 영어' },

    /* my journey (the start date, the goal and the weekly spend open the journey dialog) */
    { at: 'journey', run: 'journey', t: 'Start date', k: 'quit date start date when I started day one change date', spot: '#jd-dl', up: '.jd' },
    { at: 'journey', run: 'journey', t: 'Goal in days', k: 'goal days target how many days aim', spot: '#jd-gr', up: '.jd', act: 'focus' },
    { at: 'journey', run: 'journey', t: 'Weekly spend on vaping', k: 'weekly spend money cost price how much a week saved won', spot: '#jd-sr', up: '.jd', act: 'focus' },
    { at: 'journey', go: '#/journey?restart=1', t: 'Start again', d: 'Had a slip? Begin a fresh count from today. Your history stays.', k: 'slip relapse reset restart again fresh start' },
    { at: 'journey', tab: 'week', t: 'Vape-free days', k: 'vape-free days how many days count streak total days', spot: '.stats' },
    { at: 'journey', tab: 'week', t: 'Longest stretch', k: 'longest stretch best streak record', spot: '.stats' },
    { at: 'journey', tab: 'week', t: 'Weekly progress', k: 'weekly progress this week chart graph week', spot: '#wp', up: 'section' },
    { at: 'journey', tab: 'week', t: 'Mood history', k: 'mood history feelings emotions last 30 days month', spot: '#mh', up: 'section' },
    { at: 'journey', tab: 'week', t: 'Progress insights', k: 'insights patterns what helps analysis trends', spot: '#pi', up: 'section' },
    { at: 'journey', tab: 'week', t: 'Recent activity', k: 'recent activity history what I did log timeline', spot: '#ca', up: 'section' },
    { at: 'journey', tab: 'cal', t: 'Calendar', d: 'Every day you checked in, on one calendar.', k: 'calendar month days history', spot: '#cal', up: 'section' },
    { at: 'journey', tab: 'cal', t: 'Personal milestones', k: 'milestones next milestone day 1 3 7 30 goals', spot: '#ml', up: 'section' },
    { at: 'journey', tab: 'ach', t: 'Achievements', d: 'Badges for the milestones along the way.', k: 'achievements badges milestones rewards', spot: '#ach', up: 'section' },

    /* the daily check-in */
    { at: 'checkin', t: 'How are you feeling today?', k: 'mood feeling emotion how I feel check-in mood', spot: '#ciform > section:nth-of-type(1)' },
    { at: 'checkin', t: 'How difficult was today?', k: 'difficulty how hard was it easy difficult scale', spot: '#ciform > section:nth-of-type(2)' },
    { at: 'checkin', t: 'Did you experience cravings?', k: 'cravings urges how many times triggers what was going on', spot: '#ciform > section:nth-of-type(3)' },
    { at: 'checkin', t: 'What helped you today?', k: 'what helped coping tools helpful', spot: '#ciform > section:nth-of-type(4)' },
    { at: 'checkin', t: 'What would you like to improve tomorrow?', k: 'improve tomorrow better next time note one line', spot: '#ciform > section:nth-of-type(5)' },

    /* home */
    { at: 'home', tab: 'today', t: 'Features', k: 'features shortcuts all features quick links buttons menu panel', spot: '#fan-btn', act: 'click' },
    { at: 'home', tab: 'today', t: 'Today’s checklist', k: 'checklist today to do routine small steps tasks list', spot: '#plan' },
    { at: 'home', tab: 'today', t: 'Your vape character', k: 'vape character hp d-day card home character crack', spot: '#vh' },
    { at: 'home', tab: 'journey', t: 'Your journey', k: 'journey ring progress percent goal money kept pocket', spot: '#jt', up: 'section' },
    { at: 'home', tab: 'journey', t: 'Insight', k: 'insight tip pattern hint', spot: '[data-find="insight"]' },
    { at: 'home', tab: 'journey', t: 'Did you know?', k: 'did you know fact of the day trivia', spot: '[data-find="fact"]' },

    /* craving SOS (the quick activities and the reality check come in from the content below) */
    { at: 'sos', go: '#/sos?activity=talk', t: 'Talk to BREATH AI', d: 'Say what’s going on and get a calm, practical reply.', k: 'talk it through vent chat say how I feel talk now' },
    { at: 'sos', go: '#/sos?activity=breathing', t: 'Try a breathing exercise', d: 'Follow a gentle circle for about a minute.', k: 'breathe breathing calm relax anxiety' },
    { at: 'sos', go: '#/sos?activity=break', t: 'Take a short break', d: 'Ride the wave with a timer and a few reminders.', k: 'urge surfing wait timer ride the wave' },
    { at: 'sos', go: '#/sos?activity=activity', t: 'Find another activity', d: 'Pick a quick thing for your hands or your head.', k: 'activity distraction something to do' },

    /* my vape */
    { at: 'vape', tab: 'type', t: 'Name your vape', k: 'vape name call it puff rename character name', spot: '#vn', up: 'section', act: 'focus' },
    { at: 'vape', tab: 'type', t: 'Type of vape', k: 'type shape model device pod disposable box mod pen kit tube tank', spot: '#vs-designs', up: 'section' },
    { at: 'vape', tab: 'flavor', t: 'Flavour', d: 'Pick the flavour you used; it shows up as 3D fruit.', k: 'flavour flavor fruit taste mint mango strawberry grape ice', spot: '#vs-fl', up: 'section' },
    { at: 'vape', tab: 'flavor', t: 'Ice', k: 'ice menthol cool icy cold finish', spot: '#vs-ice', up: '.vs-ice' },
    { at: 'vape', tab: 'color', t: 'Body colour', k: 'body colour color main colour paint solid', spot: '#vs-body' },
    { at: 'vape', tab: 'color', t: 'Two-tone colour', k: 'two-tone two colours gradient ombre mix', spot: '#vs-grad' },
    { at: 'vape', tab: 'color', t: 'Mix your own', k: 'custom colour picker any colour mix your own', spot: '#vc-body', up: '.vs-custom' },
    { at: 'vape', tab: 'color', t: 'Detail colour', k: 'detail colour accent band button ring', spot: '#vs-acc' },
    { at: 'vape', tab: 'color', t: 'Pattern & finish', k: 'pattern finish stripes hearts marble holographic glitter texture', spot: '#vs-pat' },
    { at: 'vape', tab: 'fight', t: 'Preview the fight', d: 'See how it cracks as the days pass, and play the K.O.', k: 'fight crack break knock out smash', spot: '#vs-dmg', up: '.vs-fight' },
    { at: 'vape', tab: 'fight', t: 'Play the K.O.', k: 'k.o. ko knock out shatter smash win final', spot: '#vs-ko', act: 'click' },
    { at: 'vape', tab: 'fight', t: 'Surprise me', k: 'surprise me random shuffle design any', spot: '#vs-rand' },
    { at: 'vape', tab: 'fight', t: 'Your approach', k: 'approach stop completely cut down first reduce quit style', spot: '#vs-style' },
    { at: 'vape', tab: 'fight', t: 'Daily limit', k: 'daily limit times a day how many cut down limit', spot: ['#vs-limit', '#vs-style'] },
    { at: 'vape', t: 'See my vape up close', k: '3d up close zoom look closely spin big', spot: '#vs-zoom', act: 'click' },

    /* learn */
    { at: 'learn', t: 'Search articles', k: 'search articles find read topic keyword', spot: '#s', up: '.search', act: 'focus' },
    { at: 'learn', t: 'Saved articles', k: 'saved articles bookmarks read later favourites favorites', spot: '#saved', act: 'click' },
    { at: 'learn', t: 'Watch, read and check for yourself', k: 'videos news links watch read outside sources youtube', spot: '#links' },

    /* support */
    { at: 'support', go: '#/community?tab=help', t: 'Expert resources', d: 'Free counseling lines, clinics and official guides.', k: 'expert counseling clinic quit line doctor' },
    { at: 'support', go: '#/community?tab=help', t: 'Talk to a person', k: 'talk to a person counselor quit line phone call 1544-9030 clinic', spot: '[data-find="talk"]' },
    { at: 'support', go: '#/community?tab=help', t: 'If you’re struggling emotionally', k: 'struggling emotionally crisis depressed hopeless self-harm suicide mental health 109 1388', spot: '[data-find="crisis"]' },
    { at: 'support', go: '#/community?tab=help', t: 'Preparing for a conversation', k: 'prepare conversation doctor counselor summary my records questions to ask appointment', spot: '[data-find="prepare"]' },
    { at: 'support', go: '#/community?tab=help', t: 'Outside Korea', k: 'outside korea abroad international us uk smokefree nhs who', spot: '[data-find="intl"]' },
    { at: 'support', go: '#/community?tab=cheer', t: 'Encouragement', d: 'Kind words and the moments worth celebrating.', k: 'encouragement cheer motivation kind words badges celebrate' },
    { at: 'support', go: '#/community?tab=cheer', t: 'Moments worth celebrating', k: 'moments celebrate badges earned proud', spot: '[data-find="moments"]' },
    { at: 'support', go: '#/community?tab=cheer', t: 'Support from people around you', k: 'people around you friends family tell someone ask for help check in on me', spot: '[data-find="people"]' },
    { at: 'support', go: '#/community?tab=story', t: 'Personal stories', d: 'Your reasons and a letter to your future self.', k: 'stories reasons why write letter future self motivation' },
    { at: 'support', go: '#/community?tab=story', t: 'Your reasons', k: 'my reasons why quit motivation add reason write', spot: '[data-find="reasons"]' },
    { at: 'support', go: '#/community?tab=story', t: 'A letter to your future self', k: 'letter future self write note diary private', spot: '[data-find="letter"]' },
    { at: 'support', go: '#/community?tab=story', t: 'Stories from others', k: 'stories from others experiences other people', spot: '[data-find="stories"]' },
    { at: 'support', go: '#/community?tab=anon', t: 'Anonymous support', d: 'Not open yet: the safeguards it has to meet first.', k: 'anonymous community share others' },

    /* the teen guide */
    { at: 'teens', t: 'Three thoughts that keep people quiet', k: 'thoughts keep quiet embarrassed should do it alone will get in trouble', spot: '[data-find="thoughts"]' },
    { at: 'teens', t: 'Four things you can do in private', k: 'private on my own secretly without telling anyone shared phone', spot: '[data-find="private"]' },
    { at: 'teens', t: 'Telling one person can change how this feels', k: 'tell someone trusted adult parents teacher school nurse who could it be', spot: '#say' },
    { at: 'teens', t: 'What you could say', k: 'what to say words how to tell parents script copy', spot: '.tp-say' },
    { at: 'teens', t: 'You can still get real support', k: 'youth line 1388 youth counseling center school counseling room', spot: '[data-find="real"]' },
    { at: 'teens', t: 'If you slip, you haven’t failed', k: 'slip failed again relapse start again teen', spot: '[data-find="slip"]' },
  ];

  /* every string of a game's content (questions, answers, cards), for matching */
  function strings(v, out = []) {
    if (typeof v === 'string') { if (v.length > 3 && !/^(https?:|#\/|tel:)/.test(v)) out.push(v); }
    else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
    else if (v && typeof v === 'object') Object.keys(v).forEach((k) => { if (!/^(id|src|art|ic|icon|f|url|href|color)$/.test(k)) strings(v[k], out); });
    return out;
  }
  function entries() {
    const c = C(), out = [];
    PAGES.forEach(([page, t, d, k]) => out.push({ g: 'feat', t, d, k, ic: AT[page][1], href: AT[page][2] }));
    FEATURES.forEach((e) => {
      const at = e.at && AT[e.at];
      out.push(Object.assign({ g: 'feat', ic: at ? at[1] : 'sliders', href: e.go || (at ? at[2] : '') }, e));
    });
    const catOf = (id) => c.CATEGORIES.find((x) => x.id === id);
    c.CATEGORIES.forEach((x) => out.push({ g: 'article', at: 'learn', ic: x.icon || 'book', t: x.title, d: x.blurb, href: '#/learn?cat=' + x.id }));
    c.ARTICLES.forEach((a) => {
      const cat = catOf(a.cat);
      const body = [];
      (a.body || []).forEach((b) => { if (b.p) body.push(b.p); if (b.ul) body.push.apply(body, b.ul); });
      out.push({ g: 'article', at: 'learn', ic: (cat && cat.icon) || 'book', t: a.title, d: a.summary, k: cat ? cat.title : '', body: body.concat(a.take || []), href: '#/learn/' + a.id });
    });
    c.ACTIVITIES.forEach((a) => out.push({ g: 'act', at: 'sos', ic: a.icon || 'activity', t: a.title, d: (a.steps || [])[0], body: (a.steps || []).slice(1), href: '#/sos?activity=' + a.id }));
    const P = B.play;
    if (P && P.GAMES) {
      const content = { cards: P.CARDS, quiz: P.QUIZ, match: P.MATCH, balance: P.BALANCE, story: P.STORY, origin: [P.ORIGIN, P.ORIGIN_LINE] };
      P.GAMES.forEach((g) => out.push({ g: 'game', at: 'play', ic: g.ic || 'gamepad', t: g.title, d: g.blurb, body: strings(content[g.id]), href: '#/play?g=' + g.id }));
    }
    (c.FACTS || []).forEach((f) => out.push({ g: 'fact', at: 'learn', ic: 'info', t: f.text, href: f.article ? '#/learn/' + f.article : '#/learn', fact: true }));
    const H = B.help;
    if (H) [].concat(H.KR || [], H.CRISIS || [], H.INTL || []).forEach((r) => out.push({ g: 'help', at: 'support', ic: r.ic || 'phone', t: r.t, d: r.d, k: (r.tag || '') + ' ' + (r.href || '').replace(/^tel:/, ''), href: '#/community?tab=help' }));
    (c.LINKS || []).forEach((l) => out.push({ g: 'link', ic: 'external', t: l.title, d: l.desc, k: l.org, href: l.url, ext: true }));
    return out;
  }

  /* each entry keeps its words in three forms: as shown, in English and in Korean. The page it is on counts a little too. */
  let index = null;
  function build() {
    const lang = B.i18n.lang();
    if (index && index.lang === lang) return index.items;
    const items = entries().map((e) => {
      const f = [];
      const push = (en, w, tag) => {
        if (!en) return;
        const seen = {};
        [B.t(en), en, B.i18n.tl('ko', en)].forEach((s, i) => {
          if (!s || seen[s]) return; seen[s] = 1;
          f.push({ s: low(s), c: compact(s), w: i ? w - 0.5 : w, shown: i === 0 ? s : null, tag });
        });
      };
      push(e.t, 10, 't'); push(e.k, 6, 'k'); push(e.d, 4, 'd'); push(e.at && AT[e.at][0], 1.5, 'a'); (e.body || []).forEach((b) => push(b, 2, 'b'));
      return { e, f };
    });
    index = { lang, items };
    return items;
  }

  /* ---------- Korean: the syllable still being typed ----------
     While a syllable is being typed the field holds a half-made one, so the last letter of the last word is matched by its letters:
     닠 (ㄴㅣㅋ) fits 니코, 갑 fits 가방, 고 fits 과. Compound vowels and double finals are split so they line up. */
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅗㅏ', 'ㅗㅐ', 'ㅗㅣ', 'ㅛ', 'ㅜ', 'ㅜㅓ', 'ㅜㅔ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ'];
  const JONG = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const SPLIT = { 'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ',
    'ㅘ': 'ㅗㅏ', 'ㅙ': 'ㅗㅐ', 'ㅚ': 'ㅗㅣ', 'ㅝ': 'ㅜㅓ', 'ㅞ': 'ㅜㅔ', 'ㅟ': 'ㅜㅣ', 'ㅢ': 'ㅡㅣ' };
  const SYL = (c) => c >= 0xAC00 && c <= 0xD7A3;
  const JAMO = (c) => c >= 0x3131 && c <= 0x318E;
  function letters(ch) {
    const c = ch.charCodeAt(0) - 0xAC00;
    if (c >= 0 && c <= 11171) return CHO[(c / 588) | 0] + JUNG[((c % 588) / 28) | 0] + JONG[c % 28];
    return SPLIT[ch] || ch;
  }

  /* the words typed; the last one is still being typed unless a space follows it */
  function prep(q) {
    const raw = low(q), words = raw.trim().split(/\s+/).filter(Boolean), open = !/\s$/.test(raw);
    return words.map((t, i) => {
      const o = { t, n: t.length, one: t.length === 1 && /[a-z0-9]/.test(t) };    // one Latin letter or digit: only where a word starts
      const c = t.charCodeAt(t.length - 1);
      if (open && i === words.length - 1 && (SYL(c) || JAMO(c))) { o.head = t.slice(0, -1); o.tail = letters(t[t.length - 1]); o.cho = o.tail[0]; }
      return o;
    });
  }
  /* where the word sits in s, from `from` on: [start, end, how] or null. how: 0 as typed, 1 the syllable typed so far starts a longer one
     (니 in 닉), 2 its last letter already belongs to the next syllable (닠 in 니코; only with `spill`) */
  function hit(s, o, from, spill) {
    from = from || 0;
    if (!o.tail) {
      let i = s.indexOf(o.t, from);
      if (o.one) while (i > 0 && /[a-z0-9]/.test(s[i - 1])) i = s.indexOf(o.t, i + 1);
      return i < 0 ? null : [i, i + o.n, 0];
    }
    const h = o.head, hn = h.length, tl = o.tail, tn = tl.length;
    for (let i = from; i < s.length; i++) {
      if (hn) { i = s.indexOf(h, i); if (i < 0) return null; }
      const p = i + hn; if (p >= s.length) return null;
      const c = s.charCodeAt(p);
      if (SYL(c)) { if (CHO[((c - 0xAC00) / 588) | 0] !== o.cho) continue; }
      else if (!JAMO(c)) continue;
      const a = letters(s[p]);
      if (a.length >= tn) { if (a.indexOf(tl) === 0) return [i, p + 1, a.length === tn ? 0 : 1]; }
      else if (spill && tl.indexOf(a) === 0 && p + 1 < s.length && (a + letters(s[p + 1])).indexOf(tl) === 0) return [i, p + 2, 2];   // 닠 → 니 + 코
    }
    return null;
  }
  /* a syllable's last letter is read as the start of the next one only when nothing fits without it: "맛" finds 맛, not 마시고 */
  const hitAny = (s, o, spill) => hit(s, o, 0, false) || (spill && o.tail ? hit(s, o, 0, true) : null);
  const lone = (ts) => ts.length === 1 && !ts[0].head && ts[0].tail && JAMO(ts[0].t.charCodeAt(0));    // just ㄴ so far: wait for the vowel

  function find(q) {
    const ts = prep(q);
    if (!ts.length || lone(ts)) return [];
    const whole = compact(q);
    const pass = (spill) => {
      const out = [];
      build().forEach((it, n) => {
        let score = 0;
        for (const o of ts) {
          let best = 0;
          for (const f of it.f) {
            if (f.w + 3 <= best) continue;
            if (o.one && f.tag !== 't' && f.tag !== 'k') continue;
            let w = 0;
            const a = hitAny(f.s, o, spill);
            if (a) { w = f.w - (a[2] === 1 ? 1 : a[2] === 2 ? 2 : 0); if (a[0] === 0) w += 2; else if (/[\s(“"‘'\-]/.test(f.s[a[0] - 1])) w += 1; }
            else if (o.n >= 3 && hitAny(f.c, o, spill)) w = f.w - 1;        // without spaces ("금단증상"), for longer words only
            if (w > best) best = w;
          }
          if (!best) return;                 // every word has to be found somewhere
          score += best;
        }
        const title = it.f[0];
        if (title && title.tag === 't') {
          if (title.c === whole) score += 8;
          else if (title.c.indexOf(whole) === 0) score += 3;
          else if (ts.length > 1 && title.c.indexOf(whole) >= 0) score += 5;
        }
        if (it.e.g === 'feat') score += 1;   // features and settings come first when it's close, as in the Mac's settings search
        out.push({ it, score, n });
      });
      return out;
    };
    const res = pass(false);
    const list = res.length ? res : (ts[ts.length - 1].tail ? pass(true) : res);
    list.sort((a, b) => b.score - a.score || ORDER[a.it.e.g] - ORDER[b.it.e.g] || a.n - b.n);
    return list;
  }

  /* the matched letters, marked */
  function hl(text, ts) {
    const s = String(text), l = low(s), marks = [];
    ts.forEach((o) => {
      const all = (spill) => { let a = hit(l, o, 0, spill), k = 0; while (a) { marks.push(a); k++; a = hit(l, o, Math.max(a[1], a[0] + 1), spill); } return k; };
      if (!all(false) && o.tail) all(true);
    });
    if (!marks.length) return esc(s);
    marks.sort((a, b) => a[0] - b[0]);
    const m = [];
    marks.forEach((x) => { const last = m[m.length - 1]; if (last && x[0] <= last[1]) last[1] = Math.max(last[1], x[1]); else m.push(x.slice()); });
    let out = '', at = 0;
    m.forEach(([a, b]) => { out += esc(s.slice(at, a)) + '<mark>' + esc(s.slice(a, b)) + '</mark>'; at = b; });
    return out + esc(s.slice(at));
  }
  /* a short piece of the text around the first match */
  function around(s, ts) {
    const l = low(s);
    let i = -1; ts.forEach((o) => { const a = hitAny(l, o, true); if (a && (i < 0 || a[0] < i)) i = a[0]; });
    if (i < 0 || s.length <= 120) return s;
    let a = Math.max(0, i - 40);
    if (a > 0) { const sp = s.lastIndexOf(' ', a + 12); if (sp > a - 20 && sp >= 0) a = sp + 1; }
    const b = Math.min(s.length, a + 150);
    return (a > 0 ? '…' : '') + s.slice(a, b).trim() + (b < s.length ? '…' : '');
  }
  function titleOf(e) {
    if (e.run === 'theme') return B.t(B.theme.get() === 'dark' ? 'Light mode' : 'Dark mode');
    if (e.run === 'lang') return B.i18n.isKo() ? 'English' : '한국어';
    return B.t(e.t);
  }
  /* the grey line: the page it lives on (a link: its site; a page or an action: what it is) */
  function whereOf(e) {
    if (e.ext) { try { return new URL(e.href).hostname.replace(/^www\./, ''); } catch (x) { return ''; } }
    if (e.at) return B.t(AT[e.at][0]);
    return e.d ? B.t(e.d) : '';
  }
  /* when the word is not in the name: the bit of its text where it is */
  function snippet(it, ts, skipD) {
    const has = (f) => f.shown && ts.some((o) => hitAny(f.s, o, true));
    if (it.f.some((f) => f.tag === 't' && has(f))) return '';
    const d = !skipD && it.f.find((f) => f.tag === 'd' && has(f)); if (d) return around(d.shown, ts);
    const b = it.f.find((f) => f.tag === 'b' && has(f)); if (b) return around(b.shown, ts);
    return '';
  }

  /* a thin line in the accent colour closes in around it, stays a moment and fades (a CSS class would replace the card's own entrance
     animation and play it again afterwards, so this is a Web Animation) */
  function ring(box) {
    if (!box.animate) return;
    const rgb = (getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb') || '').trim() || '54 217 198';
    const c = (a) => '2px solid rgb(' + rgb + ' / ' + a + ')', r = parseFloat(getComputedStyle(box).borderTopLeftRadius) > 0 ? getComputedStyle(box).borderTopLeftRadius : '10px';
    box.animate([
      { outline: c(0), outlineOffset: calm() ? '5px' : '14px', borderRadius: r },
      { outline: c(0.85), outlineOffset: '5px', borderRadius: r, offset: 0.16 },
      { outline: c(0.85), outlineOffset: '5px', borderRadius: r, offset: 0.74 },
      { outline: c(0), outlineOffset: '5px', borderRadius: r },
    ], { duration: 2400, easing: 'cubic-bezier(.22,.8,.24,1)' });
  }
  /* scroll it to the middle of what can be seen: below the bars that stay at the top (the top bar, and on phones the row of tabs and
     My Vape's 3D band) and above the ones at the bottom (the phone's tab bar, the save bar of My Vape, the check-in's buttons) */
  function bring(box) {
    const how = calm() ? 'auto' : 'smooth';
    if (box.closest('.modal')) { box.scrollIntoView({ block: 'nearest', behavior: how }); return; }
    let top = 0, bottom = window.innerHeight;
    document.querySelectorAll('.mtop, .seg-bar, .vs-hold').forEach((x) => {
      if (!x.getClientRects().length) return;
      const cs = getComputedStyle(x); if (cs.position !== 'sticky' && cs.position !== 'fixed') return;
      top = Math.max(top, (parseFloat(cs.top) || 0) + x.offsetHeight);
    });
    document.querySelectorAll('.tabbar, .vs-save, .ci-actions').forEach((x) => {
      if (!x.getClientRects().length) return;
      const cs = getComputedStyle(x);
      if (cs.position === 'fixed') bottom = Math.min(bottom, x.getBoundingClientRect().top);
      else if (cs.position === 'sticky' && cs.bottom !== 'auto') bottom = Math.min(bottom, window.innerHeight - (parseFloat(cs.bottom) || 0) - x.offsetHeight);
    });
    // where the box will be once the page has finished rising in (offsetTop leaves out the transforms of .page-in and .rise)
    let y = 0; for (let n = box; n; n = n.offsetParent) y += n.offsetTop;
    const h = box.offsetHeight, room = bottom - top;
    window.scrollTo({ top: Math.max(0, y - top - (h < room - 24 ? (room - h) / 2 : 12)), behavior: how });
  }
  /* after a setting was picked: wait for its page, open its fold, scroll it to the middle and outline it for a moment */
  function spot(e, before) {
    const sels = [].concat(e.spot), t0 = Date.now();
    const look = () => {
      const again = (ms) => { if (Date.now() - t0 < 3000) setTimeout(look, ms); };
      if (before && document.querySelector('.pv') === before) return again(50);          // the new page isn't there yet
      let el = null;
      for (const s of sels) {
        const x = document.querySelector(s); if (!x) continue;
        const fold = x.closest('.res-sec.fold:not(.open)'); if (fold) fold.classList.add('open');     // phones fold these up
        if (x.getClientRects().length) { el = x; break; }
      }
      if (!el) return again(80);
      const box = (e.up && el.closest(e.up)) || el;
      setTimeout(() => {
        if (e.act === 'click') { el.click(); return; }
        bring(box);
        if (e.act === 'focus' && window.matchMedia && matchMedia('(pointer: fine)').matches) el.focus({ preventScroll: true });
        ring(box);
      }, 160);
    };
    setTimeout(look, 30);
  }

  /* ---------- the bar ---------- */
  let inst = null;
  function mount(root) {
    if (inst) inst.destroy();
    if (!root) return;
    const shell = root.closest('.shell') || document.body;
    root.innerHTML = `
      <div class="srch-f" role="search">
        <button type="button" class="srch-b" aria-label="Search" aria-expanded="false" aria-controls="srch-list">${ic('search')}</button>
        <input class="srch-in" id="srch-in" type="search" tabindex="-1" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"
          role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="srch-list" aria-label="Search BREATH" placeholder="Search features, settings, articles">
        <button type="button" class="srch-x" tabindex="-1" aria-label="Close search">${ic('x')}</button>
      </div>`;
    const btn = root.querySelector('.srch-b'), input = root.querySelector('.srch-in'), xb = root.querySelector('.srch-x');
    const scrim = document.createElement('div'); scrim.className = 'srch-scrim'; scrim.setAttribute('aria-hidden', 'true');
    const panel = document.createElement('div'); panel.className = 'srch-p'; panel.id = 'srch-list'; panel.setAttribute('role', 'listbox'); panel.setAttribute('data-i18n-skip', '');
    panel.setAttribute('aria-label', B.t('Search results'));
    shell.appendChild(scrim); shell.appendChild(panel);

    let open = false, rows = [], act = -1, all = false, closeT = 0, emptyT = 0;
    const phone = () => !!(window.matchMedia && window.matchMedia('(max-width: 900px)').matches);
    const bar = () => root.closest('.mtop');
    const show = () => panel.classList.toggle('on', open && !!panel.firstChild);      // the panel only shows once there is something in it

    function place() {
      const bar = root.closest('.mtop') || root.parentElement, br = bar.getBoundingClientRect(), sr = root.getBoundingClientRect();
      let L, R;
      if (phone()) { L = sr.left - br.left - 10; R = br.right - 10 - sr.right; }       // phones: the bar takes the whole top
      else {                                                                          // computers: it grows to the left, up to the logo
        const tl = bar.querySelector('.top-l'), lim = tl ? tl.getBoundingClientRect().right + 20 : br.left + 20;
        L = Math.max(0, Math.min(440, sr.right - lim) - sr.width); R = 0;
      }
      root.style.setProperty('--sl', (-L) + 'px'); root.style.setProperty('--sr', (-R) + 'px');
      const left = sr.left - L, right = sr.right + R, w = Math.max(right - left, phone() ? 0 : 380);
      const top = br.bottom + 8, vv = window.visualViewport, vh = vv ? vv.height + vv.offsetTop : window.innerHeight;
      panel.style.top = top + 'px'; panel.style.left = Math.max(10, right - w) + 'px'; panel.style.width = w + 'px';
      panel.style.maxHeight = Math.max(160, Math.min(window.innerHeight - (phone() ? 104 : 24), vh - 12) - top) + 'px';
    }
    function setOpen(on, back) {
      if (on === open) return;
      open = on; clearTimeout(closeT);
      if (on) {
        const sc = document.getElementById('gm-scrim');                                // one layer at a time: the glass menu closes
        if (document.querySelector('.shell.gm-open') && sc) sc.click();
        place();
        root.classList.add('open'); scrim.classList.add('on'); if (bar()) bar().classList.add('srch-on');
        btn.setAttribute('aria-expanded', 'true'); input.tabIndex = 0; xb.tabIndex = 0;
        draw(input.value);
        input.setAttribute('aria-expanded', 'true');
        input.focus({ preventScroll: true });
        document.addEventListener('pointerdown', onOutside, true);
      } else {
        root.classList.remove('open'); scrim.classList.remove('on'); show(); if (bar()) bar().classList.remove('srch-on');
        btn.setAttribute('aria-expanded', 'false'); input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant');
        input.tabIndex = -1; xb.tabIndex = -1;
        document.removeEventListener('pointerdown', onOutside, true);
        if (document.activeElement === input || panel.contains(document.activeElement)) { if (back) btn.focus({ preventScroll: true }); else input.blur(); }
        closeT = setTimeout(() => { if (!open) { input.value = ''; all = false; panel.innerHTML = ''; } }, 420);
      }
    }
    function onOutside(e) { if (!root.contains(e.target) && !panel.contains(e.target)) setOpen(false); }

    function row(r, ts, k) {
      const it = r.it, e = it.e, t = titleOf(e), desc = !e.at && !e.ext;              // a page or an action: its grey line says what it is
      const where = whereOf(e), sn = e.fact ? '' : snippet(it, ts, desc);
      const attrs = e.run ? `type="button" data-e="${r.n}"` : `href="${esc(e.href)}" data-e="${r.n}"${e.ext ? ' target="_blank" rel="noopener noreferrer"' : ''}`;
      const tag = e.run ? 'button' : 'a', icn = e.run === 'theme' ? (B.theme.get() === 'dark' ? 'sun' : 'moon') : e.ic;
      return `<${tag} class="sr-i${e.fact ? ' sr-fact' : ''}" id="sr-o-${k}" role="option" aria-selected="false" ${attrs}>${ic(icn)}<span class="sr-tx"><b>${hl(t, ts)}</b>`
        + (where ? `<small class="sr-at">${desc ? hl(where, ts) : esc(where)}</small>` : '')
        + (sn ? `<small class="sr-sn">${hl(sn, ts)}</small>` : '')
        + `</span>${e.ext ? ic('external') : ''}</${tag}>`;
    }
    function draw(q) {
      const ts = prep(q);
      act = -1; input.removeAttribute('aria-activedescendant'); clearTimeout(emptyT);
      if (!ts.length || lone(ts)) {                                                    // nothing typed yet: no panel (and no example words)
        rows = []; panel.classList.remove('on');
        emptyT = setTimeout(() => { if (!rows.length) panel.innerHTML = ''; }, 300);
        return;
      }
      const found = find(q);
      if (!found.length) {
        panel.innerHTML = `<div class="sr-none"><p><b>${esc(B.t('Nothing found for “{q}”.', { q: q.trim() }))}</b></p><p class="muted small">${esc(B.t('Try another word, or ask the coach.'))}</p>
          <a class="sr-i sr-ask" id="sr-o-0" role="option" aria-selected="false" href="#/coach?say=${encodeURIComponent(q.trim())}">${ic('chat')}<span class="sr-tx"><b>${esc(B.t('Ask the AI coach'))}</b><small class="sr-at">${esc(q.trim())}</small></span></a></div>`;
      } else {
        const shown = all ? found : found.slice(0, LIMIT);
        panel.innerHTML = shown.map((r, k) => row(r, ts, k)).join('')
          + (found.length > shown.length ? `<button type="button" class="sr-more" data-more>${esc(B.t('Show {n} more', { n: found.length - shown.length }))}</button>` : '');
      }
      rows = Array.from(panel.querySelectorAll('.sr-i, .sr-more'));
      show();
    }
    function mark(i) {
      rows.forEach((r, j) => { r.classList.toggle('on', j === i); if (r.getAttribute('role') === 'option') r.setAttribute('aria-selected', String(j === i)); });
      act = i;
      const r = rows[i];
      if (r && r.id) input.setAttribute('aria-activedescendant', r.id); else input.removeAttribute('aria-activedescendant');
      if (r) r.scrollIntoView({ block: 'nearest' });
    }
    function run(e) {
      const r = e.run;
      if (r === 'journey') { B.flows.editJourney(() => B.refresh()); if (e.spot) spot(e, null); }
      else if (r === 'theme') { const t = document.querySelector('.mtop [data-theme-toggle]'); if (t) t.click(); else B.theme.set(B.theme.get() === 'dark' ? 'light' : 'dark'); }
      else if (r === 'lang') { const to = B.i18n.isKo() ? 'en' : 'ko', b = document.querySelector('.mtop .lang [data-lang="' + to + '"]'); if (b) b.click(); else B.i18n.set(to); }   // the same move as the toggle
    }
    function choose(el) {
      if (!el) return;
      if (el.hasAttribute('data-more')) { all = true; const y = panel.scrollTop; draw(input.value); panel.scrollTop = y; input.focus({ preventScroll: true }); return; }
      const it = el.dataset.e != null ? build()[+el.dataset.e] : null, e = it && it.e;
      setOpen(false);
      if (el.target === '_blank') return;                                              // a trusted link opens in a new tab as usual
      if (!e) { B.go(el.getAttribute('href') || '#/dashboard'); return; }              // "Ask the AI coach"
      if (e.run) { run(e); return; }
      const key = e.tab && e.at && AT[e.at][3];
      if (key) { try { sessionStorage.setItem('breath.seg.' + key, e.tab); } catch (x) { /* private mode */ } }   // open the page on the right tab
      const before = document.querySelector('.pv');
      B.go(e.href);
      if (e.spot) spot(e, before);
    }

    btn.addEventListener('click', () => setOpen(!open, true));
    xb.addEventListener('click', () => setOpen(false, true));
    scrim.addEventListener('click', () => setOpen(false));
    input.addEventListener('input', () => { all = false; draw(input.value); panel.scrollTop = 0; });
    input.addEventListener('keydown', (e) => {
      if (e.isComposing) return;                                                       // the keys that build a Korean syllable
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); if (!rows.length) return;
        mark(act < 0 ? (e.key === 'ArrowDown' ? 0 : rows.length - 1) : (act + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const el = rows[act >= 0 ? act : rows.findIndex((r) => r.classList.contains('sr-i'))];
        if (el && el.target === '_blank') { el.click(); setOpen(false); } else choose(el);
      } else if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        if (input.value) { input.value = ''; draw(''); } else setOpen(false, true);
      }
    });
    panel.addEventListener('click', (e) => {
      const el = e.target.closest('.sr-i, .sr-more'); if (!el) return;
      if (el.target === '_blank' || (el.tagName === 'A' && (e.metaKey || e.ctrlKey || e.shiftKey || e.button))) { setOpen(false); return; }
      e.preventDefault(); choose(el);
    });
    panel.addEventListener('pointermove', (e) => { const el = e.target.closest('.sr-i, .sr-more'); const i = rows.indexOf(el); if (el && i !== act) mark(i); });
    panel.addEventListener('mousedown', (e) => { if (e.target.closest('.sr-more')) e.preventDefault(); });     // keep the keyboard up

    const onKey = (e) => {
      if (!document.contains(root)) return;
      const typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]');
      if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.code === 'KeyK' || low(e.key) === 'k')) { e.preventDefault(); if (open) input.focus(); else setOpen(true); }
      else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey && !document.querySelector('.modal-back, .modal')) { e.preventDefault(); setOpen(true); }
    };
    const onHash = () => setOpen(false);
    const onResize = () => { if (open) place(); };
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('resize', onResize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);

    inst = {
      open: () => setOpen(true), close: () => setOpen(false),
      destroy() {
        document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onOutside, true);
        window.removeEventListener('hashchange', onHash); window.removeEventListener('resize', onResize);
        if (window.visualViewport) window.visualViewport.removeEventListener('resize', onResize);
        scrim.remove(); panel.remove(); clearTimeout(closeT); clearTimeout(emptyT);
        if (inst === this) inst = null;
      },
    };
  }

  B.search = {
    mount,
    find: (q) => find(q).map((r) => ({ title: titleOf(r.it.e), where: whereOf(r.it.e), group: r.it.e.g, href: r.it.e.href || null, score: r.score })),
    open: () => inst && inst.open(), close: () => inst && inst.close(),
  };
})();
