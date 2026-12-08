import React from 'react';
import ReactDOM from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import App from './App.jsx';
import RootErrorBoundary from './components/RootErrorBoundary';
import { initAnalytics } from './lib/analytics';
import { initInstallPrompt } from './lib/installPrompt';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RootErrorBoundary>
      {/* reducedMotion="user" يحترم prefers-reduced-motion في كل الحركات تلقائياً */}
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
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