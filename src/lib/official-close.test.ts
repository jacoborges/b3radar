import { describe, expect, it, vi } from "vitest";
import { resolveOfficialClose, type OfficialClose } from "./official-close";

const quote: OfficialClose = { ticker: "TAEE4", date: "2025-12-23", price: 12.34 };
const resolve = (read: () => Promise<OfficialClose | null>, load: (period: "B3" | "B3_MONTH") => Promise<"complete" | "running">) =>
  resolveOfficialClose(quote.ticker, quote.date, read, load);

describe("fechamento oficial exato", () => {
  it("reutiliza o preço armazenado sem importar", async () => {
    const load = vi.fn();
    expect(await resolve(async () => quote, load)).toEqual(quote);
    expect(load).not.toHaveBeenCalled();
  });
  it("importa automaticamente o diário ausente", async () => {
    const read = vi.fn().mockResolvedValueOnce(null).mockResolvedValue(quote);
    const load = vi.fn().mockResolvedValue("complete");
    expect(await resolve(read, load)).toEqual(quote);
    expect(load.mock.calls).toEqual([["B3"]]);
  });
  it("tenta o mensal quando o diário falha", async () => {
    const read = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValue(quote);
    const load = vi.fn().mockRejectedValueOnce(new Error("404")).mockResolvedValue("complete");
    expect(await resolve(read, load)).toEqual(quote);
    expect(load.mock.calls).toEqual([["B3"], ["B3_MONTH"]]);
  });
  it("tenta o mensal se o diário não contém o ticker", async () => {
    const read = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValue(quote);
    expect(await resolve(read, async () => "complete")).toEqual(quote);
  });
  it("distingue falha da fonte de ausência de cotação", async () => {
    await expect(resolve(async () => null, async () => { throw new Error("Fonte falhou"); }))
      .rejects.toThrow("Não foi possível consultar o fechamento na B3 agora");
  });
  it("informa ausência somente após consulta bem-sucedida", async () => {
    await expect(resolve(async () => null, async () => "complete"))
      .rejects.toThrow("Não foi encontrada cotação de TAEE4 em 2025-12-23");
  });
  it("não trata importação em andamento como concluída", async () => {
    await expect(resolve(async () => null, async () => "running"))
      .rejects.toThrow("em andamento");
  });
  it.each([{ ...quote, date: "2025-12-22" }, { ...quote, ticker: "TAEE11" }, { ...quote, price: 0 }, { ...quote, price: NaN }])
    ("rejeita data, classe ou preço incorretos: %j", async (invalid) => {
      await expect(resolve(async () => invalid, vi.fn())).rejects.toThrow("Fechamento oficial inválido");
    });
  it("não esconde erro da leitura nem inicia importações", async () => {
    const load = vi.fn();
    await expect(resolve(async () => { throw new Error("Leitura falhou"); }, load)).rejects.toThrow("Leitura falhou");
    expect(load).not.toHaveBeenCalled();
  });
});