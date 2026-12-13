import { lazy } from 'react';
import { clearChunkReload, reloadOnce } from './chunkReload';

/**
 * lazyWithRetry — نسخة `lazy` تتعافى من حزمة حُذفت بعد نشر جديد.
 * عند فشل الاستيراد نعيد تحميل الصفحة مرة واحدة (فيحصل المستخدم على
 * index الجديد)، وإن فشل مرة أخرى نترك الخطأ لـ ErrorBoundary.
 */
export function lazyWithRetry(factory) {
  return lazy(() => factory().then(
    (mod) => { clearChunkReload(); return mod; },
    (err) => {
      if (reloadOnce()) return new Promise(() => {});
      throw err;
    },
  ));
}
