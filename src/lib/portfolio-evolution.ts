import type { ContributionLot } from "./portfolio-contributions";
import type { LedgerDividend, LedgerSaleReturn } from "./portfolio-ledger";

export interface EvolutionPosition { ticker: string; dividends: LedgerDividend[]; realizedSales: LedgerSaleReturn[] }
export interface EvolutionMonth { key: string; contributed: number; realized: number; payouts: number; result: number; cumulativeContributed: number; cumulativeResult: number }

/** Calendar-continuous cash receipts and realized price gains, never sale principal or duplicated attributed payouts. */
export function portfolioEvolution(lots: ContributionLot[], positions: EvolutionPosition[], today: string, ticker = "") {
  const groups = new Map<string, EvolutionMonth>();
  const slot = (date: string) => {
    const key = date.slice(0, 7);
    const month = groups.get(key) ?? { key, contributed: 0, realized: 0, payouts: 0, result: 0, cumulativeContributed: 0, cumulativeResult: 0 };
    groups.set(key, month); return month;
  };
  for (const lot of lots) if ((!ticker || lot.ticker === ticker) && lot.boughtAt <= today) slot(lot.boughtAt).contributed += lot.quantity * lot.price;
  for (const position of positions) {
    if (ticker && position.ticker !== ticker) continue;
    for (const sale of position.realizedSales) if (sale.soldAt <= today) slot(sale.soldAt).realized += sale.realized;
    for (const payout of position.dividends) if (payout.dataPagamento && payout.dataPagamento <= today) slot(payout.dataPagamento).payouts += payout.total;
  }
  const first = [...groups.keys()].sort()[0];
  if (!first) return [];
  let year = Number(first.slice(0, 4)), month = Number(first.slice(5, 7));
  let cumulativeContributed = 0, cumulativeResult = 0;
  const result: EvolutionMonth[] = [];
  while (`${year}-${String(month).padStart(2, "0")}` <= today.slice(0, 7)) {
    const row = slot(`${year}-${String(month).padStart(2, "0")}-01`);
    row.result = row.realized + row.payouts;
    cumulativeContributed += row.contributed; cumulativeResult += row.result;
    row.cumulativeContributed = cumulativeContributed; row.cumulativeResult = cumulativeResult;
    result.push(row);
    if (++month === 13) { month = 1; year++; }
  }
  return result;
}