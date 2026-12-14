/** Official records are instrument-specific; CVM statements are issuer-specific. */
export interface OfficialQuote {
  ticker: string;
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  trades: number;
  isin: string;
  source_url: string;
}
export interface OfficialAccount {
  cnpj: string;
  period_end: string;
  period_start: string;
  report: string;
  statement: string;
  account: string;
  description: string;
  value: number;
  version: number;
  source_url: string;
}
export function parseCotahist(line: string, url: string): OfficialQuote | null {
  if (line.slice(0, 2) !== "01" || line.length < 245 || line.slice(24, 27) !== "010") return null;
  const ticker = line.slice(12, 24).trim();
  if (!/^[A-Z]{4}\d{1,2}$/.test(ticker)) return null;
  const d = line.slice(2, 10),
    close = Number(line.slice(108, 121)) / 100;
  if (!(close > 0)) return null;
  return {
    ticker,
    date: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`,
    open: Number(line.slice(56, 69)) / 100,
    high: Number(line.slice(69, 82)) / 100,
    low: Number(line.slice(82, 95)) / 100,
    close,
    volume: Number(line.slice(170, 188)) / 100,
    trades: Number(line.slice(147, 152)),
    isin: line.slice(230, 242).trim(),
    source_url: url,
  };
}
/** Semicolon CSV with quoted delimiters and escaped quotes. */
export function csvCells(line: string): string[] {
  const cells: string[] = [];
  let value = "",
    quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === ";" && !quoted) {
      cells.push(value);
      value = "";
    } else value += c;
  }
  cells.push(value.replace(/\r$/, ""));
  return cells;
}
export function parseCvmRow(
  header: string[],
  line: string,
  cnpj: string,
  report: string,
  statement: string,
  url: string,
): OfficialAccount | null {
  const cells = csvCells(line);
  const row = Object.fromEntries(header.map((h, i) => [h, cells[i] ?? ""]));
  if (
    row["CNPJ_CIA"]?.replace(/\D/g, "") !== cnpj ||
    row["ORDEM_EXERC"] !== "ÚLTIMO" ||
    row["MOEDA"] !== "REAL"
  )
    return null;
  const scale = row["ESCALA_MOEDA"] === "MIL" ? 1000 : row["ESCALA_MOEDA"] === "UNIDADE" ? 1 : null;
  const value = Number(row["VL_CONTA"]?.replace(",", "."));
  if (scale === null || !Number.isFinite(value)) return null;
  const end = row["DT_FIM_EXERC"] || row["DT_REFER"];
  const start = row["DT_INI_EXERC"] || end;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(end ?? "") || !/^\d{4}-\d{2}-\d{2}$/.test(start ?? ""))
    return null;
  return {
    cnpj,
    period_end: end!,
    period_start: start!,
    report,
    statement,
    account: row["CD_CONTA"]!,
    description: row["DS_CONTA"]!,
    value: value * scale,
    version: Number(row["VERSAO"]),
    source_url: url,
  };
}
export interface FinancialPeriod {
  date: string;
  start: string;
  report: string;
  version: number;
  receita: number | null;
  ebit: number | null;
  lucro: number | null;
  patrimonio: number | null;
  caixa: number | null;
  divida: number | null;
  fluxoOperacional: number | null;
  capex: number | null;
  depreciacao: number | null;
  despesaFinanceira: number | null;
  margemLiquida: number | null;
  margemEbit: number | null;
  roe: number | null;
  liquidezCorrente: number | null;
  sourceUrl: string;
}
export function financialPeriods(accounts: OfficialAccount[]): FinancialPeriod[] {
  const groups = new Map<string, OfficialAccount[]>();
  for (const a of accounts) {
    const key = `${a.report}:${a.period_end}`;
    const rows = groups.get(key) ?? [];
    rows.push(a);
    groups.set(key, rows);
  }
  return [...groups.values()]
    .map((rows) => {
      const version = Math.max(...rows.map((a) => a.version));
      const current = rows
        .filter((a) => a.version === version)
        .sort((a, b) => a.period_start.localeCompare(b.period_start));
      const first = current[0]!;
      const v = (statement: string, account: string) =>
        current.find((a) => a.statement === statement && a.account === account)?.value ?? null;
      const ratio = (a: number | null, b: number | null, m = 1) =>
        a !== null && b !== null && b !== 0 ? (a / b) * m : null;
      const receita = v("DRE", "3.01"),
        ebit = v("DRE", "3.05"),
        lucro = v("DRE", "3.11"),
        patrimonio = v("BPP", "2.03");
      const d1 =
        current.find(
          (a) =>
            a.statement === "BPP" &&
            a.account === "2.01.04" &&
            /empr[eé]stimos|financiamentos/i.test(a.description),
        )?.value ?? null;
      const d2 =
        current.find(
          (a) =>
            a.statement === "BPP" &&
            a.account === "2.02.01" &&
            /empr[eé]stimos|financiamentos/i.test(a.description),
        )?.value ?? null;
      const capexRows = current
        .filter((a) => a.statement === "DFC_MD" || a.statement === "DFC_MI")
        .filter((a) =>
          /aquisi[çc][ãa]o.*imobilizado|adi[çc][õo]es.*imobilizado|adi[çc][õo]es no imobilizado/i.test(
            a.description,
          ),
        );
      const uniqueCapex = [
        ...new Map(capexRows.map((a) => [a.statement + a.account + a.period_start, a])).values(),
      ];
      const capex = uniqueCapex.length === 1 ? Math.abs(uniqueCapex[0]!.value) : null;
      const depreciationRows = current.filter(
        (a) =>
          a.statement.startsWith("DFC") &&
          /^deprecia[çc][ãa]o e amortiza[çc][ãa]o$/i.test(a.description),
      );
      const uniqueDepreciation = [
        ...new Map(
          depreciationRows.map((a) => [a.statement + a.account + a.period_start, a]),
        ).values(),
      ];
      const depreciacao =
        uniqueDepreciation.length === 1 ? Math.abs(uniqueDepreciation[0]!.value) : null;
      const financialExpense =
        current.find(
          (a) =>
            a.statement === "DRE" &&
            a.account === "3.06.02" &&
            /despesas financeiras/i.test(a.description),
        )?.value ?? null;
      return {
        date: first.period_end,
        start: current.find((a) => a.statement === "DRE")?.period_start ?? first.period_start,
        report: first.report,
        version,
        receita,
        ebit,
        lucro,
        patrimonio,
        caixa: v("BPA", "1.01.01"),
        divida: d1 !== null && d2 !== null ? d1 + d2 : null,
        fluxoOperacional: v("DFC_MI", "6.01") ?? v("DFC_MD", "6.01"),
        capex,
        depreciacao,
        despesaFinanceira: financialExpense === null ? null : Math.abs(financialExpense),
        margemLiquida: ratio(lucro, receita, 100),
        margemEbit: ratio(ebit, receita, 100),
        roe: first.report === "DFP" ? ratio(lucro, patrimonio, 100) : null,
        liquidezCorrente: ratio(v("BPA", "1.01"), v("BPP", "2.01")),
        sourceUrl: first.source_url,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.report.localeCompare(b.report));
}
export function annualPriceSummary(points: Array<{ date: string; close: number }>) {
  const groups = new Map<number, number[]>();
  for (const p of [...points].sort((a, b) => a.date.localeCompare(b.date))) {
    const y = Number(p.date.slice(0, 4));
    const vals = groups.get(y) ?? [];
    vals.push(p.close);
    groups.set(y, vals);
  }
  return [...groups].map(([year, v]) => ({
    year,
    precoInicio: v[0]!,
    precoFim: v[v.length - 1]!,
    precoMedio: v.reduce((a, b) => a + b, 0) / v.length,
    valorizacao: (v[v.length - 1]! / v[0]! - 1) * 100,
  }));
}
/** Last completed B3 calendar sessions; actual holidays are checked by file availability. */
export function completedTradingDates(now: Date): string[] {
  const date = now.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const hour = Number(
    now.toLocaleTimeString("en-GB", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      hour12: false,
    }),
  );
  let ms = Date.parse(date + "T00:00:00Z") - (hour < 19 ? 86400000 : 0);
  const out: string[] = [];
  while (out.length < 3) {
    const d = new Date(ms);
    if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) out.push(d.toISOString().slice(0, 10));
    ms -= 86400000;
  }
  return out;
}
