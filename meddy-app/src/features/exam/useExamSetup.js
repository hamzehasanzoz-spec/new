import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { friendlyError } from '../../lib/friendlyError';
import { generateQuizBatch } from './examApi';

/**
 * useExamSetup — تجهيز شاشة الامتحان: مواد الكلية والأساتذة المتاحون،
 * خيارات الإعداد (الحجم، الملفات، الأستاذ)، وتوليد دفعات الأسئلة.
 */
export default function useExamSetup({ profile }) {
  // خطأ تحميل القوائم منفصل عن خطأ توليد الامتحان: لكلٍّ سببه وإجراؤه.
  const [setupError, setSetupError] = useState(null);
  const [subjectError, setSubjectError] = useState('');

  const [subject, setSubject] = useState('');
  const [subjectsList, setSubjectsList] = useState([]);

  const [presetIndex, setPresetIndex] = useState(0);
  const [useFiles, setUseFiles] = useState(true);
  const [professors, setProfessors] = useState([]);
  const [selectedProf, setSelectedProf] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!profile?.faculty_slug) return;

      setLoading(true);
      try {
        const { data: subData, error: subError } = await supabase
          .from('subjects')
          .select('*')
          .eq('faculty_slug', profile.faculty_slug)
          .order('name');
        if (subError) throw subError;
        if (subData && subData.length > 0) {
          setSubjectsList(subData);
          setSubject(subData[0].name);
        }

        const { data: profData, error: profError } = await supabase
          .from('professors')
          .select('*, professor_styles(*)')
          .eq('faculty_slug', profile.faculty_slug);
        if (profError) throw profError;
        if (profData) {
          setProfessors(profData.filter((p) => p.professor_styles && p.professor_styles.length > 0));
        }
      } catch (err) {
        // خطأ تحميل القائمة لا يُصلحه «بدء الامتحان»، فلا نعرض زر إعادة محاولة مضلّلاً.
        setSetupError({ ...friendlyError(err), retryable: false });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [profile?.faculty_slug]);

  const generateBatch = (count, exclude) => generateQuizBatch({
    subject, useFiles, selectedProf, count, exclude,
  });

  return {
    loading,
    setupError,
    setSetupError,
    subjectError,
    setSubjectError,
    subject,
    setSubject,
    subjectsList,
    professors,
    selectedProf,
    setSelectedProf,
    presetIndex,
    setPresetIndex,
    useFiles,
    setUseFiles,
    generateBatch,
  };
}
