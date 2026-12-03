const ITEMS = [
  { key: "bp", label: "Blood pressure", unit: "mmHg" },
  { key: "hr", label: "Heart rate", unit: "bpm" },
  { key: "temp", label: "Temperature", unit: "°C" },
  { key: "spo2", label: "SpO₂", unit: "%" },
  { key: "rr", label: "Resp. rate", unit: "/min" },
];

export default function VitalsGrid({ vitals, accent }) {
  return (
    <dl className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
      {ITEMS.map((item) => (
        <div
          key={item.key}
          className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5"
        >
          <dt className="text-[9.5px] uppercase tracking-[0.12em] text-white/35">{item.label}</dt>
          <dd
            className="num mt-1 font-heading text-[15px] font-semibold leading-none"
            style={{ color: item.key === "hr" ? accent : "white" }}
          >
            {vitals[item.key]}
            <span className="ms-1 text-[9.5px] font-normal text-white/35">{item.unit}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}