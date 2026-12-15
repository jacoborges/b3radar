import { describe, it, expect, vi, afterEach } from "vitest";
import {
  csvCells,
  parseCotahist,
  parseCvmRow,
  financialPeriods,
  annualPriceSummary,
  completedTradingDates,
  type OfficialAccount,
} from "./public-market";
import { zipLines, publicMode } from "./public-market.server";
import { zipSync, strToU8 } from "fflate";
describe("official public market data", () => {
  it("preserves ON PN UNIT instruments and parses unadjusted fixed-width prices", () => {
    for (const ticker of ["TAEE3", "TAEE4", "TAEE11"]) {
      const chars = Array(245).fill(" ");
      const put = (offset: number, text: string) => {
        [...text].forEach((c, i) => (chars[offset + i] = c));
      };
      put(0, "01");
      put(2, "20241213");
      put(12, ticker.padEnd(12));
      put(24, "010");
      put(108, "0000000003456");
      put(170, "000000000000123456");
      const row = parseCotahist(chars.join(""), "official");
      expect(row?.ticker).toBe(ticker);
      expect(row?.close).toBe(34.56);
      expect(row?.date).toBe("2024-12-13");
      expect(row?.volume).toBe(1234.56);
      put(24, "020");
      expect(parseCotahist(chars.join(""), "official")).toBeNull();
    }
  });
  it("reads quoted CSV and issuer, currency, period and monetary scale exactly", () => {
    expect(csvCells('a;"b;c";"d""e"')).toEqual(["a", "b;c", 'd"e']);
    const h = [
      "CNPJ_CIA",
      "ORDEM_EXERC",
      "MOEDA",
      "ESCALA_MOEDA",
      "VL_CONTA",
      "DT_REFER",
      "DT_FIM_EXERC",
      "DT_INI_EXERC",
      "CD_CONTA",
      "DS_CONTA",
      "VERSAO",
    ];
    const line =
      "07.859.971/0001-30;ÚLTIMO;REAL;MIL;10,5;2024-12-31;2024-12-31;2024-01-01;3.01;Receita;2";
    expect(parseCvmRow(h, line, "07859971000130", "DFP", "DRE", "official")?.value).toBe(10500);
    expect(parseCvmRow(h, line, "00000000000000", "DFP", "DRE", "official")).toBeNull();
    expect(
      parseCvmRow(h, line.replace("REAL", "DOLAR"), "07859971000130", "DFP", "DRE", "official"),
    ).toBeNull();
    expect(
      parseCvmRow(
        h,
        line.replace("ÚLTIMO", "PENÚLTIMO"),
        "07859971000130",
        "DFP",
        "DRE",
        "official",
      ),
    ).toBeNull();
  });
  const account = (
    statement: string,
    code: string,
    value: number,
    version = 1,
    report = "DFP",
  ): OfficialAccount => ({
    cnpj: "1",
    period_end: "2024-12-31",
    period_start: "2024-01-01",
    report,
    statement,
    account: code,
    description: code,
    value,
    version,
    source_url: "official",
  });
  it("uses latest restatement rather than summing versions and keeps missing fields null", () => {
    const rows = [
      account("DRE", "3.01", 1000),
      account("DRE", "3.01", 2000, 2),
      account("DRE", "3.11", 200, 2),
      account("BPP", "2.03", 1000, 2),
    ];
    const p = financialPeriods(rows)[0]!;
    expect(p.receita).toBe(2000);
    expect(p.margemLiquida).toBe(10);
    expect(p.roe).toBe(20);
    expect(p.divida).toBeNull();
  });
  it("does not annualize or mislabel cumulative ITR as a quarter", () => {
    const p = financialPeriods([
      account("DRE", "3.01", 1000, 1, "ITR"),
      account("DRE", "3.11", 200, 1, "ITR"),
      account("BPP", "2.03", 1000, 1, "ITR"),
    ])[0]!;
    expect(p.report).toBe("ITR");
    expect(p.start).toBe("2024-01-01");
    expect(p.lucro).toBe(200);
    expect(p.roe).toBeNull();
  });
  it("prefers cumulative ITR over a simultaneous standalone quarter", () => {
    const cumulative = account("DRE", "3.11", 200, 1, "ITR");
    const quarter = { ...cumulative, period_start: "2024-10-01", value: 50 };
    expect(financialPeriods([quarter, cumulative])[0]?.lucro).toBe(200);
    expect(financialPeriods([quarter, cumulative])[0]?.start).toBe("2024-01-01");
  });
  it("uses explicit CVM cash-flow accounts without inventing unavailable inputs", () => {
    const rows = [
      {
        ...account("DFC_MI", "6.02.04", -44285000),
        description: "Adições no imobilizado e intangível",
      },
      { ...account("DFC_MI", "6.01.01.03", 24720000), description: "Depreciação e Amortização" },
      { ...account("DRE", "3.06.02", -1103959000), description: "Despesas Financeiras" },
    ];
    const p = financialPeriods([...rows, rows[0]!])[0]!;
    expect(p.capex).toBe(44285000);
    expect(p.depreciacao).toBe(24720000);
    expect(p.despesaFinanceira).toBe(1103959000);
    expect(financialPeriods([account("DRE", "3.01", 1)])[0]?.capex).toBeNull();
  });
  it("summarizes actual imported prices only", () => {
    expect(
      annualPriceSummary([
        { date: "2024-12-13", close: 12 },
        { date: "2024-01-02", close: 10 },
      ]),
    ).toEqual([
      {
        year: 2024,
        precoInicio: 10,
        precoFim: 12,
        precoMedio: 11,
        valorizacao: expect.closeTo(20),
      },
    ]);
    expect(annualPriceSummary([])).toEqual([]);
  });
  it("waits for the completed session and skips weekend days", () => {
    expect(completedTradingDates(new Date("2026-12-14T15:00:00Z"))).toEqual([
      "2026-12-11",
      "2026-12-10",
      "2026-12-09",
    ]);
    expect(completedTradingDates(new Date("2026-12-14T23:00:00Z"))[0]).toBe("2026-12-14");
  });
  it("keeps public mode enabled when no settings exist and fails closed on setting errors", async () => {
    const client = (result: unknown) => ({
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => result }) }) }),
    });
    expect(await publicMode(client({ data: null, error: null }) as never, "u")).toBe(true);
    expect(
      await publicMode(client({ data: { public_data_enabled: false }, error: null }) as never, "u"),
    ).toBe(false);
    await expect(
      publicMode(client({ error: { message: "failed" } }) as never, "u"),
    ).rejects.toThrow("preferência");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
  it("streams selected zip members and ignores unrelated files", async () => {
    const bytes = zipSync({
      "records.txt": strToU8("first\nsecond\n"),
      "other.csv": strToU8("ignored"),
    });
    vi.stubGlobal(
      "fetch",
      async () =>
        new Response(
          new ReadableStream({
            start(c) {
              for (let i = 0; i < bytes.length; i += 17) c.enqueue(bytes.slice(i, i + 17));
              c.close();
            },
          }),
        ),
    );
    const lines: string[] = [];
    await zipLines(
      "https://official",
      (n) => n === "records.txt",
      (_n, l) => lines.push(l),
    );
    expect(lines).toEqual(["first", "second"]);
  });
  it("fails closed when archive exceeds compressed byte cap", async () => {
    vi.stubGlobal(
      "fetch",
      async () => new Response(new Uint8Array(100), { headers: { "content-length": "100" } }),
    );
    await expect(
      zipLines(
        "https://official",
        () => true,
        () => {},
        50,
      ),
    ).rejects.toThrow("limite seguro");
  });
  it("terminates a stalled response instead of leaving import running forever", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", async () => new Response(new ReadableStream({ start() {} })));
    const check = expect(
      zipLines(
        "https://official",
        () => true,
        () => {},
        8_000_000,
      ),
    ).rejects.toThrow("prazo seguro");
    await vi.advanceTimersByTimeAsync(15000);
    await check;
  });
});
