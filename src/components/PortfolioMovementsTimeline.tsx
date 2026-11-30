import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, TrendingUp, Minus, Plus, ChartNoAxesCombined } from "lucide-react";
import { useRouteContext } from "@tanstack/react-router";
import { useMovementFont } from "@/hooks/use-movement-font";
import { MOVEMENT_FONT_LEVELS } from "@/lib/movement-font";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { ContributionLot } from "@/lib/portfolio-contributions";
import { portfolioMovementReport, type MovementSale } from "@/lib/portfolio-movements";
import type { EvolutionPosition } from "@/lib/portfolio-evolution";
import { PortfolioEvolutionChart } from "@/components/PortfolioEvolutionChart";

const brl = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const compact = (value: number) => value.toLocaleString("pt-BR", { notation: "compact", maximumFractionDigits: 1 });
const dateLabel = (date: string) => date.split("-").reverse().join("/");
const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const monthLabel = (key: string) => `${MONTHS[Number(key.slice(5, 7)) - 1]} / ${key.slice(0, 4)}`;

export function PortfolioMovementsTimeline({ lots, sales, positions, payoutsLoading, payoutsIncomplete }: {
  lots: ContributionLot[]; sales: MovementSale[];
  positions: EvolutionPosition[];
  payoutsLoading: boolean; payoutsIncomplete: boolean;
}) {
  const { user } = useRouteContext({ from: "/_authenticated" });
  const [fontLevel, setFontLevel] = useMovementFont(user.id);
  const font = MOVEMENT_FONT_LEVELS[fontLevel] ?? MOVEMENT_FONT_LEVELS[0];
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  const report = useMemo(() => portfolioMovementReport(lots, sales, positions.flatMap(p => p.dividends.map(d => ({ ...d, ticker: p.ticker }))), today), [lots, sales, positions, today]);
  const { months, totalContributed, totalSold } = report;
  const [open, setOpen] = useState<string | null>(null);
  const [showProfit, setShowProfit] = useState(false);
  const [showGraph, setShowGraph] = useState(false);
  const saleResults = useMemo(() => new Map(positions.flatMap(p => p.realizedSales.map(s => [s.id, s] as const))), [positions]);
  const displayedMonths = open === "all" ? months : months.filter(month => month.key === open);
  const selectedSummary = open === "all" ? report : displayedMonths[0];
  const resultLabel = (profit: number, pct: number | null) => `${brl(profit)} · ${pct === null ? "— (sem aportes)" : `${pct > 0 ? "+" : ""}${pct.toLocaleString("pt-BR", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}%`}`;
  const resultUnavailable = payoutsLoading || payoutsIncomplete;

  return (
    <section aria-label="Movimentação da carteira" className="border-b border-border/60 px-4 py-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3>
            <Button variant="ghost" className="h-auto gap-1.5 p-0 text-sm font-semibold hover:bg-transparent" aria-haspopup="dialog" onClick={() => setOpen("all")}>
              <ChevronRight className="h-4 w-4" />
              Movimentação da carteira
            </Button>
          </h3>
          <span className="text-xs text-muted-foreground">Todo o período</span>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs tabular-nums">
          <div className="text-contribution"><span className="flex items-center gap-1"><ArrowDownLeft className="h-3 w-3" />Total aportado</span><strong className="text-sm">{brl(totalContributed)}</strong></div>
          <div className="text-destructive"><span className="flex items-center gap-1"><ArrowUpRight className="h-3 w-3" />Total vendido</span><strong className="text-sm">{brl(totalSold)}</strong></div>
        </div>
      </div>
      {months.length === 0 ? <p className="text-xs text-muted-foreground">Nenhuma movimentação registrada nesta carteira.</p> : (
        <div className="overflow-x-auto pb-1">
          <div className="relative flex w-max min-w-full justify-between gap-4 px-2">
            <div className="absolute left-12 right-12 top-10 h-px bg-border" />
            {months.map(month => (
              <div key={month.key} className="relative z-10 flex w-24 shrink-0 flex-col items-center gap-1">
                <Button
                  variant="ghost"
                  aria-label={`Movimentação ${monthLabel(month.key)}: aportes ${brl(month.totalContributed)}, vendas ${brl(month.totalSold)}`}
                  aria-pressed={open === month.key}
                  title={`Aportes: ${brl(month.totalContributed)} · Vendas: ${brl(month.totalSold)}`}
                  onClick={() => setOpen(open === month.key ? null : month.key)}
                  className={`h-20 w-20 shrink-0 flex-col gap-1 rounded-full border-2 border-border bg-background p-1 tabular-nums hover:bg-muted ${open === month.key ? "ring-2 ring-ring ring-offset-2 ring-offset-background" : ""}`}
                >
                  <span className="flex items-center gap-0.5 text-[11px] font-semibold text-contribution"><ArrowDownLeft className="h-3 w-3 shrink-0" />R$ {compact(month.totalContributed)}</span>
                  <span className="h-px w-12 bg-border" />
                  <span className="flex items-center gap-0.5 text-[11px] font-semibold text-destructive"><ArrowUpRight className="h-3 w-3 shrink-0" />R$ {compact(month.totalSold)}</span>
                </Button>
                <span className="text-[11px] font-medium text-muted-foreground">{monthLabel(month.key)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <Dialog open={open !== null} onOpenChange={value => { if (!value) setOpen(null); }}>
        <DialogContent className="flex max-w-3xl flex-col gap-0 overflow-hidden p-0 sm:p-0">
          <DialogHeader className="shrink-0 border-b border-border p-4 pr-12 text-left sm:p-6 sm:pr-12">
            <DialogTitle>Movimentação da carteira</DialogTitle>
            <DialogDescription>{open === "all" ? "Todo o período" : open ? monthLabel(open) : ""} · Aportes e vendas por mês</DialogDescription>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex items-center gap-2" role="group" aria-label="Tamanho do texto">
              <Button variant="outline" size="icon" className="h-8 w-8" title="Reduzir fonte" aria-label="Reduzir fonte" disabled={fontLevel === 0} onClick={() => setFontLevel(fontLevel - 1)}><Minus className="h-4 w-4" /></Button>
              <span className="w-12 text-center text-xs tabular-nums text-muted-foreground" aria-live="polite">{font.percent}%</span>
              <Button variant="outline" size="icon" className="h-8 w-8" title="Aumentar fonte" aria-label="Aumentar fonte" disabled={fontLevel === MOVEMENT_FONT_LEVELS.length - 1} onClick={() => setFontLevel(fontLevel + 1)}><Plus className="h-4 w-4" /></Button>
            </div>
              <Button variant={showGraph ? "secondary" : "outline"} size="sm" aria-pressed={showGraph} onClick={() => setShowGraph(value => !value)}><ChartNoAxesCombined className="h-4 w-4" />{showGraph ? "Ver movimentações" : "Ver gráfico evolutivo"}</Button>
            </div>
          </DialogHeader>
          <div className={`min-h-0 overflow-y-auto break-words p-4 sm:p-6 ${font.className}`}>
            {showGraph ? <PortfolioEvolutionChart lots={lots} positions={positions} today={today} unavailable={resultUnavailable} /> : <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs tabular-nums">
                <div className="text-contribution">Total aportado<strong className="block text-sm">{brl(selectedSummary?.totalContributed ?? 0)}</strong></div>
                <div className="text-destructive">Total vendido<strong className="block text-sm">{brl(selectedSummary?.totalSold ?? 0)}</strong></div>
                <div>Dividendos + JCP<strong className="block text-sm">{resultUnavailable ? "—" : brl(selectedSummary?.totalPayouts ?? 0)}</strong></div>
              </div>
              <Button variant={showProfit ? "secondary" : "outline"} size="sm" aria-pressed={showProfit} onClick={() => setShowProfit(value => !value)}><TrendingUp className="h-4 w-4" />Lucro obtido</Button>
            </div>
            {payoutsLoading && <p role="status" className="mt-3 text-xs text-muted-foreground">Carregando os proventos recebidos…</p>}
            {payoutsIncomplete && <p role="alert" className="mt-3 text-xs text-destructive">Histórico de proventos incompleto. O resultado ficará indisponível até os dados serem carregados.</p>}
            {showProfit && <div className="border-b border-border py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold">Lucro / prejuízo · saldo de caixa</h4>
                <strong className={`text-sm tabular-nums ${!resultUnavailable && (selectedSummary?.profit ?? 0) >= 0 ? "text-success" : "text-destructive"}`}>{resultUnavailable ? "—" : resultLabel(selectedSummary?.profit ?? 0, selectedSummary?.profitPct ?? null)}</strong>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Vendas − aportes + dividendos e JCP recebidos. Percentual sobre os aportes do período exibido. Não inclui o valor das ações ainda em carteira; saldo negativo não significa, por si só, prejuízo no investimento. Proventos em valores brutos, sem dedução de impostos ou taxas.</p>
            </div>}
            {displayedMonths.length === 0 && <p className="py-4 text-sm text-muted-foreground">Nenhuma movimentação registrada nesta carteira.</p>}
        {displayedMonths.map(month => (
          <div key={month.key} className="mt-3 border-t border-border/60 pt-3 text-xs" role="region" aria-label={`Operações ${monthLabel(month.key)}`}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold">{monthLabel(month.key)}</h4>
              <div className="flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
                <span className="text-contribution">Aportado {brl(month.totalContributed)}</span>
                <span className="text-destructive">Vendido {brl(month.totalSold)}</span>
                <span>Dividendos + JCP {resultUnavailable ? "—" : brl(month.totalPayouts)}</span>
              </div>
            </div>
            {showProfit && <p className={`mb-3 font-semibold tabular-nums ${month.profit >= 0 ? "text-success" : "text-destructive"}`}>Lucro / prejuízo: {resultUnavailable ? "—" : resultLabel(month.profit, month.profitPct)}</p>}
            <ol className="space-y-2">
              {month.events.map((event, index) => {
                const purchase = event.kind === "purchase";
                const saleReturn = event.saleId ? saleResults.get(event.saleId) : undefined;
                return (
                  <li key={index} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border/30 pb-2 last:border-0">
                    <div className="min-w-0 max-w-full">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <time dateTime={event.date} className="text-muted-foreground">{dateLabel(event.date)}</time>
                        <span className={`flex items-center gap-1 ${purchase ? "text-contribution" : "text-destructive"}`}>{purchase ? <ArrowDownLeft className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}{purchase ? "Aporte" : "Venda"}</span>
                        <strong>{event.ticker}</strong>
                      </div>
                      <p className="mt-1 text-muted-foreground">{event.quantity.toLocaleString("pt-BR", { maximumFractionDigits: 6 })} ações × {brl(event.price)}</p>
                      {!purchase && <div className="mt-2 space-y-1">
                        {resultUnavailable || !saleReturn ? <p className="text-muted-foreground">Retorno da venda indisponível até carregar o histórico completo.</p> : <>
                          <p className="text-muted-foreground">Custo vendido: {brl(saleReturn.cost)} · Resultado da venda: {brl(saleReturn.realized)}</p>
                          <p className="text-muted-foreground">Dividendos + JCP proporcionais durante a posse: {brl(saleReturn.payouts)}</p>
                          <p className={`font-semibold tabular-nums ${saleReturn.totalReturn >= 0 ? "text-success" : "text-destructive"}`}>Retorno da venda com proventos: {resultLabel(saleReturn.totalReturn, saleReturn.returnPct)}</p>
                        </>}
                      </div>}
                    </div>
                    <strong className={`tabular-nums ${purchase ? "text-contribution" : "text-destructive"}`}>{brl(event.amount)}</strong>
                  </li>
                );
              })}
            </ol>
            {month.payouts.length > 0 && <div className="mt-3 border-t border-border/60 pt-3">
              <h5 className="mb-2 font-semibold">Proventos recebidos</h5>
              <ol className="space-y-2">{month.payouts.map((payout, index) => <li key={index} className="flex flex-wrap justify-between gap-2">
                <span><time className="text-muted-foreground">{dateLabel(payout.dataPagamento ?? "")}</time> · {payout.ticker} · {payout.tipo}</span>
                <strong className="tabular-nums text-success">{brl(payout.total)}</strong>
              </li>)}</ol>
            </div>}
          </div>
        ))}
            <p className="mt-4 text-xs text-muted-foreground">Retorno por venda = (valor vendido − custo médio das ações vendidas + dividendos e JCP proporcionais recebidos até a venda) ÷ custo vendido. Proventos rateados pelas ações vendidas, em ordem de compra, sem repetição entre vendas; pagamentos posteriores permanecem no mês de recebimento, fora do retorno daquela venda. Valores brutos, sem impostos e taxas.</p>
            </>}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
