import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { DAILY_SESSION_LIMIT, sessionsUsedToday } from "@/lib/dailyLimit";
import { todayLocal } from "@/lib/league";

const StudentContext = createContext(null);

export function StudentProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [profiles, files, sessions] = await Promise.all([
      base44.entities.StudentProfile.list({ sort: "-created_date", limit: 1 }),
      base44.entities.StudyMaterial.list({ sort: "-created_date", limit: 50 }),
      base44.entities.GameResult.list({ sort: "-created_date", limit: 40 }),
    ]);
    setProfile(profiles.items?.[0] ?? null);
    setMaterials(files.items ?? []);
    setResults(sessions.items ?? []);
  }, []);

  useEffect(() => {
    refresh().finally(() => setIsLoading(false));
  }, [refresh]);

  const value = useMemo(() => {
    const today = todayLocal();
    const sessionsUsed = sessionsUsedToday(results);
    return {
      profile,
      materials,
      results,
      isLoading,
      refresh,
      readyCount: materials.filter((item) => item.status === "ready").length,
      processingCount: materials.filter((item) => item.status === "processing").length,
      simulationDoneToday: results.some((item) => item.kind === "simulation" && item.played_on === today),
      sessionsUsed,
      sessionsRemaining: Math.max(0, DAILY_SESSION_LIMIT - sessionsUsed),
      dailyLocked: sessionsUsed >= DAILY_SESSION_LIMIT,
    };
  }, [profile, materials, results, isLoading, refresh]);

  return <StudentContext.Provider value={value}>{children}</StudentContext.Provider>;
}

export function useStudent() {
  const context = useContext(StudentContext);
  if (!context) throw new Error("useStudent must be used inside StudentProvider");
  return context;
}