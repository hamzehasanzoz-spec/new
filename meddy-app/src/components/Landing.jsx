import React, { useState } from 'react';
import { m } from 'framer-motion';
import {
  Route, Zap, Clock, AlertCircle,
  CheckCircle2, ArrowLeft, ChevronDown, Sparkles,
} from 'lucide-react';
import {
  ChatIcon, HeartbeatIcon, MedicalBookIcon, ShieldPlusIcon,
} from './icons/BrandIcons';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';
import Button from './ui/Button';
import { Panel } from './ui/Page';
import GuestTrial from './GuestTrial';
import { track } from '../lib/analytics';

// أول درس تجريبي في بنك الدروس الاصطناعي؛ يُحمَّل كسولاً عند أول طلب فقط.
const GUEST_TRIAL_LESSON_ID = 'med-cardio-1';

export default function Landing({ onEnter }) {
  const [openFaq, setOpenFaq] = useState(null);
  const [sample, setSample] = useState(null);
  const [showTrial, setShowTrial] = useState(false);
  const [trialLoading, setTrialLoading] = useState(false);
  const [trialFailed, setTrialFailed] = useState(false);

  const toggleTrial = async () => {
    if (showTrial) {
      setShowTrial(false);
      return;
    }
    if (sample) {
      setShowTrial(true);
      return;
    }
    if (trialLoading) return;
    setTrialLoading(true);
    setTrialFailed(false);
    try {
      const { getLesson } = await import('../content/lessons');
      const payload = getLesson(GUEST_TRIAL_LESSON_ID)?.payload;
      if (!payload || !Array.isArray(payload.options) || typeof payload.answer !== 'number') {
        throw new Error('guest-sample-missing');
      }
      setSample(payload);
      setShowTrial(true);
      track('guest_trial_start', {});
    } catch {
      setTrialFailed(true);
    } finally {
      setTrialLoading(false);
    }
  };

  const features = [
    {
      icon: Route,
      title: 'مسار تعلّم مبني على منهاجك',
      desc: 'وحدات حسب السنة، مراحل حسب المادة، وجلسات قصيرة من 8–12 سؤالاً.',
    },
    {
      icon: ShieldPlusIcon,
      title: 'محتوى خاص بكل كلية',
      desc: 'الطب البشري، طب الأسنان، والصيدلة — كل طالب يرى محتوى كليته فقط.',
    },
    {
      icon: HeartbeatIcon,
      title: 'تحديات يومية ومرحلية',
      desc: 'تحدي يومي قصير وتحدٍّ لكل مادة بعد إكمال جلساتها، بمكافآت أول تمرير.',
    },
    {
      icon: Clock,
      title: 'محاكاة امتحان حقيقية',
      desc: 'امتحان كامل بمؤقت وعدد أسئلة واقعي لقياس جاهزيتك.',
    },
    {
      icon: AlertCircle,
      title: 'بنك الأخطاء',
      desc: 'كل سؤال خاطئ يُحفظ تلقائياً لتراجعه وتثبّت المفهوم.',
    },
    {
      icon: MedicalBookIcon,
      title: 'مكتبة ملفات موحّدة',
      desc: 'محاضرات وملخصات وروابط مرتبطة بالمواد، مع بحث وتحميل للاستخدام دون اتصال.',
    },
  ];

  const steps = [
    { n: '1', title: 'اختر كليتك وسنتك', desc: 'نعرض لك المنهاج والمواد المناسبة لك فقط.' },
    { n: '2', title: 'تابع مسارك', desc: 'أكمل الجلسات مرحلةً بمرحلة وثبّت مفاهيمك.' },
    { n: '3', title: 'قِس جاهزيتك', desc: 'تحديات وامتحانات وتقارير أسبوعية توضح تقدمك.' },
  ];

  const faqs = [
    {
      q: 'هل المنصة مخصصة لطلاب الطب فقط؟',
      a: 'لا، تدعم المنصة كليات الطب وطب الأسنان والصيدلة، مع محتوى منفصل لكل كلية وسنة دراسية.',
    },
    {
      q: 'كيف يعمل الذكاء الاصطناعي في الإجابة؟',
      a: 'يعتمد MEDDY BUDDY على نظام RAG يقرأ ملفاتك المرفوعة ويقدّم إجابات مبنية على محتواها، مع إمكانية طلب المصادر.',
    },
    {
      q: 'هل بياناتي آمنة؟',
      a: 'نعم، جميع الملفات والمحادثات مخزّنة عبر Supabase ولا تُشارك مع أي طرف ثالث.',
    },
  ];

  return (
    <div className="min-h-screen bg-surface text-content" dir="rtl">
      {/* الشريط العلوي */}
      <nav
        className="sticky top-0 z-50 border-b border-border bg-surface/90 backdrop-blur-md"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <Logo size={30} showText={false} />
            <span className="text-base font-bold tracking-tight">MEDDY BUDDY</span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="#features"
              className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-content-muted transition-colors hover:bg-surface-soft hover:text-content md:inline-flex"
            >
              المميزات
            </a>
            <a
              href="#how"
              className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-content-muted transition-colors hover:bg-surface-soft hover:text-content md:inline-flex"
            >
              كيف يعمل
            </a>
            <ThemeToggle variant="icon" />
            <Button variant="primary" size="sm" onClick={() => onEnter(true)}>
              احجز مقعدك
            </Button>
          </div>
        </div>
      </nav>

      {/* الواجهة الرئيسية */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <m.div
            initial={{ y: 16 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.5 }}
            className="mx-auto max-w-3xl text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-card px-3 py-1 text-xs font-semibold text-content-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              النسخة التجريبية مفتوحة الآن
            </span>

            <h1 className="mt-6 text-4xl font-bold leading-[1.15] tracking-tight sm:text-5xl md:text-6xl">
              دراستك الطبية،
              <br />
              <span className="text-brand">منظمة في مسار واحد.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-content-muted sm:text-lg">
              مسار تعلّم مبني على منهاج كليتك، مع جلسات قصيرة وأسئلة بنمط الامتحان ومكتبة ملفات
              ومراجعة أخطاء — كل ذلك في منصة واحدة.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button variant="primary" size="lg" onClick={() => onEnter(true)}>
                احجز مقعدك مجاناً <ArrowLeft size={18} />
              </Button>
              <Button variant="outline" size="lg" onClick={() => onEnter(false)}>
                تسجيل الدخول
              </Button>
            </div>

            <div className="mt-4 flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={toggleTrial}
                aria-expanded={showTrial}
                aria-controls="guest-trial-slot"
                aria-busy={trialLoading || undefined}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
              >
                <Sparkles size={15} aria-hidden="true" />
                جرّب سؤالاً الآن
                <ChevronDown
                  size={15}
                  aria-hidden="true"
                  className={`transition-transform ${showTrial ? 'rotate-180' : ''}`}
                />
              </button>
              {trialFailed && (
                <p role="status" className="text-xs text-content-muted">تعذّر تحميل السؤال التجريبي.</p>
              )}
            </div>

            <div id="guest-trial-slot" className={`mx-auto max-w-2xl text-right ${showTrial ? 'mt-6' : ''}`}>
              {showTrial && sample && <GuestTrial payload={sample} onSignUp={() => onEnter(true)} />}
            </div>
          </m.div>

          <m.div
            initial={{ y: 20 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mx-auto mt-14 flex max-w-2xl flex-wrap items-center justify-center gap-x-6 gap-y-3 rounded-xl border border-border bg-surface-card px-6 py-4 text-xs font-medium text-content-muted"
          >
            <span className="inline-flex items-center gap-1.5"><Zap size={14} className="text-brand" /> استجابة فورية</span>
            <span className="inline-flex items-center gap-1.5"><ShieldPlusIcon size={14} className="text-brand" /> بيانات محمية</span>
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={14} className="text-brand" /> محتوى موثّق</span>
            <span className="inline-flex items-center gap-1.5"><ChatIcon size={14} className="text-brand" /> مصادر عند الطلب</span>
          </m.div>
        </div>
      </section>

      {/* المميزات */}
      <section id="features" className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">كل ما تحتاجه في مكان واحد</h2>
            <p className="mt-2 text-sm text-content-muted">أدوات صُمّمت لتناسب طريقة دراسة طالب الطب.</p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <m.div
                  key={f.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: i * 0.05 }}
                >
                  <Panel className="h-full p-5 transition-colors hover:border-brand/30">
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-brand/10 text-brand">
                      <Icon size={19} />
                    </div>
                    <h3 className="text-sm font-bold text-content">{f.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-content-muted">{f.desc}</p>
                  </Panel>
                </m.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* كيف يعمل */}
      <section id="how" className="border-t border-border bg-surface-soft/40">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">كيف يعمل؟</h2>
            <p className="mt-2 text-sm text-content-muted">ثلاث خطوات من التسجيل إلى قياس جاهزيتك.</p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {steps.map((s) => (
              <Panel key={s.n} className="p-5">
                <span className="nums flex h-8 w-8 items-center justify-center rounded-lg bg-brand/10 text-sm font-bold text-brand">
                  {s.n}
                </span>
                <h3 className="mt-3 text-sm font-bold text-content">{s.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-content-muted">{s.desc}</p>
              </Panel>
            ))}
          </div>
        </div>
      </section>

      {/* الأسئلة الشائعة */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">الأسئلة الشائعة</h2>
            <p className="mt-2 text-sm text-content-muted">أهم ما يريد معرفته الطلاب قبل الانضمام.</p>
          </div>

          <div className="space-y-2">
            {faqs.map((faq, i) => {
              const open = openFaq === i;
              return (
                <Panel key={faq.q} className="overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : i)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-right transition-colors hover:bg-surface-soft/60"
                  >
                    <span className="text-sm font-semibold text-content">{faq.q}</span>
                    <ChevronDown
                      size={16}
                      className={`shrink-0 text-content-subtle transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {open && (
                    <div className="border-t border-border px-4 py-3 text-xs leading-relaxed text-content-muted">
                      {faq.a}
                    </div>
                  )}
                </Panel>
              );
            })}
          </div>
        </div>
      </section>

      {/* دعوة ختامية */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <Panel className="flex flex-col items-center gap-4 p-8 text-center sm:p-12">
            <h2 className="text-2xl font-bold tracking-tight">جاهز لتبدأ؟</h2>
            <p className="max-w-md text-sm text-content-muted">
              احجز مقعدك في النسخة التجريبية وابدأ مسارك الدراسي اليوم.
            </p>
            <Button variant="primary" size="lg" onClick={() => onEnter(true)}>
              احجز مقعدك <ArrowLeft size={18} />
            </Button>
          </Panel>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-content-subtle sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Logo size={20} showText={false} />
            <span className="font-semibold text-content-muted">MEDDY BUDDY</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="/privacy.html" className="font-semibold text-content-muted transition-colors hover:text-brand">الخصوصية</a>
            <span>© {new Date().getFullYear()} MEDDY BUDDY — جميع الحقوق محفوظة.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
