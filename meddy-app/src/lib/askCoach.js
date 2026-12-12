// askCoach.js — نيّة «اسأل المدرّب عن هذا السؤال» بين شاشة الجلسة والدردشة.
// نستخدم sessionStorage لأن النيّة عمرها لحظات ولا يجب أن تبقى بعد الإغلاق.

const KEY = 'meddy_ask_coach';

function correctText(question) {
  if (!question) return '';
  if (question.type === 'tf') {
    const idx = typeof question.answer === 'boolean' ? (question.answer ? 0 : 1) : question.answer;
    return idx === 0 ? 'صح' : 'خطأ';
  }
  if (question.type === 'mcq' || question.type === 'term') {
    return question.options?.[question.answer] ?? '';
  }
  if (question.type === 'matching') {
    return (question.pairs || []).map((p) => `${p.left} → ${p.right}`).join(' · ');
  }
  return '';
}

/** يبني نص السؤال المرسل إلى المدرّب من بيانات السؤال نفسه (بلا هلوسة). */
export function buildAskPrompt(question, subject) {
  const subjectName = subject?.ar ? ` في مادة ${subject.ar}` : '';
  const lines = [
    `لم أفهم هذا السؤال${subjectName}:`,
    `«${question?.prompt || ''}»`,
  ];
  const correct = correctText(question);
  if (correct) lines.push(`الإجابة الصحيحة: ${correct}`);
  lines.push('اشرح الفكرة الطبية ببساطة، ولماذا الإجابة الأخرى خاطئة.');
  return lines.join('\n');
}

/** يخزّن نيّة السؤال قبل الانتقال إلى تبويب المدرّب. */
export function requestAskCoach({ question, subject }) {
  if (!question?.prompt) return false;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({
      prompt: buildAskPrompt(question, subject),
      context: question.prompt.slice(0, 120),
      subject: subject?.ar || null,
    }));
    return true;
  } catch {
    return false;
  }
}

/** يستهلك النيّة مرة واحدة فقط. */
export function consumeAskCoach() {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    sessionStorage.removeItem(KEY);
    const parsed = JSON.parse(raw);
    return parsed?.prompt ? parsed : null;
  } catch {
    return null;
  }
}
