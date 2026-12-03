export default function StatCard({ icon: Icon, label, value, hint, accent }) {
  return (
    <div className="panel-soft flex flex-col justify-between gap-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10.5px] uppercase tracking-[0.16em] text-white/35">{label}</p>
        <span
          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg"
          style={{ background: `${accent}1F`, color: accent }}
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>
      <div>
        <p className="num font-heading text-2xl font-semibold leading-none tracking-tight text-white">
          {value}
        </p>
        {hint && <p className="mt-1.5 text-[11px] text-white/35">{hint}</p>}
      </div>
    </div>
  );
}