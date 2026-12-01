import { useState } from "react";
import { ChartCandlestick, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const PER_PAGE = 4;

function chartUrl(ticker: string) {
  const params = new URLSearchParams({
    symbol: `BMFBOVESPA:${ticker}`, interval: "D", timezone: "America/Sao_Paulo", theme: "dark",
    style: "1", locale: "br", allow_symbol_change: "0", hide_side_toolbar: "1", withdateranges: "1",
    details: "0", hotlist: "0", calendar: "0", support_host: "https://www.tradingview.com",
  });
  params.append("studies", "Volume@tv-basicstudies");
  return `https://s.tradingview.com/widgetembed/?${params.toString()}`;
}

export function PortfolioChartsGrid({ tickers }: { tickers: string[] }) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(tickers.length / PER_PAGE));
  const current = Math.min(page, pages - 1);
  const visible = tickers.slice(current * PER_PAGE, current * PER_PAGE + PER_PAGE);

  return (
    <Dialog onOpenChange={() => setPage(0)}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2" disabled={tickers.length === 0} title="Ver gráficos dos ativos da carteira">
          <ChartCandlestick className="h-4 w-4" />
          Gráficos
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="left-0 top-0 h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-none border-0 p-0 sm:p-0">
        <div className="flex min-h-14 items-center gap-3 border-b border-border px-4 pr-14">
          <DialogTitle className="flex items-center gap-2 text-sm">
            <ChartCandlestick className="h-4 w-4 text-primary" /> Gráficos da carteira · TradingView
          </DialogTitle>
          <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
            <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Página anterior" disabled={current === 0} onClick={() => setPage(current - 1)}><ChevronLeft className="h-4 w-4" /></Button>
            <span>Página {current + 1} de {pages}</span>
            <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Próxima página" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
        <div className="grid min-h-0 grid-cols-1 gap-px overflow-auto bg-border md:grid-cols-2 md:grid-rows-2">
          {visible.map(ticker => (
            <div key={ticker} className="flex min-h-[320px] min-w-0 flex-col bg-background">
              <div className="border-b border-border px-3 py-1.5 font-mono text-xs font-semibold">{ticker}</div>
              <iframe title={`Gráfico TradingView ${ticker}`} src={chartUrl(ticker)} className="min-h-0 w-full flex-1 border-0" allow="clipboard-write; fullscreen" referrerPolicy="origin-when-cross-origin" loading="lazy" />
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
