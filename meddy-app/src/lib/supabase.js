// src/lib/supabase.js
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// فحص المتغيرات البيئية وتقديم خطأ واضح (بلا طباعة قيم أو لوجات في المتصفح)
if (!supabaseUrl) {
  throw new Error('خطأ في إعدادات الاتصال: VITE_SUPABASE_URL مفقود.');
}

if (!supabaseAnonKey) {
  throw new Error('خطأ في إعدادات الاتصال: VITE_SUPABASE_ANON_KEY مفقود.');
}

// التحقق من أن الرابط ليس به أخطاء إملائية واضحة
if (!supabaseUrl.startsWith('https://') || !supabaseUrl.endsWith('.supabase.co')) {
  throw new Error('خطأ في إعدادات الاتصال: رابط Supabase غير صالح.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);