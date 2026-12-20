import { useState } from 'react';
import { getSystem } from '../../content';
import { getPrimer } from '../../content/curriculum';
import {
  buildStageChallenge,
  buildRapidActivity,
  buildMatchActivity,
  subjectProgress,
} from './sessions';
import { getChallengeResult } from './progress';
import { useSubjectContent } from '../../hooks/useSubjectContent';
import { getSubjectPack, downloadSubjectPack, removeSubjectPack } from '../../content/library';
import { toast } from '../../lib/toast';

/**
 * useStageScreen — حالة وبيانات المستوى L2: التهيئة، حزمة العمل بلا إنترنت،
 * تقدّم المرحلة، تحدي المادة، والأنشطة السريعة والمطابقة.
 */
export default function useStageScreen({ subject, progress }) {
  const [primerOpen, setPrimerOpen] = useState(false);
  const content = useSubjectContent(subject?.id);
  const [pack, setPack] = useState(() => getSubjectPack(subject?.id));
  const [packBusy, setPackBusy] = useState(false);

  const togglePack = async () => {
    if (packBusy) return;
    setPackBusy(true);
    try {
      if (pack) {
        await removeSubjectPack(subject.id);
        setPack(null);
        toast.info('أُزيلت الحزمة — تحتاج إنترنت لتحميل الأسئلة');
      } else {
        const res = await downloadSubjectPack(subject.id, { title: subject.ar || subject.title });
        if (res.ok) {
          setPack(getSubjectPack(subject.id));
          toast.success('الحزمة جاهزة — تعمل بلا إنترنت');
        } else {
          toast.info('لا يوجد محتوى لهذه المادة بعد');
        }
      }
    } finally {
      setPackBusy(false);
    }
  };

  const st = subjectProgress(subject, progress.completed);
  const sys = getSystem(subject.system);
  const Icon = subject.icon || sys.icon;
  const primer = getPrimer(subject);
  const chal = buildStageChallenge(subject);
  const best = getChallengeResult(subject.id);
  const canChallenge = st.allPassed && chal && chal.questions.length >= 4;
  const rapid = buildRapidActivity(subject);
  const match = buildMatchActivity(subject);

  return {
    primerOpen,
    togglePrimer: () => setPrimerOpen((v) => !v),
    content,
    pack,
    packBusy,
    togglePack,
    st,
    sys,
    Icon,
    primer,
    chal,
    best,
    canChallenge,
    rapid,
    match,
  };
}
