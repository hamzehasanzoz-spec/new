// meddyContract.js — عقد شخصية ميدي كما هو معرّف في meddy-character/data.rml
// وmeddy-character/scene.rml. أي تغيير في الملفين يجب أن ينعكس هنا (يحميه اختبار).
//
// هذا الملف نقي بلا React أو Rive runtime كي يُستورد في الاختبارات والمكوّنات.

export const MEDDY_ARTBOARD = 'Meddy';
export const MEDDY_STATE_MACHINE = 'Meddy Machine';
export const MEDDY_VIEW_MODEL = 'Meddy';

export const MASCOT_STATES = {
  IDLE: 'idle',
  LISTENING: 'listening',
  THINKING: 'thinking',
  TALKING: 'talking',
  HAPPY: 'happy',
  SAD: 'sad',
  LOADING: 'loading',
  SUCCESS: 'success',
  ERROR: 'error',
  WELCOME: 'welcome',
  CELEBRATE: 'celebrate',
};

export const MEDDY_MOODS = [
  'neutral', 'happy', 'thinking', 'listening', 'speaking', 'empathetic',
  'sleepy', 'surprised', 'laugh', 'playful', 'sad', 'angry', 'bored',
  'shy', 'verySleepy', 'hungry', 'agree', 'disagree',
];

export const MEDDY_MOUTHS = [
  'rest', 'smileOpen', 'laugh', 'aa', 'ee', 'oo', 'f', 'v', 'l', 'ch',
  'th', 'frown', 'smallO', 'smileD', 'tongueOut', 'tongueSide', 'teethGrit',
  'shySmile', 'flat', 'wavy', 'bigO', 'w',
];

export const MEDDY_HANDS = ['rest', 'open', 'point', 'wave'];

// ترتيب الخصائص كما في data.rml (mood, mouth, poke, lookX, lookY, talk, hover, drag, hand).
export const MEDDY_VIEW_MODEL_PROPERTIES = [
  'mood', 'mouth', 'poke', 'lookX', 'lookY', 'talk', 'hover', 'drag', 'hand',
];

// خرائط حالات التطبيق (MASCOT_STATES) إلى View Model (mood + mouth + hand).
export const MASCOT_STATE_POSES = {
  [MASCOT_STATES.IDLE]: { mood: 'neutral', mouth: 'rest', hand: 'rest' },
  [MASCOT_STATES.LISTENING]: { mood: 'listening', mouth: 'rest', hand: 'rest' },
  [MASCOT_STATES.THINKING]: { mood: 'thinking', mouth: 'smallO', hand: 'rest' },
  [MASCOT_STATES.TALKING]: { mood: 'speaking', mouth: 'rest', hand: 'open' },
  [MASCOT_STATES.HAPPY]: { mood: 'happy', mouth: 'smileOpen', hand: 'rest' },
  [MASCOT_STATES.SAD]: { mood: 'empathetic', mouth: 'frown', hand: 'rest' },
  [MASCOT_STATES.LOADING]: { mood: 'thinking', mouth: 'smallO', hand: 'rest' },
  [MASCOT_STATES.SUCCESS]: { mood: 'happy', mouth: 'smileOpen', hand: 'rest' },
  [MASCOT_STATES.ERROR]: { mood: 'empathetic', mouth: 'frown', hand: 'rest' },
  [MASCOT_STATES.WELCOME]: { mood: 'happy', mouth: 'smileOpen', hand: 'wave' },
  [MASCOT_STATES.CELEBRATE]: { mood: 'laugh', mouth: 'laugh', hand: 'wave' },
};

