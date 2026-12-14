/* BREATH — local data store + demo auth.
 *
 * DEMO MODE: everything lives in this browser's localStorage. Nothing is sent
 * anywhere. The accounts here are *not* a security boundary — they exist so the
 * whole product flow (sign-up → onboarding → dashboard) works with no server.
 * To go to production, swap this file's persistence for Supabase / Postgres
 * and a real auth provider; the rest of the app talks only to B.store.
 */
(function () {
  const B = window.BREATH;
  const u = B.u;
  const KEY = 'breath.v1';

  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
  if (!db || typeof db !== 'object') db = { v: 1, users: {}, session: null, data: {} };
  db.users = db.users || {}; db.data = db.data || {};

  const listeners = [];
  function write() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* private mode: keep in memory */ } }
  function emit() { listeners.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } }); }

  const defaults = () => ({
    onboarded: false,
    answers: {},
    skipped: [],
    plan: null,
    quitAt: null,          // 'YYYY-MM-DD' — start of the current vape-free stretch
    attempts: [],          // [{start, end|null}] full history; never deleted on restart
    goalDays: 30,
    weeklySpend: null,     // optional, user-entered
    resets: [],            // [{at, note, prevDays}]
    checkins: {},          // { 'YYYY-MM-DD': {...} }
    sos: [],
    chat: [],
    actions: {},           // { 'YYYY-MM-DD': {id, done, skips} }  (older single daily action)
    routine: {},           // { 'YYYY-MM-DD': {ids:[], done:{id:ts}, skipped:[], n} }  today's routine checklist
    vape: null,            // the "My Vape" character: {name, design, color, accent, pattern, flavor, style, limit, createdAt, shatteredAt, …}
    badges: {},            // { id: 'YYYY-MM-DD' }
    saved: [],             // saved article ids
    reasons: [],           // "my reasons" shown on hard moments
    settings: { aiPersonalize: true, reminderOn: false, reminderTime: '20:00' },
    createdAt: Date.now(),
  });
  function ensure(p) {
    const d = defaults();
    Object.keys(d).forEach((k) => { if (p[k] === undefined) p[k] = d[k]; });
    p.settings = Object.assign(d.settings, p.settings || {});
    return p;
  }

  /* ---------- crypto helpers (demo-grade) ---------- */
  const b64e = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function hashPw(pw, saltB64) {
    if (!(window.crypto && crypto.subtle)) return 'weak:' + btoa(unescape(encodeURIComponent(saltB64 + pw)));
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: b64d(saltB64), iterations: 100000, hash: 'SHA-256' }, key, 256);
    return b64e(bits);
  }
  const newSalt = () => b64e(crypto.getRandomValues(new Uint8Array(16)));

  const store = {
    onChange(fn) { listeners.push(fn); return () => listeners.splice(listeners.indexOf(fn), 1); },
    save() { write(); emit(); },

    user() { const id = db.session && db.session.userId; return id && db.users[id] ? db.users[id] : null; },
    p() { const usr = store.user(); if (!usr) return null; db.data[usr.id] = ensure(db.data[usr.id] || {}); return db.data[usr.id]; },
    isGuest() { const x = store.user(); return !!(x && x.guest); },

    /* Throws a friendly Error if the signup fields aren't acceptable; returns the cleaned values. */
    validateSignup({ name, email, password }) {
      email = String(email || '').trim().toLowerCase();
      name = String(name || '').trim();
      if (!name) throw new Error('Please add a name or nickname.');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('That email doesn’t look right.');
      if (String(password || '').length < 8) throw new Error('Use at least 8 characters for your password.');
      if (Object.values(db.users).some((x) => x.email === email)) throw new Error('An account with this email already exists. Try logging in.');
      return { name, email };
    },
    async signup({ name, email, password, ageGroup }) {
      ({ name, email } = store.validateSignup({ name, email, password }));
      const salt = newSalt();
      const usr = { id: u.uid(), name, email, salt, hash: await hashPw(password, salt), ageGroup: ageGroup || null, createdAt: Date.now() };
      db.users[usr.id] = usr;
      db.data[usr.id] = ensure({});
      db.session = { userId: usr.id };
      store.save();
      return usr;
    },
    async login(email, password) {
      email = String(email || '').trim().toLowerCase();
      const usr = Object.values(db.users).find((x) => x.email === email && !x.guest);
      if (!usr) throw new Error('We couldn’t find an account with that email and password.');
      if ((await hashPw(password, usr.salt)) !== usr.hash) throw new Error('We couldn’t find an account with that email and password.');
      db.session = { userId: usr.id };
      store.save();
      return usr;
    },
    guest() {
      const usr = { id: u.uid(), name: 'Friend', email: '', guest: true, ageGroup: null, createdAt: Date.now() };
      db.users[usr.id] = usr; db.data[usr.id] = ensure({}); db.session = { userId: usr.id };
      store.save();
      return usr;
    },
    logout() { db.session = null; store.save(); },
    deleteAccount() {
      const usr = store.user(); if (!usr) return;
      delete db.data[usr.id]; delete db.users[usr.id]; db.session = null; store.save();
    },
    updateUser(patch) { Object.assign(store.user(), patch); store.save(); },

    /* ---------- journey ---------- */
    setQuitDate(key) {
      const p = store.p();
      const last = p.attempts[p.attempts.length - 1];
      if (key === null) { if (last && !last.end) p.attempts.pop(); p.quitAt = null; return store.save(); }
      if (last && !last.end) last.start = key; else p.attempts.push({ start: key, end: null });
      p.quitAt = key;
      store.save();
    },
    restart(note) {
      const p = store.p(); const t = u.today();
      const prevDays = p.quitAt ? Math.max(0, u.diffDays(p.quitAt, t)) : 0;
      const last = p.attempts[p.attempts.length - 1];
      if (last && !last.end) last.end = t;
      p.attempts.push({ start: t, end: null });
      p.resets.push({ at: t, note: note || '', prevDays });
      p.quitAt = t;
      store.save();
    },

    /* ---------- records ---------- */
    upsertCheckin(key, patch) {
      const p = store.p();
      p.checkins[key] = Object.assign({}, p.checkins[key] || {}, patch, { at: (p.checkins[key] && p.checkins[key].at) || Date.now(), updated: Date.now() });
      store.save();
      return p.checkins[key];
    },
    addSos(s) { const p = store.p(); p.sos.push(Object.assign({ id: u.uid(), at: Date.now() }, s)); store.save(); },
    addChat(msg) { const p = store.p(); p.chat.push(Object.assign({ at: Date.now() }, msg)); if (p.chat.length > 300) p.chat.splice(0, p.chat.length - 300); store.save(); },
    clearChat() { store.p().chat = []; store.save(); },

    /* ---------- data rights ---------- */
    exportData() {
      const usr = store.user(); const p = store.p();
      return JSON.stringify({ exportedAt: new Date().toISOString(), app: 'BREATH (demo)', account: { name: usr.name, email: usr.email, ageGroup: usr.ageGroup, createdAt: new Date(usr.createdAt).toISOString() }, data: p }, null, 2);
    },
    resetJourneyData() {
      const p = store.p(); const keep = { onboarded: p.onboarded, answers: p.answers, skipped: p.skipped, plan: p.plan, settings: p.settings };
      if (p.vape) keep.vape = Object.assign({}, p.vape, { createdAt: Date.now(), shatteredAt: null, shatteredGoal: null, seen: null, skipDate: null }); // keep the look, start the fight over
      const fresh = ensure(Object.assign({}, keep)); db.data[store.user().id] = fresh; store.save();
    },

    /* ---------- sample data so a reviewer can see charts + insights ---------- */
    seedDemo() {
      const p = store.p(); const t = u.today();
      let s = 7;
      const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
      const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
      p.checkins = {}; p.sos = []; p.actions = {}; p.routine = {}; p.badges = {};
      const start = u.addDays(t, -18);
      p.attempts = [{ start: u.addDays(t, -30), end: start }, { start, end: null }];
      p.quitAt = start;
      p.resets = [{ at: start, note: 'A rough night out with friends.', prevDays: 12 }];
      p.goalDays = 30;
      p.onboarded = true;
      if (!p.plan) p.plan = B.plan.build(p.answers = { why: 'quit', motivation: ['health', 'goals'], triggers: ['stress', 'breaks'], hard: ['stress', 'cravings'], support: 'all' });
      const helpedPool = ['breathing', 'walk', 'friend', 'water', 'music', 'break'];
      for (let i = 20; i >= 0; i--) {
        if (i !== 0 && rnd() < 0.14) continue; // a few missed days
        const key = u.addDays(t, -i);
        const progress = (20 - i) / 20;
        const hardDay = rnd() < 0.3 - progress * 0.15;
        const mood = u.clamp(Math.round(2.3 + progress * 1.1 + (rnd() - 0.5) * 1.4 - (hardDay ? 1 : 0)), 1, 4);
        const craving = u.clamp(Math.round((hardDay ? 2.4 : 1.1) - progress * 0.8 + rnd() * 0.9), 0, 3);
        const ctx = craving ? [rnd() < 0.62 ? 'stress' : pick(['bored', 'friends', 'breaks'])] : [];
        const helped = rnd() < 0.8 ? [rnd() < 0.55 ? 'breathing' : pick(helpedPool)] : [];
        if (helped.includes('break') || (rnd() < 0.35)) helped.push('break');
        p.checkins[key] = { mood, difficulty: u.clamp(Math.round(5 - mood * 0.9 + craving * 0.5 + (rnd() - 0.5)), 1, 5), craving, cravingContext: ctx, helped: Array.from(new Set(helped)), improve: pick(['', '', 'Sleep earlier', 'Walk after lunch']), at: Date.parse(key + 'T20:00:00'), updated: Date.parse(key + 'T20:00:00') };
      }
      const feelings = ['stress', 'stress', 'bored', 'stress', 'friends', 'habit'];
      const kinds = ['breathing', 'breathing', 'break', 'activity', 'breathing', 'talk'];
      feelings.forEach((f, idx) => {
        const day = u.addDays(t, -(17 - idx * 3));
        const before = u.clamp(3 + Math.round(rnd() * 2), 1, 5);
        p.sos.push({ id: u.uid(), at: Date.parse(day + 'T' + (idx % 2 ? '21:10:00' : '18:40:00')), feeling: f, support: kinds[idx], intensityBefore: before, intensityAfter: u.clamp(before - 1 - Math.round(rnd()), 1, 5), durationSec: 90 + Math.round(rnd() * 200), done: true });
      });
      p.actions[t] = { id: null, done: false };
      p.reasons = p.reasons.length ? p.reasons : ['I want to breathe easier on my morning runs.', 'I’m saving for the trip I keep talking about.'];
      if (B.vape && B.vape.seed) B.vape.seed(p);   // a character a couple of weeks into the fight, so the home screen has something to show
      B.stats.awardBadges(p, true);
      store.save();
    },
  };
  B.store = store;
})();
