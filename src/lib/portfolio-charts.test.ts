import { describe, expect, it } from "vitest";
import { CHARTS_PER_PAGE, chartPages } from "./portfolio-charts";

describe("Páginas da janela de gráficos da carteira", () => {
  it("mostra dois ativos por página", () => {
    expect(CHARTS_PER_PAGE).toBe(2);
    expect(chartPages(["PETR4", "VALE3", "ITUB4", "BRSR6"])).toEqual([
      ["PETR4", "VALE3"],
      ["ITUB4", "BRSR6"],
    ]);
  });

  it("mantém a última página com o ativo restante", () => {
    const pages = chartPages(["PETR4", "VALE3", "ITUB4"]);
    expect(pages).toHaveLength(2);
    expect(pages[1]).toEqual(["ITUB4"]);
  });

  it("não cria página vazia quando a carteira está vazia", () => {
    expect(chartPages([])).toEqual([]);
  });

  it("volta para dois por página se o tamanho informado for inválido", () => {
    expect(chartPages(["A", "B", "C", "D"], 0)).toHaveLength(2);
    expect(chartPages(["A", "B", "C", "D"], Number.NaN)).toHaveLength(2);
  });
});
