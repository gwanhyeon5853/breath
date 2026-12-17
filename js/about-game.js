/* BREATH — about page, section 02: "Meet your vape", a playground in real 3D.
 *
 * It is the My Vape game from the app, shrunk to a 10-day goal so it can be played in a minute, and it follows the SAME rules:
 *   HP = 10 per goal day · each day that passes −7 · each checklist item ticked −1 (3 a day) · goal day → K.O.
 * What you see is the real thing: the character is the app's 3D vape (js/vape3d.js — drag it round, tap it for a trick), the flavour you pick is a 3D fruit that stands next
 * beside it (js/fruit3d.js — all 54 flavours, also used as the picture on each button), the shape and colour change the model on the spot, every tick makes it wobble and
 * crack, and on the goal day it bursts into pieces that fall and pile up. Where WebGL is not available (or data saver is on) the flat drawing of the app (js/vape-art.js)
 * stands in, with the same buttons and the same rules. Nothing here is saved or sent anywhere. Everything is rule-based (no AI).
 *
 * The section is one pinned story (see js/about-tour.js): the picture stays, and the words/pickers change step by step — intro · type · flavour · colour · play.
 */
(function () {
  'use strict';
  const B = window.BREATH; const A = B && B.vapeArt;
  const stage = document.getElementById('g-stage'), sec = document.getElementById('meet');
  if (!A || !stage || !sec) return;
  const $ = (id) => document.getElementById(id);
  const el = { char: $('g-char'), flat: null, tag: $('g-tag'), say: $('g-say'), ko: $('g-ko'), mood: $('g-mood'), sticker: $('g-sticker'), win: $('g-win'), play: $('g-play'), name: $('g-name'),
    shapes: $('g-shapes'), sw: $('g-sw'), tabs: $('g-tabs'), fl: $('g-fl'), flName: $('g-fl-name'), ice: $('g-ice'), rand: $('g-rand'), list: $('g-list'), next: $('g-next'), reset: $('g-reset'), hint: $('g-hint') };
  const reduce = () => B.u.reduceMotion();

  const GOAL = 10, DAY_HP = 7, HP_DAY = 10, MAX = GOAL * HP_DAY, PER_DAY = 3;
  const COLOURS = ['Black', 'Pearl', 'Ruby', 'Coral', 'Tangerine', 'Sunny', 'Leaf', 'Mint', 'Aqua', 'Blue', 'Violet', 'Hot Pink'];

  /* ---------- words (Korean is the page default; English is swapped in with the language button) ---------- */
  const T = {
    ko: {
      sticker: '체험판 · 목표 {n}일', mood: '기분: {m}', defeated: '쓰러짐',
      stages: ['자신만만', '조금 긴장', '걱정', '겁먹음', '어지러움', '부서지기 직전'],
      shapes: { dbox: '일회용 박스', dpen: '일회용 펜', pod: '팟', podmod: '팟 모드', boxmod: '박스 모드', pen: '펜 키트', tube: '튜브 모드' },
      colours: { Black: '검정', Pearl: '펄 화이트', Ruby: '루비 레드', Coral: '코랄', Tangerine: '귤색', Sunny: '선샤인 옐로', Leaf: '리프 그린', Mint: '민트', Aqua: '아쿠아', Blue: '파랑', Violet: '바이올렛', 'Hot Pink': '핫핑크' },
      groups: { berry: '베리', citrus: '시트러스', tropical: '트로피컬', orchard: '사과·복숭아', melon: '멜론·포도', mix: '믹스', classic: '클래식' },
      flavors: { strawberry: '딸기', blueberry: '블루베리', 'blue-razz': '블루 라즈베리', raspberry: '라즈베리', blackberry: '블랙베리', cranberry: '크랜베리', berry: '베리', lemon: '레몬', lime: '라임', orange: '오렌지', grapefruit: '자몽', mandarin: '귤', yuzu: '유자', citrus: '시트러스',
        mango: '망고', pineapple: '파인애플', banana: '바나나', coconut: '코코넛', guava: '구아바', 'passion-fruit': '패션프루트', lychee: '리치', papaya: '파파야', 'dragon-fruit': '용과', kiwi: '키위', tropical: '트로피컬', apple: '사과', 'green-apple': '청사과', pear: '배', peach: '복숭아',
        apricot: '살구', plum: '자두', cherry: '체리', fig: '무화과', persimmon: '감', pomegranate: '석류', melon: '수박', cantaloupe: '칸탈로프 멜론', honeydew: '허니듀 멜론', 'korean-melon': '참외', grape: '포도', 'green-grape': '청포도', 'shine-muscat': '샤인머스캣',
        fruit: '믹스 과일', 'strawberry-banana': '딸기 바나나', 'mango-peach': '망고 복숭아', 'strawberry-kiwi': '딸기 키위', 'pineapple-coconut': '파인애플 코코넛', mint: '민트', menthol: '멘솔', tobacco: '담배 향', coffee: '커피', vanilla: '바닐라 / 디저트', cola: '콜라', other: '기타 / 잘 모르겠어요' },
      ice: '아이스', flavour: '맛', flavourGroups: '맛 종류',
      name: '이름', namePh: '내 vape 이름 (예: Puff)', shape: '종류', colour: '색', rand: '아무거나 골라 보기',
      dday: 'D-{n}', dd: 'D-DAY', day: '{g}일 중 {d}일째', left: '{n}일 남았어요', hp: 'HP',
      s1: '오늘의 한 방', s2: '지금까지', s3: '연속', times: '{n}번', days: '{n}일',
      next: '하루 보내기', nextLast: '마지막 날 보내기!', again: '다시 해 보기', reset: '처음부터',
      hintIdle: '실제 앱에서는 하루가 진짜 하루예요. 여기서는 버튼을 눌러 건너뛰어요.',
      hintReady: '오늘 체크리스트 완료! 이제 하루를 보내 볼까요?',
      hintBusy: '…',
      start: '안녕! 난 네가 떠나보낼 전담이야. 모양·맛·색을 골라 줘!',
      lines: ['난 아직 쌩쌩해. 해볼 테면 해 봐!', '어… 방금 금 간 거 아니야?', '흔들려… 네가 하는 게 먹히고 있어.', '아야! 나 부서지고 있어. 멈추지 마!', '어지러워… 거의 다 왔어, 힘내!', '이제 끝이야. 한 번만 더!'],
      hit: ['윽!', '아야!', '컥, 방금 건 아팠어.'],
      dayEnd: '하루 끝! 내 HP가 {n} 줄었어.', allDone: '오늘 체크리스트 완료! 이제 하루를 보내 봐.',
      win: 'K.O.! 산산조각 났어. 이건 다 네가 해낸 거야.',
      winT: '{name} 격파 성공!', winD: '실제 앱에서는 이 순간이 내 목표일에 와요. 배지 ‘전담 격파’도 받아요.',
      go: '내 vape 진짜로 만나기', cta: '가입 없이 데모로 바로 만들어 볼 수 있어요.',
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
      groups: { berry: 'Berries', citrus: 'Citrus', tropical: 'Tropical', orchard: 'Orchard', melon: 'Melon & grape', mix: 'Mixes', classic: 'Classic' },
      flavors: null,                       // English names come straight from the art file
      ice: 'Ice', flavour: 'Flavour', flavourGroups: 'Flavour groups',
      name: 'Name', namePh: 'Name your vape (e.g. Puff)', shape: 'Type', colour: 'Colour', rand: 'Surprise me',
      dday: 'D-{n}', dd: 'D-DAY', day: 'Day {d} of {g}', left: '{n} days to go', hp: 'HP',
      s1: 'Hits today', s2: 'Total hits', s3: 'Streak', times: '{n}', days: '{n}d',
      next: 'End the day', nextLast: 'Last day — go!', again: 'Play again', reset: 'Start over',
      hintIdle: 'In the real app a day is a real day. Here you just press the button to skip ahead.',
      hintReady: 'Checklist done for today! Ready to end the day?',
      hintBusy: '…',
      start: 'Hi! I’m the vape you’re leaving behind. Pick my shape, flavour and colour!',
      lines: ['I’m still fresh. Go on, try me!', 'Hey… was that a crack?', 'I’m wobbling… what you’re doing works.', 'Ow! I’m falling apart. Don’t stop!', 'Dizzy… you’re so close, keep going!', 'This is it. One more push!'],
      hit: ['Ugh!', 'Ow!', 'Oof, that one hurt.'],
      dayEnd: 'Day over! I lost {n} HP.', allDone: 'Checklist done for today! Now let the day pass.',
      win: 'K.O.! I’m in pieces. You did this.',
      winT: 'You beat {name}!', winD: 'In the real app this moment comes on your own goal day — and you earn the “Vape Shattered” badge.',
      go: 'Meet your vape for real', cta: 'You can build it right away in the demo — no sign-up.',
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
  const S = { design: 'podmod', color: '#3F7BE8', accent: '#FFFFFF', pattern: 'stripes', flavor: 'blueberry', ice: false, name: '', group: 'berry',
    day: 0, hits: 0, today: [false, false, false], streak: 0, done: false, busy: false, said: 'start' };
  let stopShatter = null, v3 = null, v3Busy = false, v3Fail = false;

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

  /* ---------- the character: the 3D model when we have it, the flat drawing otherwise ---------- */
  function draw(extra) {
    if (stopShatter) return;
    if (v3) { if (!S.done) v3.update(opts({ anim: false })); return; }
    el.flat.innerHTML = S.done ? A.pile(opts({ dmg: 1, anim: false })) : A.svg(opts(extra));
  }
  function pop(text, fly) {
    const p = document.createElement('span');
    p.className = 'vh-pop' + (fly ? ' vh-pop-fly' : ''); p.textContent = text; p.setAttribute('aria-hidden', 'true');
    if (fly) { const r = fly.getBoundingClientRect(); p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.top - 4) + 'px'; document.body.appendChild(p); }
    else stage.appendChild(p);
    setTimeout(() => p.remove(), 1300);
  }

  function mount3d() {
    if (v3 || v3Busy || v3Fail) return;
    if (!(B.vape3d && B.vape3d.available())) { v3Fail = true; return; }
    v3Busy = true;
    B.vape3d.mount({ host: el.char, opts: opts({ anim: false }), tint: S.color, studio: true, className: 'mv-canvas', calm: reduce(), isAlive: () => !v3 }).then((api) => {
      v3Busy = false;
      if (!api) { v3Fail = true; return; }
      v3 = api; stage.classList.add('is-3d'); el.flat.hidden = true;
      if (S.done) { api.update(opts({ dmg: 0 })); }
      api.setFruit(S.flavor, S.ice); if (!seen) api.pause(); else api.intro();
      renderChrome(); setTimeout(bakeNext, 400);
    }).catch(() => { v3Busy = false; v3Fail = true; });
  }

  /* ---------- the fruit pictures on the flavour buttons: little 3D photos, baked one at a time (the flat drawing stands in until each is ready) ---------- */
  const baked = new Set(), failed = new Set(); let baking = false;
  function paintThumb(id, url) {
    const pic = el.fl.querySelector('[data-flavor="' + id + '"] .fv-pic'); if (!pic) return;
    const img = new Image(); img.alt = ''; img.draggable = false; img.src = url; img.className = 'fv-3d'; pic.appendChild(img); requestAnimationFrame(() => pic.classList.add('is3d'));
  }
  function bakeNext() {
    if (baking || !(B.fruit3d && B.fruit3d.available()) || v3Fail) return;
    const order = A.FLAVORS.filter((f) => f.g === S.group).concat(A.FLAVORS), f = order.find((x) => !baked.has(x.id) && !failed.has(x.id));
    if (!f) return;
    baking = true;
    B.fruit3d.thumb(f.id, 144).then((url) => { baked.add(f.id); thumbUrl[f.id] = url; paintThumb(f.id, url); }, () => { failed.add(f.id); }).then(() => { baking = false; setTimeout(bakeNext, 40); });
  }
  const thumbUrl = {};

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
  }
  function renderChrome() {
    const w = tx();
    el.sticker.textContent = fmt(w.sticker, { n: GOAL });
    el.mood.textContent = fmt(w.mood, { m: S.done ? w.defeated : w.stages[stageNow()] });
    el.tag.innerHTML = '<b></b><small></small>'; el.tag.firstChild.textContent = nameOf(); el.tag.lastChild.textContent = flavName(S.flavor, S.ice);
    el.rand.textContent = w.rand;
    stage.classList.toggle('is-busy', S.busy);
    el.reset.textContent = w.reset;
    const last = S.day >= GOAL - 1;
    el.next.textContent = S.done ? w.again : (last ? w.nextLast : w.next);
    el.next.classList.toggle('ready', !S.done && S.today.every(Boolean));
    el.hint.textContent = S.busy ? w.hintBusy : (S.today.every(Boolean) && !S.done ? w.hintReady : w.hintIdle);
    el.next.disabled = S.busy;
    el.play.hidden = S.done; el.win.hidden = !S.done;
    if (S.done) {
      el.win.innerHTML = '<h4></h4><p></p><div class="a-actions"><button type="button" class="gbtn" data-act="again"></button><a class="gbtn gbtn-ghost" href="../index.html#/try"></a></div><p class="a-hint"></p>';
      el.win.querySelector('h4').textContent = fmt(w.winT, { name: nameOf() });
      el.win.querySelector('p').textContent = w.winD;
      el.win.querySelector('[data-act]').textContent = w.again;
      el.win.querySelector('a').textContent = w.go;
      el.win.querySelector('.a-hint').textContent = w.cta;
    }
    // type · colour · flavour pickers
    el.name.placeholder = w.namePh; el.name.setAttribute('aria-label', w.name);
    el.shapes.setAttribute('aria-label', w.shape); el.sw.setAttribute('aria-label', w.colour); el.fl.setAttribute('aria-label', w.flavour); el.tabs.setAttribute('aria-label', w.flavourGroups);
    el.shapes.querySelectorAll('[data-design]').forEach((b) => { const n = w.shapes[b.dataset.design]; b.setAttribute('aria-label', n); b.setAttribute('aria-checked', String(b.dataset.design === S.design)); b.querySelector('.lb').textContent = n; });
    el.sw.querySelectorAll('[data-color]').forEach((b) => { b.setAttribute('aria-checked', String(b.dataset.color.toLowerCase() === S.color.toLowerCase())); const cn = w.colours[b.dataset.cn] || b.dataset.cn; b.title = cn; b.setAttribute('aria-label', cn); });
    el.tabs.querySelectorAll('[data-group]').forEach((b) => { b.textContent = w.groups[b.dataset.group] || b.dataset.group; b.setAttribute('aria-selected', String(b.dataset.group === S.group)); });
    el.fl.querySelectorAll('[data-flavor]').forEach((b) => { const n = flavName(b.dataset.flavor, false); b.title = n; b.setAttribute('aria-label', n); b.setAttribute('aria-checked', String(b.dataset.flavor === S.flavor)); b.querySelector('.fv-name').textContent = n; });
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

  /* ---------- the flavour grid: the buttons of the chosen group ---------- */
  function renderGrid() {
    el.fl.innerHTML = '';
    A.FLAVORS.filter((f) => f.g === S.group).forEach((f) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'g-fv'; b.dataset.flavor = f.id; b.setAttribute('role', 'radio'); b.style.setProperty('--c', f.color);
      b.innerHTML = '<span class="fv-pic">' + A.fruit(f.id, 44) + '</span><span class="fv-name"></span>';
      el.fl.appendChild(b);
      if (thumbUrl[f.id]) { paintThumb(f.id, thumbUrl[f.id]); }
    });
  }

  /* ---------- build the controls once ---------- */
  let seen = false; const html = document.documentElement;
  function init() {
    el.flat = document.createElement('div'); el.flat.className = 'a-flat'; el.char.appendChild(el.flat);
    // shapes
    A.DESIGNS.forEach((d) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'g-shape'; b.dataset.design = d.id; b.setAttribute('role', 'radio');
      b.innerHTML = '<span class="thumb"></span><span class="lb"></span>'; el.shapes.appendChild(b);
    });
    // colours: a hand-picked dozen from the app's 56
    COLOURS.forEach((n) => {
      const c = A.PALETTE.find((x) => x.name === n); if (!c) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'g-sw'; b.dataset.color = c.hex; b.dataset.cn = n; b.setAttribute('role', 'radio'); b.style.setProperty('--c', c.hex);
      el.sw.appendChild(b);
    });
    // flavour groups (tabs) and the fruit of the chosen group
    A.FLAVOR_GROUPS.forEach((g) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'g-tab'; b.dataset.group = g.id; b.setAttribute('role', 'tab'); el.tabs.appendChild(b);
    });
    S.group = A.flavorOf(S.flavor).g;
    renderGrid();
    // clicks
    el.name.addEventListener('input', () => { S.name = el.name.value; el.tag.firstChild.textContent = nameOf(); });
    el.shapes.addEventListener('click', (e) => { const b = e.target.closest('[data-design]'); if (!b) return; S.design = b.dataset.design; afterLook(); });
    el.sw.addEventListener('click', (e) => { const b = e.target.closest('[data-color]'); if (!b) return; S.color = b.dataset.color; afterLook(); });
    el.tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-group]'); if (!b) return; S.group = b.dataset.group; renderGrid(); renderChrome(); bakeNext(); });
    el.fl.addEventListener('click', (e) => { const b = e.target.closest('[data-flavor]'); if (!b) return; S.flavor = b.dataset.flavor; afterLook(); });
    el.ice.addEventListener('click', () => { S.ice = !S.ice; afterLook(); });
    el.rand.addEventListener('click', () => {
      const r = (a) => a[Math.floor(Math.random() * a.length)];
      const sw = Array.from(el.sw.querySelectorAll('[data-color]'));
      S.design = r(A.DESIGNS).id; S.color = r(sw).dataset.color; S.accent = r(A.ACCENTS).hex; S.pattern = r(A.PATTERNS.filter((x) => x.id !== 'clear')).id;
      S.flavor = r(A.FLAVORS).id; S.ice = Math.random() < 0.35; S.group = A.flavorOf(S.flavor).g; renderGrid();
      afterLook();
    });
    el.list.addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (b) tick(+b.dataset.q, b); });
    el.next.addEventListener('click', () => (S.done ? reset() : endDay()));
    el.reset.addEventListener('click', reset);
    el.win.addEventListener('click', (e) => { if (e.target.closest('[data-act="again"]')) reset(); });
    document.addEventListener('about:lang', () => { renderAll(); measureCover(); });
    /* phones: how far the sheet of words reaches up over the picture's band — the 3D canvas keeps clear of that part, so the vape's feet are never hidden */
    const sheet = sec.querySelector('.fx-sheet');
    function measureCover() {
      if (innerWidth > 900 || html.classList.contains('no-gl')) { stage.style.removeProperty('--cover'); return; }
      const s = stage.getBoundingClientRect(), r = sheet.getBoundingClientRect(); stage.style.setProperty('--cover', Math.max(22, Math.round(s.bottom - r.top) + 2) + 'px');
    }
    window.addEventListener('resize', measureCover); measureCover(); setTimeout(measureCover, 600);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureCover);
    // the 3D model is made when the section comes near, and only drawn while it is on screen
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) mount3d(); }); }, { rootMargin: '900px 0px' }).observe(sec);
      new IntersectionObserver((es) => {
        es.forEach((e) => { const first = e.isIntersecting && !seen; if (e.isIntersecting) seen = true; if (v3) { if (e.isIntersecting) { v3.resume(); if (first) v3.intro(); } else v3.pause(); } });
      }, { rootMargin: '60px 0px' }).observe(sec);
    } else { seen = true; mount3d(); }
  }
  function afterLook() {
    if (v3) v3.setFruit(S.flavor, S.ice);
    renderChrome(); draw(); thumbs();
  }

  /* ---------- playing ---------- */
  function tick(i, btn) {
    if (S.busy || S.done || S.today[i]) return;
    const before = ratio();
    S.today[i] = true; S.hits++;
    if (!reduce()) pop('−1 HP', btn);
    renderChrome(); renderHud();
    if (v3) { v3.hit(); draw(); } else draw({ hit: true, fresh0: A.crackCount(before), fresh1: A.crackCount(ratio()) });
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
    if (v3) { v3.hit(); draw(); } else draw({ hit: true, fresh0: A.crackCount(before), fresh1: A.crackCount(ratio()) });
    pop('−' + DAY_HP + ' HP');
    say('day', DAY_HP);
  }
  function knockOut() {
    S.busy = true; S.done = false;           // the pieces fly first; "done" is set when they have landed
    renderChrome(); renderHud();
    $('h-dday').textContent = tx().dd; $('h-hp').textContent = '0 / ' + MAX; $('h-bar').style.width = '0%';
    el.say.textContent = '…';
    let landed = false;      // with "reduce motion" the pieces land at once, before shatter() even returns
    const land = () => {
      landed = true; stopShatter = null; S.busy = false; S.done = true;
      renderChrome(); renderHud(); say('win');
      stage.classList.add('is-ko'); el.ko.classList.add('on');
      A.confetti(stage); if (v3) v3.cheer();
    };
    if (v3) { stopShatter = () => {}; v3.shatter(land); return; }
    const cancel = A.shatter(el.flat, opts({ dmg: 1, anim: false }), land);
    if (!landed) stopShatter = cancel;
  }
  function reset() {
    if (stopShatter) { stopShatter(); stopShatter = null; }
    stage.querySelectorAll('.vc-confetti, .vc-flash').forEach((n) => n.remove());
    stage.classList.remove('is-ko'); el.ko.classList.remove('on');
    Object.assign(S, { day: 0, hits: 0, today: [false, false, false], streak: 0, done: false, busy: false, said: 'start' });
    renderAll();
    if (v3) { v3.setFruit(S.flavor, S.ice); v3.update(opts({ anim: false })).then(() => v3 && v3.intro()); }
  }

  init();
  renderAll();
})();
