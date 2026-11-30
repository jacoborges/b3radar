export const MOVEMENT_FONT_LEVELS = [
  { percent: 100, className: "" },
  { percent: 117, className: "[&_.text-xs]:text-sm [&_.text-sm]:text-base" },
  { percent: 133, className: "[&_.text-xs]:text-base [&_.text-sm]:text-lg" },
  { percent: 150, className: "[&_.text-xs]:text-lg [&_.text-sm]:text-xl" },
  { percent: 167, className: "[&_.text-xs]:text-xl [&_.text-sm]:text-[22px]" },
] as const;

export function normalizeMovementFont(value: unknown): number {
  const number = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return typeof number === "number" && Number.isInteger(number) && number >= 0 && number < MOVEMENT_FONT_LEVELS.length ? number : 0;
}

export const movementFontKey = (userId: string) => `b3radar:movement-font:${userId}`;

export function readMovementFont(storage: Pick<Storage, "getItem">, userId: string) {
  try { return normalizeMovementFont(storage.getItem(movementFontKey(userId))); } catch { return 0; }
}

export function saveMovementFont(storage: Pick<Storage, "setItem">, userId: string, level: number) {
  try { storage.setItem(movementFontKey(userId), String(normalizeMovementFont(level))); } catch { /* Keep the choice in this session if storage is unavailable. */ }
}