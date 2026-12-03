import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { FACULTIES, getCase, getFaculty } from "@/game/mockData";

const GameContext = createContext(null);

const SCORE_KEY = "coach-hospital:score";
const FACULTY_KEY = "coach-hospital:faculty";

const emptyGame = {
  mode: "idle",
  caseId: null,
  phase: "investigate",
  askedQuestions: [],
  orderedTests: [],
  diagnosisId: null,
  treatmentId: null,
  result: null,
  startedAt: null,
};

export function GameProvider({ children }) {
  const [activeFaculty, setActiveFacultyState] = useState("med");
  const [userScore, setUserScore] = useState(0);
  const [currentGameState, setCurrentGameState] = useState(emptyGame);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const storedScore = Number(window.localStorage.getItem(SCORE_KEY));
      if (Number.isFinite(storedScore) && storedScore > 0) setUserScore(storedScore);
      const storedFaculty = window.localStorage.getItem(FACULTY_KEY);
      if (storedFaculty && FACULTIES.some((f) => f.id === storedFaculty)) {
        setActiveFacultyState(storedFaculty);
      }
    } catch {
      /* storage unavailable — play without persistence */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(SCORE_KEY, String(userScore));
    } catch {
      /* ignore */
    }
  }, [userScore, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(FACULTY_KEY, activeFaculty);
    } catch {
      /* ignore */
    }
  }, [activeFaculty, hydrated]);

  useEffect(() => {
    const id = window.setInterval(() => setSessionSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const addScore = useCallback((points) => {
    setUserScore((s) => Math.max(0, s + Math.round(points)));
  }, []);

  const setActiveFaculty = useCallback((facultyId) => {
    setActiveFacultyState(facultyId);
    setCurrentGameState(emptyGame);
  }, []);

  const startCase = useCallback((caseId, mode = "investigation") => {
    setCurrentGameState({ ...emptyGame, mode, caseId, startedAt: Date.now() });
  }, []);

  const askQuestion = useCallback((questionId) => {
    setCurrentGameState((g) =>
      g.askedQuestions.includes(questionId)
        ? g
        : { ...g, askedQuestions: [...g.askedQuestions, questionId] }
    );
  }, []);

  const orderTest = useCallback((testId) => {
    setCurrentGameState((g) =>
      g.orderedTests.includes(testId) ? g : { ...g, orderedTests: [...g.orderedTests, testId] }
    );
  }, []);

  const setDiagnosis = useCallback((diagnosisId) => {
    setCurrentGameState((g) => ({ ...g, diagnosisId }));
  }, []);

  const setTreatment = useCallback((treatmentId) => {
    setCurrentGameState((g) => ({ ...g, treatmentId }));
  }, []);

  const goToPhase = useCallback((phase) => {
    setCurrentGameState((g) => ({ ...g, phase }));
  }, []);

  const finishCase = useCallback(
    (timeBonus = 0) => {
      const gameCase = getCase(currentGameState.caseId);
      if (!gameCase) return null;

      const diagnosisCorrect = Boolean(
        gameCase.diagnoses.find((d) => d.id === currentGameState.diagnosisId)?.isCorrect
      );
      const treatmentCorrect = Boolean(
        gameCase.treatment.find((t) => t.id === currentGameState.treatmentId)?.isCorrect
      );

      const efficiencyPoints = diagnosisCorrect
        ? Math.max(0, 30 - currentGameState.orderedTests.length * 4)
        : 0;
      const diagnosisPoints = diagnosisCorrect ? 40 : 0;
      const treatmentPoints = treatmentCorrect ? 30 : 0;
      const bonus = Math.max(0, Math.round(timeBonus));
      const total = diagnosisPoints + treatmentPoints + efficiencyPoints + bonus;

      const result = {
        diagnosisCorrect,
        treatmentCorrect,
        diagnosisPoints,
        treatmentPoints,
        efficiencyPoints,
        timeBonus: bonus,
        total,
        testsOrdered: currentGameState.orderedTests.length,
      };

      setCurrentGameState((g) => ({ ...g, phase: "debrief", result }));
      if (total > 0) setUserScore((s) => s + total);
      return result;
    },
    [currentGameState]
  );

  const resetGame = useCallback(() => setCurrentGameState(emptyGame), []);

  const value = useMemo(
    () => ({
      activeFaculty,
      faculty: getFaculty(activeFaculty),
      setActiveFaculty,
      userScore,
      addScore,
      sessionSeconds,
      currentGameState,
      startCase,
      askQuestion,
      orderTest,
      setDiagnosis,
      setTreatment,
      goToPhase,
      finishCase,
      resetGame,
    }),
    [
      activeFaculty,
      setActiveFaculty,
      userScore,
      addScore,
      sessionSeconds,
      currentGameState,
      startCase,
      askQuestion,
      orderTest,
      setDiagnosis,
      setTreatment,
      goToPhase,
      finishCase,
      resetGame,
    ]
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used inside GameProvider");
  return ctx;
}