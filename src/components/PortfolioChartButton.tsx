import { useState } from "react";
import { ChartCandlestick } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ChartHoldingSummary } from "@/components/ChartHoldingSummary";
import { PortfolioChartNavigation } from "@/components/PortfolioChartNavigation";

export function cmaTopChartUrl(ticker: string) {
  return `https://bbtc.cma.com.br/topchart/?stock=12${encodeURIComponent(ticker.toUpperCase())}&pagetitle=CMA%20TopChart&type=cmatopchart`;
}

export function PortfolioChartButton({ ticker, symbol, realtime = !symbol }: { ticker: string; symbol?: string; realtime?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const [source, setSource] = useState<"cma" | "tv">("tv");
  const [activeTicker, setActiveTicker] = useState(ticker);
  const params = new URLSearchParams({
    symbol: symbol ?? `BMFBOVESPA:${activeTicker}`,
    interval: "D",
    timezone: "America/Sao_Paulo",
    theme: "dark",
    style: "1",
    locale: "br",
    allow_symbol_change: "0",
    hide_side_toolbar: "0",
    withdateranges: "1",
    details: "1",
    hotlist: "0",
    calendar: "0",
    support_host: "https://www.tradingview.com",
  });
  params.append("studies", "MASimple@tv-basicstudies");
  params.append("studies", "Volume@tv-basicstudies");

  const navigateTo = (nextTicker: string) => {
    setLoaded(false);
    setActiveTicker(nextTicker);
  };

  return (
    <Dialog onOpenChange={open => {
      setLoaded(false);
      if (open) {
        setActiveTicker(ticker);
        setSource("tv");
      }
    }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="shrink-0 gap-2" aria-label={`Ver gráfico de ${ticker}`}>
          <ChartCandlestick className="h-4 w-4" />
          Ver gráfico
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="chart-screen grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-none border-0">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border px-2 py-2 text-sm md:flex md:flex-wrap md:px-4">
          <DialogTitle className="col-span-2 flex min-w-0 items-center gap-2 pr-10 text-sm md:pr-0">
            <ChartCandlestick className="h-4 w-4 shrink-0 text-primary" />
            <span className="min-w-0 truncate">{activeTicker} · {source === "cma" ? "CMA TopChart" : "TradingView"}</span>
          </DialogTitle>
          <span className="col-span-2 flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 md:min-w-64 md:flex-1">
            {!symbol && <ChartHoldingSummary ticker={activeTicker} />}
          </span>
          <span className="col-span-2 flex min-w-0 flex-wrap items-center justify-between gap-2 md:ml-auto md:pr-10">
            {!symbol && <PortfolioChartNavigation ticker={activeTicker} onNavigate={navigateTo} />}
            {realtime && (
              <span className="flex gap-1">
                <Button type="button" size="sm" variant={source === "cma" ? "default" : "outline"} onClick={() => { setLoaded(false); setSource("cma"); }}>Tempo real</Button>
                <Button type="button" size="sm" variant={source === "tv" ? "default" : "outline"} onClick={() => { setLoaded(false); setSource("tv"); }}>TradingView</Button>
              </span>
            )}
          </span>
        </div>
        <div className="relative min-h-0 min-w-0">
          {!loaded && <div role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">Carregando gráfico…</div>}
          <iframe
            key={`${source}-${activeTicker}`}
            title={`Gráfico ${source === "cma" ? "CMA" : "TradingView"} ${activeTicker}`}
            src={source === "cma" ? cmaTopChartUrl(activeTicker) : `https://s.tradingview.com/widgetembed/?${params.toString()}`}
            className="block h-full min-h-0 w-full min-w-0 border-0"
            allow="clipboard-write; fullscreen"
            referrerPolicy="origin-when-cross-origin"
            onLoad={() => setLoaded(true)}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
