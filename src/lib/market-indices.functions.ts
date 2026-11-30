import { createServerFn } from "@tanstack/react-start";
import { dollarReturn } from "./international-sentiment";

export interface MarketIndexDef {
  key: string;
  name: string;
  group: "B3" | "Setorial B3" | "Exterior" | "ADRs" | "Contexto global";
  /** Símbolo consultado no TradingView (pode ser um ETF que replica o índice). */
  symbol: string;
  proxy?: string;
  currency: "BRL" | "USD";
  description: string;
}

export const MARKET_INDICES: MarketIndexDef[] = [
  { key: "IBOV", name: "Ibovespa", group: "B3", symbol: "BMFBOVESPA:IBOV", currency: "BRL", description: "Principal termômetro da bolsa: ações mais negociadas da B3." },
  { key: "IBXX", name: "IBrX 100", group: "B3", symbol: "BMFBOVESPA:BRAX11", proxy: "via ETF BRAX11", currency: "BRL", description: "100 ações mais negociadas, ponderadas por free float." },
  { key: "IBXL", name: "IBrX 50", group: "B3", symbol: "BMFBOVESPA:IBXL", currency: "BRL", description: "50 ações mais negociadas, ponderadas por free float." },
  { key: "SMLL", name: "Small Cap", group: "B3", symbol: "BMFBOVESPA:SMLL", currency: "BRL", description: "Empresas de menor capitalização." },
  { key: "IDIV", name: "Dividendos (IDIV)", group: "B3", symbol: "BMFBOVESPA:DIVO11", proxy: "via ETF DIVO11", currency: "BRL", description: "Empresas com maiores e mais consistentes proventos." },
  { key: "IFIX", name: "IFIX (FIIs)", group: "B3", symbol: "BMFBOVESPA:IFIX", currency: "BRL", description: "Fundos de Investimento Imobiliário." },
  { key: "ISEE", name: "ISE B3", group: "B3", symbol: "BMFBOVESPA:ISEE", currency: "BRL", description: "Sustentabilidade empresarial (ESG)." },
  { key: "ICO2", name: "ICO2 (Carbono Eficiente)", group: "B3", symbol: "BMFBOVESPA:ICO2", currency: "BRL", description: "Empresas com eficiência em emissões." },
  { key: "INDX", name: "Industrial (INDX)", group: "Setorial B3", symbol: "BMFBOVESPA:INDX", currency: "BRL", description: "Setor industrial." },
  { key: "IFNC", name: "Financeiro (IFNC)", group: "Setorial B3", symbol: "BMFBOVESPA:IFNC", currency: "BRL", description: "Bancos, seguradoras e credenciadoras." },
  { key: "ICON", name: "Consumo (ICON)", group: "Setorial B3", symbol: "BMFBOVESPA:ICON", currency: "BRL", description: "Varejo, alimentos e vestuário." },
  { key: "IEEX", name: "Energia Elétrica (IEE)", group: "Setorial B3", symbol: "BMFBOVESPA:IEEX", currency: "BRL", description: "Setor elétrico." },
  { key: "UTIL", name: "Utilidade Pública (UTIL)", group: "Setorial B3", symbol: "BMFBOVESPA:UTIL", currency: "BRL", description: "Energia, água e saneamento." },
  { key: "IMAT", name: "Materiais Básicos (IMAT)", group: "Setorial B3", symbol: "BMFBOVESPA:IMAT", currency: "BRL", description: "Mineração, siderurgia, papel e celulose." },
  { key: "MSCI", name: "MSCI Brazil / EWZ", group: "Exterior", symbol: "AMEX:EWZ", proxy: "ETF iShares EWZ", currency: "USD", description: "Benchmark global da bolsa brasileira, em dólar." },
  { key: "FTSE", name: "FTSE Brazil", group: "Exterior", symbol: "AMEX:FLBR", proxy: "via ETF FLBR", currency: "USD", description: "Grandes e médias empresas brasileiras (FTSE Russell)." },
  { key: "BRF", name: "Brazil Small-Cap (EUA)", group: "Exterior", symbol: "AMEX:BRF", proxy: "ETF VanEck BRF", currency: "USD", description: "Small caps brasileiras negociadas nos EUA." },
  { key: "SPADR", name: "S&P Brazil ADR", group: "Exterior", symbol: "SP:SPBRA15", currency: "USD", description: "Maiores ADRs brasileiros em Nova York." },
  { key: "EWZS", name: "EWZS · Small caps Brasil", group: "Exterior", symbol: "NASDAQ:EWZS", proxy: "ETF iShares · MSCI Brazil Small Cap", currency: "USD", description: "Small caps brasileiras sob a ótica do investidor em dólar; não é o mesmo fundo que BRF." },
  { key: "BRZU", name: "BRZU · Brasil alavancado 2×", group: "Exterior", symbol: "AMEX:BRZU", proxy: "Direxion · alvo de 2× por dia", currency: "USD", description: "Alavancagem diária: não promete duas vezes o retorno acumulado. Excluído do termômetro para evitar duplicação e amplificação." },
  { key: "VALE", name: "VALE · Vale ADR", group: "ADRs", symbol: "NYSE:VALE", currency: "USD", description: "Mineração brasileira negociada nos EUA; sensível a commodities e China." },
  { key: "PBR", name: "PBR · Petrobras ON ADR", group: "ADRs", symbol: "NYSE:PBR", currency: "USD", description: "Recibo de ações ordinárias da Petrobras nos EUA." },
  { key: "PBR_A", name: "PBR.A · Petrobras PN ADR", group: "ADRs", symbol: "NYSE:PBR.A", currency: "USD", description: "Recibo de ações preferenciais. As duas classes da Petrobras contam como uma empresa no termômetro." },
  { key: "ITUB", name: "ITUB · Itaú ADR", group: "ADRs", symbol: "NYSE:ITUB", currency: "USD", description: "Banco brasileiro negociado nos EUA." },
  { key: "BBD", name: "BBD · Bradesco ADR", group: "ADRs", symbol: "NYSE:BBD", currency: "USD", description: "Recibo de ações preferenciais do Bradesco nos EUA." },
  { key: "USDBRL", name: "Dólar / Real", group: "Contexto global", symbol: "FX_IDC:USDBRL", currency: "BRL", description: "Reais por dólar. Alta indica depreciação do real; não comprova saída de capital estrangeiro." },
  { key: "VIX", name: "VIX · Volatilidade global", group: "Contexto global", symbol: "CBOE:VIX", currency: "USD", description: "Volatilidade implícita do S&P 500, em pontos; não mede a volatilidade implícita do real. Alta sugere maior aversão global ao risco." },
];

