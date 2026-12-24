import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('لوحة الإدارة منسّق رفيع يوزّع التبويبات على وحدات مستقلة', () => {
  const src = read('src/components/AdminDashboard.jsx');
  assert.equal(src.includes("from '../lib/supabase'"), false, 'لا جلب مباشر داخل الشاشة');
  for (const mod of ['AdminOverview', 'AdminFunnel', 'AdminStudents', 'AdminSubjects', 'AdminFiles', 'AdminProfessors', 'AdminReview']) {
    assert.match(src, new RegExp(`<${mod}\\b`), `يستخدم ${mod}`);
  }
  assert.match(src, /useAdminData/);
  assert.match(src, /EditUserModal/);
  assert.match(src, /PreviewModal/);
  assert.ok(src.split('\n').length < 320, 'الشاشة بقيت قصيرة وقابلة للقراءة');
});

test('تبويبات الإدارة مجموعة tablist كاملة بأسهم وroving tabIndex ولوحة مرتبطة', () => {
  const src = read('src/components/AdminDashboard.jsx');
  assert.match(src, /role="tablist"/);
  assert.match(src, /aria-label="أقسام لوحة الإدارة"/);
  assert.match(src, /role="tab"/);
  assert.match(src, /aria-selected=\{active\}/);
  assert.match(src, /aria-controls=\{`admin-panel-\$\{tab\.id\}`\}/);
  assert.match(src, /tabIndex=\{active \? 0 : -1\}/);
  assert.match(src, /role="tabpanel"/);
  assert.match(src, /aria-labelledby=\{`admin-tab-\$\{activeTab\}`\}/);
  for (const key of ['ArrowLeft', 'ArrowRight', 'Home', 'End']) {
    assert.ok(src.includes(`'${key}'`), `يدعم ${key}`);
  }
  assert.match(src, /\.focus\(\)/, 'التركيز ينتقل مع التبويب');
});

test('حالات التحميل والخطأ في الإدارة محلية مع إعادة محاولة معلنة', () => {
  const dash = read('src/components/AdminDashboard.jsx');
  assert.match(dash, /admin\.loading && !admin\.loaded/);
  assert.match(dash, /role="alert"/);
  assert.match(dash, /إعادة المحاولة/);
  assert.match(dash, /aria-live="polite"/);

  const hook = read('src/features/admin/useAdminData.js');
  assert.match(hook, /setLoadError\(friendlyAction\('تحميل لوحة الإدارة', err\)\)/);
  assert.match(hook, /setLoaded\(true\)/);
  assert.equal(hook.includes('err.message'), false, 'لا نص خطأ خام');
  assert.match(hook, /if \(error\) throw error;/);
});

test('عمليات الإدارة تُرجع نجاحاً صريحاً وتغلق النوافذ عند النجاح فقط', () => {
  const hook = read('src/features/admin/useAdminData.js');
  for (const fn of ['updateUser', 'deleteUser', 'updateSubject', 'deleteSubject', 'updateProfessor', 'deleteProfessor', 'addProfessor', 'addStyle', 'reviewDocument']) {
    assert.match(hook, new RegExp(`const ${fn} = async`), `عملية ${fn}`);
  }
  assert.equal((hook.match(/return false;/g) || []).length >= 9, true, 'كل عملية تفشل بهدوء مع toast');

  const modals = read('src/features/admin/AdminModals.jsx');
  assert.match(modals, /const ok = await onSave\(\);/);
  assert.match(modals, /if \(ok\) onClose\(\);/);
  assert.match(modals, /if \(saving\) return;/);
});

