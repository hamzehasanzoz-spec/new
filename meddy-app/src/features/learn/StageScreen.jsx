import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight, Play, Check, Lock, BookOpen, Layers, Heart,
  Trophy, Zap, ChevronDown, Bookmark,
} from 'lucide-react';
import { Page, PageHeader, SectionHeader, Panel, Badge, ProgressBar } from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import Pressable from '../../components/ui/Pressable';
import { spring } from '../../lib/motion/tokens';
import { getSystem } from '../../content';
import { TYPE_LABELS, getPrimer } from '../../content/curriculum';
import {
  buildStageChallenge, buildRapidActivity, buildMatchActivity,
  subjectProgress, sessionState,
} from './sessions';
import { getChallengeResult } from './progress';

/**
 * StageScreen — المستوى L2: داخل المرحلة.
 * التهيئة + قائمة الجلسات + تحدي المادة + التدريب الحر.
 *
 * @param {object} props
 * @param {object} props.subject
 * @param {object} props.progress
 * @param {function} props.onBack
 * @param {function} props.onStartSession
 * @param {function} props.onStartFree
 * @param {function} props.onStartActivity
 * @param {function} props.onOpenMistakes
 * @param {number} props.mistakesCount
 */
export default function StageScreen({
  subject,
  progress,
  onBack,
  onStartSession,
  onStartFree,
  onStartActivity,
  onOpenMistakes,
  mistakesCount = 0,
}) {
  const [primerOpen, setPrimerOpen] = useState(true);

  const st = subjectProgress(subject, progress.completed);
  const sys = getSystem(subject.system);
  const Icon = subject.icon || sys.icon;
  const primer = getPrimer(subject);
  const chal = buildStageChallenge(subject);
  const best = getChallengeResult(subject.id);
  const canChallenge = st.allPassed && chal && chal.questions.length >= 4;
  const rapid = buildRapidActivity(subject);
  const match = buildMatchActivity(subject);

  return (
    <Page>
      {/* شريط رجوع + أدوات */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-content-muted transition-colors hover:bg-surface-soft hover:text-brand"
        >
          <ArrowRight size={14} /> كل المراحل
        </button>

        <button
          type="button"
          onClick={onOpenMistakes}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-card px-2.5 py-1 text-xs font-semibold text-content-muted transition-colors hover:border-brand/40 hover:text-brand"
        >
          <Bookmark size={13} /> الأخطاء
          <span className="nums rounded bg-brand/10 px-1.5 text-[10px] text-brand">{mistakesCount}</span>
        </button>
      </div>

      {/* رأس المرحلة */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-surface-card p-5">
        <div
          className="pointer-events-none absolute -left-12 -top-12 h-44 w-44 rounded-full opacity-20 blur-3xl"
          style={{ background: sys.color }}
        />
        <div className="relative flex items-start gap-3">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white"
            style={{ background: `linear-gradient(135deg, ${sys.color}, #6366F1)` }}
          >
            <Icon size={24} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-content sm:text-xl">{subject.ar}</h1>
              <Badge>{TYPE_LABELS[subject.type]}</Badge>
              {st.allPassed && (
                <Badge tone="success">
                  <Check size={11} /> مكتملة
                </Badge>
              )}
            </div>
            <p className="text-xs text-content-subtle">{subject.en}</p>
            <div className="mt-3 flex items-center gap-2">
              <ProgressBar value={st.pct} className="flex-1" />
              <span className="nums text-[11px] text-content-muted">
                {st.passed}/{st.total || 0}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-content-muted">
              <span className="inline-flex items-center gap-1">
                <BookOpen size={12} /> {st.questions} سؤال
              </span>
              <span className="inline-flex items-center gap-1">
                <Layers size={12} /> {st.total} جلسة
              </span>
              <span className="inline-flex items-center gap-1">
                <Heart size={12} className="text-danger" /> النجاح 60%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* التهيئة */}
      <Panel className="p-4">
        <button
          type="button"
          onClick={() => setPrimerOpen((v) => !v)}
          aria-expanded={primerOpen}
          className="flex w-full items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2 text-sm font-bold text-content">
            <BookOpen size={16} className="text-brand" /> تهيئة المادة
          </span>
          <ChevronDown
            size={16}
            className={`text-content-subtle transition-transform ${primerOpen ? 'rotate-180' : ''}`}
          />
        </button>
        <AnimatePresence initial={false}>
          {primerOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden"
            >
              <div className="space-y-3 pt-3">
                <p className="text-sm leading-relaxed text-content-muted">{primer.intro}</p>
                {primer.topics.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {primer.topics.map((tp) => (
                      <span
                        key={tp}
                        className="rounded-md bg-brand/10 px-2 py-1 text-[11px] font-semibold text-brand"
                      >
                        {tp}
                      </span>
                    ))}
                  </div>
                )}
                <p className="border-t border-border pt-2 text-[11px] text-content-subtle">{primer.tip}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Panel>

      {/* الجلسات */}
      {st.total === 0 ? (
        <Panel className="p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-soft">
            <BookOpen size={22} className="text-content-subtle" />
          </div>
          <h3 className="mt-3 font-bold text-content">هذه المادة بانتظار المحتوى</h3>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-content-muted">
            الهيكل جاهز لكن لم تُضف أسئلة بعد. تُضاف من لوحة الإدارة ثم تتحول تلقائياً إلى جلسات من 8–12 سؤالاً.
          </p>
        </Panel>
      ) : (
        <section className="space-y-2">
          <SectionHeader
            title="الجلسات"
            description={`${st.total} جلسة · ${st.questions} سؤال — أكمل الجلسات بالترتيب.`}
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
      )}

      {/* تدريب حر + تحدي المادة */}
      {st.total > 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Panel className="flex items-center justify-between gap-3 p-4">
            <div>
              <div className="text-sm font-bold text-content">تدريب حر</div>
              <div className="text-[11px] text-content-muted">بدون قلوب وبدون XP</div>
            </div>
            <Button variant="outline" size="sm" onClick={() => onStartFree(subject)}>
              ابدأ
            </Button>
          </Panel>

          <Panel className="flex items-center justify-between gap-3 p-4">
            <div>
              <div className="flex items-center gap-1.5 text-sm font-bold text-content">
                <Trophy size={14} className="text-warn" /> تحدي المادة
              </div>
              <div className="text-[11px] text-content-muted">
                {chal ? `${chal.questions.length} سؤال · النجاح 80%` : 'بانتظار المحتوى'}
                {best && <span className="text-accent"> · {best.score}%</span>}
              </div>
            </div>
            {canChallenge ? (
              <Button variant="primary" size="sm" onClick={() => onStartSession(subject, chal, 'challenge')}>
                <Play size={12} /> ابدأ
              </Button>
            ) : (
              <Badge>{st.allPassed ? 'محتوى غير كافٍ' : 'أكمل الجلسات أولاً'}</Badge>
            )}
          </Panel>
        </div>
      )}

      {/* أنشطة سريعة */}
      {st.total > 0 && (rapid || match) && (
        <section className="space-y-2">
          <SectionHeader icon={Zap} title="أنشطة سريعة" description="تدريبات قصيرة داخل المادة." />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {rapid && (
              <Panel className="flex items-center justify-between gap-3 p-4">
                <div>
                  <div className="text-sm font-bold text-content">{rapid.title}</div>
                  <div className="text-[11px] text-content-muted">
                    {rapid.questions.length} سؤال · {rapid.secondsPerQuestion} ثانية/سؤال
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => onStartActivity(subject, 'rapid')}>
                  ابدأ
                </Button>
              </Panel>
            )}
            {match && (
              <Panel className="flex items-center justify-between gap-3 p-4">
                <div>
                  <div className="text-sm font-bold text-content">{match.title}</div>
                  <div className="text-[11px] text-content-muted">{match.pairs.length} أزواج</div>
                </div>
                <Button variant="outline" size="sm" onClick={() => onStartActivity(subject, 'match')}>
                  ابدأ
                </Button>
              </Panel>
            )}
          </div>
        </section>
      )}
    </Page>
  );
}