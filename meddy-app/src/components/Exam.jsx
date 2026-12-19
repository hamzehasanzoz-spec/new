import React from 'react';
import ExamResults from './ExamResults';
import { useExam } from '../features/exam/useExam';
import ExamLoading from '../features/exam/ExamLoading';
import ExamSetup from '../features/exam/ExamSetup';
import ExamPaused from '../features/exam/ExamPaused';
import ExamRunning from '../features/exam/ExamRunning';

/**
 * محاكاة الامتحان — منسّق رفيع يوزّع المراحل على وحدات `features/exam`
 * والمنطق كله في `useExam`.
 */
export default function Exam({ profile, session, setActiveWork, switchTab }) {
  const exam = useExam({ profile, setActiveWork });

  if (exam.loading || exam.stage === 'loading') {
    return <ExamLoading />;
  }

  if (exam.stage === 'setup') {
    return <ExamSetup exam={exam} switchTab={switchTab} />;
  }

  if (exam.stage === 'paused') {
    return (
      <ExamPaused
        timeLeft={exam.timeLeft}
        onReset={exam.handleReset}
        onResume={exam.handleResume}
      />
    );
  }

  if (exam.stage === 'running') {
    return <ExamRunning exam={exam} />;
  }

  if (exam.stage === 'results') {
    return (
      <ExamResults
        result={exam.result}
        subject={exam.subject}
        userId={session?.user?.id}
        onRetryWrong={exam.startRetryWrong}
        onReset={exam.handleReset}
        onDashboard={() => (switchTab ? switchTab('dashboard') : setActiveWork(null))}
      />
    );
  }

  return null;
}
