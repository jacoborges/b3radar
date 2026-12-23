import { describe, expect, it } from "vitest";
import { MOBILE_FUNCTIONS, mobileFunctionIndex } from "./mobile-navigation";

describe("Navegação móvel permanente", () => {
  it("centraliza a função correspondente à página atual", () => {
    for (const [index, item] of MOBILE_FUNCTIONS.entries()) {
      expect(mobileFunctionIndex(item.path)).toBe(index);
    }
    expect(MOBILE_FUNCTIONS[mobileFunctionIndex("/carteira")]?.label).toBe("Carteira");
  });
  it("mantém Ativos disponível para voltar à lista e Ajustes para trocar de função", () => {
    expect(MOBILE_FUNCTIONS[0]?.path).toBe("/");
    expect(MOBILE_FUNCTIONS[mobileFunctionIndex("/configuracoes")]?.label).toBe("Ajustes");
    expect(mobileFunctionIndex("/usuarios")).toBe(0);
  });
});