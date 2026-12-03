import { createFileRoute } from "@tanstack/react-router";
import DashboardScreen from "@/components/screens/DashboardScreen";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Coach Hospital — Medical Simulation Hub" },
      {
        name: "description",
        content:
          "Practise clinical cases from triage to debrief across Medicine, Dentistry and Pharmacy tracks.",
      },
    ],
  }),
  component: DashboardScreen,
});