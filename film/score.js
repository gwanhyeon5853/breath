/* BREATH film — the score: every sound of the film in one place, at the storyboard's times (board.md, each scene's "Sound" list and the
 * Rhythm section: 120 BPM, one beat = 0.5 s = 15 frames).
 *
 * Every event lands on the frame the picture changes on: an event at t (board seconds) sounds at frame ceil(t · 30), so an 8th note at
 * 8.125 s is heard at 244 / 30 = 8.1333 s, the same frame on which the picture cuts. `at()` does that rounding; every time below goes
 * through it.
 *
 *   FILM.cue(t, voice, options)   one sound (film/sound.js has the voices; gain in dB, pan −1‥1, note names like 'D5')
 *   FILM.bed                      the ambient bed: its notes and its automation lanes over the whole film (film/sound.js plays it)
 *
 * The pulse and the bed are the "music"; everything else is a sound effect. FILMSOUND.render({ mix: 'sfx' }) leaves the music out.
 */
(function () {
  'use strict';
  const F = window.FILM;
  const at = (t) => Math.ceil(t * F.FPS - 1e-6) / F.FPS;
  const cue = (t, name, o) => F.cue(at(t), name, Object.assign({ board: t }, o || {}));
  /* a riser starts at a and is cut off at b; a whoosh starts at a and peaks at b (both ends on frames) */
  const riser = (a, b, o) => cue(a, 'riser', Object.assign({ len: at(b) - at(a) }, o));
  const whoosh = (a, peak, o) => cue(a, 'whoosh', Object.assign({ rise: Math.max(0.03, at(peak) - at(a)) }, o));
  const ping = (t, note, o) => cue(t, 'click', Object.assign({ note }, o));
  /* the odometer's little tick bursts: ticks on the frames `frames` after the start (they slow down with the number's easing) */
  const burst = (t, frames, o) => frames.forEach((k, i) => F.cue(at(t) + k / F.FPS, 'tick', Object.assign({ board: t, f: 3300 + i * 140, pan: i % 2 ? 0.12 : -0.12 }, o)));

  /* ============ S01 the lockup burst (0 – 1) ============ */
  cue(0, 'impact', { tail: 2.5, bell: 'D6', gain: -12.6 });                      // the signature arrival: the lockup lands on it
  riser(0.55, 1.00, { gain: -12 });                                           // noise suck-in, cut at 1.00
  whoosh(0.80, 1.00, { tail: 0.22, lo: 500, hi: 5200, dir: 'up', from: -0.15, to: 0.15, gain: -9, body: 0.4 });   // the dive into the full stop

  /* ============ S02 the question in the tunnel (1 – 4.46) ============ */
  cue(1.00, 'hit', { sub: 1, gain: -10.5 });                                     // '전자담배,': dry punch with sub
  whoosh(1.00, 1.35, { tail: 1.65, lo: 240, hi: 3400, from: 0, to: 0, spread: 0.5, gain: -7.5, body: 0.7 });   // tunnel rush, long soft decay to ~3.0
  cue(1.50, 'hit', { sub: 1, pitch: 5, gain: -10.5 });                           // '끊고 싶어요?': a fourth higher
  cue(3.50, 'swipe', { len: 1.0, r0: 10, r1: 4, from: 0.75, to: -0.75, gain: -9.5 });   // the row sweep: flutter spin-down, right to left

  /* ============ S03 with BREATH, the phone (3.5 – 6.62) ============ */
  cue(4.00, 'click', { f: 520, gain: -13 });                                  // glass click as the headline lands (520 Hz + 6.3 kHz, gone in 0.4 s)
  whoosh(4.00, 4.40, { tail: 0.8, lo: 260, hi: 2300, from: 0.15, to: -0.1, gain: -11.5, body: 0.6 });   // the phone slab rising
  cue(4.35, 'tick', { gain: -22 });                                           // the sub line
  whoosh(6.40, 6.55, { tail: 0.3, lo: 400, hi: 4200, dir: 'up', from: 0, to: 0, spread: 0.6, gain: -9 });   // the whip up

  /* ============ S04 나의 vape (6.4 – 7.9) ============ */
  const fr = (n) => n / F.FPS;                                                // a frame's own time
  cue(6.55, 'hit', { gain: -16, weight: 0.8 });                               // soft hit (−6 dB) for the title
  cue(6.62, 'whoosh', { rise: 0.045, tail: 0.16, lo: 700, hi: 3200, pop: 1, from: 0.05, to: -0.05, gain: -14, body: 0.3 });   // a very short pop: the vape's intro()
  whoosh(fr(232), 7.95, { tail: 0.35, lo: 240, hi: 1900, from: 0, to: 0, spread: 0.5, gain: -14.5, body: 0.6, air: 0.5 });   // the camera goes out: soft and low

  /* ============ S05 모양 (8 – 10): one glass ping per type, up the scale D-E-G-A-B, from where each one stands ============ */
  cue(8.00, 'hit', { gain: -15.5 });                                            // '모양.'
  [['D5', -0.2], ['E5', 0.2], ['G5', -0.4], ['A5', 0.4], ['B5', -0.2], ['D6', 0.2], ['E6', 0]].forEach(([n, pan], i) =>
    ping(8 + i * 0.125, n, { gain: i === 6 ? -17.5 : -19.5, ring: i === 6 ? 0.3 : 0.15, pan, spark: i === 6 ? 1 : 0.75 }));
  cue(9.50, 'hit', { gain: -16, weight: 0.8 }); ping(9.50, 'G5', { gain: -18, ring: 0.36, spark: 0.9 });      // the box mod is picked
  whoosh(9.50, 9.60, { tail: 0.3, lo: 320, hi: 2600, from: 0, to: 0, spread: 0.6, gain: -14, body: 0.4 });     // the camera goes in

  /* ============ S06 맛 (10 – 12): a tiny tick for every flavour, a ping for every one the tank tries, grape the highest ============ */
  cue(10.00, 'hit', { gain: -16.5 });                                           // '맛.'
  for (let r = 0; r < 11; r++) cue(10 + r * 0.125, 'ticks', { n: r >= 2 && r <= 7 ? 4 : 6, span: 0.06, gain: -27.5 });   // eleven rows
  whoosh(10.25, 11.50, { tail: 0.25, lo: 180, hi: 900, from: 0, to: 0, gain: -19, body: 0.9, air: 0.12 });     // the tank fills: a soft low swell
  ['D5', 'E5', 'G5', 'A5', 'B5'].forEach((n, i) => ping(10.25 + i * 0.25, n, { gain: -19, ring: 0.17, pan: [-0.3, -0.15, -0.15, -0.15, -0.05][i], spark: 0.8 }));
  ping(11.50, 'D6', { gain: -16.5, ring: 0.4, pan: 0.15, spark: 1 });           // grape
  whoosh(fr(356), fr(358), { tail: 0.16, lo: 600, hi: 3400, from: 0, to: 0, spread: 0.5, gain: -16.5, body: 0.2 });   // the flavours leave

  /* ============ S07 색깔 (12 – 13): a glass run down the rows, a fine rising run for the two-tones, E6 for ours ============ */
  cue(12.00, 'hit', { gain: -16.5 });                                           // '색깔.'
  ['D5', 'E5', 'G5', 'A5', 'B5', 'D6', 'E6'].forEach((n, i) => ping(fr(360 + 2 * i), n, { gain: -21.5, ring: 0.08, pan: i % 2 ? 0.14 : -0.14, spark: 0.6 }));
  for (let i = 0; i < 6; i++) [-0.3, 0.3].forEach((pan, j) => F.cue(fr(374 + i) + j / 60, 'tick', { board: 12.467, f: 2900 + (2 * i + j) * 150, gain: -24.5, pan }));
  ping(12.75, 'E6', { gain: -16, ring: 0.42, pan: 0.1, spark: 1.1 });       // Pink Haze
  whoosh(12.88, 13.03, { tail: 0.3, lo: 260, hi: 2000, from: 0, to: 0, spread: 0.5, gain: -14.5, body: 0.6, air: 0.5 });   // the camera goes out

  /* ============ S07p 무늬 (13 – 14): five quiet pings, then the flight in, cut dead one frame before it lands ============ */
  cue(13.00, 'hit', { gain: -16 });                                           // '무늬.'
  ['G5', 'A5', 'B5', 'D6', 'E6'].forEach((n, i) => ping(fr(392 + 2 * i), n, { gain: -19, ring: 0.1, pan: [-0.1, 0.1, -0.12, 0.12, 0][i], spark: 0.7 }));
  riser(13.55, fr(419), { gain: -11.5 });
  whoosh(fr(413), fr(418), { tail: 0.05, lo: 380, hi: 5000, dir: 'up', from: 0, to: 0, spread: 0.6, gain: -9 });

  /* ============ S07b 내 vape 완성 (14 – 16): 딱. The brightest moment of the part, then only the pad ============ */
  cue(14.00, 'hit', { sub: 0.8, crack: 0.35, weight: 1.15, gain: -9 });
  cue(14.00, 'impact', { tail: 1.6, bell: 'D6', bellAmt: 0.6, gain: -12, air: 0.8 });
  ping(14.00, 'G6', { gain: -14, ring: 0.5, spark: 1.1 });                  // (G6 is heard nowhere before this)
  [14.5, 14.625, 14.75, 14.875].forEach((t, i) => cue(t, 'tick', { gain: -22, f: 3500 - i * 90, pan: 0.12 - i * 0.05 }));   // typing 'Puff'
  cue(15.00, 'tick', { gain: -21, f: 3900, pan: 0.1 });                       // the flavour joins it
  riser(15.60, 16.00, { gain: -13.5 });                                       // suck-in into the fight (the bed's low-pass opens with it)
  cue(15.75, 'swipe', { len: 0.6, r0: 10, r1: 4, from: -0.5, to: 0.55, gain: -14.5 });   // under the spin

  /* ============ S08 the fight (16 – 20) ============ */
  cue(16.00, 'impact', { tail: 1.2, bell: 'D6', bellAmt: 0.55, gain: -11.2, air: 0.8 });   // the world flips into the fight
  cue(16.05, 'hit', { gain: -14, weight: 0.8 });                               // '내가 만든 캐릭터로'
  whoosh(16.35, 16.55, { tail: 0.4, lo: 300, hi: 2000, from: -0.05, to: 0.05, gain: -15, body: 0.5 });   // the HP card slides up
  riser(17.55, 18.00, { gain: -12 });
  cue(17.90, 'tick', { gain: -21 });                                          // '안 피운 날마다'
  [[18.0, 0.55, 1.0, -11.5], [18.5, 0.7, 1.0, -11.5], [19.0, 0.85, 1.05, -11], [19.5, 1.0, 1.3, -11.2]].forEach(([t, crack, w, g]) => {
    cue(t, 'hit', { sub: 0.8 * w, crack, weight: w, gain: g });               // the punches (the fourth the heaviest)
    burst(t + 0.05, [0, 2, 5, 9], { gain: -23 });                             // the odometers roll: 4 ticks over 0.3 s
  });
  riser(19.75, 20.00, { gain: -10 });                                         // hard cut to near-silence at 20.00; the pulse stops

  /* ============ S09 SOS: breathe (20 – 23.05): no beat, the pad and breath only ============ */
  ping(20.15, 'D5', { gain: -18.5, ring: 0.12, spark: 0.7 });                   // the SOS tap: a glass click
  whoosh(20.30, 20.62, { tail: 0.9, lo: 180, hi: 1500, from: 0, to: 0, gain: -16.5, body: 0.8, air: 0.4 });   // soft, long push into the button
  cue(20.60, 'breathIn', { len: 1.25, gain: -14 });
  cue(21.85, 'breathOut', { len: 1.0, gain: -13.5 });
  whoosh(22.30, 22.58, { tail: 0.5, lo: 160, hi: 1100, from: 0, to: 0, gain: -17.5, body: 0.9, air: 0.15 });   // soft, low-passed pull-back onto the real screen
  riser(22.60, 23.00, { gain: -15 });

  /* ============ S10 the daily check-in (22.85 – 24.95) ============ */
  cue(23.00, 'impact', { tail: 1.0, bell: 'D6', bellAmt: 0.45, gain: -12, sub: 0.55, body: 0.6, air: 0.7 });   // light arrival: the beat comes back
  burst(23.05, [0, 2, 4, 7, 10, 15], { gain: -22 });                          // the odometer 00 → 30: 6 ticks up to 23.55
  whoosh(23.15, 23.32, { tail: 0.5, lo: 300, hi: 2600, from: 0.25, to: -0.1, gain: -12, body: 0.5 });   // the cards fly in
  ping(23.75, 'A5', { gain: -15.5, ring: 0.16, pan: -0.1 });                    // 좋아요
  ping(24.10, 'B5', { gain: -15.5, ring: 0.16, pan: 0.05 });                    // 2
  ping(24.45, 'D6', { gain: -15, ring: 0.2, pan: 0.12 });                   // 없음
  whoosh(24.75, 24.90, { tail: 0.25, lo: 420, hi: 4200, from: 0.7, to: -0.7, gain: -9 });   // the whip left

  /* ============ S11 the coach (24.75 – 27.5) ============ */
  cue(24.90, 'hit', { gain: -13, weight: 0.8 });                              // '말하고 싶을 땐'
  whoosh(24.95, 25.15, { tail: 0.6, lo: 280, hi: 2200, from: 0.6, to: 0.05, gain: -10, body: 0.5 });   // the panel swings in
  cue(25.00, 'tick', { gain: -21 });                                          // '코치에게'
  ping(26.30, 'D6', { gain: -13, ring: 0.2 });                                // tap on '지금 충동이 와요'
  whoosh(27.25, 27.50, { tail: 0.12, lo: 380, hi: 4800, dir: 'up', from: 0, to: 0, spread: 0.6, gain: -8 });   // the fly-through, peak at the cut

  /* ============ S12 읽고, 풀고, 도움받고. (27.25 – 30.7) ============ */
  cue(27.50, 'hit', { gain: -11.6 });                                            // '읽고,'
  whoosh(27.50, 27.58, { tail: 0.35, lo: 500, hi: 3000, from: 0.7, to: 0.0, gain: -12 });   // the Learn card from the right
  cue(28.50, 'hit', { gain: -11.6, pitch: 2 });                                  // '풀고,': two semitones higher
  whoosh(28.50, 28.58, { tail: 0.35, lo: 450, hi: 3000, dir: 'up', from: 0, to: 0, gain: -12 });   // the games card from below
  cue(29.50, 'hit', { gain: -11.1, pitch: 5 });                                // '도움받고.': five semitones above the first
  whoosh(29.50, 29.58, { tail: 0.35, lo: 500, hi: 3000, from: -0.7, to: 0.0, gain: -12 });  // the support card from the left
  whoosh(30.50, 30.62, { tail: 0.25, lo: 400, hi: 4200, dir: 'up', from: 0, to: 0, spread: 0.6, gain: -9 });   // the whip into the journey

  /* ============ S13 the journey grid (30.5 – 32.5) ============ */
  cue(30.70, 'click', { f: 500, gain: -16.5, spark: 0.7 });                     // the calendar card lands
  whoosh(31.00, 31.12, { tail: 0.35, lo: 350, hi: 3600, dir: 'up', from: 0, to: 0, spread: 0.5, gain: -12 });   // push through into the grid
  cue(31.10, 'ticks', { n: 18, span: 0.27, gain: -27 });                      // days 1 – 18 pop in
  const FILLS = [31.40, 31.52, 31.63, 31.73, 31.82, 31.90, 31.97, 32.03, 32.09, 32.14, 32.19, 32.24];
  const CLIMB = ['A4', 'B4', 'D5', 'E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'G6', 'A6', 'B6'];   // the same scale, A4 → B6
  FILLS.forEach((t, i) => cue(t, 'tick', { note: CLIMB[i], ring: 0.07, gain: -20.5 + i * 0.35, pan: (i % 2 ? 0.14 : -0.14) * (1 - i / 14) }));
  riser(31.85, 32.30, { gain: -15 });                                         // suck-in, cut at the freeze
  ping(32.24, 'B6', { gain: -15, ring: 0.09, spark: 1.4 });                   // day 30 and D-DAY: bright glass click, B6 plus sparkle

  /* ============ S14 K.O. (32.5 – 34.55) ============ */
  cue(32.50, 'hit', { sub: 1.3, weight: 1.6, crack: 0.5, gain: -9.3, slap: 1.2 });   // the heaviest punch of the film, out of the silence
  cue(32.75, 'shatter', { span: 1.4, gain: -8.5 });                           // crystalline burst; the pieces tinkle, fall and bounce, panned wide
  cue(32.75, 'impact', { tail: 1.5, bell: 0, gain: -13, sub: 1.0, air: 0.7 });   // sub thump under 'K.O.'
  riser(34.20, 34.50, { gain: -10.5 });                                         // the ring tunnel rushes in

  /* ============ S15 the close (34.2 – 38) ============ */
  cue(34.50, 'impact', { tail: 2.5, bell: 'D6', gain: -13 });                  // the signature arrival again, a bookend to 0.00
  whoosh(34.55, 35.00, { tail: 0.9, lo: 380, hi: 3600, from: -0.35, to: 0.3, gain: -15, body: 0.4, air: 1.2 });   // soft airy swell under the rows
  cue(34.95, 'tick', { gain: -22 });                                          // the URL
  cue(35.15, 'tick', { gain: -22, f: 3700 });                                 // the age line
  ping(35.30, 'F#6', { gain: -14.5, ring: 0.42, spark: 0.9 });                  // the sphere lands as the full stop: F#6, the resolving third

  /* ============ the pulse: a low 55 Hz thump of about 90 ms (music: not in the 'sfx' mix) ============
     every other beat in 1 – 6 and 23 – 27, every beat in the fight, on the three cuts, speeding up with the grid; none under the design,
     the SOS, the K.O. or the close */
  const PULSE = [];
  for (let b = 1; b <= 6; b++) PULSE.push([b, -22]);
  for (let k = 0; k < 8; k++) PULSE.push([16 + k * 0.5, -18]);
  for (let b = 23; b <= 27; b++) PULSE.push([b, -22]);
  [27.5, 28.5, 29.5].forEach((t) => PULSE.push([t, -20]));
  [30.50, 31.00, 31.40, 31.63, 31.82, 31.97, 32.09, 32.19].forEach((t, k) => PULSE.push([t, -21 + k * 0.4]));
  PULSE.forEach(([t, g]) => cue(t, 'pulse', { gain: g }));

  /* ============ the bed: D2, A2, E3 (sus2, no third) with airy band-passed noise; F#3 enters at the lockup (D major) ============
     Lanes of automation over the whole film. Each key is [time, value, shape, seconds]: from `time`, move from wherever the lane is to
     `value` over `seconds` ('lin', 'smooth', 'amp' = linear in amplitude), approach it with that time constant ('tgt'), or jump ('set').
       level   the pad, dB                        cutoff  its low-pass, Hz (moves in octaves)
       air     the noise, dB against the pad       wet     the room's return, dB (the freeze and the 20.00 cut empty it)
       gate    every sound effect, dB (the freeze)  sine    the one faint high sine of the freeze, dB */
  const lanes = { level: [], cutoff: [], air: [], wet: [], gate: [], sine: [] };
  const go = (lane, t, v, shape, d) => lanes[lane].push([t, v, shape || 'lin', d || 0]);

  go('level', 0, -80, 'set'); go('level', 0, -20, 'amp', 0.6);                // fades in over 0.6 s to −20 dB, then runs the whole film
  go('level', at(20.0), -30, 'lin', 0.012);                                   // the hard cut into the SOS: near-silence …
  go('level', at(20.0) + 0.04, -16, 'smooth', 1.2);                           // … then the pad swells +4 dB: the calm
  go('level', at(23.0), -20, 'smooth', 0.45);                                 // the beat comes back
  go('level', at(32.3), -44, 'lin', 0.012);                                   // the freeze: near-silence (24 dB down)
  go('level', at(32.5) - 0.004, -20, 'lin', 0.004);                           // the K.O.: back at −20 dB, no swell
  go('level', 35.0, -30, 'lin', 3.0);                                         // the close: down to −30 dB by 38.0, for the loop

  go('cutoff', 0, 520, 'set');
  go('cutoff', at(0.55), 2600, 'in', at(1.0) - at(0.55));                     // opens under the first riser …
  go('cutoff', at(1.0), 900, 'tgt', 0.35);                                    // … and settles after the slam
  go('cutoff', at(12.0), 1900, 'smooth', at(13.55) - at(12.0));               // the colours and the patterns build …
  go('cutoff', at(13.55), 3400, 'in', fr(419) - at(13.55));                   // … into the flight
  go('cutoff', at(14.0), 1100, 'tgt', 0.35);                                  // settles after the landing
  go('cutoff', at(15.6), 3400, 'in', at(16.0) - at(15.6));                    // … into the riser
  go('cutoff', at(16.0), 850, 'tgt', 0.3);                                    // settles after the world flip
  go('cutoff', at(17.55), 2400, 'in', at(18.0) - at(17.55));
  go('cutoff', at(18.0), 900, 'tgt', 0.25);
  go('cutoff', at(19.75), 2300, 'in', at(20.0) - at(19.75));
  go('cutoff', at(20.0), 650, 'lin', 0.02);                                   // the cut
  go('cutoff', at(20.0) + 0.05, 2600, 'smooth', at(22.6) - at(20.0) - 0.05);  // the SOS: it slowly opens
  go('cutoff', at(22.6), 3800, 'in', at(23.0) - at(22.6));
  go('cutoff', at(23.0), 900, 'tgt', 0.4);                                    // settles after the arrival
  go('cutoff', at(31.4), 2000, 'lin', at(31.85) - at(31.4));                  // the grid fills …
  go('cutoff', at(31.85), 3000, 'in', at(32.3) - at(31.85));                  // … and the riser
  go('cutoff', at(32.3), 420, 'lin', 0.012);                                  // the freeze: closed
  go('cutoff', 33.4, 800, 'smooth', 0.7);                                     // settles after the K.O.
  go('cutoff', at(34.2), 2800, 'in', at(34.5) - at(34.2));
  go('cutoff', at(34.5), 1050, 'tgt', 0.5);                                   // settles after the close's arrival
  go('cutoff', 35.6, 700, 'smooth', 2.4);

  go('air', 0, -14, 'set');
  go('air', at(20.0) + 0.04, -7, 'smooth', 1.4);                              // the SOS is breathier
  go('air', at(23.0), -14, 'smooth', 0.45);

  go('wet', 0, 0, 'set');
  go('wet', at(20.0), -18, 'lin', 0.01); go('wet', at(20.0) + 0.03, 0, 'smooth', 0.6);
  go('wet', at(32.3), -45, 'lin', 0.01); go('wet', at(32.5) - 0.003, 0, 'lin', 0.003);

  go('gate', 0, 0, 'set');
  go('gate', fr(419), -50, 'lin', 0.006); go('gate', at(14.0) - 0.002, 0, 'lin', 0.002);      // one frame of near-silence before the landing
  go('gate', at(32.3), -50, 'lin', 0.008); go('gate', at(32.5) - 0.002, 0, 'lin', 0.002);

  go('sine', 0, -120, 'set');
  go('sine', at(32.3), -40, 'lin', 0.03); go('sine', at(32.5), -120, 'lin', 0.08);

  F.bed = {
    notes: [['D2', 0, 0.6], ['A2', 0, 0.6], ['E3', 0, 0.6], ['F#3', at(34.5), 0.5]],   // [note, enters at, fade-in seconds]
    sine: 'B6',                                                               // the freeze's faint high sine (the last click's note)
    duck: -2.5,                                                               // each pulse ducks the pad by this much (dB)
    lanes,
  };
  F.music = ['pulse'];                                                        // the cues the 'sfx' mix leaves out (with the bed)
  F.snap = at;                                                                // board seconds → the frame's time (for checks)
})();
