// i18n.js — نظام لغات بسيط (عربي افتراضي + إنجليزي لاحقاً)
const KEY = 'meddy_lang';

const DICT = {
  ar: {
    'nav.learn': 'تعلّم',
    'nav.dashboard': 'الرئيسية',
    'nav.chat': 'المدرّب',
    'nav.practice': 'تدرّب',
    'nav.challenge': 'تدرّب',
    'nav.profile': 'حسابي',
    'nav.my-chats': 'محادثاتي',
    'nav.files': 'المكتبة',
    'nav.exam': 'محاكاة امتحان',
    'nav.bank': 'بنك الأخطاء',
    'nav.weekly': 'التقرير الأسبوعي',
    'nav.admin': 'لوحة الإدارة',
    'learn.title': 'مسار التعلّم',
    'learn.subtitle': 'تعلّم خطوة بخطوة على طريقة MEDDY.',
    'onboard.1.title': 'تعلّم على طريقة MEDDY',
    'onboard.1.text': 'مسار تدرّجي من الوحدات والمراحل والجلسات، خطوة بخطوة، مع تصحيح فوري وشرح مبسّط بالعربية والمصطلحات الإنجليزية.',
    'onboard.2.title': 'تدرّب وتحدَّ نفسك',
    'onboard.2.text': 'تحدٍّ يومي، تحدي لكل مادة، وتدريب حر وأنشطة سريعة داخل الجلسات — تكسبك XP وجواهر.',
    'onboard.3.title': 'حافزك مستمر',
    'onboard.3.text': 'سلاسل أيام (Streak)، دوريات، مهام يومية، وقلوب — تجربة مليئة بالحياة والإنجاز.',
    'common.next': 'التالي',
    'common.prev': 'السابق',
    'common.start': 'ابدأ الآن',
  },
  en: {
    'nav.learn': 'Learn',
    'nav.dashboard': 'Home',
    'nav.chat': 'Coach',
    'nav.practice': 'Practice',
    'nav.challenge': 'Practice',
    'nav.profile': 'Profile',
    'nav.my-chats': 'My Chats',
    'nav.files': 'Library',
    'nav.exam': 'Exam',
    'nav.bank': 'Mistakes',
    'nav.weekly': 'Weekly',
    'nav.admin': 'Admin',
    'learn.title': 'Learning Path',
    'learn.subtitle': 'Learn step by step, MEDDY-style.',
    'onboard.1.title': 'Learn MEDDY-style',
    'onboard.1.text': 'A progressive path of units, stages and sessions with instant feedback and clear explanations.',
    'onboard.2.title': 'Practice and challenge yourself',
    'onboard.2.text': 'A daily challenge, a subject challenge, free practice and quick in-session activities — earn XP and gems.',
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