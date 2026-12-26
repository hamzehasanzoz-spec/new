import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const pdfOptionalStub = fileURLToPath(new URL('./src/lib/pdfOptionalStub.js', import.meta.url));

export default defineConfig({
  plugins: [react()],
  // استبدال تبعيات jsPDF الاختيارية غير المستخدمة (canvg/dompurify) ببديل صغير
  // يمنع إنتاج حزم كسولة ضخمة (~60KB gzip) لا تُحمَّل أبداً في مسار التصدير الحالي.
  resolve: {
    alias: [
      { find: /^canvg$/, replacement: pdfOptionalStub },
      { find: /^dompurify$/, replacement: pdfOptionalStub },
    ],
  },
  // نصوص التراخيص محفوظة في public/third-party-notices.txt بدل تكرارها في كل حزمة.
  esbuild: { legalComments: 'none' },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version || '1.0.0'),
  },
  server: { port: 5173, host: true },
  build: {
    // لا تُحمّل مسبقاً حزم PDF/Rive غير المستخدمة عند الإقلاع
    modulePreload: {
      resolveDependencies(filename, deps) {
        return deps.filter((d) => !d.includes('vendor-pdf') && !d.includes('index.es'));
      },
    },
    rollupOptions: {
      output: {
        // فصل المكتبات الكبيرة فقط. بقية المكتبات والصفحات يتركها Rollup
        // لتجنب الحلقات الدائرية بين الملفات الناتجة.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          // React في حزمة مستقلة: يبقى في كاش المتصفح بين النشرات.
          if (
            id.includes('node_modules/react/')
            || id.includes('node_modules/react-dom/')
            || id.includes('node_modules/scheduler/')
            || id.includes('node_modules/object-assign/')
          ) return 'vendor-react';
          if (id.includes('@supabase')) return 'vendor-supabase';
          if (id.includes('framer-motion') || id.includes('motion-dom') || id.includes('motion-utils')) return 'vendor-framer';
          // لا نجمع أيقونات Lucide في حزمة واحدة: التجميع يفرض تحميل كل أيقونات
          // الشاشات الكسولة مع الصفحة الأولى. اتركها لـRollup ليقسّمها مع كل شاشة.
          return undefined;
        },
      },
    },
    // عامل PDF بحد ذاته كبير ويُحمّل عند الطلب فقط، لذلك لا يُعد تحذيراً عملياً.
    chunkSizeWarningLimit: 1400,
  },
});
