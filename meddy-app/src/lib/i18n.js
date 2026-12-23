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
    'nav.insights': 'رؤى التعلّم',
    'nav.admin': 'لوحة الإدارة',
    'nav.more': 'المزيد',
    'learn.title': 'مسار التعلّم',
    'learn.subtitle': 'تعلّم خطوة بخطوة على طريقة MEDDY.',
    'onboard.1.title': 'تعلّم على طريقة MEDDY',
    'onboard.1.text': 'مسار واضح: وحدة، مادة، جلسة قصيرة.',
    'onboard.2.title': 'تدرّب وتحدَّ نفسك',
    'onboard.2.text': 'تحدٍّ يومي وأنشطة سريعة تكسبك XP.',
    'onboard.3.title': 'حافزك مستمر',
    'onboard.3.text': 'سلسلة، دوري، وقلوب تعيدك كل يوم.',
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
    'nav.insights': 'Insights',
    'nav.admin': 'Admin',
    'nav.more': 'More',
    'learn.title': 'Learning Path',
    'learn.subtitle': 'Learn step by step, MEDDY-style.',
    'onboard.1.title': 'Learn MEDDY-style',
    'onboard.1.text': 'A clear path: unit, subject, short session.',
    'onboard.2.title': 'Practice and challenge yourself',
    'onboard.2.text': 'A daily challenge and quick activities earn you XP.',
    'onboard.3.title': 'Stay motivated',
    'onboard.3.text': 'A streak, a league, and hearts that bring you back.',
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