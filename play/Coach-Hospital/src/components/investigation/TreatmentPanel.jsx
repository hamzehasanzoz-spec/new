import OptionList from "@/components/game/OptionList";

export default function TreatmentPanel({ gameCase, faculty, treatmentId, onSelect, onConfirm }) {
  return (
    <section className="panel flex flex-col p-4 sm:p-5">
      <h2 className="text-[10.5px] uppercase tracking-[0.16em] text-white/40">Treatment plan</h2>
      <p className="mt-2.5 font-heading text-[17px] font-semibold leading-snug tracking-tight text-white">
        Diagnosis confirmed
      </p>
      <p className="mt-1 text-[11.5px] leading-relaxed text-white/40">
        What do you do for this patient now?
      </p>

      <div className="mt-4 flex-1">
        <OptionList
          options={gameCase.treatment}
          selectedId={treatmentId}
          onSelect={onSelect}
          accent={faculty.accent}
        />
      </div>

      <button
        type="button"
        onClick={onConfirm}
        disabled={!treatmentId}
        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-[12.5px] font-semibold transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-40"
        style={{ background: faculty.accent, color: faculty.accentInk }}
      >
        Confirm treatment
      </button>
    </section>
  );
}