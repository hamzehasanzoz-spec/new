import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import App from './App.jsx';
import RootErrorBoundary from './components/RootErrorBoundary';
import { initAnalytics } from './lib/analytics';
import { initInstallPrompt } from './lib/installPrompt';
import {
  MOTION_EVENT, applyMotionPreference, isMotionReduced,
} from './lib/motionPref';
import './index.css';

// نطبّق تفضيل الحركة قبل أول رسم كي لا يومض شيء متحرك.
applyMotionPreference(isMotionReduced());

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
      {/* "user" يحترم prefers-reduced-motion، و"always" يفعّل التفضيل الداخلي */}
      <MotionPreference>
        <App />
      </MotionPreference>
    </RootErrorBoundary>
  </React.StrictMode>
);

// قياس الأداء والأحداث المجهولة (بلا بيانات شخصية)
initAnalytics();

// التقاط حدث تثبيت PWA باكراً قبل تحميل شاشة الحساب
initInstallPrompt();

// تسجيل Service Worker لدعم العمل دون اتصال
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
