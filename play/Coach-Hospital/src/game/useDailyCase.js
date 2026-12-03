import { useEffect, useState } from "react";
import { getDailyCase } from "@/game/mockData";

/** Resolves today's case on the client so the server and browser never disagree. */
export function useDailyCase() {
  const [dailyCase, setDailyCase] = useState(null);

  useEffect(() => {
    setDailyCase(getDailyCase());
  }, []);

  return dailyCase;
}