import React, { useMemo, useRef, useState } from 'react';
import { X, Share2, Copy, Download, Trophy } from 'lucide-react';
import Button from './Button';
import useDialogA11y from '../../hooks/useDialogA11y';
import { toast } from '../../lib/toast';
import { feedback } from '../../lib/feedback';
import { buildShareText, copyText, shareText } from '../../lib/achievements';
import { getSiteOrigin } from '../../lib/platform';

/**
 * ShareCard — بطاقة إنجاز هادئة قابلة للمشاركة.
 *
 * تظهر بعد اجتياز جلسة أو نتيجة محاكاة أو سلسلة بلغت معلماً.
 * الرسم نصي بالكامل (بلا صور أو مكتبات في الحزمة الأولية)؛ تصدير الصورة
 * يستورد html2canvas عند الطلب فقط. الحوار يستخدم فخ التركيز الموحّد.
 */
export default function ShareCard({
  open,
  onClose,
  title,
  subtitle = '',
  stats = [],
  text,
  icon: Icon = Trophy,
  filename = 'meddy-buddy-achievement.png',
}) {
  const ref = useDialogA11y(open, onClose);
  const cardRef = useRef(null);
  const [busy, setBusy] = useState(null);

  // داخل Capacitor أصل الصفحة هو https://localhost وليس موقعاً عاماً؛ نستخدم النطاق الحقيقي.
  const url = useMemo(() => getSiteOrigin(), []);
  const body = useMemo(
    () => text || buildShareText({ title, detail: subtitle, url }),
    [text, title, subtitle, url],
  );

  const date = useMemo(
    () => new Date().toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }),
    [],
  );

  if (!open) return null;

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleShare = async () => {
    if (busy) return;
    feedback.tap();
    setBusy('share');
    const result = await shareText({
      title,
      text: body,
      url,
      scope: typeof window !== 'undefined' ? window : undefined,
    });
    setBusy(null);
    if (result === 'shared') toast.success('تمت المشاركة');
    else if (result === 'copied') toast.success('نُسخ النص — الصقه في أي تطبيق');
    else if (result === 'failed') toast.error('تعذّرت المشاركة — جرّب حفظ الصورة');
  };

  const handleCopy = async () => {
    if (busy) return;
    feedback.tap();
    setBusy('copy');
    const ok = await copyText(body, typeof window !== 'undefined' ? window : undefined);
    setBusy(null);
    if (ok) toast.success('نُسخ النص');
    else toast.error('تعذّر النسخ — حدّد النص يدوياً');
  };

  const handleImage = async () => {
    if (busy || !cardRef.current) return;
    feedback.tap();
    setBusy('image');
    try {
      // تُحمّل عند الطلب فقط: لا تزيد الحزمة الأولية.
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(cardRef.current, {
        scale: 2,
        backgroundColor: null,
        useCORS: true,
        logging: false,
      });
      const link = document.createElement('a');
      link.download = filename;
      link.href = canvas.toDataURL('image/png');
      link.click();
      toast.success('حُفظت البطاقة كصورة');
    } catch {
      toast.error('تعذّر إنشاء الصورة');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[400] flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-card-title"
        dir="rtl"
        className="w-full max-w-md rounded-2xl border border-border bg-surface-card p-4 shadow-xl"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="share-card-title" className="text-sm font-bold text-content">بطاقة إنجازك</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg p-2 text-content-muted transition hover:bg-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
          >
            <X size={18} />
          </button>
        </div>

        <div
          ref={cardRef}
          className="overflow-hidden rounded-2xl p-5 text-white"
          style={{
            background: 'linear-gradient(135deg, #0F1F3D 0%, #1D4ED8 62%, #1D4ED8 100%)',
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-extrabold tracking-[0.2em] text-white/80">
              MEDDY BUDDY
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
              <Icon size={18} />
            </span>
          </div>

          <p className="mt-5 text-2xl font-black leading-snug">{title}</p>
          {subtitle && <p className="mt-1 text-sm text-white/90">{subtitle}</p>}

          {stats.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {stats.map((s) => (
                <div key={s.label} className="rounded-xl bg-white/12 px-3 py-2">
                  <div className="nums text-lg font-black leading-none">{s.value}</div>
                  <div className="mt-1 text-[10px] text-white">{s.label}</div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-3 text-[10px] text-white/80">
            <span>{date}</span>
            <span>تعلّم بمسار واحد</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {canShare && (
            <Button variant="primary" size="sm" icon={<Share2 size={15} />} onClick={handleShare} loading={busy === 'share'}>
              مشاركة
            </Button>
          )}
          <Button
            variant={canShare ? 'outline' : 'primary'}
            size="sm"
            icon={<Copy size={15} />}
            onClick={handleCopy}
            loading={busy === 'copy'}
          >
            نسخ النص
          </Button>
          <Button variant="ghost" size="sm" icon={<Download size={15} />} onClick={handleImage} loading={busy === 'image'}>
            حفظ صورة
          </Button>
        </div>

        <p className="mt-3 text-[11px] text-content-subtle">
          لا تُشارك أي بيانات شخصية — البطاقة تعرض إنجازك فقط.
        </p>
      </div>
    </div>
  );
}
