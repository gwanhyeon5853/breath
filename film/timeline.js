/* BREATH film — the film's time, in one place. Pictures, words and sound all read it, so they change together.
 *
 * One beat is half a second (120 a minute); the film is 119.6 beats = 59.8 s, short enough for one Instagram Story (60 s).
 *   TL.at('sos')        when a part starts, in seconds        TL.end('sos')   when it ends
 *   TL.at('sos', 2.5)   two and a half beats into it          TL.beat         the length of a beat
 * MARK(name, t, what): a moment the sound has to meet (a tap, a hit, a syllable); film/score.js reads them all from MARKS.
 */
(function () {
  'use strict';
  const BEAT = 0.5;
  const LIST = [['lungs', 10], ['culprit', 6], ['make', 13], ['sos', 14], ['list', 10], ['coach', 10], ['bored', 11], ['journey', 7], ['slip', 8], ['help', 9], ['ko', 7], ['heal', 6], ['close', 8.6]];
  const at = {}; let b = 0; LIST.forEach(([id, n]) => { at[id] = [b, b + n]; b += n; });
  window.TL = { beat: BEAT, beats: b, dur: b * BEAT, ids: LIST.map((x) => x[0]), at: (id, n = 0) => (at[id][0] + n) * BEAT, end: (id) => at[id][1] * BEAT, startBeat: (id) => at[id][0] };
  window.MARKS = {};
  window.MARK = (name, t, what) => { (MARKS[name] = MARKS[name] || []).push(Object.assign({ t }, what || {})); return t; };
})();
