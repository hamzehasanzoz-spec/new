import { createFileRoute } from "@tanstack/react-router";
import TriageScreen from "@/components/screens/TriageScreen";

export const Route = createFileRoute("/triage")({
  head: () => ({
    meta: [
      { title: "ER Triage — Coach Hospital" },
      {
        name: "description",
        content: "Sort arriving patients by acuity and earn points for every correct triage call.",
      },
    ],
  }),
  component: TriageScreen,
});