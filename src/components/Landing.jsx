import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';
import { Reveal } from './ui';
import Button from './ui/Button';
import Card from './ui/Card';
import { 
  MessageSquare, BookOpen, Target, Clock, AlertCircle, TrendingUp, 
  CheckCircle2, Shield, HelpCircle, Send, Play, Zap 
} from 'lucide-react';

export default function Landing({ onEnter }) {
  const [openFaq, setOpenFaq] = useState(null);

  const features = [
    { 
      icon: <MessageSquare size={24} />, 
      title: 'دردشة ذكية مع AI', 
      desc: 'اسأل أي سؤال طبي واستلم إجابة مفصلة مبنية على محتوى ملفاتك الدراسية.',
      badge: 'مباشر'
    },
    { 
      icon: <BookOpen size={24} />, 
      title: 'ارفع ملفاتك', 
      desc: 'محاضرات، ملخصات، مراجع PDF — رفعها بأمان واستخدمها في الدراسة.',
      badge: 'آمن'
    },
    { 
      icon: <Target size={24} />, 
      title: 'اختبارات ذكية', 
      desc: 'ولّد أسئلة MCQ تلقائيًا من محتوى ملفاتك، بمستويات صعوبة مختلفة.',
      badge: 'تفاعلي'
    },
    { 
      icon: <Clock size={24} />, 
      title: 'محاكاة امتحان', 
      desc: 'تجربة امتحان حقيقية بمؤقت وعدد أسئلة كامل — بدون مساعدة.',
      badge: 'واقعي'
    },
    { 
      icon: <AlertCircle size={24} />, 
      title: 'بنك الأخطاء', 
      desc: 'كل سؤال خاطئ يُحفظ تلقائيًا لتراجعه لاحقًا وترفع مستواك.',
      badge: 'ذكي'
    },
    { 
      icon: <TrendingUp size={24} />, 
      title: 'تتبع الأداء', 
      desc: 'تقارير أسبوعية + Streak يومي + توصيات ذكية حسب أدائك.',
      badge: 'تحليلي'
    },
  ];

  const faqs = [
    {
      q: 'هل المنصة مخصصة لطلاب الطب فقط؟',
      a: 'لا، تدعم المنصة كليات الطب، طب الأسنان، الصيدلة، وطلاب امتحان USMLE (الخطوة) مع تخصيص لكل كلية.',
    },
    {
      q: 'كيف يعمل الذكاء الاصطناعي في الإجابة؟',
      a: 'يعتمد MEDDY BUDDY على نظام RAG متقدم يقرأ ملفاتك المرفوعة ويقدم إجابات مبنية على محتواها بدقة عالية.',
    },
    {
      q: 'هل بياناتي آمنة؟',
      a: 'نعم، جميع الملفات والمحادثات مخزنة بشكل مشفر عبر Supabase ولا تُشارك مع أي طرف ثالث.',
    },
  ];

  return (
    <div className="min-h-screen bg-surface text-content" dir="rtl">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-surface/90 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <Logo size={32} />
              <span className="font-extrabold text-lg tracking-tight">MEDDY BUDDY</span>
            </div>
            <div className="flex items-center gap-2 md:gap-4">
              <div className="hidden md:flex items-center gap-4">
                <Button variant="ghost" size="sm" className="text-sm">
                  المميزات
                </Button>
                <Button variant="ghost" size="sm" className="text-sm">
                  الأسعار
                </Button>
              </div>
              <ThemeToggle variant="icon" />
              <Button variant="primary" size="sm" onClick={() => onEnter(true)} className="hidden md:inline-flex px-4 py-2 text-sm">
                <Send size={14} /> ابدأ الآن
              </Button>
              <button onClick={() => onEnter(true)} className="md:hidden bg-brand text-white px-4 py-2 rounded-xl font-semibold transition-colors">
                ابدأ
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 pt-20 pb-24 text-center relative overflow-hidden">
        {/* خلفيات زخرفية (Decorative Blobs) */}
        <div className="absolute top-0 left-0 w-[600px] h-[600px] bg-brand/10 rounded-full blur-[120px] -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-info/10 rounded-full blur-[120px] translate-x-1/2 translate-y-1/2" />
        
        <Reveal direction="up" duration={0.8}>
          <motion.h1 
            initial={{ opacity: 0, y: 30 }} 
            animate={{ opacity: 1, y: 0 }} 
            className="text-5xl md:text-7xl font-extrabold mb-6 tracking-tight leading-tight"
          >
            ادرس بذكاء، <br />
            <span className="text-brand">وتفوّق بمساعدة AI</span>
          </motion.h1>
        </Reveal>

        <Reveal direction="up" delay={0.1} duration={0.8}>
          <p className="text-lg md:text-xl text-content-muted max-w-2xl mx-auto mb-10 leading-relaxed">
            MEDDY BUDDY يساعدك على رفع ملفاتك، توليد اختبارات ذكية، محاكاة الامتحانات، وتتبع تقدمك — كل ذلك في منصة واحدة أنيقة وموجهة لطلاب الطب والعلوم الصحية.
          </p>
        </Reveal>

        <Reveal direction="up" delay={0.2} duration={0.8}>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button 
              variant="primary" 
              size="lg" 
              onClick={() => onEnter(true)} 
              className="px-8 py-4 text-lg font-bold shadow-brand btn-glow"
            >
              <Play size={20} /> ابدأ مجاناً الآن
            </Button>
            <Button 
              variant="outline" 
              size="lg" 
              onClick={() => onEnter(false)} 
              className="px-8 py-4 text-lg font-bold"
            >
              <HelpCircle size={20} /> معرفة المزيد
            </Button>
          </div>
        </Reveal>

        {/* مؤشرات الثقة (Trust indicators) */}
        <Reveal direction="up" delay={0.3} duration={0.8} className="mt-16">
          <div className="flex items-center justify-center gap-8 text-content-subtle text-sm font-medium border border-border px-8 py-6 rounded-2xl bg-surface-card inline-block">
            <div className="flex items-center gap-2">
              <Zap size={16} className="text-brand" />
              <span>استجابة فورية</span>
            </div>
            <div className="w-px h-5 bg-border" />
            <div className="flex items-center gap-2">
              <Shield size={16} className="text-brand" />
              <span>بيانات محمية</span>
            </div>
            <div className="w-px h-5 bg-border" />
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-brand" />
              <span>دقة طبية عالية</span>
            </div>
          </div>
        </Reveal>
      </section>

      {/* مميزات المنصة */}
      <section className="max-w-7xl mx-auto px-4 py-24 border-t border-border">
        <Reveal direction="up" className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 text-brand font-semibold text-xs mb-3 border border-brand/20">
            <span>✨</span> مميزات المنصة
          </div>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">كل ما تحتاجه في مكان واحد</h2>
          <p className="text-content-muted max-w-2xl mx-auto">أدوات ذكية صمّمناها بعناية لترفع مستواك الدراسي.</p>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <Reveal key={i} direction="up" delay={i * 0.08} duration={0.6}>
              <Card variant="elevated" className="p-6 hover:border-brand/50 transition-all duration-300 group">
                <div className="w-12 h-12 rounded-2xl bg-brand/10 text-brand flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                  {f.icon}
                </div>
                <h3 className="text-lg font-bold mb-2">{f.title}</h3>
                <p className="text-sm text-content-muted leading-relaxed mb-4">{f.desc}</p>
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-soft text-xs font-medium text-content-muted border border-border">
                  <span>{f.badge}</span>
                </div>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      {/* الأسئلة الشائعة */}
      <section className="max-w-3xl mx-auto px-4 py-24">
        <Reveal direction="up" className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">الأسئلة الشائعة</h2>
          <p className="text-content-muted">أهم ما يريد معرفته الطلاب قبل الانضمام</p>
        </Reveal>

        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-5 rounded-2xl border border-border bg-surface-card transition-all duration-300 cursor-pointer hover:bg-surface-soft hover:border-brand/50 group"
              onClick={() => setOpenFaq(openFaq === i ? null : i)}
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-content mb-1">{faq.q}</h3>
                  <span className="text-xs text-content-muted">{openFaq === i ? 'انقر للإغلاق' : 'انقر للعرض'}</span>
                </div>
                <ChevronDown size={18} className={`transition-transform duration-300 ${openFaq === i ? 'rotate-180' : ''}`} />
              </div>
              {openFaq === i && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mt-3 pt-3 border-t border-border/50 text-sm text-content-muted leading-relaxed"
                >
                  {faq.a}
                </motion.div>
              )}
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}

// مكون داخلي للسهم (لإيجاز)
function ChevronDown({ size = 18, className = '' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}