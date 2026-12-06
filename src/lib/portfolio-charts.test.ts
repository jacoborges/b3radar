import { describe, expect, it } from "vitest";
import { CHARTS_PER_PAGE, chartPages, chartLoadDelay, chartPageSize, portfolioTickerAtOffset } from "./portfolio-charts";

describe("Gráficos no smartphone", () => {
  it("limita o celular a um gráfico e mantém dois nas telas maiores", () => {
    expect(chartPageSize(true)).toBe(1);
    expect(chartPageSize(false)).toBe(2);
    expect(chartPages(["PETR4", "VALE3", "ITUB4"], chartPageSize(true))).toEqual([["PETR4"], ["VALE3"], ["ITUB4"]]);
  });

  it("avança e volta na ordem da carteira sem sair das extremidades", () => {
    const tickers = ["PETR4", "VALE3", "ITUB4"];
    expect(portfolioTickerAtOffset(tickers, "PETR4", 1)).toBe("VALE3");
    expect(portfolioTickerAtOffset(tickers, "VALE3", -1)).toBe("PETR4");
    expect(portfolioTickerAtOffset(tickers, "PETR4", -1)).toBeNull();
    expect(portfolioTickerAtOffset(tickers, "ITUB4", 1)).toBeNull();
  });

  it("não navega quando o ativo aberto não pertence à carteira", () => {
    expect(portfolioTickerAtOffset(["PETR4", "VALE3"], "BBAS3", 1)).toBeNull();
  });
});

describe("Carregamento dos gráficos", () => {
  it("inicia os gráficos em tempo real um após o outro a cada 0,5 segundo", () => {
    expect([0, 1, 2, 3].map(index => chartLoadDelay(index, true))).toEqual([0, 500, 1000, 1500]);
  });

  it("mantém o TradingView sem atraso", () => {
    expect([0, 1, 2].map(index => chartLoadDelay(index, false))).toEqual([0, 0, 0]);
  });
});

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
