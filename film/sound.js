/* BREATH film — the sound, made from nothing (no recordings, no samples): every hit, whoosh, ping and breath is synthesised here, in an
 * OfflineAudioContext (48 kHz, stereo), at the score's cue times (film/score.js: FILM.cues = [seconds, voice, options], FILM.bed).
 *
 * The family was studied from the way a well-made site sounds (a deep hit with a long tail of air and one thin bell partial; a noise swell
 * that is cut off on the beat; a soft airy whoosh; a fluttering swipe that slows down; tiny glassy two-partial clicks) and then made again
 * from scratch: airy, glassy, soft low thumps, nothing harsh. All noise is seeded, so every render is the same, sample for sample.
 *
 * Mastering (in JavaScript, after the graph; the effects and the music are rendered as two stems): the effects get a gentle glue compressor
 * and their own look-ahead true-peak limiter (−2 dBTP), so a slam never pushes the bed down; the music keeps the score's own levels (the pad at
 * −20 dB, the pulse at −22 dB) and only the effects are scaled until both stems together are at −14 LUFS
 * (ITU-R BS.1770-4: K-weighting, 400 ms blocks, gates) through a safety limiter on the true peak (4× oversampled, ceiling −1.2 dBTP, under
 * the −1 dBTP limit), 16-bit with seeded TPDF dither.
 *
 * Version 4 keeps this engine and its voices as they were made for the first film, and adds the opponent's own voice (a mumble through a mouth: it
 * says the vowels of its lines, and laughs), the heart, a dread that swells, the comic ones (bonk, boing, pop, bell) and small everyday ones (a pen).
 *
 *   FILMSOUND.render({ mix: 'full' | 'sfx' | 'music' | <a voice> }) → { secs, peak, truePeak, lufs, cues, voices, parts, … }
 *   FILMSOUND.part(i) → the WAV (16-bit PCM) of the last render as base64, 3 MB at a time
 */
