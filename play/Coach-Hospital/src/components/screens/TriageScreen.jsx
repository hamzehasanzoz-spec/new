import { useGame } from "@/game/GameContext";
import TriageGame from "@/components/triage/TriageGame";

export default function TriageScreen() {
  const { activeFaculty } = useGame();

  return <TriageGame key={activeFaculty} facultyId={activeFaculty} />;
}