import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ContributionLot } from "@/lib/portfolio-contributions";
import { monthlyPortfolioMovements, type MovementSale } from "@/lib/portfolio-movements";

const brl = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const compact = (value: number) => value.toLocaleString("pt-BR", { notation: "compact", maximumFractionDigits: 1 });
const dateLabel = (date: string) => date.split("-").reverse().join("/");
const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const monthLabel = (key: string) => `${MONTHS[Number(key.slice(5, 7)) - 1]} / ${key.slice(0, 4)}`;

export function PortfolioMovementsTimeline({ lots, sales }: { lots: ContributionLot[]; sales: MovementSale[] }) {
  const { months, totalContributed, totalSold } = useMemo(() => monthlyPortfolioMovements(lots, sales), [lots, sales]);
  const [open, setOpen] = useState<string | null>(null);
  const displayedMonths = open === "all" ? months : months.filter(month => month.key === open);

  return (
    <section aria-label="Movimentação da carteira" className="border-b border-border/60 px-4 py-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3>
            <Button variant="ghost" className="h-auto gap-1.5 p-0 text-sm font-semibold hover:bg-transparent" aria-expanded={open !== null} aria-controls="portfolio-movement-details" onClick={() => setOpen(open === null ? "all" : null)}>
              {open === null ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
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
      <div id="portfolio-movement-details">
        {displayedMonths.map(month => (
          <div key={month.key} className="mt-3 border-t border-border/60 pt-3 text-xs" role="region" aria-label={`Operações ${monthLabel(month.key)}`}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold">{monthLabel(month.key)}</h4>
              <div className="flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
                <span className="text-contribution">Aportado {brl(month.totalContributed)}</span>
                <span className="text-destructive">Vendido {brl(month.totalSold)}</span>
              </div>
            </div>
            <ol className="space-y-2">
              {month.events.map((event, index) => {
                const purchase = event.kind === "purchase";
                return (
                  <li key={index} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border/30 pb-2 last:border-0">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <time dateTime={event.date} className="text-muted-foreground">{dateLabel(event.date)}</time>
                        <span className={`flex items-center gap-1 ${purchase ? "text-contribution" : "text-destructive"}`}>{purchase ? <ArrowDownLeft className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}{purchase ? "Aporte" : "Venda"}</span>
                        <strong>{event.ticker}</strong>
                      </div>
                      <p className="mt-1 text-muted-foreground">{event.quantity.toLocaleString("pt-BR", { maximumFractionDigits: 6 })} ações × {brl(event.price)}</p>
                    </div>
                    <strong className={`tabular-nums ${purchase ? "text-contribution" : "text-destructive"}`}>{brl(event.amount)}</strong>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}
