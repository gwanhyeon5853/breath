/* BREATH Coach engine.
 *
 * DEMO MODE (default): a rule-based coach that runs entirely on this device.
 * It is NOT a language model. It recognises common situations (craving, stress,
 * a slip, withdrawal…), answers kindly, offers concrete next steps, and uses
 * your own plan/records for personalisation.
 *
 * CONNECTED MODE: set BREATH_CONFIG.aiEndpoint (see js/config.js) to a server
 * route such as /api/coach. The API key stays on the server (api/coach.js).
 * Crisis messages are *always* handled locally first, even in connected mode.
 *
 * Safety rules (both modes): no diagnosis, no medication advice, no blame;
 * points to professionals and to 1544-9030 / nosmokeguide.go.kr when relevant.
 */
(function () {
  const B = window.BREATH;
  const u = B.u;

  const isKo = (s) => /[ㄱ-ㆎ가-힣]/.test(s);
  // answer in the language the person wrote; if there's no clear signal (emoji, "ok"…), follow the app language
  const wantsKo = (s) => isKo(s) || (B.i18n.isKo() && !/[A-Za-z]{2}/.test(s));
  const has = (s, re) => re.test(s);

  /* ---------------- intent patterns ---------------- */
  const RX = {
    crisis: { en: /(kill myself|suicid|end my life|want to die|wanna die|self[- ]?harm|hurt myself|don'?t want to (live|be here)|no reason to live)/i, ko: /(자살|죽고 ?싶|죽을래|죽어버|자해|살기 ?싫|사라지고 ?싶|목숨)/ },
    medical: { en: /(medicat|prescri|dosage|\bdose\b|varenicline|chantix|bupropion|zyban|nicotine (patch|gum|lozenge|replacement)|\bnrt\b|\bpatch(es)?\b|diagnos|chest (pain|hurts?|ache|aches|tight|tightness|pressure)|my chest|can'?t breathe|short(ness)? of breath|coughing up|my lungs?|\bdoctor\b|should i take)/i, ko: /(처방|금연약|금연 약|약 먹|약을|패치|챈틱스|바레니클린|부프로피온|진단|병원|의사|가슴이 ?(아|답|조이|뻐근)|숨이 ?(차|막|안)|기침)/ },
    risks: { en: /(what (does|do|will|would|is) (vap\w*|e-?cig\w*|nicotine|the vapor|the cloud|a vape)( actually)? (do|in|made)|(danger|risk|harm|bad|unsafe|toxic|damag|side effect)\w*[^.?!]{0,40}(vap|e-?cig|nicotine)|(vap|e-?cig)\w*[^.?!]{0,40}(danger|risk|harm|bad for|unsafe|toxic|damag|side effect|\bsafe\b)|health effects|what'?s in (a |the |my )?(vape|vapor|cloud)|is (vaping|it) (bad|safe|harmful|dangerous)|why (is|are) vap\w* bad|scare me|convince me|reasons? to (quit|stop)|why (should|do) i (have to |need to )?(quit|stop))/i, ko: /(위험|해롭|해로워|해로운|유해|부작용|몸에 ?(안 ?좋|나쁘|어떤|무슨|뭐)|건강에 ?(안 ?좋|나쁘|해|영향)|(폐|심장|뇌|몸|건강).{0,6}영향|(폐|심장|뇌|몸)에 ?(어떤|무슨|뭐)|성분|뭐가 ?들어|얼마나 ?(나쁘|해로|위험)|끊어야 ?(하는|할) ?이유|왜 ?끊어야|겁 ?좀|겁주)/ },
    symptom: { en: /(chest (pain|hurts?|ache|aches|tight|tightness|pressure)|my chest|can'?t breathe|short(ness)? of breath|coughing up|wheez|my (chest|lungs?|heart) (hurt|ache|feel|is)|\bhurts?\b|\bdoctor\b|medicat|prescri|diagnos)/i, ko: /(가슴이 ?(아|답|조이|뻐근)|숨이 ?(차|막|안)|기침|병원|의사|처방|진단|아파|아픈|아프)/ },
    teen: { en: /(\bi'?m (1[0-7])\b|\bi am (1[0-7])\b|high school|middle school|my (mom|dad|parents)|under 18|\bteen)/i, ko: /(중학생|고등학생|청소년|학교|부모님|엄마가|아빠가)/ },
    slip: { en: /(slip(ped)?\b|relaps|i vaped|gave in|caved|broke (my|the)|failed|couldn'?t follow|didn'?t follow|messed up|screwed up|fell off|start over|restart|hit a wall)/i, ko: /(폈어|폈다|폈는|피웠|피워버|실패|못 ?지켰|지키지 ?못|무너|다시 ?시작|포기)/ },
    craving: { en: /(want to vape|need to vape|wanna vape|craving|cravings|urge|tempt|about to vape|going to vape|really want|so badly|can'?t stop thinking about)/i, ko: /(피우고 ?싶|피고 ?싶|땡기|땡겨|당기|당겨|충동|참기 ?힘|참을 ?수|전자담배|유혹|하고 ?싶)/ },
    stress: { en: /(stress|overwhelm|pressure|exam|deadline|burn(ed|t)? ?out|frustrat|angry|upset)/i, ko: /(스트레스|힘들|짜증|화가|시험|압박|지쳐|답답)/ },
    anxiety: { en: /(anxi|panic|nervous|worried|on edge|scared)/i, ko: /(불안|긴장|걱정|무서|초조)/ },
    bored: { en: /(bored|nothing to do|boring)/i, ko: /(심심|지루|할 ?게 ?없)/ },
    social: { en: /(friends?|party|with people|they('re| are) vaping|peer|offer(ed)? me|hang ?out|everyone)/i, ko: /(친구|파티|술자리|회식|다들|권해|같이 ?있)/ },
    withdrawal: { en: /(irritab|can'?t sleep|insomnia|restless|hungry|headache|can'?t focus|can'?t concentrate|withdrawal|moody|on edge)/i, ko: /(예민|잠이 ?안|불면|초조|배고|두통|집중이 ?안|금단)/ },
    lowmot: { en: /(why am i|what'?s the point|give up|no motivation|unmotivated|hopeless|tired of|can'?t do this|too hard)/i, ko: /(왜 ?이러|의미 ?없|그만 ?두|의욕|동기|포기하|못 ?하겠|너무 ?힘)/ },
    progress: { en: /(how am i doing|my progress|how many days|streak|how long)/i, ko: /(진행|며칠|얼마나 ?됐|연속|내 ?상태)/ },
    thanks: { en: /^(thanks|thank you|thx|ty|appreciate)/i, ko: /(고마워|감사)/ },
    hello: { en: /^(hi|hello|hey|good (morning|evening|afternoon)|yo)\b/i, ko: /^(안녕|하이|헬로)/ },
    bye: { en: /^(bye|goodbye|see you|good night|gotta go)/i, ko: /(잘 ?자|안녕히|다음에|나중에)/ },
    yes: { en: /^(yes|yeah|yep|sure|ok(ay)?|please|let'?s do it|sounds good|go ahead)\b/i, ko: /^(응|네|예|좋아|그래|해줘|부탁)/ },
    no: { en: /^(no|nope|not now|not really|nah|later)\b/i, ko: /^(아니|싫어|괜찮아|나중에)/ },
    talk: { en: /(talk|tell you|explain|vent|what'?s going on|let'?s talk)/i, ko: /(얘기|이야기|말할|털어놓)/ },
    breathe: { en: /(breath|calm down|relax)/i, ko: /(호흡|진정|숨)/ },
    help: { en: /(help|tips|advice|what (should|can) i do|ideas)/i, ko: /(도와|도움|조언|어떻게 ?해|방법)/ },
    shame: { en: /(embarrass|ashamed|awkward to (ask|tell)|too (scared|afraid|shy) to (tell|ask)|can'?t tell (anyone|my (parents|mom|dad|friends))|don'?t want (anyone|my parents|them) to know|no ?one knows|afraid (of|to) (tell|ask)|scared (of|to) (tell|ask)|get in trouble|be judged)/i, ko: /(창피|부끄러|쪽팔|말하기 ?(무섭|싫|어렵|두렵)|말 ?(못|할 ?수 ?없)|아무도 ?몰라|들킬|들키|혼날|혼나|비밀로|도와달라고 ?(못|하기)|판단 ?받)/ },
    planTalk: { en: /(plan what to say|what (should|could|can|do) i say|how (do|should|can) i (tell|ask|bring (it|this) up)|help me (tell|say|ask)|how to tell|words to use)/i, ko: /(뭐라고 ?(말|해)|어떻게 ?(말|얘기|이야기)|말하는 ?법|말을 ?어떻게|말 ?꺼내|말할지|같이 ?정해)/ },
    notReady: { en: /(not ready|not yet|can'?t (tell|do that)|too scared|maybe later|i don'?t know who)/i, ko: /(아직 ?(준비|못|말)|나중에|못 ?말하|누구에게도|모르겠)/ },
    knowWho: { en: /(know who|someone comes to mind|i (could|can) tell (my|the|a|someone))/i, ko: /(떠오르는|있어요|있는 ?것 ?같|누구에게 ?말|정했어)/ },

    /* questions the coach has a prepared, sourced answer for (each one follows an article in Learn) */
    about: { en: /(who are you|what are you|are you (an? )?(ai|bot|robot|human|real|person|chat ?gpt|gpt)\b|what'?s your name|is this (an? )?(ai|bot|real person)|am i talking to (a|an) )/i, ko: /(누구(야|세요|니|예요|에요|신가요)|넌 ?뭐|너는 ?뭐|너 ?뭐야|정체가|이름이 ?뭐|(AI|에이아이|인공지능|챗봇|챗GPT|챗지피티|봇|로봇)(야|이야|예요|이에요|이니|인가요|냐|임)|진짜 ?사람|사람이야|사람이에요|사람인가)/i },
    features: { en: /(what can you do|what do you do|how (does|do) (this|the) app work|how (do|can|should) i use (this|the app|breath)|what('?s| is) (this app|breath)\b|what can (this|the) app do|\bfeatures?\b|show me around)/i, ko: /(뭘 ?할 ?수|뭐 ?할 ?수|무엇을 ?할 ?수|뭐 ?해 ?줄 ?수|기능|사용법|어떻게 ?(써|쓰|사용)|(이 ?앱|BREATH|브레스)(은|는|이|가)? ?(뭐|무엇|어떤))/i },
    sosInfo: { en: /(what('?s| is) (the )?sos|how (does|do) (the )?sos|what does (the )?sos do)/i, ko: /(SOS|에스오에스) ?(는|가|이|란|기능)? ?(뭐|무엇|어떻게|어떤)/i },
    vapeGame: { en: /(my vape (character|game)|the (vape )?character|\bhp\b|hit points|the (vape )?game\b|why is (my vape|it|the vape) (cracked|broken|damaged)|how (does|do) (the|my) vape (game|work))/i, ko: /(나의 ?vape|내 ?vape|캐릭터|HP|에이치피|체력이|게임은|게임이 ?뭐|금이 ?(가|갔)|왜 ?깨져|부서지)/i },
    privacyQ: { en: /(do you (save|store|keep|remember|record|share)|is (this|it|my chat|our chat|this conversation) (private|saved|stored|secret)|who can (see|read)|my data|privacy|delete (my |our |the )?(chat|data|history|conversation)|is anyone (reading|watching))/i, ko: /(저장(돼|되|해|하|이)|기록(돼|되|이 ?남)|누가.{0,8}(봐|볼|읽|보)|개인정보|비밀(이|은|로|보장)|대화.{0,4}(삭제|지우|지워)|데이터|엿보)/ },
    urgeLen: { en: /(how long (does|do|will) (a |an |the |my )?(craving|urge|crave)s? (usually )?(last|take|go)|how long (is|are) (a |an )?(craving|urge)s?)/i, ko: /((충동|갈망|땡기는 ?거|땡김).{0,8}(얼마나|몇 ?분|언제 ?(사라|끝|지나)))/ },
    wdTime: { en: /(how long (does|will|do|until) .{0,25}(withdrawal|symptoms?|it|this|feeling)|when (does|will) (it|this|withdrawal) (get|start getting|become) easier|when will (i|the) .{0,15}(feel (normal|better)|stop|go away|end)|how long until)/i, ko: /(금단.{0,10}(얼마나|언제|며칠|몇)|언제 ?(쯤)? ?(괜찮아|나아|편해|끝나|사라|줄어)|얼마나 ?(지나야|있어야|가야|걸려|가요|가\?))/ },
    nicotine: { en: /(what (is|does) nicotine|what'?s nicotine|nicotine (addict|depend)\w*|how addictive|why (is it|is quitting|are vapes?|is vaping) (so )?hard|why can'?t i (just )?(stop|quit)|\baddict(ed|ion|ive)\b)/i, ko: /(니코틴(이|은|이란|이라는 ?게)? ?(뭐|무엇|어떻게|왜)|중독|왜 ?(이렇게|끊기|못 ?끊)|끊기 ?(어려|힘든) ?(이유|거)|의지가 ?약)/ },
    zeroNic: { en: /(nicotine[- ]free|no nicotine|zero nicotine|0 ?% ?nicotine|without nicotine|\b0 ?mg\b)/i, ko: /(무니코틴|니코틴 ?(없는|없으면|없어|0|제로|프리)|0 ?mg)/i },
    vsSmoking: { en: /(safer than (smoking|cigarettes)|better than (smoking|cigarettes)|less harmful|less bad|switch(ed|ing)? from (smoking|cigarettes)|instead of (smoking|cigarettes)|help (me )?quit (smoking|cigarettes)|cigarettes? (vs|or|versus) vap|vap\w* (vs|or|versus) (smoking|cigarettes))/i, ko: /(담배보다|연초보다|일반 ?담배(랑|와|보다)|궐련|덜 ?해롭|덜 ?위험|덜 ?나쁘|담배 ?대신|담배 ?끊으려고)/ },
    secondhand: { en: /(second[- ]?hand|around (others|people|my family|my kids|children)|people around me|in front of (my )?(family|kids|friends|baby)|pregnan|my baby)/i, ko: /(간접|주변 ?사람|옆 ?사람|가족 ?(앞|한테|에게)|아이 ?(앞|한테)|임신|아기)/ },
    better: { en: /(what (gets|will get|will be) better|benefits? of (quitting|stopping)|what happens (when|if|after) i (stop|quit)|good things about (quitting|stopping)|why is (quitting|stopping) worth it)/i, ko: /(끊으면 ?(뭐가|어떤|무엇이|좋은|좋아|달라|몸)|좋아지는 ?(것|게|점)|끊은 ?(후|뒤)|끊고 ?나면)/ },
    money: { en: /(\bmoney\b|how much (will i|have i|did i|do i) (save|saved|spend|spent)|\bcosts?\b|expensive|save(d)? money|\bspen[dt]\b)/i, ko: /(돈(을|이|은)?|비용|얼마(나)? ?(썼|쓰는|아꼈|아낄|절약)|절약|아낀 ?돈)/ },
    method: { en: /(cold turkey|cut (back|down) (first|slowly|gradually)|\btaper|all at once|quit gradually|gradually (quit|stop)|reduce (first|slowly)|stop completely or|which (way|method) (is|works) best)/i, ko: /(한 ?번에 ?끊|단번에 ?끊|서서히 ?끊|조금씩 ?줄|줄여 ?가|줄이면서|줄이는 ?게 ?나|바로 ?끊는 ?게|끊는 ?방식)/ },
    quitDay: { en: /(first day|quit day|day one|how (do|can|should) i (quit|stop|start|prepare)|tips (for|to|on) (quit|stop)\w*|how to (quit|stop)|getting ready to (quit|stop)|prepare to (quit|stop))/i, ko: /(첫날|첫 ?날|시작하는 ?날|(내일|오늘)부터 ?끊|끊는 ?(팁|방법|법)|금연 ?방법|어떻게 ?(끊|시작)|끊으려면|준비.{0,6}(어떻게|뭐))/ },
    dispose: { en: /((vape|device|pod|battery|it|them).{0,15}(throw (it |them )?(away|out)|get rid|dispose|\bbin\b|recycl)|(throw (away|out)|get rid of|dispose of|recycl\w*).{0,20}(vape|device|pod|battery|it|them)|disposal)/i, ko: /((전자담배|기기|vape|베이프|배터리|팟|카트리지|액상).{0,12}(버리|버려|버릴|처분|폐기|수거|재활용)|(버리|버려|버릴|처분|폐기|수거|재활용).{0,12}(전자담배|기기|vape|베이프|배터리|팟|카트리지|액상)|분리수거)/i },
    alcohol: { en: /(alcohol|\bbeers?\b|\bsoju\b|\bdrunk\b|drinking|go(ing)? (out )?for drinks|night out)/i, ko: /(술 ?(마시|먹|자리|약속|취|만)|소주|맥주|음주|취했|취하면|회식)/ },
    helpWhere: { en: /(quit ?line|help ?line|hotline|counsel(l)?or|counsel(l)?ing|quit clinic|\bclinic\b|where (can|do) i (get|find) help|professional help|talk to a (real )?person|someone (real )?to talk to)/i, ko: /(상담(전화|센터|사|받|을 ?받)|클리닉|보건소|금연 ?센터|어디서 ?도움|어디에 ?(전화|연락)|금연길라잡이|사람(이랑|과|하고) ?(얘기|이야기|통화))/ },
  };
  // the knowledge questions, in the order they are tried
  const KNOW = ['about', 'features', 'sosInfo', 'privacyQ', 'urgeLen', 'wdTime', 'nicotine', 'secondhand', 'better', 'money', 'method', 'quitDay', 'dispose', 'alcohol', 'helpWhere', 'vapeGame'];
  const looksLikeQ = (s) => /[?？]/.test(s) || /^(what|how|why|when|where|who|which|is|are|do|does|can|could|should|will|would|tell me)\b/i.test(s) || /(뭐|무엇|왜|어떻게|언제|얼마|어디|누구|몇|무슨|어떤|나요|까요|가요|ㄹ까|알려|궁금)/.test(s);
  const test = (name, s, ko) => RX[name][ko ? 'ko' : 'en'].test(s) || RX[name].en.test(s);

  const chipGo = (label, go) => ({ label, go });
  const chipSay = (label, send) => ({ label, send: send || label });

  /* ---------------- reply builders (EN + KO) ---------------- */
  const R = {
    crisis: (c) => c.ko ? {
      text: `말해줘서 정말 고마워요. 저는 앱이라서 지금 당신에게 필요한 만큼의 도움이 되어드리기 어려워요. 하지만 지금 바로 이야기 나눌 수 있는 사람이 있어요.\n\n스스로를 해칠 수 있을 것 같거나 위험한 상황이라면 지금 바로 119 또는 112에 연락해 주세요. 자살예방상담전화 109(24시간), 정신건강위기상담전화 1577-0199에서도 도움을 받을 수 있어요.\n\n지금 곁에 있어 줄 수 있는 사람이 있나요?`,
      chips: [chipGo('지원 자료 보기', '#/community')], offer: null, safety: true,
    } : {
      text: `I’m really glad you told me. I’m an app, so I can’t be the support you deserve right now — but a real person can.\n\nIf you might act on these thoughts or you’re in immediate danger, please call your local emergency number now (in Korea: 119 or 112). In Korea you can also call the Suicide Prevention Hotline 109 (24 hours) or the Mental Health Crisis Line 1577-0199. If you’re somewhere else, please look up your local crisis line.\n\nIs there someone nearby who could stay with you right now?`,
      chips: [chipGo('Open support resources', '#/community')], offer: null, safety: true,
    },
    medical: (c) => c.ko ? {
      text: `중요한 질문이에요. 다만 저는 진단을 하거나 약을 추천·처방할 수 없어요. 건강 상태를 아는 의사나 약사와 상의하는 게 가장 안전해요.\n\n무료 금연상담전화 1544-9030에서 방법을 함께 이야기해 볼 수 있고, 가까운 보건소 금연클리닉에서도 도움을 받을 수 있어요. 가슴 통증이나 숨쉬기 어려운 증상이 있다면 바로 119나 응급실을 이용해 주세요.\n\n일상적인 부분 — 충동, 스트레스, 습관 — 은 제가 함께 도울 수 있어요. 어떤 이야기를 해볼까요?${c.teen ? '\n\n청소년이라면 부모님이나 믿을 수 있는 어른, 학교 보건 선생님께 먼저 이야기해 보세요. 청소년전화 1388도 있어요.' : ''}`,
      chips: [chipGo('상담 기관 보기', '#/community'), chipSay('충동이 올 때 도와줘')], offer: null,
    } : {
      text: `That’s an important question — and one for a doctor or pharmacist. I can’t diagnose, recommend medication, or prescribe anything; they can consider your health history and what’s right for you.\n\nIn Korea, the free quit-line 1544-9030 can talk through options, and your local public health center (보건소) runs quit clinics. If you have chest pain or trouble breathing, please get urgent medical care (119).\n\nI’m glad to help with the everyday side — cravings, stress, routines. Want to work on one of those?${c.teen ? '\n\nSince you mentioned school or age: talking with a parent, a trusted adult or a school nurse first can make this easier. In Korea, the youth line 1388 is there too.' : ''}`,
      chips: [chipGo('See support options', '#/community'), chipSay('Help me with a craving')], offer: null,
    },
    slip: (c) => c.ko ? {
      text: `괜찮아요. 힘든 하루가 지금까지의 노력을 지우지는 않아요. 오늘 무엇이 어려웠는지 같이 살펴보고, 내일 도움이 될 만한 걸 생각해 봐요.\n\n그 직전에 어떤 일이 있었나요?\n\nBREATH에서는 다시 시작해도 기록과 배지가 그대로 남아요. 원하면 언제든 새로 시작할 수 있어요.`,
      chips: [chipSay('스트레스였어요'), chipSay('친구들과 있었어요'), chipSay('그냥 습관이었어요'), chipGo('다시 시작하기', '#/journey?restart=1')], offer: 'reflect',
    } : {
      text: `That’s okay. One difficult day doesn’t erase your progress. Let’s look at what made today challenging and think about what might help tomorrow.\n\nWhat was going on just before it got hard?\n\nIn BREATH, starting again never deletes your history or badges — and you can restart whenever you feel ready.`,
      chips: [chipSay('It was stress'), chipSay('I was with friends'), chipSay('Just habit'), chipGo('Restart my count', '#/journey?restart=1')], offer: 'reflect',
    },
    cravingStress: (c) => c.ko ? {
      text: `지금 이 순간이 힘들게 느껴진다는 걸 이해해요. 무엇 때문에 스트레스를 받고 있는지 잠깐 같이 살펴봐요.\n\n짧은 활동을 해볼까요, 아니면 지금 어떤 일이 있는지 이야기해 볼까요?`,
      chips: [chipGo('1분 호흡하기', '#/sos?activity=breathing'), chipSay('무슨 일인지 이야기할게요'), chipGo('다른 활동 찾기', '#/sos?activity=activity')], offer: 'choose',
    } : {
      text: `I understand that this moment feels difficult. Let’s take a moment to understand what’s causing the stress.\n\nWould you like to try a short activity, or talk about what’s happening?`,
      chips: [chipGo('1-minute breathing', '#/sos?activity=breathing'), chipSay('Let’s talk about it', 'I’d like to talk about what’s happening'), chipGo('Find another activity', '#/sos?activity=activity')], offer: 'choose',
    },
    cravingBored: (c) => c.ko ? {
      text: `지루함은 가장 흔한 계기 중 하나예요. 손과 주의가 할 일을 찾는 거라서, 다른 할 일을 주면 충동이 달라지기도 해요.\n\n지금 5분만 할 수 있는 걸 골라볼까요?`,
      chips: [chipGo('활동 고르기', '#/sos?activity=activity'), chipGo('5분 쉬기 타이머', '#/sos?activity=break'), chipSay('이야기하고 싶어요')], offer: 'choose',
    } : {
      text: `Boredom is one of the most common triggers — your hands and attention are looking for something to do. Giving them a different job can change how the urge feels.\n\nWant to pick something for the next five minutes?`,
      chips: [chipGo('Pick an activity', '#/sos?activity=activity'), chipGo('5-minute break timer', '#/sos?activity=break'), chipSay('I’d rather talk', 'I’d rather just talk for a bit')], offer: 'choose',
    },
    cravingSocial: (c) => c.ko ? {
      text: `주변 분위기 속에서 참기란 정말 쉽지 않죠. 거절하는 게 어색할 수 있어요.\n\n잠깐 자리를 벗어나거나, 손에 음료를 들거나, “난 괜찮아”라고 짧게 말하는 것도 방법이에요. 지금 어떤 상황인가요?`,
      chips: [chipGo('1분 호흡하기', '#/sos?activity=breathing'), chipSay('거절하는 말을 알려줘'), chipSay('이야기하고 싶어요')], offer: 'choose',
    } : {
      text: `Social moments are tough — the pull is strong and saying no can feel awkward. You’re not doing anything wrong by finding it hard.\n\nA few things that help: step away for a minute, hold a drink or snack, or keep a short line ready like “I’m good, thanks.” What’s the situation right now?`,
      chips: [chipGo('1-minute breathing', '#/sos?activity=breathing'), chipSay('Give me something to say'), chipSay('I’d rather talk', 'I’d rather just talk for a bit')], offer: 'choose',
    },
    cravingAnxiety: (c) => c.ko ? {
      text: `불안할 때 충동이 더 크게 느껴지는 건 흔한 일이에요. 먼저 몸을 조금 가라앉혀 볼까요?\n\n주변을 둘러보며 5-4-3-2-1 감각 찾기나 천천히 숨 쉬기가 도움이 될 수 있어요.`,
      chips: [chipGo('1분 호흡하기', '#/sos?activity=breathing'), chipGo('5-4-3-2-1 감각 찾기', '#/sos?activity=ground'), chipSay('이야기하고 싶어요')], offer: 'choose',
    } : {
      text: `Urges often feel louder when we’re anxious — that’s really common. Let’s help your body settle first.\n\nSlow breathing or a quick 5-4-3-2-1 grounding exercise can take the edge off. Which would you like?`,
      chips: [chipGo('1-minute breathing', '#/sos?activity=breathing'), chipGo('5-4-3-2-1 grounding', '#/sos?activity=ground'), chipSay('I’d rather talk', 'I’d rather just talk for a bit')], offer: 'choose',
    },
    risks: (c) => c.ko ? {
      text: `겁주려는 게 아니라, 보건 당국이 말하는 내용을 있는 그대로 정리해 드릴게요.\n\n• 니코틴은 중독성이 강해요. 한 모금마다 심박수와 혈압이 올라가요.\n• 연기처럼 보이는 것도 수증기만은 아니에요. 아주 작은 입자, 향료 화학물질, 금속 성분이 폐로 들어갈 수 있어요.\n• 뇌는 25세쯤까지 발달해요. 그래서 청소년·청년의 니코틴 노출은 특히 조심하라고 해요.\n• 장기적인 영향은 아직 다 밝혀지지 않았어요. ‘담배보다 덜 해롭다’는 ‘안전하다’와는 달라요.${c.teen ? '\n\n지금 어릴수록 몸이 회복할 시간도 더 많아요. 일찍 멈출수록 좋아요.' : ''}\n\n좋은 소식도 있어요. 충동은 몇 분이면 지나가고, 멈추면 몸은 회복을 시작해요. 2분짜리 ‘현실 점검’을 해볼까요, 아니면 자세히 읽어볼까요?`,
      chips: [chipGo('2분 현실 점검', '#/sos?activity=facts'), chipGo('읽기: 연기 속에 든 것', '#/learn/body-cloud'), chipGo('읽기: 니코틴과 심장', '#/learn/body-heart'), chipSay('지금 충동이 와요')], offer: null,
    } : {
      text: `No scare tactics — here’s the plain picture of what public-health agencies say:\n\n• Nicotine is highly addictive, and each hit raises your heart rate and blood pressure.\n• The cloud isn’t just water vapor. It can carry tiny particles, flavoring chemicals and metals into your lungs.\n• The brain keeps developing until about age 25, which is why agencies are especially cautious about nicotine for teens and young adults.\n• Long-term effects aren’t fully known yet. “Less harmful than cigarettes” is not the same as “safe.”${c.teen ? '\n\nThe younger you are, the more time your body has to recover. Stopping early really counts.' : ''}\n\nThe good news: an urge passes in minutes, and your body starts to recover once you stop. Want a 2-minute reality check, or would you rather read more?`,
      chips: [chipGo('2-minute reality check', '#/sos?activity=facts'), chipGo('Read: what’s in the cloud', '#/learn/body-cloud'), chipGo('Read: your heart on nicotine', '#/learn/body-heart'), chipSay('I have a craving right now')], offer: null,
    },
    craving: (c) => c.ko ? {
      text: `충동이 크게 느껴지는군요. 꼭 행동으로 옮기지 않아도 되고, 혼자 해결하지 않아도 돼요.${c.trig ? `\n\n${c.trig}에 충동이 자주 온다고 하셨죠. 지금도 그런가요?` : ''}\n\n어떤 방법이 지금 가장 편할까요?`,
      chips: [chipGo('1분 호흡하기', '#/sos?activity=breathing'), chipSay('이야기하고 싶어요'), chipGo('다른 활동 찾기', '#/sos?activity=activity'), chipGo('5분 기다리기', '#/sos?activity=break'), chipSay('전자담배가 몸에 어떤 영향을 줘요?')], offer: 'choose',
    } : {
      text: `I hear you — urges can feel loud. You don’t have to act on it, and you don’t have to work it out alone.${c.trig ? `\n\nYou mentioned ${c.trig} is a common trigger for you. Is that part of this moment?` : ''}\n\nWhich would feel best right now?`,
      chips: [chipGo('1-minute breathing', '#/sos?activity=breathing'), chipSay('Let’s talk', 'I’d like to talk about it'), chipGo('Find another activity', '#/sos?activity=activity'), chipGo('Wait it out (5 min)', '#/sos?activity=break'), chipSay('What does vaping do to my body?')], offer: 'choose',
    },
    stress: (c) => c.ko ? {
      text: `많이 힘드셨겠어요. 이렇게 말해줘서 다행이에요.\n\n무엇이 스트레스인지 같이 정리해 볼까요, 아니면 먼저 몸을 가라앉히는 짧은 활동을 해볼까요?`,
      chips: [chipSay('이야기하고 싶어요'), chipGo('1분 호흡하기', '#/sos?activity=breathing'), chipGo('5-4-3-2-1 감각 찾기', '#/sos?activity=ground')], offer: 'choose',
    } : {
      text: `That sounds like a lot to carry. I’m glad you’re saying it out loud.\n\nWould it help to talk through what’s behind the stress, or would you rather try something short to settle your body first?`,
      chips: [chipSay('Let’s talk', 'I’d like to talk about it'), chipGo('1-minute breathing', '#/sos?activity=breathing'), chipGo('5-4-3-2-1 grounding', '#/sos?activity=ground')], offer: 'choose',
    },
    anxiety: (c) => R.cravingAnxiety(c),
    bored: (c) => R.cravingBored(c),
    social: (c) => R.cravingSocial(c),
    withdrawal: (c) => c.ko ? {
      text: `말씀하신 증상(예민함, 불면, 집중 어려움, 허기 등)은 몸이 니코틴 없이 적응하는 동안 흔하게 나타나요. 불편하지만 보통 시간이 지나며 나아져요. 사람마다 달라요.\n\n도움이 되는 작은 것들: 물 마시기, 짧은 산책, 규칙적인 식사, 조금 일찍 자기. 너무 힘들면 1544-9030에서 상담받을 수 있어요.\n\n가장 힘든 증상은 무엇인가요?`,
      chips: [chipGo('금단 증상 읽어보기', '#/learn/wd-feel'), chipGo('1분 호흡하기', '#/sos?activity=breathing')], offer: null,
    } : {
      text: `What you’re describing — irritability, trouble sleeping, restlessness, hunger — is common while your body adjusts to less nicotine. It’s uncomfortable, and it usually eases with time, though it varies from person to person.\n\nSmall things that help many people: water, a short walk, regular meals, an earlier bedtime. If it feels like too much, a counselor at 1544-9030 can help.\n\nWhich symptom is bothering you most?`,
      chips: [chipGo('Read: what withdrawal feels like', '#/learn/wd-feel'), chipGo('1-minute breathing', '#/sos?activity=breathing')], offer: null,
    },
    lowmot: (c) => c.ko ? {
      text: `의욕은 오르락내리락하는 게 자연스러워요. 이유를 잃은 게 아니에요.${c.reason ? `\n\n예전에 이렇게 적어 두셨어요: “${c.reason}”` : ''}\n\n한 달 뒤에 무엇이 달라져 있으면 좋겠어요?`,
      chips: [chipGo('내 이유 보기', '#/community?tab=story'), chipGo('오늘의 작은 행동', '#/dashboard')], offer: 'reflect',
    } : {
      text: `Motivation naturally rises and falls — that doesn’t mean you’ve lost your reason.${c.reason ? `\n\nHere’s something you wrote earlier: “${c.reason}”` : ''}\n\nWhat’s one thing you’re hoping will feel different a month from now?`,
      chips: [chipGo('See my reasons', '#/community?tab=story'), chipGo('Today’s small action', '#/dashboard')], offer: 'reflect',
    },
    progress: (c) => c.ko ? {
      text: c.state === 'active' ? `지금 ${c.days}일째예요. (최장 기록 ${c.longest}일) 체크인은 ${c.checkins}번, SOS는 ${c.sos}번 사용하셨어요.\n\n${c.days === 0 ? '오늘이 첫날이에요. 충분히 잘하고 계세요.' : '작은 걸음이 쌓이고 있어요.'}` : `아직 금연 시작일을 정하지 않았어요. 괜찮아요. 지금까지 체크인은 ${c.checkins}번 하셨어요.\n\n준비가 되면 시작일을 정할 수 있어요.`,
      chips: [chipGo('내 여정 보기', '#/journey')], offer: null,
    } : {
      text: c.state === 'active' ? `You’re on day ${c.days} (longest stretch: ${c.longest} ${c.longest === 1 ? 'day' : 'days'}). You’ve checked in ${c.checkins} ${c.checkins === 1 ? 'time' : 'times'} and used SOS ${c.sos} ${c.sos === 1 ? 'time' : 'times'}.\n\n${c.days === 0 ? 'Today is your first day — that already counts.' : 'Small steps are adding up.'}` : `You haven’t set a quit date yet — and that’s completely fine. You’ve checked in ${c.checkins} ${c.checkins === 1 ? 'time' : 'times'} so far.\n\nWhen you’re ready, you can set a start date.`,
      chips: [chipGo('Open My Journey', '#/journey')], offer: null,
    },
    thanks: (c) => c.ko ? { text: '언제든지요. 이야기하고 싶을 때 여기 있을게요.', chips: [], offer: null } : { text: 'Anytime. I’m here whenever you want to talk.', chips: [], offer: null },
    bye: (c) => c.ko ? { text: '잘 가요. 오늘도 수고했어요. 필요하면 언제든 돌아오세요.', chips: [], offer: null } : { text: 'Take care of yourself. Come back any time you need a moment.', chips: [], offer: null },
    hello: (c) => c.ko ? {
      text: `안녕하세요${c.name ? `, ${c.name}님` : ''}. 오늘 기분은 어떤가요?`,
      chips: [chipSay('좋아요'), chipSay('그저 그래요'), chipSay('힘들어요'), chipSay('충동이 와요')], offer: 'mood',
    } : {
      text: `Hi${c.name ? `, ${c.name}` : ''}. How are you feeling today?`,
      chips: [chipSay('Feeling good'), chipSay('Kind of okay'), chipSay('A bit rough'), chipSay('I have a craving')], offer: 'mood',
    },
    talk: (c) => c.ko ? { text: '네, 듣고 있어요. 편한 만큼만 이야기해 주세요. 지금 무슨 일이 있나요?', chips: [], offer: 'reflect' } : { text: 'I’m listening. Share as much or as little as you like — what’s going on right now?', chips: [], offer: 'reflect' },
    decline: (c) => c.ko ? { text: '괜찮아요, 서두르지 않아도 돼요. 이야기하고 싶거나 도움이 필요하면 말해 주세요.', chips: [chipGo('SOS 열기', '#/sos')], offer: null } : { text: 'No problem at all — no rush. Just say the word if you want to talk or try something.', chips: [chipGo('Open SOS', '#/sos')], offer: null },
    line: (c) => c.ko ? { text: '이런 말들이 쓸 만해요:\n• “괜찮아, 지금은 됐어.”\n• “요즘 줄이고 있어서.”\n• “잠깐 바람 좀 쐬고 올게.”\n\n짧고 담담할수록 더 쉬워요. 어떤 게 가장 자연스러운가요?', chips: [], offer: 'reflect' } : { text: 'A few lines that work well:\n• “I’m good, thanks.”\n• “I’m taking a break from it.”\n• “I’m going to grab some air.”\n\nShort and relaxed is easiest. Which one feels most like you?', chips: [], offer: 'reflect' },
    reflect: (c) => {
      const en = [
        'Thank you for sharing that. It sounds like it’s been hard. What do you feel you need most right now?',
        'I’m glad you told me. When did you first notice this feeling today?',
        'That makes sense. What would feel like one small, kind next step?',
        'Thanks for trusting me with that. What usually helps you even a little in moments like this?',
      ];
      const ko = [
        '이야기해 줘서 고마워요. 많이 힘드셨겠어요. 지금 가장 필요한 게 무엇인 것 같나요?',
        '말해줘서 다행이에요. 이 기분을 오늘 언제부터 느꼈나요?',
        '충분히 그럴 수 있어요. 작고 다정한 다음 걸음이 있다면 무엇일까요?',
        '믿고 이야기해 줘서 고마워요. 이럴 때 조금이라도 도움이 되었던 건 뭐였나요?',
      ];
      const i = c.seed % en.length;
      return c.ko ? { text: ko[i], chips: [chipGo('1분 호흡하기', '#/sos?activity=breathing'), chipGo('SOS 열기', '#/sos')], offer: 'reflect' } : { text: en[i], chips: [chipGo('1-minute breathing', '#/sos?activity=breathing'), chipGo('Open SOS', '#/sos')], offer: 'reflect' };
    },
    shame: (c) => c.ko ? {
      text: `이 일로 창피한 마음이 드는 건 정말 흔해요. 그리고 끊고 싶다는 마음은 부끄러운 게 아니라 오히려 좋은 신호예요. 오늘 당장 누군가에게 말하지 않아도 괜찮아요. 우선 혼자서 작은 것부터 시작하고, 나중에 누구에게 말하면 편할지 천천히 생각해 봐요.\n\n누구에게 말할 수 있을지, 어떻게 말하면 좋을지 같이 정리해 볼까요?`,
      chips: [chipSay('뭐라고 말할지 같이 정해줘요'), chipGo('청소년 가이드 보기', '#/teens'), chipSay('지금 충동이 와요')], offer: 'teenplan',
    } : {
      text: `Feeling embarrassed about this is really common — and wanting to quit says something good about you, not something bad. You don’t have to tell anyone today. We can start privately, with small steps, and work out later who you’d feel okay talking to.\n\nWould it help to think through who you could tell, and what you might say?`,
      chips: [chipSay('Help me plan what to say'), chipGo('Open the teen guide', '#/teens'), chipSay('I just need to get through an urge', 'I have a craving right now')], offer: 'teenplan',
    },
    teenPlan: (c) => c.ko ? {
      text: `간단하게 가볼게요. 먼저, 차분하게 들어줄 것 같은 사람을 한 명만 떠올려 봐요. 보건 선생님이나 상담 선생님, 부모님이나 보호자, 형·누나·언니·오빠, 병원 의사 선생님도 좋아요.\n\n말을 꺼낼 때는 이렇게 시작해 볼 수 있어요:\n• “요즘 전자담배를 피우는데, 끊고 싶어요. 어떻게 하면 좋을지 같이 생각해 줄 수 있어요?”\n• “말씀드릴 게 있는데 좀 떨려요. 먼저 끝까지 들어주실 수 있어요?”\n\n시작할 때 “이 얘기는 어디까지 비밀이 지켜져요?” 하고 먼저 물어봐도 괜찮아요. 지금은 너무 부담스럽다면, 청소년전화 1388(무료, 24시간)에서 소리 내어 말하는 연습을 해 봐도 좋아요.\n\n제일 먼저 떠오르는 사람이 있나요?`,
      chips: [chipGo('더 많은 아이디어', '#/teens'), chipSay('아직 말할 준비가 안 됐어요'), chipSay('떠오르는 사람이 있어요')], offer: 'teenwho',
    } : {
      text: `Let’s keep it simple. First, pick one person who’s most likely to listen calmly — a school nurse or counselor, a parent or guardian, an older sibling, a doctor.\n\nThen try an opening line like:\n• “I’ve been vaping and I want to stop. Can you help me figure out how?”\n• “I need to tell you something and I’m nervous. Could you listen first, before you react?”\n\nIt’s fine to ask at the start what stays private. And if it feels like too much right now, 1388 (free, any time) is a good place to practise saying it out loud.\n\nWho comes to mind first?`,
      chips: [chipGo('See more ideas', '#/teens'), chipSay('I’m not ready yet', 'I’m not ready to tell anyone yet'), chipSay('Someone comes to mind', 'I know who I could tell')], offer: 'teenwho',
    },
    teenWho: (c) => c.ko ? {
      text: `좋은 시작이에요. 이번 주에 두 분 다 차분할 수 있는 시간이 언제일까요? 먼저 문자로 이렇게 보내 볼 수도 있어요:\n\n“저 얘기할 게 있는데, 나중에 시간 괜찮으세요? 급한 일은 아니고, 혼자 계속 안고 있고 싶지 않아서요.”\n\n말하고 나서 어땠는지 나중에 여기서 이야기해 줘도 돼요.`,
      chips: [chipGo('청소년 가이드 보기', '#/teens'), chipGo('SOS 열기', '#/sos')], offer: null,
    } : {
      text: `That’s a good start. Is there a time this week that would be calm for both of you? You could even send a text first:\n\n“Hey, can we talk later? It’s something I’ve been dealing with. It’s not an emergency, I just don’t want to carry it alone.”\n\nAnd you’re welcome to come back and tell me how it went.`,
      chips: [chipGo('Open the teen guide', '#/teens'), chipGo('Open SOS', '#/sos')], offer: null,
    },
    teenNotReady: (c) => c.ko ? {
      text: `전혀 괜찮아요. 기한 같은 건 없어요. 지금처럼 혼자서 체크인하고, SOS를 쓰고, 끊고 싶은 이유를 적어 보면서 계속 가도 돼요. 말하고 싶은 마음이 생기면 그때 다시 이야기해요. 청소년 가이드도 언제든 여기 있어요.`,
      chips: [chipGo('SOS 열기', '#/sos'), chipGo('체크인 하기', '#/checkin'), chipGo('청소년 가이드 보기', '#/teens')], offer: null,
    } : {
      text: `That’s completely okay. There’s no deadline. You can keep going privately — check-ins, SOS, writing down your reasons — and we can come back to this whenever you like. The teen guide stays right here too.`,
      chips: [chipGo('Open SOS', '#/sos'), chipGo('Open check-in', '#/checkin'), chipGo('Open the teen guide', '#/teens')], offer: null,
    },
    help: (c) => c.ko ? {
      text: `물론이에요. 지금 상황에 맞는 걸 고를 수 있게 하나만 물어볼게요. 지금 가장 가까운 건 어떤 건가요?`,
      chips: [chipSay('지금 충동이 와요'), chipSay('스트레스를 받아요'), chipSay('오늘 계획을 못 지켰어요'), chipSay('그냥 이야기하고 싶어요')], offer: 'choose',
    } : {
      text: `Of course. Let me ask one thing so I can point you to the right help — which of these is closest to what’s going on?`,
      chips: [chipSay('I have a craving right now'), chipSay('I’m feeling stressed'), chipSay('I couldn’t follow my plan today'), chipSay('I just want to talk')], offer: 'choose',
    },

    /* ---------- who the coach is, what BREATH does ---------- */
    about: (c) => c.ko ? {
      text: `저는 BREATH 코치예요. 사람은 아니고, 대형 AI 모델도 아니에요. 미리 준비해 둔 답을 이 기기 안에서 골라 드리는 코치라서, 입력한 내용은 어디로도 보내지지 않아요.\n\n제가 할 수 있는 일은 이래요.\n• 충동이 올 때 한 단계씩 같이 넘기기\n• 스트레스, 실수, 힘든 하루 이야기 들어주기\n• 니코틴, 금단, 전자담배에 대해 보건 기관 자료로 설명하기\n• 지금까지의 기록을 보여주고, 도와줄 수 있는 곳 알려주기\n\n진단이나 약 추천은 할 수 없어요. 그런 건 의사, 약사, 금연상담전화 1544-9030이 정확해요.`,
      chips: [chipSay('앱에서 뭘 할 수 있어요?'), chipSay('니코틴이 뭐예요?'), chipSay('지금 충동이 와요')], offer: null,
    } : {
      text: `I’m the BREATH coach. I’m not a person, and I’m not a large AI model either. I pick from answers prepared in advance, right here on your device, so what you type isn’t sent anywhere.\n\nWhat I can do:\n• help you ride out an urge, one step at a time\n• listen when you’re stressed, had a slip or a hard day\n• explain nicotine, withdrawal and vaping, using what health agencies say\n• show how you’re doing, and point you to people who can help\n\nI can’t diagnose anything or recommend medicine. A doctor, a pharmacist or the quit-line 1544-9030 is the right place for that.`,
      chips: [chipSay('What can the app do?'), chipSay('What is nicotine?'), chipSay('I have a craving right now')], offer: null,
    },
    features: (c) => c.ko ? {
      text: `BREATH에는 이런 기능이 있어요.\n• SOS: 충동이 올 때 바로 여는 곳이에요. 1분 호흡, 감각 찾기, 기다리기 타이머가 있어요.\n• 홈과 하루 체크인: 30초면 기분과 충동을 남기고, 오늘의 체크리스트를 볼 수 있어요.\n• 나의 vape: 끊으려는 전자담배를 캐릭터로 만들어요. 계획을 지킨 날마다 조금씩 부서져요.\n• 미니 게임: 충동을 넘기는 짧은 게임과 사실·오해 퀴즈가 있어요.\n• 나의 여정: 지나온 날과 기록, 배지를 모아 봐요. 다시 시작해도 지워지지 않아요.\n• 알아보기: 보건 기관 자료로 쓴 짧은 글과 뉴스, 영상이 있어요.\n• 도움받기: 전화 상담과 도움받을 곳을 모았어요. 청소년 안내도 있어요.\n\n그리고 이렇게 이야기를 나눌 수 있는 저도 있어요. 어디부터 볼까요?`,
      chips: [chipGo('SOS 열기', '#/sos'), chipGo('하루 체크인', '#/checkin'), chipGo('나의 vape', '#/vape'), chipGo('알아보기', '#/learn')], offer: null,
    } : {
      text: `Here’s what’s in BREATH:\n• SOS: open it the moment an urge hits. A minute of breathing, grounding, or a wait-it-out timer.\n• Home and the daily check-in: 30 seconds for your mood and urges, plus today’s short checklist.\n• My Vape: the vape you’re leaving behind, as a character. Each day you stay on track wears it down.\n• Mini games: short games for waiting out an urge, and a myth-or-fact quiz.\n• My Journey: your days, records and badges. Starting again never deletes them.\n• Learn & Discover: short articles based on health agencies, plus news and videos.\n• Support: phone lines and places that help, including a guide for teens.\n\nAnd me, for talking things through. Where would you like to start?`,
      chips: [chipGo('Open SOS', '#/sos'), chipGo('Daily check-in', '#/checkin'), chipGo('My Vape', '#/vape'), chipGo('Learn & Discover', '#/learn')], offer: null,
    },
    sosInfo: (c) => c.ko ? {
      text: `SOS는 충동이 올 때 여는 곳이에요. 1분 호흡, 5-4-3-2-1 감각 찾기, 기다리기 타이머 같은 활동 중 하나를 고르면 돼요. 끝까지 마친 SOS는 나의 여정에 기록돼요.\n\n화면의 SOS 버튼으로 언제든 열 수 있어요. 지금 열어 볼까요?`,
      chips: [chipGo('SOS 열기', '#/sos'), chipGo('1분 호흡하기', '#/sos?activity=breathing')], offer: null,
    } : {
      text: `SOS is for the moment an urge hits. Open it and pick one thing: a minute of slow breathing, 5-4-3-2-1 grounding, a wait-it-out timer or another small activity. Each SOS you finish is counted in My Journey.\n\nThe SOS button is always on screen. Want to open it now?`,
      chips: [chipGo('Open SOS', '#/sos'), chipGo('1-minute breathing', '#/sos?activity=breathing')], offer: null,
    },
    vapeGame: (c) => c.ko ? {
      text: `나의 vape는 작은 게임이에요. 끊으려는 전자담배를 직접 꾸미면, 그게 나와 싸우는 상대가 돼요. 계획을 지킨 날과 체크리스트를 체크할 때마다 HP가 줄고, 목표일에 닿으면 완전히 부서져요.\n\n재미로 만든 거라서 모양과 맛은 꾸미기일 뿐이고, 게임 속 숫자는 건강 수치가 아니에요.`,
      chips: [chipGo('나의 vape 보기', '#/vape'), chipGo('오늘의 체크리스트', '#/dashboard')], offer: null,
    } : {
      text: `My Vape is a small game. You design the vape you’re leaving behind, and it becomes your sparring partner. Each day you stay on track, and each checklist item you tick, takes away some of its HP. Reach your goal and it breaks for good.\n\nIt’s just for fun: the look and flavour are decoration, and the numbers in the game aren’t health measurements.`,
      chips: [chipGo('Open My Vape', '#/vape'), chipGo('Today’s checklist', '#/dashboard')], offer: null,
    },
    privacyQ: (c) => c.ko ? {
      text: `저는 이 기기 안에서 작동해요. 우리 대화는 이 브라우저에만 남고, 서버로 보내지거나 광고에 쓰이지 않아요. 계정이 있어도 코치와의 대화는 서버에 저장하지 않아요.\n\n설정에서 언제든 대화를 지울 수 있어요. 자세한 내용은 개인정보 처리방침에 있어요.`,
      chips: [chipGo('설정 열기', '#/settings'), chipGo('개인정보 처리방침', '#/privacy')], offer: null,
    } : {
      text: `I run on your device. Our conversation stays in this browser, and it isn’t sent to a server or used for ads. Even with an account, chats with the coach aren’t saved on the server.\n\nYou can delete the conversation any time in Settings. The privacy policy has the details.`,
      chips: [chipGo('Open Settings', '#/settings'), chipGo('Privacy policy', '#/privacy')], offer: null,
    },

    /* ---------- facts, each one a short version of an article in Learn (with its sources) ---------- */
    nicotine: (c) => c.ko ? {
      text: `전자담배를 내려놓기 어렵게 만드는 건 니코틴이에요. 들이마시면 몇 초 안에 뇌에 닿아서, 보상과 관련된 물질인 도파민을 내보내게 해요. 자주 쓰면 뇌가 거기에 맞춰 바뀌어서, 니코틴이 있어야 평소 같은 느낌이 들기도 해요.\n\n그래서 의지가 약해서 그런 게 아니에요. 니코틴 의존은 보통 세 겹이에요. 몸(금단), 습관(충동을 부르는 장소와 순간), 마음(힘들 때 버티는 방법). 세 가지를 다 챙기는 계획이 더 잘 통하고, 니코틴을 멈추면 뇌는 시간이 지나며 다시 적응해 가요.\n\n(출처: 미국 CDC, 미국 국립약물남용연구소)`,
      chips: [chipGo('읽기: 니코틴과 뇌', '#/learn/nic-brain'), chipGo('읽기: 의지의 문제가 아니에요', '#/learn/nic-will'), chipSay('금단은 얼마나 가요?')], offer: null,
    } : {
      text: `Nicotine is what makes vapes hard to put down. When you inhale it, it reaches the brain within seconds and sets off dopamine, a chemical tied to reward. With regular use the brain adapts, so you can start needing nicotine just to feel normal.\n\nSo it isn’t about willpower. Dependence usually has three layers: the body (withdrawal), habit (places and moments that set off the urge) and feelings (vaping as a way to cope). A plan that covers all three tends to work better, and once nicotine stops, the brain tends to readjust over time.\n\n(Sources: CDC, NIDA)`,
      chips: [chipGo('Read: nicotine and your brain', '#/learn/nic-brain'), chipGo('Read: it isn’t willpower', '#/learn/nic-will'), chipSay('How long does withdrawal last?')], offer: null,
    },
    wdTime: (c) => c.ko ? {
      text: `사람마다 다르지만 보통은 이래요. 금단 증상은 처음 며칠에서 2주 정도가 가장 강하고, 그 뒤로 점점 줄면서 충동도 덜 자주 와요. 흔한 증상은 강한 충동, 예민함, 초조함, 집중이나 잠이 어려운 것, 그리고 배고픔이에요.\n\n불편하지만 보통 의학적으로 위험한 건 아니라고 해요. 시간이 지나도 예전 계기 앞에서 충동이 다시 올 수 있는데, 자연스러운 일이고 처음으로 돌아간 게 아니에요. 너무 힘들거나 기분이 많이 가라앉으면 전문가나 금연상담전화 1544-9030에 이야기해 보세요.\n\n(출처: 미국 CDC, Smokefree.gov, 영국 NHS)`,
      chips: [chipGo('읽기: 금단은 어떤 느낌일까', '#/learn/wd-feel'), chipGo('읽기: 잠, 식욕, 기분', '#/learn/wd-sleep'), chipGo('SOS 열기', '#/sos')], offer: null,
    } : {
      text: `Everyone’s timeline is different, but here’s the usual pattern: withdrawal is often strongest in the first days up to a couple of weeks, then it tends to ease, and cravings come less often. Common signs are strong urges, irritability, restlessness, trouble focusing or sleeping, and feeling hungrier.\n\nIt’s uncomfortable, but it’s generally not considered medically dangerous. Urges can still show up later around old triggers. That’s normal, and it doesn’t mean you’re back at the start. If it ever feels like too much, or your mood gets very low, talk to a health professional or the quit-line 1544-9030.\n\n(Sources: CDC, Smokefree.gov, NHS)`,
      chips: [chipGo('Read: what withdrawal can feel like', '#/learn/wd-feel'), chipGo('Read: sleep, appetite and mood', '#/learn/wd-sleep'), chipGo('Open SOS', '#/sos')], offer: null,
    },
    urgeLen: (c) => c.ko ? {
      text: `보통 그리 오래가지 않아요. 충동은 파도처럼 커졌다가 정점을 찍고 잦아드는데, 많은 사람에게 가장 강한 순간은 몇 분 안에 지나가요. 다른 걸 해 볼 만한 시간이에요.\n\n싸워서 없애지 않아도 돼요. ‘충동이 왔구나’ 하고 알아차리고, 손을 바쁘게 하거나 천천히 숨 쉬면서 지나가게 두면 돼요. 한 번 넘길 때마다 연습이 쌓여요.\n\n(출처: Smokefree.gov, 영국 NHS)`,
      chips: [chipGo('5분 기다리기', '#/sos?activity=break'), chipGo('1분 호흡하기', '#/sos?activity=breathing'), chipGo('읽기: 충동은 파도처럼 와요', '#/learn/crv-wave')], offer: null,
    } : {
      text: `Usually not long. A craving tends to build, peak and fade like a wave, and for many people the strongest part passes within a few minutes. That’s often enough time to do something else.\n\nYou don’t have to fight it. Notice it (“there’s a craving”), keep your hands busy or breathe slowly, and let it pass. Each one you wait out is practice.\n\n(Sources: Smokefree.gov, NHS)`,
      chips: [chipGo('Wait it out (5 min)', '#/sos?activity=break'), chipGo('1-minute breathing', '#/sos?activity=breathing'), chipGo('Read: cravings come in waves', '#/learn/crv-wave')], offer: null,
    },
    vsSmoking: (c) => c.ko ? {
      text: `짧게 말하면, 덜 해롭다는 말이 안전하다는 뜻은 아니에요.\n\n담배를 피우던 사람이 전자담배로 완전히 바꾸면 해로운 화학물질에 덜 노출될 수는 있어요. 하지만 원래 담배를 피우지 않던 사람에게는 줄어드는 위험이 없고, 둘을 같이 쓰면 하나만 쓸 때보다 덜 위험하지 않아요. WHO는 전자담배가 인구 전체로 볼 때 금연에 효과적이라고 증명되지 않았다고 해요. 이 부분은 아직 논쟁 중이에요.\n\n담배를 끊고 싶다면 의사, 약사, 금연상담전화 1544-9030에서 효과가 확인된 방법을 함께 찾을 수 있어요.\n\n(출처: 미국 CDC, WHO, 질병관리청)`,
      chips: [chipGo('읽기: 전자담배에 대한 오해 다섯 가지', '#/learn/body-myths'), chipGo('읽기: 아는 것과 모르는 것', '#/learn/hlth-know')], offer: null,
    } : {
      text: `Short answer: less harmful isn’t the same as safe.\n\nIf someone who smokes switches completely to vaping, their exposure to toxic chemicals may drop. But there’s no risk being lowered for anyone who wasn’t smoking, and using both is at least as dangerous as either alone. The WHO says e-cigarettes haven’t been proven effective for quitting at the population level; the evidence is still debated.\n\nIf you smoke and want to stop, a doctor, a pharmacist or the quit-line 1544-9030 can go through options that are known to help.\n\n(Sources: CDC, WHO, KDCA)`,
      chips: [chipGo('Read: five myths', '#/learn/body-myths'), chipGo('Read: what we know and don’t', '#/learn/hlth-know')], offer: null,
    },
    zeroNic: (c) => c.ko ? {
      text: `‘무니코틴’이라고 해서 안심하기는 어려워요. 표시가 늘 정확하지는 않아서, 니코틴이 없다고 팔린 제품에서 니코틴이 나온 적도 있어요. 니코틴이 없어도 향료 화학물질과 아주 작은 입자는 그대로 들이마시게 되고, 손이 가는 습관도 그대로 남아요.\n\n무엇이 들어 있든, 손이 가는 순간을 미리 정해 두면 도움이 돼요. 그때 대신 무엇을 할지 같이 정해 볼까요?\n\n(출처: 미국 CDC, WHO)`,
      chips: [chipGo('읽기: 연기 속에 든 것', '#/learn/body-cloud'), chipGo('읽기: 습관을 바꾸는 법', '#/learn/hab-loop')], offer: null,
    } : {
      text: `“Nicotine-free” isn’t a clean bill of health. Labels aren’t always accurate: products sold as nicotine-free have been found to contain nicotine. And without nicotine you still breathe in flavouring chemicals and tiny particles, and the habit of reaching for it stays.\n\nWhatever is in it, it helps to plan for the moments you usually reach for it. Want to pick what you’ll do instead at those times?\n\n(Sources: CDC, WHO)`,
      chips: [chipGo('Read: what’s in the cloud', '#/learn/body-cloud'), chipGo('Read: replace the routine', '#/learn/hab-loop')], offer: null,
    },
    secondhand: (c) => c.ko ? {
      text: `내뱉은 에어로졸은 그냥 사라지지 않아요. WHO는 전자담배 배출물이 주변 사람에게도 위험하다고 하고, 미국 CDC는 내뱉은 에어로졸 때문에 다른 사람도 니코틴과 해로운 물질에 노출될 수 있다고 해요. 임신 중 니코틴 노출은 태아에게 해로울 수 있어요.\n\n주변 사람이 끊고 싶은 이유라면, 그걸 나의 이유에 적어 두세요. 힘들 때 SOS에서 다시 보여 드려요.\n\n(출처: WHO, 미국 CDC)`,
      chips: [chipGo('읽기: 내 주변 사람들', '#/learn/body-others'), chipGo('내 이유 적기', '#/community?tab=story')], offer: null,
    } : {
      text: `What you breathe out doesn’t just vanish. The WHO says e-cigarette emissions pose risks to people nearby, and the CDC says exhaled aerosol can expose others to nicotine and other harmful substances. Nicotine during pregnancy can harm a developing baby.\n\nIf the people around you are part of your reason to stop, write that into your reasons. SOS shows it to you when you need it.\n\n(Sources: WHO, CDC)`,
      chips: [chipGo('Read: the people around you', '#/learn/body-others'), chipGo('Write my reasons', '#/community?tab=story')], offer: null,
    },
    better: (c) => c.ko ? {
      text: `솔직히 처음 며칠에서 2주 정도가 보통 가장 힘들어요. 그 뒤로 많은 사람에게 이런 변화가 와요.\n• 충동이 덜 자주, 덜 세게 와요\n• 기분과 잠이 안정되는 경우가 많아요 (이 근거는 주로 담배를 끊은 사람들의 연구예요)\n• 하루에도 여러 번 심장에 니코틴 자극을 주지 않게 돼요\n• 쓰던 시간과 돈이 돌아와요\n\n하루 체크인을 하면 변화가 그래프로 보여서 짐작하지 않아도 돼요.\n\n(출처: Smokefree.gov, Taylor 외 BMJ 2014 체계적 문헌고찰)`,
      chips: [chipGo('읽기: 끊으면 좋아지는 것', '#/learn/body-better'), chipGo('하루 체크인', '#/checkin')], offer: null,
    } : {
      text: `Honestly, the first days up to a couple of weeks are usually the hardest. After that, for most people:\n• cravings come less often and feel weaker\n• mood and sleep often steady (most of that evidence comes from people who quit smoking)\n• your heart stops getting a nicotine push many times a day\n• the time and money come back to you\n\nYour check-ins show the change as it happens, so you don’t have to guess.\n\n(Sources: Smokefree.gov; Taylor et al., BMJ 2014 systematic review)`,
      chips: [chipGo('Read: what gets better', '#/learn/body-better'), chipGo('Daily check-in', '#/checkin')], offer: null,
    },
    money: (c) => {
      const kept = B.stats.money(B.store.p());
      const n = kept != null ? kept.toLocaleString(c.ko ? 'ko-KR' : 'en-US') : '';
      return c.ko ? {
        text: `${kept != null ? `적어 둔 주간 비용으로 계산하면, 지금까지 약 ${n}만큼 아꼈어요.` : '일주일에 보통 얼마를 쓰는지 적어 두면, 아낀 돈을 계산해 드릴게요. 나의 여정에서 입력할 수 있어요.'}\n\n1년 비용은 ‘주간 비용 × 52’로 바로 볼 수 있어요. 일주일에 15,000원이면 1년에 78만 원이에요. 시간도 마찬가지예요. 하루 10번, 한 번에 3분이면 1년에 7일이 넘어요 (예시예요. 내 숫자로 계산해 보세요).`,
        chips: [chipGo('나의 여정', '#/journey'), chipGo('읽기: 시간과 돈', '#/learn/body-time')], offer: null,
      } : {
        text: `${kept != null ? `Based on the weekly amount you entered, you’ve kept about ${n} so far.` : 'If you enter how much you usually spend in a week, I’ll keep track of what you’ve kept. You can add it in My Journey.'}\n\nA quick way to see the yearly cost: weekly spend × 52. At 15,000 won a week that’s 780,000 won a year. Time adds up too: 10 times a day at about 3 minutes each is more than 7 days a year (an example; try your own numbers).`,
        chips: [chipGo('Open My Journey', '#/journey'), chipGo('Read: your time and money', '#/learn/body-time')], offer: null,
      };
    },
    method: (c) => c.ko ? {
      text: `둘 다 가능해요. 정한 날에 한 번에 끊는 사람도 있고, 먼저 줄였다가 끊는 사람도 있어요. 담배 연구에서는 두 방법의 성공률이 비슷했어요 (Cochrane 체계적 문헌고찰, 2019). 전자담배만 따로 본 연구는 아직 적어요.\n\n방법보다 중요한 건 계획과 도움이에요. 시작일, 가장 힘든 순간에 할 일, 충동이 올 때 기댈 곳을 정해 두세요.\n\nBREATH에서는 나의 vape의 ‘싸우는 방식’에서 ‘한 번에 끊기’나 ‘먼저 줄이기’(시작일 전까지 하루 한도)를 고를 수 있어요.`,
      chips: [chipGo('싸우는 방식 고르기', '#/vape'), chipSay('첫날 팁 알려줘')], offer: null,
    } : {
      text: `Both can work. Some people stop on a set day; others cut down first and then stop. For smoking, studies found the two approaches about equally successful (Cochrane systematic review, 2019). Research on vaping alone is still limited.\n\nWhat matters more than the method is a plan and support: a start date, something to do in your hardest moments, and somewhere to turn when an urge hits.\n\nIn BREATH you can pick either in My Vape: “Stop completely”, or “Cut down first” with a daily limit until your start date.`,
      chips: [chipGo('Choose how to fight', '#/vape'), chipSay('Tips for my first day')], offer: null,
    },
    quitDay: (c) => c.ko ? {
      text: `첫날을 조금 쉽게 만드는 방법이에요.\n• 시작일을 정하고, 믿는 사람 한 명에게 알려요.\n• 기기, 팟, 충전기는 손이 닿지 않는 곳에 두거나 정리해요.\n• 가장 힘들 것 같은 순간 두 개(밥 먹은 뒤? 친구랑 있을 때?)를 정하고, 그때 할 일을 미리 골라요.\n• 물, 간식, 손에 쥘 만한 걸 가까이 둬요.\n• 충동이 오면 버티다가가 아니라 시작될 때 바로 SOS를 열어요.\n\n첫날이 완벽하지 않아도 괜찮아요. 다시 시작해도 기록은 그대로 남아요.`,
      chips: [chipGo('읽기: 힘든 순간 대비하기', '#/learn/stay-plan'), chipGo('시작일 정하기', '#/journey'), chipGo('SOS 열기', '#/sos')], offer: null,
    } : {
      text: `A few things that make day one easier:\n• Pick the day and tell one person you trust.\n• Put devices, pods and chargers out of easy reach, or get rid of them.\n• Name your two hardest moments (after meals? with friends?) and decide what you’ll do instead.\n• Keep water, a snack or something for your hands nearby.\n• Open SOS when an urge starts, not after you’ve been fighting it for a while.\n\nIf day one doesn’t go perfectly, that’s okay. You can start again and your history stays.`,
      chips: [chipGo('Read: plan for high-risk moments', '#/learn/stay-plan'), chipGo('Set my start date', '#/journey'), chipGo('Open SOS', '#/sos')], offer: null,
    },
    dispose: (c) => c.ko ? {
      text: `일반 쓰레기로 버리지 말아 주세요. 전자담배에는 리튬 배터리가 들어 있어서 눌리거나 망가지면 불이 날 수 있어요. 사는 곳의 폐건전지나 소형 전자제품 수거 방법을 확인해 주세요 (주민센터나 구청에서 확인할 수 있어요). 그때까지는 뜨거운 곳을 피해서 두세요.\n\n손에 닿지 않게 치우는 건 좋은 시작이에요. 평소 손이 가던 순간에 대신 무엇을 할지도 같이 정해 볼까요?`,
      chips: [chipGo('읽기: 배터리와 버리는 법', '#/learn/body-battery'), chipSay('첫날 팁 알려줘')], offer: null,
    } : {
      text: `Please don’t put it in the household rubbish. Vapes have a lithium battery that can catch fire when it’s crushed or damaged. Check how your area collects batteries or small electronics (in Korea, your local community centre or district office can tell you), and keep it away from heat until then.\n\nGetting it out of reach is a good step. Want to plan what to do in the moments you’d usually reach for it?`,
      chips: [chipGo('Read: batteries and throwing a vape away', '#/learn/body-battery'), chipSay('Tips for my first day')], offer: null,
    },
    alcohol: (c) => c.ko ? {
      text: `술을 마시면 충동이 커지고 계획을 잊기 쉬워요. 전자담배를 피우는 사람과 함께 있는 자리이기도 하고요.\n\n도움이 되는 방법이에요.\n• 가기 전에 ‘오늘은 안 피운다’고 정해 두기\n• 손에 음료 들고 있기\n• 거절하는 말 하나 준비하기 (“난 괜찮아”)\n• 바람 쐬러 나갈 타이밍 정해 두기\n\n처음 몇 주는 그런 자리를 건너뛰거나 일찍 나오는 사람도 있어요. 그것도 괜찮아요.`,
      chips: [chipSay('거절하는 말을 알려줘'), chipGo('읽기: 술자리에서 버티기', '#/learn/stay-drinks')], offer: 'line',
    } : {
      text: `Drinking tends to make urges louder and plans easier to forget, and it often happens around people who vape.\n\nThings that help:\n• decide before you go that tonight is a no\n• keep a drink in your hand\n• have one line ready (“I’m good, thanks”)\n• know when you’ll step out for air\n\nIn the first weeks some people skip those nights or leave early. That’s fine too.`,
      chips: [chipSay('Give me something to say'), chipGo('Read: drinks and nights out', '#/learn/stay-drinks')], offer: 'line',
    },
    helpWhere: (c) => c.ko ? {
      text: `한국에서 무료로 도움받을 수 있는 곳이에요.\n• 금연상담전화 1544-9030: 전문 상담사와 전화로 이야기해요\n• 가까운 보건소 금연클리닉\n• 금연길라잡이 (nosmokeguide.go.kr): 프로그램과 정보\n• 청소년전화 1388: 청소년이라면 언제든\n\n도움받기 화면에 연결 링크를 모아 두었어요.`,
      chips: [chipGo('도움받기 열기', '#/community'), chipGo('청소년 가이드', '#/teens')], offer: null,
    } : {
      text: `Free help in Korea:\n• Quit-line 1544-9030: trained counsellors, by phone\n• Your local public health centre (보건소) runs a quit clinic\n• nosmokeguide.go.kr (금연길라잡이): programmes and information\n• Youth line 1388: for young people, any time\n\nThe Support page has all of them with links.`,
      chips: [chipGo('Open Support', '#/community'), chipGo('Teen guide', '#/teens')], offer: null,
    },
    unknown: (c) => c.ko ? {
      text: `그 질문에는 제가 잘 답하기 어려워요. 저는 이 기기 안에서 작동하는 간단한 코치라서, 준비된 주제를 잘 알아요. 이런 걸 물어볼 수 있어요.`,
      chips: [chipSay('니코틴이 뭐예요?'), chipSay('금단은 얼마나 가요?'), chipSay('담배보다 덜 해롭지 않아요?'), chipSay('앱에서 뭘 할 수 있어요?')], offer: null,
    } : {
      text: `I’m not sure I have a good answer to that. I’m a simple coach that runs on your device, so I know a set of topics well. Here are some you can ask me about:`,
      chips: [chipSay('What is nicotine?'), chipSay('How long does withdrawal last?'), chipSay('Is vaping safer than smoking?'), chipSay('What can the app do?')], offer: null,
    },
  };

  const TEEN_NOTE = {
    en: '\n\n(One more thing: you don’t have to carry this alone. A parent, a school nurse or another adult you trust can help — and in Korea the youth line 1388 is there for you.)',
    ko: '\n\n(참고로, 혼자 감당하지 않아도 돼요. 부모님이나 학교 보건 선생님 같은 믿을 수 있는 어른, 그리고 청소년전화 1388이 도움이 될 수 있어요.)',
  };

  function buildCtx(p, usr, text) {
    const j = B.stats.journey(p);
    const pers = p.settings.aiPersonalize;
    const tags = pers && p.plan ? p.plan.tags || [] : [];
    const first = tags.find((t) => t !== 'other');
    const tr = first && B.content.TRIGGERS.find((t) => t.id === first);
    const ko = wantsKo(text);
    return {
      ko, seed: u.hash(text + (p.chat ? p.chat.length : 0)),
      name: pers && usr && !usr.guest ? usr.name : '',
      state: j.state, days: j.days, longest: j.longest,
      checkins: Object.keys(p.checkins).length, sos: p.sos.filter((s) => s.done).length,
      trig: tr ? (ko ? B.i18n.tl('ko', tr.short) : tr.short) : '',
      reason: pers && p.reasons && p.reasons[0] ? p.reasons[0] : '',
      teen: (usr && usr.ageGroup === 'under18') || test('teen', text, ko),
      under18: usr && usr.ageGroup === 'under18',
    };
  }

  function localReply(text, history) {
    const p = B.store.p(); const usr = B.store.user();
    const t = String(text).trim();
    const c = buildCtx(p, usr, t);
    const ko = c.ko;
    const lastBot = [...history].reverse().find((m) => m.role === 'assistant');
    const offer = lastBot && lastBot.meta && lastBot.meta.offer;
    let r;

    const q = looksLikeQ(t), craving = test('craving', t, ko), feel = ['stress', 'anxiety', 'lowmot', 'withdrawal', 'bored'].some((k) => test(k, t, ko));
    const known = KNOW.find((k) => test(k, t, ko));
    if (test('crisis', t, ko)) r = R.crisis(c);
    else if (test('zeroNic', t, ko) && !test('symptom', t, ko)) r = R.zeroNic(c);
    else if (test('vsSmoking', t, ko) && !test('symptom', t, ko)) r = R.vsSmoking(c);
    else if (test('secondhand', t, ko) && !test('symptom', t, ko)) r = R.secondhand(c);
    else if (test('risks', t, ko) && !test('symptom', t, ko)) r = R.risks(c);
    else if (test('medical', t, ko)) r = R.medical(c);
    else if (test('slip', t, ko)) r = R.slip(c);
    else if (offer === 'teenwho' && test('notReady', t, ko)) r = R.teenNotReady(c);
    else if (offer === 'teenwho' && test('knowWho', t, ko)) r = R.teenWho(c);
    else if (offer === 'teenplan' && (test('yes', t, ko) || test('planTalk', t, ko))) r = R.teenPlan(c);
    else if (offer === 'teenplan' && test('no', t, ko)) r = R.teenNotReady(c);
    else if (test('planTalk', t, ko) && !test('craving', t, ko)) r = R.teenPlan(c);
    else if (test('shame', t, ko) && !test('craving', t, ko)) r = R.shame(c);
    else if (known && (q || (!craving && !feel))) r = R[known](c);          // a question, or a plain mention without feelings in it
    else if (craving && test('alcohol', t, ko)) r = R.alcohol(c);
    else if (test('craving', t, ko) && test('stress', t, ko)) r = R.cravingStress(c);
    else if (test('craving', t, ko) && test('bored', t, ko)) r = R.cravingBored(c);
    else if (test('craving', t, ko) && test('anxiety', t, ko)) r = R.cravingAnxiety(c);
    else if (test('craving', t, ko) && test('social', t, ko)) r = R.cravingSocial(c);
    else if (test('craving', t, ko)) r = R.craving(c);
    else if (test('withdrawal', t, ko)) r = R.withdrawal(c);
    else if (test('lowmot', t, ko)) r = R.lowmot(c);
    else if (test('stress', t, ko)) r = R.stress(c);
    else if (test('anxiety', t, ko)) r = R.anxiety(c);
    else if (test('bored', t, ko)) r = R.bored(c);
    else if (test('progress', t, ko)) r = R.progress(Object.assign(c));
    else if ((/(say|line|refuse|거절|말을 알려)/i.test(t) && (offer || test('social', t, ko))) || /(거절하는 ?말|어떻게 ?거절|뭐라고 ?거절|something to say|how (do|can) i say no|how to (say no|refuse))/i.test(t)) r = R.line(c);
    else if (offer === 'choose' && test('talk', t, ko)) r = R.talk(c);
    else if (test('talk', t, ko) && t.length < 60) r = R.talk(c);
    else if (offer === 'choose' && test('breathe', t, ko)) r = { text: ko ? '좋아요. 1분만 천천히 숨 쉬어 볼까요?' : 'Great — let’s take one slow minute together.', chips: [chipGo(ko ? '호흡 시작하기' : 'Start breathing', '#/sos?activity=breathing')], offer: null };
    else if (test('yes', t, ko) && offer === 'choose') r = { text: ko ? '좋아요. 가장 쉬운 것부터 해볼까요? 1분 호흡이 좋은 시작이에요.' : 'Good. Let’s start with the easiest one — a minute of slow breathing is a great first step.', chips: [chipGo(ko ? '호흡 시작하기' : 'Start breathing', '#/sos?activity=breathing'), chipSay(ko ? '이야기하고 싶어요' : 'Actually, I’d rather talk', ko ? '이야기하고 싶어요' : 'I’d rather talk')], offer: null };
    else if (test('yes', t, ko) && offer === 'reflect') r = R.talk(c);
    else if (test('no', t, ko)) r = R.decline(c);
    else if (test('thanks', t, ko)) r = R.thanks(c);
    else if (test('bye', t, ko)) r = R.bye(c);
    else if (test('hello', t, ko)) r = R.hello(c);
    else if (offer === 'mood' && /(good|great|fine|좋)/i.test(t)) r = { text: ko ? '다행이에요! 좋은 날도 기록해 두면 나중에 힘이 돼요. 오늘 체크인을 해볼까요?' : 'I’m glad to hear that! Good days are worth noting — they help on harder ones. Want to log today’s check-in?', chips: [chipGo(ko ? '체크인 하기' : 'Open check-in', '#/checkin')], offer: null };
    else if (offer === 'mood' && /(okay|ok|so-so|그저)/i.test(t)) r = { text: ko ? '그런 날도 있죠. 오늘 조금이라도 도움이 될 만한 걸 같이 찾아볼까요?' : 'Some days are just okay. Want to find one small thing that could make today a little easier?', chips: [chipGo(ko ? '오늘의 행동' : 'Today’s action', '#/dashboard'), chipSay(ko ? '이야기하고 싶어요' : 'I’d rather talk', ko ? '이야기하고 싶어요' : 'I’d rather talk')], offer: 'choose' };
    else if (offer === 'mood' && /(rough|bad|hard|힘들)/i.test(t)) r = R.stress(c);
    else if (test('help', t, ko)) r = R.help(c);
    else if (q && t.length > 6) r = R.unknown(c);
    else r = R.reflect(c);

    // teen / minor guard-rails
    if (c.teen && !r.safety && r !== null && !/1388/.test(r.text) && (test('teen', t, ko) || (c.under18 && history.filter((m) => m.role === 'assistant').length % 6 === 1))) r.text += TEEN_NOTE[ko ? 'ko' : 'en'];
    return r;
  }

  /* ---------------- remote (connected) mode ---------------- */
  function remoteContext(p, usr) {
    const j = B.stats.journey(p);
    const pers = p.settings.aiPersonalize;
    const ctx = { vapeFreeDays: j.state === 'active' ? j.days : null, journeyState: j.state, ageGroup: usr.ageGroup || null };
    if (pers && p.plan) Object.assign(ctx, { goal: p.plan.mode, triggers: p.plan.tags, difficulties: p.answers.hard || [], motivations: p.answers.motivation || [], supportPreference: p.answers.support || null });
    return ctx;
  }
  async function remoteReply(history, text) {
    const p = B.store.p(); const usr = B.store.user();
    const messages = history.filter((m) => m.role === 'user' || m.role === 'assistant').slice(-14).map((m) => ({ role: m.role, content: m.content }));
    messages.push({ role: 'user', content: text });
    const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 30000);
    try {
      const res = await fetch(B.cfg.aiEndpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages, context: remoteContext(p, usr) }), signal: ctrl.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!data || !data.text) throw new Error('empty');
      return { text: data.text, chips: (data.chips || []).slice(0, 4), offer: null, source: 'remote' };
    } finally { clearTimeout(to); }
  }

  /* ---------------- public API ---------------- */
  const coach = {
    connected: () => !!B.cfg.aiEndpoint,
    mode: () => (B.cfg.aiEndpoint ? 'connected' : 'demo'),
    greeting() {
      const usr = B.store.user(); const p = B.store.p();
      const name = p.settings.aiPersonalize && usr && !usr.guest ? usr.name : '';
      const text = name
        ? B.t('Hi, {name}. I’m your BREATH coach. I’m here to listen, help you make sense of urges, and suggest small things to try — without judgment or pressure.\n\nWhat’s on your mind today?', { name })
        : B.t('Hi. I’m your BREATH coach. I’m here to listen, help you make sense of urges, and suggest small things to try — without judgment or pressure.\n\nWhat’s on your mind today?');
      return {
        text: text + '\n\n' + B.t('You can also ask me about nicotine, withdrawal, or how BREATH works.'),
        chips: [chipSay(B.t('I have a craving right now')), chipSay(B.t('I’m feeling stressed')), chipSay(B.t('I couldn’t follow my plan today')), chipSay(B.t('How am I doing?')), chipSay(B.t('What can you do?'))], offer: 'choose',
      };
    },
    async reply(text, history) {
      const ko = wantsKo(text);
      // crisis wording is always answered locally, even in connected mode
      if (test('crisis', text, ko)) return Object.assign(localReply(text, history), { source: 'local' });
      if (coach.connected()) {
        try { return await remoteReply(history, text); } catch (e) { console.warn('[BREATH] AI endpoint unavailable, using on-device coach.', e); }
      }
      await new Promise((r) => setTimeout(r, 450 + Math.random() * 500)); // natural pacing
      return Object.assign(localReply(text, history), { source: 'local' });
    },
  };
  B.coach = coach;
})();
