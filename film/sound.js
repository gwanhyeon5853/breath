/* BREATH film — the sound: real instruments, played note by note from recordings, and a handful of real everyday sounds.
 *
 * Nothing is synthesised. film/samples/ holds single notes of a piano, strings, a harp, a marimba and a vibraphone, and a pencil, a page, a
 * wooden lid and a piece of ceramic, all released into the public domain (CC0); film/samples/SOURCES.md says where each comes from.
 * The piece itself is written in film/score.js (FILM.score.notes and FILM.score.real) in beats of the film (film/timeline.js).
 *
 * How a note is played: the nearest recorded note of that instrument, at most three semitones away, from just before its attack; softer notes are
 * darker as well as quieter, as on a real instrument; each note is a few thousandths of a second early or late (seeded: every render is the same).
 * All instruments share one quiet room. The whole is brought to the film's loudness, its true peak kept under -1.2 dBTP (4x oversampled).
 *
 *   FILMSOUND.render({ mix: 'full' | 'real' | '<instrument>' }) → { secs, peak, truePeak, lufs, notes, … }   ('real': the everyday sounds only)
 *   FILMSOUND.part(i) → the WAV (16-bit PCM) of the last render as base64, 3 MB at a time
 */
(function () {
  'use strict';
  const SR = 48000;
  const S = (window.FILMSOUND = {});
  const db = (x) => Math.pow(10, x / 20);
  const todb = (x) => 20 * Math.log10(Math.max(1e-12, x));
  function rng(seed) { let a = (seed >>> 0) || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; }
  const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = (n) => { if (typeof n === 'number') return n; const m = /^([A-G])(#|b)?(-?\d)$/.exec(n); if (!m) throw new Error('no note ' + n); return STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
  S.midi = midi;

  /* each instrument: its level (dB), where it sits (pan), how much of the room it has, how a note starts and stops (seconds),
     and its darkness: the low-pass for the softest and the loudest notes (Hz) */
  const INST = {
    piano:   { gain: 0, pan: -0.06, wet: 0.24, attack: 0.002, release: 0.5, dark: [2800, 14000], jitter: 0.009 },
    cello:   { gain: -5, pan: 0.16, wet: 0.34, attack: 0.28, release: 0.7, dark: [2400, 9000], jitter: 0.014 },
    viola:   { gain: -5.5, pan: 0.05, wet: 0.36, attack: 0.3, release: 0.7, dark: [2400, 9000], jitter: 0.014 },
    violin:  { gain: -7, pan: -0.16, wet: 0.38, attack: 0.32, release: 0.8, dark: [2600, 9500], jitter: 0.014 },
    pizz:    { gain: -2, pan: 0.14, wet: 0.24, attack: 0.002, release: 0.35, dark: [2200, 9000], jitter: 0.006 },
    bass:    { gain: -3, pan: 0.1, wet: 0.16, attack: 0.002, release: 0.4, dark: [1200, 5000], jitter: 0.006 },
    harp:    { gain: -6, pan: -0.24, wet: 0.34, attack: 0.002, release: 0.6, dark: [3500, 13000], jitter: 0.006 },
    marimba: { gain: -7, pan: 0.22, wet: 0.28, attack: 0.002, release: 0.4, dark: [2200, 9000], jitter: 0.005 },
    vibes:   { gain: -8, pan: -0.2, wet: 0.42, attack: 0.002, release: 0.9, dark: [3000, 11000], jitter: 0.005 },
  };
  S.INST = INST;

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

  /* ---------- the recordings ---------- */
  let bank = null;
  async function load(ctx) {
    if (bank) return bank;
    const list = await (await fetch('samples/index.json', { cache: 'no-store' })).json(), b = { inst: {}, real: {} };
    const get = async (f) => ctx.decodeAudioData(await (await fetch('samples/' + f)).arrayBuffer());
    await Promise.all([].concat(...Object.keys(list.instruments).map((k) => { b.inst[k] = []; return list.instruments[k].map(async (s) => b.inst[k].push(Object.assign({ buf: await get(s.file) }, s))); }),
      Object.keys(list.real).map(async (k) => { b.real[k] = Object.assign({ buf: await get(list.real[k].file) }, list.real[k]); })));
    /* where each one starts, found in the decoded sound itself (2 ms steps, the first within 30 dB of its loudest moment) */
    const start = (buf) => { const d = buf.getChannelData(0), w = Math.round(buf.sampleRate * 0.002), e = []; for (let i = 0; i + w <= d.length; i += w) { let q = 0; for (let j = i; j < i + w; j++) q += d[j] * d[j]; e.push(q); } const m = Math.max(...e) * 0.001; return (e.findIndex((v) => v > m) * w) / buf.sampleRate; };
    for (const k in b.inst) { b.inst[k].sort((p, q) => p.midi - q.midi); b.inst[k].forEach((s) => { s.onset = start(s.buf); }); }
    for (const k in b.real) b.real[k].onset = start(b.real[k].buf);
    return (bank = b);
  }

  /* ---------- the whole piece ---------- */
  async function graph(which) {
    const F = window.FILM, dur = F.DUR, n = Math.round(dur * SR), ctx = new OfflineAudioContext(2, n, SR), B = await load(ctx), Q = F.score;
    const room = ctx.createConvolver(); room.normalize = true; room.buffer = roomIR(1.9, 5);
    const wetIn = ctx.createBiquadFilter(); wetIn.type = 'highpass'; wetIn.frequency.value = 160; wetIn.connect(room);
    const wetOut = ctx.createBiquadFilter(); wetOut.type = 'lowpass'; wetOut.frequency.value = 6500; room.connect(wetOut); wetOut.connect(ctx.destination);
    const far = [], count = {}, used = {}, r = rng(77);
    const only = which && which !== 'full' ? which : null;
    const voice = (buf, t, off, rate, gain, o, dest) => {                   // one recording, from `off` seconds into it
      const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(), p = ctx.createStereoPanner(), w = ctx.createGain();
      lp.type = 'lowpass'; lp.Q.value = -3; lp.frequency.value = o.cut || 20000; p.pan.value = o.pan || 0; w.gain.value = o.wet || 0;
      const a = o.attack || 0.002, end = t + o.len, rel = o.release || 0.05;
      g.gain.setValueAtTime(0, t);
      if (o.swell) { const c = new Float32Array(64); for (let i = 0; i < 64; i++) { const u = i / 63, up = Math.min(1, u / o.swell), dn = u > o.swell ? 1 - 0.55 * ((u - o.swell) / (1 - o.swell)) : 1; c[i] = gain * (0.12 + 0.88 * Math.sin(up * Math.PI / 2)) * dn; } c[0] = 0; g.gain.setValueCurveAtTime(c, t, Math.max(0.05, o.len)); g.gain.setTargetAtTime(0, end + 0.001, rel / 3); }
      else { g.gain.linearRampToValueAtTime(gain, t + a); g.gain.setValueAtTime(gain, Math.max(t + a, end)); g.gain.setTargetAtTime(0, Math.max(t + a, end) + 0.001, rel / 3); }
      s.connect(lp); lp.connect(g); g.connect(p); p.connect(ctx.destination); p.connect(w); w.connect(wetIn);
      s.start(t, off); s.stop(Math.min(dur, end + rel * 2.2));
    };
    for (const [beat, name, note, vel, len, o] of Q.notes) {
      const jt = (r() - 0.5) * 2, jv = (r() - 0.5) * 2;                     // drawn for every note, so leaving an instrument out does not move the others
      if (only && only !== name) continue;
      const I = INST[name], L = B.inst[name]; if (!I || !L || !L.length) { console.error('[sound] no instrument ' + name); continue; }
      const m = midi(note), v = Math.max(0.05, Math.min(1, vel * (1 + 0.05 * jv)));
      const layers = Array.from(new Set(L.map((s) => s.layer || 1))).sort(), want = layers[vel >= 0.42 ? layers.length - 1 : 0];            // the tune is struck a little harder than what is under it: another recording, not only louder
      let best = null; for (const s of L) { const d = Math.abs(s.midi - m) + (layers.length > 1 && (s.layer || 1) !== want ? 9 : 0); if (!best || d < best.d) best = { s, d }; }
      const s = best.s, shift = m - s.midi; if (Math.abs(shift) > 3.01) far.push(name + ' ' + note + ' ' + shift);
      const t = Math.max(0, beat * TL.beat + I.jitter * jt), rate = Math.pow(2, (shift - (s.cents || 0) / 100) / 12);
      const cut = I.dark[0] * Math.pow(I.dark[1] / I.dark[0], Math.pow(v, 0.8));
      voice(s.buf, t, Math.max(0, (s.onset || 0) - 0.004), rate, db(I.gain + (s.trim || 0) + 30 * Math.log10(Math.max(0.05, v)) * 0.8), { cut, pan: I.pan + (o && o.pan || 0), wet: I.wet, attack: (o && o.attack) || I.attack, release: (o && o.release) || I.release, len: len * TL.beat, swell: o && o.swell });
      count[name] = (count[name] || 0) + 1; used[s.file] = Math.max(used[s.file] || 0, +((len * TL.beat + 2.2 * ((o && o.release) || I.release)) * rate).toFixed(2));
    }
    for (const [t, name, gain, o] of Q.real) {
      if (only && only !== 'real') continue;
      const s = B.real[name]; if (!s) { console.error('[sound] no recording ' + name); continue; }
      voice(s.buf, Math.max(0, t - (s.hit || 0) - 0.003), Math.max(0, (s.onset || 0) - 0.003), (o && o.rate) || 1, db(gain + (s.trim || 0)), { cut: (o && o.cut) || 12000, pan: (o && o.pan) || 0, wet: (o && o.wet) != null ? o.wet : 0.14, attack: 0.002, release: 0.12, len: (o && o.len) || (s.seconds || s.buf.duration) - (s.onset || 0) });
      count[name] = (count[name] || 0) + 1;
    }
    if (far.length) console.error('[sound] notes more than three semitones from a recording: ' + far.join(', '));
    const buf = await ctx.startRendering();
    return { L: buf.getChannelData(0).slice(), R: buf.getChannelData(1).slice(), count, used };
  }

  const tpOf = (L, R) => { const a = truePeakEnv(L), b = truePeakEnv(R); for (let i = 0; i < a.length; i++) if (b[i] > a[i]) a[i] = b[i]; return a; };
  let wav = null;
  S.render = async (opts) => {
    const which = (opts && opts.mix) || 'full', target = (window.FILM.score && FILM.score.loudness) || -16, CEIL = db(-1.2);
    const { L, R, count, used } = await graph(which), len = L.length, lpre = lufs(L, R), tp = tpOf(L, R);
    const raw = opts && opts.raw;                                           // raw: no loudness change (to compare single instruments)
    let gdb = raw ? 0 : target - lpre, lim = null, out = null, lf = -99;
    for (let it = 0; it < 8; it++) {
      const G = db(gdb); lim = limiterGain(tp, G, CEIL);
      const a = new Float32Array(len), b = new Float32Array(len); for (let i = 0; i < len; i++) { const k = G * lim.g[i]; a[i] = L[i] * k; b[i] = R[i] * k; }
      out = [a, b]; lf = lufs(a, b); if (raw || Math.abs(lf - target) < 0.02) break; gdb += target - lf;
    }
    const tpk = maxOf(tpOf(out[0], out[1]));
    /* short fades at both ends (1 ms in, 20 ms out) */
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
    const mom = blocks(out[0], out[1], 0.4).map((b) => [+b.t.toFixed(1), +LK(b.e).toFixed(1)]), loud = mom.slice().sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => ({ t: x[0], l: x[1] }));
    S.parts = Math.ceil(wav.length / (3 * 1024 * 1024));
    return {
      mix: which, secs: len / SR, peak: pk, peakDb: +todb(pk).toFixed(2), truePeakDb: +todb(tpk).toFixed(2), rms: Math.sqrt(ss / len), lufs: +lf.toFixed(2), firstPass: +lpre.toFixed(2), gainDb: +gdb.toFixed(2),
      limiterGR: +(-todb(lim.most)).toFixed(2), limiterOver1dB: +lim.over1.toFixed(2), limiterOver3dB: +lim.over3.toFixed(2), limiterWhere: lim.where, voices: count, cues: Object.values(count).reduce((a, b) => a + b, 0),
      used, loudest: loud, loudness: mom.filter((x, i) => i % 2 === 0), parts: S.parts,
    };
  };
  S.part = (i) => new Promise((res) => { const size = 3 * 1024 * 1024, a = wav.subarray(i * size, Math.min(wav.length, (i + 1) * size)); const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.readAsDataURL(new Blob([a])); });
})();
