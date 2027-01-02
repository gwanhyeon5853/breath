/* BREATH film — the wordmark in the open middle of the ring: there on the very first frame, and again on the last page. It stays level while the ring turns. */
(function () {
  'use strict';
  const F = window.FILM, { el, css, P } = window.FL, at = TL.at, Y = 655, SIZE = 76;
  F.scene({
    id: 'mark', start: 0, end: 999, z: 12,
    build(e) {
      this.w = [['#101614', '#19B374'], ['#F3F8F5', '#56D19B']].map(([c, dot]) => {
        const d = el('div', 'mark', e, { position: 'absolute', left: '0', width: '1080px', top: Y - SIZE / 2 + 'px', textAlign: 'center', fontSize: SIZE + 'px', color: c, opacity: 0 });
        d.appendChild(document.createTextNode('BREATH')); el('span', '', d, { color: dot }).textContent = '.'; return d;
      });
    },
    frame(lt, t) {
      css(this.w[0], { opacity: (1 - P(t, at('what', 4.9), at('what', 5.45), 'inOutSine')).toFixed(3) });
      css(this.w[1], { opacity: P(t, at('try', 0.7), at('try', 1.5), 'inOutSine').toFixed(3) });
    },
  });
})();
