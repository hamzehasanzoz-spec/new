import { X } from "lucide-react";
import { getFaculty, getTriageLevel } from "@/game/mockData";
import VitalsGrid from "@/components/game/VitalsGrid";

export default function PatientHeader({ gameCase, timer, onLeave }) {
  const faculty = getFaculty(gameCase.faculty);
  const triage = getTriageLevel(gameCase.triageLevel);

  return (
    <div className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="rounded-full px-2.5 py-0.5 text-[10px] font-medium"
              style={{ background: faculty.accentSoft, color: faculty.accent }}
            >
              {faculty.label}
            </span>
            <span className="flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-0.5 text-[10px] text-white/50">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: triage.color }} />
              Triage {triage.level} · {triage.label}
            </span>
          </div>
          <h1 className="mt-3 font-heading text-xl font-semibold tracking-tight text-white sm:text-2xl">
            {gameCase.title}
          </h1>
          <p className="mt-1 text-[11.5px] text-white/40">
            {gameCase.patientInfo.age}-year-old {gameCase.patientInfo.gender.toLowerCase()} ·{" "}
            {gameCase.difficulty}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {timer}
          <button
            type="button"
            onClick={onLeave}
            className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-white/50 transition-colors hover:border-white/25 hover:text-white"
            aria-label="Leave case"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <p className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5 text-[13px] leading-relaxed text-white/70">
        {gameCase.patientInfo.complaint}
      </p>

      <VitalsGrid vitals={gameCase.vitals} accent={faculty.accent} />
    </div>
  );
}