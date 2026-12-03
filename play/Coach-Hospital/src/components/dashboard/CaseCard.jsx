import { motion } from "framer-motion";
import { ArrowLeft, Lock } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { getFaculty, getTriageLevel } from "@/game/mockData";
import { useGame } from "@/game/GameContext";

export default function CaseCard({ caseItem, isActive }) {
  const navigate = useNavigate();
  const { startCase, setActiveFaculty } = useGame();
  const faculty = getFaculty(caseItem.faculty);
  const triage = getTriageLevel(caseItem.triageLevel);

  const open = () => {
    if (!isActive) {
      setActiveFaculty(caseItem.faculty);
      return;
    }
    startCase(caseItem.id, "investigation");
    navigate({ to: "/investigation" });
  };

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className="panel flex flex-col p-5"
      style={isActive ? undefined : { opacity: 0.62 }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="rounded-full px-2.5 py-1 text-[10px] font-medium tracking-wide"
          style={{ background: `${faculty.accent}1C`, color: faculty.accent }}
        >
          {faculty.label}
        </span>
        <span className="flex items-center gap-1.5 text-[10.5px] text-white/40">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: triage.color }} />
          Triage {triage.level} · {triage.label}
        </span>
      </div>

      <h3 className="mt-4 font-heading text-[17px] font-semibold leading-snug tracking-tight text-white">
        {caseItem.title}
      </h3>
      <p className="mt-2 line-clamp-2 text-[12.5px] leading-relaxed text-white/45">
        {caseItem.patientInfo.complaint}
      </p>

      <div className="mt-4 flex items-center gap-3 border-t border-white/[0.07] pt-3 text-[10.5px] text-white/35">
        <span>{caseItem.patientInfo.age}y {caseItem.patientInfo.gender}</span>
        <span className="h-3 w-px bg-white/10" />
        <span>{caseItem.difficulty}</span>
        <span className="h-3 w-px bg-white/10" />
        <span className="num">HR {caseItem.vitals.hr}</span>
      </div>

      <button
        type="button"
        onClick={open}
        className="group mt-4 inline-flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-[12px] font-medium text-white/80 transition-colors hover:border-white/25 hover:text-white"
      >
        {isActive ? "Open case" : `Switch to ${faculty.label}`}
        {isActive ? (
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
        ) : (
          <Lock className="h-3.5 w-3.5" />
        )}
      </button>
    </motion.div>
  );
}