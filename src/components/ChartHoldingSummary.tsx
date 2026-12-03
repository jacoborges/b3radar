import { usePortfolioHoldings } from "@/hooks/use-portfolio-holdings";
import { skipToken, useQuery } from "@tanstack/react-query";
import { quoteCacheKey } from "@/hooks/use-live-quotes";
import type { LiveQuote } from "@/lib/quotes.functions";
import { PortfolioRebalanceButton } from "@/components/PortfolioRebalanceButton";

/** Uses the shared account-wide holdings cache, only mounted with the chart. */
export function ChartHoldingSummary({ ticker, balanceamento = true }: { ticker: string; balanceamento?: boolean }) {
  const { positions } = usePortfolioHoldings();
  const normalizedTicker = ticker.trim().toUpperCase();
  const position = positions.get(normalizedTicker);
  const { data: quote } = useQuery<LiveQuote>({
    queryKey: quoteCacheKey(normalizedTicker),
    queryFn: skipToken,
  });
  if (!position || position.quantity <= 0) return null;

  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 normal-case">
      <span className="chart-holding-highlight">
      Em carteira: {position.quantity.toLocaleString("pt-BR", { maximumFractionDigits: 8 })}
      {" · Preço médio: "}
      {position.avgPrice.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
      </span>
      {balanceamento && <PortfolioRebalanceButton
        ticker={normalizedTicker}
        qty={position.quantity}
        avgPrice={position.avgPrice}
        price={quote?.price ?? null}
      />}
    </span>
  );
}