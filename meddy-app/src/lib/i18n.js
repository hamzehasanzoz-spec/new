// i18n.js — نظام لغات بسيط (عربي افتراضي + إنجليزي لاحقاً)
const KEY = 'meddy_lang';

const DICT = {
  ar: {
    'nav.learn': 'تعلّم',
    'nav.dashboard': 'الرئيسية',
    'nav.chat': 'الدردشة',
    'nav.games': 'الألعاب',
    'nav.profile': 'حسابي',
    'nav.my-chats': 'محادثاتي',
    'nav.files': 'ملفاتي',
    'nav.exam': 'محاكاة امتحان',
    'nav.bank': 'بنك الأخطاء',
    'nav.weekly': 'التقرير الأسبوعي',
    'nav.admin': 'لوحة الإدارة',
    'learn.title': 'مسار التعلّم',
    'learn.subtitle': 'تعلّم خطوة بخطوة على طريقة Duolingo.',
    'onboard.1.title': 'تعلّم على طريقة Duolingo',
    'onboard.1.text': 'مسار تدرّجي من الوحدات والمراحل والدروس، خطوة بخطوة، مع تصحيح فوري وشرح مبسّط بالعربية والمصطلحات الإنجليزية.',
    'onboard.2.title': 'تدرّب باللعب',
    'onboard.2.text': 'ألعاب سريرية ممتعة: تحدٍّ يومي، إطلاق سريع، حالات، ميد وردل، وفرز المرضى — كلها تكسبك XP وجواهر.',
    'onboard.3.title': 'حافزك مستمر',
    'onboard.3.text': 'سلاسل أيام (Streak)، دوريات، مهام يومية، وقلوب — تجربة مليئة بالحياة والإنجاز.',
    'common.next': 'التالي',
    'common.prev': 'السابق',
    'common.start': 'ابدأ الآن',
  },
  en: {
    'nav.learn': 'Learn',
    'nav.dashboard': 'Home',
    'nav.chat': 'Chat',
    'nav.games': 'Games',
    'nav.profile': 'Profile',
    'nav.my-chats': 'My Chats',
    'nav.files': 'Files',
    'nav.exam': 'Exam',
    'nav.bank': 'Mistakes',
    'nav.weekly': 'Weekly',
    'nav.admin': 'Admin',
    'learn.title': 'Learning Path',
    'learn.subtitle': 'Learn step by step, Duolingo-style.',
    'onboard.1.title': 'Learn Duolingo-style',
    'onboard.1.text': 'A progressive path of units, stages and lessons with instant feedback and clear explanations.',
    'onboard.2.title': 'Practice by playing',
    'onboard.2.text': 'Fun clinical games: daily challenge, rapid fire, cases, MedWordle and triage — earn XP and gems.',
    'onboard.3.title': 'Stay motivated',
    'onboard.3.text': 'Streaks, leagues, daily quests and hearts — a lively, rewarding experience.',
    'common.next': 'Next',
    'common.prev': 'Previous',
    'common.start': 'Start now',
  },
};

export function getLang() {
  try {
    return localStorage.getItem(KEY) || 'ar';
  } catch {
    return 'ar';
  }
}

export function setLang(lang) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {}
  applyLang(lang);
  window.dispatchEvent(new CustomEvent('meddy-lang-change'));
}

export function applyLang(lang) {
  const l = lang === 'en' ? 'en' : 'ar';
  document.documentElement.lang = l;
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
}

export function t(key) {
  const lang = getLang();
  return (DICT[lang] && DICT[lang][key]) || (DICT.ar[key]) || key;
}