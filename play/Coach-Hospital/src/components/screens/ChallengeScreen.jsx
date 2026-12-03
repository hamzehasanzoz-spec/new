import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useGame } from "@/game/GameContext";
import { getGrandCase } from "@/game/grandCaseData";
import GrandCaseEngine from "@/components/grandcase/GrandCaseEngine";

export default function ChallengeScreen() {
  const { faculty, activeFaculty } = useGame();
  const script = getGrandCase(activeFaculty);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-white/50 transition-colors hover:border-white/25 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Exit
        </Link>
        <span className="text-[9.5px] uppercase tracking-[0.2em] text-white/25">
          Daily grand case · {faculty.label}
        </span>
      </div>

      <GrandCaseEngine key={activeFaculty} script={script} faculty={faculty} />
    </div>
  );
}