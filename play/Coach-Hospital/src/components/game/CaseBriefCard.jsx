import { ArrowLeft, Play } from "lucide-react";
import { getFaculty, getTriageLevel } from "@/game/mockData";

export default function CaseBriefCard({ caseItem, onStart }) {
  const faculty = getFaculty(caseItem.faculty);
  const triage = getTriageLevel(caseItem.triageLevel);

  return (
    <div className="panel flex flex-col p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[10.5px] text-white/40">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: triage.color }} />
          Triage {triage.level} · {triage.label}
        </span>
        <span className="text-[10.5px] text-white/30">{caseItem.difficulty}</span>
      </div>

      <h3 className="mt-3 font-heading text-[17px] font-semibold leading-snug tracking-tight text-white">
        {caseItem.title}
      </h3>
      <p className="mt-2 text-[12.5px] leading-relaxed text-white/45">
        {caseItem.patientInfo.complaint}
      </p>

      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-3 text-[11px]">
        <div>
          <dt className="text-white/30">Patient</dt>
          <dd className="mt-0.5 text-white/75">
            {caseItem.patientInfo.age}y {caseItem.patientInfo.gender}
          </dd>
        </div>
        <div>
          <dt className="text-white/30">Vitals</dt>
          <dd className="num mt-0.5 text-white/75">
            {caseItem.vitals.bp} · {caseItem.vitals.hr}
          </dd>
        </div>
        <div>
          <dt className="text-white/30">Workup</dt>
          <dd className="num mt-0.5 text-white/75">{caseItem.tests.length} tests</dd>
        </div>
      </dl>

      <button
        type="button"
        onClick={() => onStart(caseItem.id)}
        className="group mt-4 inline-flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-[12px] font-semibold transition-transform hover:scale-[1.01]"
        style={{ background: faculty.accent, color: faculty.accentInk }}
      >
        <span className="inline-flex items-center gap-2">
          <Play className="h-3.5 w-3.5" />
          Start case
        </span>
        <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
      </button>
    </div>
  );
}