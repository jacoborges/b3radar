export interface InternationalQuote {
  key: string;
  day: number | null;
  value: number | null;
  quotedAt?: string | null;
}

export function dollarReturn(local: number | null, fx: number | null): number | null {
  if (local == null || fx == null || !Number.isFinite(local) || !Number.isFinite(fx) || fx <= -100) return null;
  return ((1 + local / 100) / (1 + fx / 100) - 1) * 100;
}

export function isRecentQuote(date: string | null | undefined, now: string, maxDays = 7): boolean {
  if (!date) return false;
  const age = Date.parse(now) - Date.parse(date);
  return Number.isFinite(age) && age >= -300_000 && age <= maxDays * 86_400_000;
}

/** Indicative price-movement composite, not foreign flow or an official index. */
export function internationalSentiment(rows: InternationalQuote[], now: string) {
  const get = (key: string) => {
    const row = rows.find((r) => r.key === key);
    return row && row.value != null && row.day != null && Number.isFinite(row.day) && isRecentQuote(row.quotedAt, now) ? row.day : null;
  };
  const mean = (values: (number | null)[]) => {
    const valid = values.filter((v): v is number => v != null);
    return valid.length ? valid.reduce((sum, v) => sum + v, 0) / valid.length : null;
  };
  const blocks = [
    { name: "ETFs Brasil", weight: 45, change: mean([get("MSCI"), get("FTSE"), get("EWZS")]), inverse: false },
    { name: "ADRs brasileiras", weight: 30, change: mean([get("VALE"), mean([get("PBR"), get("PBR_A")]), get("ITUB"), get("BBD")]), inverse: false },
    { name: "USD/BRL", weight: 15, change: get("USDBRL"), inverse: true },
    { name: "VIX global", weight: 10, change: get("VIX"), inverse: true },
  ];
  const coverage = blocks.reduce((sum, b) => sum + (b.change == null ? 0 : b.weight), 0);
  const count = blocks.filter((b) => b.change != null).length;
  const score = coverage >= 60 && count >= 2 ? Math.round(50 + blocks.reduce((sum, b) => {
    if (b.change == null) return sum;
    const normalized = Math.max(-1, Math.min(1, b.change / (b.inverse && b.name === "VIX global" ? 5 : 2)));
    return sum + normalized * (b.inverse ? -1 : 1) * b.weight;
  }, 0) / coverage * 50) : null;
  return { blocks, coverage, score, label: score == null ? "Dados insuficientes" : score >= 65 ? "Favorável" : score <= 35 ? "Aversão ao risco" : "Misto / neutro" };
}