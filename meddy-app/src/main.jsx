import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion';
import App from './App.jsx';
import RootErrorBoundary from './components/RootErrorBoundary';
import UpdateBanner from './components/UpdateBanner';
import { initAnalytics } from './lib/analytics';
import { installErrorMonitor } from './lib/errorMonitor';
import { initInstallPrompt } from './lib/installPrompt';
import {
  MOTION_EVENT, applyMotionPreference, isMotionReduced,
} from './lib/motionPref';
import { registerServiceWorker, UPDATE_EVENT } from './lib/swUpdate';
import { applyTheme, resolveTheme, watchTheme } from './lib/theme';
import './index.css';

// نطبّق تفضيل الحركة قبل أول رسم كي لا يومض شيء متحرك.
applyMotionPreference(isMotionReduced());
// السكربت في index.html يطبّق السمة باكراً؛ نؤكّدها بعد التحميل أيضاً.
applyTheme(resolveTheme());

function MotionPreference({ children }) {
  const [reduced, setReduced] = useState(isMotionReduced);

  useEffect(() => {
    applyMotionPreference(reduced);
    const onChange = (event) => setReduced(!!event?.detail?.reduced);
    window.addEventListener(MOTION_EVENT, onChange);
    return () => window.removeEventListener(MOTION_EVENT, onChange);
  }, [reduced]);

  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'user'}>
      {children}
    </MotionConfig>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RootErrorBoundary>
      {/* m + LazyMotion يحمّلان ميزات الحركة المطلوبة فقط بدل الحزمة الكاملة */}
      <LazyMotion features={domAnimation}>
        {/* "user" يحترم prefers-reduced-motion، و"always" يفعّل التفضيل الداخلي */}
        <MotionPreference>
          <App />
        </MotionPreference>
      </LazyMotion>
      <UpdateBanner />
    </RootErrorBoundary>
  </React.StrictMode>
);

// قياس الأداء والأحداث المجهولة (بلا بيانات شخصية)
initAnalytics();

// مراقبة أخطاء الإنتاج: تُرسل حدثاً مجهولاً مع القياس نفسه بلا خدمة خارجية.
installErrorMonitor();

// يتابع تغيّر سمة النظام بينما لم يختر الطالب، ويزامن التبويبات المفتوحة.
watchTheme();

// التقاط حدث تثبيت PWA باكراً قبل تحميل شاشة الحساب
initInstallPrompt();

// تسجيل Service Worker مع إعلان النسخ الجديدة بدل تفعيلها بصمت.
registerServiceWorker({
  onUpdate: (applyUpdate) => {
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: { applyUpdate } }));
  },
});
