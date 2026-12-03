import { createFileRoute } from "@tanstack/react-router";
import ChallengeScreen from "@/components/screens/ChallengeScreen";

export const Route = createFileRoute("/challenge")({
  head: () => ({
    meta: [
      { title: "Daily Challenge — Coach Hospital" },
      {
        name: "description",
        content: "One timed case every day, with a bonus for finishing early.",
      },
    ],
  }),
  component: ChallengeScreen,
});