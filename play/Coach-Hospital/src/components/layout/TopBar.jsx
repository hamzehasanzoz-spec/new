import { motion } from "framer-motion";
import { Timer, Trophy, UserRound } from "lucide-react";
import { useGame } from "@/game/GameContext";
import { formatClock } from "@/lib/time";
import FacultySwitcher from "@/components/game/FacultySwitcher";

function StatPill({ icon: Icon, label, value, accent }) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">
      <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
      <span className="hidden text-[10px] uppercase tracking-[0.14em] text-white/35 sm:inline">
        {label}
      </span>
      <span className="num text-[13px] font-semibold leading-none text-white">{value}</span>
    </div>
  );
}

export default function TopBar() {
  const { userScore, sessionSeconds, faculty } = useGame();

  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[#150F28]/85 backdrop-blur-2xl">
      <div className="mx-auto flex w-full max-w-[1240px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6 lg:px-10">
        <div className="flex items-center gap-3">
          <div className="relative grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/[0.06]">
            <UserRound className="h-4 w-4 text-white/70" />
            <span
              className="absolute -bottom-0.5 -left-0.5 h-3 w-3 rounded-full border-2 border-[#150F28]"
              style={{ background: faculty.accent }}
            />
          </div>
          <div className="leading-tight">
            <p className="text-[13px] font-medium text-white/90">Dr. Player</p>
            <p className="text-[10.5px] text-white/40">{faculty.label} track</p>
          </div>
        </div>

        <div className="ms-auto flex items-center gap-2">
          <StatPill icon={Trophy} label="Score" accent={faculty.accent} value={
            <motion.span
              key={userScore}
              initial={{ opacity: 0.35, scale: 0.86 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.28 }}
              className="inline-block"
            >
              {userScore}
            </motion.span>
          } />
          <StatPill icon={Timer} label="Timer" accent="rgba(255,255,255,0.45)" value={formatClock(sessionSeconds)} />
        </div>

        <div className="order-last w-full md:order-none md:w-auto">
          <FacultySwitcher />
        </div>
      </div>
    </header>
  );
}