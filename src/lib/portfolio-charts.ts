export const CHARTS_PER_PAGE = 2;
export const REALTIME_CHART_DELAY_MS = 500;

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
