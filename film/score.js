/* BREATH film — the score: every sound of the film in one place, at the storyboard's times (board.md, each scene's "Sound" list and the
 * Rhythm section: 120 BPM, one beat = 0.5 s = 15 frames).
 *
 * Every event lands on the frame the picture changes on: an event at t (board seconds) sounds at frame ceil(t · 30), so an 8th note at
 * 7.75 s is heard at 233 / 30 = 7.7667 s, the same frame on which the picture cuts. `at()` does that rounding; every time below goes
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

  /* ============ S04 나의 vape (6.4 – 7.75) ============ */
  cue(6.55, 'hit', { gain: -16, weight: 0.8 });                               // soft hit (−6 dB) for the title
  cue(6.62, 'whoosh', { rise: 0.045, tail: 0.16, lo: 700, hi: 3200, pop: 1, from: 0.05, to: -0.05, gain: -14, body: 0.3 });   // a very short pop: the vape's intro()
  cue(6.80, 'click', { f: 470, gain: -17.5, spark: 0.6 });                      // the tab bar lands
  [7.0, 7.075, 7.15, 7.225].forEach((t, i) => cue(t, 'tick', { gain: -22, f: 3500 - i * 90, pan: 0.18 - i * 0.04 }));   // typing 'Puff'

  /* ============ S05 – S07 the design: one pitch climb on D-E-G-A-B across all 15 picks ============ */
  const PICKS = [
    [7.75, 'D5'], [8.00, 'E5'], [8.25, 'G5'], [8.50, 'A5'], [8.75, 'B5'],      // 모양: dpen, pod, boxmod, tube, podmod (lands)
    [9.25, 'E5'], [9.50, 'G5'], [9.75, 'A5'], [10.00, 'B5'], [10.25, 'D6'],    // 맛: strawberry, mango, grape, blueberry, mint (lands)
    [10.75, 'G5'], [11.00, 'A5'], [11.25, 'B5'], [11.50, 'D6'], [11.75, 'E6'], // 색깔: Ruby, Sunny, Cobalt, Sunset, Mint (lands: the brightest)
  ];
  PICKS.forEach(([t, n], i) => {
    const land = i % 5 === 4;
    ping(t, n, { gain: land ? -16 : -17 + i * 0.05, ring: land ? 0.36 : 0.17, pan: land ? 0 : [-0.16, 0.12, -0.08, 0.16][i % 5], spark: land ? 1.1 : 0.8 });
  });
  cue(7.75, 'hit', { gain: -13 });                                             // '모양.'
  cue(9.25, 'hit', { gain: -13 });                                             // '맛.'
  cue(10.25, 'tick', { gain: -22, f: 3900 });                                 // the name tag morphs to 'Puff 민트'
  cue(10.75, 'hit', { gain: -13 });                                            // '색깔.'
  riser(11.60, 12.00, { gain: -13.5 });                                         // suck-in into the fight (the bed's low-pass opens with it)
  cue(11.75, 'swipe', { len: 0.6, r0: 10, r1: 4, from: -0.5, to: 0.55, gain: -14.5 });   // under the spin trick

  /* ============ S08 the fight (12 – 16) ============ */
  cue(12.00, 'impact', { tail: 1.2, bell: 'D6', bellAmt: 0.55, gain: -11.2, air: 0.8 });   // the world flips into the fight
  cue(12.05, 'hit', { gain: -14, weight: 0.8 });                               // '이제 얘가'
  whoosh(12.35, 12.55, { tail: 0.4, lo: 300, hi: 2000, from: -0.05, to: 0.05, gain: -15, body: 0.5 });   // the HP card slides up
  riser(13.55, 14.00, { gain: -12 });
  cue(13.90, 'tick', { gain: -21 });                                          // '안 피운 날마다'
  [[14.0, 0.55, 1.0, -11.5], [14.5, 0.7, 1.0, -11.5], [15.0, 0.85, 1.05, -11], [15.5, 1.0, 1.3, -11.2]].forEach(([t, crack, w, g]) => {
    cue(t, 'hit', { sub: 0.8 * w, crack, weight: w, gain: g });               // the punches (the fourth the heaviest)
    burst(t + 0.05, [0, 2, 5, 9], { gain: -23 });                             // the odometers roll: 4 ticks over 0.3 s
  });
  riser(15.75, 16.00, { gain: -10 });                                         // hard cut to near-silence at 16.00; the pulse stops

  /* ============ S09 SOS: breathe (16 – 19.05): no beat, the pad and breath only ============ */
  ping(16.15, 'D5', { gain: -18.5, ring: 0.12, spark: 0.7 });                   // the SOS tap: a glass click
  whoosh(16.30, 16.62, { tail: 0.9, lo: 180, hi: 1500, from: 0, to: 0, gain: -16.5, body: 0.8, air: 0.4 });   // soft, long push into the button
  cue(16.60, 'breathIn', { len: 1.25, gain: -14 });
  cue(17.85, 'breathOut', { len: 1.0, gain: -13.5 });
  whoosh(18.30, 18.58, { tail: 0.5, lo: 160, hi: 1100, from: 0, to: 0, gain: -17.5, body: 0.9, air: 0.15 });   // soft, low-passed pull-back onto the real screen
  riser(18.60, 19.00, { gain: -15 });

  /* ============ S10 the daily check-in (18.85 – 20.95) ============ */
  cue(19.00, 'impact', { tail: 1.0, bell: 'D6', bellAmt: 0.45, gain: -12, sub: 0.55, body: 0.6, air: 0.7 });   // light arrival: the beat comes back
  burst(19.05, [0, 2, 4, 7, 10, 15], { gain: -22 });                          // the odometer 00 → 30: 6 ticks up to 19.55
  whoosh(19.15, 19.32, { tail: 0.5, lo: 300, hi: 2600, from: 0.25, to: -0.1, gain: -12, body: 0.5 });   // the cards fly in
  ping(19.75, 'A5', { gain: -15.5, ring: 0.16, pan: -0.1 });                    // 좋아요
  ping(20.10, 'B5', { gain: -15.5, ring: 0.16, pan: 0.05 });                    // 2
  ping(20.45, 'D6', { gain: -15, ring: 0.2, pan: 0.12 });                   // 없음
  whoosh(20.75, 20.90, { tail: 0.25, lo: 420, hi: 4200, from: 0.7, to: -0.7, gain: -9 });   // the whip left

  /* ============ S11 the coach (20.75 – 23.5) ============ */
  cue(20.90, 'hit', { gain: -13, weight: 0.8 });                              // '말하고 싶을 땐'
  whoosh(20.95, 21.15, { tail: 0.6, lo: 280, hi: 2200, from: 0.6, to: 0.05, gain: -10, body: 0.5 });   // the panel swings in
  cue(21.00, 'tick', { gain: -21 });                                          // '코치에게'
  ping(22.30, 'D6', { gain: -13, ring: 0.2 });                                // tap on '지금 충동이 와요'
  whoosh(23.25, 23.50, { tail: 0.12, lo: 380, hi: 4800, dir: 'up', from: 0, to: 0, spread: 0.6, gain: -8 });   // the fly-through, peak at the cut

  /* ============ S12 읽고, 풀고, 도움받고. (23.25 – 26.7) ============ */
  cue(23.50, 'hit', { gain: -11.6 });                                            // '읽고,'
  whoosh(23.50, 23.58, { tail: 0.35, lo: 500, hi: 3000, from: 0.7, to: 0.0, gain: -12 });   // the Learn card from the right
  cue(24.50, 'hit', { gain: -11.6, pitch: 2 });                                  // '풀고,': two semitones higher
  whoosh(24.50, 24.58, { tail: 0.35, lo: 450, hi: 3000, dir: 'up', from: 0, to: 0, gain: -12 });   // the games card from below
  cue(25.50, 'hit', { gain: -11.1, pitch: 5 });                                // '도움받고.': five semitones above the first
  whoosh(25.50, 25.58, { tail: 0.35, lo: 500, hi: 3000, from: -0.7, to: 0.0, gain: -12 });  // the support card from the left
  whoosh(26.50, 26.62, { tail: 0.25, lo: 400, hi: 4200, dir: 'up', from: 0, to: 0, spread: 0.6, gain: -9 });   // the whip into the journey

  /* ============ S13 the journey grid (26.5 – 28.5) ============ */
  cue(26.70, 'click', { f: 500, gain: -16.5, spark: 0.7 });                     // the calendar card lands
  whoosh(27.00, 27.12, { tail: 0.35, lo: 350, hi: 3600, dir: 'up', from: 0, to: 0, spread: 0.5, gain: -12 });   // push through into the grid
  cue(27.10, 'ticks', { n: 18, span: 0.27, gain: -27 });                      // days 1 – 18 pop in
  const FILLS = [27.40, 27.52, 27.63, 27.73, 27.82, 27.90, 27.97, 28.03, 28.09, 28.14, 28.19, 28.24];
  const CLIMB = ['A4', 'B4', 'D5', 'E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'G6', 'A6', 'B6'];   // the same scale, A4 → B6
  FILLS.forEach((t, i) => cue(t, 'tick', { note: CLIMB[i], ring: 0.07, gain: -20.5 + i * 0.35, pan: (i % 2 ? 0.14 : -0.14) * (1 - i / 14) }));
  riser(27.85, 28.30, { gain: -15 });                                         // suck-in, cut at the freeze
  ping(28.24, 'B6', { gain: -15, ring: 0.09, spark: 1.4 });                   // day 30 and D-DAY: bright glass click, B6 plus sparkle

  /* ============ S14 K.O. (28.5 – 30.55) ============ */
  cue(28.50, 'hit', { sub: 1.3, weight: 1.6, crack: 0.5, gain: -9.3, slap: 1.2 });   // the heaviest punch of the film, out of the silence
  cue(28.75, 'shatter', { span: 1.4, gain: -8.5 });                           // crystalline burst; the pieces tinkle, fall and bounce, panned wide
  cue(28.75, 'impact', { tail: 1.5, bell: 0, gain: -13, sub: 1.0, air: 0.7 });   // sub thump under 'K.O.'
  riser(30.20, 30.50, { gain: -10.5 });                                         // the ring tunnel rushes in

  /* ============ S15 the close (30.2 – 34) ============ */
  cue(30.50, 'impact', { tail: 2.5, bell: 'D6', gain: -13 });                  // the signature arrival again, a bookend to 0.00
  whoosh(30.55, 31.00, { tail: 0.9, lo: 380, hi: 3600, from: -0.35, to: 0.3, gain: -15, body: 0.4, air: 1.2 });   // soft airy swell under the rows
  cue(30.95, 'tick', { gain: -22 });                                          // the URL
  cue(31.15, 'tick', { gain: -22, f: 3700 });                                 // the age line
  ping(31.30, 'F#6', { gain: -14.5, ring: 0.42, spark: 0.9 });                  // the sphere lands as the full stop: F#6, the resolving third

  /* ============ the pulse: a low 55 Hz thump of about 90 ms (music: not in the 'sfx' mix) ============
     every other beat in 1 – 6 and 19 – 23, every beat in the fight, on the three cuts, speeding up with the grid; none under the design,
     the SOS, the K.O. or the close */
  const PULSE = [];
  for (let b = 1; b <= 6; b++) PULSE.push([b, -22]);
  for (let k = 0; k < 8; k++) PULSE.push([12 + k * 0.5, -18]);
  for (let b = 19; b <= 23; b++) PULSE.push([b, -22]);
  [23.5, 24.5, 25.5].forEach((t) => PULSE.push([t, -20]));
  [26.50, 27.00, 27.40, 27.63, 27.82, 27.97, 28.09, 28.19].forEach((t, k) => PULSE.push([t, -21 + k * 0.4]));
  PULSE.forEach(([t, g]) => cue(t, 'pulse', { gain: g }));

  /* ============ the bed: D2, A2, E3 (sus2, no third) with airy band-passed noise; F#3 enters at the lockup (D major) ============
     Lanes of automation over the whole film. Each key is [time, value, shape, seconds]: from `time`, move from wherever the lane is to
     `value` over `seconds` ('lin', 'smooth', 'amp' = linear in amplitude), approach it with that time constant ('tgt'), or jump ('set').
       level   the pad, dB                        cutoff  its low-pass, Hz (moves in octaves)
       air     the noise, dB against the pad       wet     the room's return, dB (the freeze and the 16.00 cut empty it)
       gate    every sound effect, dB (the freeze)  sine    the one faint high sine of the freeze, dB */
  const lanes = { level: [], cutoff: [], air: [], wet: [], gate: [], sine: [] };
  const go = (lane, t, v, shape, d) => lanes[lane].push([t, v, shape || 'lin', d || 0]);

  go('level', 0, -80, 'set'); go('level', 0, -20, 'amp', 0.6);                // fades in over 0.6 s to −20 dB, then runs the whole film
  go('level', at(16.0), -30, 'lin', 0.012);                                   // the hard cut into the SOS: near-silence …
  go('level', at(16.0) + 0.04, -16, 'smooth', 1.2);                           // … then the pad swells +4 dB: the calm
  go('level', at(19.0), -20, 'smooth', 0.45);                                 // the beat comes back
  go('level', at(28.3), -44, 'lin', 0.012);                                   // the freeze: near-silence (24 dB down)
  go('level', at(28.5) - 0.004, -20, 'lin', 0.004);                           // the K.O.: back at −20 dB, no swell
  go('level', 31.0, -30, 'lin', 3.0);                                         // the close: down to −30 dB by 34.0, for the loop

  go('cutoff', 0, 520, 'set');
  go('cutoff', at(0.55), 2600, 'in', at(1.0) - at(0.55));                     // opens under the first riser …
  go('cutoff', at(1.0), 900, 'tgt', 0.35);                                    // … and settles after the slam
  go('cutoff', at(10.75), 1900, 'smooth', at(11.6) - at(10.75));              // the colour climb builds …
  go('cutoff', at(11.6), 3400, 'in', at(12.0) - at(11.6));                    // … into the riser
  go('cutoff', at(12.0), 850, 'tgt', 0.3);                                    // settles after the world flip
  go('cutoff', at(13.55), 2400, 'in', at(14.0) - at(13.55));
  go('cutoff', at(14.0), 900, 'tgt', 0.25);
  go('cutoff', at(15.75), 2300, 'in', at(16.0) - at(15.75));
  go('cutoff', at(16.0), 650, 'lin', 0.02);                                   // the cut
  go('cutoff', at(16.0) + 0.05, 2600, 'smooth', at(18.6) - at(16.0) - 0.05);  // the SOS: it slowly opens
  go('cutoff', at(18.6), 3800, 'in', at(19.0) - at(18.6));
  go('cutoff', at(19.0), 900, 'tgt', 0.4);                                    // settles after the arrival
  go('cutoff', at(27.4), 2000, 'lin', at(27.85) - at(27.4));                  // the grid fills …
  go('cutoff', at(27.85), 3000, 'in', at(28.3) - at(27.85));                  // … and the riser
  go('cutoff', at(28.3), 420, 'lin', 0.012);                                  // the freeze: closed
  go('cutoff', 29.4, 800, 'smooth', 0.7);                                     // settles after the K.O.
  go('cutoff', at(30.2), 2800, 'in', at(30.5) - at(30.2));
  go('cutoff', at(30.5), 1050, 'tgt', 0.5);                                   // settles after the close's arrival
  go('cutoff', 31.6, 700, 'smooth', 2.4);

  go('air', 0, -14, 'set');
  go('air', at(16.0) + 0.04, -7, 'smooth', 1.4);                              // the SOS is breathier
  go('air', at(19.0), -14, 'smooth', 0.45);

  go('wet', 0, 0, 'set');
  go('wet', at(16.0), -18, 'lin', 0.01); go('wet', at(16.0) + 0.03, 0, 'smooth', 0.6);
  go('wet', at(28.3), -45, 'lin', 0.01); go('wet', at(28.5) - 0.003, 0, 'lin', 0.003);

  go('gate', 0, 0, 'set');
  go('gate', at(28.3), -50, 'lin', 0.008); go('gate', at(28.5) - 0.002, 0, 'lin', 0.002);

  go('sine', 0, -120, 'set');
  go('sine', at(28.3), -40, 'lin', 0.03); go('sine', at(28.5), -120, 'lin', 0.08);

  F.bed = {
    notes: [['D2', 0, 0.6], ['A2', 0, 0.6], ['E3', 0, 0.6], ['F#3', at(30.5), 0.5]],   // [note, enters at, fade-in seconds]
    sine: 'B6',                                                               // the freeze's faint high sine (the last click's note)
    duck: -2.5,                                                               // each pulse ducks the pad by this much (dB)
    lanes,
  };
  F.music = ['pulse'];                                                        // the cues the 'sfx' mix leaves out (with the bed)
  F.snap = at;                                                                // board seconds → the frame's time (for checks)
})();
