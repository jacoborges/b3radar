import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePortfolioHoldings } from "@/hooks/use-portfolio-holdings";
import { useChartMobile } from "@/hooks/use-chart-mobile";
import { portfolioTickerAtOffset } from "@/lib/portfolio-charts";

interface Props {
  ticker: string;
  onNavigate: (ticker: string) => void;
}

/** Navegação móvel entre posições abertas, montada somente com a janela do gráfico. */
export function PortfolioChartNavigation({ ticker, onNavigate }: Props) {
  const isMobile = useChartMobile();
  const { tickers } = usePortfolioHoldings();
  const normalized = ticker.trim().toUpperCase();
  const current = tickers.findIndex(item => item.trim().toUpperCase() === normalized);

  if (!isMobile || tickers.length <= 1 || current < 0) return null;

  const previous = portfolioTickerAtOffset(tickers, ticker, -1);
  const next = portfolioTickerAtOffset(tickers, ticker, 1);

  return (
    <span className="flex shrink-0 items-center gap-1" aria-label="Navegar entre ativos da carteira">
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="gap-1 px-2"
        aria-label="Ativo anterior da carteira"
        disabled={!previous}
        onClick={() => previous && onNavigate(previous)}
      >
        <ChevronLeft className="h-4 w-4" />
        Anterior
      </Button>
      <span className="whitespace-nowrap px-1 text-xs font-normal text-muted-foreground">
        {current + 1} de {tickers.length}
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="gap-1 px-2"
        aria-label="Próximo ativo da carteira"
        disabled={!next}
        onClick={() => next && onNavigate(next)}
      >
        Próximo
        <ChevronRight className="h-4 w-4" />
      </Button>
    </span>
  );
}
