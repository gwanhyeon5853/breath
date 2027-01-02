/* BREATH film — the film's time, in one place. Pictures, words and music all read it, so they change together.
 *
 * One beat is 2/3 s (90 a minute, a slow waltz); the film is 87 beats = 58.0 s, short enough for one Instagram Story (60 s).
 *   TL.at('sos')        when a page starts, in seconds        TL.end('sos')   when it ends
 *   TL.at('sos', 2.5)   two and a half beats into it          TL.beat         the length of a beat
 */
(function () {
  'use strict';
  const BEAT = 2 / 3;
  const LIST = [['what', 6], ['sos', 7], ['today', 6], ['coach', 7], ['journey', 6], ['read', 8], ['vape', 12], ['slip', 6], ['help', 8], ['kept', 6], ['start', 6], ['try', 9]];
  const at = {}; let b = 0; LIST.forEach(([id, n]) => { at[id] = [b, b + n]; b += n; });
  window.TL = { beat: BEAT, beats: b, dur: b * BEAT, ids: LIST.map((x) => x[0]), at: (id, n = 0) => (at[id][0] + n) * BEAT, end: (id) => at[id][1] * BEAT, startBeat: (id) => at[id][0] };
})();
