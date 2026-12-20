import React from 'react';
import { Play, Check, Lock, BookOpen } from 'lucide-react';
import { SectionHeader, Panel, Badge } from '../../components/ui/Page';
import EmptyState from '../../components/ui/EmptyState';
import LoadingState from '../../components/ui/LoadingState';
import Pressable from '../../components/ui/Pressable';
import { sessionState } from './sessions';

/**
 * جلسات المرحلة: تحميل المحتوى، حالة الفراغ، وقائمة الجلسات بحالاتها
 * (مكتملة/الحالية/مغلقة) مع فتح الجلسة المتاحة.
 */
export default function StageSessions({
  subject, st, content, progress, onBack, onStartSession,
}) {
  if (st.total === 0) {
    return content.status === 'loading' ? (
      <LoadingState
        label="نجهّز أسئلة المادة…"
        hint="لحظات فقط — تُحفظ الأسئلة على جهازك بعد أول فتح."
        minHeight={220}
      />
    ) : (
      <EmptyState
        variant="compact"
        icon={BookOpen}
        title="أسئلة هذه المادة قادمة قريباً"
        description="نعمل على إضافة أسئلتها. حتى ذلك الحين يمكنك التدرّب على مواد أخرى من مسارك."
        actionLabel="اختر مادة أخرى"
        onAction={onBack}
      />
    );
  }

  return (
    <section className="space-y-2">
      <SectionHeader
        title="الجلسات"
        description={`${st.total} جلسة · ${st.questions} سؤال`}
      />
      <Panel className="overflow-hidden">
        {st.sessions.map((sess, idx) => {
          const state = sessionState(st.sessions, progress.completed, idx);
          const entry = progress.completed[sess.id];
          const current = state === 'current';
          const done = state === 'done';
          const locked = state === 'locked';
          return (
            <Pressable
              key={sess.id}
              kind="card"
              disabled={locked}
              onClick={() => !locked && onStartSession(subject, sess)}
              className={`flex items-center gap-3 border-b border-border px-4 py-3.5 last:border-0 ${
                current ? 'bg-brand/[0.04]' : ''
              } ${locked ? '' : 'cursor-pointer hover:bg-surface-soft/50'}`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  done
                    ? 'bg-accent text-white'
                    : current
                      ? 'bg-brand text-white'
                      : 'bg-surface-soft text-content-subtle'
                }`}
              >
                {done ? (
                  <Check size={15} strokeWidth={3} />
                ) : locked ? (
                  <Lock size={13} />
                ) : (
                  <span className="nums">{idx + 1}</span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`truncate text-sm font-semibold ${
                      locked ? 'text-content-muted' : 'text-content'
                    }`}
                  >
                    {sess.title}
                  </span>
                  {current && <Badge tone="brand">التالي</Badge>}
                  {done && entry?.score != null && <Badge tone="success">{entry.score}%</Badge>}
                </div>
                <div className="text-[11px] text-content-muted">
                  <span className="nums">{sess.questions.length}</span> أسئلة
                  {done ? ' · مكتملة' : locked ? ' · أكمل الجلسة السابقة' : ' · النجاح 60%'}
                </div>
              </div>

              {done ? (
                <span className="shrink-0 text-[11px] font-semibold text-content-subtle">إعادة</span>
              ) : locked ? (
                <span className="shrink-0 text-[11px] text-content-subtle">مغلق</span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-brand px-3 py-1.5 text-[11px] font-bold text-white">
                  <Play size={11} /> {current ? 'ابدأ' : 'مراجعة'}
                </span>
              )}
            </Pressable>
          );
        })}
      </Panel>
    </section>
  );
}
