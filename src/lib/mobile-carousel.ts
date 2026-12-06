export const CAROUSEL_HOLD_MS = 180;
export const CAROUSEL_TAP_TOLERANCE_PX = 10;

export type CarouselGesture = "tap" | "settle" | "cancel";

/** Distingue seleção rápida, pressão para arrastar e gesto cancelado por movimento. */
export function carouselGesture(held: boolean, elapsedMs: number, distancePx: number): CarouselGesture {
  if (held) return "settle";
  if (elapsedMs < CAROUSEL_HOLD_MS && distancePx <= CAROUSEL_TAP_TOLERANCE_PX) return "tap";
  return "cancel";
}

export function wrapCarouselIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

/** Ao soltar, centraliza o item mais próximo sem disparar sua função. */
export function carouselReleaseIndex(current: number, deltaPx: number, spacingPx: number, length: number): number {
  if (length <= 0 || spacingPx <= 0) return current;
  const steps = Math.round(-deltaPx / spacingPx);
  return wrapCarouselIndex(current + steps, length);
}

/** Distância visual mais curta em um carrossel circular. */
export function carouselRelativeIndex(index: number, current: number, length: number): number {
  if (length <= 0) return 0;
  let relative = index - current;
  if (relative > length / 2) relative -= length;
  if (relative < -length / 2) relative += length;
  return relative;
}
