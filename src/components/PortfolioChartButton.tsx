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
      <DialogContent aria-describedby={undefined} className="left-0 top-0 h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-none border-0 p-0 sm:p-0">
        <DialogTitle className="flex min-h-14 flex-wrap items-center gap-2 border-b border-border px-3 py-2 pr-12 text-sm sm:px-4 sm:pr-14">
          <ChartCandlestick className="h-4 w-4 shrink-0 text-primary" />
          <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <span>{activeTicker} · {source === "cma" ? "CMA TopChart (tempo real)" : "TradingView"}</span>
            {!symbol && <ChartHoldingSummary ticker={activeTicker} />}
          </span>
          <span className="ml-auto flex flex-wrap items-center gap-1">
            {!symbol && <PortfolioChartNavigation ticker={activeTicker} onNavigate={navigateTo} />}
            {realtime && (
              <span className="flex gap-1">
                <Button type="button" size="sm" variant={source === "cma" ? "default" : "outline"} onClick={() => { setLoaded(false); setSource("cma"); }}>Tempo real</Button>
                <Button type="button" size="sm" variant={source === "tv" ? "default" : "outline"} onClick={() => { setLoaded(false); setSource("tv"); }}>TradingView</Button>
              </span>
            )}
          </span>
        </DialogTitle>
        <div className="relative min-h-0 min-w-0">
          {!loaded && <div role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">Carregando gráfico…</div>}
          <iframe
            key={`${source}-${activeTicker}`}
            title={`Gráfico ${source === "cma" ? "CMA" : "TradingView"} ${activeTicker}`}
            src={source === "cma" ? cmaTopChartUrl(activeTicker) : `https://s.tradingview.com/widgetembed/?${params.toString()}`}
            className="h-full w-full border-0"
            allow="clipboard-write; fullscreen"
            referrerPolicy="origin-when-cross-origin"
            onLoad={() => setLoaded(true)}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
