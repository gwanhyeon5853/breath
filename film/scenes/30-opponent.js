/* BREATH film — My Vape: the vape as the opponent.
 *
 * From the page's first frame it stands there to be beaten: over it one card with the days without a vape and its HP, under it one card with the day's
 * checklist. First its look changes in the order of the line below (type, flavour, colours, pattern), by plain dissolves. Its face is one and the same all
 * the while and only the body round it changes, so it stays one somebody, not a row of goods. Then the checklist is done three times;
 * each time it takes one calm hit, cracks a little more, the days go on and the HP falls. At last it comes apart and the pieces lie still.
 * No fruit, no bottle, no vapour, nobody vapes, and it never turns or poses: it is an opponent, not something in a shop.
 * The words are a page like every other (scenes/10-pages.js). Everything here is worked out from the film's time alone, so any frame can be drawn first.
 */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, P = window.PARTS, { E, clamp, lerp, el, css } = L;
  const A0 = TL.at('vape'), LEN = TL.end('vape') - A0, b = (n) => n * TL.beat;
  const style = document.createElement('style');
  style.textContent = `
  .op-3d { position: absolute; left: 0; top: 200px; width: 1080px; height: 900px; isolation: isolate; }
  .op-v { position: absolute; inset: 0; mix-blend-mode: plus-lighter; }
  .op-card { position: absolute; border-radius: 20px; background: #fff; box-shadow: 0 18px 44px -18px rgba(16, 40, 30, .22); color: #101614; }
  .op-top { left: 200px; top: 250px; width: 680px; height: 132px; }
  .op-days { position: absolute; left: 36px; right: 36px; top: 13px; height: 62px; display: flex; align-items: center; justify-content: space-between; white-space: nowrap; }
  .op-l { font-size: 44px; font-weight: 680; letter-spacing: -0.03em; }
  .op-n { display: flex; font-size: 60px; line-height: 62px; font-weight: 800; letter-spacing: -0.03em; color: #0B7A4B; font-variant-numeric: tabular-nums; }
  .op-t { position: relative; width: 0.62em; height: 62px; overflow: hidden; -webkit-mask-image: linear-gradient(transparent, #000 14%, #000 86%, transparent); } .op-t i { position: absolute; right: 0; top: 0; font-style: normal; }
  .op-life { position: absolute; left: 36px; right: 36px; top: 86px; height: 28px; display: flex; align-items: center; gap: 16px; font-size: 36px; line-height: 28px; font-weight: 760; color: #656D67; }
  .op-bar { flex: 1; height: 24px; border-radius: 12px; background: #F4E6E1; overflow: hidden; } .op-bar i { display: block; height: 100%; border-radius: 12px; background: #F0836A; }
  .op-list { left: 540px; top: 990px; height: 94px; display: flex; align-items: center; gap: 22px; padding: 0 38px 0 28px; white-space: nowrap; font-size: 42px; font-weight: 680; letter-spacing: -0.03em; }
  .op-box { position: relative; width: 54px; height: 54px; border-radius: 15px; border: 4px solid #C3CCC6; } .op-box svg { position: absolute; left: -4px; top: -4px; width: 54px; height: 54px; }
  `;
  document.head.appendChild(style);

  /* ---------- its looks ---------- *
   * grey, with an empty tank, until the flavour fills it; at last the owner's Puff (film/parts.js). stage: which of the app's faces. From confident to
   * worried is enough: it is a cheeky opponent, not somebody in pain, so no tears, no plaster and no dizzy eyes. */
  const GREY = { color: '#B7C0C2', color2: '', accent: '#838D8A', pattern: 'none', flavor: 'other', mask: 'boxmod', dmg: 0, hp: 1, stage: 0, drops: false, bandage: false, bottle: false, anim: false, seed: 7, tank: 0 };
  const G = (design) => Object.assign({}, GREY, { design, mask: /pen/.test(design) ? 'dpen' : 'boxmod' });      // mask: whose face it wears (the slim ones have larger eyes, close together)
  /* where its eyes are on each type and half the distance between them (in the app's flat drawing). The types come from slim to broad and the eyes stay on one line */
  const FACE = { dpen: [136, 17.4], pen: [229, 15], tube: [229, 21.6], pod: [229, 24.4], podmod: [231, 24.4], dbox: [229, 26], boxmod: [245, 27.4] };
  const PUFF = Object.assign({}, GREY, P.HERO, { tank: 1 });
  const DUR = 0.2, SNAP = 0.13;                                            // a dissolve; the one of a hit is shorter, a crack is there at once
  const TICKS = [4.5, 6, 7.5].map(b), HITS = TICKS.map((t) => t + 0.34), BREAK = b(9.5), REST = BREAK + 1.25;
  /* what each hit adds: lines from the edges inwards, across and down the body (0‥1); they stay clear of the face, so it can be read to the end */
  const CRACKS = [
    [[[1, 0.35], [0.91, 0.32], [0.84, 0.39], [0.76, 0.35]], [[0.84, 0.39], [0.86, 0.48]], [[0, 0.25], [0.07, 0.29], [0.13, 0.23], [0.2, 0.27]]],
    [[[0.6, 0], [0.57, 0.11], [0.64, 0.2], [0.59, 0.31], [0.66, 0.38], [0.76, 0.35]], [[0, 0.63], [0.07, 0.6], [0.11, 0.68], [0.07, 0.77]], [[0.88, 1], [0.86, 0.93], [0.92, 0.87], [0.87, 0.79], [0.93, 0.72]]],
    [[[0.66, 0.38], [0.55, 0.35], [0.46, 0.4], [0.35, 0.34], [0.22, 0.38], [0.2, 0.27]], [[0.22, 0.38], [0.11, 0.43], [0.07, 0.6]], [[0.35, 0.34], [0.33, 0.2], [0.39, 0.09], [0.36, 0]], [[0.18, 1], [0.21, 0.93], [0.14, 0.87], [0.07, 0.77]], [[1, 0.56], [0.94, 0.58], [0.93, 0.72]]],
  ];
  const LOOKS = [
    { at: -9, look: G('dpen') }, { at: b(0.5), dur: 0.3, look: G('pen') }, { at: b(1), look: G('tube') }, { at: b(1.5), look: G('pod') }, { at: b(2), look: G('podmod') }, { at: b(2.5), look: G('dbox') },
    { at: b(3), look: Object.assign(G('boxmod'), { tank: 1, flavor: PUFF.flavor }) },
    { at: b(3.5), look: Object.assign({}, PUFF, { pattern: 'stripes', accent: '#FFF1F8' }) },
    { at: b(4), look: PUFF },
    { at: HITS[0], dur: SNAP, look: Object.assign({}, PUFF, { stage: 1, hp: 0.67, cracks: CRACKS[0] }) },
    { at: HITS[1], dur: SNAP, look: Object.assign({}, PUFF, { stage: 2, hp: 0.33, cracks: CRACKS[0].concat(CRACKS[1]) }) },
    { at: HITS[2], dur: SNAP, look: Object.assign({}, PUFF, { stage: 3, hp: 0, cracks: CRACKS.flat() }) },
  ];
  const HP = [1, 2 / 3, 1 / 3, 0];

  /* one hit: it leans away and comes back to stand, without swinging (LEAN: how far, in degrees, to the left and to the right in turn) */
  const lean = (t) => (t <= 0 ? 0 : t < 0.16 ? E.inOutSine(t / 0.16) : 1 - E.inOutSine((t - 0.16) / 0.62));
  const LEAN = [4.2, -5, 6];

  const S = {};
  F.scene({
    id: 'opponent', start: A0, end: A0 + LEN, pre: 0.5, post: 0.5, z: 12, uses3d: true,
    build(e) {
      S.w = el('div', 'full', e); S.box = el('div', 'op-3d', S.w); S.h = [0, 1].map(() => el('div', 'op-v', S.box));
      const c = el('div', 'op-card op-top', S.w), d = el('div', 'op-days', c), l = el('div', 'op-life', c);
      el('span', 'op-l', d).textContent = F.tr('전자담배 없는 날', 'Vape-free days');
      const n = el('span', 'op-n', d), t = el('span', 'op-t', n); S.tens = ['1', '2', '3'].map((x) => { const i = el('i', '', t); i.textContent = x; return i; }); el('span', '', n).textContent = F.tr('0일', '0');
      el('span', '', l).textContent = 'HP'; S.fill = el('i', '', el('div', 'op-bar', l));
      const q = (S.list = el('div', 'op-card op-list', S.w)), x = el('span', 'op-box', q); el('span', '', q).textContent = F.tr('오늘의 체크리스트', 'Today’s checklist');
      x.innerHTML = '<svg viewBox="0 0 54 54"><rect width="54" height="54" rx="15" fill="#19B374"/><path d="M15.5 28l8 8 15.5-17" fill="none" stroke="#fff" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1"/></svg>';
      S.sq = x.querySelector('rect'); S.ok = x.querySelector('path');
    },
    async enter() {
      await BREATH.vape3d.load(); P.noVapour(); S.now = [null, null];
      S.v = await Promise.all(S.h.map((host) => BREATH.vape3d.mount({ host, opts: LOOKS[0].look, studio: true, className: 'v3d', tint: '#FFFFFF', calm: true, isAlive: () => true, film: { pose: { hide: true }, plain: true, dpr: 2 } })));
    },
    exit() { (S.v || []).forEach((v) => v && v.destroy()); S.v = null; },
    frame(lt) {
      /* it comes as the pieces of the page before have shrunk away, and goes as the next page's arrive */
      const show = E.inOutSine((lt + 0.19) / 0.22) * (1 - E.inOutSine((lt - LEN + 0.25) / 0.33)); css(S.w, { opacity: show.toFixed(3) });

      /* the character: the look of now over the look before, as one exact cross-fade (the two pictures add up) */
      let i = 0; while (i < LOOKS.length - 1 && lt >= LOOKS[i + 1].at) i++;
      const f = i ? E.inOutSine((lt - LOOKS[i].at) / (LOOKS[i].dur || DUR)) : 1;
      const k = HITS.filter((t) => lt >= t).length, hp = k ? lerp(HP[k - 1], HP[k], E.inOutSine((lt - HITS[k - 1]) / 0.55)) : 1;
      let roll = 0; HITS.forEach((t, n) => { roll += LEAN[n] * lean(lt - t); });
      const stand = Math.min(lt, BREAK), D = Math.PI / 180, pose = { px: 201, floor: 755, yaw: (-7 + 3.5 * Math.sin(stand * 0.55)) * D, roll: roll * D, pitch: -Math.abs(roll) * 0.45 * D, brk: lt - BREAK };
      const g = FACE[LOOKS[i].look.design], g0 = i ? FACE[LOOKS[i - 1].look.design] : g;
      pose.face = { y: lerp(g0[0], g[0], f), w: lerp(g0[1], g[1], f), o: 1 - E.inOutSine((lt - BREAK + 0.14) / 0.16) };      // the same place in both pictures
      if (S.v) [i, i - 1].forEach((n) => {
        const s = ((n % 2) + 2) % 2, v = S.v[s], a = n === i ? f : 1 - f, on = n >= 0 && a > 0; if (!v) return;
        css(S.h[s], { opacity: on ? a.toFixed(4) : '0' }); if (!on) { v.fx({ pose: { hide: true } }); return; }
        if (S.now[s] !== n) { S.now[s] = n; F.wait(v.update(LOOKS[n].look)); }
        v.fx({ pose: Object.assign({}, pose, { level: LOOKS[n].look.tank * hp }) });
      });

      /* the days: the nought stays, the tens roll in once per hit */
      S.tens.forEach((d, n) => { const a = E.inOut3((lt - HITS[n]) / 0.5), o = n < 2 ? E.inOut3((lt - HITS[n + 1]) / 0.5) : 0; css(d, { transform: `translateY(${((1 - a - o) * 52).toFixed(2)}px)`, visibility: a > 0 && o < 1 ? 'visible' : 'hidden' }); });
      css(S.fill, { width: (hp * 100).toFixed(2) + '%' });

      /* the checklist: ticked on the beat, empty again before the next day; the last one stays ticked */
      let c = 0, w = 0; TICKS.forEach((t, n) => { const u = n < 2 ? 1 - E.inOutSine((lt - t - 0.54) / 0.2) : 1; if (lt >= t) { c = E.out3((lt - t) / 0.16) * u; w = E.inOut3((lt - t - 0.04) / 0.24); } });
      css(S.sq, { opacity: c.toFixed(3) }); css(S.ok, { strokeDashoffset: (1 - w).toFixed(3), opacity: c.toFixed(3) });
      css(S.list, { transform: 'translateX(-50%)' });
    },
  });
  window.OPPONENT = { changes: LOOKS.slice(1, 9).map((x) => A0 + x.at), ticks: TICKS.map((t) => A0 + t), hits: HITS.map((t) => A0 + t), break: A0 + BREAK, rest: A0 + REST };
})();
