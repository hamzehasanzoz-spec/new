import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, host: true },
  build: {
    rollupOptions: {
      output: {
        // فصل المكتبات الكبيرة فقط. بقية المكتبات والصفحات يتركها Rollup
        // لتجنب الحلقات الدائرية بين الملفات الناتجة.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('pdfjs-dist') || id.includes('jspdf') || id.includes('html2canvas')) return 'vendor-pdf';
          if (id.includes('@supabase')) return 'vendor-supabase';
          if (id.includes('framer-motion')) return 'vendor-framer';
          if (id.includes('lucide-react')) return 'vendor-icons';
          if (id.includes('lenis')) return 'vendor-lenis';
          return undefined;
        },
      },
    },
    // عامل PDF بحد ذاته كبير ويُحمّل عند الطلب فقط، لذلك لا يُعد تحذيراً عملياً.
    chunkSizeWarningLimit: 1400,
  },
});
