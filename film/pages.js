/* BREATH film — the film's pages: one heading, one short line under it, one picture above (film/world.js), like the introduction page on a phone.
 *
 *   PAGE({ id, from, to, head: [ko, en], line: [ko, en], tint, dark, instant, stay })
 *     from / to   film seconds: the words come in within a quarter of a second and leave in the last sixth, so there is time to read them
 *     head, line  the words; '\n' breaks a line
 *     instant     on from the very first frame; stay: on to the very last
 *     tint        the colour of the soft light at the top of the paper, as on the page
 *     dark        white words on the page's dark green
 * Everything keeps inside y 250 to 1500: an Instagram Story covers the top 250 and the bottom 340 with its own bars, and y 1500 to 1580 stays free for a link sticker.
 */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, { el, css, clamp, lerp, P } = L;
  const INK = '#101614', INK2 = '#4A544E', PAPER = '#F3F5F3', NIGHT = '#0D1714';
  const pages = (window.PAGES = []);
  const HEAD_Y = 1120, LINE_GAP = 28;

  window.PAGE = (o) => {
    const pg = Object.assign({ tint: '#CFEFDD', size: 86, y: HEAD_Y, inAt: 0.03 }, o);
    pages.push(pg);
    return pg;
  };

  /* the paper: one layer under everything, its light turning slowly from page to page */
  let paper, night, glow;
  F.scene({
    id: 'paper', start: 0, end: 999, z: 1, always: true,
    build(e) { e.style.background = PAPER; glow = el('div', 'full', e); night = el('div', 'full', e, { background: NIGHT, opacity: 0 }); },
    frame(lt, t) {
      let i = 0; while (i < pages.length - 1 && t >= pages[i + 1].from) i++;
      const A = pages[i], B = pages[i + 1], f = B ? L.smooth(B.from - 0.55, B.from + 0.55, t) : 0, prev = i > 0 ? pages[i - 1] : null, g = prev ? L.smooth(A.from - 0.55, A.from + 0.55, t) : 1;
      const c = f > 0 ? L.mix(A.tint, B.tint, f) : prev ? L.mix(prev.tint, A.tint, g) : A.tint;
      const n = f > 0 ? lerp(A.dark ? 1 : 0, B.dark ? 1 : 0, f) : prev ? lerp(prev.dark ? 1 : 0, A.dark ? 1 : 0, g) : A.dark ? 1 : 0;
      css(glow, { background: `radial-gradient(1200px 1100px at 50% 4%, ${L.rgba(c, 0.62)}, ${L.rgba(c, 0)} 100%)` });
      css(night, { opacity: n.toFixed(3) });
    },
  });

  /* the 3D world, over the paper and under the words */
  let cvs;
  F.scene({
    id: 'world', start: 0, end: 999, z: 5, always: true,
    async build(e) { cvs = el('canvas', 'cv', e); await WORLD.init(cvs); },
    frame(lt, t) { WORLD.frame(t); },
  });

  /* the words */
  F.scene({
    id: 'words', start: 0, end: 999, z: 20, always: true,
    build(e) {
      for (const pg of pages) {
        if (!pg.head) continue;
        const box = (pg.box = el('div', 'pg', e)); box.style.top = pg.y + 'px'; box.style.color = pg.dark ? '#F3F8F5' : INK;
        pg.hl = F.tr(...pg.head).split('\n').filter(Boolean).map((s) => { const d = el('div', 'pg-h', box); d.style.fontSize = pg.size + 'px'; d.textContent = s; return d; });
        const ln = pg.line ? F.tr(...pg.line) : '';
        pg.ll = ln ? ln.split('\n').map((s, k) => { const d = el('div', 'pg-l', box); d.style.color = pg.dark ? '#B9CCC2' : INK2; if (!k) d.style.marginTop = LINE_GAP + 'px'; d.textContent = s; return d; }) : [];
        box.style.display = 'none';
      }
    },
    frame(lt, t) {
      for (const pg of pages) {
        if (!pg.box) continue;
        const on = t >= pg.from - 0.05 && t <= pg.to + 0.05; css(pg.box, { display: on ? 'block' : 'none' }); if (!on) continue;
        const out = pg.stay ? 0 : P(t, pg.to - 0.18, pg.to, 'inOutSine');
        const show = (d, at) => { const k = pg.instant ? 1 : P(t, pg.from + at, pg.from + at + 0.42, 'out3'); css(d, { opacity: (k * (1 - out)).toFixed(3), transform: `translate3d(0,${(14 * (1 - k)).toFixed(2)}px,0)` }); };
        pg.hl.forEach((d) => show(d, pg.inAt));
        pg.ll.forEach((d) => show(d, pg.inAt + 0.1));
      }
    },
  });
})();
