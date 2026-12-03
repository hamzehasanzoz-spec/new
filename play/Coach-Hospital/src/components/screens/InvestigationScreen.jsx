import { useState } from "react";
import { useGame } from "@/game/GameContext";
import { casesForFaculty } from "@/game/mockData";
import CaseBriefCard from "@/components/game/CaseBriefCard";
import InvestigationRoom from "@/components/investigation/InvestigationRoom";

export default function InvestigationScreen() {
  const { faculty } = useGame();
  const [activeCaseId, setActiveCaseId] = useState(null);

  const list = casesForFaculty(faculty.id);
  const activeCase = list.find((item) => item.id === activeCaseId) ?? null;

  if (activeCase) {
    return (
      <InvestigationRoom
        key={activeCase.id}
        gameCase={activeCase}
        onExit={() => setActiveCaseId(null)}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Investigation room</p>
        <h1 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-white sm:text-[1.75rem]">
          Take a case
        </h1>
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-white/50">
          Five time points. Four lines of investigation. Choose what you order carefully — some
          findings decide the case, others only burn an hour.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((caseItem) => (
          <CaseBriefCard
            key={caseItem.id}
            caseItem={caseItem}
            onStart={(id) => setActiveCaseId(id)}
          />
        ))}
      </div>

      <p className="text-[11.5px] text-white/30">
        Showing the {faculty.label} track. Switch faculty in the top bar to open another case.
      </p>
    </div>
  );
}