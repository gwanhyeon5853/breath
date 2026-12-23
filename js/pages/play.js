/* BREATH — Mini games (#/play)
 *
 * Five short rounds in the spirit of flash-card apps. Each takes one or two minutes, is fun when you are bored, and
 * leaves one true thing behind. Everything runs on this device and is rule-based (no AI).
 *
 *   cards    flip cards "Why do people vape?" → "I knew that" / "New to me"
 *   quiz     true or myth: 8 of 16 statements, each with the answer, its source and the article
 *   match    the "Match" round: pair moments with swaps (or myths with facts) against the clock
 *   balance  would-you-rather, including "vape or cigarette", each with an honest note
 *   story    "my vape story": first try, favorite flavor, spend, … → a receipt and one thing to carry
 *   origin   "how did vaping begin?": ten yes-or-no questions on who made the e-cigarette, where and when, and what is in it → a timeline
 *
 * Content rules (same as the rest of the app): every fact comes from js/content.js (public-health sources);
 * money and time figures are the same "example" arithmetic as the fact cards; flavors are decoration only; nothing
 * here shames anyone or claims a medical effect. English is the source text — Korean lives in js/i18n-ko-play.js.
 */
(function () {
  'use strict';
  const B = window.BREATH;
  const u = B.u;
  const { html, raw, icon } = u;
  const t = (s, v) => B.t(s, v);

  /* ---------- small helpers ---------- */
  const rand = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const x = r[i]; r[i] = r[j]; r[j] = x; } return r; };
  const reduce = () => { try { return u.reduceMotion ? u.reduceMotion() : matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const store = () => { const p = B.store.p(); if (!p.play || typeof p.play !== 'object') p.play = {}; return p.play; };
  const commit = () => { B.store.save(); try { if (B.stats && B.stats.checkBadges) B.stats.checkBadges(); } catch (e) { /* a badge is a bonus, never a reason to break a game */ } };
  /* bring something that just appeared (an answer's explanation, the buttons under a flipped card) fully into view */
  const reveal = (el) => { if (!el || !el.scrollIntoView) return; try { el.scrollIntoView({ block: 'nearest', behavior: reduce() ? 'auto' : 'smooth' }); } catch (e) { el.scrollIntoView(false); } };
  const typing = (e) => !!(e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"]'));
  const won = (n) => (B.i18n.lang() === 'ko' ? n.toLocaleString('ko-KR') + '원' : '₩' + n.toLocaleString('en-US'));

  /* ====================================================================================================
   * CONTENT  (sources are the same ones the Learn articles cite; "art" is the article id to read more)
   * ==================================================================================================== */

  /* 1 · flip cards: what people say → what is really going on → what to try */
  const CARDS = [
    { id: 'calm', term: '“It calms me down.”', truth: 'Part of that calm is relief from mild withdrawal that nicotine itself caused. Over time the cycle can make stress feel harder to handle without it.', swap: 'Try slow breaths — in for 4, out for 6. A pause is the goal.', src: 'NHS · BMJ review', art: 'hlth-mood' },
    { id: 'bored', term: '“I’m just bored.”', truth: 'Vaping fits into almost any moment — at a desk, in a car, between classes — so the habit attaches to lots of parts of the day, not just one.', swap: 'Give one of those moments a new routine: a short walk, a stretch, a text to a friend, or a change of room.', src: 'CDC · FDA', art: 'nic-hard' },
    { id: 'friends', term: '“Everyone around me does it.”', truth: 'Social moments are one of the most common triggers — and one of the hardest, because saying no can feel like standing out.', swap: '“I’m good, thanks” is a full answer. Give your hands something to do: a drink, a snack, your phone.', src: 'Smokefree Teen · CDC', art: 'teen-friends' },
    { id: 'flavor', term: '“I just like the flavors.”', truth: 'A flavoring that’s safe to eat hasn’t automatically been shown to be safe to inhale. Some flavorings have been linked to serious lung disease in workers who breathed them in; whether vaping causes the same harm is still being studied.', swap: 'Taste is a real pleasure — you can still get it from food and drinks.', src: 'CDC · KDCA · WHO', art: 'body-cloud' },
    { id: 'water', term: '“It’s just water vapor.”', truth: 'The aerosol isn’t just water. Depending on the product it can include nicotine, flavoring chemicals, metals and ultrafine particles small enough to travel deep into the lungs.', swap: 'When you hear a claim, check what a health agency says — not an advertisement.', src: 'CDC · KDCA · WHO', art: 'body-cloud' },
    { id: 'safer', term: '“It’s safer than cigarettes.”', truth: 'If someone who smokes switches completely, their exposure to toxic chemicals may drop. But “less harmful” isn’t “safe” — and if you never smoked, vaping isn’t lowering any risk for you.', swap: 'The cleanest lungs are the ones that never take it in — and the body starts adjusting the day you stop.', src: 'CDC · WHO · KDCA · Surgeon General', art: 'body-myths' },
    { id: 'quitcig', term: '“It’ll help me quit cigarettes.”', truth: 'The evidence is debated. The WHO says e-cigarettes haven’t been proven effective for quitting at the population level, and using both is at least as dangerous as either alone.', swap: 'If you smoke and want to quit, ask a doctor, a pharmacist or a quit-line what works for you (Korea: 1544-9030).', src: 'CDC · WHO · KDCA · Surgeon General', art: 'body-myths' },
    { id: 'hook', term: '“I can stop whenever I want.”', truth: 'Nicotine reaches the brain within seconds and triggers a release of dopamine. With regular use the brain adapts, so you can start to need it just to feel “normal.” Needing more than one try to quit is common.', swap: 'A craving is a signal, not a weakness — waiting a few minutes is practice.', src: 'CDC · NIDA', art: 'nic-brain' },
    { id: 'loop', term: '“It’s just what I do after lunch.”', truth: 'Habits run on a loop: a cue (after lunch), a routine (vaping) and a reward (a break). Take the routine away without replacing it and you leave a gap.', swap: 'Keep the cue and the reward — swap only the routine, like a 5-minute walk for a real pause.', src: 'Smokefree.gov', art: 'hab-loop' },
    { id: 'track', term: '“It’s only a few puffs.”', truth: 'Because puffs are small, quick and easy to repeat, many people lose track of how much nicotine they take in over a day — and strength varies a lot between products.', swap: 'Check the strength on the label, and notice your own pattern in a daily check-in.', src: 'CDC · FDA', art: 'nic-hard' },
  ];

  /* 2 · true or myth */
  const QUIZ = [
    { s: 'Vape aerosol is just harmless water vapor.', a: false, why: 'It isn’t just water. It can carry nicotine, flavoring chemicals, metals and ultrafine particles that travel deep into the lungs.', src: 'CDC · KDCA · WHO', art: 'body-cloud' },
    { s: 'Nicotine reaches your brain within seconds.', a: true, why: 'When you inhale it, it reaches the brain within seconds and triggers the release of dopamine — a chemical involved in motivation and reward.', src: 'CDC · NIDA', art: 'nic-brain' },
    { s: 'A vape labeled “nicotine-free” is always nicotine-free.', a: false, why: 'Labels aren’t always accurate — products sold as nicotine-free have been found to contain it. Be wary of unregulated products.', src: 'CDC · WHO · KDCA · Surgeon General', art: 'body-myths' },
    { s: 'For many people, the strongest part of an urge passes within a few minutes.', a: true, why: 'Cravings tend to build, peak and fade — like a wave. Waiting one out is a skill, and every wave you ride is practice.', src: 'Smokefree.gov · NHS', art: 'crv-wave' },
    { s: 'Part of the calm you feel after vaping is relief from withdrawal that nicotine itself caused.', a: true, why: 'Over time this cycle can make stress feel harder to handle without nicotine.', src: 'NHS · BMJ review', art: 'hlth-mood' },
    { s: 'If you slip once, you’ve failed and have to start from zero.', a: false, why: 'Many people make several attempts before quitting nicotine for good. A slip is information about what was hard — not a verdict on you. In BREATH, starting again never deletes your history.', src: 'Smokefree.gov · NHS', art: 'wd-slip' },
    { s: 'Your brain keeps developing until about your mid-20s.', a: true, why: 'And nicotine can affect attention, learning, mood and impulse control while it does — one reason young people can become dependent more easily.', src: 'U.S. Surgeon General · CDC · NIDA', art: 'teen-brain' },
    { s: '“Safer than cigarettes” means “safe.”', a: false, why: 'If someone who smokes switches completely, their exposure to toxic chemicals may drop. But “less harmful” isn’t “safe” — and if you never smoked, vaping isn’t lowering any risk for you.', src: 'CDC · WHO · KDCA · Surgeon General', art: 'body-myths' },
    { s: 'Nicotine withdrawal is usually strongest in the first days up to a couple of weeks.', a: true, why: 'After that, symptoms tend to ease and cravings come less often. Timing varies a lot between people.', src: 'CDC · Smokefree.gov · NHS', art: 'wd-feel' },
    { s: 'The aerosol you breathe out only affects you.', a: false, why: 'Exhaled aerosol can expose the people next to you to nicotine and other harmful substances.', src: 'WHO · CDC', art: 'body-others' },
    { s: 'Young people who vape are more likely to use cigarettes later in life.', a: true, why: 'The WHO says young people who vape are almost three times more likely to use cigarettes later.', src: 'WHO', art: 'body-myths' },
    { s: 'Counseling or a quit-line can improve your chances of quitting.', a: true, why: 'Support from a trained counselor or a quitline increases the chances of quitting. In Korea the free quit-line is 1544-9030.', src: 'Cochrane · 금연길라잡이 · WHO', art: 'wd-help' },
    { s: 'A flavoring that’s safe to eat is automatically safe to inhale.', a: false, why: 'Some flavorings have been linked to serious lung disease in workers who breathed them in. Whether vaping causes the same harm is still being studied.', src: 'CDC · KDCA · WHO', art: 'body-cloud' },
    { s: 'A short pause — slow breaths, a sip of water, a walk — often gives you room to choose differently.', a: true, why: 'None of these moves is magic. The point is a pause between the urge and the action.', src: 'Smokefree.gov', art: 'crv-4d' },
    { s: 'Vaping is a proven way to quit cigarettes.', a: false, why: 'The evidence is debated. The WHO says e-cigarettes haven’t been proven effective for quitting at the population level, and using both is at least as dangerous as either alone.', src: 'CDC · WHO · KDCA · Surgeon General', art: 'body-myths' },
    { s: 'Nicotine raises your heart rate and blood pressure each time you take it.', a: true, why: 'It’s a stimulant. Soon after a dose your heart rate and blood pressure go up — “no smoke” doesn’t mean “no push on your heart.”', src: 'CDC · AHA · KDCA', art: 'body-heart' },
  ];

  /* 6 · how did vaping begin? Ten yes-or-no questions, asked in the order the story happened (history, places, what is inside).
     Every answer names its source; the figures (1963, 2003, 2004, 2006–2007, about 90% from Shenzhen, 2014, 2017, 2025) are the sources' own.
     No brand names; people are named only where the history names them. */
  const ORIGIN = [
    { s: 'Was the e-cigarette first thought up in the 2000s?', a: false, why: 'Much earlier. In 1963 Herbert A. Gilbert, an American, applied for a patent on a “smokeless non-tobacco cigarette” that warmed a flavoured liquid with a battery instead of burning tobacco. The patent was granted, but no company wanted to make it, so it was never sold.', src: 'U.S. Patent 3,200,819 · Smithsonian Magazine' },
    { s: 'Was the e-cigarette as we know it first made in China?', a: true, why: 'Yes. In 2003 Hon Lik, a pharmacist in China, patented the first e-cigarette that could be made and sold in large numbers.', src: 'South China Morning Post · The Irish Times' },
    { s: 'Did the man who made it smoke?', a: true, why: 'Yes. He smoked two to three packs of cigarettes a day and was struggling to quit. That is where the idea came from.', src: 'South China Morning Post' },
    { s: 'Was it sold all over the world from the start?', a: false, why: 'No. It went on sale in China first, in May 2004. It reached Europe around 2006 and the United States around 2007.', src: 'U.S. Surgeon General (2016) · Tobacco Control' },
    { s: 'Are most of the world’s e-cigarettes made in China today?', a: true, why: 'Yes. About 90% of them come from factories in one city, Shenzhen, according to Reuters.', src: 'Reuters' },
    { s: 'Is what comes out of an e-cigarette water vapour?', a: false, why: 'No. A small coil heats the liquid into an aerosol, a mist of tiny droplets and particles. The U.S. Surgeon General says it is not harmless “water vapour”.', src: 'U.S. Surgeon General · CDC', art: 'body-cloud' },
    { s: 'Is the liquid inside mostly water?', a: false, why: 'No. E-liquid is mostly propylene glycol and glycerin, plus flavourings and, in most products, nicotine.', src: 'FDA · CDC' },
    { s: 'Do heated tobacco sticks heat a liquid too?', a: false, why: 'No. They heat a stick made from tobacco leaf instead of a liquid. In Korea they have been sold since 2017.', src: 'KDCA' },
    { s: 'Has “vape” ever been a dictionary’s Word of the Year?', a: true, why: 'Yes. Oxford Dictionaries chose “vape” as its Word of the Year for 2014, after use of the word more than doubled in a year.', src: 'Oxford Dictionaries' },
    { s: 'Has any country banned disposable vapes?', a: true, why: 'Yes. Belgium was the first in the EU, from January 2025, and the UK followed in June 2025. Both gave health and the environment as reasons.', src: 'AP · UK Government' },
  ];
  /* the same story as a timeline, shown at the end */
  const ORIGIN_LINE = [
    { y: '1963', t: 'Herbert A. Gilbert, in the U.S., patents the first idea of an e-cigarette. It is never sold.' },
    { y: '2003', t: 'Hon Lik, a pharmacist in China, makes the e-cigarette as we know it.' },
    { y: '2004', t: 'It goes on sale in China.' },
    { y: '2006–2007', t: 'It reaches Europe, then the United States.' },
    { y: '2014', t: '“Vape” becomes Oxford Dictionaries’ Word of the Year.' },
    { y: '2017', t: 'Heated tobacco sticks go on sale in Korea.' },
    { y: '2025', t: 'Belgium, then the UK, ban disposable vapes.' },
    { y: 'Nowadays', t: 'About 90% of the world’s e-cigarettes are made in Shenzhen, China.' },
  ];

  /* 3 · match: pairs of [left, right] */
  const MATCH = {
    swaps: {
      title: 'Moments & swaps', intro: 'Match each moment with something to do instead.',
      pairs: [
        ['A stressful moment', 'Slow breaths, longer on the way out'],
        ['A break at work', 'A 5-minute walk'],
        ['With friends who vape', 'A drink or a snack in your hand'],
        ['An urge just hit', 'Delay — wait ten minutes before deciding'],
        ['Your mouth feels restless', 'Sip water slowly and notice it'],
        ['You’re bored', 'Change rooms, stretch or text someone'],
        ['Right after lunch', 'Keep the break, swap the routine'],
        ['You want to talk to a person', 'The quit-line (Korea: 1544-9030)'],
      ],
    },
    myths: {
      title: 'Myths & facts', intro: 'Match each myth with what health agencies actually say.',
      pairs: [
        ['“It’s just water vapor.”', 'It can carry nicotine, metals and ultrafine particles'],
        ['“It’s safer, so it’s safe.”', '“Less harmful” isn’t the same as “safe”'],
        ['“Mine has no nicotine.”', 'Labels aren’t always accurate'],
        ['“I can quit anytime.”', 'Dependence can build quickly'],
        ['“It helps me quit cigarettes.”', 'Not proven effective at the population level'],
        ['“A slip means I failed.”', 'Most people need more than one try'],
        ['“Flavors are food-safe.”', 'Safe to eat isn’t the same as safe to inhale'],
        ['“It only affects me.”', 'Exhaled aerosol can reach people nearby'],
      ],
    },
  };

  /* 4 · would you rather (f = which option is the "future you" pick; the third "neither" always is) */
  const BALANCE = [
    { a: 'Vape', b: 'Cigarette', c: 'Neither', f: 'c', note: 'Trick question. If someone who smokes switches completely, their exposure to toxic chemicals may drop — but “less harmful” isn’t “safe,” and if you never smoked, vaping isn’t lowering any risk for you. Both carry nicotine, which is addictive.', src: 'CDC · KDCA', art: 'body-myths' },
    { a: 'A trip, a gift or savings: 780,000 won', b: 'A year of vaping at 15,000 won a week', f: 'a', note: 'It’s an example — at 15,000 won a week, vaping adds up to 780,000 won a year. Try it with your own number.', src: 'Example', art: 'body-time' },
    { a: '7 whole days a year to do whatever you like', b: '10 vapes a day, about 3 minutes each', f: 'a', note: '10 × 3 minutes is 30 minutes a day — more than 7 full days a year. (An example — use your own numbers.)', src: 'Example', art: 'body-time' },
    { a: 'Wait out an urge: a few minutes of discomfort', b: 'Vape now: a minute of relief', f: 'a', note: 'Part of the relief is from withdrawal that nicotine itself caused, so the loop starts again. Every urge you wait out teaches your brain that you can.', src: 'NHS · Smokefree.gov', art: 'crv-wave' },
    { a: 'Tell one friend you’re quitting', b: 'Quit in secret', f: null, note: 'Both are fine. Many people find that one person who knows can quietly change the atmosphere — but starting privately is okay too.', src: 'Smokefree Teen', art: 'teen-awkward' },
    { a: 'Say “I’m good, thanks” to the very first puff', b: 'Try it anyway', f: 'a', note: 'Dependence can build quickly, especially in young people — and you can’t undo a first puff. But you can choose the next one.', src: 'Surgeon General · WHO', art: 'teen-brain' },
    { a: 'Your favorite flavor, every day', b: 'Lungs that never breathed it in', f: 'b', note: 'A flavoring that’s safe to eat isn’t automatically safe to inhale, and the long-term effects of vaping are still unknown. That’s a reason for caution, not a reassurance.', src: 'CDC · KDCA · WHO', art: 'body-cloud' },
    { a: 'Start again today', b: 'Wait for the perfect Monday', f: 'a', note: 'Both are allowed. A slip is information, not a verdict — and in BREATH, starting again never deletes your history.', src: 'Smokefree.gov · NHS', art: 'wd-slip' },
  ];

  /* 5 · my vape story */
  const WHEN = [
    { id: 'm3', t: 'In the last 3 months', y: 0.15 },
    { id: 'm12', t: '3–12 months ago', y: 0.6 },
    { id: 'y2', t: '1–2 years ago', y: 1.5 },
    { id: 'y5', t: '3–5 years ago', y: 4 },
    { id: 'y6', t: 'More than 5 years ago', y: 6 },
  ];
  const FIRST = [
    { id: 'vape', t: 'A vape', note: 'You’re not alone. The WHO says young people who vape are almost three times more likely to use cigarettes later in life.' },
    { id: 'cig', t: 'A cigarette', note: 'Thanks for being honest. Nicotine is nicotine — whichever way it arrived, the same tools help.' },
    { id: 'both', t: 'Both, around the same time', note: 'Using both is at least as dangerous as either alone, the WHO says. The good news: the same plan works for both.' },
  ];
  const SPEND = [
    { id: 's1', t: 'Under ₩5,000', w: 3000 },
    { id: 's2', t: '₩5,000 – ₩10,000', w: 7500 },
    { id: 's3', t: '₩10,000 – ₩20,000', w: 15000 },
    { id: 's4', t: '₩20,000 – ₩40,000', w: 30000 },
    { id: 's5', t: 'Over ₩40,000', w: 50000 },
  ];
  const PER = [
    { id: 'd1', t: 'A few times (1–5)', n: 3 },
    { id: 'd2', t: 'Quite a lot (6–15)', n: 10 },
    { id: 'd3', t: 'Almost all day (16–30)', n: 22 },
    { id: 'd4', t: 'Non-stop (more than 30)', n: 40 },
  ];
  const WORDS = [
    { id: 'w1', t: 'It’s not as harmless as it looks.' },
    { id: 'w2', t: 'You don’t need it to fit in.' },
    { id: 'w3', t: 'Save your money — you’ll want it for something better.' },
    { id: 'w4', t: 'Ask for help sooner. It’s allowed.' },
  ];
  const STORY_FLAVORS = ['strawberry', 'blueberry', 'blue-razz', 'mango', 'guava', 'peach', 'green-apple', 'melon', 'grape', 'lemon', 'lychee', 'passion-fruit', 'pineapple', 'strawberry-banana', 'kiwi', 'mint'];

  /* ====================================================================================================
   * SHARED PIECES
   * ==================================================================================================== */
  const GAMES = [
    { id: 'cards', title: 'Why do people vape?', blurb: 'Ten flip cards on the real reasons — and what to try instead.', time: '2 min', ic: 'book' },
    { id: 'quiz', title: 'True or myth?', blurb: 'Eight quick statements. The answer, the source and the story behind each one.', time: '1 min', ic: 'check-circle' },
    { id: 'match', title: 'Match up', blurb: 'Pair each moment with its swap — or each myth with its fact — against the clock.', time: '1 min', ic: 'zap' },
    { id: 'balance', title: 'Would you rather', blurb: 'Eight honest either-or choices, including vape or cigarette.', time: '2 min', ic: 'shuffle' },
    { id: 'story', title: 'My vape story', blurb: 'Six taps about your first puff, your favorite flavor and what it all added up to.', time: '2 min', ic: 'vape' },
    { id: 'origin', title: 'How did vaping begin?', blurb: 'Ten yes-or-no questions: who made the first e-cigarette, where and when, and what’s inside it.', time: '2 min', ic: 'globe' },
  ];

  /* little pictures for the hub cards (viewBox 0 0 120 80) */
  const ART = {
    cards: '<rect x="30" y="16" width="58" height="42" rx="9" fill="#fff" stroke="#101614" stroke-width="2.5" transform="rotate(-9 59 37)"/><rect x="38" y="20" width="58" height="42" rx="9" fill="#A9EBCB" stroke="#101614" stroke-width="2.5" transform="rotate(5 67 41)"/><path d="M58 40q8-10 16 0t-8 12" fill="none" stroke="#101614" stroke-width="3" stroke-linecap="round"/><circle cx="66" cy="57" r="1.8" fill="#101614"/>',
    quiz: '<circle cx="38" cy="40" r="22" fill="#A9EBCB" stroke="#101614" stroke-width="2.5"/><path d="m28 41 7 7 14-16" fill="none" stroke="#101614" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="84" cy="40" r="22" fill="#FFC9BD" stroke="#101614" stroke-width="2.5"/><path d="m75 31 18 18M93 31 75 49" fill="none" stroke="#101614" stroke-width="4" stroke-linecap="round"/>',
    match: '<rect x="14" y="14" width="30" height="24" rx="7" fill="#A9EBCB" stroke="#101614" stroke-width="2.5"/><rect x="76" y="42" width="30" height="24" rx="7" fill="#A9EBCB" stroke="#101614" stroke-width="2.5"/><rect x="76" y="14" width="30" height="24" rx="7" fill="#fff" stroke="#101614" stroke-width="2.5"/><rect x="14" y="42" width="30" height="24" rx="7" fill="#fff" stroke="#101614" stroke-width="2.5"/><path d="M44 26 76 54" stroke="#FF6A4D" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="1 7"/>',
    origin: '<circle cx="48" cy="42" r="24" fill="#A9EBCB" stroke="#101614" stroke-width="2.5"/><path d="M24 42h48M48 18c-9 7-9 41 0 48M48 18c9 7 9 41 0 48" fill="none" stroke="#101614" stroke-width="2" stroke-linecap="round"/><path d="M90 50c-9-10-13-16-13-22a13 13 0 0 1 26 0c0 6-4 12-13 22z" fill="#FFC9BD" stroke="#101614" stroke-width="2.5" stroke-linejoin="round"/><circle cx="90" cy="28" r="4.5" fill="#fff" stroke="#101614" stroke-width="2"/><path d="M72 66h36" stroke="#101614" stroke-width="2.5" stroke-linecap="round"/>',
    balance: '<path d="M60 22v46M40 68h40" stroke="#101614" stroke-width="3" stroke-linecap="round"/><path d="M24 30 96 22" stroke="#101614" stroke-width="3" stroke-linecap="round"/><path d="M12 40a14 8 0 0 0 28 0z" fill="#FFC9BD" stroke="#101614" stroke-width="2.5" stroke-linejoin="round"/><path d="M80 32a14 8 0 0 0 28 0z" fill="#A9EBCB" stroke="#101614" stroke-width="2.5" stroke-linejoin="round"/><path d="M26 30 12 40M26 30l14 10M94 22 80 32M94 22l14 10" stroke="#101614" stroke-width="2" stroke-linecap="round"/>',
  };
  const hubArt = (g, p) => {
    if (g.id === 'story') {
      const v = p.vape || {};
      const svg = B.vapeArt ? B.vapeArt.svg({ design: v.design || 'podmod', color: v.color || '#3F7BE8', color2: v.color2 || '', accent: v.accent || '#FFFFFF', pattern: v.pattern || 'stripes', flavor: v.flavor || 'blueberry', ice: !!v.ice, dmg: 0, shadow: false, bottle: false, label: '-' }) : '';
      return html`<span class="pg-art pg-art-vape" aria-hidden="true">${raw(svg)}</span>`;
    }
    return html`<svg class="pg-art" viewBox="0 0 120 80" aria-hidden="true" focusable="false">${raw(ART[g.id])}</svg>`;
  };

  /* the frame every game uses: a back link, a title, a counter and a thin progress bar */
  function frame(root, id, title) {
    root.innerHTML = html`<div class="wrap pg pg-${id}">
      <div class="pg-top rise">
        <a href="#/play" class="pg-back" data-pg-back>${icon('arrow-left')}<span>All games</span></a>
        <h1 class="pg-title">${title}</h1>
        <div class="pg-meter" id="pg-meter" aria-live="polite"></div>
      </div>
      <div class="pg-bar bar" aria-hidden="true"><i id="pg-prog" style="width:0%"></i></div>
      <div class="pg-stage" id="pg" tabindex="-1"></div>
    </div>`;
    return { stage: u.$('#pg', root), meter: u.$('#pg-meter', root), prog: u.$('#pg-prog', root) };
  }
  const srcTag = (src, art) => html`<span class="pg-src"><span class="pg-src-l">${t('Source')}</span> ${src}</span>${art ? html`<a class="pg-more" href="#/learn/${art}">${t('Read more')} ${icon('arrow-right')}</a>` : ''}`;
  const burst = (el) => { try { if (B.vapeArt && B.vapeArt.confetti && !reduce()) B.vapeArt.confetti(el); } catch (e) { /* decoration only */ } };

  /* ====================================================================================================
   * HUB
   * ==================================================================================================== */
  function hubStat(g, pl) {
    if (g.id === 'cards' && pl.cards) return t('Played {n} times', { n: pl.cards.plays || 0 });
    if (g.id === 'quiz' && pl.quiz) return t('Best: {n} of {n2}', { n: pl.quiz.best || 0, n2: 8 });
    if (g.id === 'match' && pl.match && (pl.match.swaps || pl.match.myths)) {
      const b = Math.min(pl.match.swaps || 1e9, pl.match.myths || 1e9); return t('Best time: {s}', { s: (b / 1000).toFixed(1) + 's' });
    }
    if (g.id === 'balance' && pl.balance) return t('Played {n} times', { n: pl.balance.plays || 0 });
    if (g.id === 'story' && pl.story) return t('Receipt saved');
    if (g.id === 'origin' && pl.origin) return t('Best: {n} of {n2}', { n: pl.origin.best || 0, n2: ORIGIN.length });
    return '';
  }
  function hub(root) {
    const p = B.store.p(), pl = store();
    root.innerHTML = html`<div class="wrap pg pg-hub">
      ${B.ui.header('Mini games', 'One-minute rounds. Fun when you’re bored — and you pick up something true each time.')}
      <div class="pg-grid">
        ${GAMES.map((g, i) => { const saved = g.id === 'story' && !!pl.story; return html`<a class="pg-card rise" style="--d:${i + 1}" href="#/play?g=${g.id}${saved ? '&r=1' : ''}" data-g="${g.id}">
          <span class="pg-card-art pg-c-${g.id}">${hubArt(g, p)}</span>
          <span class="pg-card-body">
            <span class="pg-card-top"><b>${g.title}</b><span class="tag">${icon('clock')} ${g.time}</span></span>
            <span class="pg-card-d muted">${g.blurb}</span>
            <span class="pg-card-foot"><span class="pg-card-stat">${hubStat(g, pl)}</span><span class="pg-play">${saved ? t('See my receipt') : t('Play')} ${icon('arrow-right')}</span></span>
          </span>
        </a>`; })}
      </div>
      <p class="pg-note muted small rise" style="--d:8">${icon('info')} <span>Everything here stays on your device. The facts come from public health sources — tap “Read more” in any game to see them. The games are a way to stay curious, not a test.</span></p>
    </div>`;
    return null;
  }

  /* ====================================================================================================
   * 1 · FLIP CARDS
   * ==================================================================================================== */
  function cardsGame(root) {
    const ui = frame(root, 'cards', 'Why do people vape?');
    const deck = shuffle(CARDS);
    const st = { i: 0, flipped: false, fresh: [] };

    function draw() {
      if (st.i >= deck.length) return done();
      const c = deck[st.i];
      ui.prog.style.width = Math.round((st.i / deck.length) * 100) + '%';
      ui.meter.textContent = t('Card {n} of {n2}', { n: st.i + 1, n2: deck.length });
      ui.stage.innerHTML = html`
        <button type="button" class="fc ${st.flipped ? 'is-flipped' : ''}" id="fc">
          <span class="fc-face fc-front" aria-hidden="${st.flipped}">
            <span class="fc-kicker">${t('People say')}</span>
            <span class="fc-term">${c.term}</span>
            <span class="fc-hint">${icon('refresh')} ${t('Tap to flip')}</span>
          </span>
          <span class="fc-face fc-back" aria-hidden="${!st.flipped}">
            <span class="fc-kicker">${t('What’s really going on')}</span>
            <span class="fc-truth">${c.truth}</span>
            <span class="fc-swap"><b>${t('Try instead')}</b> ${c.swap}</span>
          </span>
        </button>
        <div class="fc-under ${st.flipped ? 'on' : ''}" id="fc-under">
          <div class="pg-srcline">${srcTag(c.src, c.art)}</div>
          <div class="pg-actions">
            <button type="button" class="btn btn-outline" data-act="new">${t('New to me')}</button>
            <button type="button" class="btn btn-primary" data-act="knew">${t('I knew that')}</button>
          </div>
        </div>
        ${st.flipped ? '' : html`<div class="pg-actions pg-flipbtn"><button type="button" class="btn btn-primary" data-act="flip">${t('Flip the card')}</button></div>`}`;
      if (!st.flipped) { const f = u.$('#fc', root); if (f) f.focus({ preventScroll: true }); }
    }
    function flip() { st.flipped = !st.flipped; draw(); if (st.flipped) { const b = u.$('[data-act="knew"]', root); if (b && !reduce()) b.focus({ preventScroll: true }); reveal(u.$('#fc-under', root)); } }
    function answer(isNew) {
      if (!st.flipped) return;
      if (isNew) st.fresh.push(deck[st.i]);
      st.i++; st.flipped = false; draw();
    }
    function done() {
      ui.prog.style.width = '100%'; ui.meter.textContent = '';
      const pl = store(); pl.cards = Object.assign({}, pl.cards, { plays: ((pl.cards && pl.cards.plays) || 0) + 1, lastNew: st.fresh.length }); commit();
      const n = st.fresh.length;
      ui.stage.innerHTML = html`<div class="pg-done card">
        <h2>${n ? t('You picked up {n} new things', { n }) : t('You already knew them all — nice.')}</h2>
        <p class="muted">${n ? t('Knowing the real story makes the next urge a little easier to read. Here’s what was new:') : t('That’s a lot of knowledge. Try the quiz — or share a card with a friend who is still guessing.')}</p>
        ${n ? html`<ul class="pg-list">${st.fresh.map((c) => html`<li><b>${c.term}</b><a class="pg-more" href="#/learn/${c.art}">${t('Read more')} ${icon('arrow-right')}</a></li>`)}</ul>` : ''}
        <div class="pg-actions">
          <button type="button" class="btn btn-primary" data-act="again">${t('Go again')}</button>
          <a class="btn btn-outline" href="#/play?g=quiz">${t('Test yourself')}</a>
        </div>
      </div>`;
      ui.stage.focus({ preventScroll: true });
    }
    const onClick = (e) => {
      const a = e.target.closest('[data-act]'); const f = e.target.closest('#fc');
      if (f) return flip();
      if (!a) return;
      if (a.dataset.act === 'flip') flip();
      else if (a.dataset.act === 'knew') answer(false);
      else if (a.dataset.act === 'new') answer(true);
      else if (a.dataset.act === 'again') { deck.splice(0, deck.length, ...shuffle(CARDS)); st.i = 0; st.flipped = false; st.fresh = []; draw(); }
    };
    const onKey = (e) => {
      if (typing(e) || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { if (st.i < deck.length) { if (!st.flipped) flip(); else answer(e.key === 'ArrowLeft'); } }
    };
    root.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
    draw();
    return () => { root.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); };
  }

  /* ====================================================================================================
   * 2 · TRUE OR MYTH
   * ==================================================================================================== */
  function quizGame(root) {
    const ui = frame(root, 'quiz', 'True or myth?');
    let qs = shuffle(QUIZ).slice(0, 8);
    const st = { i: 0, picked: null, right: 0, streak: 0, top: 0, marks: [] };

    const dots = () => html`<ol class="qz-dots" aria-hidden="true">${qs.map((_q, k) => html`<li class="${st.marks[k] === 1 ? 'ok' : st.marks[k] === 0 ? 'no' : k === st.i ? 'now' : ''}"></li>`)}</ol>`;
    function draw() {
      if (st.i >= qs.length) return done();
      const q = qs[st.i];
      const shown = st.picked !== null;
      ui.prog.style.width = Math.round(((st.i + (shown ? 1 : 0)) / qs.length) * 100) + '%';
      ui.meter.textContent = t('Question {n} of {n2}', { n: st.i + 1, n2: qs.length });
      const good = shown && ((st.picked === 'true') === q.a);
      ui.stage.innerHTML = html`
        ${dots()}
        <div class="qz-card card ${shown ? (good ? 'is-good' : 'is-bad') : ''}">
          <span class="fc-kicker">${t('True or myth?')}</span>
          <p class="qz-s">${q.s}</p>
          <div class="qz-btns">
            <button type="button" class="qz-btn qz-true ${shown && q.a ? 'is-answer' : ''} ${st.picked === 'true' ? 'is-picked' : ''}" data-pick="true" ${shown ? 'disabled' : ''}>${icon('check')}<span>${t('True')}</span></button>
            <button type="button" class="qz-btn qz-myth ${shown && !q.a ? 'is-answer' : ''} ${st.picked === 'myth' ? 'is-picked' : ''}" data-pick="myth" ${shown ? 'disabled' : ''}>${icon('x')}<span>${t('Myth')}</span></button>
          </div>
          ${shown ? html`<div class="qz-fb" role="status">
            <b class="qz-verdict">${good ? t('Correct!') : t('Not quite.')} <span>${q.a ? t('That’s true.') : t('That’s a myth.')}</span></b>
            <p>${q.why}</p>
            <div class="pg-srcline">${srcTag(q.src, q.art)}</div>
            <div class="pg-actions"><button type="button" class="btn btn-primary" data-act="next" id="qz-next">${st.i + 1 >= qs.length ? t('See my score') : t('Next')}</button></div>
          </div>` : ''}
        </div>
        ${st.streak >= 2 && !shown ? html`<p class="qz-streak">${icon('zap')} ${t('{n} right in a row', { n: st.streak })}</p>` : ''}`;
      if (shown) { const n = u.$('#qz-next', root); if (n) n.focus({ preventScroll: true }); reveal(u.$('.qz-fb', root)); }
    }
    function pick(v) {
      if (st.picked !== null) return;
      const q = qs[st.i]; st.picked = v;
      const ok = (v === 'true') === q.a;
      st.marks[st.i] = ok ? 1 : 0; if (ok) { st.right++; st.streak++; st.top = Math.max(st.top, st.streak); } else st.streak = 0;
      draw();
    }
    function done() {
      ui.prog.style.width = '100%'; ui.meter.textContent = '';
      const pl = store(); const prev = pl.quiz || {};
      pl.quiz = { best: Math.max(prev.best || 0, st.right), plays: (prev.plays || 0) + 1 }; commit();
      const msg = st.right >= 7 ? 'You really know your facts. Share one with a friend who’s still guessing.' : st.right >= 4 ? 'Nice — and you picked up a few new things on the way.' : 'That’s exactly what this is for. Every round teaches something new — and the myths are everywhere.';
      ui.stage.innerHTML = html`<div class="pg-done card">
        <div class="qz-score" aria-label="${t('Score {n} of {n2}', { n: st.right, n2: qs.length })}"><b>${st.right}</b><span>/ ${qs.length}</span></div>
        <h2>${st.right >= 7 ? t('Sharp!') : st.right >= 4 ? t('Nice work!') : t('Now you know.')}</h2>
        <p class="muted">${msg}</p>
        ${st.top >= 3 ? html`<p class="qz-streak">${icon('zap')} ${t('Best streak: {n} in a row', { n: st.top })}</p>` : ''}
        <div class="pg-actions">
          <button type="button" class="btn btn-primary" data-act="again">${t('Play again')}</button>
          <a class="btn btn-outline" href="#/play?g=match">${t('Try Match')}</a>
          <a class="btn btn-ghost" href="#/learn/body-myths">${t('Read the five myths')}</a>
        </div>
      </div>`;
      if (st.right >= 7) burst(ui.stage);
      ui.stage.focus({ preventScroll: true });
    }
    const onClick = (e) => {
      const p = e.target.closest('[data-pick]'); if (p) return pick(p.dataset.pick);
      const a = e.target.closest('[data-act]'); if (!a) return;
      if (a.dataset.act === 'next') { st.i++; st.picked = null; draw(); }
      else if (a.dataset.act === 'again') { qs = shuffle(QUIZ).slice(0, 8); Object.assign(st, { i: 0, picked: null, right: 0, streak: 0, top: 0, marks: [] }); draw(); }
    };
    const onKey = (e) => {
      if (typing(e) || e.ctrlKey || e.metaKey) return;
      if (st.i >= qs.length) return;
      const k = e.key.toLowerCase();
      if (st.picked === null) { if (k === 't' || k === 'arrowleft') pick('true'); else if (k === 'm' || k === 'f' || k === 'arrowright') pick('myth'); }
      else if (k === 'arrowright' || k === 'n') { st.i++; st.picked = null; draw(); }
    };
    root.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
    draw();
    return () => { root.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); };
  }

  /* ====================================================================================================
   * 3 · MATCH
   * ==================================================================================================== */
  function matchGame(root, query) {
    const ui = frame(root, 'match', 'Match up');
    let setId = query.set === 'myths' ? 'myths' : 'swaps';
    let tiles = [], sel = -1, lock = false, started = 0, raf = 0, elapsed = 0, found = 0, misses = 0, over = false;
    const timers = [];
    const later = (fn, ms) => { const h = setTimeout(fn, ms); timers.push(h); return h; };
    const fmtT = (ms) => { const s = ms / 1000; return Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0'); };
    const PAIRS = 6;

    function deal() {
      cancelAnimationFrame(raf); started = 0; elapsed = 0; sel = -1; lock = false; found = 0; misses = 0; over = false;
      const pairs = shuffle(MATCH[setId].pairs).slice(0, PAIRS);
      tiles = shuffle(pairs.reduce((a, pr, i) => a.concat([{ pair: i, text: pr[0], done: false }, { pair: i, text: pr[1], done: false }]), []));
      draw();
    }
    function tick() { elapsed = performance.now() - started; const tm = u.$('#mt-time', root); if (tm) tm.textContent = fmtT(elapsed); raf = requestAnimationFrame(tick); }
    function draw() {
      ui.prog.style.width = Math.round((found / PAIRS) * 100) + '%';
      ui.meter.textContent = t('{n} of {n2} pairs', { n: found, n2: PAIRS });
      const best = (store().match || {})[setId];
      ui.stage.innerHTML = html`
        <div class="mt-tabs" role="group" aria-label="${t('Choose a set')}">
          ${['swaps', 'myths'].map((k) => html`<button type="button" class="chip" data-set="${k}" aria-pressed="${k === setId}">${MATCH[k].title}</button>`)}
        </div>
        <p class="muted mt-intro">${MATCH[setId].intro}</p>
        <div class="mt-bar"><span class="mt-clock">${icon('timer')} <b id="mt-time">${fmtT(elapsed)}</b></span>${best ? html`<span class="mt-best muted xs">${t('Best time: {s}', { s: (best / 1000).toFixed(1) + 's' })}</span>` : ''}</div>
        <div class="mt-grid" id="mt-grid">
          ${tiles.map((x, i) => html`<button type="button" class="mt-tile ${x.done ? 'is-done' : ''} ${sel === i ? 'is-sel' : ''}" data-i="${i}" ${x.done ? 'disabled tabindex="-1"' : ''}><span>${x.text}</span></button>`)}
        </div>`;
    }
    function finish() {
      over = true; cancelAnimationFrame(raf);
      const pl = store(); const m = Object.assign({}, pl.match); const prev = m[setId]; const isBest = !prev || elapsed < prev; if (isBest) m[setId] = Math.round(elapsed); pl.match = m; commit();
      ui.prog.style.width = '100%'; ui.meter.textContent = '';
      const other = setId === 'swaps' ? 'myths' : 'swaps';
      ui.stage.innerHTML = html`<div class="pg-done card">
        <div class="qz-score" aria-label="${t('Time {s}', { s: fmtT(elapsed) })}"><b>${(elapsed / 1000).toFixed(1)}</b><span>${t('seconds')}</span></div>
        <h2>${isBest && prev ? t('A new best!') : t('Cleared!')}</h2>
        <p class="muted">${misses > 1 ? t('{n} wrong guesses along the way — that’s how you learn the pairs.', { n: misses }) : misses === 1 ? t('One wrong guess along the way — that’s how you learn the pairs.') : t('Not a single wrong guess. Impressive.')}</p>
        <div class="pg-actions">
          <button type="button" class="btn btn-primary" data-act="again">${t('Play again')}</button>
          <button type="button" class="btn btn-outline" data-set="${other}">${MATCH[other].title}</button>
          <a class="btn btn-ghost" href="#/play?g=quiz">${t('Test yourself')}</a>
        </div>
      </div>`;
      if (isBest) burst(ui.stage);
      ui.stage.focus({ preventScroll: true });
    }
    function tap(i) {
      if (lock || over || tiles[i].done) return;
      if (!started) { started = performance.now(); raf = requestAnimationFrame(tick); }
      if (sel === i) { sel = -1; return draw(); }
      if (sel < 0) { sel = i; return mark(); }
      const a = tiles[sel], b = tiles[i];
      if (a.pair === b.pair) {
        a.done = b.done = true; found++; sel = -1;
        const els = u.$$('.mt-tile', root); [els[tiles.indexOf(a)], els[i]].forEach((el) => el && el.classList.add('is-pop'));
        if (found >= PAIRS) { cancelAnimationFrame(raf); elapsed = performance.now() - started; over = true; }
        later(() => { if (found >= PAIRS) finish(); else draw(); }, reduce() ? 0 : 360);
        ui.prog.style.width = Math.round((found / PAIRS) * 100) + '%'; ui.meter.textContent = t('{n} of {n2} pairs', { n: found, n2: PAIRS });
      } else {
        misses++; lock = true;
        const els = u.$$('.mt-tile', root); const ia = sel; sel = -1;
        [els[ia], els[i]].forEach((el) => el && el.classList.add('is-no'));
        later(() => { lock = false; draw(); }, reduce() ? 250 : 520);
      }
    }
    function mark() { u.$$('.mt-tile', root).forEach((el, k) => el.classList.toggle('is-sel', k === sel)); }
    const onClick = (e) => {
      const tl = e.target.closest('.mt-tile'); if (tl) return tap(+tl.dataset.i);
      const s = e.target.closest('[data-set]'); if (s) { setId = s.dataset.set; return deal(); }
      const a = e.target.closest('[data-act="again"]'); if (a) deal();
    };
    root.addEventListener('click', onClick);
    deal();
    return () => { root.removeEventListener('click', onClick); cancelAnimationFrame(raf); timers.forEach(clearTimeout); };
  }

  /* ====================================================================================================
   * 4 · WOULD YOU RATHER
   * ==================================================================================================== */
  function balanceGame(root) {
    const ui = frame(root, 'balance', 'Would you rather');
    let qs = shuffle(BALANCE).slice(0, BALANCE.length);
    const st = { i: 0, pick: null, future: 0 };
    function draw() {
      if (st.i >= qs.length) return done();
      const q = qs[st.i]; const shown = st.pick !== null;
      ui.prog.style.width = Math.round(((st.i + (shown ? 1 : 0)) / qs.length) * 100) + '%';
      ui.meter.textContent = t('Choice {n} of {n2}', { n: st.i + 1, n2: qs.length });
      const opt = (k, text) => html`<button type="button" class="bl-opt bl-${k} ${st.pick === k ? 'is-picked' : ''} ${shown && st.pick !== k ? 'is-dim' : ''}" data-pick="${k}" ${shown ? 'disabled' : ''}><span class="bl-k">${k.toUpperCase()}</span><span class="bl-t">${text}</span></button>`;
      ui.stage.innerHTML = html`
        <p class="bl-q">${q.c ? t('Which one?') : t('Would you rather…')}</p>
        <div class="bl-opts ${q.c ? 'has-c' : ''}">
          ${opt('a', q.a)}<span class="bl-or" aria-hidden="true">${t('or')}</span>${opt('b', q.b)}
        </div>
        ${q.c ? html`<button type="button" class="bl-c ${st.pick === 'c' ? 'is-picked' : ''}" data-pick="c" ${shown ? 'disabled' : ''}>${q.c}</button>` : ''}
        ${shown ? html`<div class="bl-note card" role="status">
          <p>${q.note}</p>
          <div class="pg-srcline">${srcTag(q.src, q.art)}</div>
          <div class="pg-actions"><button type="button" class="btn btn-primary" data-act="next" id="bl-next">${st.i + 1 >= qs.length ? t('See what I chose') : t('Next')}</button></div>
        </div>` : ''}`;
      if (shown) { const n = u.$('#bl-next', root); if (n) n.focus({ preventScroll: true }); reveal(u.$('.bl-note', root)); }
    }
    function pick(k) { if (st.pick !== null) return; const q = qs[st.i]; st.pick = k; if (q.f === k) st.future++; draw(); }
    function done() {
      ui.prog.style.width = '100%'; ui.meter.textContent = '';
      const pl = store(); pl.balance = { plays: ((pl.balance && pl.balance.plays) || 0) + 1, future: st.future }; commit();
      ui.stage.innerHTML = html`<div class="pg-done card">
        <div class="qz-score" aria-label="${t('Future-you picks: {n} of {n2}', { n: st.future, n2: qs.filter((x) => x.f).length })}"><b>${st.future}</b><span>/ ${qs.filter((x) => x.f).length}</span></div>
        <h2>${t('Your future self picked this many')}</h2>
        <p class="muted">${t('There are no right answers here — just something to notice. You can’t change the first puff, but you can choose the next one.')}</p>
        <div class="pg-actions">
          <a class="btn btn-primary" href="#/play?g=story">${t('Tell my vape story')}</a>
          <button type="button" class="btn btn-outline" data-act="again">${t('Play again')}</button>
          <a class="btn btn-ghost" href="#/sos">${t('I have an urge right now')}</a>
        </div>
      </div>`;
      ui.stage.focus({ preventScroll: true });
    }
    const onClick = (e) => {
      const p = e.target.closest('[data-pick]'); if (p) return pick(p.dataset.pick);
      const a = e.target.closest('[data-act]'); if (!a) return;
      if (a.dataset.act === 'next') { st.i++; st.pick = null; draw(); }
      else if (a.dataset.act === 'again') { qs = shuffle(BALANCE); Object.assign(st, { i: 0, pick: null, future: 0 }); draw(); }
    };
    const onKey = (e) => {
      if (typing(e) || e.ctrlKey || e.metaKey || st.i >= qs.length) return;
      const k = e.key.toLowerCase();
      if (st.pick === null) { if (k === 'a' || k === 'arrowleft') pick('a'); else if (k === 'b' || k === 'arrowright') pick('b'); else if (k === 'c' && qs[st.i].c) pick('c'); }
      else if (k === 'n' || k === 'arrowright') { st.i++; st.pick = null; draw(); }
    };
    root.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
    draw();
    return () => { root.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); };
  }

  /* ====================================================================================================
   * 5 · MY VAPE STORY  (choices only — no free text is collected or stored)
   * ==================================================================================================== */
  const STEPS = ['when', 'flavor', 'first', 'spend', 'per', 'words'];
  function storyGame(root, query) {
    const ui = frame(root, 'story', 'My vape story');
    const A = B.vapeArt;
    const prev = store().story;
    const st = { step: 0, a: {} };
    if (query.r && prev) { st.a = Object.assign({}, prev); st.step = STEPS.length; }

    const byId = (list, id) => list.find((x) => x.id === id);
    const radio = (list, key, label) => html`<div class="st-opts" role="radiogroup" aria-label="${label}">${list.map((o) => html`<button type="button" class="st-opt ${st.a[key] === o.id ? 'is-on' : ''}" role="radio" aria-checked="${st.a[key] === o.id}" data-key="${key}" data-val="${o.id}"><span>${t(o.t)}</span></button>`)}</div>`;

    function drawStep() {
      const k = STEPS[st.step];
      ui.prog.style.width = Math.round((st.step / STEPS.length) * 100) + '%';
      ui.meter.textContent = t('Question {n} of {n2}', { n: st.step + 1, n2: STEPS.length });
      let q = '', body = '', hint = '';
      if (k === 'when') { q = 'When did you first try a vape?'; body = radio(WHEN, 'when', t(q)); }
      else if (k === 'flavor') {
        q = 'Which flavor did you like best?';
        body = html`<div class="st-fl" role="radiogroup" aria-label="${t(q)}">${STORY_FLAVORS.map((id) => html`<button type="button" class="st-fv ${st.a.flavor === id ? 'is-on' : ''}" role="radio" aria-checked="${st.a.flavor === id}" data-flavor="${id}" style="--c:${A.flavorOf(id).color}"><span class="st-fi">${raw(A.fruit(id, 34))}</span><span>${A.flavorName(A.flavorOf(id), false, t)}</span></button>`)}</div>
          <div class="st-row"><label class="st-ice"><input type="checkbox" id="st-ice" ${st.a.ice ? 'checked' : ''}> <span>${t('Ice')}</span></label><button type="button" class="chip" data-flavor="none" aria-pressed="${st.a.flavor === 'none'}">${t('No favorite')}</button></div>`;
        hint = 'Flavors are just taste — pick the one you remember.';
      }
      else if (k === 'first') { q = 'Which came first: a vape or a cigarette?'; body = radio(FIRST, 'first', t(q)); }
      else if (k === 'spend') { q = 'About how much did you spend on vaping a week?'; body = radio(SPEND, 'spend', t(q)); hint = 'A rough guess is fine.'; }
      else if (k === 'per') { q = 'How many times a day did you vape, at your most?'; body = radio(PER, 'per', t(q)); }
      else if (k === 'words') { q = 'If you could tell the person who took that first puff one thing, what would it be?'; body = radio(WORDS, 'words', t(q)); }
      const first = FIRST.find((x) => x.id === st.a.first);
      ui.stage.innerHTML = html`<div class="st-card card">
        <p class="st-q">${q}</p>
        ${hint ? html`<p class="muted small st-hint">${hint}</p>` : ''}
        ${body}
        ${k === 'first' && first ? html`<p class="st-note" role="status">${first.note}</p>` : ''}
        <div class="pg-actions st-nav">
          ${st.step > 0 ? html`<button type="button" class="btn btn-ghost" data-act="back">${icon('arrow-left')} ${t('Back')}</button>` : html`<span></span>`}
          <button type="button" class="btn btn-primary" data-act="next" ${st.a[k] ? '' : 'disabled'}>${st.step === STEPS.length - 1 ? t('Show my receipt') : t('Next')}</button>
        </div>
      </div>`;
    }

    const calc = (a) => {
      const w = byId(WHEN, a.when) || WHEN[2], sp = byId(SPEND, a.spend) || SPEND[2], pr = byId(PER, a.per) || PER[1];
      const total = Math.max(10000, Math.round((sp.w * 52 * w.y) / 10000) * 10000);
      const year = sp.w * 52;
      const days = (pr.n * 3 * 365) / 1440;                 // "about 3 minutes each" — the same example the fact cards use
      return { w, sp, pr, total, year, days };
    };
    function receipt() {
      ui.prog.style.width = '100%'; ui.meter.textContent = '';
      const a = st.a, c = calc(a);
      const fl = a.flavor && a.flavor !== 'none' ? A.flavorName(A.flavorOf(a.flavor), !!a.ice, t) : t('No favorite');
      const has = B.store.p().vape;
      ui.stage.innerHTML = html`<div class="st-receipt-wrap">
        <div class="st-receipt" role="group" aria-label="${t('My vape receipt')}">
          <div class="rc-head"><b>${t('MY VAPE RECEIPT')}</b><span>${u.fmtDate ? u.fmtDate(u.today()) : u.today()}</span></div>
          <dl class="rc-rows">
            <div><dt>${t('First puff')}</dt><dd>${t(c.w.t)}</dd></div>
            <div><dt>${t('Favorite flavor')}</dt><dd>${a.flavor && a.flavor !== 'none' ? html`<span class="rc-fi">${raw(A.fruit(a.flavor, 20))}</span>` : ''}${fl}</dd></div>
            <div><dt>${t('Spent per week')}</dt><dd>${t(c.sp.t)}</dd></div>
            <div><dt>${t('Times per day')}</dt><dd>${t(c.pr.t)}</dd></div>
          </dl>
          <div class="rc-sum">
            <div><span>${t('Since the first puff')}</span><b>${t('about {amount}', { amount: won(c.total) })}</b></div>
            <div><span>${t('Time, per year')}</span><b>${t('about {n} days', { n: c.days.toFixed(1) })}</b></div>
            <div class="rc-next"><span>${t('The next 12 months at this pace')}</span><b>${t('about {amount}', { amount: won(c.year) })}</b></div>
          </div>
          <p class="rc-fine">${t('Rough guesses from the middle of the ranges you picked, and about 3 minutes a time. Use your own numbers for the real figure.')}</p>
          <div class="rc-zig" aria-hidden="true"></div>
        </div>
        <div class="st-after">
          <p class="st-big">${t('You can’t change the first puff. You can choose the next one.')}</p>
          <p class="muted">${a.words && byId(WORDS, a.words) ? html`${t('Your note to that first-puff you:')} <b>“${t(byId(WORDS, a.words).t)}”</b>` : ''}</p>
          <div class="pg-actions">
            <button type="button" class="btn btn-green" data-act="reason" id="st-reason">${icon('pen')} ${t('Use it as my reason')}</button>
            ${has ? html`<a class="btn btn-primary" href="#/dashboard">${t('Back to my vape')}</a>` : html`<a class="btn btn-primary" href="#/vape">${t('Turn it into a character')}</a>`}
            <a class="btn btn-outline" href="#/sos">${t('I have an urge right now')}</a>
          </div>
          <button type="button" class="btn btn-ghost" data-act="redo">${t('Start over')}</button>
        </div>
      </div>`;
      ui.stage.focus({ preventScroll: true });
    }
    function finish() {
      const pl = store(); pl.story = Object.assign({}, st.a, { at: Date.now() }); commit();
      receipt();
    }
    function addReason() {
      const w = byId(WORDS, st.a.words); if (!w) return;
      const p = B.store.p(); const text = t(w.t);
      if (p.reasons.includes(text)) { u.toast(t('It’s already in your reasons.'), { icon: 'check-circle' }); return; }
      p.reasons.push(text); B.store.save();
      u.toast(t('Saved to your reasons. You’ll see it in SOS.'), { icon: 'check-circle' });
      const b = u.$('#st-reason', root); if (b) { b.disabled = true; }
    }
    const onClick = (e) => {
      const o = e.target.closest('.st-opt'); const fv = e.target.closest('[data-flavor]'); const a = e.target.closest('[data-act]');
      if (o) { st.a[o.dataset.key] = o.dataset.val; drawStep(); const nx = u.$('[data-act="next"]', root); if (nx) nx.focus({ preventScroll: true }); return; }
      if (fv) { st.a.flavor = fv.dataset.flavor; const ic = u.$('#st-ice', root); st.a.ice = !!(ic && ic.checked); drawStep(); return; }
      if (!a) return;
      if (a.dataset.act === 'next') { if (st.step >= STEPS.length - 1) finish(); else { st.step++; drawStep(); } }
      else if (a.dataset.act === 'back') { st.step = Math.max(0, st.step - 1); drawStep(); }
      else if (a.dataset.act === 'reason') addReason();
      else if (a.dataset.act === 'redo') { st.a = {}; st.step = 0; drawStep(); }
    };
    const onChange = (e) => { if (e.target.id === 'st-ice') { st.a.ice = e.target.checked; } };
    root.addEventListener('click', onClick); root.addEventListener('change', onChange);
    if (st.step >= STEPS.length) receipt(); else drawStep();
    return () => { root.removeEventListener('click', onClick); root.removeEventListener('change', onChange); };
  }

  /* ====================================================================================================
   * 6 · HOW DID VAPING BEGIN?  yes or no, in story order; each answer tells what really happened, then a timeline at the end
   * ==================================================================================================== */
  function originGame(root) {
    const ui = frame(root, 'origin', 'How did vaping begin?');
    const qs = ORIGIN;
    const st = { i: 0, picked: null, right: 0, marks: [] };
    const dots = () => html`<ol class="qz-dots" aria-hidden="true">${qs.map((_q, k) => html`<li class="${st.marks[k] === 1 ? 'ok' : st.marks[k] === 0 ? 'no' : k === st.i ? 'now' : ''}"></li>`)}</ol>`;
    function draw() {
      if (st.i >= qs.length) return done();
      const q = qs[st.i], shown = st.picked !== null, good = shown && ((st.picked === 'yes') === q.a);
      ui.prog.style.width = Math.round(((st.i + (shown ? 1 : 0)) / qs.length) * 100) + '%';
      ui.meter.textContent = t('Question {n} of {n2}', { n: st.i + 1, n2: qs.length });
      ui.stage.innerHTML = html`
        ${dots()}
        <div class="qz-card og-card card ${shown ? (good ? 'is-good' : 'is-bad') : ''}">
          <p class="qz-s">${q.s}</p>
          <div class="qz-btns">
            <button type="button" class="qz-btn qz-true ${shown && q.a ? 'is-answer' : ''} ${st.picked === 'yes' ? 'is-picked' : ''}" data-pick="yes" ${shown ? 'disabled' : ''}>${icon('check')}<span>${t('Yes')}</span></button>
            <button type="button" class="qz-btn qz-myth ${shown && !q.a ? 'is-answer' : ''} ${st.picked === 'no' ? 'is-picked' : ''}" data-pick="no" ${shown ? 'disabled' : ''}>${icon('x')}<span>${t('No')}</span></button>
          </div>
          ${shown ? html`<div class="qz-fb" role="status">
            <b class="qz-verdict">${good ? t('Correct!') : t('Not quite.')} <span>${q.a ? t('The answer is yes.') : t('The answer is no.')}</span></b>
            <p>${q.why}</p>
            <div class="pg-srcline">${srcTag(q.src, q.art)}</div>
            <div class="pg-actions"><button type="button" class="btn btn-primary" data-act="next" id="og-next">${st.i + 1 >= qs.length ? t('See the whole story') : t('Next')}</button></div>
          </div>` : ''}
        </div>`;
      if (shown) { const n = u.$('#og-next', root); if (n) n.focus({ preventScroll: true }); reveal(u.$('.qz-fb', root)); }
    }
    function pick(v) {
      if (st.picked !== null) return;
      const q = qs[st.i]; st.picked = v;
      const ok = (v === 'yes') === q.a; st.marks[st.i] = ok ? 1 : 0; if (ok) st.right++;
      draw();
    }
    function done() {
      ui.prog.style.width = '100%'; ui.meter.textContent = '';
      const pl = store(); const prev = pl.origin || {};
      pl.origin = { best: Math.max(prev.best || 0, st.right), plays: (prev.plays || 0) + 1 }; commit();
      const top = st.right >= 8, mid = st.right >= 5;
      ui.stage.innerHTML = html`<div class="pg-done card og-done">
        <div class="qz-score" aria-label="${t('Score {n} of {n2}', { n: st.right, n2: qs.length })}"><b>${st.right}</b><span>/ ${qs.length}</span></div>
        <h2>${top ? t('You know the story!') : mid ? t('Nice work!') : t('Now you know.')}</h2>
        <p class="muted">${top ? t('You know where it all came from. Tell a friend one thing they didn’t know.') : mid ? t('Some of it was new, and that’s the fun part.') : t('Most people have never heard this story. Now you have.')}</p>
        <div class="og-line">
          <h3>${t('Vaping, from the start')}</h3>
          <ol>${ORIGIN_LINE.map((x) => html`<li><b>${x.y}</b><span>${x.t}</span></li>`)}</ol>
        </div>
        <div class="pg-actions">
          <button type="button" class="btn btn-primary" data-act="again">${t('Play again')}</button>
          <a class="btn btn-outline" href="#/play?g=quiz">${t('Try True or myth')}</a>
        </div>
      </div>`;
      if (top) burst(ui.stage);
      ui.stage.focus({ preventScroll: true });
    }
    const next = () => { st.i++; st.picked = null; draw(); };
    const onClick = (e) => {
      const p = e.target.closest('[data-pick]'); if (p) return pick(p.dataset.pick);
      const a = e.target.closest('[data-act]'); if (!a) return;
      if (a.dataset.act === 'next') next();
      else if (a.dataset.act === 'again') { Object.assign(st, { i: 0, picked: null, right: 0, marks: [] }); draw(); }
    };
    const onKey = (e) => {
      if (typing(e) || e.ctrlKey || e.metaKey || st.i >= qs.length) return;
      const k = e.key.toLowerCase();
      if (st.picked === null) { if (k === 'y' || k === 'arrowleft') pick('yes'); else if (k === 'n' || k === 'arrowright') pick('no'); }
      else if (k === 'arrowright' || k === 'enter') { if (k === 'enter' && e.target && e.target.closest && e.target.closest('button,a')) return; next(); }
    };
    root.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
    draw();
    return () => { root.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); };
  }

  /* ====================================================================================================
   * ROUTE
   * ==================================================================================================== */
  const GAME_FN = { cards: cardsGame, quiz: quizGame, match: matchGame, balance: balanceGame, story: storyGame, origin: originGame };
  function page(root, _params, query) {
    const fn = GAME_FN[query.g];
    if (!fn) return hub(root);
    return fn(root, query);
  }
  B.route('/play', { layout: 'app', title: 'Mini games', auth: true, needsOnboarding: true, cls: 'v-play', page });
  B.play = { GAMES, CARDS, QUIZ, MATCH, BALANCE, STORY: { WHEN, FIRST, SPEND, PER, WORDS }, ORIGIN, ORIGIN_LINE };
})();
