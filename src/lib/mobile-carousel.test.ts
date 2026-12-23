import { describe, expect, it } from "vitest";
import {
  CAROUSEL_TAP_MAX_MS,
  carouselGesture,
  carouselRelativeIndex,
  carouselReleaseIndex,
  carouselReleaseSelection,
  wrapCarouselIndex,
} from "./mobile-carousel";

describe("Gestos do carrossel móvel", () => {
  it("um toque curto e parado seleciona a função central", () => {
    expect(carouselGesture(false, CAROUSEL_TAP_MAX_MS - 1, 0)).toBe("tap");
    expect(carouselGesture(false, 80, 10)).toBe("tap");
  });

  it("arrasto é reconhecido sem esperar qualquer atraso", () => {
    expect(carouselGesture(true, 0, 11)).toBe("settle");
    expect(carouselGesture(false, 1, 11)).toBe("settle");
  });

  it("arrastar e retornar ao ponto inicial seleciona a função central ao soltar", () => {
    expect(carouselGesture(true, 80, 0)).toBe("settle");
    expect(carouselReleaseSelection("settle", 3, 0, 112, 8)).toBe(3);
  });

  it("um toque prolongado e parado não abre uma função", () => {
    expect(carouselGesture(false, CAROUSEL_TAP_MAX_MS, 0)).toBe("cancel");
  });
});

describe("Centralização ao soltar", () => {
  it("seleciona automaticamente a função mais próxima depois do arrasto", () => {
    expect(carouselReleaseSelection("settle", 0, -110, 112, 8)).toBe(1);
    expect(carouselReleaseSelection("settle", 0, 110, 112, 8)).toBe(7);
    expect(carouselReleaseSelection("settle", 3, -230, 112, 8)).toBe(5);
  });

  it("não abre automaticamente em gesto cancelado, rolagem vertical ou sem funções", () => {
    expect(carouselReleaseSelection("cancel", 0, -110, 112, 8)).toBeNull();
    expect(carouselReleaseSelection("tap", 0, 0, 112, 8)).toBeNull();
    expect(carouselReleaseSelection("settle", 0, -110, 112, 0)).toBeNull();
  });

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
