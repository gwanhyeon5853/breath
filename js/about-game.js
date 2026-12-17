/* BREATH — about page: the "Meet your vape" playground.
 *
 * A small, offline demo of the My Vape game from the app. It draws the SAME character as the app
 * (js/vape-art.js) and follows the SAME rules, shrunk to a 10-day goal so it can be played in a minute:
 *   HP = 10 per goal day · each day that passes −7 · each checklist item ticked −1 (3 a day) · goal day → K.O.
 * Nothing here is saved or sent anywhere. Everything is rule-based (no AI).
 *
 * Tap the character (or the "3D" button) → the same up-close view as the app (js/spotlight.js + js/vape3d.js): the vape spins into a real 3D model you can drag.
 * On phones the controls sit below the character, so a small floating preview card follows you while the big one is scrolled out of sight.
 */
(function () {
  'use strict';
  const B = window.BREATH; const A = B && B.vapeArt;
  const stage = document.getElementById('g-stage');
  if (!A || !stage) return;
  const $ = (id) => document.getElementById(id);
  const el = { char: $('g-char'), tag: $('g-tag'), say: $('g-say'), ko: $('g-ko'), mood: $('g-mood'), sticker: $('g-sticker'), hud: $('g-hud'), win: $('g-win'),
    build: $('g-build'), play: $('g-play'), shapes: $('g-shapes'), sw: $('g-sw'), fl: null, flName: null, ice: null, rand: $('g-rand'), v3: $('g-3d'), list: $('g-list'), next: $('g-next'), reset: $('g-reset'), hint: $('g-hint') };
  const reduce = () => B.u.reduceMotion();

  const GOAL = 10, DAY_HP = 7, HP_DAY = 10, MAX = GOAL * HP_DAY, PER_DAY = 3;
  const COLOURS = ['Black', 'Pearl', 'Ruby', 'Coral', 'Tangerine', 'Sunny', 'Leaf', 'Mint', 'Aqua', 'Blue', 'Violet', 'Hot Pink'];
  const FLAVOURS = ['strawberry', 'blueberry', 'blue-razz', 'mango', 'guava', 'peach', 'green-apple', 'melon', 'grape', 'lemon', 'lychee', 'passion-fruit', 'pineapple', 'strawberry-banana', 'kiwi', 'mint'];

  /* ---------- words (Korean is the page default; English is swapped in with the language button) ---------- */
  const T = {
    ko: {
      sticker: '체험판 · 목표 {n}일', mood: '기분: {m}', defeated: '쓰러짐',
      stages: ['자신만만', '조금 긴장', '걱정', '겁먹음', '어지러움', '부서지기 직전'],
      shapes: { dbox: '일회용 박스', dpen: '일회용 펜', pod: '팟', podmod: '팟 모드', boxmod: '박스 모드', pen: '펜 키트', tube: '튜브 모드' },
      colours: { Black: '검정', Pearl: '펄 화이트', Ruby: '루비 레드', Coral: '코랄', Tangerine: '귤색', Sunny: '선샤인 옐로', Leaf: '리프 그린', Mint: '민트', Aqua: '아쿠아', Blue: '파랑', Violet: '바이올렛', 'Hot Pink': '핫핑크' },
      flavors: { strawberry: '딸기', blueberry: '블루베리', 'blue-razz': '블루 라즈', mango: '망고', guava: '구아바', peach: '복숭아', 'green-apple': '청사과', melon: '수박', grape: '포도', lemon: '레몬', lychee: '리치', 'passion-fruit': '패션프루트', pineapple: '파인애플', 'strawberry-banana': '딸기 바나나', kiwi: '키위', mint: '민트' },
      ice: '아이스', flavour: '맛',
      name: '이름', namePh: 'Puff', shape: '종류', colour: '색', rand: '아무거나 골라 보기',
      dday: 'D-{n}', dd: 'D-DAY', day: '{g}일 중 {d}일째', left: '{n}일 남았어요', hp: 'HP',
      s1: '오늘의 한 방', s2: '지금까지', s3: '연속', times: '{n}번', days: '{n}일',
      next: '하루 보내기', nextLast: '마지막 날 보내기!', again: '다시 해 보기', reset: '처음부터',
      hintIdle: '실제 앱에서는 하루가 진짜 하루예요. 여기서는 버튼을 눌러 건너뛰어요.',
      hintReady: '오늘 체크리스트 완료! 이제 하루를 보내 볼까요?',
      hintBusy: '…',
      start: '안녕! 난 네가 떠나보낼 전담이야. 체크리스트를 하나씩 해 봐!',
      lines: ['난 아직 쌩쌩해. 해볼 테면 해 봐!', '어… 방금 금 간 거 아니야?', '흔들려… 네가 하는 게 먹히고 있어.', '아야! 나 부서지고 있어. 멈추지 마!', '어지러워… 거의 다 왔어, 힘내!', '이제 끝이야. 한 번만 더!'],
      hit: ['윽!', '아야!', '컥, 방금 건 아팠어.'],
      dayEnd: '하루 끝! 내 HP가 {n} 줄었어.', allDone: '오늘 체크리스트 완료! 이제 하루를 보내 봐.',
      win: 'K.O.! 산산조각 났어. 이건 다 네가 해낸 거야.',
      winT: '{name} 격파 성공!', winD: '실제 앱에서는 이 순간이 내 목표일에 와요. 배지 ‘전담 격파’도 받아요.',
      go: '내 vape 진짜로 만나기',
      v3: '3D로 보기', vz: '크게 보기', v3a: '내 vape를 3D로 크게 보기', vza: '내 vape를 크게 보기', hpL: 'HP',
      sets: [
        ['가방 맨 밑에 숨기기', '피우고 싶을 땐? 초콜릿 한 조각', '4초 들이쉬고 6초 내쉬기'],
        ['충동이 올 때 쓸 간식 챙기기', '피우고 싶을 땐? 젤리 하나', '물 한 잔 천천히 마시기'],
        ['5분 걷기', '응원해 주는 사람에게 메시지 보내기', '오늘의 체크인 하기'],
      ],
    },
    en: {
      sticker: 'Demo · {n}-day goal', mood: 'Mood: {m}', defeated: 'defeated',
      stages: ['confident', 'a little nervous', 'worried', 'scared', 'dizzy', 'about to break'],
      shapes: { dbox: 'Disposable', dpen: 'Disp. pen', pod: 'Pod', podmod: 'Pod mod', boxmod: 'Box mod', pen: 'Pen kit', tube: 'Tube mod' },
      colours: { Black: 'Black', Pearl: 'Pearl', Ruby: 'Ruby', Coral: 'Coral', Tangerine: 'Tangerine', Sunny: 'Sunny', Leaf: 'Leaf', Mint: 'Mint', Aqua: 'Aqua', Blue: 'Blue', Violet: 'Violet', 'Hot Pink': 'Hot pink' },
      flavors: null,                       // English names come straight from the art file
      ice: 'Ice', flavour: 'Flavour',
      name: 'Name', namePh: 'Puff', shape: 'Type', colour: 'Colour', rand: 'Surprise me',
      dday: 'D-{n}', dd: 'D-DAY', day: 'Day {d} of {g}', left: '{n} days to go', hp: 'HP',
      s1: 'Hits today', s2: 'Total hits', s3: 'Streak', times: '{n}', days: '{n}d',
      next: 'End the day', nextLast: 'Last day — go!', again: 'Play again', reset: 'Start over',
      hintIdle: 'In the real app a day is a real day. Here you just press the button to skip ahead.',
      hintReady: 'Checklist done for today! Ready to end the day?',
      hintBusy: '…',
      start: 'Hi! I’m the vape you’re leaving behind. Tick the checklist, one by one!',
      lines: ['I’m still fresh. Go on, try me!', 'Hey… was that a crack?', 'I’m wobbling… what you’re doing works.', 'Ow! I’m falling apart. Don’t stop!', 'Dizzy… you’re so close, keep going!', 'This is it. One more push!'],
      hit: ['Ugh!', 'Ow!', 'Oof, that one hurt.'],
      dayEnd: 'Day over! I lost {n} HP.', allDone: 'Checklist done for today! Now let the day pass.',
      win: 'K.O.! I’m in pieces. You did this.',
      winT: 'You beat {name}!', winD: 'In the real app this moment comes on your own goal day — and you earn the “Vape Shattered” badge.',
      go: 'Meet your vape for real',
      v3: 'View in 3D', vz: 'Up close', v3a: 'See my vape up close, in 3D', vza: 'See my vape up close', hpL: 'HP',
      sets: [
        ['Hide it at the bottom of your bag', 'Want to vape? A piece of chocolate', 'Breathe in for 4, out for 6'],
        ['Pack a snack for urge moments', 'Want to vape? One jelly', 'Slowly drink a glass of water'],
        ['Walk for five minutes', 'Message someone who cheers you on', 'Do today’s check-in'],
      ],
    },
  };
  const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'ko');
  const tx = () => T[lang()];
  const fmt = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v && k in v ? v[k] : m));

  /* ---------- state ---------- */
  const S = { design: 'podmod', color: '#3F7BE8', accent: '#FFFFFF', pattern: 'stripes', flavor: 'blueberry', ice: false, name: '',
    day: 0, hits: 0, today: [false, false, false], streak: 0, done: false, busy: false, said: 'start' };
  let stopShatter = null;

  const dmg = () => Math.min(MAX - 1, S.day * DAY_HP + S.hits);
  const ratio = () => (S.done ? 1 : dmg() / MAX);
  const stageNow = () => A.stageOf(ratio());
  const nameOf = () => (S.name.trim() || 'Puff');

  /* the flavour name as written on the bottle / body: Korean from our list, English from the art file */
  const flavName = (id, ice) => {
    const w = tx(); const f = A.flavorOf(id);
    return w.flavors ? (w.flavors[id] || f.label) + (ice ? ' ' + w.ice : '') : A.flavorName(f, ice);
  };
  const opts = (extra) => Object.assign({ design: S.design, color: S.color, accent: S.accent, pattern: S.pattern, flavor: S.flavor, ice: S.ice, flavorLabel: flavName(S.flavor, S.ice),
    dmg: ratio(), seed: 7, anim: true,
    label: nameOf() + ' — ' + (S.done ? tx().defeated : tx().stages[stageNow()]) }, extra || {});

  /* ---------- the character ---------- */
  function draw(extra) {
    if (stopShatter) return;
    el.char.innerHTML = S.done ? A.pile(opts({ dmg: 1, anim: false })) : A.svg(opts(extra));
    floatPic();
  }
  function pop(text, fly) {
    const p = document.createElement('span');
    p.className = 'vh-pop' + (fly ? ' vh-pop-fly' : ''); p.textContent = text; p.setAttribute('aria-hidden', 'true');
    if (fly) { const r = fly.getBoundingClientRect(); p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.top - 4) + 'px'; document.body.appendChild(p); }
    else el.char.appendChild(p);
    setTimeout(() => p.remove(), 1300);
  }

  /* ---------- the up-close / 3D view (same one the app opens from My Vape) ---------- */
  const CUBE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/></svg>';
  const can3d = () => !!(B.vape3d && B.vape3d.available() && !S.done);
  function open3d() {
    if (S.busy || stopShatter || !B.spotlight) return;
    const hp = MAX - (S.done ? MAX : dmg());
    B.spotlight({
      svg: () => (S.done ? A.pile(opts({ dmg: 1, anim: false })) : A.svg(opts({ anim: true }))),
      name: nameOf(), sub: flavName(S.flavor, S.ice),
      chips: [$('h-dday').textContent, tx().hpL + ' ' + hp + ' / ' + MAX],
      tint: S.color, flat: S.done, vape3d: S.done ? null : () => opts({ anim: false }),
    });
  }

  /* on phones: a small card that floats under the header while the big character is scrolled out of sight (so you keep seeing your vape while you pick a shape, colour, flavour) */
  const flt = { root: null, btn: null, pic: null, name: null, sub: null, bar: null };
  function buildFloat() {
    flt.root = document.createElement('div'); flt.root.className = 'g-float'; flt.root.id = 'g-float';
    flt.root.innerHTML = '<button type="button" class="gf-btn"><span class="gf-pic" aria-hidden="true"></span><span class="gf-txt"><b class="gf-name"></b><small class="gf-sub"></small><span class="gf-bar" aria-hidden="true"><i></i></span></span><span class="gf-go" aria-hidden="true">' + CUBE + '</span></button>';
    document.body.appendChild(flt.root);
    flt.btn = flt.root.firstChild; flt.pic = flt.root.querySelector('.gf-pic'); flt.name = flt.root.querySelector('.gf-name'); flt.sub = flt.root.querySelector('.gf-sub'); flt.bar = flt.root.querySelector('.gf-bar i');
    flt.btn.addEventListener('click', open3d);
    const mq = window.matchMedia('(max-width: 960px)');
    let arenaIn = false, charIn = true;
    const sync = () => flt.root.classList.toggle('on', mq.matches && arenaIn && !charIn && !S.done && !S.busy);
    flt.sync = sync;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { es.forEach((e) => { charIn = e.intersectionRatio >= 0.25; }); sync(); }, { rootMargin: '-64px 0px 0px 0px', threshold: [0, 0.25, 0.5] }).observe(el.char);
      new IntersectionObserver((es) => { es.forEach((e) => { arenaIn = e.isIntersecting; }); sync(); }, { rootMargin: '-190px 0px 0px 0px', threshold: [0] }).observe($('arena'));
    }
    if (mq.addEventListener) mq.addEventListener('change', sync);
  }
  function floatPic() {
    if (!flt.pic) return;
    flt.pic.innerHTML = S.done ? '' : A.svg(opts({ dmg: ratio(), anim: false, shadow: false, bottle: false, label: '-' }));
    const sv = flt.pic.firstElementChild; if (sv) { sv.setAttribute('aria-hidden', 'true'); sv.removeAttribute('aria-label'); sv.removeAttribute('role'); }
  }
  function renderFloat() {
    if (!flt.root) return;
    const hp = MAX - (S.done ? MAX : dmg());
    flt.name.textContent = nameOf();
    flt.sub.textContent = $('h-dday').textContent + ' · ' + tx().hpL + ' ' + hp + ' / ' + MAX;
    flt.bar.style.width = Math.round((hp / MAX) * 100) + '%';
    flt.btn.setAttribute('aria-label', (can3d() ? tx().v3a : tx().vza) + ' — ' + nameOf());
    flt.sync();
  }

  /* ---------- text that depends on state ---------- */
  function say(kind, extra) {
    S.said = kind;
    const w = tx(); let html = '';
    if (kind === 'start') html = w.start;
    else if (kind === 'hit') html = '<b>' + w.hit[S.hits % w.hit.length] + '</b> ' + w.lines[stageNow()];
    else if (kind === 'day') html = '<b>' + fmt(w.dayEnd, { n: extra }) + '</b> ' + w.lines[stageNow()];
    else if (kind === 'ready') html = w.allDone;
    else if (kind === 'win') html = w.win;
    else html = w.lines[stageNow()];
    el.say.innerHTML = html;
  }
  function renderHud() {
    const w = tx(); const left = GOAL - S.day; const hp = MAX - (S.done ? MAX : dmg());
    $('h-dday').textContent = S.done || left <= 0 ? w.dd : fmt(w.dday, { n: left });
    $('h-d1').textContent = S.done ? fmt(w.day, { d: GOAL, g: GOAL }) : fmt(w.day, { d: Math.min(GOAL, S.day + 1), g: GOAL });
    $('h-d2').textContent = S.done ? '' : fmt(w.left, { n: left });
    $('h-hp').textContent = hp + ' / ' + MAX;
    $('h-bar').style.width = Math.round((hp / MAX) * 100) + '%';
    $('h-bar').parentElement.setAttribute('aria-valuenow', String(hp));
    $('h-v1').textContent = S.today.filter(Boolean).length + '/' + PER_DAY; $('h-l1').textContent = w.s1;
    $('h-v2').textContent = fmt(w.times, { n: S.hits }); $('h-l2').textContent = w.s2;
    $('h-v3').textContent = fmt(w.days, { n: S.streak }); $('h-l3').textContent = w.s3;
    renderFloat();
  }
  function renderChrome() {
    const w = tx();
    el.sticker.textContent = fmt(w.sticker, { n: GOAL });
    el.mood.textContent = fmt(w.mood, { m: S.done ? w.defeated : w.stages[stageNow()] });
    el.tag.innerHTML = '<b></b>'; el.tag.firstChild.textContent = nameOf();
    el.rand.textContent = w.rand;
    el.v3.lastElementChild.textContent = can3d() ? w.v3 : w.vz;
    el.v3.setAttribute('aria-label', can3d() ? w.v3a : w.vza); el.v3.disabled = S.busy;
    stage.classList.toggle('is-busy', S.busy);
    el.reset.textContent = w.reset;
    const last = S.day >= GOAL - 1;
    el.next.textContent = S.done ? w.again : (last ? w.nextLast : w.next);
    el.next.classList.toggle('ready', !S.done && S.today.every(Boolean));
    el.hint.textContent = S.busy ? w.hintBusy : (S.today.every(Boolean) && !S.done ? w.hintReady : w.hintIdle);
    el.next.disabled = S.busy;
    el.build.hidden = S.done; el.play.hidden = S.done;
    el.win.hidden = !S.done;
    if (S.done) {
      el.win.innerHTML = '<h3></h3><p></p><div class="a-actions"><button type="button" class="gbtn" data-act="again"></button><a class="gbtn gbtn-ghost" href="../index.html#/try"></a></div>';
      el.win.querySelector('h3').textContent = fmt(w.winT, { name: nameOf() });
      el.win.querySelector('p').textContent = w.winD;
      el.win.querySelector('[data-act]').textContent = w.again;
      el.win.querySelector('a').textContent = w.go;
    }
    // shape + colour pickers
    const nm = $('g-name'); if (nm) { nm.placeholder = w.namePh; nm.setAttribute('aria-label', w.name); }
    el.shapes.setAttribute('aria-label', w.shape); el.sw.setAttribute('aria-label', w.colour); el.fl.setAttribute('aria-label', w.flavour);
    el.shapes.querySelectorAll('[data-design]').forEach((b) => { b.setAttribute('aria-label', w.shapes[b.dataset.design]); b.setAttribute('aria-checked', String(b.dataset.design === S.design)); });
    el.sw.querySelectorAll('[data-color]').forEach((b) => { b.setAttribute('aria-checked', String(b.dataset.color.toLowerCase() === S.color.toLowerCase())); const cn = w.colours[b.dataset.cn] || b.dataset.cn; b.title = cn; b.setAttribute('aria-label', cn); });
    el.fl.querySelectorAll('[data-flavor]').forEach((b) => { const n = flavName(b.dataset.flavor, false); b.title = n; b.setAttribute('aria-label', n); b.setAttribute('aria-checked', String(b.dataset.flavor === S.flavor)); });
    el.flName.textContent = w.flavour + ' · ' + flavName(S.flavor, S.ice);
    el.ice.textContent = w.ice; el.ice.setAttribute('aria-checked', String(S.ice));
    // the three checklist items for today
    const items = w.sets[S.day % 3];
    el.list.innerHTML = '';
    items.forEach((text, i) => {
      const li = document.createElement('li'); const b = document.createElement('button');
      b.type = 'button'; b.className = 'quest'; b.dataset.q = i; b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', String(S.today[i]));
      if (S.today[i]) b.disabled = true;
      b.innerHTML = '<span class="cb"></span><span class="qt"></span><span class="qh">−1 HP</span>';
      b.querySelector('.qt').textContent = text; li.appendChild(b); el.list.appendChild(li);
    });
    el.say.setAttribute('lang', lang());
  }
  function thumbs() {
    el.shapes.querySelectorAll('[data-design]').forEach((b) => {
      b.firstChild.innerHTML = A.svg({ design: b.dataset.design, color: S.color, accent: S.accent, pattern: S.pattern, flavor: S.flavor, ice: S.ice, flavorLabel: flavName(S.flavor, S.ice), dmg: 0, shadow: false, bottle: false, label: '-' });
      const sv = b.firstChild.firstElementChild;                  // the button carries the (screen-reader) name, so the little picture is decoration
      if (sv) { sv.setAttribute('aria-hidden', 'true'); sv.removeAttribute('aria-label'); sv.removeAttribute('role'); }
    });
  }
  function renderAll(kind) {
    renderChrome(); renderHud(); draw(); thumbs();
    if (kind !== false) say(S.done ? 'win' : (S.today.every(Boolean) ? 'ready' : (S.said === 'start' ? 'start' : 'idle')));
  }

  /* ---------- build the controls once ---------- */
  function init() {
    el.hud.innerHTML = '<div class="h-top"><div class="h-dday" id="h-dday"></div><div class="h-dtext"><b id="h-d1"></b><span id="h-d2"></span></div></div>'
      + '<div class="h-hp"><div class="h-hp-top"><span>HP</span><b id="h-hp"></b></div><div class="bar" role="progressbar" aria-label="HP" aria-valuemin="0" aria-valuemax="' + MAX + '"><i id="h-bar"></i></div></div>'
      + '<ul class="h-stats"><li><b id="h-v1"></b><span id="h-l1"></span></li><li><b id="h-v2"></b><span id="h-l2"></span></li><li><b id="h-v3"></b><span id="h-l3"></span></li></ul>';
    // the 3D button next to the name tag, and the tap-the-character shortcut
    el.v3.innerHTML = CUBE + '<span></span>';
    el.v3.addEventListener('click', open3d); el.char.addEventListener('click', open3d);
    buildFloat();
    // name
    const nm = document.createElement('input'); nm.id = 'g-name'; nm.className = 'g-name'; nm.maxLength = 12; nm.autocomplete = 'off';
    el.build.insertBefore(nm, el.shapes);
    nm.addEventListener('input', () => { S.name = nm.value; el.tag.firstChild.textContent = nameOf(); renderFloat(); });
    // shapes
    A.DESIGNS.forEach((d) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'g-shape'; b.dataset.design = d.id; b.setAttribute('role', 'radio');
      b.innerHTML = '<span class="thumb"></span>'; el.shapes.appendChild(b);
    });
    // colours: a hand-picked dozen from the app's 56
    COLOURS.forEach((n) => {
      const c = A.PALETTE.find((x) => x.name === n); if (!c) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'g-sw'; b.dataset.color = c.hex; b.dataset.cn = n; b.setAttribute('role', 'radio'); b.style.setProperty('--c', c.hex);
      el.sw.appendChild(b);
    });
    // flavours: sixteen fruit pictures in a strip, plus an "Ice" switch (flavours only change how it looks)
    const fw = document.createElement('div'); fw.className = 'a-fl';
    fw.innerHTML = '<div class="a-fl-top"><span class="a-fl-name" id="g-fl-name"></span><button type="button" class="gchip g-ice" id="g-ice" role="switch" aria-checked="false"></button></div>'
      + '<div class="g-fl" id="g-fl" role="radiogroup"></div>';
    el.build.insertBefore(fw, el.rand);
    el.fl = fw.querySelector('#g-fl'); el.flName = fw.querySelector('#g-fl-name'); el.ice = fw.querySelector('#g-ice');
    FLAVOURS.forEach((id) => {
      const f = A.flavorOf(id); if (!f) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'g-fv'; b.dataset.flavor = id; b.setAttribute('role', 'radio');
      b.style.setProperty('--c', f.color); b.innerHTML = A.fruit(id, 28);
      el.fl.appendChild(b);
    });
    // clicks
    el.shapes.addEventListener('click', (e) => { const b = e.target.closest('[data-design]'); if (!b) return; S.design = b.dataset.design; afterLook(); });
    el.sw.addEventListener('click', (e) => { const b = e.target.closest('[data-color]'); if (!b) return; S.color = b.dataset.color; afterLook(); });
    el.fl.addEventListener('click', (e) => { const b = e.target.closest('[data-flavor]'); if (!b) return; S.flavor = b.dataset.flavor; afterLook(); });
    el.ice.addEventListener('click', () => { S.ice = !S.ice; afterLook(); });
    el.rand.addEventListener('click', () => {
      const r = (a) => a[Math.floor(Math.random() * a.length)];
      const sw = Array.from(el.sw.querySelectorAll('[data-color]'));
      S.design = r(A.DESIGNS).id; S.color = r(sw).dataset.color; S.accent = r(A.ACCENTS).hex; S.pattern = r(A.PATTERNS.filter((x) => x.id !== 'clear')).id;
      S.flavor = r(FLAVOURS); S.ice = Math.random() < 0.35;
      afterLook();
    });
    el.list.addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (b) tick(+b.dataset.q, b); });
    el.next.addEventListener('click', () => (S.done ? reset() : endDay()));
    el.reset.addEventListener('click', reset);
    el.win.addEventListener('click', (e) => { if (e.target.closest('[data-act="again"]')) reset(); });
    document.addEventListener('about:lang', () => { renderAll(); });
  }
  function afterLook() { renderChrome(); draw(); thumbs(); }

  /* ---------- playing ---------- */
  function tick(i, btn) {
    if (S.busy || S.done || S.today[i]) return;
    const before = ratio();
    S.today[i] = true; S.hits++;
    if (!reduce()) pop('−1 HP', btn);
    renderChrome(); renderHud();
    draw({ hit: true, fresh0: A.crackCount(before), fresh1: A.crackCount(ratio()) });
    pop('−1 HP');
    say(S.today.every(Boolean) ? 'ready' : 'hit');
  }
  function endDay() {
    if (S.busy || S.done) return;
    const before = ratio();
    if (S.today.every(Boolean)) S.streak++; else S.streak = 0;
    S.day++; S.today = [false, false, false];
    if (S.day >= GOAL) { knockOut(); return; }
    renderChrome(); renderHud();
    draw({ hit: true, fresh0: A.crackCount(before), fresh1: A.crackCount(ratio()) });
    pop('−' + DAY_HP + ' HP');
    say('day', DAY_HP);
  }
  function knockOut() {
    S.busy = true; S.done = false;           // the pieces fly first; "done" is set when they have landed
    const lastOpts = opts({ dmg: 1, anim: false });
    renderChrome(); renderHud();
    $('h-dday').textContent = tx().dd; $('h-hp').textContent = '0 / ' + MAX; $('h-bar').style.width = '0%';
    el.say.textContent = '…';
    let landed = false;      // with "reduce motion" the pieces land at once, before shatter() even returns
    const cancel = A.shatter(el.char, lastOpts, () => {
      landed = true; stopShatter = null; S.busy = false; S.done = true;
      renderChrome(); renderHud(); say('win');
      stage.classList.add('is-ko'); el.ko.classList.add('on');
      A.confetti(stage);
    });
    if (!landed) stopShatter = cancel;
  }
  function reset() {
    if (stopShatter) { stopShatter(); stopShatter = null; }
    stage.querySelectorAll('.vc-confetti, .vc-flash').forEach((n) => n.remove());
    stage.classList.remove('is-ko'); el.ko.classList.remove('on');
    Object.assign(S, { day: 0, hits: 0, today: [false, false, false], streak: 0, done: false, busy: false, said: 'start' });
    renderAll();
  }

  init();
  renderAll();
})();
