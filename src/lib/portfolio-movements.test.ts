import { describe, expect, it } from "vitest";
import { portfolioMovements } from "./portfolio-movements";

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
});