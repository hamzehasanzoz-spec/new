import React from 'react';
import {
  Trophy, TrendingUp, FolderOpen, MessageSquare, AlertCircle, BookOpen,
  Sparkles, Library, LayoutGrid,
} from 'lucide-react';
import { ProgressBar } from './ui/Page';
import Button from './ui/Button';
import Disclosure from './ui/Disclosure';
import ExamCountdown from './ExamCountdown';
import WeeklyPlan from './WeeklyPlan';
import {
  LeagueCard, DailyQuests, HeartsShop, StreakFreezeShop,
} from '../features/learn/Gamification';

/* ── تفاصيل اختيارية خلف قسم واحد مطوي: الامتحان والأسبوع والإنجازات والنشاط ── */
export default function DashboardDetails({
  cloud, cloudError, academic, profile, topSubjects, maxCount, onStartSession,
}) {
  return (
    <Disclosure icon={LayoutGrid} title="المزيد عن دراستك">
      <div className="space-y-5">
        <div className="grid gap-3 md:grid-cols-2">
          <ExamCountdown />
          <WeeklyPlan />
        </div>

        <div>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-content">
            <Trophy size={16} className="text-brand" /> الإنجازات والمكافآت
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            <LeagueCard />
            <DailyQuests />
            <HeartsShop />
            <StreakFreezeShop />
          </div>
        </div>

        <div>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-content">
            <TrendingUp size={16} className="text-brand" /> نشاطك وتفاصيلك
          </h2>
          <div className="space-y-4">
            {cloud && (
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <MiniStat icon={FolderOpen} label="ملف" value={cloud.documentsCount || 0} tone="text-brand" />
                <MiniStat icon={MessageSquare} label="محادثة" value={cloud.conversationsCount || 0} tone="text-accent" />
                <MiniStat icon={AlertCircle} label="للمراجعة" value={cloud.wrongAnswersCount || 0} tone="text-danger" />
                <MiniStat icon={BookOpen} label="رسالة" value={cloud.messagesCount || 0} tone="text-info" />
              </div>
            )}

            {cloudError && (
              <p className="text-xs text-content-subtle">
                تعذّر تحميل النشاط السحابي الآن — بيانات التعلّم محفوظة على جهازك.
              </p>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <MiniStat icon={Sparkles} label="مواد ممتازة" value={Object.values(academic).filter((l) => l === 'ممتاز').length} tone="text-accent" />
              <MiniStat icon={AlertCircle} label="تحتاج مراجعة" value={Object.values(academic).filter((l) => l === 'ضعيف').length} tone="text-danger" />
              <MiniStat icon={Library} label="مواد مسجلة" value={profile?.target_subjects?.length || 0} tone="text-brand" />
            </div>

            <div>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-content">
                <TrendingUp size={16} className="text-brand" /> أكثر المواد التي تحتاج مراجعة
              </h2>
              {topSubjects.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-soft px-3 py-2.5">
                  <p className="text-xs text-content-muted">لا توجد أخطاء محفوظة بعد.</p>
                  <Button variant="outline" size="sm" onClick={onStartSession}>ابدأ جلسة</Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {topSubjects.map(([subject, count]) => (
                    <div key={subject}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="truncate text-content">{subject}</span>
                        <span className="nums shrink-0 font-semibold text-danger">{count}</span>
                      </div>
                      <ProgressBar
                        value={(count / maxCount) * 100}
                        tone="bg-gradient-to-r from-red-500 to-orange-400"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Disclosure>
  );
}

function MiniStat({ icon: Icon, label, value, tone = 'text-content' }) {
  return (
    <div className="rounded-lg border border-border bg-surface-soft px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-content-muted">
        <Icon size={14} className={tone} />
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-1 text-xl font-bold text-content nums">{value}</div>
    </div>
  );
}
