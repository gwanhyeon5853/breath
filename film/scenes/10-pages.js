/* BREATH film — the twelve pages: their words in both languages, and the pictures of the introduction page that stand over them.
 * The words are the introduction page's own wherever it has them (about/index.html, js/about.js). Times come from film/timeline.js.
 * The film's own pictures: the phone with the breathing circle and the checklist and check-in cards (scenes/20-phone.js), My Vape (scenes/30-opponent.js).
 */
(function () {
  'use strict';
  const at = TL.at, S = { x: 540, y: 655, w: 960, h: 800 };
  const page = (id, head, line, o) => PAGE(Object.assign({ id, from: at(id), to: TL.end(id), head, line }, o));
  const pic = (id, beat, actor, o) => WORLD.page(Object.assign({ actor, from: at(id, beat), slot: S }, o));

  page('what', ['전자담배 끊기를 돕는\n무료 웹사이트예요', 'A free web app to help\nyou quit vaping'], null, { instant: true, tint: '#CFEFDD' });
  pic('what', 0, 'oring');

  page('sos', ['충동이 오면\n이 버튼부터', 'Craving?\nStart here'], ['호흡 안내와 타이머, 짧은 활동이 나와요', 'Breathing, a timer, an activity'], { tint: '#FFDDD1' });
  pic('sos', 0, 'ssos');
  pic('sos', 4.27, null, { swap: 0.5 });
  /* from beat 4 of 'sos' to the end of 'today' the phone stands here (scenes/20-phone.js) */

  page('today', ['오늘의 체크리스트와\n30초 체크인', 'Today’s checklist and\na 30-second check-in'], null, { tint: '#CFEFDD' });

  page('coach', ['말하고 싶을 땐\n코치에게', 'Want to talk?\nAsk the coach'], ['사람이 아니라 정해진 규칙대로 답해요', 'Set replies, not a person'], { tint: '#CDEBE4' });
  pic('coach', 0, 'chat');

  page('journey', ['쌓인 날이\n한눈에 보여요', 'Your days add up'], ['달력, 이정표, 배지, 내 패턴', 'Milestones, badges, patterns'], { tint: '#FBEBC8' });
  pic('journey', 0, 'month');

  page('read', ['짧은 글, 청소년 가이드,\n미니 게임', 'Short reads, a teen guide,\nmini games'], ['글마다 출처를 적어 뒀어요', 'With sources to check'], { tint: '#FDEACB' });
  pic('read', 0, 'shelf');

  page('vape', ['쓰던 전담을 캐릭터로 만들고\n하루씩 이기면서 끊어요', 'Quit by beating\nyour vape character'], ['모양 7가지, 맛 54가지, 색 56가지,\n투톤 24가지, 무늬 17가지로 꾸며요', 'Its look: 7 types, 54 flavours,\n56 colours, 24 two-tones, 17 patterns'], { tint: '#D3DBD7' });
  pic('vape', -0.15, null, { swap: 0.7 });                        // the books are gone before the character stands there

  page('slip', ['중간에 피웠어도\n다시 시작하면 돼요', 'If you slip,\njust start again'], ['혼내지 않아요', 'It’s okay'], { tint: '#CFEFDD' });
  pic('slip', 0, 'again');

  page('help', ['힘들 땐\n도움을 받아요', 'Hard day?'], ['무료 상담, 내가 끊으려는 이유,\n미래의 나에게 쓰는 편지', 'Free counselling, your reasons,\na letter to yourself'], { tint: '#FFDDD1' });
  pic('help', 0, 'lines');

  page('kept', ['이름도 학교도\n묻지 않아요', 'No real name\nneeded'], ['기록은 내 기기에만 저장돼요', 'Saved only on your device'], { tint: '#CDEBE4' });
  pic('kept', 0, 'mine');

  page('start', ['끊을 날을 정하고\n하루씩 해 나가요', 'Pick a quit date,\ntake it day by day'], null, { tint: '#CFEFDD' });
  pic('start', 0, 'climb');

  page('try', ['가입 없이\n먼저 써 보세요', 'Try it before\nyou sign up'], ['gwanhyeon.kr/breath/about/\n만 14세 이상 이용할 수 있어요', 'gwanhyeon.kr/breath/about/\nFor ages 14 and up'], { dark: true, stay: true, tint: '#1D3A2E' });
  pic('try', 0, 'oring');
})();
