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

export interface MovementMonth {
  key: string;
  events: PortfolioMovement[];
  totalContributed: number;
  totalSold: number;
}

/** Group the chronological history by exact month/year, without netting either total. */
export function monthlyPortfolioMovements(lots: ContributionLot[], sales: MovementSale[]) {
  const history = portfolioMovements(lots, sales);
  const groups = new Map<string, MovementMonth>();
  for (const event of history.events) {
    const key = event.date.slice(0, 7);
    let month = groups.get(key);
    if (!month) {
      month = { key, events: [], totalContributed: 0, totalSold: 0 };
      groups.set(key, month);
    }
    month.events.push(event);
    if (event.kind === "purchase") month.totalContributed += event.amount;
    else month.totalSold += event.amount;
  }
  return { ...history, months: [...groups.values()] };
}