// السيناريوهات الطبية الخمسة المنقولة من demo/index.html (مصدرها الديمو لا ملف .riv).
export const MEDDY_SCENARIOS = [
  {
    id: 'welcome', label: 'ترحيب بالمريض', mood: 'happy', mouth: 'smileOpen', hand: 'wave', duration: 3200,
    text: 'ابتسامة كبيرة + إيد تلوّح: «أهلًا فيك! أنا ميدي، هون لساعدك.»',
  },
  {
    id: 'medReminder', label: 'تذكير بالدوا', mood: 'speaking', mouth: 'oo', hand: 'open', duration: 3800,
    text: 'كفّ مفتوح قدّام + فم «أو»: «صار وقت الدوا! خد جرعتك متل ما كتبلك طبيبك.»',
  },
  {
    id: 'explainSteps', label: 'شرح خطوات', mood: 'thinking', mouth: 'smallO', hand: 'rest', duration: 4600,
    text: 'إيد عالخد والسبابة تنقر + فم صغير: «خلّينا نمشي خطوة خطوة…»',
  },
  {
    id: 'soothePain', label: 'تسكين ألم', mood: 'empathetic', mouth: 'frown', hand: 'rest', duration: 4200,
    text: 'حواجب حزينة وعيون مائلة: «فهمان إنك موجوع… خد نفس عميق، وأنا معك.»',
  },
  {
    id: 'goodbye', label: 'توديع', mood: 'happy', mouth: 'smileD', hand: 'wave', duration: 2800,
    text: 'ابتسامة وداع + إيد تلوّح: «سلامتك! منشوفك ع خير.»',
  },
];

// أعراض لوحة الديمو العشرة (نفس العقد: mood + mouth + hand + duration).
export const MEDDY_SYMPTOMS = [
  {
    id: 'headache', label: '🤕 صداع', mood: 'empathetic', mouth: 'frown', hand: 'rest', duration: 3600,
    text: '«فهمان عليك… خد نفس عميق، اشرب مي، وارتاح بمكان هادي وعتمة.»',
  },
  {
    id: 'fever', label: '🌡️ حرارة', mood: 'sad', mouth: 'wavy', hand: 'open', duration: 3600,
    text: '«حاسس فيك… خفّف اللبس، اشرب سوائل، وراقب حرارتك.»',
  },
  {
    id: 'stomach', label: '🤢 وجع بطن', mood: 'empathetic', mouth: 'wavy', hand: 'rest', duration: 3600,
    text: '«الله يعينك… حط إيدك ع بطنك وخذ وضعية مريحة.»',
  },
  {
    id: 'nausea', label: '🥴 غثيان', mood: 'empathetic', mouth: 'smallO', hand: 'rest', duration: 3600,
    text: '«تنفّس ببطء… اشرب رشفات مي صغيرة وارتاح.»',
  },
  {
    id: 'tired', label: '😴 تعب / نعسان', mood: 'verySleepy', mouth: 'smallO', hand: 'rest', duration: 3600,
    text: '«تعبت؟ خد قسط من الراحة… أنا معك.»',
  },
  {
    id: 'hungry', label: '🍽️ جوع / عطشان', mood: 'hungry', mouth: 'w', hand: 'rest', duration: 3600,
    text: '«جسمك بدو وقود… كل شي خفيف واشرب مي.»',
  },
  {
    id: 'cough', label: '😷 كحة', mood: 'empathetic', mouth: 'th', hand: 'open', duration: 3600,
    text: '«سلامتك… اشرب شي دافي وخذ نفس هادي.»',
  },
  {
    id: 'pain', label: '💢 ألم', mood: 'empathetic', mouth: 'frown', hand: 'rest', duration: 3600,
    text: '«أنا هون… خد نفس عميق، وخد الدوا حسب وصفة طبيبك.»',
  },
  {
    id: 'better', label: '✅ بخير / موافق', mood: 'agree', mouth: 'smileOpen', hand: 'rest', duration: 2600,
    text: '«ممتاز! فرحان إنك أحسن.»',
  },
  {
    id: 'refuse', label: '❌ لأ / رافض', mood: 'disagree', mouth: 'flat', hand: 'rest', duration: 2600,
    text: '«تمام… خلّينا نجرّب طريقة تانية.»',
  },
];

export function isValidMeddyPose(pose) {
  return !!pose
    && MEDDY_MOODS.includes(pose.mood)
    && MEDDY_MOUTHS.includes(pose.mouth)
    && MEDDY_HANDS.includes(pose.hand);
}

export function resolveMeddyPose(state) {
  return MASCOT_STATE_POSES[state] || MASCOT_STATE_POSES[MASCOT_STATES.IDLE];
}

export function getMeddyScenario(id) {
  return MEDDY_SCENARIOS.find((item) => item.id === id) || null;
}

export function getMeddySymptom(id) {
  return MEDDY_SYMPTOMS.find((item) => item.id === id) || null;
}
