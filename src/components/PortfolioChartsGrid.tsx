import { useEffect, useState } from "react";
import { ChartCandlestick, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cmaTopChartUrl } from "@/components/PortfolioChartButton";
import { chartPages, chartLoadDelay, chartPageSize } from "@/lib/portfolio-charts";
import { ChartHoldingSummary } from "@/components/ChartHoldingSummary";
import { useIsMobile } from "@/hooks/use-mobile";

type Source = "cma" | "tv";

function tradingViewUrl(ticker: string) {
  const params = new URLSearchParams({
    symbol: `BMFBOVESPA:${ticker}`, interval: "D", timezone: "America/Sao_Paulo", theme: "dark",
    style: "1", locale: "br", allow_symbol_change: "0", hide_side_toolbar: "1", withdateranges: "1",
    details: "0", hotlist: "0", calendar: "0", support_host: "https://www.tradingview.com",
  });
  params.append("studies", "Volume@tv-basicstudies");
  return `https://s.tradingview.com/widgetembed/?${params.toString()}`;
}

function ChartCell({ ticker, source, delay }: { ticker: string; source: Source; delay: number }) {
  const [loaded, setLoaded] = useState(false);
  const [started, setStarted] = useState(delay === 0);

  useEffect(() => {
    if (delay === 0) return;
    const timer = window.setTimeout(() => setStarted(true), delay);
    return () => window.clearTimeout(timer);
  }, [delay]);

  return (
    <div className="flex min-h-[320px] min-w-0 flex-col bg-background md:min-h-0">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-1.5 font-mono text-xs font-semibold">
        {ticker}
        <ChartHoldingSummary ticker={ticker} />
        {!loaded && <span className="font-sans font-normal text-muted-foreground">carregando…</span>}
      </div>
      <div className="relative min-h-0 flex-1">
        {started && <iframe
          key={`${source}-${ticker}`}
          title={`Gráfico ${source === "cma" ? "em tempo real" : "TradingView"} de ${ticker}`}
          src={source === "cma" ? cmaTopChartUrl(ticker) : tradingViewUrl(ticker)}
          className="h-full w-full border-0"
          allow="clipboard-write; fullscreen"
          referrerPolicy="origin-when-cross-origin"
          loading="eager"
          onLoad={() => setLoaded(true)}
        />}
      </div>
    </div>
  );
}

export function PortfolioChartsGrid({ tickers }: { tickers: string[] }) {
  const [page, setPage] = useState(0);
  const [source, setSource] = useState<Source>("cma");
  const isMobile = useIsMobile();
  const pages = chartPages(tickers, chartPageSize(isMobile));
  const current = Math.min(page, Math.max(0, pages.length - 1));
  const visible = pages[current] ?? [];

  return (
    <Dialog onOpenChange={open => { if (open) { setPage(0); setSource("cma"); } }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2" disabled={tickers.length === 0} title="Ver gráficos em tempo real dos ativos da carteira">
          <ChartCandlestick className="h-4 w-4" />
          Gráficos
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="left-0 top-0 h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-none border-0 p-0 sm:p-0">
        <div className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-3 py-2 pr-12 sm:px-4 sm:pr-14">
          <DialogTitle className="flex min-w-0 items-center gap-2 text-sm">
            <ChartCandlestick className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate">Gráficos da carteira · {source === "cma" ? "tempo real" : "TradingView"}</span>
          </DialogTitle>
          <span className="flex shrink-0 gap-1">
            <Button type="button" size="sm" variant={source === "cma" ? "default" : "outline"} onClick={() => setSource("cma")}>Tempo real</Button>
            <Button type="button" size="sm" variant={source === "tv" ? "default" : "outline"} onClick={() => setSource("tv")}>TradingView</Button>
          </span>
          <div className="ml-auto flex shrink-0 items-center gap-1 text-xs text-muted-foreground sm:gap-2">
            <Button
              size={isMobile ? "sm" : "icon"}
              variant="ghost"
              className={isMobile ? "gap-1 px-2" : "h-8 w-8"}
              aria-label={isMobile ? "Ativo anterior da carteira" : "Página anterior"}
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
              {isMobile && "Anterior"}
            </Button>
            <span className="whitespace-nowrap">
              {isMobile ? `Ativo ${current + 1} de ${tickers.length}` : `Página ${current + 1} de ${Math.max(1, pages.length)}`}
            </span>
            <Button
              size="sm"
              variant="outline"
              className="gap-1 px-2"
              aria-label={isMobile ? "Próximo ativo da carteira" : "Próxima página"}
              disabled={current >= pages.length - 1}
              onClick={() => setPage(current + 1)}
            >
              {isMobile ? "Próximo" : "Próxima página"}
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div key={`${source}-${current}-${visible.join(",")}`} className="grid min-h-0 grid-cols-1 gap-px overflow-auto bg-border md:grid-cols-2 md:grid-rows-1">
          {visible.map((ticker, index) => (
            <ChartCell key={ticker} ticker={ticker} source={source} delay={chartLoadDelay(index, source === "cma")} />
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
