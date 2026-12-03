import { ArrowLeft, Play } from "lucide-react";

export default function GrandCaseIntro({ script, faculty, onBegin }) {
  return (
    <div className="panel p-6 sm:p-8">
      <p className="eyebrow" style={{ color: faculty.accent }}>
        Daily grand case · {faculty.label}
      </p>
      <h1 className="mt-3 font-heading text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl">
        {script.title}
      </h1>
      <p className="mt-1.5 text-[11.5px] text-white/40">{script.subtitle}</p>

      <p className="mt-5 text-[14px] leading-relaxed text-white/70">{script.opening}</p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onBegin}
          className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[12.5px] font-semibold transition-transform hover:scale-[1.02]"
          style={{ background: faculty.accent, color: faculty.accentInk }}
        >
          <Play className="h-3.5 w-3.5" />
          Begin simulation
        </button>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-white/30">
          <ArrowLeft className="h-3 w-3" />
          Every decision moves her stability
        </span>
      </div>
    </div>
  );
}