import { describe, expect, it } from "vitest";
import { monthlyPortfolioMovements, portfolioMovements, portfolioMovementReport, movementCashResult } from "./portfolio-movements";

describe("Movimentação da carteira", () => {
  it("calcula vendas menos aportes mais dividendos e JCP sem contar dividendos duas vezes", () => {
    const report = portfolioMovementReport([{ ticker: "TAEE4", boughtAt: "2026-01-01", quantity: 100, price: 10 }],
      [{ ticker: "TAEE4", soldAt: "2026-01-20", quantity: 100, price: 12 }],
      [{ ticker: "TAEE4", tipo: "Dividendo", dataPagamento: "2026-01-25", total: 30 }, { ticker: "TAEE4", tipo: "JCP", dataPagamento: "2026-01-26", total: 20 }], "2026-11-30");
    expect(report.profit).toBe(250);
    expect(report.profitPct).toBe(25);
    expect(report.months[0]?.profit).toBe(250);
  });
  it("apresenta prejuízo e percentual negativo sobre o total aportado", () => {
    expect(movementCashResult(1000, 800, 50)).toEqual({ profit: -150, profitPct: -15 });
  });
  it("não divide por zero nos meses sem aportes", () => {
    expect(movementCashResult(0, 500, 20)).toEqual({ profit: 520, profitPct: null });
  });
  it("exclui proventos futuros e sem pagamento confirmado", () => {
    const report = portfolioMovementReport([], [], [
      { ticker: "TAEE4", tipo: "Dividendo", dataPagamento: "2026-12-01", total: 100 },
      { ticker: "TAEE4", tipo: "JCP", dataPagamento: null, total: 50 },
    ], "2026-11-30");
    expect(report.totalPayouts).toBe(0);
    expect(report.months).toEqual([]);
  });
  it("preserva recebimentos após encerrar posição no mês do pagamento", () => {
    const report = portfolioMovementReport([{ ticker: "TAEE4", boughtAt: "2026-01-01", quantity: 1, price: 10 }],
      [{ ticker: "TAEE4", soldAt: "2026-02-01", quantity: 1, price: 12 }],
      [{ ticker: "TAEE4", tipo: "Dividendo", dataPagamento: "2026-03-05", total: 2 }], "2026-11-30");
    expect(report.months.map(m => [m.key, m.totalContributed, m.totalSold, m.totalPayouts])).toEqual([
      ["2026-01", 10, 0, 0], ["2026-02", 0, 12, 0], ["2026-03", 0, 0, 2],
    ]);
    expect(report.profit).toBe(4);
    expect(report.profitPct).toBe(40);
  });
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