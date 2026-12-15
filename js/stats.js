/* BREATH — progress maths, insights, badges. Everything here is derived from
 * what the person actually recorded; nothing is invented. */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const C = () => B.content;

  const entries = (p) => Object.keys(p.checkins).sort().map((k) => Object.assign({ key: k }, p.checkins[k]));
  const within = (key, n, end = u.today()) => { const d = u.diffDays(key, end); return d >= 0 && d < n; };

  function journey(p) {
    const t = u.today();
    const target = p.goalDays || 30;
    let state = 'none', days = 0, daysToStart = 0;
    if (p.quitAt) {
      const d = u.diffDays(p.quitAt, t);
      if (d < 0) { state = 'upcoming'; daysToStart = -d; } else { state = 'active'; days = d; }
    }
    let longest = 0;
    (p.attempts || []).forEach((a) => {
      if (a.start > t) return;
      const end = a.end && a.end < t ? a.end : t;
      longest = Math.max(longest, Math.max(0, u.diffDays(a.start, end)));
    });
    const pct = Math.min(1, days / target);
    return { state, days, daysToStart, target, pct, quitAt: p.quitAt, longest, restarts: (p.resets || []).length, reached: state === 'active' && days >= target };
  }

  function checkinRun(p) { // current consecutive-day check-in streak (today optional)
    let key = u.today();
    if (!p.checkins[key]) key = u.addDays(key, -1);
    let n = 0;
    while (p.checkins[key]) { n++; key = u.addDays(key, -1); }
    return n;
  }
  function longestCheckinRun(p) {
    const keys = Object.keys(p.checkins).sort();
    let best = 0, run = 0, prev = null;
    keys.forEach((k) => { run = prev && u.diffDays(prev, k) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = k; });
    return best;
  }

  /* last n days ending at endKey (inclusive) */
  function series(p, n = 7, endKey = u.today()) {
    return Array.from({ length: n }, (_, i) => { const key = u.addDays(endKey, -(n - 1 - i)); return { key, e: p.checkins[key] || null }; });
  }

  function money(p) {
    const j = journey(p);
    if (!p.weeklySpend || j.state !== 'active') return null;
    return Math.round((p.weeklySpend / 7) * j.days);
  }

  /* ---------------- badges ---------------- */
  const BADGES = [
    { id: 'first', title: 'First Step', icon: 'sprout', how: 'Finish onboarding or log your first check-in.', test: (p) => p.onboarded || Object.keys(p.checkins).length > 0 },
    { id: 'week', title: 'One Week of Progress', icon: 'calendar-check', how: '7 vape-free days, or 7 days of check-ins.', test: (p) => journey(p).longest >= 7 || Object.keys(p.checkins).length >= 7 },
    { id: 'aware', title: 'Self Awareness', icon: 'eye', how: 'Notice your triggers 5 times in check-ins or SOS.', test: (p) => entries(p).filter((e) => e.cravingContext && e.cravingContext.length).length + p.sos.filter((s) => s.feeling).length >= 5 },
    { id: 'consist', title: 'Consistency', icon: 'target', how: 'Check in 4 days in a row.', test: (p) => longestCheckinRun(p) >= 4 },
    { id: 'forward', title: 'Keep Moving Forward', icon: 'flag', how: 'Start again after a hard day, or finish an SOS session.', test: (p) => p.resets.length > 0 || p.sos.some((s) => s.done) },
    { id: 'breath', title: 'Deep Breath', icon: 'wind', how: 'Complete a guided breathing exercise.', test: (p) => p.sos.some((s) => s.done && s.support === 'breathing') },
    { id: 'month', title: 'A Month of Progress', icon: 'mountain', how: '30 vape-free days in a row.', test: (p) => journey(p).longest >= 30 },
    { id: 'goal', title: 'Goal Reached', icon: 'award', how: 'Reach the goal you set for yourself.', test: (p) => journey(p).reached || (p.goalDays && journey(p).longest >= p.goalDays) },
    { id: 'curious', title: 'Curious Mind', icon: 'gamepad', how: 'Play all five mini games to the end.', test: (p) => !!(p.play && p.play.cards && p.play.quiz && p.play.match && p.play.balance && p.play.story) },
    { id: 'slayer', title: 'Vape Shattered', icon: 'zap', how: 'Reach your goal and watch your vape character break.', test: (p) => !!(p.vape && p.vape.shatteredAt) },
  ];
  function awardBadges(p, silent) {
    const fresh = [];
    BADGES.forEach((b) => { if (!p.badges[b.id] && b.test(p)) { p.badges[b.id] = u.today(); fresh.push(b); } });
    return fresh;
  }
  /* award + persist + toast. Call after any recorded action. */
  function checkBadges() {
    const p = B.store.p(); if (!p) return [];
    const fresh = awardBadges(p);
    if (fresh.length) { B.store.save(); fresh.forEach((b, i) => setTimeout(() => u.toast(`New badge: ${b.title}`, { icon: 'award', ms: 4200 }), 500 + i * 900)); }
    return fresh;
  }

  /* ---------------- insights (evidence-based, with thresholds) ---------------- */
  const HELP_PHRASE = { breathing: 'breathing exercises', walk: 'short walks', break: 'taking breaks', friend: 'talking to someone', water: 'water or a snack', music: 'music', coach: 'talking to the coach' };
  const hourBucket = (h) => (h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : h >= 17 && h < 22 ? 'evening' : 'late at night');

  function insights(p) {
    const out = [];
    const all = entries(p);
    const total = all.length;

    // 1. Craving context
    const win = all.filter((e) => within(e.key, 7)).length >= 3 ? 7 : 14;
    const tally = {}; let n = 0;
    all.filter((e) => within(e.key, win) && (e.craving || 0) > 0).forEach((e) => (e.cravingContext || []).forEach((c) => { tally[c] = (tally[c] || 0) + 1; n++; }));
    p.sos.filter((s) => s.at && u.diffDays(u.dateKey(new Date(s.at)), u.today()) < win && s.feeling).forEach((s) => { tally[s.feeling] = (tally[s.feeling] || 0) + 1; n++; });
    const top = Object.entries(tally).sort((a, b) => b[1] - a[1])[0];
    if (n >= 3 && top && top[1] >= 2 && top[1] / n >= 0.4) {
      const tr = C().TRIGGERS.find((t) => t.id === top[0]) || { short: top[0] };
      out.push({ id: 'trigger', icon: 'zap', title: 'Your most common trigger', text: `You reported more cravings around ${tr.short} ${win === 7 ? 'this week' : 'over the last two weeks'}.`, evidence: `${top[1]} of ${n} logged craving moments` });
    }

    // 2. What seems to help (difficulty with vs without)
    const diff = all.filter((e) => typeof e.difficulty === 'number');
    let best = null;
    Object.keys(HELP_PHRASE).forEach((h) => {
      const w = diff.filter((e) => (e.helped || []).includes(h)).map((e) => e.difficulty);
      const wo = diff.filter((e) => !(e.helped || []).includes(h)).map((e) => e.difficulty);
      if (w.length >= 2 && wo.length >= 2) { const gap = u.avg(wo) - u.avg(w); if (gap >= 0.5 && (!best || gap > best.gap)) best = { h, gap, a: u.avg(w), b: u.avg(wo), nw: w.length }; }
    });
    if (best) out.push({ id: 'helps', icon: 'sparkles', title: 'Something that seems to help', text: `Your daily check-ins show that ${HELP_PHRASE[best.h]} has been helpful — days with it averaged a difficulty of ${best.a.toFixed(1)} vs ${best.b.toFixed(1)} on other days.`, evidence: `Based on ${diff.length} check-ins` });

    // 3. SOS effect
    const rated = p.sos.filter((s) => s.done && typeof s.intensityBefore === 'number' && typeof s.intensityAfter === 'number');
    if (rated.length >= 2) {
      const drop = u.avg(rated.map((s) => s.intensityBefore - s.intensityAfter));
      out.push({ id: 'sos', icon: 'buoy', title: 'How SOS sessions have gone', text: drop > 0.2 ? `After an SOS session, the urge dropped by ${drop.toFixed(1)} points on average (on a 1–5 scale).` : 'The urge hasn’t eased much after SOS sessions yet. That’s useful to know — try a different activity next time.', evidence: `${rated.length} completed sessions` });
    }

    // 4. Mood trend
    const cur = all.filter((e) => within(e.key, 7) && e.mood).map((e) => e.mood);
    const prev = all.filter((e) => u.diffDays(e.key, u.today()) >= 7 && u.diffDays(e.key, u.today()) < 14 && e.mood).map((e) => e.mood);
    if (cur.length >= 3 && prev.length >= 3) {
      const d = u.avg(cur) - u.avg(prev);
      out.push({ id: 'mood', icon: 'trend', title: 'Mood this week', text: d > 0.3 ? 'Your mood check-ins are trending up compared with last week.' : d < -0.3 ? 'Mood has dipped a little compared with last week. That’s okay — it might be a good week to lean on support.' : 'Your mood has been steady compared with last week.', evidence: `${cur.length} vs ${prev.length} check-ins` });
    }

    // 5. Time of day for SOS
    if (p.sos.length >= 3) {
      const b = {}; p.sos.forEach((s) => { const k = hourBucket(new Date(s.at).getHours()); b[k] = (b[k] || 0) + 1; });
      const t = Object.entries(b).sort((x, y) => y[1] - x[1])[0];
      if (t[1] / p.sos.length >= 0.5) out.push({ id: 'time', icon: 'clock', title: 'When urges hit hardest', text: `Most of your SOS sessions start in the ${t[0]}. A planned routine for that time may help.`, evidence: `${t[1]} of ${p.sos.length} sessions` });
    }

    // 6. Consistency
    const wk = all.filter((e) => within(e.key, 7)).length;
    if (total >= 2) out.push({ id: 'consist', icon: 'calendar-check', title: 'Consistency', text: wk >= 5 ? `You checked in ${wk} of the last 7 days. That steady attention is exactly what builds self-awareness.` : `You checked in ${wk} of the last 7 days. Even a quick check-in helps your insights get sharper.`, evidence: `${total} check-ins in total` });

    return { list: out, total, needed: Math.max(0, 3 - total) };
  }

  /* weekly roll-up for My Journey */
  function week(p, endKey = u.today()) {
    const s = series(p, 7, endKey);
    const logged = s.filter((d) => d.e);
    const moods = logged.map((d) => d.e.mood).filter(Boolean);
    const startKey = s[0].key;
    const sos = p.sos.filter((x) => { const k = u.dateKey(new Date(x.at)); return k >= startKey && k <= endKey; });
    const acts = Object.keys(p.actions).filter((k) => k >= startKey && k <= endKey && p.actions[k].done).length + (B.routine ? B.routine.doneBetween(p, startKey, endKey) : 0);
    return { days: s, checkins: logged.length, avgMood: u.avg(moods), cravingDays: logged.filter((d) => d.e.craving > 0).length, sos: sos.length, actions: acts };
  }

  B.stats = { journey, checkinRun, longestCheckinRun, series, money, BADGES, awardBadges, checkBadges, insights, week, entries };
})();
