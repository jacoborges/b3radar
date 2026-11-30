import type { ContributionLot } from "./portfolio-contributions";

export interface MovementSale {
  ticker: string;
  soldAt: string;
  quantity: number;
  price: number;
}

export interface PortfolioMovement {
  kind: "purchase" | "sale";
  date: string;
  ticker: string;
  quantity: number;
  price: number;
  amount: number;
}

/** Original registered transactions, across all years, including closed positions. */
export function portfolioMovements(lots: ContributionLot[], sales: MovementSale[]) {
  const events: PortfolioMovement[] = [
    ...lots.map(lot => ({ kind: "purchase" as const, date: lot.boughtAt, ticker: lot.ticker, quantity: lot.quantity, price: lot.price, amount: lot.quantity * lot.price })),
    ...sales.map(sale => ({ kind: "sale" as const, date: sale.soldAt, ticker: sale.ticker, quantity: sale.quantity, price: sale.price, amount: sale.quantity * sale.price })),
  ];
  events.sort((a, b) => a.date.localeCompare(b.date) || (a.kind === b.kind ? 0 : a.kind === "purchase" ? -1 : 1) || a.ticker.localeCompare(b.ticker));
  return {
    events,
    totalContributed: events.reduce((sum, event) => sum + (event.kind === "purchase" ? event.amount : 0), 0),
    totalSold: events.reduce((sum, event) => sum + (event.kind === "sale" ? event.amount : 0), 0),
  };
}