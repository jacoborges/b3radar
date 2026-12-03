import { usePortfolioHoldings } from "@/hooks/use-portfolio-holdings";

/** Uses the shared account-wide holdings cache, only mounted with the chart. */
export function ChartHoldingSummary({ ticker }: { ticker: string }) {
  const { positions } = usePortfolioHoldings();
  const position = positions.get(ticker.trim().toUpperCase());
  if (!position || position.quantity <= 0) return null;

  return (
    <span className="text-xs font-normal normal-case text-muted-foreground">
      Em carteira: {position.quantity.toLocaleString("pt-BR", { maximumFractionDigits: 8 })}
      {" · Preço médio: "}
      {position.avgPrice.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
    </span>
  );
}