import { describe, expect, it } from "vitest";
import { simularTicker, proventosPorAno, somarPosicoes } from "./sim-portfolio";
import type { EventoSocietario } from "./dividend-intelligence";

const lot = { id: "1", ticker: "TAEE4", boughtAt: "2025-12-15", quantity: 100, price: 13 };
const event = (dataCom: string, dataPagamento: string | null, valor = 1): EventoSocietario => ({
  tipo: "Dividendo", dataCom, dataPagamento, valor, ratio: null, dataEx: null, dataAprovacao: null,
});

describe("Proventos do simulador", () => {
  it("recalcula com o histórico completo atualizado do ativo", () => {
    const old = simularTicker("TAEE4", [lot], [], 14, "2026-12-23");
    const updated = simularTicker("TAEE4", [lot], [event("2026-04-29", "2026-05-27", 0.1535)], 14, "2026-12-23");
    expect(old.proventos).toBe(0);
    expect(updated.proventos).toBeCloseTo(15.35);
    expect(updated.retornoTotal).toBeCloseTo(115.35);
  });
  it("separa pagamento futuro sem incluí-lo no retorno nem no resumo anual", () => {
    const pos = simularTicker("TAEE4", [lot], [event("2026-11-16", "2027-01-27", 0.352)], 14, "2026-12-23");
    expect(pos.proventos).toBe(0);
    expect(pos.proventosAReceber).toBeCloseTo(35.2);
    expect(pos.eventos[0]?.status).toBe("A receber");
    expect(somarPosicoes([pos]).retornoTotal).toBe(100);
    expect(proventosPorAno([pos])).toEqual([]);
  });
  it("não inventa recebimento quando a fonte não informa pagamento", () => {
    const pos = simularTicker("TAEE4", [lot], [event("2026-05-11", null)], 14, "2026-12-23");
    expect(pos.proventos).toBe(0);
    expect(pos.proventosSemData).toBe(100);
    expect(pos.eventos[0]?.status).toBe("Pagamento não informado");
  });
  it("mantém a regra de compra anterior à Data Com e exclui direitos anteriores à compra", () => {
    const pos = simularTicker("TAEE4", [{ ...lot, boughtAt: "2026-12-23" }], [event("2026-11-16", "2027-01-27"), event("2026-12-23", "2026-12-23")], 14, "2026-12-23");
    expect(pos.eventos).toEqual([]);
    expect(pos.proventos).toBe(0);
  });
  it("reconhece o pagamento no próprio dia e usa seu ano", () => {
    const pos = simularTicker("TAEE4", [lot], [event("2026-11-16", "2027-01-27")], 14, "2027-01-27");
    expect(pos.proventos).toBe(100);
    expect(pos.proventosAReceber).toBe(0);
    expect(proventosPorAno([pos])).toEqual([{ ano: 2027, proventos: 100 }]);
  });
  it("preserva parcelas de mesmo valor com pagamentos diferentes", () => {
    const pos = simularTicker("TAEE4", [lot, { ...lot, id: "2", quantity: 50 }], [event("2026-04-29", "2026-05-27"), event("2026-04-29", "2026-06-27")], 14, "2026-12-23");
    expect(pos.eventos).toHaveLength(2);
    expect(pos.eventos.map(e => e.quantidade)).toEqual([150, 150]);
    expect(pos.proventos).toBe(300);
  });
});