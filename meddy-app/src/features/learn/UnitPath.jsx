import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Play, Sparkles } from 'lucide-react';
import PathNode from '../../components/ui/PathNode';
import PathTrail from '../../components/ui/PathTrail';
import Pressable from '../../components/ui/Pressable';
import ShowMore from '../../components/ui/ShowMore';
import { Badge, ProgressBar } from '../../components/ui/Page';
import { spring } from '../../lib/motion/tokens';
import {
  buildPathLayout, pathD, pathHeight, pathProgress, currentNode, withStates,
} from './pathLayout';
import { subjectProgress } from './sessions';

/**
 * UnitPath — المستوى L1: داخل الوحدة، مسار عمودي متعرّج من عُقد المراحل.
 *
 * - رأس ثابت: اسم الوحدة + نسبة + زر رجوع
 * - خط متقطّع يمتلئ مع التقدّم
 * - زر «تابع» عائم ينتقل للعقدة الحالية
 *
 * @param {object} props
 * @param {object} props.unit
 * @param {object} props.completed
 * @param {function} props.onBack
 * @param {function} props.onOpenStage
 */
export default function UnitPath({ unit, completed = {}, onBack, onOpenStage }) {
  const stages = useMemo(() => {
    const list = unit.subjects.map((s) => {
      const st = subjectProgress(s, completed);
      return {
        id: s.id,
        title: s.ar,
        state: st.allPassed ? 'done' : st.total === 0 ? 'partial' : 'locked',
        subject: s,
        stats: st,
      };
    });

    // تحديد العقدة الحالية: أول مرحلة غير مكتملة
    const firstOpen = list.findIndex((x) => x.state !== 'done');
    return list.map((x, i) => ({
      ...x,
      state: x.state === 'done' ? 'done' : i === firstOpen ? 'current' : x.state === 'partial' ? 'partial' : 'locked',
    }));
  }, [unit, completed]);

  // الإفصاح التدريجي: المكتمل + الحالي + 2 قادمة، الباقي تحت «عرض المزيد»
  const [expanded, setExpanded] = useState(false);
  const displayStages = useMemo(() => {
    if (expanded || stages.length <= 5) return stages;
    const currentIdx = stages.findIndex((s) => s.state === 'current');
    const keep = new Set();
    stages.forEach((s, i) => { if (s.state === 'done') keep.add(i); });
    if (currentIdx >= 0) {
      keep.add(currentIdx);
      keep.add(currentIdx + 1);
      keep.add(currentIdx + 2);
    }
    return stages.filter((_, i) => keep.has(i));
  }, [stages, expanded]);
  const hiddenCount = stages.length - displayStages.length;

  const points = useMemo(() => buildPathLayout(displayStages), [displayStages]);
  const d = useMemo(() => pathD(points), [points]);
  const height = useMemo(() => pathHeight(points), [points]);
  const progress = useMemo(() => pathProgress(points), [points]);
  const cur = useMemo(() => currentNode(points), [points]);

  const totalSessions = stages.reduce((a, s) => a + s.stats.total, 0);
  const passedSessions = stages.reduce((a, s) => a + s.stats.passed, 0);
  const pct = totalSessions ? Math.round((passedSessions / totalSessions) * 100) : 0;

  const scrollToCurrent = () => {
    if (!cur) return;
    const el = document.getElementById(`stage-${cur.id}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="space-y-4">
      {/* رأس الوحدة */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-content-muted transition-colors hover:bg-surface-soft hover:text-brand"
        >
          <ArrowRight size={14} /> كل الوحدات
        </button>
        <Badge tone="brand">{pct}% مكتمل</Badge>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-border bg-surface-card p-5">
        <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-brand/10 blur-3xl" />
        <div className="relative">
          <h1 className="text-xl font-bold text-content sm:text-2xl">{unit.title}</h1>
          <p className="mt-1 text-sm text-content-muted">{unit.subtitle}</p>
          <div className="mt-4 flex items-center gap-2">
            <ProgressBar value={pct} className="flex-1" />
            <span className="nums text-[11px] font-semibold text-content-muted">
              {passedSessions}/{totalSessions} جلسة
            </span>
          </div>
        </div>
      </div>

      {/* المسار المتعرّج */}
      <div className="relative mx-auto w-full max-w-[420px]">
        <PathTrail d={d} height={height} progress={progress} width={320} />

        {points.map((p) => (
          <div key={p.id} id={`stage-${p.id}`}>
            <PathNode
              node={p}
              size={68}
              onPress={(node) => {
                const stage = stages.find((s) => s.id === node.id);
                if (stage) onOpenStage(stage.subject);
              }}
            />
            {/* عنوان المرحلة تحت العقدة */}
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.25, delay: 0.1 }}
              className="pointer-events-none absolute w-[130px] -translate-x-1/2 text-center"
              style={{ left: p.x, top: p.y + 40 }}
            >
              <div
                className={`truncate text-[11px] font-semibold ${
                  p.state === 'locked' ? 'text-content-subtle' : 'text-content'
                }`}
              >
                {p.title}
              </div>
            </motion.div>
          </div>
        ))}
      </div>

      {/* عرض المزيد (الإفصاح التدريجي) */}
      {hiddenCount > 0 && (
        <ShowMore hiddenCount={hiddenCount} expanded={expanded} onToggle={() => setExpanded((v) => !v)} />
      )}

      {/* زر «تابع» عائم */}
      {cur && (
        <div className="sticky bottom-4 z-30 flex justify-center">
          <Pressable kind="button" as="button" onClick={scrollToCurrent}>
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={spring.soft}
              className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-bold text-white"
              style={{ boxShadow: '0 4px 0 0 #6D28D9' }}
            >
              <Play size={15} fill="currentColor" />
              تابع من حيث توقفت
            </motion.span>
          </Pressable>
        </div>
      )}

      {stages.length === 0 && (
        <div className="rounded-2xl border border-border bg-surface-card p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-soft">
            <Sparkles size={22} className="text-content-subtle" />
          </div>
          <h3 className="mt-3 font-bold text-content">هذه الوحدة بانتظار المواد</h3>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-content-muted">
            عبّئ أسماء المواد في قالب المنهاج ثم استوردها لتظهر هنا كعُقد في المسار.
          </p>
        </div>
      )}
    </div>
  );
}