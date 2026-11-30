import { useEffect, useState } from "react";
import { normalizeMovementFont, readMovementFont, saveMovementFont } from "@/lib/movement-font";

export function useMovementFont(userId: string) {
  const [preference, setPreference] = useState({ userId: "", level: 0 });
  useEffect(() => {
    let level = 0;
    try { level = readMovementFont(window.localStorage, userId); } catch { /* Storage may be blocked. */ }
    setPreference({ userId, level });
  }, [userId]);
  const level = preference.userId === userId ? preference.level : 0;
  const setLevel = (value: number) => {
    const next = normalizeMovementFont(value);
    setPreference({ userId, level: next });
    try { saveMovementFont(window.localStorage, userId, next); } catch { /* Session preference still works. */ }
  };
  return [level, setLevel] as const;
}