(function () {
  'use strict';
  const SR = 48000;
  const S = (window.FILMSOUND = {});

  /* ---------- little tools ---------- */
  function rng(seed) { let a = (seed >>> 0) || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; }
  const db = (x) => Math.pow(10, x / 20);
  const todb = (x) => 20 * Math.log10(Math.max(1e-12, x));
  const SEMI = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
  /* 'D5', 'F#6', 'Bb3' or a number → Hz (A4 = 440) */
  function hz(n) {
    if (typeof n === 'number') return n;
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(String(n));
    if (!m) throw new Error('not a note: ' + n);
    return 440 * Math.pow(2, (SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] - 4) * 12) / 12);
  }
  S.hz = hz;

  /* ---------- seeded noise: a few long buffers, each sound plays a piece of one from its own (seeded) place ---------- */
  function noiseData(n, seed, color) {
    const d = new Float32Array(n), r = rng(seed);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, p = 0;
    for (let i = 0; i < n; i++) {
      const w = r() * 2 - 1;
      if (color === 'p') {                                       // pink (Paul Kellet's filter), about −10 dB RMS
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      } else if (color === 'b') { p = (p + 0.02 * w) / 1.02; d[i] = p * 3.5; }   // brown
      else d[i] = w * 0.5;                                        // white, about −9 dB RMS
    }
    return d;
  }
  let BANK = null;
  function bank() {
    if (BANK) return BANK;
    const secs = 12, n = secs * SR, mk = (kind, color, seed, mono) => {
      const b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: SR });
      const a = noiseData(n, seed, color); b.copyToChannel(a, 0); b.copyToChannel(mono ? a : noiseData(n, seed + 7919, color), 1);
      BANK[kind] = b;
    };
    BANK = {};
    mk('w', 'w', 101); mk('p', 'p', 202); mk('b', 'b', 303); mk('wm', 'w', 404, true); mk('pm', 'p', 505, true);
    return BANK;
  }
  /* plays `secs` of noise kind ('w' white, 'p' pink, 'b' brown stereo; 'wm', 'pm' the same in both ears) into dest from t */
  function noise(ctx, t, secs, seed, kind, dest) {
    const buf = bank()[kind], room = Math.max(0.01, buf.duration - secs - 0.1), s = ctx.createBufferSource();
    const off = ((((seed * 0.6180339887) % 1) + 1) % 1) * room;
    s.buffer = buf; s.connect(dest); s.start(Math.max(0, t), off, secs + 0.05);
    return s;
  }

  /* ---------- building blocks ---------- */
  /* a struck envelope: 0 → peak in a seconds, then an exponential fall with time constant tau */
  function strike(ctx, dest, t, a, peak, tau) {
    const g = ctx.createGain(); g.gain.value = 0;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, tau);
    g.connect(dest); return g;
  }
  /* an envelope drawn by a function of u = 0‥1 over dur seconds */
  function shape(ctx, dest, t, dur, fn, n) {
    const g = ctx.createGain(); g.gain.value = 0; const c = new Float32Array(n || 512);
    for (let i = 0; i < c.length; i++) c[i] = Math.max(0, fn(i / (c.length - 1)));
    c[c.length - 1] = 0; g.gain.setValueCurveAtTime(c, t, dur); g.connect(dest); return g;
  }
  /* an oscillator from t to stop; glide = [[Hz, at], …] exponential ramps of its frequency */
  function tone(ctx, type, f, t, stop, dest, glide) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (glide) for (const [v, tt] of glide) o.frequency.exponentialRampToValueAtTime(v, tt);
    o.connect(dest); o.start(t); o.stop(Math.max(t + 0.01, stop)); return o;
  }
  /* Web Audio's low-/high-pass Q is in dB: −3 is flat (Butterworth); band-pass Q is the usual ratio */
  function filt(ctx, type, f, q, dest) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; if (dest) b.connect(dest); return b; }
  /* a soft saturation (tanh, 4x oversampled) for the low parts of hits and impacts: rounder peaks, and harmonics a phone speaker can play */
  const SAT = {};
  function sat(ctx, dest, drive) {
    const d = drive || 2, key = d.toFixed(2);
    if (!SAT[key]) { const n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(d * x) / Math.tanh(d); } SAT[key] = c; }
    const w = ctx.createWaveShaper(); w.curve = SAT[key]; w.oversample = '4x'; w.connect(dest); return w;
  }
  /* the same, for a whole voice: small signals pass unchanged, the voice's own peak is rounded off (y = tanh(k·x) / k, for |x| up to 2) */
  const ROUND = {};
  function round(ctx, dest, k) {
    const key = k.toFixed(2);
    if (!ROUND[key]) { const n = 4096, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = ((i / (n - 1)) * 2 - 1) * 2; c[i] = Math.tanh(k * x) / k; } ROUND[key] = c; }
    const pre = ctx.createGain(); pre.gain.value = 0.5; const w = ctx.createWaveShaper(); w.curve = ROUND[key]; w.oversample = '4x'; pre.connect(w); w.connect(dest); return pre;
  }
  function pan(ctx, dest, v) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, v)); p.connect(dest); return p; }
  /* every voice ends in out(): its level (dB), its place (pan) and how much of it goes to the room */
  function out(ctx, bus, o, wet) {
    const g = ctx.createGain(); g.gain.value = db(o.gain || 0);
    let node = g; if (o.pan) { node = ctx.createStereoPanner(); node.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(node); }
    node.connect(bus.dry);
    if (wet) { const w = ctx.createGain(); w.gain.value = wet * (o.wet ?? 1); node.connect(w); w.connect(bus.wet); }
    return g;
  }

  /* ---------- the voices: voice(ctx, bus, t, o) schedules one sound at t (seconds) ---------- */
  const V = {};

  /* the signature arrival (the logo, the fight, the check-in, the K.O., the close): a broadband transient, a 55 Hz sub thump (with two
     harmonics, so a phone speaker hears it), a low rumble and a high air tail that fade over `tail` seconds, and one thin bell partial
     (1175 Hz, D6) that hangs in the air. o: tail (s), bell (note or 0), bellAmt, sub, body, air */
  V.impact = (ctx, bus, t, o) => {
    const tail = o.tail ?? 2.5, k = Math.sqrt(tail / 2.5), sub = o.sub ?? 1, body = o.body ?? 1, seed = o.seed || 11;
    const dst = round(ctx, out(ctx, bus, o, 0.4), 1.25);
    const th = filt(ctx, 'highpass', 700, -3), tl = filt(ctx, 'lowpass', 12500, -3); th.connect(tl);
    noise(ctx, t, 0.08, seed, 'wm', th); tl.connect(strike(ctx, dst, t, 0.0008, 0.62 * (o.bright ?? 1), 0.008));    // the transient
    const low = ctx.createGain(); low.gain.value = 0.62; low.connect(sat(ctx, dst, 2.2));                              // the lows, softly saturated
    tone(ctx, 'sine', 230, t, t + 0.35, strike(ctx, low, t, 0.001, 0.4 * body, 0.028), [[88, t + 0.05]]);            // a soft knock
    tone(ctx, 'sine', 110, t, t + 3.2 * k, strike(ctx, low, t, 0.004, 0.75 * sub, 0.3 * k), [[55, t + 0.07]]);       // the sub: 110 → 55 Hz
    tone(ctx, 'sine', 220, t, t + 1.5, strike(ctx, low, t, 0.004, 0.22 * sub, 0.13 * k), [[110, t + 0.07]]);
    tone(ctx, 'sine', 330, t, t + 1.0, strike(ctx, low, t, 0.004, 0.08 * sub, 0.08), [[165, t + 0.07]]);
    const bl = filt(ctx, 'lowpass', 3600, -3); bl.frequency.setValueAtTime(3600, t); bl.frequency.exponentialRampToValueAtTime(220, t + 0.6);
    noise(ctx, t, 1.1, seed + 1, 'pm', bl); bl.connect(strike(ctx, dst, t, 0.002, 0.5 * body, 0.16));              // the body
    const mb = filt(ctx, 'bandpass', 950, 0.7); mb.frequency.setValueAtTime(1400, t); mb.frequency.exponentialRampToValueAtTime(600, t + tail * 0.6);
    noise(ctx, t, tail + 0.6, seed + 4, 'p', mb); mb.connect(strike(ctx, dst, t, 0.004, 0.16 * body, 0.22 * k));      // the mids of the tail
    const rl = filt(ctx, 'lowpass', 230, -3); noise(ctx, t, tail + 0.6, seed + 2, 'b', rl);
    rl.connect(strike(ctx, dst, t, 0.025, 0.11 * body, tail / 4.4));                                                 // the low rumble tail
    const ah = filt(ctx, 'highpass', 1700, -3), al = filt(ctx, 'lowpass', 9500, -3); ah.connect(al);
    al.frequency.setValueAtTime(9500, t); al.frequency.exponentialRampToValueAtTime(2500, t + tail);
    noise(ctx, t, tail + 0.6, seed + 3, 'p', ah); al.connect(strike(ctx, dst, t, 0.02, 0.22 * (o.air ?? 1), tail / 4.2));   // the air tail
    if (o.bell !== 0) {                                                                                               // the thin bell partial
      const f = hz(o.bell || 1175), b = o.bellAmt ?? 1, end = t + tail * 2.4;
      tone(ctx, 'sine', f, t, end, strike(ctx, pan(ctx, dst, -0.2), t, 0.004, 0.075 * b, tail / 3.3));
      tone(ctx, 'sine', f * 1.0011, t, end, strike(ctx, pan(ctx, dst, 0.2), t, 0.004, 0.055 * b, tail / 3.7));
      tone(ctx, 'sine', f * 2.756, t, t + 0.9, strike(ctx, dst, t, 0.002, 0.011 * b, 0.11));
    }
  };

  /* a word slam: a dry punch (a fast falling knock, a slap of noise, a short body) with a little tok on a note, so slams can be pitched.
     o: pitch (semitones over D4), weight (length), sub (a 55 Hz thump under it), crack (a small glassy crack), slap */
  V.hit = (ctx, bus, t, o) => {
    const p = Math.pow(2, (o.pitch || 0) / 12), w = o.weight ?? 1, seed = o.seed || 61, dst = round(ctx, out(ctx, bus, o, o.wetAmt ?? 0.16), 1.45);
    const low = ctx.createGain(); low.gain.value = 0.6; low.connect(sat(ctx, dst, 2.4));                               // the lows, softly saturated
    tone(ctx, 'sine', 210 * p, t, t + 0.7, strike(ctx, low, t, 0.0012, 0.8, 0.05 * w), [[68 * p, t + 0.07]]);
    tone(ctx, 'sine', 420 * p, t, t + 0.35, strike(ctx, low, t, 0.0012, 0.2, 0.03 * w), [[136 * p, t + 0.07]]);
    tone(ctx, 'sine', hz('D4') * p, t, t + 0.5, strike(ctx, dst, t, 0.001, 0.22 * (o.tone ?? 1), 0.05));               // the tok: D4 · 2^(pitch/12)
    const sb = filt(ctx, 'bandpass', 2500 * Math.sqrt(p), 0.7); noise(ctx, t, 0.06, seed, 'wm', sb);
    sb.connect(strike(ctx, dst, t, 0.0005, 0.62 * (o.slap ?? 1), 0.008));
    const bl = filt(ctx, 'lowpass', 1600 * p, -3); noise(ctx, t, 0.35, seed + 1, 'pm', bl); bl.connect(strike(ctx, dst, t, 0.001, 0.5, 0.035 * w));
    const ab = filt(ctx, 'highpass', 3000, -3); noise(ctx, t, 0.3, seed + 2, 'p', ab); ab.connect(strike(ctx, dst, t, 0.001, 0.14, 0.03 * w));   // a breath of air
    if (o.sub) tone(ctx, 'sine', 95, t + 0.002, t + 1.6, strike(ctx, low, t + 0.002, 0.006, 0.55 * o.sub, 0.11 * w), [[55, t + 0.06]]);
    if (o.sub) tone(ctx, 'sine', 190, t + 0.002, t + 0.8, strike(ctx, low, t + 0.002, 0.006, 0.16 * o.sub, 0.06 * w), [[110, t + 0.06]]);
    if (o.crack) {
      const r = rng(seed + 5), c = o.crack;
      const cb = filt(ctx, 'bandpass', 4600, 1.3); noise(ctx, t + 0.004, 0.06, seed + 6, 'w', cb); cb.connect(strike(ctx, dst, t + 0.004, 0.0004, 0.22 * c, 0.008));
      for (let i = 0; i < 7; i++) {
        const u = t + 0.003 + r() * 0.04, f = 2700 + r() * 4300, pp = pan(ctx, dst, r() * 1.3 - 0.65), a = (0.03 + r() * 0.04) * c;
        tone(ctx, 'sine', f, u, u + 0.3, strike(ctx, pp, u, 0.0004, a, 0.012 + r() * 0.024));
        tone(ctx, 'sine', f * 2.32, u, u + 0.12, strike(ctx, pp, u, 0.0004, a * 0.35, 0.007));
      }
    }
  };

  /* a suck-in: noise that swells (linear in dB, like a reversed tail) while its band climbs, cut off dead at t + len. o: len */
  V.riser = (ctx, bus, t, o) => {
    const len = o.len || 0.45, t1 = t + len, seed = o.seed || 21, dst = out(ctx, bus, o, 0.03);
    const cut = ctx.createGain(); cut.gain.setValueAtTime(1, t); cut.gain.setValueAtTime(1, t1 - 0.003); cut.gain.linearRampToValueAtTime(0, t1); cut.connect(dst);
    const up = (range, pow) => (u) => db(-range * Math.pow(1 - u, pow || 1));
    const bp = filt(ctx, 'bandpass', 260, 0.85); bp.frequency.setValueAtTime(260, t); bp.frequency.exponentialRampToValueAtTime(4800, t1);
    noise(ctx, t, len + 0.05, seed, 'p', bp); bp.connect(shape(ctx, cut, t, len + 0.004, up(52), 256));
    const hp = filt(ctx, 'highpass', 4500, -3); noise(ctx, t, len + 0.05, seed + 1, 'w', hp); hp.connect(shape(ctx, cut, t, len + 0.004, (u) => 0.16 * up(64, 1.7)(u), 256));
    const bl = filt(ctx, 'lowpass', 260, -3); bl.frequency.setValueAtTime(260, t); bl.frequency.exponentialRampToValueAtTime(1000, t1);
    noise(ctx, t, len + 0.05, seed + 2, 'pm', bl); bl.connect(shape(ctx, cut, t, len + 0.004, (u) => 0.95 * up(44)(u), 256));
  };

  /* a soft airy whoosh: a band of noise that swells to its peak at t + rise and fades over `tail`, moving from one side to the other.
     o: rise, tail, lo/hi (the band, Hz), dir 'up' (keeps climbing: something moving up), from/to (pan), spread (the two ears apart), body, air, pop */
  V.whoosh = (ctx, bus, t, o) => {
    const rise = o.rise ?? 0.3, tail = o.tail ?? 0.6, T = rise + tail, tp = t + rise, lo = o.lo ?? 320, hi = o.hi ?? 3000, seed = o.seed || 31;
    const dst = ctx.createGain(); dst.gain.value = db(o.gain || 0);
    const pn = ctx.createStereoPanner(); pn.pan.setValueAtTime(o.from ?? -0.5, t); pn.pan.linearRampToValueAtTime(o.to ?? 0.5, tp + tail * 0.5);
    dst.connect(pn); pn.connect(bus.dry);
    const ws = ctx.createGain(); ws.gain.value = 0.36 * (o.wet ?? 1); pn.connect(ws); ws.connect(bus.wet);
    const fn = (u) => { const x = u * T; return x < rise ? Math.pow(x / rise, 2.2) : Math.exp(-(x - rise) / (tail / 3.4)) * (1 - Math.pow((x - rise) / tail, 6)); };
    /* two bands, one per ear, a little apart, so it is wide without being phasey */
    const sp = o.spread ?? 0.25, split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2);
    [[0, 1 - sp * 0.3], [1, 1 + sp * 0.3]].forEach(([ch, m]) => {
      const bp = filt(ctx, 'bandpass', lo * m, o.q ?? 0.6);
      bp.frequency.setValueAtTime(lo * m, t); bp.frequency.exponentialRampToValueAtTime(hi * m, tp);
      bp.frequency.exponentialRampToValueAtTime(o.dir === 'up' ? hi * m * 1.6 : Math.max(120, lo * m * 1.15), tp + tail);
      split.connect(bp, ch); bp.connect(merge, 0, ch);
    });
    noise(ctx, t, T + 0.05, seed, 'p', split); merge.connect(shape(ctx, dst, t, T, fn, 512));
    const ah = filt(ctx, 'highpass', o.airF ?? 3600, -3); noise(ctx, t, T + 0.05, seed + 1, 'w', ah);
    ah.connect(shape(ctx, dst, t, T, (u) => 0.16 * (o.air ?? 1) * Math.pow(fn(u), 1.5), 512));
    if (o.body !== 0) { const bl = filt(ctx, 'lowpass', 320, -3); noise(ctx, t, T + 0.05, seed + 2, 'pm', bl); bl.connect(shape(ctx, dst, t, T, (u) => 0.5 * (o.body ?? 1) * fn(u), 512)); }
    if (o.pop) tone(ctx, 'sine', 240, tp - 0.01, tp + 0.2, strike(ctx, dst, tp - 0.01, 0.004, 0.22 * o.pop, 0.03), [[150, tp + 0.06]]);
  };

  /* the flutter spin-down: soft pulses of air that slow from r0 to r1 a second while the brightness falls, drifting from one side to the
     other (a whirring comb gives them their colour). o: len, r0, r1, from, to */
  V.swipe = (ctx, bus, t, o) => {
    const len = o.len ?? 1.0, r0 = o.r0 ?? 10, r1 = o.r1 ?? 4, seed = o.seed || 41, T = len + 0.3;
    const dst = ctx.createGain(); dst.gain.value = db(o.gain || 0);
    const pn = ctx.createStereoPanner(); pn.pan.setValueAtTime(o.from ?? 0.75, t); pn.pan.linearRampToValueAtTime(o.to ?? -0.75, t + len); dst.connect(pn); pn.connect(bus.dry);
    const ws = ctx.createGain(); ws.gain.value = 0.28; pn.connect(ws); ws.connect(bus.wet);
    const rate = (x) => r0 * Math.pow(r1 / r0, Math.min(1, x / len)), times = [];
    for (let x = 0; x < len - 0.03 && times.length < 60; x += 1 / rate(x)) times.push(x);
    const n = Math.ceil(T * 2000), c = new Float32Array(n);
    times.forEach((x, k) => {
      const u = x / len, A = Math.pow(1 - u, 1.1) * (k === 0 ? 0.6 : 1), tau = 0.24 / rate(x);
      for (let i = Math.max(0, Math.floor(x * 2000)); i < n; i++) { const d = i / 2000 - x; if (d < 0) continue; const e = d < 0.005 ? d / 0.005 : Math.exp(-(d - 0.005) / tau); if (e < 0.002) break; c[i] += A * e; }
    });
    c[n - 1] = 0;
    const g = ctx.createGain(); g.gain.value = 0; g.gain.setValueCurveAtTime(c, t, T); g.connect(dst);
    const bp = filt(ctx, 'bandpass', 3000, 0.9); bp.frequency.setValueAtTime(3000, t); bp.frequency.exponentialRampToValueAtTime(560, t + len);
    const dl = ctx.createDelay(0.05), fb = ctx.createGain(), wc = ctx.createGain();
    dl.delayTime.setValueAtTime(0.0032, t); dl.delayTime.linearRampToValueAtTime(0.0066, t + len); fb.gain.value = 0.4; wc.gain.value = 0.55;
    bp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wc); wc.connect(g); bp.connect(g);
    noise(ctx, t, T, seed, 'p', bp);
    times.forEach((x) => { const u = x / len, tt = t + x; tone(ctx, 'sine', 165 - 70 * u, tt, tt + 0.14, strike(ctx, dst, tt, 0.004, 0.24 * Math.pow(1 - u, 1.3), 0.024)); });
  };

  /* a glass click or ping: a body on its note with a slightly detuned twin (a slow shimmer between the ears), two inharmonic glass partials,
     a sparkle near 6.3 kHz and a breath of noise on the strike. o: note or f, ring (time constant of the body, s), spark */
  V.click = (ctx, bus, t, o) => {
    const f = hz(o.note || o.f || 520), ring = o.ring ?? (o.note ? 0.2 : 0.075), sp = o.spark ?? 1, seed = o.seed || 51, stop = t + ring * 9 + 0.05;
    const d = out(ctx, bus, o, o.wetAmt ?? 0.3);
    tone(ctx, 'sine', f, t, stop, strike(ctx, pan(ctx, d, -0.12), t, 0.0008, 0.4, ring));
    tone(ctx, 'sine', f * 1.0021, t, stop, strike(ctx, pan(ctx, d, 0.12), t, 0.0008, 0.2, ring * 0.9));
    if (f * 2.756 < 15000) tone(ctx, 'sine', f * 2.756, t, t + ring * 4 + 0.05, strike(ctx, d, t, 0.0006, 0.11, ring * 0.32));
    if (f * 5.404 < 15000) tone(ctx, 'sine', f * 5.404, t, t + ring * 3 + 0.05, strike(ctx, d, t, 0.0005, 0.04, ring * 0.16));
    const sf = o.sparkF || (f > 1200 ? f * Math.max(3, Math.round(6300 / f)) : 6300);
    tone(ctx, 'sine', sf, t, t + 0.25, strike(ctx, d, t, 0.0004, 0.1 * sp, 0.024));
    const hp = filt(ctx, 'highpass', 5500, -3); noise(ctx, t, 0.03, seed, 'wm', hp); hp.connect(strike(ctx, d, t, 0.0003, 0.2 * sp, 0.0035));
  };

  /* a tiny tick (a letter typed, a number rolling, a line landing); with a note it is a short glass tick on that note */
  V.tick = (ctx, bus, t, o) => {
    const seed = o.seed || 57, dst = out(ctx, bus, o, o.note ? 0.22 : 0.06);
    const hp = filt(ctx, 'highpass', o.note ? 5000 : 3800, -3); noise(ctx, t, 0.02, seed, 'wm', hp);
    if (o.note) {
      const f = hz(o.note);
      tone(ctx, 'sine', f, t, t + 0.5, strike(ctx, dst, t, 0.0006, 0.4, o.ring ?? 0.05));
      tone(ctx, 'sine', f * 2.756, t, t + 0.15, strike(ctx, dst, t, 0.0005, 0.08, 0.012));
      hp.connect(strike(ctx, dst, t, 0.0003, 0.12, 0.0016));
    } else {
      const f = o.f || 3400;
      tone(ctx, 'sine', f, t, t + 0.08, strike(ctx, dst, t, 0.0004, 0.2, 0.0065));
      tone(ctx, 'sine', f * 0.5, t, t + 0.1, strike(ctx, dst, t, 0.0004, 0.09, 0.011));
      hp.connect(strike(ctx, dst, t, 0.0003, 0.28, 0.0017));
    }
  };
  /* a soft cluster of ticks (cells popping in): n ticks spread over span seconds */
  V.ticks = (ctx, bus, t, o) => {
    const n = o.n || 12, span = o.span || 0.3, r = rng(o.seed || 59);
    for (let i = 0; i < n; i++) {
      const u = t + (span * i) / Math.max(1, n - 1) + (i ? (r() - 0.5) * 0.004 : 0);
      V.tick(ctx, bus, Math.max(t, u), { gain: (o.gain || 0) + (r() - 0.5) * 3, f: 3000 + r() * 1400, pan: (i % 2 ? 0.3 : -0.3) * (0.4 + r() * 0.6), seed: (o.seed || 59) + i * 3 });
    }
  };

  /* the vape breaks: a crystalline burst, then the pieces tinkle as they fall and bounce (each piece keeps its own pitch and place, its
     bounces come quicker and softer), panned wide, over about `span` seconds */
  V.shatter = (ctx, bus, t, o) => {
    const r = rng(o.seed || 73), dst = round(ctx, out(ctx, bus, o, 0.42), 1.2), span = o.span ?? 1.4;
    const hp = filt(ctx, 'highpass', 2000, -3); noise(ctx, t, 0.5, 74, 'w', hp); hp.connect(strike(ctx, dst, t, 0.0006, 0.5, 0.045));
    const bp = filt(ctx, 'bandpass', 5200, 0.9); noise(ctx, t, 0.9, 75, 'w', bp); bp.connect(strike(ctx, dst, t, 0.001, 0.22, 0.12));
    for (let i = 0; i < 26; i++) {                                       // the first shards
      const u = t + Math.pow(r(), 1.6) * 0.09, f = 2600 + r() * 5400, pp = pan(ctx, dst, (r() * 2 - 1) * 0.9), a = 0.045 + r() * 0.075;
      tone(ctx, 'sine', f, u, u + 0.3, strike(ctx, pp, u, 0.0004, a, 0.01 + r() * 0.03));
      tone(ctx, 'sine', f * 1.47, u, u + 0.12, strike(ctx, pp, u, 0.0004, a * 0.4, 0.008));
    }
    for (let k = 0; k < 16; k++) {                                       // the pieces: fall, bounce, settle
      const f = 2300 + r() * 4800, pp = pan(ctx, dst, (k % 2 ? 1 : -1) * (0.35 + r() * 0.6));
      let u = t + 0.1 + Math.pow(r(), 1.2) * 0.6, gap = 0.1 + r() * 0.17, a = 0.05 + r() * 0.06;
      for (let b = 0; b < 6 && u < t + span; b++) {
        const fade = Math.max(0, 1 - (u - t) / (span + 0.15));
        tone(ctx, 'sine', f, u, u + 0.22, strike(ctx, pp, u, 0.0004, a * fade, 0.012 + r() * 0.02));
        tone(ctx, 'sine', f * 2.32, u, u + 0.1, strike(ctx, pp, u, 0.0004, a * 0.35 * fade, 0.006));
        const nb = filt(ctx, 'highpass', 4000, -3); noise(ctx, u, 0.02, 90 + k * 7 + b, 'wm', nb); nb.connect(strike(ctx, pp, u, 0.0003, a * 0.5 * fade, 0.0015));
        u += gap; gap *= 0.62; a *= 0.6;
      }
    }
    [0.2, 0.43, 0.7, 0.98].forEach((d, k) => {                           // a few bigger pieces knock on the floor
      const u = t + d, nb = filt(ctx, 'bandpass', 1100 - k * 120, 1.5); noise(ctx, u, 0.06, 80 + k, 'wm', nb);
      nb.connect(strike(ctx, pan(ctx, dst, k % 2 ? 0.45 : -0.45), u, 0.0008, 0.16 / (1 + k * 0.4), 0.014));
    });
  };

  /* breathing: filtered noise shaped like a breath through the mouth (two soft formants and a little air). In rises, out falls. o: len */
  function breath(ctx, bus, t, o, inhale) {
    const len = o.len || (inhale ? 1.25 : 1.0), T = len + 0.25, seed = o.seed || (inhale ? 81 : 83), dst = out(ctx, bus, o, 0.3);
    const fn = inhale
      ? (u) => { const x = (u * T) / len; return x <= 1 ? Math.pow(Math.sin((Math.PI / 2) * Math.min(1, x / 0.82)), 1.7) * (x > 0.82 ? 1 - 0.3 * ((x - 0.82) / 0.18) : 1) : 0.7 * Math.exp((-(x - 1) * len) / 0.05); }
      : (u) => { const x = (u * T) / len; return x < 0.12 ? Math.pow(x / 0.12, 1.5) : x <= 1 ? Math.pow(1 - (x - 0.12) / 0.88, 1.6) * (1 - 0.15 * Math.sin(Math.PI * (x - 0.12))) : 0; };
    const env = shape(ctx, dst, t, T, fn, 512), hp = filt(ctx, 'highpass', inhale ? 300 : 220, -3);
    noise(ctx, t, T + 0.05, seed, 'p', hp);
    const FM = inhale ? [[850, 1250, 1.0, 1.0], [2300, 3000, 1.4, 0.55]] : [[1150, 620, 1.0, 1.0], [2200, 1500, 1.3, 0.45]];
    FM.forEach(([a, b, q, amp]) => { const f = filt(ctx, 'bandpass', a, q); f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + len); hp.connect(f); const g = ctx.createGain(); g.gain.value = amp; f.connect(g); g.connect(env); });
    const air = filt(ctx, 'highpass', inhale ? 5200 : 4200, -3); hp.connect(air); const ag = ctx.createGain(); ag.gain.value = inhale ? 0.3 : 0.18; air.connect(ag); ag.connect(env);
  }
  V.breathIn = (ctx, bus, t, o) => breath(ctx, bus, t, o, true);
  V.breathOut = (ctx, bus, t, o) => breath(ctx, bus, t, o, false);

  /* the pulse: a low, round 55 Hz thump of about 90 ms (its pitch settles from 92 Hz in the first 22 ms; two harmonics for small speakers) */
  V.pulse = (ctx, bus, t, o) => {
    const dst = out(ctx, bus, o, 0.03), len = o.len || 0.09;
    const fn = (u) => { const x = u * len; return x < 0.003 ? x / 0.003 : Math.pow(1 - (x - 0.003) / (len - 0.003), 2.2); };
    tone(ctx, 'sine', 92, t, t + len + 0.01, shape(ctx, dst, t, len, fn, 256), [[55, t + 0.022]]);
    tone(ctx, 'sine', 184, t, t + len + 0.01, shape(ctx, dst, t, len, (u) => 0.24 * Math.pow(fn(u), 1.4), 256), [[110, t + 0.022]]);
    tone(ctx, 'sine', 276, t, t + len + 0.01, shape(ctx, dst, t, len, (u) => 0.08 * Math.pow(fn(u), 2), 256), [[165, t + 0.022]]);
  };

  /* a shimmer: a few high bell partials that open up (kept for later use; the score does not use it) */
  V.shimmer = (ctx, bus, t, o) => {
    const dst = out(ctx, bus, o, 0.8), base = hz(o.note || o.f || 1480);
    [1, 1.5, 2, 2.5, 3].forEach((m, k) => tone(ctx, 'sine', base * m, t + k * 0.045, t + 2.5, strike(ctx, dst, t + k * 0.045, 0.02, 0.05 / (1 + k * 0.4), 0.3)));
  };

  /* ---------- version 4: the heart, the dread, the opponent's voice, the comic ones ---------- */
  const SAWS = {};
  /* a softened saw: harmonics fall with h^-p (p = 1 is a plain saw) */
  function saw(ctx, p) { const k = p.toFixed(2); if (!SAWS[k]) { const N = 48, re = new Float32Array(N + 1), im = new Float32Array(N + 1); for (let h = 1; h <= N; h++) im[h] = 1 / Math.pow(h, p); SAWS[k] = [re, im]; } return ctx.createPeriodicWave(SAWS[k][0], SAWS[k][1]); }
  function osc(ctx, wave, f, t, stop, dest, cents) { const o = ctx.createOscillator(); o.setPeriodicWave(wave); o.frequency.setValueAtTime(f, t); if (cents) o.detune.value = cents; o.connect(dest); o.start(t); o.stop(stop); return o; }
  const amp = (ctx, v, dest) => { const g = ctx.createGain(); g.gain.value = v; g.connect(dest); return g; };

  /* a heartbeat: lub, dub. Low, but with enough above 100 Hz for a phone's speaker. o: gap (s), soft */
  V.heart = (ctx, bus, t, o) => {
    const dst = round(ctx, out(ctx, bus, o, 0.16), 1.3), low = amp(ctx, 0.8, sat(ctx, dst, 2.9)), seed = o.seed || 91, gap = o.gap ?? 0.17;
    [[0, 1, 96, 47, 0.062], [gap, 0.68, 112, 57, 0.044]].forEach(([d, a, f0, f1, tau], i) => {
      const u = t + d;
      tone(ctx, 'sine', f0, u, u + 0.5, strike(ctx, low, u, 0.007, 0.9 * a, tau), [[f1, u + 0.06]]);
      tone(ctx, 'sine', f0 * 2.02, u, u + 0.3, strike(ctx, low, u, 0.006, 0.36 * a, tau * 0.66), [[f1 * 2.02, u + 0.06]]);
      const lp = filt(ctx, 'lowpass', o.soft ? 260 : 520, -3); noise(ctx, u, 0.25, seed + i, 'pm', lp); lp.connect(strike(ctx, dst, u, 0.004, 0.55 * a, 0.026));
    });
  };

  /* dread: a low cluster (half tones and a tritone) that swells and shivers faster and faster, cut off at t + len. o: len, tail, notes, hi (how bright it gets) */
  V.dread = (ctx, bus, t, o) => {
    const len = o.len || 1, tail = o.tail ?? 0.08, T = len + tail, dst = out(ctx, bus, o, 0.4), seed = o.seed || 93, wave = saw(ctx, 1.25);
    const env = shape(ctx, dst, t, T, (u) => { const x = u * T, q = x / len; return x < len ? db(-34 * Math.pow(1 - q, 1.15)) * (1 - 0.3 * (0.5 + 0.5 * Math.cos(2 * Math.PI * x * (4 + 4 * q)))) : Math.exp(-(x - len) / (tail / 4)); }, 2048);
    const lp = filt(ctx, 'lowpass', 260, 1, env); lp.frequency.setValueAtTime(260, t); lp.frequency.exponentialRampToValueAtTime(o.hi || 1700, t + len);
    (o.notes || ['D2', 'D#2', 'A2', 'G#3']).forEach((n, i) => [[-9, -0.5], [8, 0.5]].forEach(([c, p]) => osc(ctx, wave, hz(n), t, t + T, amp(ctx, 0.2 / (1 + i * 0.22), pan(ctx, lp, p)), c)));
    const bp = filt(ctx, 'bandpass', 320, 0.8); bp.frequency.setValueAtTime(320, t); bp.frequency.exponentialRampToValueAtTime(1500, t + len); noise(ctx, t, T, seed, 'p', bp); bp.connect(amp(ctx, 0.5, env));
  };

  /* the opponent's mouth: three formants for each vowel (Hz) */
  const VOWEL = { a: [760, 1240, 2650], o: [460, 820, 2450], e: [520, 1780, 2600], i: [300, 2200, 2950], u: [330, 740, 2350], eo: [600, 1010, 2550], eu: [350, 1320, 2400] };
  /* one syllable: a rough throat (a saw and another an octave lower) and some breath, through that mouth.
     o: f (Hz), v (vowel), len, from/to (how the pitch moves, as factors), size (1 = its own head; below 1 larger and darker, above 1 small and cute), growl, breath */
  V.voice = (ctx, bus, t, o) => {
    const f = o.f || 140, d = o.len || 0.07, rel = o.rel ?? 0.055, T = d + rel, size = o.size || 0.9, F3 = VOWEL[o.v] || VOWEL.a, seed = o.seed || 95, dst = round(ctx, out(ctx, bus, o, o.wetAmt ?? 0.16), 1.5);
    const env = shape(ctx, dst, t, T, (u) => { const x = u * T; return x < 0.009 ? x / 0.009 : x < d ? 1 - (0.3 * (x - 0.009)) / d : 0.7 * Math.pow(Math.max(0, 1 - (x - d) / rel), 1.7); }, 384);
    const src = ctx.createGain(), wave = saw(ctx, 0.9), a = f * (o.from || 1.08), b = f * (o.to || 0.92);
    [[1, 1, 0], [1, 0.5, 11], [0.5, o.growl ?? 0.55, 0]].forEach(([m, g, c]) => { const k = osc(ctx, wave, a * m, t, t + T + 0.01, amp(ctx, g, src), c); if (o.mid) k.frequency.exponentialRampToValueAtTime(f * o.mid * m, t + d * 0.45); k.frequency.exponentialRampToValueAtTime(b * m, t + d + rel * 0.5); });
    const hp = filt(ctx, 'highpass', 1100, -3); noise(ctx, t, T, seed, 'p', hp); hp.connect(amp(ctx, o.breath ?? 0.5, src));
    F3.forEach((ff, i) => { const bp = filt(ctx, 'bandpass', ff * size, [6, 8, 9][i]); src.connect(bp); bp.connect(amp(ctx, [1.5, 1.15, 0.5][i], env)); });
    const lp = filt(ctx, 'lowpass', 380 * size, -3); src.connect(lp); lp.connect(amp(ctx, 0.3, env));
  };
  /* heh-heh-heh: n short ones, each with an h before it, going down. o: n, step, f, size, v */
  V.laugh = (ctx, bus, t, o) => {
    const n = o.n || 4, st = o.step || 0.11, f = o.f || 140, r = rng((o.seed || 97) * 3 + 1), size = o.size || 0.9;
    for (let i = 0; i < n; i++) {
      const u = t + i * st, k = n > 1 ? i / (n - 1) : 0, g = (o.gain || 0) - 2.2 * k;
      const d = out(ctx, bus, { gain: g - 13 }, 0.2), bp = filt(ctx, 'bandpass', 1500 * size, 0.9); noise(ctx, u, 0.05, (o.seed || 97) + i * 5, 'w', bp); bp.connect(strike(ctx, d, u, 0.008, 1, 0.016));
      V.voice(ctx, bus, u + 0.02, { f: f * (1.12 - 0.26 * k) * (1 + (r() - 0.5) * 0.05), v: o.v || 'e', len: st * 0.46, rel: 0.045, from: 1.16, to: 0.86, size, growl: o.growl, gain: g, wetAmt: o.wetAmt, seed: (o.seed || 97) + i * 11 });
    }
  };

  /* something small pops up */
  V.pop = (ctx, bus, t, o) => {
    const f = hz(o.note || o.f || 420), dst = out(ctx, bus, o, 0.16);
    tone(ctx, 'sine', f * 0.62, t, t + 0.18, strike(ctx, dst, t, 0.0025, 0.62, o.ring ?? 0.024), [[f * 1.55, t + 0.045]]);
    tone(ctx, 'sine', f * 1.3, t, t + 0.1, strike(ctx, dst, t, 0.002, 0.16, 0.012), [[f * 3, t + 0.04]]);
    const hp = filt(ctx, 'highpass', 4200, -3); noise(ctx, t, 0.02, o.seed || 99, 'wm', hp); hp.connect(strike(ctx, dst, t, 0.0004, 0.12, 0.002));
  };
  /* bonk: something hollow gets knocked. o: pitch (semitones) */
  V.bonk = (ctx, bus, t, o) => {
    const p = Math.pow(2, (o.pitch || 0) / 12), dst = round(ctx, out(ctx, bus, o, 0.22), 1.4);
    tone(ctx, 'sine', 690 * p, t, t + 0.45, strike(ctx, dst, t, 0.0009, 0.62, 0.05), [[330 * p, t + 0.05]]);
    tone(ctx, 'triangle', 1120 * p, t, t + 0.25, strike(ctx, dst, t, 0.0008, 0.3, 0.026), [[640 * p, t + 0.04]]);
    tone(ctx, 'sine', 1930 * p, t, t + 0.1, strike(ctx, dst, t, 0.0006, 0.17, 0.011));
    const bp = filt(ctx, 'bandpass', 1700 * p, 1.6); noise(ctx, t, 0.05, o.seed || 103, 'wm', bp); bp.connect(strike(ctx, dst, t, 0.0005, 0.55, 0.006));
  };
  /* boing: a ruler twanging on the edge of a table, its pitch going up as it gets shorter. o: f, len */
  V.boing = (ctx, bus, t, o) => {
    const f = o.f || 170, len = o.len || 0.6, dst = round(ctx, out(ctx, bus, o, 0.16), 1.4), n = 512, c = new Float32Array(n), k = ctx.createOscillator();
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * len; c[i] = f * (1 + 1.25 * (x / len)) * (1 + 0.26 * Math.exp(-x * 3.6) * Math.sin(2 * Math.PI * (11 + 9 * (x / len)) * x)); }
    k.setPeriodicWave(saw(ctx, 1.1)); k.frequency.setValueCurveAtTime(c, t, len); k.start(t); k.stop(t + len);
    const env = shape(ctx, dst, t, len, (u) => Math.min(1, u * 60) * Math.exp(-u * 4.2) * (1 - Math.pow(u, 6)), 512), bp = filt(ctx, 'bandpass', 620, 1.1, env), lp = filt(ctx, 'lowpass', 520, -3, amp(ctx, 0.55, env));
    bp.frequency.setValueAtTime(620, t); bp.frequency.exponentialRampToValueAtTime(1700, t + len); k.connect(bp); k.connect(lp);
  };
  /* the bell at the side of a ring */
  V.bell = (ctx, bus, t, o) => {
    const f = o.f || 830, dst = out(ctx, bus, o, 0.4);
    [[1, 0.34, 0.5], [1.006, 0.2, 0.46], [1.49, 0.16, 0.3], [2.02, 0.26, 0.34], [2.54, 0.12, 0.2], [3.03, 0.13, 0.16], [4.12, 0.07, 0.1], [5.43, 0.04, 0.06]].forEach(([m, a, tau], i) => tone(ctx, 'sine', f * m, t, t + tau * 6, strike(ctx, pan(ctx, dst, i % 2 ? 0.2 : -0.2), t, 0.0008, a, tau * (o.ring ?? 1))));
    const bp = filt(ctx, 'bandpass', 3600, 0.9); noise(ctx, t, 0.04, o.seed || 107, 'wm', bp); bp.connect(strike(ctx, dst, t, 0.0004, 0.4, 0.004));
  };
  /* a breath that whistles and crackles: lungs that are not well. o: len */
  V.wheeze = (ctx, bus, t, o) => {
    const len = o.len || 0.9, seed = o.seed || 109, dst = out(ctx, bus, o, 0.35), r = rng(seed * 7 + 3), n = 700, fl = []; let k = 0.6; for (let i = 0; i < n; i++) { if (i % 9 === 0) k = 0.35 + 0.65 * r(); fl.push(k); }
    const body = (u) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(u, 0.7))), 1.3);
    breath(ctx, bus, t, Object.assign({}, o, { gain: (o.gain || 0) - 3, len }), false);
    [[1480, 1130, 26, 1], [2270, 1900, 30, 0.5]].forEach(([a, b, q, g], i) => { const bp = filt(ctx, 'bandpass', a, q); bp.frequency.setValueAtTime(a, t); bp.frequency.exponentialRampToValueAtTime(b, t + len); noise(ctx, t, len + 0.02, seed + 2 + i, 'w', bp); bp.connect(shape(ctx, dst, t, len, (u) => 2.6 * g * body(u) * fl[Math.min(n - 1, Math.floor(u * n))], n)); });
  };
  /* a pen on paper: a few quick strokes. o: len */
  V.pen = (ctx, bus, t, o) => {
    const len = o.len || 0.8, r = rng(o.seed || 113), dst = out(ctx, bus, o, 0.1); let u = t;
    while (u < t + len - 0.05) { const d = 0.05 + r() * 0.07, bp = filt(ctx, 'bandpass', 2600 + r() * 2200, 1.1); bp.frequency.setValueAtTime(2600 + r() * 1200, u); bp.frequency.linearRampToValueAtTime(3800 + r() * 2400, u + d); noise(ctx, u, d + 0.02, 120 + Math.floor(r() * 900), 'p', bp); bp.connect(shape(ctx, dst, u, d, (x) => Math.pow(Math.sin(Math.PI * x), 0.8) * (0.6 + 0.4 * r()), 64)); u += d + 0.012 + r() * 0.035; }
  };
  /* its strength comes back: a fast run up a diminished chord, each step a short buzz. o: len, n */
  V.refill = (ctx, bus, t, o) => {
    const len = o.len || 0.75, n = o.n || 12, dst = round(ctx, out(ctx, bus, o, 0.24), 1.3), base = hz('D3'), DIM = [0, 3, 6, 9];
    for (let i = 0; i < n; i++) {
      const u = t + (len * i) / n, f = base * Math.pow(2, (DIM[i % 4] + 12 * Math.floor(i / 4)) / 12), lp = filt(ctx, 'lowpass', 700 + 190 * i, 3, strike(ctx, pan(ctx, dst, i % 2 ? 0.25 : -0.25), u, 0.003, 0.3, 0.045));
      osc(ctx, saw(ctx, 1), f, u, u + 0.3, lp, -6); osc(ctx, saw(ctx, 1), f, u, u + 0.3, lp, 7); osc(ctx, saw(ctx, 1), f / 2, u, u + 0.3, lp, 0);
    }
  };
  /* a plucked low string, short: the opponent on tiptoe (with the music). o: note, ring */
  V.pluck = (ctx, bus, t, o) => {
    const f = hz(o.note || 'D3'), ring = o.ring ?? 0.1, dst = out(ctx, bus, o, 0.2), g = strike(ctx, dst, t, 0.0025, 0.7, ring), lp = filt(ctx, 'lowpass', Math.min(5200, f * 15), 0, g);
    lp.frequency.setValueAtTime(Math.min(5200, f * 15), t); lp.frequency.setTargetAtTime(f * 2.4, t, 0.032);
    osc(ctx, saw(ctx, 1.15), f, t, t + ring * 8, lp, -4); osc(ctx, saw(ctx, 1.15), f, t, t + ring * 8, lp, 5); tone(ctx, 'sine', f, t, t + ring * 8, strike(ctx, dst, t, 0.003, 0.28, ring * 1.3));
    const bp = filt(ctx, 'bandpass', 1900, 1.2); noise(ctx, t, 0.03, o.seed || 117, 'wm', bp); bp.connect(strike(ctx, dst, t, 0.0006, 0.16, 0.005));
  };
  /* "dun!": the opponent's entrance. A low chord with a tritone in it, struck and damped. o: notes, ring */
  V.stab = (ctx, bus, t, o) => {
    const ring = o.ring ?? 0.17, dst = round(ctx, out(ctx, bus, o, 0.34), 1.3), g = strike(ctx, dst, t, 0.004, 0.5, ring), lp = filt(ctx, 'lowpass', o.hi || 2100, 1, g);
    lp.frequency.setValueAtTime(o.hi || 2100, t); lp.frequency.setTargetAtTime(280, t + 0.02, 0.09);
    (o.notes || ['D2', 'A2', 'D3', 'F3', 'G#3']).forEach((n, i) => [[-8, -0.45], [7, 0.45]].forEach(([c, p]) => osc(ctx, saw(ctx, 1.05), hz(n), t, t + ring * 8, amp(ctx, 0.2 / (1 + i * 0.12), pan(ctx, lp, p)), c)));
  };
  /* it nods off: one short snore. o: len */
  V.snore = (ctx, bus, t, o) => {
    const len = o.len || 0.5, n = 900, dst = out(ctx, bus, o, 0.16), env = shape(ctx, dst, t, len, (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 1.2) * (0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * u * len * (21 + 7 * u)), 1.6)), n);
    [[380, 2.2, 1], [820, 3, 0.5], [1900, 3, 0.16]].forEach(([f, q, a], i) => { const bp = filt(ctx, 'bandpass', f, q); noise(ctx, t, len + 0.02, (o.seed || 121) + i, 'p', bp); bp.connect(amp(ctx, a * 2, env)); });
  };
  V.hat = (ctx, bus, t, o) => V.tick(ctx, bus, t, o);                       // the small offbeat of my turn (with the music)
  S.voices = V;

  /* ---------- automation lanes (score.js: [time, value, shape, seconds]), evaluated into a curve at `rate` points a second ----------
   * From a key's time the lane moves from wherever it is to the key's value: over `seconds` ('lin', 'smooth', 'in', 'out'; 'amp' moves
   * linearly in amplitude, for fades), towards it with that time constant ('tgt'), or at once ('set'). dom says how values are moved:
   * dB lanes move in dB, frequency lanes in octaves. */
  const EASE = { lin: (u) => u, smooth: (u) => 0.5 - 0.5 * Math.cos(Math.PI * u), in: (u) => u * u, out: (u) => 1 - (1 - u) * (1 - u) };
  const DB = { to: (v) => v, from: (v) => v }, OCT = { to: (v) => Math.log2(v), from: (v) => Math.pow(2, v) };
  function laneCurve(keys, dur, rate, dom, start) {
    const n = Math.ceil(dur * rate) + 1, c = new Float32Array(n), ks = (keys || []).slice().sort((a, b) => a[0] - b[0]);
    let cur = { t: 0, from: dom.to(start), to: dom.to(start), shape: 'set', d: 0 }, k = 0;
    const valueAt = (seg, tt) => {
      if (seg.shape === 'set') return seg.to;
      if (seg.shape === 'tgt') return seg.to + (seg.from - seg.to) * Math.exp(-(tt - seg.t) / Math.max(1e-4, seg.d));
      const u = seg.d > 0 ? Math.min(1, Math.max(0, (tt - seg.t) / seg.d)) : 1;
      if (seg.shape === 'amp') { const a = db(dom.from(seg.from)), b = db(dom.from(seg.to)); return dom.to(todb(a + (b - a) * u)); }
      return seg.from + (seg.to - seg.from) * (EASE[seg.shape] || EASE.lin)(u);
    };
    for (let i = 0; i < n; i++) {
      const tt = i / rate;
      while (k < ks.length && ks[k][0] <= tt + 1e-9) { const [kt, v, sh, d] = ks[k]; cur = { t: kt, from: valueAt(cur, kt), to: dom.to(v), shape: sh || 'lin', d: d || 0 }; k++; }
      c[i] = dom.from(valueAt(cur, tt));
    }
    return c;
  }
  const dbLane = (keys, dur, rate, start) => laneCurve(keys, dur, rate, DB, start ?? 0);
  const hzLane = (keys, dur, rate, start) => laneCurve(keys, dur, rate, OCT, start ?? 1000);
  const ampOf = (c) => { for (let i = 0; i < c.length; i++) c[i] = c[i] <= -119 ? 0 : db(c[i]); return c; };

  /* ---------- the bed: a soft chord that breathes, with airy noise, under the whole film ---------- */
  let SOFTSAW = null;
  function bed(ctx, bus, B, dur, pulses) {
    if (!B || !B.notes) return;
    const RATE = 1000, L = B.lanes || {};
    const lvl = ampOf(dbLane(L.level, dur, RATE, -80));                 // the pad's level
    /* the pulse ducks the pad a little */
    if (pulses && pulses.length && B.duck) {
      const depth = 1 - db(B.duck);
      for (const tp of pulses) for (let i = Math.floor(tp * RATE); i < Math.min(lvl.length, Math.floor((tp + 0.5) * RATE)); i++) {
        const x = i / RATE - tp; if (x < 0) continue; const h = x < 0.008 ? x / 0.008 : Math.exp(-(x - 0.008) / 0.09); lvl[i] *= 1 - depth * h;
      }
    }
    const cut = hzLane(L.cutoff, dur, RATE, 900);
    const airRel = dbLane(L.air, dur, RATE, -14), air = new Float32Array(lvl.length);
    for (let i = 0; i < air.length; i++) air[i] = lvl[i] * db(airRel[i]);

    const padOut = ctx.createGain(); padOut.connect(bus.dry); const ws = ctx.createGain(); ws.gain.value = 0.5; padOut.connect(ws); ws.connect(bus.wet);
    const level = ctx.createGain(); level.gain.value = 0; level.gain.setValueCurveAtTime(lvl, 0, dur); level.connect(padOut);
    const lp2 = filt(ctx, 'lowpass', 900, -1, level), lp1 = filt(ctx, 'lowpass', 900, -3, lp2);
    lp1.frequency.setValueCurveAtTime(cut, 0, dur); lp2.frequency.setValueCurveAtTime(cut, 0, dur);
    if (!SOFTSAW) { const N = 40, re = new Float32Array(N + 1), im = new Float32Array(N + 1); for (let h = 1; h <= N; h++) im[h] = 1 / Math.pow(h, 1.7); SOFTSAW = [re, im]; }
    const wave = ctx.createPeriodicWave(SOFTSAW[0], SOFTSAW[1]);
    const W = { D2: 1.0, A2: 0.72, E3: 0.55, 'F#3': 0.5 };
    const norm = db(-3) / (0.89 * Math.sqrt(B.notes.filter((nn) => nn[1] < 1 && !nn[3]).reduce((s, nn) => s + Math.pow(W[nn[0]] ?? 0.5, 2), 0)));
    B.notes.forEach(([name, t0, fade, lane], j) => {
      const f = hz(name), w = (W[name] ?? 0.5) * norm, g = ctx.createGain();
      g.gain.value = 0; g.connect(lp1);
      if (lane) g.gain.setValueCurveAtTime(laneCurve(lane, dur, RATE, DB, 0).map((v) => v * w), 0, dur);      // a note that comes and goes: its own lane, 0 (silent) ‥ 1
      else { g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(w, t0 + (fade || 0.5)); }
      /* a slow drift of each note's level (never a pulse: periods of 9 – 16 s) */
      const lfo = ctx.createOscillator(), lg = ctx.createGain(), nv = ctx.createGain(); lfo.frequency.value = 0.062 + j * 0.017; lg.gain.value = 0.12; nv.gain.value = 1;
      lfo.connect(lg); lg.connect(nv.gain); lfo.start(t0); lfo.stop(dur); nv.connect(g);
      tone(ctx, 'sine', f, t0, dur, nv);
      [[-4.5, -0.45], [4.5, 0.45]].forEach(([cents, pv]) => { const o = ctx.createOscillator(); o.setPeriodicWave(wave); o.frequency.value = f; o.detune.value = cents; const sg = ctx.createGain(); sg.gain.value = 0.55; o.connect(sg); sg.connect(pan(ctx, nv, pv)); o.start(t0); o.stop(dur); });
      if (name !== 'D2') tone(ctx, 'sine', f * 2, t0, dur, (() => { const h = ctx.createGain(); h.gain.value = 0.06; h.connect(nv); return h; })());
    });
    /* airy band-passed noise, one stream per ear */
    const an = new AudioBuffer({ length: Math.ceil((dur + 0.5) * SR), numberOfChannels: 2, sampleRate: SR });
    an.copyToChannel(noiseData(an.length, 606, 'p'), 0); an.copyToChannel(noiseData(an.length, 607, 'p'), 1);
    const as = ctx.createBufferSource(); as.buffer = an;
    const abp = filt(ctx, 'bandpass', 3200, 0.55), ahp = filt(ctx, 'highpass', 800, -3), alfo = ctx.createOscillator(), alg = ctx.createGain();
    alfo.frequency.value = 0.045; alg.gain.value = 900; alfo.connect(alg); alg.connect(abp.frequency); alfo.start(0); alfo.stop(dur);
    const ag = ctx.createGain(); ag.gain.value = 0; ag.gain.setValueCurveAtTime(air, 0, dur);
    as.connect(abp); abp.connect(ahp); ahp.connect(ag); ag.connect(padOut); as.start(0); as.stop(dur);
    /* the freeze's one faint high sine */
    if (B.sine && L.sine) {
      const sc = ampOf(dbLane(L.sine, dur, RATE, -120)), sg = ctx.createGain(); sg.gain.value = 0; sg.gain.setValueCurveAtTime(sc, 0, dur); sg.connect(bus.dry);
      const sw = ctx.createGain(); sw.gain.value = 0.3; sg.connect(sw); sw.connect(bus.wetRaw || bus.wet);
      tone(ctx, 'sine', hz(B.sine), 0, dur, sg);
    }
  }

  /* a generated room: stereo, a soft cluster of early reflections, then a tail that darkens as it fades (RT60 = secs) */
  function roomIR(secs, seed) {
    const n = Math.round(secs * SR), b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: SR });
    for (let c = 0; c < 2; c++) {
      const d = new Float32Array(n), r = rng(seed + c * 101); let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / SR, pre = 0.012;
        if (t < pre) continue;
        const env = Math.exp((-6.9 * (t - pre)) / secs) * (1 - Math.exp(-(t - pre) * 300));
        const k = Math.min(0.93, 0.25 + (t - pre) * 0.55);
        lp = lp * k + (r() * 2 - 1) * (1 - k); d[i] = lp * env;
      }
      [0.013, 0.019, 0.026, 0.034, 0.047, 0.061].forEach((e, k) => {
        const at = Math.round((e + c * 0.0023 * (k % 2 ? 1 : -1)) * SR), a = 0.35 / (k + 1.5);
        for (let j = 0; j < 96 && at + j < n; j++) d[at + j] += a * Math.exp(-j / 18) * (r() * 2 - 1);
      });
      b.copyToChannel(d, c);
    }
    return b;
  }

  /* ---------- measuring: loudness (ITU-R BS.1770-4) and true peak (4× oversampled) ---------- */
  function biquad(x, b, a) { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
  function kweight(x) { return biquad(biquad(x, [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]), [1, -2, 1], [1, -1.99004745483398, 0.99007225036621]); }
  /* block energies of the K-weighted signal (400 ms blocks every 100 ms), summed over both channels */
  function blocks(L, R, secs) {
    const kl = kweight(L), kr = kweight(R), blk = Math.round(secs * SR), hop = Math.round(0.1 * SR), cs = new Float64Array(kl.length + 1);
    for (let i = 0; i < kl.length; i++) cs[i + 1] = cs[i] + kl[i] * kl[i] + kr[i] * kr[i];
    const z = []; for (let s = 0; s + blk <= kl.length; s += hop) z.push({ t: s / SR, e: (cs[s + blk] - cs[s]) / blk });
    return z;
  }
  const LK = (e) => -0.691 + 10 * Math.log10(Math.max(1e-20, e));
  function lufs(L, R) {
    const z = blocks(L, R, 0.4).map((b) => b.e), abs = z.filter((e) => LK(e) > -70); if (!abs.length) return -99;
    const mean = (a) => a.reduce((p, q) => p + q, 0) / a.length, rel = LK(mean(abs)) - 10, gated = abs.filter((e) => LK(e) > rel);
    return LK(mean(gated.length ? gated : abs));
  }
  /* 4× oversampling: three windowed-sinc phases between each pair of samples (32 taps each) */
  const TPN = 16, TPH = [1, 2, 3].map((p) => {
    const h = new Float32Array(2 * TPN), d = p / 4;
    for (let k = 0; k < 2 * TPN; k++) { const x = k - TPN + 1 - d, w = 0.42 + 0.5 * Math.cos((Math.PI * x) / (TPN + 1)) + 0.08 * Math.cos((2 * Math.PI * x) / (TPN + 1)); h[k] = (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)) * w; }
    const s = h.reduce((a, b) => a + b, 0); for (let k = 0; k < h.length; k++) h[k] /= s; return h;
  });
  function truePeakEnv(x) {
    const n = x.length, e = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let m = Math.abs(x[i]);
      if (i >= TPN - 1 && i + TPN < n) for (const h of TPH) { let s = 0; for (let k = 0, j = i - TPN + 1; k < 2 * TPN; k++, j++) s += x[j] * h[k]; if (s > m) m = s; else if (-s > m) m = -s; }
      e[i] = m;
    }
    return e;
  }
  const maxOf = (a) => { let m = 0; for (let i = 0; i < a.length; i++) if (a[i] > m) m = a[i]; return m; };

  /* ---------- mastering ---------- */
  /* glue: a gentle stereo-linked RMS compressor (2:1, soft knee, 20 ms attack, 250 ms release) */
  function glue(L, R, o) {
    const thr = o.thr, ratio = o.ratio, knee = o.knee, ae = Math.exp(-1 / (0.012 * SR)), aa = Math.exp(-1 / (o.att * SR)), ar = Math.exp(-1 / (o.rel * SR));
    let e = 0, g = 0, most = 0;
    for (let i = 0; i < L.length; i++) {
      e = ae * e + (1 - ae) * 0.5 * (L[i] * L[i] + R[i] * R[i]);
      const over = 10 * Math.log10(e + 1e-20) + 3.01 - thr;
      const red = over <= -knee / 2 ? 0 : over >= knee / 2 ? over * (1 - 1 / ratio) : ((1 - 1 / ratio) * Math.pow(over + knee / 2, 2)) / (2 * knee);
      const target = -red; g = target < g ? aa * g + (1 - aa) * target : ar * g + (1 - ar) * target;
      if (-g > most) most = -g;
      const k = db(g); L[i] *= k; R[i] *= k;
    }
    return most;
  }
  /* the limiter: the gain each sample needs so its true peak stays under the ceiling, held over a 2 ms look-ahead, released over 60 ms,
     then smoothed over the look-ahead (so the gain is already down when the peak comes) */
  function limiterGain(tp, pre, ceil) {
    const n = tp.length, LA = 96, req = new Float32Array(n), out = new Float32Array(n);
    for (let i = 0; i < n; i++) { const v = tp[i] * pre; req[i] = v > ceil ? ceil / v : 1; }
    const mn = new Float32Array(n), dq = new Int32Array(n); let h = 0, tl = 0;        // moving minimum over [i, i + LA]
    for (let j = 0; j < n + LA; j++) {
      if (j < n) { while (tl > h && req[dq[tl - 1]] >= req[j]) tl--; dq[tl++] = j; }
      const i = j - LA; if (i < 0) continue; while (dq[h] < i) h++; mn[i] = req[dq[h]];
    }
    const a = 1 - Math.exp(-1 / (0.06 * SR)); let g = 1;
    for (let i = 0; i < n; i++) { g = Math.min(mn[i], g + (1 - g) * a); mn[i] = g; }
    let s = LA * mn[0]; for (let i = 0; i < n; i++) { s += mn[i] - (i >= LA ? mn[i - LA] : mn[0]); out[i] = s / LA; }            // the mean over [i − LA + 1, i]
    let most = 1, over1 = 0, over3 = 0; for (let i = 0; i < n; i++) { if (out[i] < most) most = out[i]; if (out[i] < 0.891) over1++; if (out[i] < 0.708) over3++; }
    /* where it works: the deepest moment of each stretch over 1.5 dB */
    const where = []; let lo = 1, at = -1;
    for (let i = 0; i < n; i++) { if (out[i] < 0.841) { if (out[i] < lo) { lo = out[i]; at = i; } } else if (at >= 0) { where.push([+(at / SR).toFixed(3), +(-todb(lo)).toFixed(1)]); lo = 1; at = -1; } }
    return { g: out, most, over1: over1 / SR, over3: over3 / SR, where };
  }

  /* ---------- the whole track ---------- */
  const SFX_TRIM = 16;                                                     // dB: the sound effects' gain stage (the score's gains are set against it)
  async function graph(which) {
    const F = window.FILM; if (F.score) { F.cues.length = 0; F.score(); F.cues.sort((a, b) => a[0] - b[0]); }
    const dur = F.DUR, n = Math.round(dur * SR), RATE = 1000, lanes = (F.bed && F.bed.lanes) || {};
    /* two stems in one render: the sound effects on channels 1–2, the music (bed and pulse) on 3–4, so they are mastered apart */
    const ctx = new OfflineAudioContext({ numberOfChannels: 4, length: n, sampleRate: SR });
    ctx.destination.channelCount = 4; ctx.destination.channelCountMode = 'explicit'; ctx.destination.channelInterpretation = 'discrete';
    const merge = ctx.createChannelMerger(4); merge.connect(ctx.destination);
    const stem = (k) => { const g = ctx.createGain(), sp = ctx.createChannelSplitter(2); g.channelCount = 2; g.channelCountMode = 'explicit'; g.connect(sp); sp.connect(merge, 0, k); sp.connect(merge, 1, k + 1); return g; };
    const fxOut = stem(0), muOut = stem(2);
    const IR = roomIR(2.6, 5), wetCurve = ampOf(dbLane(lanes.wet, dur, RATE, 0)).map((v) => v * 0.42), gateCurve = ampOf(dbLane(lanes.gate, dur, RATE, 0));
    /* each stem has its own room (the same hall): a send cleared of its lows, and a return the freeze empties */
    const room = (dest) => { const wi = ctx.createGain(), hp = filt(ctx, 'highpass', 200, -3), cv = ctx.createConvolver(), wo = ctx.createGain(); cv.normalize = true; cv.buffer = IR; wi.connect(hp); hp.connect(cv); cv.connect(wo); wo.connect(dest); wo.gain.value = 0; wo.gain.setValueCurveAtTime(wetCurve, 0, dur); return wi; };
    /* every cue goes through the gate (the freeze); the sound effects have their own gain stage (the score's gains are set against it) */
    const gate = (dest) => { const g = ctx.createGain(); g.gain.value = 0; g.gain.setValueCurveAtTime(gateCurve, 0, dur); g.connect(dest); return g; };
    const sfx = ctx.createGain(); sfx.gain.value = db(SFX_TRIM); sfx.connect(gate(fxOut));
    const sfxWet = ctx.createGain(); sfxWet.gain.value = db(SFX_TRIM); sfxWet.connect(room(fxOut));
    const muWet = room(muOut), music = new Set(F.music || ['pulse']), busFx = { dry: sfx, wet: sfxWet }, busMusic = { dry: gate(muOut), wet: muWet };
    const cues = F.cues.filter(([t, name]) => t <= dur && V[name] && (which === 'full' || (which === 'sfx' ? !music.has(name) : which === 'music' ? music.has(name) : name === which)));
    F.cues.forEach(([t, name]) => { if (!V[name]) console.error('[sound] no voice ' + name + ' at ' + t); });
    if (which === 'full' || which === 'music') bed(ctx, { dry: muOut, wet: muWet }, F.bed, dur, cues.filter((c) => c[1] === 'pulse').map((c) => c[0]));
    /* (a cue with a seed of its own is left out of the numbering, so one that is added later leaves every other sound exactly as it was) */
    const count = {}; let k = 0, own = 0;
    for (const [t, name, o] of cues) {
      try { V[name](ctx, music.has(name) ? busMusic : busFx, t, Object.assign({ seed: 1000 + k * 17 }, o || {})); count[name] = (count[name] || 0) + 1; if (o && o.seed) own++; else k++; } catch (e) { console.error('[sound] ' + name + ' at ' + t, e); }
    }
    const buf = await ctx.startRendering();
    return { fx: [buf.getChannelData(0).slice(), buf.getChannelData(1).slice()], mu: [buf.getChannelData(2).slice(), buf.getChannelData(3).slice()], n: k + own, count, list: cues.map(([t, name, o]) => [+t.toFixed(4), name, o && o.note ? o.note : '']) };
  }

  S.graph = graph;                                                         // the two stems before mastering (for measuring)
  const tpOf = (L, R) => { const a = truePeakEnv(L), b = truePeakEnv(R); for (let i = 0; i < a.length; i++) if (b[i] > a[i]) a[i] = b[i]; return a; };
  let wav = null;
  S.render = async (opts) => {
    const which = (opts && opts.mix) || 'full', target = (window.FILM && FILM.loudness) || -14;
    const FXCEIL = db(-2.0), CEIL = db(-1.2);
    const { fx, mu, n, count, list } = await graph(which);
    const len = fx[0].length, sum = (a, b, ka, kb) => { const o = new Float32Array(len); for (let i = 0; i < len; i++) o[i] = a[i] * ka + b[i] * kb; return o; };
    const lpre = lufs(sum(fx[0], mu[0], 1, 1), sum(fx[1], mu[1], 1, 1));
    /* the effects: glue (on what is more than 4 dB over their own loudness), then their own true-peak limiter; the music is left alone,
       so a slam never pushes the bed down */
    const lfx = lufs(fx[0], fx[1]);
    const lmu = lufs(mu[0], mu[1]), tpFx0 = todb(Math.max(maxOf(truePeakEnv(fx[0])), maxOf(truePeakEnv(fx[1])))), tpMu0 = todb(Math.max(maxOf(truePeakEnv(mu[0])), maxOf(truePeakEnv(mu[1]))));
    const glueGR = glue(fx[0], fx[1], { thr: lfx + 4, ratio: 2, knee: 8, att: 0.02, rel: 0.25 });
    const tpFx = tpOf(fx[0], fx[1]);
    let gdb = target - lfx, fxLim = null, mLim = null, out = null, lf = -99;                 // gdb: the effects' gain (the music keeps the score's levels)
    for (let it = 0; it < 10; it++) {
      const G = db(gdb);
      fxLim = limiterGain(tpFx, G, FXCEIL);
      const a = new Float32Array(len), b = new Float32Array(len);
      for (let i = 0; i < len; i++) { const k = G * fxLim.g[i]; a[i] = fx[0][i] * k + mu[0][i]; b[i] = fx[1][i] * k + mu[1][i]; }
      mLim = limiterGain(tpOf(a, b), 1, CEIL);                             // the safety on the sum: only where the two stems add up
      for (let i = 0; i < len; i++) { a[i] *= mLim.g[i]; b[i] *= mLim.g[i]; }
      out = [a, b]; lf = lufs(a, b);
      if (Math.abs(lf - target) < 0.02) break;
      gdb += target - lf;
    }
    const lim = fxLim;
    /* a last check on the true peak after the limiters; if the gain's own motion lifted it, take it down */
    let tpk = maxOf(tpOf(out[0], out[1]));
    if (tpk > db(-1.05)) { const k = db(-1.05) / tpk; for (let i = 0; i < len; i++) { out[0][i] *= k; out[1][i] *= k; } tpk *= k; lf = lufs(out[0], out[1]); }
    /* short fades at both ends (1 ms in, 20 ms out: the loop back to the start is clean) */
    const fi = Math.round(0.001 * SR), fo = Math.round(0.02 * SR);
    for (let i = 0; i < len; i++) { const f = Math.min(1, i / fi, (len - 1 - i) / fo); if (f < 1) { out[0][i] *= f; out[1][i] *= f; } }
    /* 16-bit with seeded TPDF dither */
    const pcm = new DataView(new ArrayBuffer(44 + len * 4)), dr = rng(2024);
    const W = (o, s) => { for (let i = 0; i < s.length; i++) pcm.setUint8(o + i, s.charCodeAt(i)); };
    W(0, 'RIFF'); pcm.setUint32(4, 36 + len * 4, true); W(8, 'WAVE'); W(12, 'fmt '); pcm.setUint32(16, 16, true); pcm.setUint16(20, 1, true); pcm.setUint16(22, 2, true);
    pcm.setUint32(24, SR, true); pcm.setUint32(28, SR * 4, true); pcm.setUint16(32, 4, true); pcm.setUint16(34, 16, true); W(36, 'data'); pcm.setUint32(40, len * 4, true);
    let ss = 0, pk = 0;
    for (let i = 0; i < len; i++) {
      const l = out[0][i], r = out[1][i]; ss += (l * l + r * r) / 2; pk = Math.max(pk, Math.abs(l), Math.abs(r));
      const q = (v) => Math.max(-32767, Math.min(32767, Math.round(v * 32767 + (dr() - dr()))));
      pcm.setInt16(44 + i * 4, q(l), true); pcm.setInt16(46 + i * 4, q(r), true);
    }
    wav = new Uint8Array(pcm.buffer);
    /* the loudest moments (momentary loudness, 400 ms) */
    const mom = blocks(out[0], out[1], 0.4).map((b) => ({ t: +b.t.toFixed(1), l: +LK(b.e).toFixed(1) })).sort((a, b) => b.l - a.l).slice(0, 8);
    S.parts = Math.ceil(wav.length / (3 * 1024 * 1024));
    return {
      mix: which, secs: len / SR, peak: pk, peakDb: +todb(pk).toFixed(2), truePeakDb: +todb(tpk).toFixed(2), rms: Math.sqrt(ss / len), lufs: +lf.toFixed(2),
      firstPass: +lpre.toFixed(2), gainDb: +gdb.toFixed(2), glueGR: +glueGR.toFixed(2), limiterGR: +(-todb(lim.most)).toFixed(2), limiterOver1dB: +lim.over1.toFixed(2), limiterOver3dB: +lim.over3.toFixed(2), limiterWhere: lim.where,
      masterGR: +(-todb(mLim.most)).toFixed(2), masterWhere: mLim.where,
      stems: { fxLufs: +lfx.toFixed(2), fxTruePeak: +tpFx0.toFixed(2), musicLufs: +lmu.toFixed(2), musicTruePeak: +tpMu0.toFixed(2) },
      cues: n, voices: count, loudest: mom, list, parts: S.parts,
    };
  };
  S.part = (i) => new Promise((res) => { const size = 3 * 1024 * 1024, a = wav.subarray(i * size, Math.min(wav.length, (i + 1) * size)); const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.readAsDataURL(new Blob([a])); });
})();
