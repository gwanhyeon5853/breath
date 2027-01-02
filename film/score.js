/* BREATH film — the score: every sound of the film in one place.
 *
 * The sound is the first film's again: the same engine and the same voices (film/sound.js), on the same 120 beats a minute. What is new is how it is
 * played: this film is a fight, so its turn is dark (a closed, minor bed, a low "dun!", the opponent's mumbling voice, a few plucked notes on tiptoe)
 * and mine is bright (the bed opens to major, a beat, and one sound of its own for every feature of the app: a breath, three ticks, typing, a page,
 * a climbing month, a telephone, a pen).
 *
 * The moments come from the pictures themselves: MARK(name, t) in the scenes, TL for the parts. Nothing is timed twice. Most sounds start on the frame
 * the picture changes on (at() rounds up to it); speech and the music's offbeats are free.
 *
 *   FILM.score()      called by FILMSOUND.render once the page is ready: fills FILM.cues = [[seconds, voice, options], …] and FILM.bed
 *                     (gain in dB, pan −1‥1, note names like 'D5')
 */
(function () {
  'use strict';
  const F = window.FILM;
  const at = (t) => Math.ceil(t * F.FPS - 1e-6) / F.FPS;
  F.snap = at;
  F.music = ['pulse', 'pluck', 'hat'];                                       // what the 'sfx' mix leaves out (with the bed)

  F.score = () => {
    const M = window.MARKS, T = TL.at, END = TL.end, one = (n) => M[n][0], db0 = (o) => o || {};
    const cue = (t, name, o) => F.cue(at(t), name, Object.assign({ board: t }, db0(o))), free = (t, name, o) => F.cue(t, name, Object.assign({ board: t }, db0(o)));
    /* a riser starts at a and is cut off at b; a whoosh starts at a and is loudest at b */
    const riser = (a, b, o) => cue(a, 'riser', Object.assign({ len: at(b) - at(a) }, o)), whoosh = (a, peak, o) => cue(a, 'whoosh', Object.assign({ rise: Math.max(0.03, at(peak) - at(a)) }, o));
    const ping = (t, note, o) => cue(t, 'click', Object.assign({ note }, o)), pings = (t, notes, step, o) => notes.forEach((n, i) => free(at(t) + i * step, 'click', Object.assign({ note: n, ring: 0.16, pan: i % 2 ? 0.14 : -0.14 }, o)));
    const burst = (t, frames, o) => frames.forEach((k, i) => F.cue(at(t) + k / F.FPS, 'tick', Object.assign({ board: t, f: 3300 + i * 140, pan: i % 2 ? 0.12 : -0.12 }, o)));      // a number rolling
    /* the music: a thump on the beats, a small tick between them */
    const groove = (a, b, o) => { const q = Object.assign({ g: -14, hat: -8, every: 0.5 }, o); for (let t = a; t < b - 0.01; t += q.every) { free(t, 'pulse', { gain: q.g }); if (q.hat > -90) free(t + q.every / 2, 'hat', { gain: q.hat, f: 4200, pan: 0.18 }); } };
    const tiptoe = (list, o) => list.forEach(([t, note, pan]) => free(t, 'pluck', Object.assign({ note, pan: pan || 0, gain: -23 }, o)));

    /* ---------- the opponent's voice: a mumble that says the vowels of its lines ---------- */
    M.blip.forEach((b) => {
      const last = b.k === b.n - 1, sad = b.t > T('help') && b.t < T('ko'), up = last && b.ask;
      const tune = 1 + 0.11 * Math.sin(b.k * 2.3 + b.line * 1.7) + (b.k === 0 ? 0.1 : 0) - 0.05 * (b.k / b.n), f = (b.big ? 118 : sad ? 108 : 136) * tune;
      free(b.t - 0.004, 'voice', { f: up ? f * 1.12 : f, v: b.v, len: last ? 0.13 : 0.064, from: up ? 0.9 : 1.1, to: up ? 1.5 : last ? 0.72 : 0.94, size: b.big ? 0.76 : sad ? 0.8 : 0.86, growl: b.big ? 0.85 : 0.6, breath: sad ? 1.5 : 0.55, wetAmt: sad ? 0.5 : 0.16, gain: b.big ? -6.5 : sad ? -8.5 : -8.5 });
    });
    const sneer = (t, k) => free(t, 'laugh', k === 'laugh' ? { n: 3, step: 0.085, f: 150, v: 'e', size: 0.88, gain: -9 } : { n: 2, step: 0.1, f: 118, v: 'eu', size: 0.84, gain: -11 });
    const ouch = (t, k = 0) => free(t, 'voice', { f: 300 + 22 * k, v: k % 2 ? 'i' : 'a', len: 0.1, rel: 0.07, from: 0.84, mid: 1.42, to: 0.72, size: 1.16, growl: 0.3, gain: -9.5 });

    /* ---------- its turn and mine ---------- */
    const turns = M.thud.filter((x) => x.t < T('ko')), TUNES = [['F3', 'G#3', 'A3'], ['G#3', 'F3', 'E3'], ['F3', 'A3', 'G#3'], ['A3', 'G#3', 'F3'], ['G#3', 'A3', 'A#3'], ['F3', 'F3', 'F3'], []];
    turns.forEach((x, i) => {
      const t = x.t - 0.22, big = x.k > 1, lonely = i === 6, w = M.rise[i].t;
      whoosh(t - 0.1, t + 0.16, { tail: 0.12, lo: 1700, hi: 330, from: 0.1, to: 0, gain: -9.5, body: 0.7, air: 0.6 });                 // it drops down to us
      if (!lonely) cue(t + 0.1, 'hit', { pitch: -4, weight: 0.9, gain: -18 });                                                       // "du-
      cue(x.t, 'impact', { tail: big ? 1.7 : 1.0, bell: 0, sub: big ? 1.3 : 1.05, air: 0.4, gain: big ? -10.5 : lonely ? -15 : -13 });   // -dun!"
      if (!lonely) cue(x.t, 'stab', { gain: big ? -11 : -13.5, ring: big ? 0.3 : 0.17, notes: big ? ['D2', 'G#2', 'D3', 'F3', 'G#3', 'B3'] : undefined });
      tiptoe((TUNES[i] || []).map((n, k) => [t + 0.5 + k * 0.25, n, k % 2 ? 0.25 : -0.25]).filter(([u]) => u < w - 0.05 && !big));
    });
    M.sneer.forEach((x) => { if (x.t < T('slip')) sneer(x.t, x.k); });
    const HOME = ['D5', 'E5', 'F#5', 'G5', 'A5', 'B5', 'D6'];
    M.rise.forEach((x, i) => {
      whoosh(x.t, x.t + 0.26, { tail: 0.2, lo: 280, hi: 2900, dir: 'up', from: 0, to: 0, spread: 0.6, gain: -7, body: 0.5 });             // the window comes up from below …
      free(x.t + 0.08, 'voice', { f: 250, v: 'o', len: 0.11, rel: 0.06, from: 0.8, to: 1.7, size: 1.15, growl: 0.25, gain: -12 });         // … "oh?" …
      cue(x.t + 0.14, 'hit', { gain: -15, weight: 0.8, pitch: 3 }); cue(x.t + 0.3, 'pop', { f: 330, gain: -15 });                        // … its name lands, and the opponent lands on it
      ping(x.t + 0.14, HOME[i], { gain: -15.5, ring: 0.3, spark: 0.9 });
    });
    /* a hit: a dry punch, something hollow, "ow!", the days and the HP roll, two bright notes for me */
    const punch = (t, i, o) => {
      const q = Object.assign({ g: 0, ring: true }, o);
      riser(t - 0.34, t, { gain: -10 + q.g }); whoosh(t - 0.1, t, { tail: 0.12, lo: 420, hi: 3400, dir: 'up', from: 0, to: 0, gain: -10 + q.g });
      cue(t, 'hit', { sub: 0.9, crack: 0.45 + 0.06 * i, weight: 1.15, gain: -10 + q.g }); cue(t, 'bonk', { pitch: i, gain: -12 + q.g }); ouch(at(t) + 0.045, i);
      burst(t + 0.05, [0, 2, 5, 9], { gain: -22 }); if (q.ring) pings(t + 0.17, [['A5', 'D6'], ['B5', 'E6'], ['A5', 'F#6']][i % 3], 0.09, { gain: -15, ring: 0.26 });
      cue(t + 0.44, 'pop', { f: 210, gain: -20 });                                                                                     // it comes down again
    };

    /* ============ the lungs ============ */
    cue(0, 'impact', { tail: 2.3, bell: 'D6', bellAmt: 0.55, gain: -12.6 });                                                           // (the first film's first sound)
    M.heart.forEach((h) => cue(h.t, 'heart', { gain: h.dark ? -7.5 : -9.5, soft: !h.dark }));
    cue(0.4, 'click', { f: 520, gain: -18 });                                                                                          // the finger takes the handle
    { const d = one('drag'), e = d.t + d.len; cue(d.t, 'swipe', { len: d.len, r0: 15, r1: 5, from: 0.6, to: -0.8, gain: -8 }); cue(d.t, 'dread', { len: d.len, tail: 0.5, hi: 1500, gain: -11 }); cue(e, 'impact', { tail: 2, bell: 0, sub: 1.1, air: 0.7, gain: -12 }); }
    cue(2.64, 'hit', { pitch: -4, weight: 1.1, gain: -15 }); cue(3.02, 'wheeze', { len: 0.72, gain: -5.5 }); cue(3.78, 'wheeze', { len: 0.7, gain: -4.5, pan: 0.15 });
    { const b = one('blackout'); cue(b.t, 'dread', { len: b.len, tail: 0.03, hi: 3200, gain: -10.5 }); riser(b.t, b.t + b.len, { gain: -5.5 }); }

    /* ============ who did it? In the dark: a dull thud, two eyes, a grin. Then the light, and it is this small ============ */
    cue(M.caption[0].t, 'hit', { pitch: -7, weight: 1.3, sub: 0.6, slap: 0.3, gain: -15, wetAmt: 0.6 });
    { const e = one('eyes').t, g = one('grin').t, l = one('light').t;
      ping(e, 'D#6', { gain: -18, ring: 0.3, pan: -0.25 }); free(at(e) + 0.05, 'click', { note: 'A5', gain: -19, ring: 0.3, pan: 0.25 });
      cue(e + 0.16, 'bonk', { pitch: -6, gain: -19, pan: -0.45 }); cue(e + 0.38, 'bonk', { pitch: -4, gain: -19, pan: 0.45 });                 // it looks left, and right
      cue(g, 'dread', { len: at(l) - at(g) - 0.02, tail: 0.02, hi: 3400, gain: -8.5 }); free(g + 0.05, 'laugh', { n: 4, step: 0.108, f: 94, v: 'eu', size: 0.74, growl: 0.95, gain: -5.5, wetAmt: 0.4 });
      cue(l, 'click', { f: 1500, ring: 0.018, gain: -12, wetAmt: 0.05 }); cue(l, 'pop', { f: 520, gain: -11 }); cue(l + 0.05, 'boing', { f: 160, len: 0.66, gain: -8 });
      tiptoe([[l + 0.5, 'D3', -0.2], [l + 0.75, 'F#3', 0.2], [l + 1.25, 'A3', -0.2]]); }
    cue(M.caption[1].t, 'hit', { pitch: 5, gain: -14 });
    M.laugh.forEach((x) => free(x.t, 'laugh', x.big ? { n: x.n, step: x.step, f: 104, v: 'a', size: 0.74, growl: 0.9, gain: -4, wetAmt: 0.42 } : { n: x.n, step: x.step, f: 305, v: 'i', size: 1.45, growl: 0.2, gain: -8.5 }));
    [1.0, 1.18].forEach((d) => cue(one('light').t + d, 'pop', { f: 300, gain: -19 }));

    /* ============ made from your own vape: the first films' glass notes, one for every shape, flavour, colour and pattern ============ */
    { const t = T('make'), N = ['D5', 'E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'A5', 'B5', 'E6', 'G5', 'B5', 'D6'];
      M.swap.forEach((x) => { if (x.i < 13) ping(x.t, N[x.i], { gain: x.i === 6 ? -13 : -15, ring: x.i < 7 ? 0.15 : 0.18, pan: x.i % 2 ? 0.25 : -0.25, spark: 0.8 }); if (x.i > 6 && x.i < 10) whoosh(x.t - 0.05, x.t, { tail: 0.12, lo: 600, hi: 3200, from: -0.3, to: 0.3, gain: -12, body: 0.2 }); if (x.i > 9 && x.i < 13) cue(x.t, 'ticks', { n: 5, span: 0.07, gain: -21 }); });
      /* the 54 flavours: they rush in from the right and out to the left; each one that passes is a small glass clink (those in front are notes that climb), and the tank takes a gulp of every new one */
      whoosh(FLY.from - 0.04, FLY.from + 0.26, { tail: 0.7, lo: 260, hi: 4000, from: 0.85, to: -0.6, gain: -7.5 }); whoosh(FLY.to - 0.62, FLY.to - 0.2, { tail: 0.3, lo: 400, hi: 4800, dir: 'up', from: 0.5, to: -0.9, gain: -8 });
      const G = ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'A6']; let n = 0; M.bottle.forEach((x) => { const pan = ((x.k * 5) % 9) / 10 - 0.4; if (x.near) { free(x.t, 'click', { note: G[(n % 9 + Math.floor(n / 9) * 2) % 9], ring: 0.13, gain: -17.5, pan }); n++; } else free(x.t, 'tick', { f: 2300 + (x.k * 733) % 1500, gain: -19, pan }); });
      M.taste.forEach((x) => { ping(x.t, ['D5', 'G5', 'B5', 'D6', 'G5', 'B5', 'D6', 'G6'][x.i], { gain: -15, ring: 0.18, pan: x.i % 2 ? 0.25 : -0.25, spark: 0.8 }); cue(x.t, 'pop', { f: 240 + 34 * x.i, gain: -13 }); });
      cue(t + 0.02, 'hit', { gain: -14 }); [1, 3, 3.75].forEach((d) => cue(t + d, 'hit', { gain: -16 }));
      const z = M.swap[13].t; whoosh(z - 0.2, z, { tail: 0.2, lo: 380, hi: 4200, dir: 'up', from: 0, to: 0, spread: 0.6, gain: -7.5 });
      cue(z, 'hit', { sub: 0.8, crack: 0.35, weight: 1.15, gain: -10 }); cue(z, 'impact', { tail: 1.4, bell: 'D6', bellAmt: 0.6, gain: -13, air: 0.8 }); ping(z, 'G6', { gain: -12.5, ring: 0.4 }); free(z + 0.06, 'laugh', { n: 2, step: 0.1, f: 126, v: 'eu', size: 0.84, gain: -12 }); }
    /* the rule: the bell of the ring, and the first hit */
    { const h = one('hud').t; cue(h, 'bell', { gain: -16, ring: 0.5 }); cue(h + 0.2, 'bell', { gain: -14.5, ring: 0.75 }); burst(h + 0.04, [0, 1, 2, 4, 6, 9], { gain: -23 }); cue(h + 0.1, 'hit', { gain: -15 }); }
    M.hit.forEach((x, i) => punch(x.t, i));

    /* ============ what the app does, each with its own sound ============ */
    const SLIDES = window.SCREEN.shots.filter((s) => s.by === 'slide'); SLIDES.forEach((s) => { whoosh(s.t, s.t + 0.13, { tail: 0.2, lo: 420, hi: 3600, from: 0.7, to: -0.5, gain: -7.5 }); cue(s.t + 0.1, 'hit', { gain: -16, weight: 0.8, pitch: 3 }); });
    const inside = (id) => (x) => x.t >= T(id) && x.t < END(id), taps = (id) => M.tap.filter(inside(id));
    /* SOS: a press that goes in, two choices, then no beat at all: only breathing (and the opponent nods off) */
    { const [a, b, c] = taps('sos'); ping(a.t, 'D5', { gain: -12.5, ring: 0.16 }); cue(a.t, 'hit', { gain: -12.5, sub: 0.7, weight: 1 }); whoosh(a.t + 0.05, a.t + 0.3, { tail: 0.5, lo: 200, hi: 1600, from: 0, to: 0, gain: -10.5, body: 0.8 }); ping(b.t, 'E5', { gain: -13.5, ring: 0.14 }); ping(c.t, 'A5', { gain: -13.5, ring: 0.16 });
      const i = one('breathin'), o = one('breathout'), z = one('calm').t; cue(i.t, 'breathIn', { len: i.len * 0.92, gain: -8.5 }); cue(o.t, 'breathOut', { len: o.len * 0.96, gain: -7.5 }); cue(o.t + 0.34, 'snore', { len: 0.5, gain: -13, pan: 0.1 }); pings(z, ['D5', 'A5', 'D6'], 0.1, { gain: -15, ring: 0.3 }); }
    /* the checklist: three ticks, each a small bonk; the check-in: three notes up */
    M.tick.forEach((x, i) => { ping(x.t, ['A5', 'B5', 'D6'][i], { gain: -12.5, ring: 0.18 }); cue(x.t, 'bonk', { pitch: 3 + 2 * i, gain: -13 }); cue(x.t, 'hit', { gain: -17, weight: 0.7, pitch: 5 }); free(at(x.t) + 0.04, 'voice', { f: 330 + 30 * i, v: 'i', len: 0.05, rel: 0.05, from: 0.9, to: 1.35, size: 1.2, growl: 0.2, gain: -13 }); });
    taps('list').filter((x) => x.t > T('list') + 3.2).forEach((x, i) => ping(x.t, ['A5', 'B5', 'D6'][i], { gain: -12.5, ring: 0.17, pan: [-0.1, 0.05, 0.12][i] }));
    /* the coach: typing, sent, an answer */
    M.key.forEach((x) => cue(x.t, 'tick', { f: 2500 + (x.i * 733) % 1100, gain: -14, pan: ((x.i * 5) % 7) / 20 - 0.15 }));
    { const s = one('send').t, a = one('answer').t; ping(s, 'A5', { gain: -13, ring: 0.1 }); whoosh(s, s + 0.14, { tail: 0.18, lo: 600, hi: 4200, dir: 'up', from: 0.1, to: 0.5, gain: -8.5, body: 0.2 }); cue(a, 'pop', { f: 560, gain: -9.5 }); free(at(a) + 0.09, 'pop', { f: 760, gain: -9.5 }); pings(a + 0.02, ['D5', 'A5'], 0.09, { gain: -14, ring: 0.2 }); }
    /* a game won, a page turned, a guide scrolled */
    { const q = taps('bored'), r = one('right').t, p = one('page').t, l = one('roll'); ping(q[0].t, 'D5', { gain: -14, ring: 0.1 }); pings(r, ['D6', 'F#6', 'A6'], 0.07, { gain: -12.5, ring: 0.22 }); cue(r, 'hit', { gain: -14, weight: 0.8 }); cue(r, 'bonk', { pitch: 4, gain: -14 }); ouch(at(r) + 0.04, 1);
      ping(q[1].t, 'E5', { gain: -14, ring: 0.1 }); whoosh(p, p + 0.09, { tail: 0.2, lo: 1500, hi: 5200, from: 0.5, to: -0.4, gain: -7, body: 0.1, air: 1.6 }); cue(l.t, 'ticks', { n: 9, span: l.len, gain: -16.5 }); whoosh(l.t, l.t + 0.2, { tail: 0.25, lo: 300, hi: 1700, dir: 'up', from: 0, to: 0, gain: -11 }); }
    /* my journey: the days climb, the badges ring */
    { const [a, b] = taps('journey'), f = one('fill'), g = one('badges'), UP = ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6']; ping(a.t, 'D5', { gain: -14, ring: 0.1 }); ping(b.t, 'E5', { gain: -14, ring: 0.1 }); for (let i = 0; i < f.n; i++) free(at(f.t) + i * f.step, 'tick', { note: UP[i], ring: 0.07, gain: -13 + i * 0.3, pan: i % 2 ? 0.16 : -0.16 }); pings(g.t, ['E6', 'F#6', 'A6', 'B6'].slice(0, g.n), g.step * 0.9, { gain: -13, ring: 0.24 }); }
    /* a slip: its strength runs back up, it roars with laughter. Then: it is all right */
    { const h = one('heal'), a = one('again').t; cue(h.t, 'refill', { len: h.len, gain: -8 }); cue(h.t, 'dread', { len: h.len, tail: 0.25, hi: 2400, gain: -12.5 }); ping(taps('slip')[0].t, 'D5', { gain: -13, ring: 0.12 }); whoosh(a - 0.02, a + 0.16, { tail: 0.5, lo: 300, hi: 3200, dir: 'up', from: 0, to: 0, spread: 0.6, gain: -7 }); cue(a + 0.04, 'impact', { tail: 1.4, bell: 'D6', bellAmt: 0.7, sub: 0.6, body: 0.6, gain: -12.5 }); pings(a + 0.06, ['D5', 'F#5', 'A5', 'D6'], 0.07, { gain: -13.5, ring: 0.3 }); cue(a + 0.04, 'bonk', { pitch: 2, gain: -14 }); ouch(at(a) + 0.08, 2); }
    /* not alone: a telephone, and a pen */
    { const r = one('help').t, l = one('letter'); [0, 0.42].forEach((d) => { for (let i = 0; i < 7; i++) free(at(r + d) + i * 0.042, 'click', { note: i % 2 ? 'G#6' : 'E6', ring: 0.05, spark: 0.5, gain: -14, pan: 0.1 }); }); cue(l.t, 'pen', { len: l.len, gain: -5.5 }); }

    /* ============ all of it together ============ */
    { const t = M.thud[7].t; cue(t, 'hit', { sub: 0.9, weight: 1.2, gain: -12 }); cue(t, 'pop', { f: 260, gain: -16 }); riser(T('ko') + 0.12, M.combo[0].t, { gain: -8 }); cue(M.caption.filter(inside('ko'))[0].t, 'hit', { gain: -16, pitch: 3 });
      M.combo.forEach((x) => { const i = x.i, side = i % 2 ? 0.7 : -0.7, late = i > 3; whoosh(x.t - (late ? 0.1 : 0.2), x.t, { tail: 0.08, lo: 380, hi: 3400, dir: 'up', from: side, to: 0, gain: -8.5 }); cue(x.t, 'hit', { sub: 0.7, crack: 0.3 + 0.1 * i, pitch: i, weight: 1, gain: -10.5 }); cue(x.t, 'bonk', { pitch: i * 1.5, gain: -13 }); ping(x.t, ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6'][i], { gain: -17, ring: 0.14, pan: side * 0.3 }); if (i % 2 === 0) ouch(at(x.t) + 0.04, i); burst(x.t + 0.03, late ? [0, 2] : [0, 2, 4], { gain: -23 }); }); }
    /* it holds its breath, and so does everything else: one heartbeat */
    { const k = one('ko').t, h = one('hold'); cue(h.t + 0.14, 'heart', { gain: -6 }); free(k - 0.17, 'voice', { f: 420, v: 'i', len: 0.07, rel: 0.05, from: 0.9, to: 1.3, size: 1.25, growl: 0.1, gain: -16 });
      cue(k, 'hit', { sub: 1.3, weight: 1.6, crack: 0.6, slap: 1.2, gain: -8 }); cue(k, 'bonk', { pitch: -3, gain: -11 }); cue(k + 0.03, 'shatter', { span: 1.3, gain: -7.5 }); cue(k, 'impact', { tail: 1.6, bell: 0, sub: 1.1, air: 0.8, gain: -11 });
      free(k + 0.08, 'voice', { f: 250, v: 'a', len: 0.62, rel: 0.2, from: 1.75, to: 0.42, size: 1, growl: 0.35, gain: -8.5, wetAmt: 0.35 }); [[0.22, 'bell'], [0.38, 'bell'], [0.54, 'bell']].forEach(([d]) => cue(k + d, 'bell', { gain: -15.5, ring: 0.7 })); }

    /* ============ and back into the light ============ */
    { const d = one('dragback'), o = one('open').t, e = d.t + d.len; cue(d.t, 'swipe', { len: d.len, r0: 6, r1: 13, from: -0.7, to: 0.3, gain: -12 }); whoosh(d.t, e - 0.1, { tail: 0.7, lo: 240, hi: 3200, dir: 'up', from: -0.7, to: 0.4, gain: -7.5 });
      ['D5', 'F#5', 'A5', 'B5', 'D6', 'F#6'].forEach((n, i) => free(d.t + 0.28 + i * 0.19, 'click', { note: n, ring: 0.34, gain: -15.5 + i * 0.4, pan: -0.5 + i * 0.16 })); cue(M.caption[M.caption.length - 1].t > d.t ? d.t + 0.05 : d.t + 0.05, 'hit', { gain: -16, weight: 0.8 });
      [e - 0.1, e + 0.9].forEach((u) => cue(u, 'heart', { gain: -13, soft: true })); whoosh(o - 0.05, o + 0.32, { tail: 0.5, lo: 300, hi: 2600, from: 0, to: 0, spread: 0.6, gain: -9, body: 0.4 }); }
    { const c = M.close.map((x) => x.t); riser(c[0] - 0.34, c[0], { gain: -9.5 }); cue(c[0], 'impact', { tail: 2.5, bell: 'D6', gain: -12.6 }); whoosh(c[0] + 0.05, c[0] + 0.5, { tail: 0.9, lo: 380, hi: 3600, from: -0.35, to: 0.3, gain: -11.5, body: 0.4, air: 1.2 });
      cue(c[1], 'hit', { gain: -17, weight: 0.7, pitch: 3 }); ping(c[2], 'A5', { gain: -13, ring: 0.34 }); ping(c[3], 'D6', { gain: -13.5, ring: 0.34 }); ping(c[4], 'F#6', { gain: -12.5, ring: 0.44, spark: 0.9 }); }

    /* ============ the beat: only in my turns, and under the last run ============ */
    groove(T('make'), T('make') + 4.25, { g: -15 }); groove(T('make') + 4.5, T('sos'));
    M.rise.forEach((x, i) => { const first = Math.ceil(x.t * 2 - 0.01) / 2, end = [T('sos') + 3, END('list'), END('coach'), END('bored'), END('journey'), END('slip'), END('help')][i]; groove(first, end, i === 5 ? { g: -16, hat: -12 } : {}); });
    groove(T('sos') + 6, T('list'), {}); groove(T('ko') + 0.5, T('ko') + 1.5, { g: -14, every: 0.25, hat: -99 }); groove(T('ko') + 1.5, T('ko') + 2, { g: -13, every: 0.125, hat: -99 });

    /* ============ the bed: D2, A2, E3 as in the first film. F3 and G#2 (minor, a tritone) come in its turn, F#3 (major) in mine ============
       lanes: [time, value, shape, seconds]: level (dB), cutoff (Hz), air (the noise, dB against the pad), wet (the room), gate (all effects), sine (one faint high note) */
    const lanes = { level: [], cutoff: [], air: [], wet: [], gate: [], sine: [] }, minor = [], trit = [], major = []; const go = (lane, t, v, shape, d) => lanes[lane].push([t, v, shape || 'lin', d || 0]), note = (a, t, v, d) => a.push([t, v, 'smooth', d]);
    const dark = (t, o = {}) => { go('level', t, o.level == null ? -24 : o.level, 'smooth', 0.12); go('cutoff', t, o.cut || 560, 'lin', 0.1); note(minor, t, o.f3 == null ? 1 : o.f3, 0.12); note(trit, t, o.g2 == null ? 0.6 : o.g2, 0.12); note(major, t, 0, 0.08); };
    const bright = (t, o = {}) => { go('level', t, o.level == null ? -25 : o.level, 'smooth', 0.3); go('cutoff', t, o.cut || 1700, 'smooth', 0.4); note(minor, t, 0, 0.08); note(trit, t, 0, 0.08); note(major, t, o.maj == null ? 1 : o.maj, 0.25); };
    go('level', 0, -80, 'set'); go('level', 0, -24, 'amp', 0.5); go('cutoff', 0, 900, 'set'); go('air', 0, -14, 'set'); go('wet', 0, 0, 'set'); go('gate', 0, 0, 'set'); go('sine', 0, -120, 'set'); [minor, trit].forEach((a) => a.push([0, 0, 'set', 0])); major.push([0, 0.8, 'set', 0]);
    { const d = one('drag'), b = one('blackout'); note(major, d.t, 0, 0.9); note(minor, d.t + 0.3, 1, 1); note(trit, d.t + 0.8, 0.8, 0.8); go('cutoff', d.t, 480, 'smooth', d.len); go('level', d.t, -23, 'smooth', d.len); go('cutoff', d.t + d.len + 0.1, 1500, 'in', b.t + b.len - d.t - d.len - 0.1);
      const z = T('culprit'); go('level', z, -60, 'lin', 0.012); go('wet', z, -30, 'lin', 0.01); go('wet', z + 0.08, 2, 'smooth', 0.3); go('cutoff', z, 260, 'lin', 0.02); go('level', z + 0.05, -29, 'smooth', 1.1); go('air', z, -20, 'lin', 0.05);
      const l = one('light').t; go('level', l - 0.02, -50, 'lin', 0.01); go('wet', l, 0, 'lin', 0.05); go('air', l, -14, 'lin', 0.05); bright(l + 0.03, { level: -26, cut: 1100 }); }
    bright(T('make'), { level: -25, cut: 1500 }); go('cutoff', T('make') + 3.8, 3200, 'in', 0.45); go('cutoff', T('make') + 4.26, 1300, 'tgt', 0.3);
    turns.forEach((x, i) => { dark(x.t - 0.24, i === 5 ? { level: -21.5, cut: 760, g2: 1 } : i === 6 ? { level: -31, cut: 300, f3: 0.3, g2: 0.2 } : {}); if (i === 6) { go('air', x.t - 0.2, 2, 'smooth', 0.4); go('air', M.rise[6].t, -14, 'smooth', 0.3); } bright(M.rise[i].t + 0.04, i >= 5 ? { level: -23.5, cut: 1900 } : {}); });
    { const i = one('breathin'), o = one('breathout'), z = one('calm').t; go('level', i.t - 0.1, -20, 'smooth', 1.2); go('air', i.t, -7, 'smooth', 1.2); go('cutoff', i.t, 2600, 'smooth', i.len); go('cutoff', o.t, 1100, 'smooth', o.len); go('air', z, -14, 'smooth', 0.4); go('level', z, -25, 'smooth', 0.5); }
    { const t = T('ko'), h = one('hold').t, k = one('ko').t; bright(t, { level: -24, cut: 1100 }); go('cutoff', t + 0.5, 3600, 'in', 1.4);
      go('level', h + 0.03, -48, 'lin', 0.012); go('wet', h + 0.03, -45, 'lin', 0.01); go('gate', h + 0.02, -50, 'lin', 0.008); go('gate', h + 0.12, 0, 'lin', 0.004); go('sine', h + 0.03, -40, 'lin', 0.03); go('sine', k, -120, 'lin', 0.05); go('cutoff', h + 0.03, 420, 'lin', 0.012); go('wet', k - 0.003, 0, 'lin', 0.003); go('level', k - 0.004, -25, 'lin', 0.004);
      go('cutoff', k + 0.3, 900, 'smooth', 0.5); }
    { const d = one('dragback'), c = M.close[0].t; go('level', T('heal'), -28, 'smooth', 0.3); go('level', d.t, -21, 'smooth', d.len); go('cutoff', d.t, 2600, 'smooth', d.len); go('air', d.t, -8, 'smooth', d.len); go('air', c, -14, 'smooth', 0.6); go('level', c, -23, 'smooth', 0.5); go('cutoff', c, 1050, 'tgt', 0.5); go('cutoff', c + 2, 700, 'smooth', 2.6); go('level', F.DUR - 2.6, -36, 'lin', 2.5); }
    F.bed = { notes: [['D2', 0, 0.5], ['A2', 0, 0.5], ['E3', 0, 0.5], ['F3', 0, 0.1, minor], ['G#2', 0, 0.1, trit], ['F#3', 0, 0.1, major]], sine: 'B6', duck: -2.5, lanes };
  };
})();
