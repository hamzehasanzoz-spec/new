import React from 'react';
import { Target, BookOpen, Lock, Check, Play } from 'lucide-react';
import { SectionHeader, Panel, Badge, ProgressBar } from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ShowMore from '../../components/ui/ShowMore';
import { getSystem } from '../../content';
import { subjectProgress } from '../learn/sessions';
import { getChallengeResult } from '../learn/progress';

/** SubjectChallenges — اختيار المسار وقائمة تحديات المواد (20 سؤالاً، نجاح 80%). */
export default function SubjectChallenges({
  selectableTracks,
  activeTrack,
  onSelectTrack,
  subjects,
  visibleSubjects,
  hiddenSubjects,
  showAllSubjects,
  onToggleShowAll,
  progress,
  switchTab,
  onStartFree,
  onStartChallenge,
}) {
  return (
    <>
      {selectableTracks.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {selectableTracks.map((tr) => {
            const count = tr.units.reduce((a, u) => a + (u.subjects || []).length, 0);
            const on = activeTrack?.id === tr.id;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => onSelectTrack(tr.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
                  on
                    ? 'border-brand/30 bg-brand/10 text-brand'
                    : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
                }`}
              >
                {tr.label}
                <span className={`nums rounded px-1.5 text-[10px] ${on ? 'bg-brand/15' : 'bg-surface-soft'}`}>{count}</span>
              </button>
            );
          })}
        </div>
      )}

      <section className="space-y-3">
        <SectionHeader
          icon={Target}
          title="تحديات المواد"
          description="تفتح بعد إكمال الجلسات · 20 سؤالاً · النجاح 80%"
        />

        {subjects.length === 0 ? (
          <EmptyState
            variant="compact"
            icon={BookOpen}
            title="لا توجد مواد متاحة لهذه السنة حالياً"
            description="جرّب سنة أخرى أو افتح مسار التعلّم لاختيار مادة."
            actionLabel={switchTab ? 'فتح مسار التعلّم' : undefined}
            onAction={switchTab ? () => switchTab('learn') : undefined}
          />
        ) : (
          <Panel className="divide-y divide-border overflow-hidden">
            {visibleSubjects.map((subj) => {
              const st = subjectProgress(subj, progress.completed);
              const best = getChallengeResult(subj.id);
              const unlocked = st.allPassed && st.questions >= 4;
              const sys = getSystem(subj.system);
              const Icon = subj.icon || sys.icon;
              return (
                <div key={subj.id} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-soft/50">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ background: `linear-gradient(135deg, ${sys.color}, #6366F1)` }}
                  >
                    <Icon size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-content">{subj.ar}</span>
                      {best && <Badge tone="success"><Check size={11} /> {best.score}%</Badge>}
                    </div>
                    <div className="mt-0.5 text-xs text-content-muted">
                      {st.passed}/{st.total} جلسة · {st.questions} سؤال
                      {!st.allPassed && <span className="text-content-subtle"> · أكمل الجلسات</span>}
                    </div>
                  </div>

                  <div className="hidden w-28 shrink-0 items-center gap-2 sm:flex">
                    <ProgressBar value={st.pct} className="flex-1" />
                    <span className="nums w-9 text-left text-[11px] text-content-muted">{st.pct}%</span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onStartFree(subj)}
                      className="hidden rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-bold text-content-muted transition-colors hover:border-brand/40 hover:text-brand sm:inline-flex"
                    >
                      تدريب
                    </button>
                    {unlocked ? (
                      <Button variant="primary" size="sm" onClick={() => onStartChallenge(subj)}>
                        <Play size={13} /> ابدأ
                      </Button>
                    ) : (
                      <Badge tone="neutral">
                        <Lock size={11} /> {st.allPassed ? 'يُفتح قريباً' : 'مغلق'}
                      </Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </Panel>
        )}
        {hiddenSubjects > 0 || showAllSubjects ? (
          <ShowMore
            hiddenCount={hiddenSubjects}
            expanded={showAllSubjects}
            onToggle={onToggleShowAll}
          />
        ) : null}
      </section>
    </>
  );
}
