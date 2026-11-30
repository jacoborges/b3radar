import { describe, expect, it } from "vitest";
import { monthlyPortfolioMovements, portfolioMovements } from "./portfolio-movements";

describe("Movimentação da carteira", () => {
  const lots = [
    { ticker: "TAEE4", boughtAt: "2026-02-10", quantity: 10, price: 13 },
    { ticker: "TAEE4", boughtAt: "2025-12-01", quantity: 100, price: 12.5 },
  ];
  const sales = [{ ticker: "TAEE4", soldAt: "2026-01-10", quantity: 100, price: 15 }];

  it("organiza todos os aportes e vendas por data, incluindo anos anteriores", () => {
    expect(portfolioMovements(lots, sales).events.map(event => [event.date, event.kind, event.amount])).toEqual([
      ["2025-12-01", "purchase", 1250],
      ["2026-01-10", "sale", 1500],
      ["2026-02-10", "purchase", 130],
    ]);
  });
  it("exibe o total aportado bruto sem descontar vendas ou apagar compras encerradas", () => {
    expect(portfolioMovements(lots, sales).totalContributed).toBe(1380);
  });
  it("exibe o total vendido bruto, não apenas lucro", () => {
    expect(portfolioMovements(lots, sales).totalSold).toBe(1500);
  });
  it("mantém cada operação na mesma data e não modifica os registros", () => {
    const sameDay = [{ ticker: "TAEE4", soldAt: "2026-02-10", quantity: 5, price: 14 }];
    const original = structuredClone(lots);
    const result = portfolioMovements(lots, sameDay);
    expect(result.events.filter(event => event.date === "2026-02-10").map(event => event.kind)).toEqual(["purchase", "sale"]);
    expect(lots).toEqual(original);
  });
  it("retorna totais zerados para uma carteira vazia", () => {
    expect(portfolioMovements([], [])).toEqual({ events: [], totalContributed: 0, totalSold: 0 });
  });
  it("totaliza aportes e vendas separadamente por mês/ano", () => {
    const result = monthlyPortfolioMovements([
      ...lots,
      { ticker: "BBAS3", boughtAt: "2026-02-03", quantity: 20, price: 25 },
      { ticker: "BBAS3", boughtAt: "2025-02-03", quantity: 10, price: 20 },
    ], [...sales, { ticker: "TAEE4", soldAt: "2026-02-20", quantity: 5, price: 14 }]);
    expect(result.months.map(month => [month.key, month.totalContributed, month.totalSold])).toEqual([
      ["2025-02", 200, 0], ["2025-12", 1250, 0], ["2026-01", 0, 1500], ["2026-02", 630, 70],
    ]);
  });
  it("mantém as compras e vendas dentro do mês em ordem cronológica", () => {
    const result = monthlyPortfolioMovements([
      { ticker: "TAEE4", boughtAt: "2026-02-20", quantity: 10, price: 13 },
      { ticker: "TAEE4", boughtAt: "2026-02-01", quantity: 10, price: 12 },
    ], [{ ticker: "TAEE4", soldAt: "2026-02-10", quantity: 5, price: 14 }]);
    expect(result.months[0]?.events.map(event => [event.date, event.kind])).toEqual([
      ["2026-02-01", "purchase"], ["2026-02-10", "sale"], ["2026-02-20", "purchase"],
    ]);
  });
});