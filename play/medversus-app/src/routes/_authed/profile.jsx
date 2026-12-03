import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/AuthContext";
import { useStudent } from "@/lib/StudentContext";
import { useMaterialQuestions } from "@/hooks/useMaterialQuestions";
import { ProfileIdentity } from "@/components/profile/ProfileIdentity";
import { UploadPanel } from "@/components/profile/UploadPanel";
import { MaterialList } from "@/components/profile/MaterialList";

export const Route = createFileRoute("/_authed/profile")({
  head: () => ({ meta: [{ title: "Profile · Meddy Buddy" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = useAuth();
  const { profile, materials, results, refresh } = useStudent();
  const { questions, reload } = useMaterialQuestions();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <ProfileIdentity user={user} profile={profile} sessionCount={results.length} />
      <UploadPanel onChanged={refresh} />
      <MaterialList
        materials={materials}
        onChanged={refresh}
        questions={questions}
        onQuestionsChanged={reload}
      />
    </div>
  );
}