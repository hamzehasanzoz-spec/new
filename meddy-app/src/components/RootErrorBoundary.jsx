import React from 'react';
import { reportError } from '../lib/errorMonitor.js';

const buttonStyle = {
  padding: '11px 20px',
  borderRadius: 14,
  border: '1px solid rgba(255,255,255,0.16)',
  background: 'rgba(255,255,255,0.06)',
  color: '#FFFFFF',
  fontFamily: 'inherit',
  fontSize: 14,
  fontWeight: 700,
  cursor: 'pointer',
};

/**
 * RootErrorBoundary — شبكة أمان أخيرة حول التطبيق كامل.
 * تمنع الشاشة البيضاء إن انهار أحد المكوّنات خارج حدود الأخطاء الداخلية.
 */
export default class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('RootErrorBoundary caught an error:', error, info);
    // خطأ واجهة كامل: نسجّله مجهولاً كي لا يمرّ عطل إنتاجي بلا أثر.
    reportError(error, { fatal: true, source: 'boundary' });
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        dir="rtl"
        role="alert"
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          background: '#08090D',
          color: '#FFFFFF',
          fontFamily: 'Tajawal, system-ui, sans-serif',
        }}
      >
        <div style={{ maxWidth: 430, textAlign: 'center' }}>
          <div
            aria-hidden="true"
            style={{
              width: 64,
              height: 64,
              margin: '0 auto 20px',
              display: 'grid',
              placeItems: 'center',
              borderRadius: 18,
              background: 'rgba(220,38,38,0.12)',
              border: '1px solid rgba(220,38,38,0.32)',
              color: '#F87171',
              fontSize: 28,
              fontWeight: 800,
            }}
          >
            !
          </div>
          <h1 style={{ margin: '0 0 10px', fontSize: 22, fontWeight: 800 }}>
            تعذّر فتح الصفحة
          </h1>
          <p style={{ margin: '0 0 22px', fontSize: 14, lineHeight: 1.7, color: '#B8B5C9' }}>
            حدث خطأ غير متوقع أثناء التحميل. أعد المحاولة، وإن تكرّر الخطأ فامسح بيانات
            الموقع من إعدادات المتصفح ثم سجّل الدخول من جديد.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{ ...buttonStyle, background: '#7C3AED', borderColor: '#7C3AED' }}
            >
              إعادة المحاولة
            </button>
            <button
              type="button"
              onClick={() => { window.location.hash = '/dashboard'; window.location.reload(); }}
              style={buttonStyle}
            >
              الرئيسية
            </button>
          </div>
        </div>
      </div>
    );
  }
}