test('نماذج الإدارة: دكاترة وأنماط وتعديل بملصقات مرتبطة وحوارات محكمة', () => {
  const profs = read('src/features/admin/AdminProfessors.jsx');
  assert.match(profs, /if \(await onAddProfessor\(newProf\)\) setNewProf\(EMPTY_PROF\)/);
  assert.match(profs, /if \(await onAddStyle\(newStyle\)\) setNewStyle\(EMPTY_STYLE\)/);
  assert.match(profs, /loading=\{savingProf\}/);
  assert.match(profs, /aria-label="اسم الدكتور"/);
  assert.match(profs, /aria-label="طريقة الشرح"/);

  const modals = read('src/features/admin/AdminModals.jsx');
  assert.match(modals, /useDialogA11y/);
  assert.match(modals, /aria-modal="true"/);
  assert.match(modals, /aria-labelledby="admin-modal-title"/);
  assert.match(modals, /aria-labelledby="admin-preview-title"/);
  assert.match(modals, /htmlFor="admin-edit-role"/);
  assert.match(modals, /htmlFor="admin-edit-subject-year"/);
  assert.match(modals, /htmlFor="admin-edit-prof-name"/);
});

test('أقسام الإدارة تعرض حالات فارغة واضحة', () => {
  assert.match(read('src/features/admin/AdminStudents.jsx'), /لا يوجد طلاب مسجلون بعد/);
  assert.match(read('src/features/admin/AdminSubjects.jsx'), /لا توجد مواد مضافة لهذه الكلية بعد/);
  assert.match(read('src/features/admin/AdminFiles.jsx'), /لا توجد ملفات مرفوعة بعد/);
  assert.match(read('src/features/admin/AdminProfessors.jsx'), /لا يوجد دكاترة مضافون بعد/);
  assert.match(read('src/features/admin/AdminReview.jsx'), /لا توجد ملفات للتدقيق/);
});

test('لوحة التغطية والمكتبة مقسّمتان إلى مكوّنات عرض مستقلة', () => {
  const coverage = read('src/features/admin/CoverageDashboard.jsx');
  assert.match(coverage, /import CoverageForm, \{ EMPTY_FORM \} from '\.\/CoverageForm'/);
  assert.match(coverage, /<CoverageForm/);
  assert.match(coverage, /import SubjectDetails from '\.\/CoverageSubjectDetails'/);
  assert.equal(/<form\b/.test(coverage), false, 'نموذج السؤال في ملفه المستقل');
  assert.equal(/function SubjectDetails/.test(coverage), false, 'تفاصيل المحاور في ملفها المستقل');
  const form = read('src/features/admin/CoverageForm.jsx');
  assert.match(form, /export const EMPTY_FORM = \{/);
  assert.match(form, /aria-label=\{`الخيار \$\{i \+ 1\} صحيح`\}/);
  assert.match(form, /aria-label=\{`نص الخيار \$\{i \+ 1\}`\}/);

  const library = read('src/features/admin/FilesLibrary.jsx');
  assert.match(library, /import FilesForm from '\.\/FilesForm'/);
  assert.match(library, /<FilesForm/);
  assert.match(library, /import FilesFilters from '\.\/FilesFilters'/);
  assert.match(library, /<FilesFilters/);
  assert.match(library, /const showFilters = merged\.length > 0 \|\| Boolean\(search \|\| subjectFilter \|\| kindFilter\)/);
  assert.match(library, /\{showFilters && \(/, 'الفلاتر تُخفى عند غياب الملفات');
  assert.equal(/<form\b/.test(library), false, 'نموذج الرفع في ملفه المستقل');
  const filesForm = read('src/features/admin/FilesForm.jsx');
  assert.match(filesForm, /aria-label="ملف المكتبة"/);
  assert.match(filesForm, /الحد الأقصى 4MB للملفات المحلية/);
  const filters = read('src/features/admin/FilesFilters.jsx');
  assert.match(filters, /aria-label="ابحث في المكتبة"/);
  assert.match(filters, /aria-label="تصفية حسب المادة"/);
  assert.match(filters, /aria-label="تصفية حسب النوع"/);
  assert.match(filters, /grid-cols-2 gap-2 md:grid-cols-\[1fr_180px_150px\]/, 'صفّا التصفية بجانب بعضهما على الجوال');
});
