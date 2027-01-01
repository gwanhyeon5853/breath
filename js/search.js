/* BREATH — one search for the whole app. The magnifier in the top bar opens up into a search bar (the field grows out of the icon),
   and what you type is looked up across everything the app shows: its pages and features, the Learn articles and their topics,
   the quick SOS activities, the mini games (their questions and cards too), the facts, the help lines, the trusted links and the settings.
   Every entry is matched in the language on screen, in English and in Korean, so "니코틴" and "nicotine" both find the nicotine articles.
   Mounted by js/app.js shell() into <div id="srch"> in the top bar; ⌘K / Ctrl+K or "/" opens it from the keyboard. */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const C = () => B.content;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = (n) => String(u.icon(n));
  const low = (s) => String(s || '').toLowerCase();
  const compact = (s) => low(s).replace(/[\s.,·:;!?'"“”‘’()\-–—/]+/g, '');
  const HANGUL = /[\u3131-\uD7A3]/;

  /* the groups, in the order they are shown */
  const GROUPS = [['feat', 'Features'], ['article', 'Articles'], ['act', 'Quick activities'], ['game', 'Mini games'], ['fact', 'Facts'], ['help', 'Help lines'], ['link', 'Trusted links']];
  const PER = 4;                       // rows shown per group before "Show n more"
  const TRY = { en: ['Nicotine', 'Withdrawal', 'Breathing', 'Money', 'Sleep', 'Counseling'], ko: ['니코틴', '금단 증상', '호흡', '돈', '잠', '상담'] };

  /* ---------- what can be found ---------- */
  const PAGES = [
    { href: '#/dashboard', ic: 'home', t: 'Home', d: 'Your day at a glance: days without vaping, money kept and today’s plan.', k: 'dashboard today streak days money saved plan features shortcuts' },
    { href: '#/sos', ic: 'buoy', t: 'Craving SOS', d: 'Get through a craving right now, one step at a time.', k: 'craving urge help now emergency want to vape breathe wait it out' },
    { href: '#/vape', ic: 'vape', t: 'My Vape', d: 'Build a copy of the vape you used, then crack it and knock it out.', k: 'device pod liquid flavour flavor colour color design crack knock out fight 3d' },
    { href: '#/play', ic: 'gamepad', t: 'Mini games', d: 'One-minute rounds. Fun when you’re bored — and you pick up something true each time.', k: 'games quiz cards match would you rather story origin play bored' },
    { href: '#/coach', ic: 'chat', t: 'AI Coach', d: 'A calm, non-judgmental space to talk things through.', k: 'coach chat talk ask question advice ai assistant' },
    { href: '#/checkin', ic: 'calendar-check', t: 'Daily Check-in', d: 'Thirty seconds. Skip anything you like.', k: 'check-in mood diary log record craving triggers how I feel today' },
    { href: '#/journey', ic: 'mountain', t: 'My Journey', d: 'Your own records, patterns and progress — nothing else.', k: 'journey progress record calendar achievements badges week streak history start date goal' },
    { href: '#/learn', ic: 'book', t: 'Learn & Discover', d: 'Short, plain-language information from public health sources.', k: 'learn articles read information health science' },
    { href: '#/community', ic: 'users', t: 'Support', d: 'You don’t have to do this alone.', k: 'support help counseling counselor phone call hotline community encouragement stories anonymous' },
    { href: '#/settings', ic: 'sliders', t: 'Settings & Privacy', d: 'You’re in control of your data.', k: 'settings account profile name age reminders notifications privacy data export delete language dark mode' },
    { href: '#/teens', ic: 'users', t: 'For teens', d: 'It’s okay to want to stop — and okay to feel awkward about it.', k: 'teens teenager youth school parents friends student' },
    { href: '#/privacy', ic: 'shield', t: 'Privacy policy', d: 'What BREATH keeps, where, and how to delete it.', k: 'privacy policy data terms' },
  ];
  const FEATURES = [
    { run: 'journey', ic: 'pencil', t: 'Edit your start date and goal', d: 'Change the day you started, your goal in days and your weekly spend.', k: 'quit date start date goal days weekly spend money edit change' },
    { href: '#/journey?restart=1', ic: 'refresh', t: 'Start again', d: 'Had a slip? Begin a fresh count from today. Your history stays.', k: 'slip relapse reset restart again fresh start' },
    { href: '#/sos?activity=breathing', ic: 'wind', t: 'Try a breathing exercise', d: 'Follow a gentle circle for about a minute.', k: 'breathe breathing calm relax anxiety' },
    { href: '#/sos?activity=break', ic: 'timer', t: 'Take a short break', d: 'Ride the wave with a timer and a few reminders.', k: 'urge surfing wait timer ride the wave' },
    { href: '#/sos?activity=activity', ic: 'activity', t: 'Find another activity', d: 'Pick a quick thing for your hands or your head.', k: 'activity distraction something to do' },
    { href: '#/journey', seg: ['journey', 'week'], ic: 'trend', t: 'This week', d: 'Weekly progress, mood history and what your records show.', k: 'week weekly progress mood history insights patterns recent activity chart' },
    { href: '#/journey', seg: ['journey', 'cal'], ic: 'calendar', t: 'Calendar', d: 'Every day you checked in, on one calendar.', k: 'calendar month days history' },
    { href: '#/journey', seg: ['journey', 'ach'], ic: 'award', t: 'Achievements', d: 'Badges for the milestones along the way.', k: 'achievements badges milestones rewards' },
    { href: '#/vape', seg: ['vape', 'type'], ic: 'vape', t: 'Name & type', d: 'Give your vape a name and pick the type that looks most like yours.', k: 'name type shape pod disposable device' },
    { href: '#/vape', seg: ['vape', 'color'], ic: 'vape', t: 'Colours', d: 'Pick the colours of your vape.', k: 'colour color paint' },
    { href: '#/vape', seg: ['vape', 'flavor'], ic: 'vape', t: 'Flavour', d: 'Pick the flavour you used; it shows up as 3D fruit.', k: 'flavour flavor fruit taste mint mango strawberry grape ice' },
    { href: '#/vape', seg: ['vape', 'fight'], ic: 'zap', t: 'Fight', d: 'See how it cracks as the days pass, and play the K.O.', k: 'fight crack break knock out smash' },
    { href: '#/community?tab=help', ic: 'steth', t: 'Expert resources', d: 'Free counseling lines, clinics and official guides.', k: 'expert counseling clinic quit line doctor' },
    { href: '#/community?tab=cheer', ic: 'sun', t: 'Encouragement', d: 'Kind words and the moments worth celebrating.', k: 'encouragement cheer motivation kind words badges celebrate' },
    { href: '#/community?tab=story', ic: 'pen', t: 'Personal stories', d: 'Your reasons and a letter to your future self.', k: 'stories reasons why write letter future self motivation' },
    { href: '#/community?tab=anon', ic: 'users', t: 'Anonymous support', d: 'Not open yet: the safeguards it has to meet first.', k: 'anonymous community share others' },
    { href: '#/settings', seg: ['settings', 'me'], ic: 'user', t: 'Profile', d: 'Your name or nickname and your age group.', k: 'profile name nickname email age group account' },
    { href: '#/settings', seg: ['settings', 'me'], ic: 'globe', t: 'Language and display', d: 'Display language and light or dark mode.', k: 'language korean english display dark mode light mode theme' },
    { href: '#/settings', seg: ['settings', 'me'], ic: 'sprout', t: 'Your plan', d: 'Why you’re here, your urge triggers and your support style.', k: 'plan why reasons triggers support style retake questions' },
    { href: '#/settings', seg: ['settings', 'alerts'], ic: 'calendar-check', t: 'Reminders', d: 'A daily check-in reminder on your home screen after the time you pick.', k: 'reminder notification alarm time check-in' },
    { href: '#/settings', seg: ['settings', 'alerts'], ic: 'chat', t: 'AI coach & personalisation', d: 'Whether the coach may use your answers and records.', k: 'coach personalise personalize personalisation personalization ai demo mode' },
    { href: '#/settings', seg: ['settings', 'data'], ic: 'shield', t: 'Privacy & data', d: 'Download your data, clear the coach chat, reset or delete everything.', k: 'privacy data download export clear chat reset delete account' },
    { href: '#/settings', seg: ['settings', 'data'], ic: 'mail', t: 'Feedback & contact', d: 'Send feedback, feature requests or bug reports by email.', k: 'feedback contact email bug feature request developer' },
    { run: 'theme', ic: 'moon', t: 'Dark mode', d: 'Switch between light and dark.', k: 'dark mode light mode night theme display screen' },
    { run: 'lang', ic: 'globe', t: 'Language', d: 'Switch between Korean and English.', k: 'language korean english 한국어 영어' },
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
    PAGES.forEach((e) => out.push(Object.assign({ g: 'feat' }, e)));
    FEATURES.forEach((e) => out.push(Object.assign({ g: 'feat' }, e)));
    const catOf = (id) => c.CATEGORIES.find((x) => x.id === id);
    c.CATEGORIES.forEach((x) => out.push({ g: 'article', ic: x.icon || 'book', t: x.title, d: x.blurb, href: '#/learn?cat=' + x.id }));
    c.ARTICLES.forEach((a) => {
      const cat = catOf(a.cat);
      const body = [];
      (a.body || []).forEach((b) => { if (b.p) body.push(b.p); if (b.ul) body.push.apply(body, b.ul); });
      out.push({ g: 'article', ic: (cat && cat.icon) || 'book', t: a.title, d: a.summary, k: cat ? cat.title : '', body: body.concat(a.take || []), href: '#/learn/' + a.id });
    });
    c.ACTIVITIES.forEach((a) => out.push({ g: 'act', ic: a.icon || 'activity', t: a.title, d: (a.steps || [])[0], body: (a.steps || []).slice(1), href: '#/sos?activity=' + a.id }));
    const P = B.play;
    if (P && P.GAMES) {
      const content = { cards: P.CARDS, quiz: P.QUIZ, match: P.MATCH, balance: P.BALANCE, story: P.STORY, origin: [P.ORIGIN, P.ORIGIN_LINE] };
      P.GAMES.forEach((g) => out.push({ g: 'game', ic: g.ic || 'gamepad', t: g.title, d: g.blurb, body: strings(content[g.id]), href: '#/play?g=' + g.id }));
    }
    (c.FACTS || []).forEach((f) => out.push({ g: 'fact', ic: 'info', t: f.text, href: f.article ? '#/learn/' + f.article : '#/learn', fact: true }));
    const H = B.help;
    if (H) [].concat(H.KR || [], H.CRISIS || [], H.INTL || []).forEach((r) => out.push({ g: 'help', ic: r.ic || 'globe', t: r.t, d: r.d, k: (r.tag || '') + ' ' + (r.href || '').replace(/^tel:/, ''), href: '#/community?tab=help' }));
    (c.LINKS || []).forEach((l) => out.push({ g: 'link', ic: 'external', t: l.title, d: l.desc, k: l.org, href: l.url, ext: true }));
    return out;
  }

  /* each entry keeps its words in three forms: as shown, in English and in Korean */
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
      push(e.t, 10, 't'); push(e.k, 6, 'k'); push(e.d, 4, 'd'); (e.body || []).forEach((b) => push(b, 2, 'b'));
      return { e, f };
    });
    index = { lang, items };
    return items;
  }

  function terms(q) { return low(q).trim().split(/\s+/).filter(Boolean); }
  function find(q) {
    const ts = terms(q), whole = compact(q), res = [];
    if (!ts.length) return res;
    build().forEach((it) => {
      let score = 0;
      for (const t of ts) {
        let best = 0;
        for (const f of it.f) {
          if (f.w + 2 <= best) continue;
          const i = f.s.indexOf(t);
          if (i < 0 && f.c.indexOf(t) < 0) continue;
          let w = f.w;
          if (i === 0) w += 2; else if (i > 0 && /[\s(“"‘'\-]/.test(f.s[i - 1])) w += 1;
          if (w > best) best = w;
        }
        if (!best) return;                 // every word has to be found somewhere
        score += best;
      }
      const title = it.f[0];
      if (ts.length > 1 && title && title.c.indexOf(whole) >= 0) score += 5;
      res.push({ it, score });
    });
    res.sort((a, b) => b.score - a.score);
    return res;
  }

  /* the matched words, marked */
  function hl(text, ts) {
    const s = String(text), l = low(s), marks = [];
    ts.forEach((t) => { let i = l.indexOf(t); while (t && i >= 0) { marks.push([i, i + t.length]); i = l.indexOf(t, i + t.length); } });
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
    let i = -1; ts.forEach((t) => { const j = l.indexOf(t); if (j >= 0 && (i < 0 || j < i)) i = j; });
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
  function snippet(it, ts) {
    const e = it.e, hit = (f) => f.shown && ts.some((t) => f.s.indexOf(t) >= 0);
    const inTitle = it.f.some((f) => f.tag === 't' && hit(f));
    if (!inTitle) {
      const d = it.f.find((f) => f.tag === 'd' && hit(f)); if (d) return d.shown;
      const b = it.f.find((f) => f.tag === 'b' && hit(f)); if (b) return around(b.shown, ts);
    }
    return e.d ? B.t(e.d) : '';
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
          role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="srch-list" aria-label="Search BREATH" placeholder="Search features, articles, games">
        <button type="button" class="srch-x" tabindex="-1" aria-label="Close search">${ic('x')}</button>
      </div>`;
    const btn = root.querySelector('.srch-b'), input = root.querySelector('.srch-in'), xb = root.querySelector('.srch-x');
    const scrim = document.createElement('div'); scrim.className = 'srch-scrim'; scrim.setAttribute('aria-hidden', 'true');
    const panel = document.createElement('div'); panel.className = 'srch-p'; panel.id = 'srch-list'; panel.setAttribute('role', 'listbox'); panel.setAttribute('data-i18n-skip', '');
    panel.setAttribute('aria-label', B.t('Search results'));
    shell.appendChild(scrim); shell.appendChild(panel);

    let open = false, rows = [], act = -1, more = {}, last = '', closeT = 0;
    const phone = () => !!(window.matchMedia && window.matchMedia('(max-width: 900px)').matches);
    const bar = () => root.closest('.mtop');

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
        draw(input.value); panel.classList.add('on');
        input.setAttribute('aria-expanded', 'true');
        input.focus({ preventScroll: true });
        document.addEventListener('pointerdown', onOutside, true);
      } else {
        root.classList.remove('open'); scrim.classList.remove('on'); panel.classList.remove('on'); if (bar()) bar().classList.remove('srch-on');
        btn.setAttribute('aria-expanded', 'false'); input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant');
        input.tabIndex = -1; xb.tabIndex = -1;
        document.removeEventListener('pointerdown', onOutside, true);
        if (document.activeElement === input || panel.contains(document.activeElement)) { if (back) btn.focus({ preventScroll: true }); else input.blur(); }
        closeT = setTimeout(() => { if (!open) { input.value = ''; last = ''; more = {}; panel.innerHTML = ''; } }, 420);
      }
    }
    function onOutside(e) { if (!root.contains(e.target) && !panel.contains(e.target)) setOpen(false); }

    function row(it, ts, k) {
      const e = it.e, sn = e.fact ? '' : snippet(it, ts), t = titleOf(e);
      const attrs = e.run ? `type="button" data-run="${e.run}"` : `href="${esc(e.href)}"${e.ext ? ' target="_blank" rel="noopener noreferrer"' : ''}${e.seg ? ` data-seg-key="${e.seg[0]}" data-seg-id="${e.seg[1]}"` : ''}`;
      const tag = e.run ? 'button' : 'a', icn = e.run === 'theme' ? (B.theme.get() === 'dark' ? 'sun' : 'moon') : e.ic;
      return `<${tag} class="sr-i${e.fact ? ' sr-fact' : ''}" id="sr-o-${k}" role="option" aria-selected="false" ${attrs}>${ic(icn)}<span class="sr-tx"><b>${hl(t, ts)}</b>${sn ? `<small>${hl(sn, ts)}</small>` : ''}</span>${e.ext ? ic('external') : ''}</${tag}>`;
    }
    function draw(q) {
      last = q;
      const ts = terms(q), short = !ts.length || (!HANGUL.test(q) && q.trim().length < 2);
      act = -1; input.removeAttribute('aria-activedescendant');
      if (short) {
        const list = TRY[B.i18n.isKo() ? 'ko' : 'en'];
        panel.innerHTML = `<div class="sr-none"><p class="muted small">${esc(B.t('Type a word to find features, articles, games and help lines.'))}</p>
          <div class="sr-try">${list.map((w) => `<button type="button" class="chip sr-c" data-try="${esc(w)}">${ic('search')}${esc(w)}</button>`).join('')}</div></div>`;
        rows = Array.from(panel.querySelectorAll('.sr-c'));
        return;
      }
      const found = find(q);
      if (!found.length) {
        panel.innerHTML = `<div class="sr-none"><p><b>${esc(B.t('Nothing found for “{q}”.', { q: q.trim() }))}</b></p><p class="muted small">${esc(B.t('Try another word, or ask the coach.'))}</p>
          <a class="sr-i sr-ask" id="sr-o-0" role="option" aria-selected="false" href="#/coach?say=${encodeURIComponent(q.trim())}">${ic('chat')}<span class="sr-tx"><b>${esc(B.t('Ask the AI coach'))}</b><small>${esc(q.trim())}</small></span></a></div>`;
        rows = Array.from(panel.querySelectorAll('.sr-i'));
        return;
      }
      let k = 0;
      panel.innerHTML = GROUPS.map(([g, label]) => {
        const its = found.filter((r) => r.it.e.g === g); if (!its.length) return '';
        const shown = more[g] ? its : its.slice(0, PER);
        return `<div class="sr-grp" role="group" aria-labelledby="sr-g-${g}"><div class="sr-g" id="sr-g-${g}">${esc(B.t(label))}</div>
          ${shown.map((r) => row(r.it, ts, k++)).join('')}
          ${its.length > shown.length ? `<button type="button" class="sr-more" data-more="${g}">${esc(B.t('Show {n} more', { n: its.length - shown.length }))}</button>` : ''}</div>`;
      }).join('');
      rows = Array.from(panel.querySelectorAll('.sr-i, .sr-more'));
    }
    function mark(i) {
      rows.forEach((r, j) => { r.classList.toggle('on', j === i); if (r.getAttribute('role') === 'option') r.setAttribute('aria-selected', String(j === i)); });
      act = i;
      const r = rows[i];
      if (r && r.id) input.setAttribute('aria-activedescendant', r.id); else input.removeAttribute('aria-activedescendant');
      if (r) r.scrollIntoView({ block: 'nearest' });
    }
    function choose(el) {
      if (!el) return;
      if (el.dataset.try != null) { input.value = el.dataset.try; draw(input.value); input.focus({ preventScroll: true }); return; }
      if (el.dataset.more) { more[el.dataset.more] = true; const y = panel.scrollTop; draw(input.value); panel.scrollTop = y; input.focus({ preventScroll: true }); return; }
      if (el.dataset.run) {
        const r = el.dataset.run;
        setOpen(false);
        if (r === 'journey') B.flows.editJourney(() => B.refresh());
        else if (r === 'theme') { const t = document.querySelector('.mtop [data-theme-toggle]'); if (t) t.click(); else B.theme.set(B.theme.get() === 'dark' ? 'light' : 'dark'); }
        else if (r === 'lang') B.i18n.set(B.i18n.isKo() ? 'en' : 'ko');
        return;
      }
      if (el.dataset.segKey) { try { sessionStorage.setItem('breath.seg.' + el.dataset.segKey, el.dataset.segId); } catch (e) { /* private mode */ } }
      const href = el.getAttribute('href') || '';
      setOpen(false);
      if (el.target === '_blank') return true;                                         // a trusted link opens in a new tab as usual
      B.go(href);
    }

    btn.addEventListener('click', () => setOpen(!open, true));
    xb.addEventListener('click', () => setOpen(false, true));
    scrim.addEventListener('click', () => setOpen(false));
    input.addEventListener('input', () => { more = {}; draw(input.value); panel.scrollTop = 0; });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); if (!rows.length) return;
        mark(act < 0 ? (e.key === 'ArrowDown' ? 0 : rows.length - 1) : (act + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const el = rows[act >= 0 ? act : rows.findIndex((r) => r.classList.contains('sr-i'))];
        if (el && el.target === '_blank') el.click(); else choose(el);
      } else if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        if (input.value) { input.value = ''; draw(''); } else setOpen(false, true);
      }
    });
    panel.addEventListener('click', (e) => {
      const el = e.target.closest('.sr-i, .sr-more, .sr-c'); if (!el) return;
      if (el.target === '_blank' || (el.tagName === 'A' && (e.metaKey || e.ctrlKey || e.shiftKey || e.button))) { setOpen(false); return; }
      e.preventDefault(); choose(el);
    });
    panel.addEventListener('pointermove', (e) => { const el = e.target.closest('.sr-i, .sr-more, .sr-c'); const i = rows.indexOf(el); if (el && i !== act) mark(i); });
    panel.addEventListener('mousedown', (e) => { if (e.target.closest('.sr-more, .sr-c')) e.preventDefault(); });     // keep the keyboard up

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
        scrim.remove(); panel.remove(); clearTimeout(closeT);
        if (inst === this) inst = null;
      },
    };
  }

  B.search = { mount, find: (q) => find(q).map((r) => ({ title: titleOf(r.it.e), group: r.it.e.g, href: r.it.e.href || null, score: r.score })), open: () => inst && inst.open(), close: () => inst && inst.close() };
})();
