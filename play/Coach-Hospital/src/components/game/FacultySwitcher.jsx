import { motion } from "framer-motion";
import { FACULTIES } from "@/game/mockData";
import { useGame } from "@/game/GameContext";
import { cn } from "@/lib/utils";

export default function FacultySwitcher({ className }) {
  const { activeFaculty, setActiveFaculty } = useGame();

  return (
    <div
      role="group"
      aria-label="Switch faculty"
      className={cn(
        "flex w-full items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1 md:w-auto",
        className
      )}
    >
      {FACULTIES.map((faculty) => {
        const active = faculty.id === activeFaculty;
        return (
          <button
            key={faculty.id}
            type="button"
            onClick={() => setActiveFaculty(faculty.id)}
            aria-pressed={active}
            className={cn(
              "relative flex-1 whitespace-nowrap rounded-full px-3 py-1.5 text-[11.5px] font-medium transition-colors md:flex-none",
              active ? "" : "text-white/50 hover:text-white/85"
            )}
            style={active ? { color: faculty.accentInk } : undefined}
          >
            {active && (
              <motion.span
                layoutId="faculty-pill"
                className="absolute inset-0 rounded-full"
                style={{ background: faculty.accent }}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative z-10">{faculty.label}</span>
          </button>
        );
      })}
    </div>
  );
}