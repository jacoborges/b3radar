export const CHARTS_PER_PAGE = 2;
export const MOBILE_CHARTS_PER_PAGE = 1;
export const REALTIME_CHART_DELAY_MS = 500;

/** No celular, apenas um iframe de gráfico é montado por vez. */
export function chartPageSize(isMobile: boolean): number {
  return isMobile ? MOBILE_CHARTS_PER_PAGE : CHARTS_PER_PAGE;
}

/** Retorna o ativo vizinho na ordem consolidada da carteira, sem circular nas extremidades. */
export function portfolioTickerAtOffset(tickers: string[], currentTicker: string, offset: number): string | null {
  const normalized = currentTicker.trim().toUpperCase();
  const current = tickers.findIndex(ticker => ticker.trim().toUpperCase() === normalized);
  if (current < 0 || !Number.isInteger(offset)) return null;
  return tickers[current + offset] ?? null;
}

/** Espaça o início das chamadas CMA; TradingView continua sem espera. */
export function chartLoadDelay(index: number, realTime: boolean): number {
  return realTime ? Math.max(0, index) * REALTIME_CHART_DELAY_MS : 0;
}

/** Divide os ativos da carteira em páginas de tamanho fixo para a janela de gráficos. */
export function chartPages(tickers: string[], perPage: number = CHARTS_PER_PAGE): string[][] {
  const size = Number.isFinite(perPage) && perPage > 0 ? Math.floor(perPage) : CHARTS_PER_PAGE;
  const pages: string[][] = [];
  for (let start = 0; start < tickers.length; start += size) {
    pages.push(tickers.slice(start, start + size));
  }
  return pages;
}
