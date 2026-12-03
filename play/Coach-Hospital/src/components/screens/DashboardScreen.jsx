import { Trophy, Timer, Stethoscope, ListChecks, Siren, FlaskConical, Flame } from "lucide-react";
import { useGame } from "@/game/GameContext";
import { cases, casesForFaculty } from "@/game/mockData";
import { formatClock } from "@/lib/time";
import HeroPanel from "@/components/dashboard/HeroPanel";
import StatCard from "@/components/dashboard/StatCard";
import CaseCard from "@/components/dashboard/CaseCard";
import ModeCard from "@/components/dashboard/ModeCard";

const MODES = [
  {
    to: "/triage",
    icon: Siren,
    title: "ER Triage",
    description: "Sort arriving patients by urgency before the clock catches up with you.",
    meta: "5 acuity levels",
  },
  {
    to: "/investigation",
    icon: FlaskConical,
    title: "Investigation Room",
    description: "Take a history, order the workup, commit to a diagnosis and a plan.",
    meta: "Full case workup",
  },
  {
    to: "/challenge",
    icon: Flame,
    title: "Daily Challenge",
    description: "One case, five minutes, one shot at the bonus. Same case for everyone today.",
    meta: "Resets daily",
  },
];

export default function DashboardScreen() {
  const { faculty, userScore, sessionSeconds } = useGame();
  const facultyCases = casesForFaculty(faculty.id);

  return (
    <div className="space-y-9">
      <HeroPanel />

      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={Trophy}
          label="Total score"
          value={userScore}
          hint="Points earned across every mode"
          accent={faculty.accent}
        />
        <StatCard
          icon={Timer}
          label="Session"
          value={formatClock(sessionSeconds)}
          hint="Time in this shift"
          accent="#A78BFA"
        />
        <StatCard
          icon={Stethoscope}
          label="Active track"
          value={faculty.label}
          hint={faculty.tagline}
          accent={faculty.accent}
        />
        <StatCard
          icon={ListChecks}
          label="Cases ready"
          value={facultyCases.length}
          hint={`${cases.length} cases in the hub`}
          accent="#FFD166"
        />
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-heading text-lg font-semibold tracking-tight text-white">
              Case library
            </h2>
            <p className="mt-1 text-[12px] text-white/40">
              You are on the {faculty.label} track — switch faculty to open another case.
            </p>
          </div>
          <span className="text-[11px] text-white/30">{cases.length} cases</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cases.map((caseItem) => (
            <CaseCard
              key={caseItem.id}
              caseItem={caseItem}
              isActive={caseItem.faculty === faculty.id}
            />
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="font-heading text-lg font-semibold tracking-tight text-white">
            Training modes
          </h2>
          <p className="mt-1 text-[12px] text-white/40">Three ways to practise a shift.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODES.map((mode) => (
            <ModeCard key={mode.to} {...mode} />
          ))}
        </div>
      </section>
    </div>
  );
}