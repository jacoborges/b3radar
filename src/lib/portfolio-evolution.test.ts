import { describe, expect, it } from "vitest";
import { portfolioLedger } from "./portfolio-ledger";
import { portfolioEvolution } from "./portfolio-evolution";
import type { EventoSocietario } from "./dividend-intelligence";

const lot = { id: "buy", ticker: "TEST3", quantity: 100, price: 10, boughtAt: "2025-12-01" };
const lots = [lot];
const sale = { id: "sale", ticker: "TEST3", quantity: 40, price: 12, soldAt: "2026-02-01" };
const payout = (payment: string | null, tipo: EventoSocietario["tipo"] = "Dividendo"): EventoSocietario => ({ tipo, dataCom: "2026-01-10", dataEx: "2026-01-11", dataPagamento: payment, dataAprovacao: null, valor: 1, ratio: null });
describe("Retorno por venda e evolução mensal", () => {
  it("soma dividendos e JCP da quantidade vendida ao lucro e divide pelo custo das ações vendidas", () => {
    const p = portfolioLedger(lots, [sale], [payout("2026-01-20"), payout("2026-01-21", "JCP")], "2026-11-30");
    expect(p.realizedSales[0]).toMatchObject({ cost: 400, realized: 80, payouts: 80, totalReturn: 160, returnPct: 40 });
  });
  it("rateia dividendos entre vendas parciais sem repetir recebimentos", () => {
    const p = portfolioLedger(lots, [sale, { ...sale, id: "second", quantity: 60, soldAt: "2026-03-01" }], [payout("2026-01-20")], "2026-11-30");
    expect(p.realizedSales.map(s => s.payouts)).toEqual([40, 60]);
    expect(p.realizedSales.reduce((sum, s) => sum + s.payouts, 0)).toBe(100);
  });
  it("não atribui pagamento posterior à venda nem data de pagamento desconhecida", () => {
    const p = portfolioLedger(lots, [sale], [payout("2026-03-01"), payout(null)], "2026-11-30");
    expect(p.realizedSales[0]?.payouts).toBe(0);
    expect(p.dividends.reduce((sum, d) => sum + d.total, 0)).toBe(200);
  });
  it("não transporta dividendos antigos para compras após encerrar a posição", () => {
    const p = portfolioLedger([...lots, { ...lot, id: "new", quantity: 10, price: 20, boughtAt: "2026-04-01" }],
      [{ ...sale, quantity: 100 }, { ...sale, id: "new-sale", quantity: 10, price: 19, soldAt: "2026-05-01" }], [payout("2026-01-20")], "2026-11-30");
    expect(p.realizedSales[1]).toMatchObject({ payouts: 0, totalReturn: -10, returnPct: -5 });
  });
  it("mantém o custo médio e não atribui proventos antigos a novas ações", () => {
    const p = portfolioLedger([...lots, { ...lot, id: "new", quantity: 100, price: 20, boughtAt: "2026-01-25" }],
      [{ ...sale, quantity: 150, price: 16 }], [payout("2026-01-20")], "2026-11-30");
    expect(p.realizedSales[0]).toMatchObject({ cost: 2250, realized: 150, payouts: 100, totalReturn: 250 });
  });
  it("ajusta rateio por quantidade após desdobramento sem multiplicar dinheiro recebido", () => {
    const split = { ...payout(null, "Desdobramento"), dataCom: "2026-01-22", dataEx: "2026-01-22", valor: 0, ratio: "1:2" };
    const p = portfolioLedger(lots, [{ ...sale, quantity: 100 }], [payout("2026-01-20"), split], "2026-11-30");
    expect(p.realizedSales[0]).toMatchObject({ cost: 500, payouts: 50, realized: 700 });
  });
  it("separa aportes e lucro mensal, inclui meses vazios e não conta proventos duas vezes", () => {
    const p = portfolioLedger(lots, [sale], [payout("2026-01-20")], "2026-03-31");
    const rows = portfolioEvolution(lots, [{ ticker: "TEST3", ...p }], "2026-03-31");
    expect(rows.map(r => [r.key, r.contributed, r.realized, r.payouts, r.result])).toEqual([
      ["2025-12", 1000, 0, 0, 0], ["2026-01", 0, 0, 100, 100], ["2026-02", 0, 80, 0, 80], ["2026-03", 0, 0, 0, 0],
    ]);
    expect(rows[3]?.cumulativeResult).toBe(180);
    expect(rows[3]?.cumulativeContributed).toBe(1000);
  });
  it("isola a evolução por ativo e ignora pagamentos futuros", () => {
    const p = portfolioLedger(lots, [sale], [payout("2026-12-01")], "2026-11-30");
    expect(portfolioEvolution(lots, [{ ticker: "TEST3", ...p }], "2026-11-30", "OTHER3")).toEqual([]);
    expect(portfolioEvolution(lots, [{ ticker: "TEST3", ...p }], "2026-11-30", "TEST3").reduce((s, r) => s + r.payouts, 0)).toBe(0);
  });
});