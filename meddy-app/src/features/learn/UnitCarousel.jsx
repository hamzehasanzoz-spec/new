import React, { useMemo } from 'react';
import { m } from 'framer-motion';
import {
  GraduationCap, Check, Layers, BookOpen, ArrowLeft, Sparkles,
} from 'lucide-react';
import SwipeDeck from '../../components/ui/SwipeDeck';
import Pressable from '../../components/ui/Pressable';
import { Badge, ProgressBar } from '../../components/ui/Page';
import { spring } from '../../lib/motion/tokens';
import { subjectProgress } from './sessions';

/**
 * UnitCarousel — المستوى L0: اختيار الوحدة (السنة) بالسحب الأفقي.
 *
 * كل شريحة = وحدة/سنة واحدة. السحب يمين/يسار ينتقل بينها.
 *
 * @param {object} props
 * @param {Array} props.units        وحدات المسار
 * @param {object} props.completed   تقدّم المستخدم
 * @param {number} props.index       الشريحة النشطة
 * @param {function} props.onIndexChange
 * @param {function} props.onOpenUnit
 */
export default function UnitCarousel({
  units,
  completed = {},
  index,
  onIndexChange,
  onOpenUnit,
}) {
  const slides = useMemo(
    () =>
      units.map((u) => {
        const stats = u.subjects.reduce(
          (acc, s) => {
            const st = subjectProgress(s, completed);
            acc.total += st.total;
            acc.passed += st.passed;
            acc.questions += st.questions;
            if (st.allPassed) acc.done += 1;
            return acc;
          },
          { total: 0, passed: 0, questions: 0, done: 0 }
        );
        const pct = stats.total ? Math.round((stats.passed / stats.total) * 100) : 0;
        const empty = u.subjects.length === 0;

        return {
          key: u.id,
          label: u.title,
          content: (
            <Pressable
              kind="card"
              onClick={() => onOpenUnit(u)}
              className="mx-auto block h-full w-full max-w-[520px] cursor-pointer overflow-hidden rounded-2xl border border-border bg-surface-card text-right"
            >
              <div className="h-1.5 w-full bg-brand-gradient" />

              <div className="flex h-full flex-col p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-content sm:text-xl">{u.title}</h2>
                      {empty ? (
                        <Badge>قيد الإعداد</Badge>
                      ) : stats.total > 0 && stats.passed >= stats.total ? (
                        <Badge tone="success">
                          <Check size={11} /> مكتملة
                        </Badge>
                      ) : (
                        <Badge tone="brand">
                          <Sparkles size={11} /> جارية
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-content-muted">{u.subtitle}</p>
                  </div>

                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                    <GraduationCap size={22} />
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2">
                  <ProgressBar value={pct} className="flex-1" />
                  <span className="nums w-10 text-left text-[11px] font-semibold text-content-muted">
                    {pct}%
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <MiniStat icon={Layers} value={u.subjects.length} label="مرحلة" />
                  <MiniStat icon={BookOpen} value={stats.total} label="جلسة" />
                  <MiniStat icon={Check} value={stats.done} label="مكتمل" tone="text-accent" />
                </div>

                <div className="mt-auto flex items-center justify-between pt-5">
                  <span className="text-[11px] text-content-subtle">
                    {empty ? 'بانتظار أسماء المواد' : `${stats.questions} سؤال متاح`}
                  </span>
                  <m.span
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand-ink"
                    whileHover={{ x: -3 }}
                    transition={spring.snappy}
                  >
                    {empty ? 'عرض الهيكل' : 'استعرض الوحدة'}
                    <ArrowLeft size={14} />
                  </m.span>
                </div>
              </div>
            </Pressable>
          ),
        };
      }),
    [units, completed, onOpenUnit]
  );

  return (
    <SwipeDeck
      slides={slides}
      index={index}
      onIndexChange={onIndexChange}
      dir="rtl"
      label="الوحدات"
      className="w-full"
    />
  );
}

function MiniStat({ icon: Icon, value, label, tone = 'text-content' }) {
  return (
    <div className="rounded-lg border border-border bg-surface-soft/60 px-2.5 py-2">
      <div className="flex items-center gap-1.5">
        <Icon size={13} className="text-content-subtle" />
        <span className={`nums text-sm font-bold ${tone}`}>{value}</span>
      </div>
      <div className="mt-0.5 text-[10px] text-content-subtle">{label}</div>
    </div>
  );
}