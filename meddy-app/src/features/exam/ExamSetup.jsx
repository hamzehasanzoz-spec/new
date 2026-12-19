import React from 'react';
import Button from '../../components/ui/Button';
import SubjectSelect from '../../components/ui/SubjectSelect';
import { Page, PageHeader, Panel } from '../../components/ui/Page';
import ErrorState from '../../components/ui/ErrorState';
import { ArrowRight, Play } from 'lucide-react';
import { EXAM_PRESETS, BATCH_SIZE } from './examUtils';
import ExamReadiness from './ExamReadiness';
import ExamHistory from './ExamHistory';

/** مرحلة الإعداد: الجاهزية، اختيار المادة والحجم والدكتور، ثم بدء الامتحان. */
export default function ExamSetup({ exam, switchTab }) {
  const {
    subjectsList,
    subject,
    setSubject,
    subjectError,
    setSubjectError,
    presetIndex,
    setPresetIndex,
    professors,
    selectedProf,
    setSelectedProf,
    useFiles,
    setUseFiles,
    setupError,
    error,
    handleStart,
    loading,
    readiness,
    history,
    summary,
    subjectReport,
  } = exam;

  return (
    <Page>
      <PageHeader
        title="محاكاة الامتحان الحقيقي"
        description="امتحان كامل بمؤقت — تبدأ الأسئلة خلال ~15 ثانية."
        actions={switchTab ? (
          <Button variant="outline" size="sm" onClick={() => switchTab('dashboard')}>
            <ArrowRight size={16} /> الرئيسية
          </Button>
        ) : undefined}
      />

      {/* ── مركز الامتحان: الجاهزية قبل البدء ─────────────────────────────── */}
      <ExamReadiness readiness={readiness} />

      <Panel className="p-5 sm:p-6">
        <div className="space-y-6">
          <div>
            <SubjectSelect
              subjectsList={subjectsList}
              value={subject}
              onChange={(val) => { setSubject(val); if (val.trim()) setSubjectError(''); }}
              error={subjectError}
            />
          </div>

          <div>
            <label id="exam-size-label" className="text-xs font-semibold text-content-muted mb-2 block">حجم الامتحان</label>
            <div className="grid grid-cols-3 gap-2 sm:gap-3" role="group" aria-labelledby="exam-size-label">
              {EXAM_PRESETS.map((p, i) => {
                const active = presetIndex === i;
                return (
                  <Button
                    key={i}
                    variant={active ? 'primary' : 'ghost'}
                    size="sm"
                    onClick={() => setPresetIndex(i)}
                    aria-pressed={active}
                    className="justify-center px-2 py-3 sm:justify-between sm:px-4 sm:py-4"
                  >
                    <div className="text-center sm:text-right">
                      <div className="font-semibold text-sm">{p.label}</div>
                      <div className={`mt-0.5 text-[11px] sm:text-xs ${active ? 'text-white/90' : 'text-content-muted'}`}>{p.sub}</div>
                    </div>
                    <div className={`hidden text-xs sm:block ${active ? 'text-white/90' : 'text-content-subtle'}`}>
                      {Math.ceil(p.numQuestions / BATCH_SIZE)} دفعات
                    </div>
                  </Button>
                );
              })}
            </div>
          </div>

          {professors.length > 0 && (
            <div>
              <label id="exam-prof-label" className="text-xs font-semibold text-content-muted mb-2 block">شخصية الدكتور (اختياري)</label>
              <div className="flex flex-wrap gap-2" role="group" aria-labelledby="exam-prof-label">
                <Button
                  variant={selectedProf === null ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setSelectedProf(null)}
                  aria-pressed={selectedProf === null}
                >
                  عام
                </Button>
                {professors.map(prof => (
                  <Button
                    key={prof.id}
                    variant={selectedProf?.id === prof.id ? 'primary' : 'ghost'}
                    size="sm"
                    onClick={() => setSelectedProf(prof)}
                    aria-pressed={selectedProf?.id === prof.id}
                  >
                    د. {prof.name}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <label className="flex items-center gap-3 p-3 rounded-xl bg-surface-soft border border-border cursor-pointer hover:border-brand/50 transition-all duration-300 group">
            <input
              type="checkbox"
              checked={useFiles}
              onChange={e => setUseFiles(e.target.checked)}
              className="w-4 h-4 accent-brand cursor-pointer"
            />
            <span className="text-sm text-content group-hover:text-brand transition-colors">
              استخدم ملفاتي المرفوعة كمصدر أساسي
            </span>
          </label>

          {setupError && (
            <ErrorState
              error={setupError.message}
              title={setupError.title}
              className="max-w-none"
              variant="compact"
            />
          )}

          {error && (
            <ErrorState
              error={error.message}
              title={error.title}
              onRetry={error.retryable ? handleStart : undefined}
              className="mt-4 max-w-none"
              variant="compact"
            />
          )}

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleStart}
            disabled={loading}
            loading={loading}
            className="px-8"
          >
            <Play size={18} />{' بدء الامتحان'}
          </Button>
        </div>
      </Panel>

      {/* ── سجل المحاكاة وتقرير المواد/الزمن ────────────────────────────── */}
      <ExamHistory history={history} summary={summary} subjectReport={subjectReport} />
    </Page>
  );
}
