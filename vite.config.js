import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, host: true },
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // تقسيم المكتبات الثقيلة إلى ملفات منفصلة
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom')) {
              return 'vendor-react';
            }
            if (id.includes('framer-motion')) {
              return 'vendor-framer';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('supabase')) {
              return 'vendor-supabase';
            }
            if (id.includes('lenis')) {
              return 'vendor-lenis';
            }
            if (id.includes('pdfjs-dist') || id.includes('jspdf') || id.includes('html2canvas')) {
              return 'vendor-pdf';
            }
            return 'vendor';
          }

          // تقسيم الصفحات إلى ملفات منفصلة للتحميل الكسول
          // استخدام المجلد بدلاً من الملف لتجنب الحلقات
          if (id.includes('src/components/Quiz')) {
            return 'features-quiz';
          }
          if (id.includes('src/components/Exam')) {
            return 'features-exam';
          }
          if (id.includes('src/components/MyFiles')) {
            return 'features-files';
          }
          if (id.includes('src/components/Profile')) {
            return 'features-profile';
          }
          if (id.includes('src/components/Dashboard')) {
            return 'features-dashboard';
          }
          if (id.includes('src/components/ChatCoach')) {
            return 'features-chat';
          }
          if (id.includes('src/components/AdminDashboard')) {
            return 'features-admin';
          }
          if (id.includes('src/components/Landing')) {
            return 'features-landing';
          }
          if (id.includes('src/components/WeeklyCheckin')) {
            return 'features-weekly';
          }
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
});