/* BREATH film — the music and the everyday sounds, in one place.
 *
 * A small piece for piano and a few strings in D major, a slow waltz pulse at 90 (film/timeline.js: one beat = 2/3 s). Its tune is a staircase of
 * seven notes, D E F# A B D F#. The film opens with only its first four. At the slip it starts, stops after three, and begins again from the first
 * note. When the seven steps fill ("하루씩 해 나가요") it is heard whole for the first time, and the last page answers it.
 * My Vape is the one part in the minor: low, sparse, a little stubborn, and it turns to the major when the character comes apart.
 *
 *   notes  [beat of the film, instrument, note, how hard (0‥1), how long (beats), { swell, attack, release, pan }]
 *   real   [second of the film, recording, level in dB, { pan, rate, wet, len, cut }]: a pencil tick, a page, a wooden lid, a break. Nothing else.
 */
(function () {
  'use strict';
  const N = [], REAL = [], B = (id, b = 0) => TL.startBeat(id) + b;
  const n = (beat, inst, note, vel, len, o) => N.push([beat, inst, note, vel, len, o || null]);
  const p = (beat, note, vel, len) => n(beat, 'piano', note, vel, len);
  const run = (beat, step, notes, vel, len) => notes.split(' ').forEach((x, k) => { if (x !== '.') p(beat + k * step, x, vel * (k % 2 ? 0.9 : 1), len); });
  const chord = (beat, inst, notes, vel, len, o) => notes.split(' ').forEach((x, k) => n(beat + k * 0.03, inst, x, vel, len, o));
  const real = (sec, name, db, o) => REAL.push([sec, name, db, o || null]);
  const EV = window.EVENTS || {};                                            // the seconds of what is seen (filled in by the scenes)

  /* 1 what: the tune begins, and stops on its fourth note as the ring closes */
  let b = B('what');
  p(b + 0.25, 'D2', 0.34, 5.4); p(b + 0.3, 'A2', 0.28, 5.3);
  p(b + 1, 'D4', 0.5, 2.2); p(b + 2, 'E4', 0.46, 2); p(b + 3, 'F#4', 0.52, 2.2); p(b + 4, 'A4', 0.56, 2.6);
  p(b + 2.5, 'A3', 0.26, 2.4); n(b + 3.8, 'cello', 'D2', 0.5, 3, { swell: 0.5 }); n(b + 3.9, 'cello', 'A2', 0.42, 2.9, { swell: 0.5 });

  /* 2 sos: a low round note as the button goes down; three small ones as the ring, the timer and the activity come up; then a chord that breathes with the circle */
  b = B('sos');
  p(b, 'G2', 0.38, 4); p(b + 0.5, 'D3', 0.3, 3.4); p(b + 1, 'B3', 0.34, 3);
  n(b + 2, 'marimba', 'D3', 0.62, 2); n(b + 2, 'bass', 'G1', 0.5, 2.2);
  p(b + 2.5, 'D5', 0.36, 1.6); p(b + 3, 'E5', 0.36, 1.6); p(b + 3.5, 'F#5', 0.4, 2.4);
  chord(b + 4, 'cello', 'G2 D3', 0.5, 3.1, { swell: 0.34 }); chord(b + 4.05, 'viola', 'B3 F#4', 0.46, 3, { swell: 0.34 }); n(b + 4.1, 'violin', 'A4', 0.4, 2.9, { swell: 0.34 });
  p(b + 5, 'D5', 0.3, 2.4);

  /* 3 today: walking along in steps of two */
  b = B('today');
  p(b, 'F#2', 0.38, 2); p(b + 1, 'A2', 0.3, 1.2); p(b + 2, 'G2', 0.38, 2); p(b + 3, 'B2', 0.3, 1.2); p(b + 4, 'A2', 0.4, 2.1); p(b + 5, 'E3', 0.3, 1.2);
  run(b + 0.5, 0.5, 'D4 A4 F#4 A4 D4 B4 G4 B4 E4 C#5 A4', 0.38, 1.1);
  n(b + 4.25, 'marimba', 'E4', 0.46, 1.2); n(b + 5, 'marimba', 'A4', 0.46, 1.4);

  /* 4 coach: a question of two notes, a pause, an answer of three */
  b = B('coach');
  p(b, 'B2', 0.38, 3.6); p(b + 0.5, 'F#3', 0.28, 3);
  p(b + 1, 'F#4', 0.5, 1.4); p(b + 1.5, 'B4', 0.52, 2.2);
  p(b + 3.5, 'G2', 0.36, 2); p(b + 4, 'A4', 0.46, 1.3); p(b + 4.5, 'F#4', 0.44, 1.3); p(b + 5, 'E4', 0.46, 2.4);
  n(b + 3.5, 'viola', 'D4', 0.42, 1.75, { swell: 0.5 }); n(b + 5.3, 'viola', 'E4', 0.38, 1.7, { swell: 0.5 }); n(b + 3.5, 'cello', 'B2', 0.38, 1.9, { swell: 0.5 }); n(b + 5.3, 'cello', 'C#3', 0.38, 1.7, { swell: 0.5 });
  p(b + 5.5, 'A2', 0.34, 1.6);

  /* 5 journey: one marimba note for each row of days, going up; the medal is a single bell note */
  b = B('journey');
  p(b, 'D2', 0.4, 2.4); p(b + 2, 'G2', 0.38, 2.3); p(b + 4, 'A2', 0.4, 2.2);
  run(b + 0.5, 0.5, 'A3 D4 F#4 D4 B3 D4 G4 B3 C#4 E4 A4', 0.34, 1.2);
  n(b + 1, 'marimba', 'D4', 0.5, 1.4); n(b + 2, 'marimba', 'F#4', 0.5, 1.4); n(b + 3, 'marimba', 'A4', 0.52, 1.4); n(b + 4, 'marimba', 'B4', 0.54, 1.6);
  chord(b + 0.3, 'cello', 'D3', 0.34, 1.9, { swell: 0.5 }); n(b + 2.1, 'cello', 'B2', 0.34, 1.9, { swell: 0.5 }); n(b + 4.1, 'cello', 'E3', 0.36, 2, { swell: 0.5 });
  n(b + 4.5, 'vibes', 'F#5', 0.5, 2.6);

  /* 6 read: light and friendly; one harp note for each card */
  b = B('read');
  p(b, 'B2', 0.38, 2); p(b + 2, 'G2', 0.36, 2); p(b + 4, 'F#2', 0.38, 2.1); p(b + 6, 'A2', 0.38, 2.1);
  run(b + 0.5, 0.5, 'F#4 D5 B4 . D4 B4 G4 . D4 A4 F#4 . E4 A4 C#5', 0.38, 1);
  n(b + 5.7, 'harp', 'D5', 0.56, 2); n(b + 6.05, 'harp', 'F#5', 0.54, 2); n(b + 6.4, 'harp', 'A5', 0.56, 2.4);

  /* 7 vape: the minor; each tick is answered lower; a rest before the break, then the major, very quietly */
  b = B('vape');
  p(b, 'B2', 0.4, 3.8); n(b, 'bass', 'B1', 0.5, 2); p(b + 0.5, 'F#2', 0.34, 3.2); p(b + 2, 'D3', 0.34, 1.9);
  'B2 F#3 D3 F#3 B2 G3 D3 F#3'.split(' ').forEach((x, k) => n(b + 0.5 + k * 0.5, 'pizz', x, 0.36, 0.7));             // one plucked note for each new look
  p(b + 4, 'B2', 0.4, 1.8); p(b + 5.5, 'G2', 0.4, 1.5); p(b + 7, 'F#2', 0.4, 2); n(b + 4, 'bass', 'B1', 0.5, 1.5); n(b + 5.5, 'bass', 'G1', 0.5, 1.4); n(b + 7, 'bass', 'F#1', 0.54, 1.8);
  p(b + 4.25, 'D3', 0.3, 1); p(b + 5.75, 'D3', 0.3, 1); p(b + 7.25, 'C#3', 0.32, 1.4);
  n(b + 5, 'pizz', 'B2', 0.62, 1.2); n(b + 6.5, 'pizz', 'G2', 0.64, 0.5); n(b + 8, 'pizz', 'F#2', 0.68, 1.3);
  chord(b + 10.3, 'piano', 'D3 A3 F#4', 0.3, 2); n(b + 10.3, 'viola', 'A3', 0.34, 2.2, { swell: 0.5 }); n(b + 10.3, 'cello', 'D3', 0.36, 2.2, { swell: 0.5 });

  /* 8 slip: the tune begins, stops after three notes, waits, and begins again from the first */
  b = B('slip');
  p(b + 0.5, 'D4', 0.46, 1.2); p(b + 1, 'E4', 0.42, 1); p(b + 1.5, 'F#4', 0.44, 1.5);
  n(b + 1.6, 'viola', 'A3', 0.34, 4.6, { swell: 0.55 });
  p(b + 3, 'G2', 0.38, 2); p(b + 3.5, 'D4', 0.5, 1.4); p(b + 4, 'E4', 0.46, 1.2); p(b + 4.5, 'F#4', 0.52, 1.4); p(b + 5, 'A4', 0.56, 1.8); p(b + 5, 'A2', 0.36, 1.4); p(b + 3.75, 'B3', 0.28, 1.4);

  /* 9 help: the strings come forward, four chords, a tune of four notes on top; one piano note for each number */
  b = B('help');
  [['D2 A2', 'F#3 D4', 'F#4'], ['C#3', 'A3 C#4', 'E4'], ['B2', 'F#3 B3', 'D4'], ['G2', 'D4', 'B4']].forEach(([lo, mid, top], k) => {
    const at = b + k * 2; chord(at, 'cello', lo, 0.52, 2.15, { swell: 0.4 }); chord(at + 0.03, 'viola', mid, 0.44, 2.15, { swell: 0.4 }); n(at + 0.05, 'violin', top, 0.46, 2.15, { swell: 0.4 });
  });
  p(b + 1, 'A4', 0.44, 1.8); p(b + 2, 'E5', 0.44, 2); p(b + 4.5, 'D5', 0.42, 2.6); p(b + 6, 'G2', 0.34, 2); p(b + 7, 'F#5', 0.36, 1.6);

  /* 10 kept: two notes at a time, little else */
  b = B('kept');
  p(b, 'E2', 0.38, 3); p(b + 0.5, 'G4', 0.4, 1.4); p(b + 0.5, 'B4', 0.42, 1.4); p(b + 1.5, 'D4', 0.36, 1.3); p(b + 1.5, 'G4', 0.38, 1.3); p(b + 2.5, 'E4', 0.36, 1.2); p(b + 2.5, 'B4', 0.38, 1.2);
  p(b + 3, 'A2', 0.38, 3); p(b + 3.5, 'D4', 0.38, 0.95); p(b + 3.5, 'A4', 0.42, 1.4); p(b + 4.5, 'C#4', 0.38, 1.6); p(b + 4.5, 'G4', 0.4, 1.6);
  n(b + 0.2, 'cello', 'B2', 0.3, 2.8, { swell: 0.5 }); n(b + 3.1, 'cello', 'E3', 0.3, 2.9, { swell: 0.5 });

  /* 11 start: seven steps, seven notes: the whole tune; one low string under it, hardly there */
  b = B('start');
  p(b, 'D2', 0.42, 3); p(b + 0.5, 'A2', 0.32, 2.4); p(b + 2.5, 'G2', 0.4, 1.6); p(b + 4, 'A2', 0.42, 1.4);
  ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'F#5'].forEach((x, k) => p(b + 1 + k * 0.5, x, 0.44 + k * 0.018, 1.5));
  n(b + 2.5, 'cello', 'G2', 0.3, 2, { swell: 0.5 }); n(b + 4.4, 'cello', 'A2', 0.3, 1.8, { swell: 0.5 });

  /* 12 try: home */
  b = B('try');
  p(b, 'D2', 0.46, 5); p(b + 0.05, 'A2', 0.36, 5); p(b + 0.1, 'F#3', 0.34, 4.6); p(b + 0.5, 'D4', 0.36, 4);
  chord(b, 'cello', 'D2 A2', 0.46, 6.2, { swell: 0.3 }); chord(b + 0.05, 'viola', 'F#3 D4', 0.42, 6.1, { swell: 0.3 }); chord(b + 0.1, 'violin', 'A4', 0.4, 6, { swell: 0.3 });
  n(b + 1, 'vibes', 'A5', 0.42, 3);
  p(b + 2, 'F#5', 0.44, 1.6); p(b + 3, 'E5', 0.42, 1.6); p(b + 4, 'D5', 0.46, 3.4);
  p(b + 5.5, 'D3', 0.3, 3.3); p(b + 5.53, 'A3', 0.3, 3.2); p(b + 5.56, 'F#4', 0.34, 3.2);

  /* the everyday sounds, on what is seen (each scene says when: EVENTS) */
  real(EV.tap != null ? EV.tap : TL.at('sos', 2), 'tap', -14);
  (EV.ticks || [TL.at('today', 1.5), TL.at('today', 2.25)]).forEach((t, k) => real(t, k % 2 ? 'pencil2' : 'pencil', -15, { pan: 0.06 }));
  real(EV.page != null ? EV.page : TL.at('read', 1.7), 'page', -17, { pan: -0.1 });
  (EV.vticks || [TL.at('vape', 4.5), TL.at('vape', 6), TL.at('vape', 7.5)]).forEach((t, k) => real(t, k % 2 ? 'pencil2' : 'pencil', -15, { pan: 0.06 }));
  real(EV.breaks != null ? EV.breaks : TL.at('vape', 9.5), 'crack', -13, { pan: 0 });
  real(EV.lid != null ? EV.lid : TL.at('kept', 2.5), 'lid', -16, { pan: 0.08 });

  N.sort((x, y) => x[0] - y[0]); REAL.sort((x, y) => x[0] - y[0]);
  window.FILM.score = { notes: N, real: REAL, loudness: -15 };
})();
