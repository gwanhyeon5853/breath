/* BREATH — "My Vape": the rules behind the character.
 *
 * The person designs the vape they are trying to leave behind and it becomes a character that
 * lives on the home screen: it counts down to the goal, cheers them on, asks how the day went
 * and cracks a little more with every day and every checklist item — then breaks on goal day.
 *
 * This is a GAME LAYER on top of the person's real progress. Everything here is rule-based and
 * runs on this device (no live AI, nothing is sent anywhere). The character is cosmetic: it
 * never claims anything medical, never tempts, and meets a slip with kindness.
 *
 *   HP     = 10 for every day of the goal.
 *   Days   = every vape-free day takes 7 HP off (only while the journey is running).
 *   Hits   = every checklist item you tick takes 1 HP off — at most 3 per goal day, and only 15%
 *            of the bar before your start date. They are never lost, so a slip heals the days
 *            part only.
 *   Goal day reached → the character breaks.
 */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const A = () => B.vapeArt;

  const ALL = new Set();                 // every English line (used by the translation checker)
  const T = (s) => { ALL.add(s); return s; };

  const DEFAULTS = { name: '', design: 'pod', color: '#7ED4B6', color2: '', accent: '#FFFFFF', pattern: 'none', flavor: 'mint', ice: false, style: 'stop', limit: 3 };
  const DAY_HP = 7, HP_PER_DAY = 10, HIT_CAP_PER_DAY = 3, PRE_START_SHARE = 0.15;

  /* ---------- the daily questions ---------- */
  const Q = [
    { id: 'mood', field: 'mood', text: T('How was your day?'), opts: [[4, T('Great')], [3, T('Good')], [2, T('Okay')], [1, T('Rough')]] },
    { id: 'vaped', field: 'vaped', text: T('How many times have you vaped today?'), opts: [['none', T('Not at all')], ['few', T('1–2 times')], ['some', T('3–5 times')], ['many', T('6 or more')]] },
    { id: 'craving', field: 'craving', text: T('Any cravings today?'), opts: [[0, T('None')], [1, T('A little')], [2, T('Some')], [3, T('Strong')]] },
    { id: 'practice', field: 'difficulty', text: T('How’s your quitting practice going?'), opts: [[1, T('Going well')], [3, T('Up and down')], [4, T('Hard')], [5, T('I need help')]] },
  ];
  const VAPED = { none: [0, 0], few: [1, 2], some: [3, 5], many: [6, 99] };

  /* ---------- what it says ---------- */
  const CHEERS = [T('Fighting!'), T('Let’s win this!'), T('You’ve got this!'), T('One day at a time!'), T('Stay strong!'), T('Keep hitting!')];
  const CHEERS_LATE = [T('Almost there!'), T('Don’t stop now!'), T('So close!')];
  const STAGE_LINES = [
    [T('I look tough, but I’m only as strong as the habit you give me.'), T('Full HP and feeling smug. Let’s see how long that lasts.'), T('Every checklist item you tick is a punch. Ready to start swinging?')],
    [T('Hey… was that a crack? Nice hit.'), T('Okay, I felt that. Keep it up and I’ll be in trouble.'), T('I’m a little less sure of myself today. That’s your doing.')],
    [T('I’m wobbling. Whatever you’re doing — it’s working.'), T('More cracks every day. I don’t love it, but I’m proud of you.'), T('My HP is dropping fast. Your streak is stronger than I thought.')],
    [T('Ow! I’m falling apart. Please keep doing exactly what you’re doing.'), T('I can’t keep a straight face anymore. You’re winning.'), T('Look at me — taped up and scared. That’s all you.')],
    [T('I’m barely holding together. A few more days and I’m gone.'), T('Dizzy… everything’s spinning. You’re so close.'), T('Pieces keep falling off me. Don’t stop now.')],
    [T('This is it. One more push and I’m done for.'), T('I can feel myself breaking. You did this.'), T('Please don’t ease up now — I’m almost gone!')],
  ];
  const L = {
    none: T('You haven’t picked a start date yet. Pick one and the countdown begins — I’ll be right here.'),
    upcoming: T('Your start date is in {n} days. Until then, tick items on the checklist — each one takes a bite out of me.'),
    tomorrow: T('Your start date is tomorrow. Get your checklist ready — I’m already nervous.'),
    dayOne: T('Day one. You started today — and I’m already nervous.'),
    lastDay: T('Just 1 more day. I can barely stand — one more round and I’m done for.'),
    noHits: T('Tick something on your checklist to land your first hit today.'),
    oneHit: T('You’ve landed 1 hit on me today.'),
    hits: T('You’ve landed {n} hits on me today.'),
    allDone: T('Every checklist item is done today. I’m shaking.'),
    urge: T('Urges rise, peak and pass. Try an urge item on your checklist — or open SOS.'),
    since: T('Since your last visit I’ve lost {n} HP.'),
    skipped: T('No questions today. Tick something on your checklist whenever you like — I’m not going anywhere. Yet.'),
    allAnswered: T('That’s today’s check-in — saved to your journey. I’ll be here tomorrow.'),
    cheerStart: T('Get ready!'),
    cheerDay1: T('Day one!'),
    cheerLast: T('Tomorrow’s the day!'),
    cheerSet: T('Let’s set a date!'),
    working: T('Here it comes…'),
    workingLine: T('This is the moment. Watch me fall apart.'),
  };
  const R = {                                    // reactions to the daily answers
    mood: { 4: T('Love that. Let’s keep the good day going.'), 3: T('Nice. Steady days are exactly how I lose.'), 2: T('Okay is fine. You showed up — that counts.'), 1: T('I’m sorry it was a rough one. Go easy on yourself tonight.') },
    vaped: {
      zeroActive: T('Zero. That’s a point for you.'),
      zero: T('Zero today — that’s a great day.'),
      slip: T('Thanks for telling me straight. One slip doesn’t erase what you’ve learned — it only changes today’s round.'),
      within: T('That’s within your limit of {n}. Nice work.'),
      over: T('That’s over your limit of {n} today — but now you know your real number. Tomorrow’s a new round.'),
      plain: T('Thanks for being honest. Knowing your real number is the first step.'),
    },
    craving: { 0: T('No cravings. Enjoy that.'), 1: T('A little is normal. You noticed it and moved on — that’s the skill.'), 2: T('Some cravings — thanks for being honest. They rise, peak and pass.'), 3: T('Strong cravings are tough. If one is hitting right now, SOS is right here.') },
    practice: {
      1: T('Love to hear it. Keep leaning on the checklist.'),
      3: T('Up and down is normal. The checklist is there for the down moments.'),
      4: T('Hard is normal at this stage. Pick the next urge item on your checklist and just do that one.'),
      5: T('Thank you for saying so — that takes guts. Here are some quick ways to get help.'),
    },
    safety: T('If you ever feel unsafe, please contact your local emergency number.'),
  };
  const WIN = {
    title: T('You beat {name}!'),
    body: T('You reached your {n}-day goal and it fell apart. That was you, every single day — not luck, and not a vape.'),
    again: T('Meet a tougher challenger'),
    replay: T('Watch it break again'),
  };

  /* ---------- numbers ---------- */
  const createdKey = (v) => u.dateKey(new Date(v.createdAt || Date.now()));

  function streak(p) {
    const has = (k) => p.routine && p.routine[k] && Object.keys(p.routine[k].done || {}).length > 0;
    let key = u.today(); if (!has(key)) key = u.addDays(key, -1);
    let n = 0; while (has(key)) { n++; key = u.addDays(key, -1); }
    return n;
  }

  function status(p) {
    const v = p && p.vape; if (!v) return null;
    const j = B.stats.journey(p);
    const t = u.today();
    const target = j.target, max = target * HP_PER_DAY;
    const active = j.state === 'active';
    const hits = B.routine.doneBetween(p, createdKey(v), t);
    const cap = active ? target * HIT_CAP_PER_DAY : Math.round(max * PRE_START_SHARE);
    const dmgHits = Math.min(hits, cap);
    const dmgDays = active ? Math.min(j.days, target) * DAY_HP : 0;
    const defeated = !!v.shatteredAt;
    const dmg = j.reached ? max : Math.min(max - 1, dmgDays + dmgHits);
    const ratio = dmg / max;
    const left = active ? Math.max(0, target - j.days) : null;
    return {
      v, j, target, max, active, hits, dmgHits, dmgDays, dmg, ratio,
      hp: max - dmg, stage: A().stageOf(ratio), left,
      dday: active ? (left === 0 ? 'D-DAY' : 'D-' + left) : j.state === 'upcoming' ? 'D-' + j.daysToStart : 'D-?',
      reached: j.reached, defeated,
      hitsToday: B.routine.doneBetween(p, t, t),
      streak: streak(p),
      name: v.name || 'Puff',
    };
  }

  function artOpts(p, st, extra) {
    const v = p.vape; const fl = A().flavorOf(v.flavor);
    return Object.assign({
      design: v.design, color: v.color, color2: v.color2, accent: v.accent, pattern: v.pattern, flavor: v.flavor, ice: !!v.ice,
      flavorLabel: A().flavorName(fl, !!v.ice, B.t),
      dmg: st ? st.ratio : 0, seed: u.hash(String(v.createdAt || 1)) % 100000,
      label: B.t('{name}, your vape character, {state}.', { name: v.name || 'Puff', state: B.t(st && st.defeated ? 'defeated' : A().STAGE_LABELS[st ? st.stage : 0]) }),
    }, extra || {});
  }

  /* ---------- the daily questions ---------- */
  function nextQuestion(p) {
    const v = p.vape; if (!v || v.skipDate === u.today()) return null;
    const ci = p.checkins[u.today()] || {};
    return Q.find((q) => ci[q.field] == null) || null;
  }
  const answered = (p) => { const ci = p.checkins[u.today()] || {}; return Q.every((q) => ci[q.field] != null); };

  /* saves the answer into today's check-in (the same record the Check-in page uses) and returns what to say back */
  function answer(p, qid, raw) {
    const q = Q.find((x) => x.id === qid); if (!q) return null;
    const v = isNaN(+raw) ? raw : +raw;
    B.store.upsertCheckin(u.today(), { [q.field]: v });
    B.stats.checkBadges();
    const st = status(p); const teen = (B.store.user() || {}).ageGroup === 'under18';
    const out = { text: '', chips: [], note: '' };
    if (qid === 'mood') out.text = R.mood[v];
    else if (qid === 'craving') { out.text = R.craving[v]; if (v >= 3) out.chips.push({ label: 'Open SOS', go: '#/sos' }); }
    else if (qid === 'practice') {
      out.text = R.practice[v];
      if (v === 4) out.chips.push({ label: 'Open SOS', go: '#/sos' });
      if (v === 5) { out.chips.push({ label: 'Open SOS', go: '#/sos' }, { label: 'Talk to the coach', go: '#/coach' }, { label: 'Find support', go: '#/community' }); if (teen) out.chips.push({ label: 'Teen guide', go: '#/teens' }); out.note = R.safety; }
    } else if (qid === 'vaped') {
      if (v === 'none') out.text = st.active ? R.vaped.zeroActive : R.vaped.zero;
      else if (st.active) { out.text = R.vaped.slip; out.chips.push({ label: 'Start again today', act: 'vape-restart' }, { label: 'Keep going', act: 'vape-dismiss' }); }
      else if (p.vape.style === 'cutdown' && p.vape.limit) {
        const within = VAPED[v][1] <= p.vape.limit;
        out.text = within ? R.vaped.within : R.vaped.over; out.n = p.vape.limit;
      } else out.text = R.vaped.plain;
    }
    return out;
  }
  const skipToday = (p) => { p.vape.skipDate = u.today(); B.store.save(); };
  const unskip = (p) => { p.vape.skipDate = null; B.store.save(); };

  /* ---------- what the character says right now ---------- */
  function speak(p, st) {
    const t = u.today(); const ci = p.checkins[t] || {};
    const seed = t + '|' + st.name;
    const pick = (arr, salt) => arr[u.hash(seed + (salt || '')) % arr.length];
    const out = { cheer: '', line: '', sub: '', n: 0, subN: 0, chips: [] };
    const j = st.j;
    if (st.defeated) { out.cheer = 'K.O.!'; return out; }
    if (j.state === 'none') { out.cheer = L.cheerSet; out.line = L.none; out.chips.push({ label: 'Set my start date', act: 'vape-start' }); return out; }
    if (j.state === 'upcoming') {
      out.cheer = L.cheerStart;
      if (j.daysToStart === 1) out.line = L.tomorrow; else { out.line = L.upcoming; out.n = j.daysToStart; }
    } else if (st.left === 1) { out.cheer = L.cheerLast; out.line = L.lastDay; }
    else if (j.days === 0) { out.cheer = L.cheerDay1; out.line = L.dayOne; }
    else { out.cheer = pick(st.stage >= 4 ? CHEERS_LATE : CHEERS, 'c'); out.line = pick(STAGE_LINES[st.stage], 'l'); }
    if ((ci.craving || 0) >= 2) { out.sub = L.urge; out.chips.push({ label: 'Open SOS', go: '#/sos' }); }
    else if (!st.hitsToday) out.sub = L.noHits;
    else { const r = B.routine.view(p, B.store.user()); if (r.total && !r.pending.length) out.sub = L.allDone; else if (st.hitsToday === 1) out.sub = L.oneHit; else { out.sub = L.hits; out.subN = st.hitsToday; } }
    return out;
  }

  /* ---------- changes the person makes ---------- */
  function saveDesign(p, d, opts = {}) {
    const old = p.vape || {};
    const v = Object.assign({}, DEFAULTS, old, d);
    v.name = String(v.name || '').trim().slice(0, 20) || 'Puff';
    v.limit = u.clamp(parseInt(v.limit, 10) || 3, 1, 30);
    if (!old.createdAt || opts.fresh) { v.createdAt = Date.now(); v.shatteredAt = null; v.seen = null; v.skipDate = null; }
    p.vape = v;
    B.store.save();
    B.stats.checkBadges();
    return v;
  }

  /* demo data: a character that is a couple of weeks into the fight, with some ticked checklists */
  function seed(p) {
    const t = u.today();
    let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    // someone who already designed their own keeps its look (only the fight is backdated); otherwise a sample character
    const look = p.vape || { name: 'Puff', design: 'podmod', color: '#7ED4B6', accent: '#FFFFFF', pattern: 'none', flavor: 'mint' };
    p.vape = Object.assign({}, DEFAULTS, look, { createdAt: Date.parse(u.addDays(t, -18) + 'T09:00:00'), shatteredAt: null, shatteredGoal: null, seen: null, skipDate: null });
    const ids = B.routine.POOL.filter((x) => !x.auto && !x.teen && (!x.modes || x.modes.includes('quit')) && !x.vape).map((x) => x.id);
    p.routine = {};
    for (let i = 18; i >= 1; i--) {
      const key = u.addDays(t, -i); const n = 2 + Math.floor(rnd() * 3); const pick = [];
      while (pick.length < n) { const id = ids[Math.floor(rnd() * ids.length)]; if (!pick.includes(id)) pick.push(id); }
      const done = {}; pick.slice(0, n - (rnd() < 0.3 ? 1 : 0)).forEach((id, k) => { done[id] = Date.parse(key + 'T' + String(Math.min(9 + k * 3, 23)).padStart(2, '0') + ':00:00'); });
      p.routine[key] = { ids: pick, done, skipped: [], n: 0 };
    }
  }

  B.vape = {
    DEFAULTS, Q, VAPED, WIN, L, R, STAGE_LINES, CHEERS, CHEERS_LATE, DAY_HP, HP_PER_DAY, HIT_CAP_PER_DAY, PRE_START_SHARE,
    status, artOpts, nextQuestion, answered, answer, skipToday, unskip, speak, saveDesign, seed, streak,
    texts: () => Array.from(ALL),
  };
})();
