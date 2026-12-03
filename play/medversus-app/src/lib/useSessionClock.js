import { useRef } from "react";

// Returns a getter for the whole seconds elapsed since the session screen mounted.
export function useSessionClock() {
  const startedAt = useRef(Date.now());
  return () => Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
}