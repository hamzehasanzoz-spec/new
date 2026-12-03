import { useCallback, useEffect, useState } from "react";
import { getLeagueBoard } from "@/lib/server-fns";

export function useLeagueBoard() {
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setBoard(await getLeagueBoard());
    } catch {
      setBoard(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { board, loading, reload: load };
}