export interface MarketIndexRow extends MarketIndexDef {
  available: boolean;
  value: number | null;
  day: number | null;
  week: number | null;
  month: number | null;
  year: number | null;
  ytd: number | null;
  /** Consenso técnico TradingView, de -1 (venda forte) a 1 (compra forte). */
  score: number | null;
  quotedAt: string | null;
  updateMode: string | null;
}

export const getMarketIndices = createServerFn({ method: "GET" }).handler(async () => {
  const columns = ["close", "change", "Perf.W", "Perf.1M", "Perf.Y", "Perf.YTD", "Recommend.All", "time", "update_mode"];
  const map = new Map<string, (number | string | null)[]>();
  try {
    const res = await fetch("https://scanner.tradingview.com/global/scan", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://br.tradingview.com",
        referer: "https://br.tradingview.com/",
        "user-agent": "Mozilla/5.0 (X11; Linux x86_64) Chrome/126.0 Safari/537.36",
      },
      body: JSON.stringify({ symbols: { tickers: MARKET_INDICES.map((i) => i.symbol) }, columns }),
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: { s: string; d: (number | string | null)[] }[] };
      for (const r of json.data ?? []) map.set(r.s, r.d);
    } else console.error("indices scanner HTTP", res.status);
  } catch (e) {
    console.error("indices scanner", e);
  }
  const rows: MarketIndexRow[] = MARKET_INDICES.map((def) => {
    const d = map.get(def.symbol);
    const n = (i: number) => (d && typeof d[i] === "number" && Number.isFinite(d[i]) ? (d[i] as number) : null);
    const time = n(7);
    return { ...def, available: n(0) != null, value: n(0), day: n(1), week: n(2), month: n(3), year: n(4), ytd: n(5), score: n(6), quotedAt: time == null ? null : new Date(time * 1000).toISOString(), updateMode: typeof d?.[8] === "string" ? d[8] : null };
  });
  const ibov = rows.find((r) => r.key === "IBOV");
  const fx = rows.find((r) => r.key === "USDBRL");
  if (ibov && fx) {
    const value = ibov.value != null && fx.value != null && fx.value > 0 ? ibov.value / fx.value : null;
    const aligned = ibov.quotedAt != null && fx.quotedAt != null && ibov.quotedAt.slice(0, 10) === fx.quotedAt.slice(0, 10);
    rows.push({ key: "IBOVUSD", name: "Ibovespa em dólar", group: "Exterior", symbol: "BMFBOVESPA:IBOV", currency: "USD", proxy: "Conversão indicativa IBOV ÷ USD/BRL · pontos", description: "Conversão calculada, não índice oficial nem retorno total. As cotações podem não ser simultâneas; variações só são exibidas com datas de referência alinhadas.", available: value != null, value, day: aligned ? dollarReturn(ibov.day, fx.day) : null, week: aligned ? dollarReturn(ibov.week, fx.week) : null, month: aligned ? dollarReturn(ibov.month, fx.month) : null, year: aligned ? dollarReturn(ibov.year, fx.year) : null, ytd: aligned ? dollarReturn(ibov.ytd, fx.ytd) : null, score: null, quotedAt: ibov.quotedAt && fx.quotedAt ? (ibov.quotedAt < fx.quotedAt ? ibov.quotedAt : fx.quotedAt) : null, updateMode: "conversão indicativa" });
  }
  return { rows, updatedAt: new Date().toISOString() };
});
