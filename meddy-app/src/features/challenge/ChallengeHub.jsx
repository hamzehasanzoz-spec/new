import React from 'react';
import { Trophy, Sparkles, Heart, Zap } from 'lucide-react';
import { Page, PageHeader, StatStrip } from '../../components/ui/Page';
import SessionPlayer from '../learn/SessionPlayer';
import ActivityPlayer from '../learn/ActivityPlayer';
import useChallengeHub from './useChallengeHub';
import { coachMascotAPI } from '../../lib/mascotApi';
import ReviewTodayPanel from './ReviewTodayPanel';
import WeakSubjectsPanel from './WeakSubjectsPanel';
import DailyChallengePanel from './DailyChallengePanel';
import SubjectChallenges from './SubjectChallenges';
import PracticePanel from './PracticePanel';

/**
 * تدرّب — منسّق رفيع: المنطق في useChallengeHub واللوحات في مكوّنات مستقلة.
 * مراجعة اليوم (SRS) هي الإجراء الأساسي، ثم نقاط الضعف والتحدي اليومي
 * وتحديات المواد والتدريب الحر.
 */
export default function ChallengeHub({ profile, session, switchTab }) {
  const hub = useChallengeHub(profile);
  const {
    progress, active, setActive, activity, setActivity,
    reviewQueue, reviewDue, startReview,
    dailySession, dailyDone, startDaily,
    weakSubjects, startFree, startChallenge, startActivity, retryWrong,
    subjects, visibleSubjects, hiddenSubjects, showAllSubjects, setShowAllSubjects,
    selectableTracks, activeTrack, selectTrack, practiceSubject, setPracticeId,
  } = hub;

  if (active) {
    return (
      <SessionPlayer
        key={`${active.mode}:${active.session?.id || 'session'}`}
        subject={active.subject}
        session={active.session}
        mode={active.mode}
        userId={session?.user?.id}
        onBack={() => { setActive(null); coachMascotAPI.idle(); }}
        onReviewWrong={retryWrong}
        onActivity={active.subject ? (type) => startActivity(active.subject, type) : undefined}
        onAsk={switchTab ? (q) => hub.askCoach(q, switchTab) : undefined}
      />
    );
  }

  if (activity) {
    return (
      <ActivityPlayer
        activity={activity.data}
        subject={activity.subject}
        onBack={() => { setActivity(null); coachMascotAPI.idle(); }}
      />
    );
  }

  return (
    <Page>
      <PageHeader
        icon={Zap}
        title="تدرّب"
        description="راجع ما نسيت، وثبّت ما تعلمت."
        actions={(
          <StatStrip
            items={[
              { id: 'xp', icon: Sparkles, value: progress.xp, label: 'XP', tone: 'text-brand' },
              { id: 'ch', icon: Trophy, value: hub.challengeCount, label: 'تحدٍ', tone: 'text-warn' },
              { id: 'hearts', icon: Heart, value: progress.hearts, label: 'قلب', tone: 'text-danger' },
            ]}
          />
        )}
      />

      <ReviewTodayPanel
        reviewDue={reviewDue}
        reviewQueue={reviewQueue}
        onStartReview={startReview}
        switchTab={switchTab}
      />

      <DailyChallengePanel
        dailySession={dailySession}
        dailyDone={dailyDone}
        onStartDaily={startDaily}
        secondary={reviewDue > 0}
      />

      <WeakSubjectsPanel weakSubjects={weakSubjects} onStartFree={startFree} />

      <SubjectChallenges
        selectableTracks={selectableTracks}
        activeTrack={activeTrack}
        onSelectTrack={selectTrack}
        subjects={subjects}
        visibleSubjects={visibleSubjects}
        hiddenSubjects={hiddenSubjects}
        showAllSubjects={showAllSubjects}
        onToggleShowAll={() => setShowAllSubjects((v) => !v)}
        progress={progress}
        switchTab={switchTab}
        onStartFree={startFree}
        onStartChallenge={startChallenge}
      />

      <PracticePanel
        subjects={subjects}
        practiceSubject={practiceSubject}
        onPracticeChange={setPracticeId}
        onStartFree={startFree}
        onStartActivity={startActivity}
      />
    </Page>
  );
}
