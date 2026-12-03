import { Check, Eye, Siren } from "lucide-react";

const ICONS = { resuscitation: Siren, observation: Eye, discharge: Check };

export default function DropZone({ zone, active, innerRef }) {
  const Icon = ICONS[zone.id] ?? Check;

  return (
    <div
      ref={innerRef}
      data-zone={zone.id}
      className="flex min-h-[112px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-2 py-4 text-center transition-all duration-200"
      style={{
        borderColor: active ? zone.color : `${zone.color}55`,
        background: active ? `${zone.color}26` : `${zone.color}0D`,
        boxShadow: active
          ? `0 0 38px ${zone.glow}, inset 0 0 28px ${zone.glow}`
          : `0 0 18px ${zone.color}1F`,
        transform: active ? "scale(1.02)" : "none",
      }}
    >
      <span
        className="grid h-8 w-8 place-items-center rounded-full"
        style={{ background: `${zone.color}22`, color: zone.color }}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="text-[12px] font-semibold text-white/90">{zone.label}</span>
      <span className="text-[9.5px] leading-tight text-white/35">{zone.hint}</span>
    </div>
  );
}