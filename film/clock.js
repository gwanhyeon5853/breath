/* BREATH film — the film's own clock. Load this before any other script.
 *
 * The film is not played, it is rendered: one frame at a time, as slowly as the computer needs, then the frames are put into a video.
 * So time here is not the wall clock. performance.now(), Date, requestAnimationFrame, setTimeout and setInterval only move when the
 * renderer says so (FILMCLOCK.advance(seconds)); Math.random gives the same numbers on every run. That way the app's own 3D vape
 * (js/vape3d.js, which animates itself with requestAnimationFrame) moves exactly as it would on a phone, frame by frame, and every
 * render of the film comes out the same.
 */
(function () {
  'use strict';
  const realRAF = window.requestAnimationFrame.bind(window);
  const realTimeout = window.setTimeout.bind(window);
  const realNow = performance.now.bind(performance);
  const RealDate = window.Date;
  const D0 = RealDate.UTC(2027, 0, 1, 0, 0, 0);          // the film's "today"
  let vt = 0;                                           // virtual milliseconds since the film page started
  let rafId = 0, timerId = 0;
  let rafs = new Map();
  let timers = [];

  performance.now = () => vt;
  class FilmDate extends RealDate {
    constructor(...a) { if (a.length === 0) super(D0 + vt); else super(...a); }
    static now() { return D0 + vt; }
  }
  FilmDate.UTC = RealDate.UTC; FilmDate.parse = RealDate.parse;
  window.Date = FilmDate;

  window.requestAnimationFrame = (cb) => { const id = ++rafId; rafs.set(id, cb); return id; };
  window.cancelAnimationFrame = (id) => { rafs.delete(id); };
  window.setTimeout = (fn, ms, ...args) => {
    const id = ++timerId;
    if (typeof fn === 'function') timers.push({ id, at: vt + Math.max(0, +ms || 0), fn, args, every: 0 });
    return id;
  };
  window.setInterval = (fn, ms, ...args) => {
    const id = ++timerId, every = Math.max(1, +ms || 1);
    if (typeof fn === 'function') timers.push({ id, at: vt + every, fn, args, every });
    return id;
  };
  window.clearTimeout = window.clearInterval = (id) => { timers = timers.filter((t) => t.id !== id); };

  /* the same random numbers on every run (xorshift32) */
  let seed = 0x9E3779B9;
  Math.random = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };

  const paint = () => new Promise((res) => realRAF(() => realRAF(res)));
  const micro = () => new Promise((res) => realTimeout(res, 0));

  window.FILMCLOCK = {
    get ms() { return vt; },
    get t() { return vt / 1000; },
    realNow, realRAF, realTimeout, RealDate, paint, micro,
    reseed(s) { seed = (s >>> 0) || 1; },
    /* move the clock to a moment (milliseconds, never backwards): the timers that are due fire in order, each at its own time */
    async to(ms) {
      const target = Math.max(vt, ms);
      for (let guard = 0; guard < 10000; guard++) {
        let due = null;
        for (const t of timers) if (t.at <= target && (!due || t.at < due.at || (t.at === due.at && t.id < due.id))) due = t;
        if (!due) break;
        vt = Math.max(vt, due.at);
        if (due.every) due.at += due.every; else timers = timers.filter((t) => t !== due);
        try { due.fn(...due.args); } catch (e) { console.error('[film timer]', e); }
        await micro();
      }
      vt = target;
    },
    /* every animation-frame callback that is waiting runs once, with the clock's time (this is "the next screen refresh") */
    flush() {
      const cbs = Array.from(rafs.values()); rafs = new Map();
      for (const cb of cbs) { try { cb(vt); } catch (e) { console.error('[film raf]', e); } }
      return cbs.length;
    },
    async advance(sec) { await this.to(vt + Math.max(0, sec) * 1000); this.flush(); },
  };
})();
