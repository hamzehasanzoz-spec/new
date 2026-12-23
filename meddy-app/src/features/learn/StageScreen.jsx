import React from 'react';
import { Page } from '../../components/ui/Page';
import useStageScreen from './useStageScreen';
import StageHeader from './StageHeader';
import StagePrimer from './StagePrimer';
import StageSessions from './StageSessions';
import StageExtras from './StageExtras';

/**
 * StageScreen — المستوى L2: داخل المرحلة.
 * التهيئة + قائمة الجلسات + تحدي المادة + التدريب الحر.
 *
 * @param {object} props
 * @param {object} props.subject
 * @param {object} props.progress
 * @param {function} props.onBack
 * @param {function} props.onStartSession
 * @param {function} props.onStartFree
 * @param {function} props.onStartActivity
 * @param {function} props.onOpenMistakes
 * @param {number} props.mistakesCount
 */
export default function StageScreen({
  subject,
  progress,
  onBack,
  onStartSession,
  onStartFree,
  onStartActivity,
  onOpenMistakes,
  mistakesCount = 0,
}) {
  const {
    primerOpen, togglePrimer, content, pack, packBusy, togglePack,
    st, sys, Icon, primer, chal, best, canChallenge, rapid, match,
  } = useStageScreen({ subject, progress });

  return (
    <Page>
      <StageHeader
        subject={subject}
        st={st}
        sys={sys}
        Icon={Icon}
        content={content}
        pack={pack}
        packBusy={packBusy}
        togglePack={togglePack}
        onBack={onBack}
        onOpenMistakes={onOpenMistakes}
        mistakesCount={mistakesCount}
      />

      <StageSessions
        subject={subject}
        st={st}
        content={content}
        progress={progress}
        onBack={onBack}
        onStartSession={onStartSession}
      />

      <StagePrimer primer={primer} open={primerOpen} onToggle={togglePrimer} />

      {st.total > 0 && (
        <StageExtras
          st={st}
          chal={chal}
          best={best}
          canChallenge={canChallenge}
          rapid={rapid}
          match={match}
          subject={subject}
          onStartFree={onStartFree}
          onStartSession={onStartSession}
          onStartActivity={onStartActivity}
        />
      )}
    </Page>
  );
}
