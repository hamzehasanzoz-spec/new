import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useGame } from "@/game/GameContext";

export default function ModeCard({ to, icon: Icon, title, description, meta }) {
  const { faculty } = useGame();

  return (
    <motion.div whileHover={{ y: -3 }} transition={{ type: "spring", stiffness: 320, damping: 26 }}>
      <Link
        to={to}
        className="panel group flex h-full flex-col justify-between gap-6 p-5 transition-colors hover:border-white/20"
      >
        <div>
          <span
            className="grid h-9 w-9 place-items-center rounded-xl"
            style={{ background: faculty.accentSoft, color: faculty.accent }}
          >
            <Icon className="h-4 w-4" />
          </span>
          <h3 className="mt-4 font-heading text-[15px] font-semibold tracking-tight text-white">
            {title}
          </h3>
          <p className="mt-1.5 text-[12px] leading-relaxed text-white/45">{description}</p>
        </div>
        <div className="flex items-center justify-between text-[11px] text-white/40">
          <span>{meta}</span>
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
        </div>
      </Link>
    </motion.div>
  );
}