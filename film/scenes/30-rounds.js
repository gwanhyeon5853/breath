/* BREATH film — the fight, round by round.
 *
 * Every round goes the same way, so it is understood at once: the opponent says what an urge says (its turn: dark, large), then the app's answer comes up
 * from below (my turn: what the feature is called, how it helps, and the real app being used), and when it has worked the opponent takes a hit:
 * days go by, its HP falls. The hit comes from the window itself, which jolts upwards under its feet.
 *
 * The numbers keep to the app's rules (js/vape.js): HP = 10 for every day of the goal; a day without vaping takes 7, a tick of the checklist 1, at most
 * 3 a day; starting again after a slip gives back only what the days had taken. HP is a score in a game, not a measure of health.
 */
(function () {
  'use strict';
  const F = window.FILM, V = window.VILLAIN, S = window.SCREEN, R = window.ROOM, H = window.HUD, tr = F.tr, at = TL.at, D = Math.PI / 180, MY = (v) => F.tr(v[0], v[1]);
  const BIG = { x: 540, floor: 1570, px: 430, ey: 0.75, fov: 60, tilt: 30 * D, yaw: 0, roll: 0, pitch: 0 }, SMALL = { x: 540, floor: 966, px: 176, ey: 0.6, fov: 54, tilt: 22 * D, yaw: 0, roll: 0, pitch: 0 };
  const DARK = { amb: 0.34, key: 0.16, rim: 1.25, env: 0.4, under: 1.15, glow: 0.42 }, LIT = { amb: 1, key: 1, rim: 1, env: 1, under: 0.15, glow: 0.24 };
  Object.assign(window, { POSE: { BIG, SMALL, DARK, LIT } });

  /* its turn: it drops down to us, large, in the dark, and talks */
  const theirs = (t, end, text, o = {}) => {
    if (!o.first) S.close(t - 0.1, 0.22);
    V.cam(t - 0.06, 0.28, Object.assign({}, BIG, o.pose), 'in2'); V.thud(t + 0.22, 0.34); R.quake(t + 0.22, o.quake || 0.7); MARK('thud', t + 0.22, { k: o.quake || 0.7 });
    R.mood(t - 0.04, 0.12, 0); R.lum(t - 0.05, 0.2, o.lum == null ? 0.9 : o.lum); V.light(t - 0.05, 0.16, Object.assign({}, DARK, o.light)); R.wall(t - 0.05, 0.25, Object.assign({ s: 1.5, x: 70, y: -70, o: 0.62, crowd: 0 }, o.wall));
    V.cam(t + 0.24, end - t - 0.24, { px: ((o.pose && o.pose.px) || BIG.px) * 1.055 }, 'inOutSine'); V.face(t + 0.02, o.face || 'evil', 0.1); R.bubble(t + 0.24, end, text, Object.assign({}, o.bubble)); if (o.after) { V.face(end - 0.28, o.after, 0.1); MARK('sneer', end - 0.26, { k: o.after }); }
  };
  /* my turn: the window comes up under its feet and lifts it */
  const mine = (t, o = {}) => {
    S.open(t, 0.36); MARK('rise', t); V.face(t + 0.06, 'oh', 0.05); V.cam(t + 0.05, 0.32, Object.assign({}, SMALL, o.pose), 'outBack'); V.face(t + 0.42, o.face || 'annoyed', 0.12); V.look2(t + 0.42, 0, 0.9);
    R.mood(t + 0.05, 0.12, 1); R.lum(t + 0.04, 0.24, o.lum || 1); V.light(t + 0.04, 0.2, LIT); R.wall(t + 0.04, 0.3, { s: 1.25, x: 46, y: -24, o: 0.34, crowd: 0 });
  };
  /* it has worked: days go by, the opponent is knocked up by the window */
  const DAYS = (n) => tr(`${n}일 성공!`, n === 1 ? '1 day done!' : `${n} days done!`);
  const win = (t, days, hp, n, o = {}) => {
    H.set(t, 0.4, days, hp); V.hit(t, Object.assign({ hop: 0.46, dir: 1, ouch: 0.5 }, o)); S.bump(t, 1); MARK('hit', t, { k: o.k || 1 }); R.quake(t, 0.35); if (n) R.label(t + 0.05, o.text || DAYS(n), { side: o.dir < 0 ? -1 : 1, y: 742, d: o.d || 0.7 });
  };
  const by = (p, dx, dy) => [p[0] + dx, p[1] + dy];
  const tick = (t, days, hp, dir) => { H.set(t, 0.16, days, hp); V.hit(t, { hop: 0.2, up: 0.26, dir, ouch: 0.3 }); S.bump(t, 0.55); MARK('tick', t); };
  Object.assign(window, { ROUND: { theirs, mine, win, tick } });

  /* ---------- who did it? ---------- */
  {
    const t = at('culprit'), CLOSE = Object.assign({}, BIG, { floor: 1700, px: 560, ey: 0.7 });
    R.lum(t, 0, 0); R.mood(t, 0, 0); V.cam(t, 0, CLOSE); V.cam(t + 0.3, 1.2, { px: 610, floor: 1740 }, 'inOutSine'); V.light(t, 0, { amb: 0, key: 0, rim: 0, env: 0, under: 0, glow: 0, shade: 0 });
    V.look(0, V.PUFF); V.face(0, 'asleep', 0); V.light(t + 0.2, 0.12, { glow: 0.95 }); V.face(t + 0.36, 'annoyed', 0.12); MARK('eyes', t + 0.36); V.look2(t + 0.5, -1, 0); V.look2(t + 0.72, 1, 0); V.look2(t + 0.94, 0, 0.2);
    V.face(t + 0.96, 'evil', 0.24); MARK('grin', t + 0.98);
    R.caption(t + 0.1, t + 1.42, tr('범인은…', 'Who did this?'), '', { y: 470, size: 104 });
    V.light(t + 1.02, 0.3, { under: 0.9, rim: 0.8 }); R.lum(t + 1.02, 0.34, 0.62); R.wall(t + 1.02, 0.4, { s: 1.7, x: 0, y: -90, o: 0.85 });
    /* the light goes on: it is this small */
    const on = t + 1.5; V.cam(on, 0, { x: 540, floor: 1390, px: 250, ey: 0.6, fov: 54, tilt: 20 * D, yaw: -24 * D }); V.light(on, 0, Object.assign({}, LIT, { shade: 1.3 })); R.lum(on, 0, 1.5); R.mood(on, 0, 1); R.wall(on, 0, { s: 1.2, x: 60, y: -30, o: 0.4 }); MARK('light', on);
    V.face(on, 'oh', 0); V.hopAt(on + 0.05, 0.24, 0.26); V.look2(on, 0, 0); V.cam(on + 0.06, 0.2, { yaw: 0 }, 'out3'); R.caption(on + 0.06, at('make') - 0.08, tr('얘예요!', 'This guy.'), '', { y: 470, size: 120 });
    V.face(on + 0.72, 'smug', 0.12); V.look2(on + 0.72, 0.5, 0.2); V.face(on + 0.95, 'laugh', 0.1); V.hopAt(on + 1.0, 0.09, 0.16); V.hopAt(on + 1.18, 0.09, 0.16); MARK('laugh', on + 0.98, { n: 4, step: 0.11 });
  }

  /* ---------- it is made from your own vape ---------- */
  {
    const t = at('make'), G = V.lookOf, step = 0.25; V.face(t - 0.02, 'annoyed', 0.1); V.cam(t - 0.06, 0.24, { floor: 1420, px: 300 }, 'inOut3'); R.wall(t, 0.3, { s: 1.15, x: 60, y: -30, o: 0.34 }); V.look2(t, 0, 0.3);
    const looks = [['dpen', '#8FD3C4'], ['pen', '#7FA9E8'], ['pod', '#F2A07B'], ['tube', '#9C8CF0'], ['podmod', '#F4C95D'], ['dbox', '#7ED4B6']].map(([d, c]) => G({ design: d, color: c, flavor: 'mint' }));
    const juice = (f) => G({ design: 'boxmod', color: '#DADFE2', flavor: f }), then = [juice('mint'),
      G({ design: 'boxmod', color: '#FFD166', flavor: 'grape' }), G({ design: 'boxmod', color: '#36D9C6', color2: '#2D5BFF', flavor: 'grape' }), Object.assign({}, V.PUFF), Object.assign({}, V.PUFF, { pattern: 'stripes' }), Object.assign({}, V.PUFF, { pattern: 'dots' }), Object.assign({}, V.PUFF, { pattern: 'stars' }), V.PUFF];
    const when = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 3, 3.125, 3.375, 3.75, 3.875, 4, 4.25]; looks.concat(then).forEach((k, i) => { const a = t + when[i]; V.look(a, k); V.thud(a, i % 2 ? 0.16 : 0.2); MARK('swap', a, { i }); });
    /* the 54 flavours rush past (film/scenes/25-flavors.js): its tank takes on one after the other, and it does not know where to look */
    ['mango', 'strawberry', 'blueberry', 'lemon', 'cola', 'kiwi', 'peach', 'grape'].forEach((f, i) => { const a = t + 1 + i * step; V.look(a, juice(f)); V.thud(a, 0.1); MARK('taste', a, { i }); });
    [[0.95, 1, 0], [1.3, -1, 0.3], [1.62, 0.9, -0.3], [1.95, -1, 0.4], [2.3, 0.9, 0.2], [2.62, -1, 0]].forEach(([a, x, y]) => V.look2(t + a, x, y, 0.22)); V.look2(t + 3, 0, 0, 0.14);
    V.face(t + 0.5, 'worried', 0.1); V.face(t + 3, 'annoyed', 0.1); V.face(t + 4.28, 'smug', 0.12);
    R.caption(t + 0.02, t + 4.4, tr('내 전담이 적으로 변신!', 'Your vape turns villain'), ''); [[0.1, 0.88, tr('모양 7가지', '7 shapes')], [1, 2.88, tr('맛 54가지', '54 flavors')], [3, 3.63, tr('색 56가지, 투톤 24가지', '56 colors, 24 two-tones')], [3.75, 4.4, tr('무늬 17가지', '17 patterns')]].forEach(([a, b, s]) => R.caption(t + a, t + b, s, '', { y: 548, size: 84, mint: true }));
    /* the rule */
    H.from = t + 4.45; H.set(t, 0, 30, 300); MARK('hud', t + 4.45); R.caption(t + 4.55, at('sos') - 0.1, tr('하루 참으면 한 방!', 'One day, one punch!'), tr('전담 없는 하루마다 HP가 줄어요', 'Every vape-free day drains its HP'));
    H.set(t + 5.5, 0.3, 29, 290); V.hit(t + 5.5, { hop: 0.34, dir: -1, ouch: 0.5 }); MARK('hit', t + 5.5, { k: 1 }); R.quake(t + 5.5, 0.5); R.label(t + 5.55, DAYS(1), { side: -1, edge: 372, max: 296, y: 900, d: 0.8 });
  }

  /* ---------- 1. an urge: the SOS button ---------- */
  {
    const t = at('sos'), w = t + 1.45; theirs(t, w - 0.05, tr('딱 한 번만, 응?', 'Just once. Come on.'), { first: true, pose: { yaw: -15 * D, roll: 4 * D, x: 560 }, face: 'evil', after: 'laugh', light: { glow: 0.5 } }); mine(w);
    R.caption(w + 0.14, w + 1.9, tr('SOS 버튼', 'SOS button'), tr('피우고 싶은 순간, 바로 눌러요', 'For the moment an urge hits')); R.caption(w + 2.0, at('list') - 0.12, tr('같이 숨 쉬기', 'Breathe with it'), tr('충동은 몇 분이면 잦아들어요', 'Urges fade within minutes'));
    const a = t + 2, home = [0, 447, 360], feel = [0, 80, 360], pick = [0, MY([350, 334]), 360], ring = [0, 186, 360], done = [0, MY([98, 84]), 360];
    S.shot(w - 0.2, 'sos', { f: [[w, 0], [a, 9]], crop: [[w, home]] }); S.tap(a, [198, 728]);
    S.shot(a + 0.1, 'sos', { by: 'fade', d: 0.12, f: [[a + 0.1, 36], [a + 0.5, 44], [a + 0.58, 50]], crop: [[a, feel]] }); S.tap(a + 0.5, by(MY([[99, 265.3], [99, 291.3]]), 46, 16));
    S.shot(a + 0.66, 'sos', { by: 'fade', d: 0.12, f: [[a + 0.66, 64], [a + 1, 71]], crop: [[a, pick]] }); S.tap(a + 1, by(MY([[180, 416], [180, 388.8]]), 116, 20));
    const i0 = a + 1.14, o0 = a + 3, r0 = a + 4; S.shot(i0, 'sos', { by: 'fade', d: 0.14, f: [[i0, 91], [o0, 210], [r0, 284]], crop: [[i0, ring], [o0, [16, 200, 328], 'inOutSine'], [r0, ring, 'inOutSine']] }); MARK('breathin', i0 + 0.05, { len: o0 - i0 - 0.05 }); MARK('breathout', o0, { len: r0 - o0 });
    V.face(i0 + 0.5, 'sleepy', 0.5); V.cam(i0 + 0.1, o0 - i0, { px: 172, roll: -6 * D }, 'inOutSine'); V.cam(o0, 1, { px: 140, roll: 7 * D }, 'inOutSine'); V.face(o0 + 0.1, 'asleep', 0.4);
    S.shot(r0, 'sos', { by: 'fade', d: 0.16, f: [[r0, 306], [r0 + 1, 336]], crop: [[r0, done]] }); MARK('calm', r0 + 0.02);
    V.cam(at('list') - 0.82, 0.1, { px: 176, roll: 0 }, 'out2'); win(at('list') - 0.75, 27, 272, 3, { dir: -1 });
  }

  /* ---------- 2. "skip today": the checklist and the check-in ---------- */
  {
    const t = at('list'), w = t + 1.2; theirs(t, w - 0.05, tr('오늘은 그냥 쉬자~', 'Skip today. Who cares?'), { pose: { yaw: 17 * D, roll: -9 * D, x: 530 }, face: 'smug', after: 'smug' }); mine(w);
    R.caption(w + 0.14, t + 3.2, tr('오늘의 체크리스트', 'Today’s checklist'), tr('하나 할 때마다 한 방!', 'Every tick is a punch')); R.caption(t + 3.3, at('coach') - 0.12, tr('30초 체크인', '30-second check-in'), tr('오늘의 나를 살펴봐요', 'See how today is going'));
    const k = [1.75, 2.25, 2.75].map((x) => t + x), L1 = [0, 128, 360]; S.shot(w - 0.2, 'list', { f: [[w, 0], [k[0], 8], [k[1], 38], [k[2], 68], [k[2] + 0.5, 90]], crop: [[w, L1]] });
    k.forEach((x, i) => { S.tap(x, by(MY([[52, 229.6], i < 2 ? [52, 226.9] : [52, 237]]), 15, 22)); tick(x + 0.06, 27, 271 - i, i % 2 ? 1 : -1); });
    const c = t + 3.25; S.shot(c, 'checkin', { by: 'slide', f: [[c, 0], [c + 0.35, 6], [c + 0.6, 18], [c + 0.85, 30], [c + 1.3, 50]], crop: [[c, [0, 160, 360]], [c + 0.36, [0, 160, 360]], [c + 0.85, [0, MY([262, 250]), 360], 'inOut3']] });
    [[0.35, MY([[146.7, 227.3], [143, 220.6]])], [0.6, MY([[112.5, 384.6], [124.5, 373.2]])], [0.85, MY([[128.4, 540.6], [147, 524.4]])]].forEach(([x, p], i) => S.tap(c + x, by(p, [22, 14, 20][i], [16, 44, 15][i])));
    V.face(c + 0.2, 'worried', 0.15); win(at('coach') - 0.72, 23, 232, 4, { dir: 1 });
  }

  /* ---------- 3. "everybody does": the coach ---------- */
  {
    const t = at('coach'), w = t + 1.2; theirs(t, w - 0.05, tr('친구들은 다 피우는데?', 'All your friends do it.'), { pose: { yaw: -10 * D, roll: 2 * D }, face: 'evil', after: 'smug', wall: { crowd: 1, s: 1.15, x: 0, y: -40, o: 0.7 } }); mine(w);
    R.caption(w + 0.14, at('bored') - 0.12, tr('앱 속 코치', 'The in-app coach'), tr('거절하는 말도 알려 줘요', 'It even helps you say no'));
    const T = F.lang === 'en' ? [8, 24, 29, 30, 54] : [8, 33, 38, 39, 63], a = t + 1.55, b = t + 2.5, r = b + 0.36, e = t + 5, ask = [0, 430, 360], say = MY([[14, 386, 332], [14, 346, 332]]);
    S.shot(w - 0.2, 'coach', { f: [[w, 4], [a, T[0]], [b - 0.12, T[1]], [b, T[2]], [b + 0.06, T[3] + 2], [r, T[4]], [r + 0.5, T[4] + 15], [e, T[4] + 40]], crop: [[w, ask], [b + 0.1, ask], [r + 0.08, say, 'inOut3']] });
    const n = F.lang === 'en' ? 12 : 10; for (let i = 0; i < n; i++) MARK('key', a + (i * (b - 0.12 - a)) / n, { i }); S.tap(b, [311, 701]); MARK('send', b); MARK('answer', r);
    V.face(r + 0.1, 'worried', 0.15); win(at('bored') - 0.72, 18, 181, 5, { dir: -1 });
  }

  /* ---------- 4. "bored?": games, short reads, the teen guide ---------- */
  {
    const t = at('bored'), w = t + 1.08; theirs(t, w - 0.05, tr('심심하지? 나 불러.', 'Bored? Call me.'), { pose: { x: 690, yaw: -26 * D, roll: 15 * D }, face: 'smug', after: 'smug', bubble: { x: 470, tip: [640, 612] } }); mine(w, { face: 'oh' });
    const q = t + 1.5, l = t + 2.5, g = t + 3.75, e = at('journey'), card = [0, MY([222, 222]), 360];
    R.caption(w + 0.14, l - 0.06, tr('미니 게임', 'Mini games'), tr('심심할 틈이 없어요', 'Something better to do')); R.caption(l, g - 0.06, tr('짧은 글', 'Short reads'), tr('왜 힘든지 2분이면 알아요', 'Why it’s hard, in two minutes')); R.caption(g, e - 0.12, tr('청소년 가이드', 'Teen guide'), tr('어른에게 꺼낼 첫마디까지', 'Even how to tell an adult'));
    S.shot(w - 0.2, 'quiz', { f: [[w, 0], [q, 12], [q + 0.9, 66]], crop: [[w, card], [q + 0.02, card], [q + 0.3, [0, MY([330, 330]), 360], 'inOut3']] }); S.tap(q, by(MY([[255, 414.3], [255, 410.6]]), 46, 14)); MARK('right', q + 0.08); V.hit(q + 0.08, { hop: 0.2, up: 0.26, dir: 1, ouch: 0.3 }); S.bump(q + 0.08, 0.5);
    S.shot(l, 'learn', { by: 'slide', f: [[l, 0], [l + 0.4, 7]], crop: [[l, [0, 262, 360]]] }); S.shot(l + 0.5, 'learn', { by: 'fade', d: 0.12, f: [[l + 0.5, 22], [l + 1.3, 44]], crop: [[l, [0, 116, 360]]] }); S.tap(l + 0.4, by(MY([[180, 350.3], [180, 365]]), 96, 40)); MARK('page', l + 0.46);
    S.shot(g, 'teens', { by: 'slide', f: [[g, 20], [g + 0.25, 26], [g + 0.67, 50], [g + 1.6, 86]], crop: [[g, [0, MY([128, 128]), 360]], [g + 0.25, [0, MY([128, 128]), 360]], [g + 0.67, [0, MY([118, 112]), 360], 'inOut3']] }); MARK('roll', g + 0.25, { len: 0.42 });
    V.face(l + 0.1, 'worried', 0.15); win(e - 0.7, 15, 151, 3, { dir: 1 });
  }

  /* ---------- 5. "it's no use": my journey ---------- */
  {
    const t = at('journey'), w = t + 1.12; theirs(t, w - 0.05, tr('해 봤자 똑같아.', 'It won’t change a thing.'), { pose: { yaw: 20 * D, roll: -4 * D }, face: 'annoyed', after: 'annoyed' }); mine(w, { face: 'worried' });
    R.caption(w + 0.14, at('slip') - 0.12, tr('내 여정', 'My Journey'), tr('지킨 날과 배지가 쌓여요', 'Your days and badges add up'));
    const a = t + 1.62, b = t + 2.25, J = [0, MY([212, 226]), 360]; S.shot(w - 0.2, 'journey', { f: [[w, 4], [a, 15]], crop: [[w, J]] }); S.shot(a + 0.07, 'journey', { by: 'fade', d: 0.1, f: [[a + 0.07, 26], [b, 47]], crop: [[w, J]] }); S.shot(b + 0.07, 'journey', { by: 'fade', d: 0.1, f: [[b + 0.07, 60], [b + 0.9, 84]], crop: [[w, J]] }); S.tap(a, by(MY([[167.5, 234], [166, 251.5]]), 28, 13)); S.tap(b, by(MY([[275, 234], [275.4, 251.5]]), 38, 13)); MARK('fill', a + 0.1, { n: 8, step: 0.06 }); MARK('badges', b + 0.1, { n: 4, step: 0.1 });
    win(at('slip') - 0.7, 12, 127, 3, { dir: -1 });
  }

  /* ---------- 6. a slip: starting again ---------- */
  {
    const t = at('slip'), w = t + 1.62; theirs(t, w - 0.05, tr('거봐, 또 피웠네?', 'Told you. You slipped.'), { pose: { px: 500, floor: 1640, yaw: 0, roll: 0 }, face: 'laugh', after: 'laugh', quake: 1.5, lum: 0.8, light: { under: 1.5, glow: 0.6, amb: 0.22 }, wall: { s: 1.9, x: 0, y: -120, o: 0.85 }, bubble: { shout: true } });
    H.set(t + 0.3, 0.75, 30, 253); MARK('heal', t + 0.3, { len: 0.75 }); V.cam(t + 0.3, 1.1, { px: 560, floor: 1690 }, 'inOutSine'); V.shake(t + 0.95, 0.5, 0.35); MARK('laugh', t + 1.02, { n: 5, step: 0.11, big: true });
    mine(w, { face: 'oh' }); R.caption(w + 0.14, at('help') - 0.12, tr('괜찮아요, 다시 시작해요', 'It’s okay. Start again'), tr('기록과 배지는 그대로 남아요', 'Your history and badges stay'));
    const a = t + 2.5, top = [12, MY([172, 128]), 336], low = [12, MY([300, 318]), 336], out = [0, MY([404, 404]), 360]; S.shot(w - 0.2, 'again', { f: [[w, 2], [a, 23]], crop: [[w, top], [w + 0.36, top], [w + 0.7, low, 'inOut3']] }); S.shot(a + 0.1, 'again', { by: 'fade', d: 0.14, f: [[a + 0.1, 36], [a + 1.4, 72]], crop: [[a, out]] }); S.tap(a, by(MY([[248.5, 561], [248.5, 590]]), 48, 20)); MARK('again', a + 0.05);
    V.face(a + 0.1, 'annoyed', 0.12); V.hit(a + 0.08, { hop: 0.3, dir: 1, ouch: 0.45 }); S.bump(a + 0.08, 0.8); V.face(a + 0.6, 'worried', 0.15);
  }

  /* ---------- 7. "you're alone": people who help ---------- */
  {
    const t = at('help'), w = t + 1.08; theirs(t, w - 0.05, tr('넌 혼자야.', 'You’re all alone.'), { pose: { px: 520, floor: 1650, yaw: -8 * D }, face: 'evil', after: 'evil', lum: 0.55, light: { amb: 0.1, key: 0.02, env: 0.14, rim: 0.7, under: 1.1, glow: 0.62 }, wall: { s: 1.8, x: 0, y: -110, o: 0.9 } }); mine(w, { face: 'oh', lum: 1.25 });
    const b = t + 3, e = at('ko'); R.caption(w + 0.14, b - 0.06, tr('혼자가 아니에요', 'You’re not alone'), tr('무료 상담 1544-9030, 청소년 1388', 'Free help: 1544-9030, teens 1388')); R.caption(b, e - 0.1, tr('나에게 쓰는 편지', 'A letter to myself'), tr('끊고 싶은 이유도 함께 적어 둬요', 'With my own reasons to quit'));
    S.shot(w - 0.2, 'help', { f: [[w, 0], [b, 40]], crop: [[w, [0, MY([246, 202]), 360]]] }); MARK('help', w + 0.42); MARK('letter', b + 0.25, { len: 0.9 }); S.shot(b, 'letter', { by: 'slide', f: [[b, 0], [e, 30]], crop: [[b, [0, MY([262, 262]), 360]]] });
    V.face(w + 0.5, 'scared', 0.12);
  }
})();
