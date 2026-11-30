import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ContributionLot } from "@/lib/portfolio-contributions";
import { portfolioMovements, type MovementSale } from "@/lib/portfolio-movements";

const brl = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const compact = (value: number) => value.toLocaleString("pt-BR", { notation: "compact", maximumFractionDigits: 1 });
const dateLabel = (date: string) => date.split("-").reverse().join("/");

export function PortfolioMovementsTimeline({ lots, sales }: { lots: ContributionLot[]; sales: MovementSale[] }) {
  const { events, totalContributed, totalSold } = useMemo(() => portfolioMovements(lots, sales), [lots, sales]);
  const [open, setOpen] = useState<number | null>(null);
  const selected = open === null ? null : events[open];

  return (
    <section aria-label="Movimentação da carteira" className="border-b border-border/60 px-4 py-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Movimentação da carteira</h3>
          <span className="text-xs text-muted-foreground">Todo o período</span>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs tabular-nums">
          <div className="text-contribution"><span className="flex items-center gap-1"><ArrowDownLeft className="h-3 w-3" />Total aportado</span><strong className="text-sm">{brl(totalContributed)}</strong></div>
          <div className="text-destructive"><span className="flex items-center gap-1"><ArrowUpRight className="h-3 w-3" />Total vendido</span><strong className="text-sm">{brl(totalSold)}</strong></div>
        </div>
      </div>
      {events.length === 0 ? <p className="text-xs text-muted-foreground">Nenhuma movimentação registrada nesta carteira.</p> : (
        <div className="overflow-x-auto pb-1">
          <div className="relative flex w-max min-w-full gap-4 px-2">
            <div className="absolute left-10 right-10 top-9 h-px bg-border" />
            {events.map((event, index) => {
              const purchase = event.kind === "purchase";
              const label = purchase ? "Aporte" : "Venda";
              return (
                <div key={`${event.kind}-${index}`} className="relative z-10 flex w-24 shrink-0 flex-col items-center gap-1">
                  <Button
                    variant="ghost"
                    aria-label={`${label} ${event.ticker} em ${dateLabel(event.date)}: ${brl(event.amount)}`}
                    aria-pressed={open === index}
                    title={`${label} · ${event.ticker} · ${dateLabel(event.date)} · ${brl(event.amount)}`}
                    onClick={() => setOpen(open === index ? null : index)}
                    className={`h-[72px] w-[72px] shrink-0 flex-col gap-0 rounded-full border-2 p-1 tabular-nums ${purchase ? "border-contribution bg-contribution/15 text-contribution hover:bg-contribution/25" : "border-destructive bg-destructive/15 text-destructive hover:bg-destructive/25"} ${open === index ? "ring-2 ring-ring ring-offset-2 ring-offset-background" : ""}`}
                  >
                    {purchase ? <ArrowDownLeft className="mb-0.5 h-3 w-3" /> : <ArrowUpRight className="mb-0.5 h-3 w-3" />}
                    <span className="text-[9px]">R$</span>
                    <span className="text-[11px] font-semibold">{compact(event.amount)}</span>
                  </Button>
                  <span className="text-[11px] font-medium">{event.ticker}</span>
                  <span className="text-[10px] text-muted-foreground">{dateLabel(event.date)}</span>
                  <span className={`text-[10px] ${purchase ? "text-contribution" : "text-destructive"}`}>{label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {selected && (
        <div className="mt-3 border-t border-border/60 pt-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span><strong>{selected.kind === "purchase" ? "Aporte" : "Venda"} · {selected.ticker}</strong> · {dateLabel(selected.date)}</span>
            <strong className={`tabular-nums ${selected.kind === "purchase" ? "text-contribution" : "text-destructive"}`}>{brl(selected.amount)}</strong>
          </div>
          <p className="mt-1 text-muted-foreground">{selected.quantity.toLocaleString("pt-BR", { maximumFractionDigits: 6 })} ações × {brl(selected.price)}</p>
        </div>
      )}
    </section>
  );
}