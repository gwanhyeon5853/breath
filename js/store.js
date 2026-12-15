/* BREATH — data store: local demo mode, or accounts + sync with BREATH's own server.
 *
 * DEMO MODE (config apiBase is ''): everything lives in this browser's localStorage. Nothing
 * is sent anywhere. The accounts here are *not* a security boundary — they exist so the
 * whole product flow (sign-up → onboarding → dashboard) works with no server.
 *
 * ACCOUNT MODE (config apiBase = 'https://…'): sign-up / log-in go to server/app.py. The
 * user's records are kept here too (instant, works offline) and copied to the server a moment
 * after every change, so the same account works on any device. The AI-coach chat is the one
 * thing that is NOT copied: it stays on the device. Guest sessions are always local-only.
 * The rest of the app talks only to B.store.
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
    play: {},              // mini games: { cards, quiz, match: {swaps, myths} best times in ms, balance, story } — choices and scores only, no free text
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


  /* ---------- optional server: accounts + sync ---------- */
  let API = String((B.cfg && B.cfg.apiBase) || '').replace(/\/+$/, '');
  if (!API && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { // dev only: point a local copy at a local server
    try { API = String(localStorage.getItem('breath.api') || '').replace(/\/+$/, ''); } catch (e) { /* ignore */ }
  }
  class ApiError extends Error { constructor(msg, status, code) { super(msg); this.status = status; this.code = code; } }
  const NET_MSG = 'We couldn’t reach the server. Check your connection and try again.';

  async function api(method, path, body, opts) {
    opts = opts || {};
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), opts.timeout || 15000);
    const headers = { 'Content-Type': 'application/json' };
    const token = opts.token !== undefined ? opts.token : (db.session && db.session.token);
    if (token) headers.Authorization = 'Bearer ' + token;
    let r;
    try {
      r = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl.signal, keepalive: !!opts.keepalive });
    } catch (e) { throw new ApiError(NET_MSG, 0, 'network'); } finally { clearTimeout(timer); }
    let j = {}; try { j = await r.json(); } catch (e) { /* empty body */ }
    if (!r.ok) throw new ApiError(j.message || 'Something went wrong. Please try again.', r.status, j.error);
    return j;
  }

  const remoteSession = () => !!(API && db.session && db.session.token);
  const forServer = (p) => { const o = Object.assign({}, p); delete o.chat; return o; }; // the coach chat never leaves the device
  const newer = (a, b) => (a && b ? ((a.updated || a.at || 0) >= (b.updated || b.at || 0) ? a : b) : (a || b));
  const uniq = (a, b) => Array.from(new Set([].concat(a || [], b || [])));

  /* Merge two copies of one person's records (this device vs the server) without losing entries.
   * Day-by-day records are unioned; everything else comes from whichever side was edited last. */
  function mergeData(srv, loc, localWins) {
    const w = localWins ? loc : srv, o = localWins ? srv : loc;
    const out = Object.assign({}, o, w);
    const byKey = (k, pick) => { const A = srv[k] || {}, Bk = loc[k] || {}; const r = {}; new Set(Object.keys(A).concat(Object.keys(Bk))).forEach((d) => { r[d] = A[d] && Bk[d] ? pick(A[d], Bk[d]) : (A[d] || Bk[d]); }); return r; };
    out.checkins = byKey('checkins', newer);
    out.actions = byKey('actions', (a, b) => (localWins ? b : a));
    out.routine = byKey('routine', (a, b) => { const x = localWins ? b : a, y = localWins ? a : b; return Object.assign({}, x, { done: Object.assign({}, y.done || {}, x.done || {}) }); });
    out.badges = byKey('badges', (a, b) => (String(a) <= String(b) ? a : b));
    const sosById = {}; (srv.sos || []).concat(loc.sos || []).forEach((x) => { if (x && x.id) sosById[x.id] = x; });
    out.sos = Object.values(sosById).sort((a, b) => (a.at || 0) - (b.at || 0));
    out.saved = uniq(srv.saved, loc.saved);
    out.reasons = uniq(srv.reasons, loc.reasons);
    return out;
  }

  let seq = 0, pushing = null, pushTimer = null, pulling = null;
  const sync = { state: API ? 'idle' : 'local' };            // 'local' | 'idle' | 'saved' | 'offline'
  function schedulePush(ms) { clearTimeout(pushTimer); pushTimer = setTimeout(() => { push(); }, ms); }
  function replaceInPlace(uid, next) {                      // keep the same object so open pages don't go stale
    const cur = db.data[uid];
    if (!cur) { db.data[uid] = ensure(next); return; }
    const chat = cur.chat;
    Object.keys(cur).forEach((k) => { delete cur[k]; });
    Object.assign(cur, ensure(next)); cur.chat = chat || [];
  }

  async function pull(force) {              // → true when this device's records changed
    if (!remoteSession()) return false;
    if (pulling) return pulling;
    const run = (async () => {
      const s = db.session, uid = s.userId;
      const r = await api('GET', '/v1/data');
      if (db.session !== s) return false;
      if (!r.data) { s.rev = 0; return false; }
      if (!force && r.updatedAt === s.rev) return false;
      const local = db.data[uid];
      const pend = !!(db.pending && db.pending[uid]);
      const merged = (s.dirty || pend) && local
        ? mergeData(r.data, forServer(local), pend || (s.localAt || 0) > r.updatedAt)   // edits made while logged out are the newest thing we know of
        : r.data;
      const changed = JSON.stringify(forServer(ensure(Object.assign({}, merged)))) !== JSON.stringify(forServer(local || {}));
      replaceInPlace(uid, merged);
      s.rev = r.updatedAt;
      if (db.pending && db.pending[uid]) { delete db.pending[uid]; s.dirty = true; schedulePush(200); }
      else if (s.dirty && changed) schedulePush(200);
      write();
      return changed;
    })();
    pulling = run;
    run.then(() => { pulling = null; }, () => { pulling = null; });
    return run;
  }

  async function push() {
    if (!remoteSession()) return false;
    if (pushing) return pushing;
    const run = (async () => {
      for (let tries = 0; tries < 3; tries++) {
        const s = db.session; if (!s || !s.dirty) return true;
        const uid = s.userId, mySeq = seq, p = db.data[uid]; if (!p) return true;
        try {
          const r = await api('PUT', '/v1/data', { data: forServer(p), base: s.rev || 0 });
          if (db.session !== s) return true;
          s.rev = r.updatedAt;
          if (mySeq === seq) { s.dirty = false; sync.state = 'saved'; }
          write();
          if (!s.dirty) return true;
        } catch (e) {
          if (e.status === 409) { try { await pull(true); } catch (e2) { sync.state = 'offline'; schedulePush(15000); return false; } continue; }
          if (e.status === 401) { sessionExpired(); return false; }
          sync.state = 'offline'; schedulePush(15000); return false;
        }
      }
      return false;
    })();
    pushing = run;
    run.then(() => { pushing = null; }, () => { pushing = null; });
    return run;
  }

  function sessionExpired() {
    const s = db.session; if (!s) return;
    if (s.dirty) { db.pending = db.pending || {}; db.pending[s.userId] = true; }
    db.session = null; write(); emit();
    if (B.resetShell) B.resetShell();
    if (B.u && B.u.toast) B.u.toast(B.t('Please log in again.'), { icon: 'lock' });
    if (B.go) B.go('#/login');
  }

  async function syncNow() {                // on start / when the tab comes back / when the network returns
    if (!remoteSession()) return;
    try {
      if (db.session.dirty) await push();
      if (await pull(false)) {
        emit();
        const a = document.activeElement;
        if (!(a && /^(input|textarea|select)$/i.test(a.tagName)) && B.refresh) B.refresh();
      }
      if (sync.state !== 'saved') sync.state = 'saved';
    } catch (e) {
      if (e.status === 401) sessionExpired(); else sync.state = 'offline';
    }
  }
  function startSync() {
    if (!API) return;
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); else if (remoteSession() && db.session.dirty) { clearTimeout(pushTimer); push(); } });
    window.addEventListener('online', syncNow);
    window.addEventListener('pagehide', () => {   // last-chance save when the tab is closed
      const s = db.session; if (!remoteSession() || !s.dirty || !db.data[s.userId]) return;
      try { api('PUT', '/v1/data', { data: forServer(db.data[s.userId]), base: s.rev || 0 }, { keepalive: true, timeout: 4000 }).catch(() => {}); } catch (e) { /* ignore */ }
    });
    // first sync once every script has loaded (it may re-draw the page)
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(syncNow, 0));
    else setTimeout(syncNow, 0);
  }

  /* a freshly authenticated account: remember it, then get its records */
  async function adopt(user, token, isNew) {
    const old = db.data[user.id];
    db.users[user.id] = Object.assign({}, user, { remote: true });
    db.session = { userId: user.id, token, rev: 0, dirty: false, localAt: 0 };
    if (isNew) { db.data[user.id] = ensure({}); db.session.dirty = true; db.session.localAt = Date.now(); }
    else if (!old) db.data[user.id] = ensure({});
    write();
    if (!isNew) {
      try { await pull(true); } catch (e) { /* offline right after login: keep local copy, retry later */ sync.state = 'offline'; }
    }
    if (db.session && db.session.dirty) schedulePush(100);
    write(); emit();
    return db.users[user.id];
  }

  const store = {
    remote() { return !!API; },                       // is the account server switched on for this site?
    account() { const x = store.user(); return !!(x && x.remote); },   // is the person using a server account right now?
    syncState() { return remoteSession() ? sync.state : 'local'; },
    onChange(fn) { listeners.push(fn); return () => listeners.splice(listeners.indexOf(fn), 1); },
    save() { if (remoteSession()) { seq++; db.session.dirty = true; db.session.localAt = Date.now(); schedulePush(1500); } write(); emit(); },

    user() { const id = db.session && db.session.userId; return id && db.users[id] ? db.users[id] : null; },
    p() { const usr = store.user(); if (!usr) return null; db.data[usr.id] = ensure(db.data[usr.id] || {}); return db.data[usr.id]; },
    isGuest() { const x = store.user(); return !!(x && x.guest); },

    /* Throws a friendly Error if the signup fields aren't acceptable; returns the cleaned values. */
    validateSignup({ name, email, password, ageGroup }) {
      email = String(email || '').trim().toLowerCase();
      name = String(name || '').trim();
      if (!name) throw new Error('Please add a name or nickname.');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('That email doesn’t look right.');
      if (String(password || '').length < 8) throw new Error('Use at least 8 characters for your password.');
      if (ageGroup === 'under14') throw new Error('BREATH can’t be used by anyone under 14 yet.');
      if (ageGroup !== 'under18' && ageGroup !== '18plus') throw new Error('Please choose your age group.');
      if (!API && Object.values(db.users).some((x) => x.email === email)) throw new Error('An account with this email already exists. Try logging in.');
      return { name, email };
    },
    async signup({ name, email, password, ageGroup, consent }) {
      ({ name, email } = store.validateSignup({ name, email, password, ageGroup }));
      if (API) {
        const r = await api('POST', '/v1/signup', { name, email, password, ageGroup, consent: consent || {} }, { token: null });
        return adopt(r.user, r.token, true);
      }
      const salt = newSalt();
      const usr = { id: u.uid(), name, email, salt, hash: await hashPw(password, salt), ageGroup, createdAt: Date.now() };
      db.users[usr.id] = usr;
      db.data[usr.id] = ensure({});
      db.session = { userId: usr.id };
      store.save();
      return usr;
    },
    async login(email, password) {
      email = String(email || '').trim().toLowerCase();
      const BAD = 'We couldn’t find an account with that email and password.';
      const legacy = () => Object.values(db.users).find((x) => x.email === email && !x.guest && !x.remote && x.hash);
      if (API) {
        try {
          const r = await api('POST', '/v1/login', { email, password }, { token: null });
          return await adopt(r.user, r.token, false);
        } catch (e) {
          if (e.code !== 'login' && e.code !== 'network') throw e;
          const old = legacy();           // an account made in this browser before the server existed
          if (!old || (await hashPw(password, old.salt)) !== old.hash) throw e;
          db.session = { userId: old.id }; store.save(); return old;
        }
      }
      const usr = legacy();
      if (!usr || (await hashPw(password, usr.salt)) !== usr.hash) throw new Error(BAD);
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
    /* Log out. For a server account: save anything unsaved first, then remove this device's copy. */
    async logout() {
      const s = db.session;
      if (s && s.token && API) {
        let saved = true;
        if (s.dirty) saved = await Promise.race([push(), new Promise((r) => setTimeout(() => r(false), 6000))]);
        try { await api('POST', '/v1/logout', undefined, { timeout: 5000, token: s.token }); } catch (e) { /* the token simply expires */ }
        clearTimeout(pushTimer);
        db.session = null;
        if (saved) { delete db.users[s.userId]; delete db.data[s.userId]; if (db.pending) delete db.pending[s.userId]; }
        else { db.pending = db.pending || {}; db.pending[s.userId] = true; }   // couldn't save: keep it here until the next login
      } else db.session = null;
      write(); emit();
    },
    async deleteAccount() {
      const usr = store.user(); if (!usr) return;
      if (usr.remote && API && db.session && db.session.token) await api('DELETE', '/v1/account');   // throws if it fails: nothing is removed
      clearTimeout(pushTimer);
      delete db.data[usr.id]; delete db.users[usr.id]; if (db.pending) delete db.pending[usr.id]; db.session = null; store.save();
    },
    async updateUser(patch) {
      const usr = store.user();
      if (usr.remote && API && db.session && db.session.token) {
        const r = await api('PATCH', '/v1/me', patch);
        Object.assign(usr, r.user, { remote: true });
      } else Object.assign(usr, patch);
      write(); emit();
    },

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
  startSync();
})();
