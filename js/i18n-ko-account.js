/* BREATH — 한국어 (계정 · 기기 간 동기화 · 만 14세 이상 안내)
 *
 * 영어 원문을 키로 쓰는 사전이에요. 서버 연결(config의 apiBase)이 켜졌을 때만 보이는 문장도 여기에 있어요.
 * 변수({who}, {h}) 뒤에는 조사를 붙이지 않고, 변수 값 쪽에서 조사까지 포함해 번역해요.
 */
(function () {
  const B = window.BREATH;
  B.i18n.add('ko', {
    /* ---- 만 14세 이상 안내 ---- */
    "BREATH is for ages 14 and older for now.": "BREATH는 아직 만 14세 이상만 이용할 수 있어요.",
    "BREATH is for ages 14 and older for now. We never ask for your birth date.": "BREATH는 아직 만 14세 이상만 이용할 수 있어요. 생년월일은 묻지 않아요.",
    "We can’t create an account for you yet. If you’d like to talk to someone, the youth line 1388 is free, any time — or ask a parent or a school nurse.": "아직 계정을 만들어 드릴 수 없어요. 이야기를 나누고 싶다면 청소년전화 1388(무료, 24시간)이나 부모님, 학교 보건 선생님께 도움을 청해 보세요.",
    "BREATH is for ages 14 and older for now. If you’re younger, a parent, a school nurse or the youth line 1388 can help.": "BREATH는 아직 만 14세 이상만 이용할 수 있어요. 더 어리다면 부모님이나 학교 보건 선생님, 청소년전화 1388이 도와줄 수 있어요.",
    "We don’t yet have a way to ask a parent or guardian for permission, so we can’t create accounts for anyone under 14. If you’re younger, a parent, a school nurse or the youth line 1388 can help.": "아직 보호자의 동의를 받는 방법이 없어서, 만 14세 미만은 계정을 만들 수 없어요. 더 어리다면 부모님이나 학교 보건 선생님, 청소년전화 1388이 도와줄 수 있어요.",
    "Under 14": "만 14세 미만",
    "Ages 14–17": "만 14–17세",
    "Ages 18+": "만 18세 이상",
    "Please choose your age group.": "연령대를 선택해 주세요.",
    "BREATH can’t be used by anyone under 14 yet.": "BREATH는 아직 만 14세 미만은 이용할 수 없어요.",
    "It can be your private first step — it isn’t meant to replace people. If things ever feel too heavy, 청소년전화 1388 is free and open 24 hours.": "혼자 내딛는 조용한 첫걸음일 뿐, 사람을 대신하려는 게 아니에요. 너무 버겁게 느껴질 땐 청소년전화 1388(무료, 24시간)이 있어요.",

    /* ---- 가입 · 로그인 ---- */
    "Your account is saved securely, so you can log in from any device.": "내 계정이 안전하게 저장돼서 어느 기기에서든 로그인할 수 있어요.",
    "I agree that BREATH saves the health-related information I enter (check-ins, mood, cravings, vaping habits) on its server, so I can use it on my other devices. I can withdraw this at any time by deleting my account.": "내가 입력하는 건강 관련 정보(체크인, 기분, 충동, 사용 습관)를 다른 기기에서도 쓸 수 있도록 BREATH 서버에 저장하는 것에 동의해요. 계정을 삭제하면 언제든 이 동의를 철회할 수 있어요.",
    "Please agree to both consents to continue.": "계속하려면 두 가지 동의에 모두 체크해 주세요.",
    "There’s no password reset yet, so please keep your password somewhere safe.": "아직 비밀번호 재설정이 없으니, 비밀번호를 안전한 곳에 적어 두세요.",

    /* ---- 서버 오류 메시지 ---- */
    "We couldn’t reach the server. Check your connection and try again.": "서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.",
    "Please log in again.": "다시 로그인해 주세요.",
    "Too many tries. Please wait a few minutes and try again.": "시도가 너무 많았어요. 몇 분 뒤에 다시 해 주세요.",
    "Too many requests. Please wait a moment.": "요청이 너무 많아요. 잠시 후에 다시 해 주세요.",
    "Something went wrong. Please try again.": "문제가 생겼어요. 다시 시도해 주세요.",
    "That’s too much data.": "데이터가 너무 많아요.",

    /* ---- 앱 셸 · 내 데이터는 어디에? ---- */
    "Saved to your account": "내 계정에 저장됨",
    "Where is my data?": "내 데이터는 어디에 있나요?",
    "Saved to your account.": "내 계정에 저장돼요.",
    "Your check-ins, plan and vape character are saved on BREATH’s server a moment after each change, so you can log in from any device and continue.": "체크인, 플랜, 내 전담 캐릭터는 바꿀 때마다 잠시 뒤 BREATH 서버에 저장돼서, 어느 기기에서든 로그인해 이어서 쓸 수 있어요.",
    "Coach chats stay on this device.": "코치와의 대화는 이 기기에만 남아요.",
    "They are never sent to the server.": "서버로 전송되지 않아요.",
    "Only you.": "나만 볼 수 있어요.",
    "We don’t sell your records, use them for advertising or share them with anyone.": "기록을 팔거나 광고에 쓰거나 다른 누구와도 공유하지 않아요.",
    "No password reset yet.": "아직 비밀번호 재설정이 없어요.",
    "BREATH doesn’t send emails, so please keep your password somewhere safe.": "BREATH는 이메일을 보내지 않으니 비밀번호를 안전한 곳에 적어 두세요.",
    "You’re in control.": "선택은 내가 해요.",
    "Download or delete everything in Settings. Logging out removes the copy from this device.": "설정에서 모든 데이터를 내려받거나 삭제할 수 있어요. 로그아웃하면 이 기기에 있는 사본이 지워져요.",
    "Guest sessions stay here.": "게스트로 둘러보면 이 기기에만 남아요.",
    "As a guest, your check-ins and chats are saved only in this browser, on this device. If you clear your browser data or switch devices, they won’t follow you. Create an account to keep them across devices.": "게스트로 쓰면 체크인과 대화가 이 기기의 이 브라우저에만 저장돼요. 브라우저 데이터를 지우거나 기기를 바꾸면 따라오지 않아요. 계정을 만들면 기기를 바꿔도 이어서 쓸 수 있어요.",

    /* ---- 설정 ---- */
    "Nickname, email (to log in) and age group — saved on BREATH’s server": "닉네임, 이메일(로그인용), 연령대 — BREATH 서버에 저장돼요",
    "Onboarding answers and your plan — saved to your account": "온보딩 답변과 나의 플랜 — 내 계정에 저장돼요",
    "Start date, goal, fresh starts, optional weekly spend — saved to your account": "시작 날짜, 목표, 다시 시작한 기록, 선택 입력인 주간 금액 — 내 계정에 저장돼요",
    "Daily check-ins and SOS sessions — saved to your account": "하루 체크인과 SOS 세션 — 내 계정에 저장돼요",
    "Your chat with the coach — stays on this device only": "코치와의 대화 — 이 기기에만 남아요",
    "Reasons, letter to future self, saved articles — saved to your account": "이유, 미래의 나에게 쓰는 편지, 저장한 글 — 내 계정에 저장돼요",
    "Your account is saved on BREATH’s server, so you can log in from any device. Your chats with the coach stay on this device.": "내 계정은 BREATH 서버에 저장돼서 어느 기기에서든 로그인할 수 있어요. 코치와의 대화는 이 기기에만 남아요.",
    "Used only to add extra care in the coach and community. BREATH is for ages 14 and older for now.": "코치와 커뮤니티에서 더 세심하게 배려하는 데에만 써요. BREATH는 아직 만 14세 이상만 이용할 수 있어요.",
    "Permanent. Removes everything BREATH holds about you — on the server and on this device.": "영구적이에요. 서버와 이 기기에 있는 나에 대한 모든 정보가 삭제돼요.",
    "Everything BREATH holds about you — on the server and on this device — will be permanently deleted. Consider downloading your data first.": "서버와 이 기기에 있는 나에 대한 모든 정보가 영구적으로 삭제돼요. 먼저 데이터를 다운로드해 두는 것도 좋아요.",
    "BREATH · early version · offers general information and self-help tools, not medical advice.": "BREATH · 초기 버전 · 일반적인 정보와 스스로 돕는 도구를 제공하며, 의학적 조언은 아니에요.",

    /* ---- 다른 화면의 저장 위치 문구 ---- */
    "Private. Saved only to your account.": "비공개예요. 내 계정에만 저장돼요.",
    "Your character is saved to your account. The look is cosmetic and the game never claims anything medical — your real progress is what counts.": "캐릭터는 내 계정에 저장돼요. 모습은 꾸미기일 뿐이고, 게임은 의학적인 말을 하지 않아요. 중요한 건 내가 이뤄 낸 실제 진행이에요.",
    "Only used to show how much you’ve kept. Saved to your account. Currency is up to you.": "아낀 금액을 보여 주는 데에만 써요. 내 계정에 저장되고, 통화 단위는 마음대로 정하세요.",
    "That feeling is more common than you’d think. You can start here, quietly — no real name, no school, no one watching. Nobody at school, at home or among your friends can see what you do here.": "그런 마음은 생각보다 훨씬 흔해요. 여기서는 조용히 시작할 수 있어요. 실명도, 학교도, 지켜보는 사람도 없어요. 학교에서도, 집에서도, 친구들도 여기서 내가 하는 일을 볼 수 없어요.",
    "No real name, school or phone number. Nobody at school, at home or among your friends can see what you do here.": "실명도, 학교도, 전화번호도 필요 없어요. 학교에서도, 집에서도, 친구들도 여기서 내가 하는 일을 볼 수 없어요.",
    "As a guest, BREATH keeps your records in this browser only. If other people use this device, open BREATH in a private window (your records disappear when you close it) — and if you have an account, use Log out when you’re done, which also removes your records from this device. The “Leave quickly” button at the top takes you off this page instantly.": "게스트로 쓸 때 BREATH는 내 기록을 이 브라우저에만 보관해요. 다른 사람이 이 기기를 쓴다면 시크릿(비공개) 창에서 BREATH를 열어 주세요(창을 닫으면 기록이 사라져요). 계정이 있다면 다 쓴 뒤 로그아웃하세요. 로그아웃하면 이 기기에 있는 내 기록도 함께 지워져요. 위쪽의 “빠르게 나가기” 버튼을 누르면 이 페이지에서 바로 벗어나요.",

    /* ---- 개인정보 처리방침 ---- */
    "Only what you enter: a nickname, an email address (to log in), your age group (14–17 or 18+), your onboarding answers, daily check-ins, checklist ticks, SOS sessions, the look and name you give your vape character, and personal notes such as reasons for quitting.": "내가 직접 입력한 것만 다뤄요. 닉네임, 이메일 주소(로그인용), 연령대(만 14–17세 또는 만 18세 이상), 온보딩 답변, 하루 체크인, 체크리스트 체크 기록, SOS 세션, 내 전담 캐릭터의 모습과 이름, 그리고 금연하려는 이유 같은 개인 메모예요.",
    "{who} are saved on BREATH’s own server, and also kept in this browser so the app feels instant. Logging out removes the copy from this device.": "{who} BREATH의 자체 서버에 저장되고, 앱이 빠르게 반응하도록 이 브라우저에도 함께 보관돼요. 로그아웃하면 이 기기에 있는 사본은 지워져요.",
    "If you create an account, your records": "계정을 만들면 내 기록은",
    "{who} everything stays in this browser on your device and nothing is sent anywhere. Clearing your browser data removes it.": "{who} 모든 것이 내 기기의 이 브라우저에만 남고 어디로도 전송되지 않아요. 브라우저 데이터를 지우면 사라져요.",
    "If you only explore as a guest,": "게스트로 둘러보기만 하면",
    "Your conversations with the coach are never saved on the server — they stay on your device.": "코치와의 대화는 서버에 저장되지 않아요. 내 기기에만 남아요.",
    "If you create an account": "계정을 만들면",
    "{h} your nickname, your email, a scrambled one-way version of your password (we can’t read your password), your age group, the time you agreed, and the records you enter — onboarding answers, check-ins, mood, urges, your plan and your vape character.": "{h} 닉네임, 이메일, 비밀번호를 되돌릴 수 없게 뒤섞은 값(비밀번호 자체는 우리도 읽을 수 없어요), 연령대, 동의한 시각, 그리고 내가 입력하는 기록 — 온보딩 답변, 체크인, 기분, 충동, 나의 플랜, 내 전담 캐릭터예요.",
    "What we keep:": "보관하는 것:",
    "{h} so you can log in and continue on any device. Nothing else.": "{h} 로그인하고 어느 기기에서든 이어서 쓰기 위해서예요. 다른 목적은 없어요.",
    "Why:": "이용 목적:",
    "{h} Mood, urges and vaping habits can count as sensitive health information. We save them only because you agree to it separately when you sign up. You can withdraw that agreement at any time by deleting your account.": "{h} 기분, 충동, 사용 습관은 민감한 건강 정보에 해당할 수 있어요. 가입할 때 따로 동의해 주셨기 때문에만 저장해요. 계정을 삭제하면 언제든 그 동의를 철회할 수 있어요.",
    "Health-related information.": "건강 관련 정보.",
    "{h} Only you can see your records in the app. We don’t sell them, use them for advertising or analytics, or share them with anyone. Whoever runs the server (the developer) can technically reach the database for maintenance.": "{h} 앱에서는 나만 내 기록을 볼 수 있어요. 기록을 팔거나 광고·분석에 쓰거나 다른 누구와도 공유하지 않아요. 다만 서버를 운영하는 사람(개발자)은 유지·관리를 위해 기술적으로 데이터베이스에 접근할 수 있어요.",
    "Who can see it.": "누가 볼 수 있나요?",
    "{h} Until you delete your account. Deleting it (Settings → Delete my account and all data) removes it from the server right away. Backup copies disappear within 14 days.": "{h} 계정을 삭제할 때까지예요. 삭제하면(설정 → 계정과 모든 데이터 삭제) 서버에서 바로 지워지고, 백업 사본은 14일 안에 사라져요.",
    "How long we keep it.": "보관 기간.",
    "{h} There is no password reset yet, because we don’t send emails. Please keep your password somewhere safe.": "{h} 이메일을 보내지 않기 때문에 아직 비밀번호 재설정은 없어요. 비밀번호는 꼭 안전한 곳에 적어 두세요.",
    "No password reset.": "비밀번호 재설정 없음.",
    "Where the server is: {where}.": "서버 위치: {where}.",
  });
})();
