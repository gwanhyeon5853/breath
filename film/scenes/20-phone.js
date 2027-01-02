/* BREATH film — the real app: its breathing circle after the SOS button, then its checklist and its check-in in front of the phone.
 *
 *   'sos', from beat 3.9    the app's breathing circle alone, breathing out: it gets smaller in the app's own time and counts 6, 5, 4
 *   'today'                 the page's 3D phone with the real home page; the real checklist as one card before it, two things are ticked;
 *                           then the same card becomes the first question of the daily check-in, and one answer is chosen
 * The pictures are the app's own elements (film/shots/card_… and p_…, tools/shots.py), never drawn again by hand.
 * The seconds the sound follows are in PHONE.cues.
 */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, { E, P, lerp, el, css } = L, at = TL.at;
  const SOS_OUT = at('sos', 3.9), TODAY = at('today'), END = TL.end('today');
  const T = { card: [TODAY + 0.36, at('today', 1.1) + 0.06], ticks: [at('today', 1.5), at('today', 2.25)], turn: [at('today', 3), at('today', 3.6)], answer: at('today', 4.75), leave: [END - 0.25, END + 0.08] };
  const CIRCLE = [SOS_OUT + 0.1, TL.end('sos')];
  window.PHONE = { cues: { ticks: T.ticks, answers: [T.answer], circle: CIRCLE } };

  /* ---------- what stands behind: nothing while the circle breathes (scenes/10-pages.js), then the phone ---------- */
  WORLD.page({
    actor: 'app', from: TODAY, slot: { x: 540, y: 660, w: 960, h: 862 }, turn: [0.08, -0.1, 0.005],
    screen: [[0, 'list0'], [T.ticks[0], 'list1'], [T.ticks[1], 'list2'], [T.turn[0], 'ask0'], [T.answer, 'ask1']],
  });

  /* ---------- the breathing circle ---------- *
   * css/app.css .bcircle on a phone 390 points wide: 208 points across, two soft halos 18 and 42 points wide, the word 22 points, the seconds 34.
   * js/pages/sos.js: breathing out takes 6 s, from full size down to 0.55, ease-in-out; the seconds roll down one by one (js/odometer.js).
   * The letters are a fifth larger than in the app, so that the word can be read on a small screen. */
  const D = 560, AT = { x: 540, y: 655 }, k = D / 207.94, KT = k * 1.22, BREATH_OUT = SOS_OUT - 0.44, SECS = 6;
  const INOUT = E.bezier(0.42, 0, 0.58, 1), ROLL = E.bezier(0.22, 0.8, 0.2, 1), px = (v) => v.toFixed(2) + 'px';
  F.scene({
    id: 'circle', start: CIRCLE[0], end: CIRCLE[1], pre: 0.05, post: 0.05, z: 12,
    build(e) {
      const ball = (this.ball = el('div', 'abs', e)), says = (this.says = el('div', 'full', ball)), word = el('div', 'abs', says), cell = el('div', 'abs', says), glow = (a) => `rgba(54, 217, 198, ${a})`;
      css(ball, { left: AT.x - D / 2 + 'px', top: AT.y - D / 2 + 'px', width: D + 'px', height: D + 'px', borderRadius: '50%', color: '#04303D', background: 'radial-gradient(circle at 35% 30%, #E8FBF8, #5EDFD1 55%, #14A195)',
        boxShadow: `0 0 0 ${px(18 * k)} ${glow(0.14)}, 0 0 0 ${px(42 * k)} ${glow(0.08)}, 0 ${px(30 * k)} ${px(80 * k)} ${px(-20 * k)} ${glow(0.5)}` });
      word.textContent = F.tr('내쉬세요', 'Breathe out');
      css(word, { left: 0, right: 0, textAlign: 'center', whiteSpace: 'nowrap', fontSize: px(22 * KT), fontWeight: 650, letterSpacing: '-0.02em', lineHeight: 1, top: px(D / 2 - 32.2 * KT) });
      /* one digit wide window, soft at its upper and lower edge, with the numbers 0 to 9 on a strip behind it */
      const MASK = 'linear-gradient(transparent, #000 15%, #000 85%, transparent)';
      css(cell, { left: 0, right: 0, top: px(D / 2 - 0.8 * KT), height: '1.18em', overflow: 'hidden', fontSize: px(34 * KT), fontWeight: 650, lineHeight: '1.18em', textAlign: 'center', opacity: 0.75, fontVariantNumeric: 'tabular-nums', webkitMaskImage: MASK, maskImage: MASK });
      this.strip = el('div', '', cell); for (let n = 0; n < 10; n++) { const d = el('div', '', this.strip); d.textContent = String(n); d.style.height = '1.18em'; }
    },
    frame(lt, t) {
      const s = t - BREATH_OUT, size = lerp(1, 0.55, INOUT(s / SECS)), sec = Math.floor(s), r = sec > 0 ? (s - sec) / 0.43 : 1;       // r: how far the newest number has rolled in
      const n = SECS - sec + (1 - ROLL(r)), dim = r < 1 ? (r < 0.28 ? r / 0.28 : (1 - r) / 0.72) : 0;
      css(this.strip, { transform: `translateY(${(-n * 1.18).toFixed(4)}em)`, filter: dim > 0.02 ? `blur(${(1.04 * KT * dim).toFixed(2)}px)` : 'none' });
      /* the ball first, over the last of the SOS picture, then its words; going, the words first. So words never lie over other words */
      const come = P(t, CIRCLE[0], CIRCLE[0] + 0.22, 'inOutSine'), grow = P(t, CIRCLE[0], SOS_OUT + 0.5, 'inOutSine'), go = P(t, CIRCLE[1] - 0.26, CIRCLE[1] + 0.02, 'inOutSine');
      css(this.ball, { transform: `scale(${(size * (0.92 + 0.08 * grow - 0.04 * go)).toFixed(5)})`, opacity: (come * (1 - go)).toFixed(3) });
      css(this.says, { opacity: (P(t, CIRCLE[0] + 0.16, CIRCLE[0] + 0.36, 'inOutSine') * (1 - P(t, CIRCLE[1] - 0.3, CIRCLE[1] - 0.15, 'inOutSine'))).toFixed(3) });
    },
  });

  /* ---------- the card ---------- *
   * One white card, 860 wide. The checklist stands in it; then the card becomes as low as the check-in's first question while its words change, so nothing
   * flies and nothing jumps. MID: its middle; the second a little higher, over the same question on the phone.
   * What changes with a tick changes by itself: the box fills, the count gives way to the next one, the bar grows (each a piece cut out of the app's own
   * pictures, pixels on the card; the places are the same in both languages but for a few pixels of height). */
  const W = 860, MID = [655, 610], SHADOW = '0 2px 6px rgba(16, 40, 50, .05), 0 34px 80px -26px rgba(16, 40, 50, .34)', WHITE = '#FBFCFE';
  const EN = F.lang === 'en', src = (n) => `shots/card_${n}_light${EN ? '_en' : ''}.jpg`;
  const BAR = { x: 48.1, y: EN ? 135.1 : 140.7, w: 763.8, h: 22.7, end: [48.1, 178.2, 299.9] }, COUNT = { x: 540, y: 52, w: 290, h: 64 }, SPARE = 26;       // end: how far the bar is filled with 0, 1 and 2 done; SPARE: empty white under the last row, left out
  const pic = (host, n, x = 0, y = 0) => { const im = el('img', 'abs', host, { left: -x + 'px', top: -y + 'px', width: W + 'px', height: 'auto', maxWidth: 'none' }); im.src = src(n); return im; };
  const cut = (host, r, o) => el('div', 'abs', host, Object.assign({ left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', overflow: 'hidden' }, o));
  F.scene({
    id: 'today-card', start: T.card[0], end: T.leave[1] + 0.02, pre: 0.02, post: 0.02, z: 12,
    build(e) {
      this.box = el('div', 'abs', e, { left: (F.W - W) / 2 + 'px', width: W + 'px', borderRadius: '20px', overflow: 'hidden', background: WHITE, boxShadow: SHADOW });
      const list = (this.list = el('div', 'full', this.box)), ask = (this.ask = el('div', 'full', this.box));
      this.lists = ['list0', 'list1', 'list2'].map((n) => pic(list, n)); this.lists.slice(1).forEach((im) => css(im, { clipPath: 'inset(190px 0 0 0)' }));      // only their rows: the head has its own pieces
      const count = cut(list, COUNT, { background: WHITE }), bar = cut(list, BAR, { borderRadius: BAR.h / 2 + 'px' });
      this.counts = ['list0', 'list1', 'list2'].map((n) => pic(count, n, COUNT.x, COUNT.y));
      pic(bar, 'list0', BAR.x, BAR.y); this.fill = cut(bar, { x: 0, y: 0, w: BAR.end[2] - BAR.x, h: BAR.h }); pic(this.fill, 'list2', BAR.x, BAR.y);
      this.asks = ['ask0', 'ask1'].map((n) => pic(ask, n));
    },
    layout() { const h = (im) => W * im.naturalHeight / im.naturalWidth; this.h = [h(this.lists[0]) - SPARE, h(this.asks[0])]; },
    frame(lt, t) {
      const o = (d, v) => css(d, { opacity: v.toFixed(3) }), soft = (a, b) => P(t, a, b, 'inOutSine'), [t1, t2] = T.ticks;
      o(this.lists[1], soft(t1 - 0.02, t1 + 0.18)); o(this.lists[2], soft(t2 - 0.02, t2 + 0.18)); o(this.asks[1], soft(T.answer - 0.02, T.answer + 0.18));
      const off = (x) => 1 - soft(x - 0.02, x + 0.09), on = (x) => soft(x + 0.07, x + 0.2);                                                  // one count is gone before the next one comes
      o(this.counts[0], off(t1)); o(this.counts[1], on(t1) * off(t2)); o(this.counts[2], on(t2));
      const end = lerp(lerp(BAR.end[0], BAR.end[1], soft(t1, t1 + 0.4)), BAR.end[2], soft(t2, t2 + 0.4));
      css(this.fill, { transform: `translateX(${(end - BAR.end[2]).toFixed(2)}px)` });

      /* the white comes first and hides the small words of the phone, then the card's own words; the checklist's words are gone before the question comes */
      const low = soft(T.turn[0] + 0.08, T.turn[1] + 0.06), h = lerp(this.h[0], this.h[1], low), mid = lerp(MID[0], MID[1], low);
      o(this.list, soft(T.card[0] + 0.13, T.card[0] + 0.33) * (1 - soft(T.turn[0], T.turn[0] + 0.17))); o(this.ask, soft(T.turn[0] + 0.12, T.turn[1]));
      const come = soft(T.card[0], T.card[0] + 0.2), grow = soft(...T.card), go = soft(...T.leave);
      css(this.box, { top: (mid - h / 2).toFixed(2) + 'px', height: h.toFixed(2) + 'px', opacity: (come * (1 - go)).toFixed(3), transform: `scale(${(lerp(0.94, 1, grow) - 0.03 * go).toFixed(5)})` });
    },
  });
})();
