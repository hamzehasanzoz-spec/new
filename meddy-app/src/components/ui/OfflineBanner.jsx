import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { WifiOff, Wifi } from 'lucide-react';

/**
 * OfflineBanner — شريط رفيع يظهر عند فقدان الاتصال ثم يختفي عند العودة.
 * يستمع لأحداث المتصفح online/offline فقط، ولا يعترض أي تفاعل.
 */
export default function OfflineBanner() {
  const [offline, setOffline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );
  const [backOnline, setBackOnline] = useState(false);

  useEffect(() => {
    let timer;
    const onOffline = () => {
      setBackOnline(false);
      setOffline(true);
    };
    const onOnline = () => {
      setOffline(false);
      setBackOnline(true);
      timer = setTimeout(() => setBackOnline(false), 3000);
    };

    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const visible = offline || backOnline;
  if (!visible) return null;

  return (
    <AnimatePresence>
      <motion.div
        key={offline ? 'offline' : 'online'}
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -40, opacity: 0 }}
        transition={{ duration: 0.2 }}
        role="status"
        aria-live="polite"
        className={`fixed inset-x-0 top-0 z-[900] flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white ${
          offline ? 'bg-warn' : 'bg-accent'
        }`}
        dir="rtl"
      >
        {offline ? <WifiOff size={14} /> : <Wifi size={14} />}
        {offline
          ? 'أنت دون اتصال — المحتوى المحفوظ فقط متاح، وسيُزامن تقدّمك عند العودة.'
          : 'عاد الاتصال — تمت المزامنة.'}
      </motion.div>
    </AnimatePresence>
  );
}
