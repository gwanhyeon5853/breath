/* BREATH — 한국어: 검색(js/search.js)에 새로 들어간 이름과 찾는 말.
 * 찾는 말 줄은 화면에 나오지 않아요. 비슷한 말로 찾아도 그 기능이 나오게 해 줘요(영어 원문도 그대로 찾아져요).
 * 영어 원문이 키예요. */
(function () {
  const B = window.BREATH;
  B.i18n.add('ko', {
    /* names shown in the results */
    "Mood history": "기분 기록",
    "Name your vape": "vape 이름 짓기",

    /* settings */
    "profile account my info email address login id me": "프로필 계정 내 정보 이메일 메일 주소 로그인 아이디 나",
    "name nickname username call me rename change my name": "이름 별명 닉네임 사용자 이름 부르는 이름 이름 바꾸기 이름 변경",
    "age group how old teen adult under 18 minor 14 17 18+": "나이 나이대 연령 연령대 몇 살 청소년 성인 어른 미성년자 만 14세 17세 18세 이상",
    "display language korean english translate switch language": "화면 언어 디스플레이 언어 언어 설정 한국어 영어 번역 언어 바꾸기 언어 변경",
    "display mode dark light theme night screen brightness colours": "화면 모드 디스플레이 다크 모드 라이트 모드 어두운 화면 밝은 화면 어둡게 밝게 테마 밤 야간 모드 화면 밝기 색",
    "retake questions again redo getting started answers change answers": "질문 다시 하기 다시 답하기 처음 질문 시작 질문 답 바꾸기 답변 수정",
    "reminder time what time hour clock when": "알림 시간 몇 시 시각 시간 설정 언제",
    "demo mode rule based offline ai connected server api key": "데모 모드 체험 모드 규칙 기반 오프라인 ai 연결 서버 api 키 인공지능",
    "download export backup my data file json copy save": "내려받기 다운로드 내보내기 백업 내 데이터 파일 저장 복사 보관",
    "clear chat conversation history messages erase coach": "대화 지우기 채팅 지우기 대화 기록 채팅 기록 메시지 삭제 코치 대화 비우기",
    "reset journey records check-ins start over wipe initialise": "초기화 리셋 여정 기록 체크인 기록 처음부터 지우기 기록 삭제 데이터 초기화",
    "delete account remove everything close account leave withdraw": "계정 삭제 탈퇴 회원 탈퇴 계정 지우기 모두 삭제 데이터 삭제 그만 쓰기",
    "made by credits who made maker designer developer": "만든 사람 만든이 제작자 개발자 디자이너 크레딧 누가 만들었는지",
    "sample data demo example test fill three weeks": "예시 데이터 샘플 데이터 체험 데모 테스트 채우기 3주 견본",
    "log out logout sign out leave": "로그아웃 로그 아웃 나가기 계정 나가기 접속 종료",

    /* my journey */
    "quit date start date when I started day one change date": "금연일 끊은 날 끊는 날 시작일 시작 날짜 시작한 날 첫날 날짜 바꾸기 디데이",
    "goal days target how many days aim": "목표 목표 일수 며칠 목표일 기간",
    "weekly spend money cost price how much a week saved won": "일주일 금액 주간 지출 돈 비용 가격 한 주에 얼마 아낀 돈 원 용돈",
    "vape-free days how many days count streak total days": "안 피운 날 금연 일수 며칠째 날짜 세기 연속 일수 총 일수",
    "longest stretch best streak record": "가장 긴 기록 최장 연속 최고 기록 최장 기록",
    "weekly progress this week chart graph week": "주간 진행 이번 주 한 주 주간 그래프 차트 일주일",
    "mood history feelings emotions last 30 days month": "기분 기록 감정 기분 변화 감정 기록 최근 30일 한 달",
    "insights patterns what helps analysis trends": "분석 패턴 인사이트 도움 된 것 경향 흐름",
    "recent activity history what I did log timeline": "최근 활동 활동 기록 한 일 활동 내역 지난 기록",
    "milestones next milestone day 1 3 7 30 goals": "이정표 다음 목표 고비 1일 3일 7일 30일 중간 목표",

    /* the daily check-in */
    "mood feeling emotion how I feel check-in mood": "기분 감정 오늘 기분 어떤지 느낌 마음 상태",
    "difficulty how hard was it easy difficult scale": "어려움 힘들었는지 난이도 쉬움 힘듦 얼마나 힘들었는지",
    "cravings urges how many times triggers what was going on": "갈망 욕구 충동 피우고 싶음 몇 번 계기 트리거 무슨 일",
    "what helped coping tools helpful": "도움 된 것 도움이 된 일 버틴 방법 견딘 방법",
    "improve tomorrow better next time note one line": "내일 나아질 점 개선 다음에 더 잘하기 메모 한 줄",

    /* home */
    "features shortcuts all features quick links buttons menu panel": "기능 바로가기 모든 기능 전체 기능 빠른 링크 버튼 모음",
    "checklist today to do routine small steps tasks list": "체크리스트 오늘 할 일 할일 루틴 작은 일 목록 해야 할 일",
    "vape character hp d-day card home character crack": "캐릭터 vape 캐릭터 체력 hp 디데이 카드 금 홈 캐릭터",
    "journey ring progress percent goal money kept pocket": "여정 고리 진행률 퍼센트 목표 아낀 돈 주머니 남은 날",
    "insight tip pattern hint": "인사이트 팁 패턴 힌트 알아낸 것",
    "did you know fact of the day trivia": "알고 있었나요 오늘의 사실 상식 사실",

    /* craving SOS */
    "talk it through vent chat say how I feel talk now": "이야기하기 털어놓기 말하기 대화 지금 얘기 하소연",

    /* my vape */
    "vape name call it puff rename character name": "vape 이름 이름 짓기 이름 붙이기 퍼프 캐릭터 이름 이름 바꾸기",
    "type shape model device pod disposable box mod pen kit tube tank": "종류 모양 기기 모델 팟 일회용 박스 모드 펜 튜브 탱크 기계",
    "body colour color main colour paint solid": "몸통 색 바디 색 색깔 색상 단색 기본 색 칠하기",
    "two-tone two colours gradient ombre mix": "투톤 두 가지 색 두 색 그라데이션 섞인 색",
    "custom colour picker any colour mix your own": "직접 색 고르기 원하는 색 색 섞기 컬러 피커 나만의 색",
    "detail colour accent band button ring": "디테일 색 포인트 색 띠 버튼 링 장식 색",
    "pattern finish stripes hearts marble holographic glitter texture": "무늬 패턴 마감 줄무늬 하트 대리석 홀로그램 반짝이 질감 꾸미기",
    "ice menthol cool icy cold finish": "아이스 얼음 멘솔 시원한 차가운 쿨",
    "k.o. ko knock out shatter smash win final": "케이오 ko k.o. 쓰러뜨리기 부수기 산산조각 승리 마지막",
    "surprise me random shuffle design any": "아무거나 랜덤 무작위 섞기 디자인 추천 골라 줘",
    "approach stop completely cut down first reduce quit style": "접근 방식 방법 한 번에 끊기 완전히 끊기 줄이기 먼저 줄이기 끊는 방법",
    "daily limit times a day how many cut down limit": "하루 한도 하루 제한 하루에 몇 번 횟수 줄이기 제한",
    "3d up close zoom look closely spin big": "3d 크게 보기 가까이 보기 확대 돌려 보기 자세히 보기",

    /* learn */
    "search articles find read topic keyword": "글 검색 글 찾기 읽을거리 주제 검색어",
    "saved articles bookmarks read later favourites favorites": "저장한 글 북마크 나중에 읽기 즐겨찾기 저장",
    "videos news links watch read outside sources youtube": "영상 동영상 뉴스 링크 보기 읽기 바깥 자료 출처 유튜브 기사",

    /* support */
    "talk to a person counselor quit line phone call 1544-9030 clinic": "사람과 이야기 상담사 금연상담전화 전화 상담 1544-9030 금연클리닉 보건소",
    "struggling emotionally crisis depressed hopeless self-harm suicide mental health 109 1388": "마음이 힘들 때 위기 우울 우울해 절망 자해 자살 정신 건강 109 1388 마음 상담",
    "prepare conversation doctor counselor summary my records questions to ask appointment": "상담 준비 대화 준비 의사 상담사 요약 내 기록 물어볼 질문 진료 병원",
    "outside korea abroad international us uk smokefree nhs who": "해외 외국 국제 미국 영국 한국 밖",
    "moments celebrate badges earned proud": "축하할 순간 배지 받은 배지 자랑 축하",
    "people around you friends family tell someone ask for help check in on me": "주변 사람 친구 가족 누군가에게 말하기 도움 요청 챙겨 달라고 하기",
    "my reasons why quit motivation add reason write": "나의 이유 끊는 이유 왜 끊는지 동기 이유 추가 이유 적기",
    "letter future self write note diary private": "편지 미래의 나 미래의 나에게 쓰기 메모 일기 나만 보기",
    "stories from others experiences other people": "다른 사람 이야기 다른 사람 경험 경험담 후기",

    /* the teen guide */
    "thoughts keep quiet embarrassed should do it alone will get in trouble": "말 못 하는 이유 창피 부끄러움 혼자 해야 혼날까 봐 걱정 생각",
    "private on my own secretly without telling anyone shared phone": "혼자 할 수 있는 것 몰래 비밀 아무에게도 말하지 않고 공용 폰 같이 쓰는 폰",
    "tell someone trusted adult parents teacher school nurse who could it be": "누군가에게 말하기 믿을 만한 어른 부모님 엄마 아빠 선생님 보건 선생님 누구에게",
    "what to say words how to tell parents script copy": "뭐라고 말할지 할 말 부모님께 말하는 법 말할 문장 복사",
    "youth line 1388 youth counseling center school counseling room": "청소년전화 1388 청소년상담복지센터 학교 상담실 보건실 상담",
    "slip failed again relapse start again teen": "다시 피웠어도 실패 아님 실수 다시 시작 또 피웠어",
  });
})();
