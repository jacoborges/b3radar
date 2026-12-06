export function cmaTopChartUrl(ticker: string) {
  return `https://bbtc.cma.com.br/topchart/?stock=12${encodeURIComponent(ticker.toUpperCase())}&pagetitle=CMA%20TopChart&type=cmatopchart`;
}

export function tradingViewChartUrl(ticker: string, options: { symbol?: string; mobile?: boolean; compact?: boolean; allowSymbolChange?: boolean } = {}) {
  const compact = options.mobile || options.compact;
  const params = new URLSearchParams({
    symbol: options.symbol ?? `BMFBOVESPA:${ticker}`,
    interval: "D", timezone: "America/Sao_Paulo", theme: "dark", style: "1", locale: "br",
    allow_symbol_change: options.allowSymbolChange ? "1" : "0",
    hide_side_toolbar: compact ? "1" : "0", withdateranges: "1",
    details: compact ? "0" : "1", hotlist: "0", calendar: "0",
    support_host: "https://www.tradingview.com",
  });
  if (!options.compact) params.append("studies", "MASimple@tv-basicstudies");
  params.append("studies", "Volume@tv-basicstudies");
  return `https://s.tradingview.com/widgetembed/?${params.toString()}`;
}