import { describe, expect, it } from "vitest";
import {
  CAROUSEL_HOLD_MS,
  carouselGesture,
  carouselRelativeIndex,
  carouselReleaseIndex,
  wrapCarouselIndex,
} from "./mobile-carousel";

describe("Gestos do carrossel móvel", () => {
  it("um toque curto e parado seleciona a função central", () => {
    expect(carouselGesture(false, CAROUSEL_HOLD_MS - 1, 0)).toBe("tap");
    expect(carouselGesture(false, 80, 10)).toBe("tap");
  });

  it("pressão de 180 ms habilita o arrasto em vez da seleção", () => {
    expect(carouselGesture(true, CAROUSEL_HOLD_MS, 0)).toBe("settle");
    expect(carouselGesture(false, CAROUSEL_HOLD_MS, 0)).toBe("cancel");
  });

  it("movimento antes da pressão cancela o toque sem abrir uma função", () => {
    expect(carouselGesture(false, 80, 11)).toBe("cancel");
  });
});

describe("Centralização ao soltar", () => {
  it("para no item mais próximo e não ultrapassa as extremidades porque o carrossel é circular", () => {
    expect(carouselReleaseIndex(0, -110, 112, 8)).toBe(1);
    expect(carouselReleaseIndex(0, 110, 112, 8)).toBe(7);
    expect(carouselReleaseIndex(3, -45, 112, 8)).toBe(3);
    expect(carouselReleaseIndex(3, -230, 112, 8)).toBe(5);
  });

  it("calcula a posição visual mais curta dos itens circulares", () => {
    expect(wrapCarouselIndex(-1, 8)).toBe(7);
    expect(carouselRelativeIndex(7, 0, 8)).toBe(-1);
    expect(carouselRelativeIndex(0, 7, 8)).toBe(1);
  });
});
