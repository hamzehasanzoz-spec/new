import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { getDashboardStats } from '../lib/dashboardStats';
import StreakCard from './StreakCard';
import ExamCountdown from './ExamCountdown';
import CoachMascotPro, { MASCOT_STATES } from './CoachMascotPro';
import { 
  MessageSquare, AlertCircle, FolderOpen, BookOpen, Star, AlertTriangle, Library, TrendingUp 
} from 'lucide-react';
import Card from './ui/Card';
import Skeleton from './ui/Skeleton';
import EmptyState from './ui/EmptyState';
import ErrorState from './ui/ErrorState';
import Button from './ui/Button';

export default function Dashboard({ profile, session }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // تحديد حالة الماسوك بناءً على إحصائيات الطالب
  const mascotState = useMemo(() => {
    if (loading) return MASCOT_STATES.THINKING;
    if (!stats) return MASCOT_STATES.IDLE;
    if (stats?.wrongAnswersCount && stats.wrongAnswersCount > 5) return MASCOT_STATES.SAD;
    if (stats?.documentsCount && stats.documentsCount > 5) return MASCOT_STATES.HAPPY;
    if (stats?.conversationsCount && stats.conversationsCount > 0) return MASCOT_STATES.LISTENING;
    return MASCOT_STATES.IDLE;
  }, [loading, stats]);

  useEffect(() => {
    if (!session?.user?.id) return;
    loadStats();
  }, [session?.user?.id]);

  const loadStats = async () => {
    try {
      setError(null);
      const data = await getDashboardStats(session.user.id);
      setStats(data);
    } catch (err) {
      console.error('فشل تحميل الإحصائيات:', err);
      setError('فشل تحميل الإحصائيات. يرجى إعادة المحاولة.');
    } finally {
      setLoading(false);
    }
  };

  const subjectCounts = {};
  (stats?.wrongAnswers || []).forEach(w => {
    const s = w.subject || 'غير محدد';
    subjectCounts[s] = (subjectCounts[s] || 0) + 1;
  });

  const topSubjects = Object.entries(subjectCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxCount = Math.max(...topSubjects.map(([, c]) => c), 1);

  // حالات الألوان حسب الكلية
  const facultyColors = {
    medicine: { primary: '#3B82F6', bg: 'bg-blue-50/50', text: 'text-blue-600', dark: 'text-blue-700' },
    dentistry: { primary: '#10B981', bg: 'bg-emerald-50/50', text: 'text-emerald-600', dark: 'text-emerald-700' },
    pharmacy: { primary: '#8B5CF6', bg: 'bg-purple-50/50', text: 'text-purple-600', dark: 'text-purple-700' },
    step: { primary: '#F59E0B', bg: 'bg-amber-50/50', text: 'text-amber-600', dark: 'text-amber-700' },
  };

  const facultyColor = facultyColors[profile?.faculty_slug || 'medicine'] || facultyColors.medicine;

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto pb-12" dir="rtl">
        <Card variant="elevated" className="p-8 text-center">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 rounded-3xl bg-brand/10 border border-brand/20 flex items-center justify-center flex-shrink-0">
              <CoachMascotPro state="idle" size={64} floating={false} breathing={false} interactive={false} aura={false} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-content tracking-tight mb-1">لوحة التحكم</h2>
              <p className="text-sm text-content-muted">جاري تحميل إحصائياتك...</p>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} variant="card" height="120px" className="w-full" />
            ))}
          </div>
          <div className="mt-6 grid grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} variant="card" height="140px" className="w-full" />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto pb-12" dir="rtl">
        <Card variant="elevated" className="p-8 text-center max-w-md mx-auto">
          <div className="w-16 h-16 rounded-full bg-danger/10 border border-danger/20 flex items-center justify-center mb-6 text-2xl">
            <AlertCircle size={32} className="text-danger" />
          </div>
          <h3 className="text-lg font-bold text-content mb-2">فشل تحميل البيانات</h3>
          <p className="text-sm text-content-muted">{error}</p>
          <Button variant="primary" onClick={loadStats} className="mt-6">
            إعادة المحاولة
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto pb-14 space-y-8" dir="rtl">
      {/* Header Section */}
      <Card variant="elevated" className="p-6 md:p-8 relative overflow-hidden group">
        {/* decoration blob */}
        <div className="absolute top-0 right-0 w-72 h-72 bg-brand/5 rounded-full blur-[100px] -z-10" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          {/* الماسوك الحي */}
          <div className="flex items-center gap-4 z-10">
            <div className="w-16 h-16 rounded-3xl bg-brand/10 border border-brand/20 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform duration-300">
              <CoachMascotPro 
                state={mascotState} 
                size={64} 
                floating={true} 
                breathing={true} 
                interactive={true} 
                aura={true} 
                onClick={() => {
                  coachMascotAPI.happy();
                }}
              />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-content tracking-tight mb-1">لوحة التحكم</h1>
              <p className="text-sm text-content-muted">
                مرحباً بك يا {profile?.full_name?.split(' ')[0] || 'بطل'}، جاهز لدراسة اليوم؟
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-4 md:gap-6 w-full md:w-auto justify-end z-10 flex-wrap">
            {(profile?.faculty_slug === 'medicine' && profile?.year === '6') || 
            ((profile?.faculty_slug === 'dentistry' || profile?.faculty_slug === 'pharmacy') && profile?.year === '5') && (
              <ExamCountdown />
            )}
            <StreakCard userId={session?.user?.id} />
          </div>
        </div>
      </Card>

      {/* Quick Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard 
          icon={<FolderOpen size={20} />} 
          value={stats?.documentsCount || 0} 
          label="ملف مرفوع" 
          color={facultyColor.dark} 
          bgColor={facultyColor.bg} 
          iconColor={facultyColor.primary}
        />
        <StatCard 
          icon={<MessageSquare size={20} />} 
          value={stats?.conversationsCount || 0} 
          label="محادثة" 
          color="#10B981" 
          bgColor="bg-emerald-50/50" 
          iconColor="#10B981"
        />
        <StatCard 
          icon={<AlertCircle size={20} />} 
          value={stats?.wrongAnswersCount || 0} 
          label="للمراجعة" 
          color="#EF4444" 
          bgColor="bg-red-50/50" 
          iconColor="#EF4444"
        />
        <StatCard 
          icon={<BookOpen size={20} />} 
          value={stats?.messagesCount || 0} 
          label="رسالة" 
          color="#3B82F6" 
          bgColor="bg-blue-50/50" 
          iconColor="#3B82F6"
        />
      </div>

      {/* Academic Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Excellent Subjects */}
        <Card variant="elevated" className="p-6 border-l-4 border-l-accent-500">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Star className="text-yellow-500" size={20} />
              <span className="font-bold text-content text-sm">مواد ممتازة</span>
            </div>
            <span className="text-2xl font-bold text-accent tabular-nums">
              {Object.values(profile?.subject_levels || {}).filter(l => l === 'ممتاز').length}
            </span>
          </div>
          <p className="text-sm text-content-muted">لقد أتقنت هذه المواد بنجاح</p>
        </Card>

        {/* Weak Subjects */}
        <Card variant="elevated" className="p-6 border-l-4 border-l-danger-500">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="text-danger-500" size={20} />
              <span className="font-bold text-content text-sm">مواد ضعيفة</span>
            </div>
            <span className="text-2xl font-bold text-danger-600 tabular-nums">
              {Object.values(profile?.subject_levels || {}).filter(l => l === 'ضعيف').length}
            </span>
          </div>
          <p className="text-sm text-content-muted">تحتاج إلى مراجعة وتركيز إضافي</p>
        </Card>

        {/* Registered Subjects */}
        <Card variant="elevated" className="p-6 border-l-4 border-l-brand-500">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Library className="text-brand-500" size={20} />
              <span className="font-bold text-content text-sm">مواد مسجلة</span>
            </div>
            <span className="text-2xl font-bold text-brand-600 tabular-nums">
              {profile?.target_subjects?.length || 0}
            </span>
          </div>
          <p className="text-sm text-content-muted">موادك الدراسية المسجلة في النظام</p>
        </Card>
      </div>

      {/* Weak Subjects Chart */}
      <Card variant="elevated" className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-sm font-bold text-content flex items-center gap-2">
            <TrendingUp size={18} className="text-brand-500" />
            أكثر المواد التي تحتاج مراجعة
          </h3>
          {topSubjects.length === 0 && (
            <button 
              onClick={loadStats}
              className="text-xs font-medium text-brand-500 hover:text-brand-700 transition-colors"
            >
              تحديث البيانات
            </button>
          )}
        </div>

        {topSubjects.length === 0 ? (
          <EmptyState
            icon="📚"
            title="لا توجد أخطاء محفوظة بعد"
            description="استمر في الدراسة والاختبارات لترى أخطائك هنا وراجعها لاحقًا."
            actionLabel="ابدأ اختبارًا جديدًا"
            onAction={() => { /* will be connected to quiz */ }}
            className="mx-auto max-w-md"
            imageSize={60}
          />
        ) : (
          <div className="space-y-2">
            {topSubjects.map(([subject, count]) => (
              <div key={subject} className="group">
                <div className="flex justify-between items-center mb-1 text-xs font-medium">
                  <span className="text-content">{subject}</span>
                  <span className="text-danger-600 font-bold">{count} خطأ</span>
                </div>
                <div className="h-2 bg-surface-soft rounded-full overflow-hidden group-hover:bg-brand-50/20 transition-colors">
                  <div 
                    className="h-full bg-gradient-to-r from-red-500 to-orange-400 rounded-full transition-all duration-500"
                    style={{ width: `${(count / maxCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

    </div>
  );
}

function StatCard({ icon, value, label, color, bgColor, iconColor }) {
  return (
    <Card variant="elevated" className="p-5 hover:border-brand/30 transition-all duration-300 group">
      <div className={`w-10 h-10 rounded-xl ${bgColor} ${iconColor} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300`}>
        {icon}
      </div>
      <div className={`text-2xl font-bold ${color} mb-1 tabular-nums`}>{value}</div>
      <div className="text-xs text-content-muted">{label}</div>
    </Card>
  );
}