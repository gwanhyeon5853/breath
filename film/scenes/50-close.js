/* BREATH film — the end: what it is, where it is, what it costs (nothing), where the records stay, and from what age. Calm, in the light. */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, { E, clamp, el, css } = L, tr = F.tr, C = TL.at('close');
  const style = document.createElement('style');
  style.textContent = `.cl { position: absolute; left: 50px; right: 50px; text-align: center; white-space: nowrap; line-height: 1; color: #101614; } .cl-m { font: 700 178px/1 'Space Grotesk', sans-serif; letter-spacing: -0.035em; } .cl-m span { color: #19B374; } .cl-l { font-weight: 720; letter-spacing: -0.035em; } .cl-s { font-weight: 560; letter-spacing: -0.025em; color: #56625C; } .cl-u { color: #0B7A4B; font: 700 66px/1 'Space Grotesk', sans-serif; letter-spacing: -0.02em; }`;
  document.head.appendChild(style);
  const ROWS = [
    { at: 0.5, y: 1010, c: 'cl-m', html: 'BREATH<span>.</span>' },
    { at: 0.85, y: 1116, c: 'cl-l', size: 60, s: tr('전자담배 끊기를 돕는 무료 웹사이트', 'A free website to help you quit vaping') },
    { at: 1.5, y: 1290, c: 'cl-u', url: 'gwanhyeon.kr/breath/about/' },
    { at: 2.0, y: 1408, c: 'cl-l', size: 54, s: tr('가입 없이 먼저 써 보세요', 'Try it first, no sign-up') },
    { at: 2.5, y: 1492, c: 'cl-s', size: 42, s: tr('기록은 내 기기에만 저장돼요. 만 14세 이상', 'Your records stay on your device. Ages 14+') },
  ];
  ROWS.forEach((r) => MARK('close', C + r.at, { i: ROWS.indexOf(r) }));
  F.scene({
    id: 'close', start: C, end: F.DUR, pre: 0, z: 50,
    build(e) { ROWS.forEach((r) => { r.e = el('div', 'cl ' + r.c, e); if (r.html) r.e.innerHTML = r.html; else if (r.url) r.e.textContent = r.url; else { r.e.textContent = r.s; r.e.style.fontSize = r.size + 'px'; } }); },
    layout() { ROWS.forEach((r) => { const w = r.e.scrollWidth; if (r.size && w > 980) r.e.style.fontSize = r.size * 980 / w + 'px'; L.toBaseline(r.e, r.y); }); },
    frame(lt) { ROWS.forEach((r) => { const u = (lt - r.at) / 0.34; css(r.e, { opacity: clamp(u * 2).toFixed(3), transform: `translate3d(0,${((1 - E.outBack(u, 1.3)) * 34).toFixed(2)}px,0)` }); }); },
  });
})();
