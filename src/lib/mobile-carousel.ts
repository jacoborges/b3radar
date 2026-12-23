export const CAROUSEL_TAP_MAX_MS = 180;
export const CAROUSEL_TAP_TOLERANCE_PX = 10;

export type CarouselGesture = "tap" | "settle" | "cancel";

/** O movimento inicia imediatamente; arrastos concluídos selecionam ao soltar. */
export function carouselGesture(dragged: boolean, elapsedMs: number, distancePx: number): CarouselGesture {
  if (dragged || distancePx > CAROUSEL_TAP_TOLERANCE_PX) return "settle";
  if (elapsedMs < CAROUSEL_TAP_MAX_MS) return "tap";
  return "cancel";
}

export function wrapCarouselIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

/** Ao soltar, encontra o item mais próximo para centralizar e abrir. */
export function carouselReleaseIndex(current: number, deltaPx: number, spacingPx: number, length: number): number {
  if (length <= 0 || spacingPx <= 0) return current;
  const steps = Math.round(-deltaPx / spacingPx);
  return wrapCarouselIndex(current + steps, length);
}

/** Só um arrasto concluído abre automaticamente; cancelamentos nunca selecionam. */
export function carouselReleaseSelection(kind: CarouselGesture, current: number, deltaPx: number, spacingPx: number, length: number): number | null {
  if (kind !== "settle" || length <= 0 || spacingPx <= 0) return null;
  return carouselReleaseIndex(current, deltaPx, spacingPx, length);
}

/** Distância visual mais curta em um carrossel circular. */
export function carouselRelativeIndex(index: number, current: number, length: number): number {
  if (length <= 0) return 0;
  let relative = index - current;
  if (relative > length / 2) relative -= length;
  if (relative < -length / 2) relative += length;
  return relative;
}
