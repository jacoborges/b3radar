import { normalizeHistory, type DailyClose } from './advanced-search';
export interface HistoryResponse { ticker: string; points: DailyClose[]; error: string | null }
interface YahooResponse { chart?: { result?: Array<{ timestamp?: number[]; indicators?: { quote?: Array<{ close?: (number | null)[] }> } }> } }
export async function fetchSearchHistory(ticker: string, start: string): Promise<HistoryResponse> {
  try {
    const url = new URL(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}.SA`);
    url.searchParams.set('period1', String(Math.floor(Date.parse(start) / 1000)));
    url.searchParams.set('period2', String(Math.floor(Date.now() / 1000)));
    url.searchParams.set('interval', '1d');
    const response = await fetch(url, { headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0 B3Radar/1.0' }, signal: AbortSignal.timeout(12000) });
    if (!response.ok) return { ticker, points: [], error: `Histórico indisponível (HTTP ${response.status}).` };
    const data = await response.json() as YahooResponse;
    const result = data.chart?.result?.[0];
    const closes = result?.indicators?.quote?.[0]?.close ?? [];
    const now = new Date();
    const today = now.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
    const time = now.toLocaleTimeString('en-GB', { timeZone: 'America/Sao_Paulo', hour12: false });
    const points: DailyClose[] = [];
    for (const [i, stamp] of (result?.timestamp ?? []).entries()) {
      const close = closes[i];
      const date = new Date(stamp * 1000).toISOString().slice(0, 10);
      if (close == null || (date === today && time < '18:15:00')) continue;
      points.push({ date, close });
    }
    const normalized = normalizeHistory(points);
    return { ticker, points: normalized, error: normalized.length ? null : 'Sem fechamentos disponíveis.' };
  } catch { return { ticker, points: [], error: 'Não foi possível consultar o histórico.' }; }
}
