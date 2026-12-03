import { createFileRoute } from "@tanstack/react-router";
import InvestigationScreen from "@/components/screens/InvestigationScreen";

export const Route = createFileRoute("/investigation")({
  head: () => ({
    meta: [
      { title: "Investigation Room — Coach Hospital" },
      {
        name: "description",
        content: "Take a history, order the workup, diagnose and treat a full clinical case.",
      },
    ],
  }),
  component: InvestigationScreen,
});