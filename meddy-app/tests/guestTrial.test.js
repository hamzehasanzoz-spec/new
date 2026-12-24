import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';
import { getLesson } from '../src/content/lessons.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('السؤال التجريبي يعيد استخدام درس اصطناعي موجود ويُحمَّل كسولاً', () => {
  const landing = read('src/components/Landing.jsx');
  assert.match(landing, /const GUEST_TRIAL_LESSON_ID = 'med-cardio-1'/);
  assert.match(landing, /await import\('\.\.\/content\/lessons'\)/, 'تحميل بنك الدروس عند الطلب فقط');
  assert.match(landing, /getLesson\(GUEST_TRIAL_LESSON_ID\)/);
  assert.equal(/from ['"][^'"]*content\/(lessons|index)['"]/.test(landing), false, 'لا استيراد ثابت يثقل الحزمة الأولية');

  const lesson = getLesson('med-cardio-1');
  assert.ok(lesson, 'الدرس المرجعي موجود');
  assert.equal(lesson.type, 'mcq');
  assert.ok(lesson.payload.prompt.length > 0);
  assert.ok(Array.isArray(lesson.payload.options) && lesson.payload.options.length === 4);
  assert.ok(Number.isInteger(lesson.payload.answer) && lesson.payload.answer >= 0 && lesson.payload.answer < 4);
  assert.ok(lesson.payload.explanation.length > 0);
});

test('زر التجربة في صفحة الترحيب يكشف اللوحة وصولياً ويحافظ على زر أساسي واحد فوق الطية', () => {
  const landing = read('src/components/Landing.jsx');
  const hero = landing.slice(landing.indexOf('<section className="relative overflow-hidden">'), landing.indexOf('{/* المميزات */}'));
  assert.match(hero, /type="button"[\s\S]{0,260}onClick=\{toggleTrial\}/);
  assert.match(hero, /aria-expanded=\{showTrial\}/);
  assert.match(hero, /aria-controls="guest-trial-slot"/);
  assert.match(hero, /جرّب سؤالاً الآن/);
  assert.match(hero, /id="guest-trial-slot"/, 'هدف aria-controls موجود دائماً');
  assert.match(hero, /<GuestTrial payload=\{sample\} onSignUp=\{\(\) => onEnter\(true\)\} \/>/);
  const primaryInHero = hero.match(/<Button variant="primary"/g) || [];
  assert.equal(primaryInHero.length, 1, 'زر أساسي واحد فقط في البطل');
  assert.match(landing, /track\('guest_trial_start', \{\}\)/, 'حدث بدء التجربة للضيف');
});

test('مكوّن السؤال التجريبي يعلن الإجابة والشرح ويحوّل إلى إنشاء الحساب', () => {
  const trial = read('src/components/GuestTrial.jsx');
  assert.match(trial, /role="status" aria-live="polite"/);
  assert.match(trial, /aria-disabled=\{answered \|\| undefined\}/, 'الخيارات تبقى قابلة للتركيز بعد الإجابة');
  assert.match(trial, /if \(!answered\) setPicked\(i\)/, 'إجابة واحدة فقط');
  assert.match(trial, /payload\.explanation/, 'الشرح يظهر بعد الاختيار');
  assert.match(trial, /إجابة صحيحة\./);
  assert.match(trial, /ليست الإجابة الصحيحة\./);
  assert.match(trial, /أنشئ حسابك المجاني/);
  assert.match(trial, /<Button variant="primary" size="sm" onClick=\{onSignUp\}>/);
  assert.match(trial, /الإجابة الصحيحة<\/span>/, 'تحديد الإجابة الصحيحة لقارئ الشاشة');
  assert.match(trial, /id="guest-trial"/);
  assert.match(trial, /dir="auto"/, 'اتجاه النص المختلط يُحدَّد تلقائياً');
});

test('فحص الوصولية يغطي حالة السؤال التجريبي بعد الإجابة', () => {
  const audit = read('scripts/a11y-audit.mjs');
  assert.match(audit, /audit\('landing-trial-mobile-light'\)/);
  assert.match(audit, /clickByText\('جرّب سؤالاً الآن'\)/);
});
