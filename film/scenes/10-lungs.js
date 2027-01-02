/* BREATH film — the lungs: the introduction page's own pair of pairs (film/page3d.js), healthy left of the divider, a vaper's right of it.
 *
 * At the start a finger drags the divider to the left until nothing healthy is left and the light goes out. After the fight it is dragged back to the right,
 * and the film ends where it began, in the light. The divider stops short of the end while the words say that the body only begins to adjust.
 * The words lie on both sides, dark on the light side and light on the dark side, and the divider cuts them too.
 */
(function () {
  'use strict';
  const F = window.FILM, L = window.FL, { E, clamp, lerp, K, el, css, mix } = L, tr = F.tr;
  const FOV = 28, CAMZ = 13, U = (2 * CAMZ * Math.tan((FOV / 2) * Math.PI / 180)) / F.H;       // U: world units in one film pixel
  const A = TL.at('lungs'), AE = TL.end('lungs'), B = TL.at('heal'), BE = TL.end('heal'), C = TL.at('close'), PAPER = '#F3F6F3', NIGHT = ['#15191C', '#07090B'];
  const SPLIT = [[0, 0.5], [0.45, 0.5], [0.95, 0.66, 'inOut3'], [1.2, 0.66], [2.55, -0.02, 'inOut3'], [B - 0.01, -0.02], [B + 0.25, -0.02], [B + 1.6, 0.62, 'inOut3'], [BE - 0.1, 0.84, 'inOutSine'], [C + 0.5, 1.02, 'inOut3']];
  /* where the lungs stand: [time, [x, y, size]] (size: how wide they are, film pixels) */
  const PLACE = [[0, [540, 1120, 900]], [2.6, [540, 1120, 930], 'inOutSine'], [AE - 0.5, [540, 1090, 1060], 'inOutSine'], [AE, [540, 1070, 1500], 'in3'], [B - 0.01, [540, 1150, 820]], [B + 1.6, [540, 1120, 900], 'out3'], [C - 0.1, [540, 1110, 920], 'inOutSine'], [C + 0.75, [540, 560, 470], 'inOut3'], [99, [540, 560, 470]]];
  /* the heart: slow, then quicker as it gets dark */
  const BEATS = [0.02, 1, 2, 2.75, 3.5, 4, 4.5].map((t, i) => MARK('heart', t, { k: i < 3 ? 0.8 : 1, dark: t > 2 }));
  MARK('drag', 1.2, { len: 1.35 }); MARK('blackout', AE - 0.5, { len: 0.5 }); MARK('dragback', B + 0.25, { len: 1.35 }); MARK('open', C);
  const pulse = (t) => { let v = 0; for (const b of BEATS) { const q = t - b; if (q >= 0) v += Math.exp(-q * 9) * 0.9 + (q > 0.17 ? Math.exp(-(q - 0.17) * 10) * 0.55 : 0); } return v; };

  let T, renderer, scene, camera, Q, words;
  const style = document.createElement('style');
  style.textContent = `
  .lu-t { position: absolute; left: 40px; right: 40px; text-align: center; white-space: nowrap; font-weight: 850; letter-spacing: -0.048em; line-height: 1; }
  .lu-div { position: absolute; top: 0; bottom: 0; left: -3px; width: 6px; background: #fff; box-shadow: 0 0 26px rgba(16, 22, 20, .28); }
  .lu-k { position: absolute; left: -62px; top: 1058px; width: 124px; height: 124px; border-radius: 44px; background: #fff; display: grid; place-items: center; box-shadow: 0 26px 60px -18px rgba(8, 16, 14, .6), 0 0 0 2px rgba(16, 22, 20, .07); } .lu-k svg { width: 62px; height: 62px; fill: none; stroke: #101614; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .lu-f { position: absolute; left: -56px; top: 1076px; width: 112px; height: 112px; border-radius: 50%; background: rgba(9, 34, 46, .38); border: 6px solid rgba(255, 255, 255, .95); box-shadow: 0 14px 34px rgba(4, 22, 32, .34); }
  `;
  document.head.appendChild(style);

  const LINES = [
    { a: -1, b: 2.5, at: [[330, 108, tr('전자담배,', 'Vaping.')], [452, 108, tr('그냥 수증기일까요?', 'Just water vapor?')]] },
    { a: 2.64, b: AE - 0.16, at: [[322, 84, tr('니코틴, 금속, 초미세 입자가', 'Nicotine, metals, tiny particles'), '#FF9C86'], [426, 84, tr('폐 깊숙이 들어갈 수 있어요', 'can go deep into your lungs'), '']] },
    { a: B + 0.3, b: C - 0.12, at: [[330, 96, tr('몸은 끊은 날부터', 'Your body starts adjusting')], [440, 96, tr('적응하기 시작해요', 'the day you stop')]] },
  ];
  F.scene({
    id: 'lungs', start: 0, end: F.DUR, z: 2, always: false,
    async build(e) {
      await PAGE3D.load(); T = window.THREE;
      this.dark = el('div', 'full', e); this.light = el('div', 'full', e, { background: `radial-gradient(ellipse 80% 52% at 50% 58%, #FFFFFF 0%, ${PAPER} 62%, #E6ECE7 100%)` });
      const cv = el('canvas', 'cv', e); renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.setClearColor(0, 0); renderer.outputColorSpace = T.SRGBColorSpace; renderer.setPixelRatio(1.5); renderer.setSize(F.W, F.H, false); css(cv, { width: '1080px', height: '1920px' });
      scene = new T.Scene(); scene.environment = new T.PMREMGenerator(renderer).fromScene(new T.RoomEnvironment(renderer), 0.04).texture; camera = new T.PerspectiveCamera(FOV, F.W / F.H, 0.1, 100); camera.position.set(0, 0, CAMZ);
      scene.add(new T.HemisphereLight(0xffffff, 0xe9dcc8, 0.55)); const key = new T.DirectionalLight(0xffffff, 1); key.position.set(3, 5, 6); scene.add(key); const rim = new T.DirectionalLight(0xBFF3DA, 0.7); rim.position.set(-5, 2.5, -4); scene.add(rim);
      Q = PAGE3D.lungs(T); scene.add(Q.stage);
      words = [0, 1].map((side) => { const w = el('div', 'full', e); return { w, side, l: LINES.map((ln) => { const g = el('div', 'full', w); return { g, e: ln.at.map(([y, size, s, c]) => { const d = el('div', 'lu-t', g); d.textContent = s; d.style.fontSize = size + 'px'; d.style.color = side ? c || '#FFFFFF' : '#101614'; return [d, y, size]; }) }; }) }; });
      this.veil = el('div', 'full', e, { background: '#000' });
      this.div = el('div', 'full', e, { width: '0px', right: 'auto' }); el('div', 'lu-div', this.div); el('div', 'lu-k', this.div).innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg>'; this.fin = el('div', 'lu-f', this.div);
    },
    layout() { words.forEach((w) => w.l.forEach((l) => l.e.forEach(([d, y, size]) => { const k = d.scrollWidth; if (k > 1000) d.style.fontSize = size * 1000 / k + 'px'; L.toBaseline(d, y); }))); },
    frame(lt, t) {
      const hid = t > AE + 0.02 && t < B - 0.02; css(this.el, { visibility: hid ? 'hidden' : 'visible' }); if (hid) return;
      const s = K(t, SPLIT), sx = Math.round(clamp(s, 0, 1) * F.W), pl = K(t, PLACE), pu = pulse(t) * (t < AE ? 1 : 0), night = t < AE ? L.smooth(2.4, AE - 0.2, t) : 0;
      /* the two worlds */
      css(this.dark, { background: `radial-gradient(ellipse 86% 58% at 50% 58%, ${mix(mix('#3B3033', '#3A1214', night), '#5A1716', clamp(pu * 0.5) * (t > 2 ? 1 : 0.35))} 0%, ${NIGHT[0]} 58%, ${NIGHT[1]} 100%)` }); css(this.light, { clipPath: `inset(0 ${F.W - sx}px 0 0)` });
      words.forEach((w) => {
        css(w.w, { clipPath: w.side ? `inset(0 0 0 ${sx}px)` : `inset(0 ${F.W - sx}px 0 0)` });
        w.l.forEach((l, i) => { const ln = LINES[i], on = t >= ln.a && t < ln.b + 0.15; css(l.g, { display: on ? '' : 'none' }); if (!on) return; l.e.forEach(([d], k) => { const u = (t - ln.a - k * 0.1) / 0.3; css(d, { opacity: (clamp(u * 2) * (1 - clamp((t - ln.b) / 0.14))).toFixed(3), transform: `translate3d(0,${((1 - E.outBack(u, 1.5)) * 36).toFixed(2)}px,0)` }); }); });
      });
      const shown = s > -0.01 && s < 1.01; css(this.div, { transform: `translateX(${(s * F.W).toFixed(2)}px)`, opacity: shown ? 1 : 0 });
      const f1 = clamp((t - 0.12) / 0.16) * (1 - clamp((t - 2.5) / 0.1)), f2 = clamp((t - B - 0.02) / 0.12) * (1 - clamp((t - BE + 0.1) / 0.14)), f = Math.max(f1, f2), off = t < 1.5 ? 1 - E.out3((t - 0.12) / 0.3) : 0;
      css(this.fin, { opacity: f.toFixed(3), transform: `translate(${(150 * off).toFixed(1)}px,${(230 * off).toFixed(1)}px) scale(${(1 - 0.22 * clamp((t < 3 ? t - 0.4 : t - B - 0.12) / 0.08)).toFixed(3)})` });
      css(this.veil, { opacity: (t < AE ? L.smooth(AE - 0.42, AE - 0.02, t) : t < B + 0.4 ? 1 - L.smooth(B + 0.06, B + 0.34, t) : 0).toFixed(3) });

      /* the lungs, as on the page: two renders, one on each side of the divider */
      const TAU = Math.PI * 2, ok = 0.5 - 0.5 * Math.cos(t * TAU / 4.4), sk = 0.5 - 0.5 * Math.cos(t * TAU / 2.3), fit = pl[2] * U / 4.1, k = fit * (1 + 0.03 * pu);
      Q.parts.forEach((pt) => Q.pose(pt, 1)); Q.healthy.lobes.forEach((g) => g.scale.set(1 + 0.05 * ok, 1 + 0.028 * ok, 1 + 0.05 * ok)); Q.sick.lobes.forEach((g) => g.scale.set(1 + 0.014 * sk, 1 + 0.008 * sk, 1 + 0.014 * sk));
      Q.stage.visible = true; Q.stage.rotation.set(0.05 + Math.sin(t * 0.5) * 0.02, Math.sin(t * 0.7) * 0.1, 0); Q.stage.position.set((pl[0] - F.W / 2) * U, (F.H / 2 - pl[1]) * U, 0); Q.stage.scale.setScalar(k); Q.shadow.material.uniforms.uOpacity.value = 0.16;
      renderer.setScissorTest(false); renderer.clear(); renderer.autoClear = false; renderer.setScissorTest(true);
      Q.healthy.g.visible = true; Q.sick.g.visible = false; Q.glow.material.uniforms.uColor.value.copy(Q.GLOW_OK); Q.glow.material.uniforms.uOpacity.value = 0.4; if (sx > 0) { renderer.setScissor(0, 0, sx, F.H); renderer.render(scene, camera); }
      Q.healthy.g.visible = false; Q.sick.g.visible = true; Q.glow.material.uniforms.uColor.value.copy(Q.GLOW_SICK); Q.glow.material.uniforms.uOpacity.value = 0; if (sx < F.W) { renderer.setScissor(sx, 0, F.W - sx, F.H); renderer.render(scene, camera); }
      renderer.setScissorTest(false);
    },
  });
})();
