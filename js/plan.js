/* BREATH — onboarding questions + personalised plan builder (rule-based, runs on-device) */
(function () {
  const B = window.BREATH;

  const QUESTIONS = [
    { id: 'why', title: 'What brings you to BREATH?', sub: 'There’s no wrong answer — this just helps us start in the right place.', multi: false,
      options: [
        { id: 'quit', label: 'I want to quit vaping.', icon: 'sprout' },
        { id: 'thinking', label: 'I am thinking about quitting.', icon: 'sparkles' },
        { id: 'understand', label: 'I want to understand my habits.', icon: 'eye' },
      ] },
    { id: 'motivation', title: 'What motivates you most?', sub: 'Choose any that fit.', multi: true, other: true,
      options: [
        { id: 'health', label: 'My health', icon: 'heart' },
        { id: 'family', label: 'My family and friends', icon: 'users' },
        { id: 'goals', label: 'My personal goals', icon: 'target' },
        { id: 'money', label: 'Saving money', icon: 'star' },
        { id: 'other', label: 'Other', icon: 'pencil' },
      ] },
    { id: 'triggers', title: 'When do you usually feel the urge to vape?', sub: 'Choose any that fit. We’ll use this to plan for those moments.', multi: true, other: true,
      options: [
        { id: 'stress', label: 'When I feel stressed', icon: 'zap' },
        { id: 'bored', label: 'When I am bored', icon: 'clock' },
        { id: 'friends', label: 'When I am with friends', icon: 'users' },
        { id: 'breaks', label: 'During breaks', icon: 'sun' },
        { id: 'work', label: 'At work or school', icon: 'book' },
        { id: 'anxiety', label: 'When I feel anxious', icon: 'activity' },
        { id: 'meals', label: 'After meals', icon: 'refresh' },
        { id: 'night', label: 'Late at night or when I am alone', icon: 'moon' },
        { id: 'other', label: 'Other', icon: 'pencil' },
      ] },
    { id: 'hard', title: 'What makes quitting difficult for you?', sub: 'Choose any that fit.', multi: true,
      options: [
        { id: 'cravings', label: 'Strong cravings', icon: 'wind' },
        { id: 'social', label: 'Social situations', icon: 'users' },
        { id: 'stress', label: 'Stress', icon: 'zap' },
        { id: 'habit', label: 'Habit and routine', icon: 'refresh' },
        { id: 'unsure', label: 'I am not sure', icon: 'meh' },
      ] },
    { id: 'support', title: 'What kind of support would you prefer?', sub: 'You can change this any time in Settings.', multi: false,
      options: [
        { id: 'daily', label: 'Daily encouragement', icon: 'sun' },
        { id: 'ai', label: 'AI conversations', icon: 'chat' },
        { id: 'activities', label: 'Practical activities', icon: 'walk' },
        { id: 'tracking', label: 'Progress tracking', icon: 'bars' },
        { id: 'all', label: 'All of them', icon: 'sparkles' },
      ] },
  ];

  const MOTIVATION_TEXT = {
    health: 'My health matters to me.',
    family: 'The people I care about.',
    goals: 'The goals I’m working toward.',
    money: 'I’d rather spend that money on something else.',
  };

  const STRATEGY = {
    stress: { icon: 'zap', title: 'When stress is the trigger', body: 'Slow breathing and a short step away first. Your coach can help untangle what’s underneath.', tools: ['Breathing exercise', 'AI coach'] },
    bored: { icon: 'clock', title: 'When boredom is the trigger', body: 'Keep a go-to list ready — a walk, one song, a quick stretch. Give your hands something to do.', tools: ['Activity list', 'Daily action'] },
    friends: { icon: 'users', title: 'When you’re with friends', body: 'Decide your line and your exit before you go. A drink or snack in your hand helps.', tools: ['Plan your line', 'SOS: social pressure'] },
    breaks: { icon: 'sun', title: 'When it’s break time', body: 'Keep the break, change the routine: a short walk, water, or a quick message to someone.', tools: ['Short break timer', 'Daily action'] },
    work: { icon: 'book', title: 'When work or school is the trigger', body: 'Deadlines, exams and long days build pressure, and a vape can become the only “real break”. Plan two-minute resets you can do at your desk — slow breathing, a walk to refill water — and decide what you’ll do at the moment the pressure peaks, before it arrives.', tools: ['Breathing exercise', 'Short break timer', 'Daily action'] },
    anxiety: { icon: 'activity', title: 'When anxiety is the trigger', body: 'Nicotine can feel calming, but part of that calm is relief from withdrawal — and anxiety often comes back louder afterwards. Start with slow breathing or 5-4-3-2-1 grounding, then talk it through with your coach. If anxiety feels heavy most days, a doctor or counselor can help in ways an app can’t.', tools: ['Breathing exercise', 'Grounding', 'AI coach'] },
    meals: { icon: 'refresh', title: 'When it’s after a meal', body: 'The end of a meal is one of the most automatic cues: the plate is cleared, the habit starts. Keep the cue and swap the routine — brush your teeth right away, take a five-minute walk, or make a cup of tea.', tools: ['Activity list', 'Daily action'] },
    night: { icon: 'moon', title: 'When it’s late at night or you’re alone', body: 'Quiet, tired moments make urges louder. Keep it out of the bedroom — or out of the house — and plan a short wind-down: water, a stretch, one song. If you wake up wanting one, the urge timer works at any hour.', tools: ['Urge timer', 'AI coach'] },
    other: { icon: 'sparkles', title: 'Other moments', body: 'We’ll learn your pattern together through quick check-ins and SOS notes.', tools: ['Daily check-in'] },
  };
  const FOCUS = {
    cravings: { icon: 'wind', title: 'Riding out strong cravings', body: 'The SOS tool is one tap away, with guided breathing and urge timers.' },
    social: { icon: 'users', title: 'Handling social situations', body: 'We’ll practice lines and exits so you feel ready before the moment arrives.' },
    stress: { icon: 'zap', title: 'Managing stress without nicotine', body: 'Short, practical ways to settle your body and your thoughts.' },
    habit: { icon: 'refresh', title: 'Rebuilding routines', body: 'Swap one routine moment at a time — small changes that stick.' },
    unsure: { icon: 'eye', title: 'Finding your patterns', body: 'A few days of check-ins will show what helps and what makes things harder.' },
  };
  const SUPPORT = {
    daily: { icon: 'sun', title: 'Daily encouragement', body: 'One small, doable action every day and a kind note on your dashboard.' },
    ai: { icon: 'chat', title: 'AI conversations', body: 'Your BREATH coach is ready any time you want to talk things through.' },
    activities: { icon: 'walk', title: 'Practical activities', body: 'Guided breathing, grounding and short breaks you can do right now.' },
    tracking: { icon: 'bars', title: 'Progress tracking', body: 'Check-ins, calendar and insights that show your own patterns.' },
  };

  function build(a = {}) {
    const why = a.why || 'understand';
    const trig = (a.triggers && a.triggers.length ? a.triggers : []).filter(Boolean);
    const hard = (a.hard && a.hard.length ? a.hard : []).filter((x) => FOCUS[x]);
    const support = a.support || 'all';
    const mode = why === 'quit' ? 'quit' : why === 'thinking' ? 'prepare' : 'explore';

    const headline = {
      quit: 'A calm, practical plan to quit — at your pace.',
      prepare: 'A gentle plan for thinking it through.',
      explore: 'A plan to understand your habits first.',
    }[mode];
    const intro = {
      quit: 'You’re ready to make a change. We’ll focus on the moments that matter most and keep every step small.',
      prepare: 'There’s no deadline. We’ll help you notice patterns and build confidence so the decision feels like yours.',
      explore: 'Understanding comes before change. Check-ins will show you when, why and how often the urge appears.',
    }[mode];

    const focus = (hard.length ? hard : ['unsure']).slice(0, 3).map((k) => FOCUS[k]);
    const strategies = (trig.length ? trig : ['other']).slice(0, 4).map((k) => Object.assign({ trigger: k }, STRATEGY[k] || STRATEGY.other));
    const supportKeys = support === 'all' ? ['daily', 'ai', 'activities', 'tracking'] : [support];
    const supportCards = supportKeys.map((k) => SUPPORT[k]);

    const firstStep = {
      quit: { title: 'Pick your start date', body: 'Start today or choose a day that feels right. You can change it later.' },
      prepare: { title: 'Try a few days of check-ins', body: 'Notice when urges show up. Set a quit date only when you’re ready.' },
      explore: { title: 'Log how today feels', body: 'A 30-second check-in is the best first step.' },
    }[mode];

    const reasons = (a.motivation || []).filter((x) => MOTIVATION_TEXT[x]).map((x) => MOTIVATION_TEXT[x]);
    if (a.motivationOther) reasons.push(String(a.motivationOther).slice(0, 140));

    return { mode, headline, intro, focus, strategies, support: supportCards, firstStep, reasons, tags: trig, goalSuggestion: mode === 'quit' ? 30 : 7, builtAt: Date.now() };
  }

  B.plan = { QUESTIONS, build, MOTIVATION_TEXT, STRATEGY, FOCUS, SUPPORT };
})();
