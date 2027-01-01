/* BREATH film — pieces of the app, rebuilt for the film at film size:
 *   P.vape(host, o)     the app's own 3D vape (js/vape3d.js studio), driven on the film's clock: looks, fruit, tricks, hits, a spin by "drag", the shatter
 *   P.orb(parent, o)    the SOS breathing circle (css/app.css .bcircle: the same gradient and the two soft halos)
 *   P.hp(parent, o)     the HP line of the home screen: HP, n / max, the coral bar
 *   P.days(parent, o)   a month of days as a grid of cells that fill one by one
 *   P.KO                the Korean flavour names the app writes on the bottle
 */
(function () {
  'use strict';
  const L = window.FL, F = window.FILM, { clamp, lerp } = L;
  const P = (window.PARTS = {});

  P.KO = { strawberry: '딸기', blueberry: '블루베리', 'blue-razz': '블루 라즈베리', raspberry: '라즈베리', blackberry: '블랙베리', cranberry: '크랜베리', berry: '베리', lemon: '레몬', lime: '라임', orange: '오렌지', grapefruit: '자몽', mandarin: '귤', yuzu: '유자', citrus: '시트러스',
    mango: '망고', pineapple: '파인애플', banana: '바나나', coconut: '코코넛', guava: '구아바', 'passion-fruit': '패션프루트', lychee: '리치', papaya: '파파야', 'dragon-fruit': '용과', kiwi: '키위', tropical: '트로피컬', apple: '사과', 'green-apple': '청사과', pear: '배', peach: '복숭아',
    apricot: '살구', plum: '자두', cherry: '체리', fig: '무화과', persimmon: '감', pomegranate: '석류', melon: '수박', cantaloupe: '칸탈로프 멜론', honeydew: '허니듀 멜론', 'korean-melon': '참외', grape: '포도', 'green-grape': '청포도', 'shine-muscat': '샤인머스캣',
    fruit: '믹스 과일', 'strawberry-banana': '딸기 바나나', 'mango-peach': '망고 복숭아', 'strawberry-kiwi': '딸기 키위', 'pineapple-coconut': '파인애플 코코넛', mint: '민트', menthol: '멘솔', tobacco: '담배 향', coffee: '커피', vanilla: '바닐라 / 디저트', cola: '콜라', other: '기타 / 잘 모르겠어요' };
  /* the character the film designs (S04–S08), fights, and breaks at the K.O. (S14); the home screens in film/shots/ show it too (tools/shots.py):
     a box mod whose glass tank is full of grape liquid, in the app's two-tone 'Pink Haze' (pink at the top, violet at the bottom), gold buttons */
  P.HERO = { name: 'Puff', design: 'boxmod', color: '#FFB3D9', color2: '#B779F2', accent: '#E3B13C', pattern: 'none', flavor: 'grape', ice: false };
  P.STAGES = ['자신만만', '조금 긴장', '걱정', '겁먹음', '어지러움', '부서지기 직전'];

  /* ---------- the 3D vape: no vapour in the film ---------- *
   * The film loads its own copy of the app's 3D vape (film/vape3d-film.js), which never makes vapour or sparks and keeps the floor ring and the
   * flash soft. As a second guard, every point cloud of that module (vapour and sparkles, made with a shader that has a uStar uniform) reports
   * itself as hidden to the renderer. FILM.sparks = true brings the sparkles back (the vapour never). The shock ring, the flash and the wobble stay. */
  P.noVapour = () => {
    const T = window.THREE; if (!T || !T.Points || T.Points.__film) return;
    /* three.js defines render() inside its constructor, so the wrap goes on the point clouds themselves: js/vape3d.js makes both with a
       shader that has a uStar uniform (1 = sparkles, 0 = vapour); such a cloud reports itself as hidden to the renderer */
    const Base = T.Points;
    class FilmPoints extends Base {
      constructor(g, m) {
        super(g, m);
        const star = m && m.uniforms && m.uniforms.uStar;
        if (star) Object.defineProperty(this, 'visible', { configurable: true, get: () => (star.value > 0.5 ? !!F.sparks : false), set() {} });
      }
    }
    FilmPoints.__film = true; T.Points = FilmPoints;
  };

  /* ---------- the 3D vape ---------- *
   * const v = P.vape(host, { tint, calm, film }); in enter(): await v.mount(look); in frame(): v.look(look) / v.fruit(id, ice) / v.hit() / v.spin(dx) / v.shatter()
   * a look is what the app's editor makes: { design, color, color2, accent, pattern, flavor, ice, name, dmg } (dmg 0‥1, how cracked it is)
   * film: options of film/vape3d-film.js ({ ring: 0.35, flash: 0.3, fruitPop: 0.2, level: 1, pop: true, tex: 6, dpr }); also v.trick(name), v.fruitScale(k), v.lockFit(on),
   * v.fx({ ring, flash, level, pop }) — level 0‥1: how full the tank is (of the level its HP gives); pop false: new looks swap in without the little pop — and v.state() */
  P.vape = (host, o = {}) => {
    let api = null, cur = null;
    const opts = (k) => {
      const A = BREATH.vapeArt, dmg = k.dmg || 0;
      return { design: k.design || 'podmod', color: k.color || '#7ED4B6', color2: k.color2 || '', accent: k.accent || '#FFFFFF', pattern: k.pattern || 'none', flavor: k.flavor || 'mint', ice: !!k.ice, bottle: false,
        flavorLabel: (P.KO[k.flavor || 'mint'] || '') + (k.ice ? ' 아이스' : ''), dmg, seed: k.seed || 7, anim: false, label: (k.name || 'Puff') + ' — ' + P.STAGES[A.stageOf ? A.stageOf(dmg) : 0] };
    };
    const same = (a, b) => a && b && JSON.stringify(a) === JSON.stringify(b);
    const V = {
      get api() { return api; },
      async mount(look) {
        cur = opts(look || {});
        await BREATH.vape3d.load(); P.noVapour();
        api = await BREATH.vape3d.mount({ host, opts: cur, studio: true, className: 'v3d', tint: o.tint || '#36D9C6', calm: !!o.calm, isAlive: () => true, film: o.film || {} });
        if (!api) console.error('[film] the 3D vape did not mount');
        return api;
      },
      /* a new look: the picture waits for the new faces to be drawn (real time, not film time) */
      look(look) { if (!api) return; const n = opts(look); if (same(n, cur)) return; cur = n; return F.wait(api.update(n)); },
      fruit(id, ice) { if (api) return F.wait(api.setFruit(id, !!ice)); },
      hit() { if (api) api.hit(); },
      tap() { if (api) api.tap(); },
      trick(name) { if (api) api.trick(name); },                 // 'spin' | 'flip' | 'hop' | 'intro' | 'hit'
      fruitScale(k) { if (api) api.fruitScale(k); },             // 1 = as it is, 0 = gone
      lockFit(on) { if (api) api.lockFit(on); },                 // keep the camera where it is while shapes and fruits change
      fx(p) { if (api) api.fx(p); },                             // { ring, flash }: how strong the floor ring and the key-light flash are
      state() { return api ? api.state() : null; },
      intro() { if (api) api.intro(); },
      cheer() { if (api && api.cheer) api.cheer(); },
      shatter() { if (api) return new Promise((r) => api.shatter(r)); },
      /* turn it by hand: a press in the middle, a move of dx px, a release (the app's own drag-to-spin, with its inertia) */
      spin(dx, dy = 0) {
        if (!api) return; const c = api.canvas, r = c.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        const ev = (type, px, py) => c.dispatchEvent(new PointerEvent(type, { clientX: px, clientY: py, pointerId: 7, button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true }));
        ev('pointerdown', x, y); ev('pointermove', x + dx * 0.5, y + dy * 0.5); ev('pointermove', x + dx, y + dy); ev('pointerup', x + dx, y + dy);
      },
      pause() { if (api) api.pause(); },
      resume() { if (api) api.resume(); },
      destroy() { if (api) { api.destroy(); api = null; } },
    };
    return V;
  };

  /* ---------- the SOS breathing circle ---------- *
   * orb(parent, { size }) → { el, word, num, set({ x, y, s, halo, o }) } — size is the circle's diameter at s = 1; halo 0‥1 fades the two rings */
  P.orb = (parent, o = {}) => {
    const size = o.size || 420;
    const el = L.el('div', 'orb', parent), ball = L.el('div', 'orb-b', el), word = L.el('span', 'orb-w', ball), num = L.el('small', 'orb-n num', ball);
    L.css(el, { width: size + 'px', height: size + 'px', marginLeft: -size / 2 + 'px', marginTop: -size / 2 + 'px', fontSize: size / 5.6 + 'px' });
    return {
      el, ball, word, num, size,
      set(p) {
        L.css(el, { transform: `translate3d(${(p.x ?? 540).toFixed(2)}px,${(p.y ?? 960).toFixed(2)}px,0) scale(${(p.s ?? 1).toFixed(4)})`, opacity: clamp(p.o ?? 1).toFixed(3), '--halo': clamp(p.halo ?? 1).toFixed(3) });
      },
    };
  };

  /* ---------- the HP line ---------- *
   * hp(parent, { w, max }) → { el, set(hp) } — "HP" and "n / max" above a coral bar, like the home screen (the number rolls) */
  P.hp = (parent, o = {}) => {
    const el = L.el('div', 'hp', parent), top = L.el('div', 'hp-top', el);
    L.el('span', 'hp-l', top).textContent = 'HP';
    const nb = L.el('b', 'hp-n num', top), n = L.odo(L.el('span', '', nb), { digits: 3, blur: 2 }); L.el('span', 'hp-max', nb).textContent = ' / ' + (o.max || 300);
    const bar = L.el('div', 'hp-bar', el), fill = L.el('i', '', bar);
    if (o.w) el.style.width = o.w + 'px';
    return { el, set(v) { n.set(Math.max(0, v)); L.css(fill, { width: clamp(v / (o.max || 300)) * 100 + '%' }); } };
  };

  /* ---------- the HP card (S08, S13, S14: one look everywhere) ---------- *
   * hpCard(parent) → { el, layout(), set({ d, hp, day }) } — the home screen's countdown and HP as one card: x 110–950, y 1420–1590, radius 28,
   * D-count in turquoise on the left (D- and a rolling number), "HP" and "n / 300" on the right, the coral bar below (760 × 24 at y 1530).
   * d: days left (30‥1, fractional values roll), hp: 0‥300 (fractional values roll), day: 0‥1 turns "D-1" into "D-DAY" (D- stays, the number
   * blurs out, DAY comes in). Move the whole card with el.style.transform / opacity. Call layout() once after the fonts are in (a scene's layout()). */
  P.hpCard = (parent) => {
    const el = L.el('div', 'hpc', parent);
    const left = L.el('div', 'hpc-d', el); L.el('span', 'hpc-dd', left).textContent = 'D-';
    const dn = L.el('span', 'hpc-dn', left), dodo = L.odo(dn, { digits: 2, blur: 2 }), dday = L.el('span', 'hpc-day', left); dday.textContent = 'DAY';
    const right = L.el('div', 'hpc-r', el); L.el('span', 'hpc-l', right).textContent = 'HP';
    const nb = L.el('span', 'hpc-n', right), hodo = L.odo(L.el('span', '', nb), { digits: 3, blur: 2 }); L.el('span', 'hpc-max', nb).textContent = ' / 300';
    const bar = L.el('div', 'hpc-bar', el), fill = L.el('i', '', bar);
    return {
      el,
      layout() { L.toBaseline(left, 80); L.toBaseline(right, 80); },
      set(p) {
        const day = clamp(p.day || 0);
        dodo.set(Math.max(0, p.d ?? 30)); hodo.set(Math.max(0, p.hp ?? 300));
        L.css(dn, { opacity: (1 - day).toFixed(3), filter: day > 0.01 ? `blur(${(day * 10).toFixed(2)}px)` : 'none', maxWidth: ((1 - L.E.inOut3(day)) * 2).toFixed(3) + 'em' });
        L.css(dday, { opacity: day.toFixed(3), filter: day < 0.99 ? `blur(${((1 - day) * 10).toFixed(2)}px)` : 'none', maxWidth: (L.E.inOut3(day) * 3).toFixed(3) + 'em' });
        L.css(fill, { width: (clamp((p.hp ?? 300) / 300) * 100).toFixed(3) + '%' });
      },
    };
  };

  /* ---------- a month of days ---------- *
   * days(parent, { cols, n, cell, gap }) → { el, cells, set(k) } — k days filled (fractional: the next one is filling) */
  P.days = (parent, o = {}) => {
    const cols = o.cols || 6, n = o.n || 30, cell = o.cell || 120, gap = o.gap || 18;
    const el = L.el('div', 'days', parent); L.css(el, { width: cols * cell + (cols - 1) * gap + 'px', gridTemplateColumns: `repeat(${cols}, ${cell}px)`, gap: gap + 'px' });
    const cells = Array.from({ length: n }, (_, i) => { const c = L.el('div', 'day', el); L.css(c, { height: cell + 'px' }); const f = L.el('i', 'day-f', c); const t = L.el('span', 'day-t num', c); t.textContent = String(i + 1); return { c, f, t }; });
    return {
      el, cells,
      set(k) {
        cells.forEach((x, i) => {
          const f = clamp(k - i), e = L.E.outBack(f, 2.2);
          L.css(x.f, { transform: `scale(${(0.2 + 0.8 * e).toFixed(4)})`, opacity: (f > 0 ? Math.min(1, f * 3) : 0).toFixed(3) });
          L.css(x.t, { color: f > 0.5 ? '#04303D' : 'rgba(240,248,250,0.55)' });
        });
      },
    };
  };
})();
