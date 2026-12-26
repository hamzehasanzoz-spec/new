import { supabase } from '../../lib/supabase';
import { apiUrl } from '../../lib/api';

/**
 * توليد دفعة أسئلة من الخادم بجلسة حديثة.
 * يتحقق من الجلسة والمادة واستجابة التوليد ويرمي خطأً مفهوماً عند الفشل.
 */
export async function generateQuizBatch({
  subject, useFiles, selectedProf, count, exclude,
}) {
  const { data: { session: freshSession } } = await supabase.auth.getSession();
  if (!freshSession?.access_token) throw new Error('انتهت الجلسة');

  if (!subject) throw new Error('الرجاء اختيار أو كتابة اسم المادة');

  const res = await fetch(apiUrl('/api/generate-quiz'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${freshSession.access_token}`,
    },
    body: JSON.stringify({
      subject,
      topic: '',
      numQuestions: count,
      difficulty: 'متوسط',
      useFiles,
      excludeQuestions: exclude,
      professor: selectedProf ? { name: selectedProf.name, ...selectedProf.professor_styles[0] } : null,
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error((data.error || `HTTP ${res.status}`) + (data.details ? ` - ${data.details}` : ''));
  if (!data.questions?.length) throw new Error('لم يتم توليد أسئلة');
  return data.questions;
}
