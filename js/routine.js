/* BREATH — "Today's routine"
 *
 * A short checklist for the day, built on this device from what the person told us in onboarding
 * (their trigger moments, what makes quitting hard, how ready they are) and from their last few
 * check-ins. Nobody has to chat first. Each idea can be ticked off; a ticked idea leaves the list
 * and moves to "Done today".
 *
 * If the person has designed a vape character (js/vape.js), a few of its "house rules" join the pool
 * (hide it in your bag, pack a snack, and — only for "cut down first" before the start date — a daily limit).
 * Every tick is also a hit on that character.
 *
 * This is rule-based (a scored shortlist with a little daily variety), NOT a live AI call — it works
 * offline, sends nothing anywhere, and never gives medical advice. The list is saved per day so it
 * doesn't change under your feet.
 */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const C = () => B.content;

  const ORDER = { start: 0, morning: 1, urge: 2, anytime: 3, evening: 4 };
  const WHEN_LABEL = { start: 'First step', morning: 'Morning', urge: 'When an urge hits', anytime: 'Anytime today', evening: 'Evening' };
  const MAX_PER_DAY = 10;
  const ALL = ['quit', 'prepare', 'explore'];
  const ACT = ['quit', 'prepare']; // ideas that assume the person wants to cut down or stop

  /* reuse the wording of the single "daily action" ideas, so there is one source for those texts */
  const fromAction = (id, o) => {
    const a = C().ACTIONS.find((x) => x.id === id) || { icon: 'check-circle', title: id, body: '', min: 2 };
    return Object.assign({ id: 'a-' + id, icon: a.icon, title: a.title, body: a.body, min: a.min, go: a.go, goLabel: a.goLabel }, o);
  };

  const POOL = [
    /* ---- first step ---- */
    { id: 's-start', when: 'start', icon: 'flag', min: 1, tags: ['any'], modes: ['quit'], auto: 'journey', go: 'journey', goLabel: 'Set my start date',
      title: 'Pick your start date', body: 'Start today or choose a day that feels right. You can change it later.' },

    /* ---- morning ---- */
    { id: 'm-water', when: 'morning', icon: 'droplet', min: 1, tags: ['any'],
      title: 'Start with a glass of water', body: 'Before your phone, before anything else. A small first win for the day.' },
    fromAction('reason', { id: 'm-reason', when: 'morning', tags: ['any'], modes: ACT }),
    { id: 'm-hard', when: 'morning', icon: 'target', min: 2, tags: ['any'], modes: ACT,
      title: 'Name your hardest moment today', body: 'After lunch, on the way home, tonight? Pick one idea from this list for that moment, so you’re ready before it arrives.' },
    { id: 'm-notice', when: 'morning', icon: 'eye', min: 1, tags: ['any'], modes: ['explore'],
      title: 'Today, just watch', body: 'You don’t have to change anything yet. If an urge shows up, notice when it came and what was going on.' },
    fromAction('stretch', { id: 'm-stretch', when: 'morning', tags: ['stress', 'work', 'any'] }),
    { id: 'r-hide', when: 'morning', icon: 'lock', min: 1, tags: ['any'], modes: ACT, vape: true,
      title: 'Hide it at the bottom of your bag', body: 'Out of sight is a little more out of mind — and it puts one more step between you and an urge. A high shelf or another room works too.' },
    { id: 'r-snack', when: 'morning', icon: 'heart', min: 2, tags: ['any'], modes: ACT, vape: true,
      title: 'Pack something for urge moments', body: 'Chocolate, jelly, nuts or gum — put it where you’ll reach first. Having it ready is half the win.' },

    /* ---- when an urge hits: a swap for the moment ---- */
    { id: 'u-choc', when: 'urge', icon: 'heart', min: 3, tags: ['stress', 'anxiety', 'night', 'bored', 'meals', 'habit'], modes: ACT, vape: true,
      title: 'Want to vape? Eat a piece of chocolate', body: 'Let it melt slowly and really taste it. It gives your mouth something to do while the urge rises and passes — usually within a few minutes.' },
    { id: 'u-sweet', when: 'urge', icon: 'gum', min: 3, tags: ['stress', 'bored', 'breaks', 'friends', 'habit', 'night'], modes: ACT, vape: true,
      title: 'Want to vape? Chew a jelly or a small sweet', body: 'Something to chew gives your mouth a job while the wave passes. One small piece, then check how the urge feels.' },
    { id: 'u-gum', when: 'urge', icon: 'gum', min: 3, tags: ['work', 'breaks', 'meals', 'friends', 'habit'], modes: ACT,
      title: 'Want to vape? Chew gum or a mint', body: 'Keep a pack in your pocket or bag so it’s there at the exact moment.' },
    { id: 'u-water', when: 'urge', icon: 'droplet', min: 2, tags: ['stress', 'bored', 'breaks', 'habit', 'night'], modes: ACT,
      title: 'Want to vape? Drink cold water, slowly', body: 'Small sips. Notice the cold and how it feels in your mouth. It gives your hands and mouth a job.' },
    { id: 'u-crunch', when: 'urge', icon: 'sprout', min: 3, tags: ['meals', 'bored', 'night', 'habit'], modes: ACT,
      title: 'Want to vape? Crunch on something', body: 'An apple, carrot sticks, nuts or ice. Something to chew keeps your mouth busy.' },
    { id: 'u-tea', when: 'urge', icon: 'leaf', min: 5, tags: ['meals', 'night', 'breaks'], modes: ACT,
      title: 'After a meal? Make a cup of tea', body: 'Same cue, new routine: the plate is cleared, the kettle goes on. Sip it slowly.' },
    { id: 'u-brush', when: 'urge', icon: 'droplet', min: 2, tags: ['meals', 'habit'], modes: ACT,
      title: 'After a meal? Brush your teeth right away', body: 'A fresh mouth is a clear signal that the meal is over.' },
    { id: 'u-walk', when: 'urge', icon: 'walk', min: 5, tags: ['stress', 'bored', 'breaks', 'work', 'friends', 'habit'], modes: ACT,
      title: 'Want to vape? Walk for five minutes', body: 'No destination. Count 20 steps, then 20 more, and look up. Come back when the wave has eased.' },
    { id: 'u-breathe', when: 'urge', icon: 'wind', min: 2, tags: ['stress', 'anxiety', 'work', 'night'], modes: ACT, go: '#/sos?activity=breathing', goLabel: 'Start now',
      title: 'Want to vape? Breathe in for 4, out for 6', body: 'Five slow rounds. A longer breath out helps your body settle.' },
    { id: 'u-ground', when: 'urge', icon: 'eye', min: 3, tags: ['anxiety', 'stress', 'friends'], modes: ACT, go: '#/sos?activity=ground', goLabel: 'Open it',
      title: 'Feeling anxious? Try 5-4-3-2-1 grounding', body: 'Name 5 things you can see, 4 you can feel, 3 you can hear, 2 you can smell and 1 you can taste.' },
    { id: 'u-hands', when: 'urge', icon: 'pencil', min: 3, tags: ['bored', 'breaks', 'habit', 'friends', 'night'], modes: ACT,
      title: 'Want to vape? Give your hands a job', body: 'Doodle, fidget or squeeze a stress ball for two minutes. Notice whether the urge feels different.' },
    { id: 'u-song', when: 'urge', icon: 'music', min: 4, tags: ['bored', 'stress', 'night', 'habit'], modes: ACT,
      title: 'Want to vape? Play one song all the way through', body: 'Pick one you love and give it your full attention. When it ends, check: has the urge changed?' },
    { id: 'u-text', when: 'urge', icon: 'message', min: 3, tags: ['friends', 'stress', 'night', 'anxiety'], modes: ACT,
      title: 'Want to vape? Message someone', body: 'Even “thinking of you” keeps you connected. You don’t have to explain anything.' },
    { id: 'u-timer', when: 'urge', icon: 'timer', min: 10, tags: ['any'], modes: ACT, go: '#/sos?activity=break', goLabel: 'Start timer',
      title: 'Want to vape? Wait ten minutes first', body: 'Start a timer and do something else. Urges rise, peak and pass — usually within minutes.' },
    { id: 'u-reality', when: 'urge', icon: 'info', min: 2, tags: ['any'], modes: ACT, go: '#/sos?activity=facts', goLabel: 'Open it',
      title: 'Want to vape? Read the reality check', body: 'Two minutes: what a vape actually does, what the time and money add up to, and one reason that matters to you.' },
    { id: 'u-hold', when: 'urge', icon: 'smile', min: 1, tags: ['friends'], modes: ACT,
      title: 'With friends? Keep a drink in your hand', body: 'A drink or a snack in your hand makes it easier to say no when it’s offered.' },
    { id: 'u-outside', when: 'urge', icon: 'sun', min: 5, tags: ['breaks', 'work'], modes: ACT,
      title: 'On your break? Step outside without it', body: 'Same break, new routine. Look at the sky for two minutes, or walk over to refill your water.' },
    { id: 'u-desk', when: 'urge', icon: 'stretch', min: 2, tags: ['work', 'stress'], modes: ACT,
      title: 'At your desk or in class? Do a two-minute reset', body: 'Roll your shoulders, stretch your neck and take three slow breaths. Then back to it.' },
    { id: 'x-notice', when: 'urge', icon: 'eye', min: 2, tags: ['any'], modes: ['explore'],
      title: 'Next time you feel an urge, just notice it', body: 'What was happening right before? Where do you feel it in your body? You don’t have to fight it or act on it.' },

    /* ---- anytime ---- */
    fromAction('walk', { id: 'a-walk', when: 'anytime', tags: ['stress', 'bored', 'breaks', 'work'] }),
    fromAction('water', { id: 'a-water', when: 'anytime', tags: ['bored', 'breaks', 'habit', 'meals', 'night'] }),
    fromAction('hands', { id: 'a-hands', when: 'anytime', tags: ['bored', 'breaks', 'habit', 'night'] }),
    fromAction('text', { id: 'a-text', when: 'anytime', tags: ['friends', 'stress', 'any'] }),
    fromAction('away', { id: 'a-away', when: 'anytime', tags: ['stress', 'anxiety', 'work'] }),
    fromAction('playlist', { id: 'a-playlist', when: 'anytime', tags: ['stress', 'bored'], modes: ACT }),
    fromAction('line', { id: 'a-line', when: 'anytime', tags: ['friends'], modes: ACT }),
    fromAction('swap', { id: 'a-swap', when: 'anytime', tags: ['habit', 'breaks', 'meals'], modes: ACT }),
    fromAction('read', { id: 'a-read', when: 'anytime', tags: ['any'] }),
    { id: 'r-limit', when: 'anytime', icon: 'target', min: 1, tags: ['any'], modes: ACT, vape: 'cutdown',
      title: 'Keep it to {n} times or fewer today', body: 'Count each one. Bringing the number down day by day is the goal — and on your start date it becomes zero.' },
    { id: 'a-practice', when: 'anytime', icon: 'buoy', min: 3, tags: ['any'], modes: ACT, go: '#/sos?activity=breathing', goLabel: 'Try it',
      title: 'Try the SOS tools once while you feel calm', body: 'Practising when you don’t need it makes it much easier when you do.' },
    { id: 't-person', when: 'anytime', icon: 'users', min: 3, tags: ['any'], teen: true, go: '#/teens', goLabel: 'Open teen guide',
      title: 'Think of one person you could tell — when you’re ready', body: 'No pressure and no deadline. The teen guide has sentences you can copy and use.' },

    /* ---- evening ---- */
    fromAction('checkin', { id: 'e-checkin', when: 'evening', tags: ['any'], auto: 'checkin' }),
    fromAction('notice', { id: 'e-notice', when: 'evening', tags: ['any'] }),
    fromAction('sleep', { id: 'e-sleep', when: 'evening', tags: ['night', 'stress', 'anxiety', 'any'] }),
    { id: 'u-night', when: 'evening', icon: 'moon', min: 2, tags: ['night'], modes: ['quit'],
      title: 'Keep it out of the bedroom tonight', body: 'Out of sight and out of reach — in another room or a bag. Night-time urges are easier to skip when it takes effort to get it.' },
  ];
  const byId = (id) => POOL.find((x) => x.id === id);

  const AUTO = {
    checkin: (p) => !!p.checkins[u.today()],
    journey: (p) => B.stats.journey(p).state !== 'none',
  };

  /* small seeded random, so "today" is stable for a person but different tomorrow */
  const rng = (seed) => { let s = (u.hash(seed) % 2147483646) + 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

  function context(p, usr) {
    const plan = p.plan || {};
    const tags = new Set((plan.tags || []).filter((x) => x && x !== 'other'));
    const hard = new Set((p.answers && p.answers.hard) || []);
    const t = u.today();
    const recent = new Set(); const seen = {}; let tough = 0;
    [1, 2, 3].forEach((i) => {
      const day = p.routine && p.routine[u.addDays(t, -i)];       // what was suggested lately, so the list rotates
      if (day && day.ids) day.ids.forEach((id) => { seen[id] = Math.max(seen[id] || 0, [0, 3.5, 2, 1][i]); });
      const e = p.checkins[u.addDays(t, -i)]; if (!e) return;
      if ((e.craving || 0) >= 2) tough++;
      (e.cravingContext || []).forEach((c) => { if (c && c !== 'other') recent.add(c); });
    });
    const jstate = B.stats.journey(p).state;
    const hasVape = !!(p.vape && !p.vape.shatteredAt);
    return { mode: plan.mode || 'explore', tags, hard, recent, seen, tough, teen: usr.ageGroup === 'under18', journey: jstate, checkedIn: !!p.checkins[t], hasVape, cutdown: hasVape && p.vape.style === 'cutdown' && jstate !== 'active', limit: p.vape ? p.vape.limit : 3 };
  }
  const eligible = (it, ctx) => (!it.modes || it.modes.includes(ctx.mode)) && (!it.teen || ctx.teen) && (!it.vape || ctx.hasVape) && (it.vape !== 'cutdown' || ctx.cutdown);

  function score(it, ctx, r) {
    const tg = it.tags && it.tags.length ? it.tags : ['any'];
    let s = Math.min(tg.filter((x) => ctx.tags.has(x)).length, 2) * 2;
    if (tg.includes('any')) s += 1;
    if (tg.some((x) => ctx.recent.has(x))) s += 2;
    if (ctx.hard.has('cravings') && ['u-timer', 'u-reality', 'u-breathe', 'a-practice'].includes(it.id)) s += 1.5;
    if (ctx.hard.has('social') && tg.includes('friends')) s += 1.5;
    if (ctx.hard.has('habit') && ['a-swap', 'u-brush', 'u-tea'].includes(it.id)) s += 1.5;
    if (ctx.hard.has('stress') && tg.includes('stress')) s += 1;
    if (it.auto === 'checkin' && !ctx.checkedIn) s += 4;
    if (it.vape === true) s += 2;           // the character’s own ideas show up a little more often
    if (it.vape === 'cutdown') s += 8;      // the daily limit is the point of that approach
    if (!it.auto) s -= ctx.seen[it.id] || 0;   // the check-in stays every day; everything else rotates
    return s + r() * 3;
  }
  const ranked = (when, ctx, skip, r) => POOL
    .filter((it) => (when ? it.when === when : it.when !== 'start') && eligible(it, ctx) && !skip.has(it.id))
    .map((it) => ({ it, s: score(it, ctx, r) })).sort((a, b) => b.s - a.s).map((x) => x.it);

  function generate(p, usr) {
    const ctx = context(p, usr);
    const r = rng(u.today() + '|' + usr.id);
    const used = new Set();
    const ids = [];
    const add = (when, n) => { ranked(when, ctx, used, r).slice(0, n).forEach((it) => { used.add(it.id); ids.push(it.id); }); };
    if (ctx.mode === 'quit' && ctx.journey === 'none') { used.add('s-start'); ids.push('s-start'); }
    add('morning', 1);
    add('urge', (ctx.mode === 'quit' ? 3 : ctx.mode === 'prepare' ? 2 : 1) + (ctx.tough >= 2 && ctx.mode !== 'explore' ? 1 : 0));
    let anytime = ctx.mode === 'explore' ? 2 : 1;
    if (ctx.teen) { used.add('t-person'); ids.push('t-person'); anytime = Math.max(0, anytime - 1); }
    add('anytime', anytime);
    add('evening', 1);
    ids.sort((a, b) => ORDER[byId(a).when] - ORDER[byId(b).when]);
    return ids;
  }

  function today(p, usr) {
    if (!p.routine) p.routine = {};
    const t = u.today();
    let rt = p.routine[t];
    if (!rt || !Array.isArray(rt.ids)) { rt = p.routine[t] = { ids: generate(p, usr), done: {}, skipped: [], n: 0 }; B.store.save(); }
    return rt;
  }

  function view(p, usr) {
    const rt = today(p, usr);
    let changed = false;
    rt.ids.forEach((id) => { const it = byId(id); if (it && it.auto && AUTO[it.auto](p) && !rt.done[id]) { rt.done[id] = Date.now(); changed = true; } });
    if (changed) B.store.save();
    const lim = p.vape ? p.vape.limit : 3;
    const items = rt.ids.map(byId).filter(Boolean).map((it) => Object.assign({}, it, { title: it.title.replace('{n}', lim), done: !!rt.done[it.id], doneAt: rt.done[it.id], whenLabel: WHEN_LABEL[it.when] }));
    const ctx = context(p, usr);
    const basis = [...ctx.tags].slice(0, 3).map((id) => { const x = C().TRIGGERS.find((tr) => tr.id === id); return x ? x.label : null; }).filter(Boolean);
    if (ctx.recent.size) basis.push('Recent check-ins');
    const pending = items.filter((x) => !x.done);
    const done = items.filter((x) => x.done).sort((a, b) => a.doneAt - b.doneAt);
    return { items, pending, done, total: items.length, doneN: done.length, basis, canMore: items.length < MAX_PER_DAY, allClear: items.length > 0 && !pending.length };
  }

  function complete(p, id) { const rt = p.routine && p.routine[u.today()]; if (!rt || !rt.ids.includes(id)) return; rt.done[id] = Date.now(); B.store.save(); }
  function undo(p, id) { const rt = p.routine && p.routine[u.today()]; if (!rt) return; const it = byId(id); if (it && it.auto && AUTO[it.auto](p)) return; delete rt.done[id]; B.store.save(); }

  /* replace one idea with another of the same kind (or just drop it when nothing else fits) */
  function swap(p, usr, id) {
    const rt = today(p, usr); const i = rt.ids.indexOf(id); if (i < 0) return;
    const it = byId(id); const ctx = context(p, usr);
    rt.skipped = rt.skipped || []; rt.skipped.push(id); rt.n = (rt.n || 0) + 1;
    const skip = new Set([...rt.ids, ...rt.skipped]);
    const next = ranked(it.when === 'start' ? 'anytime' : it.when, ctx, skip, rng(u.today() + '|' + usr.id + '|' + rt.n))[0];
    delete rt.done[id];
    if (next) rt.ids[i] = next.id; else rt.ids.splice(i, 1);
    rt.ids.sort((a, b) => ORDER[byId(a).when] - ORDER[byId(b).when]);
    B.store.save();
  }

  /* add one more idea, urges first */
  function more(p, usr) {
    const rt = today(p, usr); if (rt.ids.length >= MAX_PER_DAY) return;
    const ctx = context(p, usr); rt.n = (rt.n || 0) + 1;
    const skip = new Set([...rt.ids, ...(rt.skipped || [])]);
    const r = rng(u.today() + '|' + usr.id + '|m' + rt.n);
    const next = ranked('urge', ctx, skip, r)[0] || ranked(null, ctx, skip, r)[0];
    if (!next) return;
    rt.ids.push(next.id);
    rt.ids.sort((a, b) => ORDER[byId(a).when] - ORDER[byId(b).when]);
    B.store.save();
  }

  /* numbers for My Journey */
  const days = (p) => Object.keys(p.routine || {});
  const doneTotal = (p) => days(p).reduce((n, k) => n + Object.keys(p.routine[k].done || {}).length, 0);
  const doneBetween = (p, a, b) => days(p).filter((k) => k >= a && k <= b).reduce((n, k) => n + Object.keys(p.routine[k].done || {}).length, 0);
  function recentDone(p, limit) {
    const out = [];
    days(p).forEach((k) => { const d = p.routine[k].done || {}; Object.keys(d).forEach((id) => { const it = byId(id); if (it) out.push({ at: d[id], act: it }); }); });
    return out.sort((x, y) => y.at - x.at).slice(0, limit);
  }

  B.routine = { POOL, view, complete, undo, swap, more, find: byId, doneTotal, doneBetween, recentDone, WHEN_LABEL };
})();
