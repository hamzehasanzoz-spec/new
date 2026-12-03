import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

export function useMaterialQuestions() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const page = await base44.entities.GeneratedQuestion.list({ sort: "-created_date", limit: 100 });
    setQuestions(page.items ?? []);
  }, []);

  useEffect(() => {
    reload().finally(() => setLoading(false));
  }, [reload]);

  return { questions, loading, reload };
}