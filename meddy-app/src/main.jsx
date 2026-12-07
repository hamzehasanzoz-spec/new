import React from 'react';
import ReactDOM from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import App from './App.jsx';
import { initAnalytics } from './lib/analytics';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* reducedMotion="user" يحترم prefers-reduced-motion في كل الحركات تلقائياً */}
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </React.StrictMode>
);

// قياس الأداء والأحداث المجهولة (بلا بيانات شخصية)
initAnalytics();

// تسجيل Service Worker لدعم العمل دون اتصال
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}