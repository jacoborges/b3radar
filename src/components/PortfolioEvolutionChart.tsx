import { useMemo, useState } from "react";
import { Bar, CartesianGrid, Cell, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { portfolioEvolution, type EvolutionPosition } from "@/lib/portfolio-evolution";
import type { ContributionLot } from "@/lib/portfolio-contributions";

const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const config = {
  contributed: { label: "Novos aportes", color: "var(--contribution)" },
  realized: { label: "Lucro/prejuízo nas vendas", color: "var(--success)" },
  payouts: { label: "Dividendos + JCP recebidos", color: "var(--dividend)" },
  cumulativeContributed: { label: "Aportes acumulados", color: "var(--contribution)" },
  cumulativeResult: { label: "Resultados acumulados", color: "var(--warning)" },
};

export function PortfolioEvolutionChart({ lots, positions, today, unavailable }: { lots: ContributionLot[]; positions: EvolutionPosition[]; today: string; unavailable: boolean }) {
  const [ticker, setTicker] = useState("all");
  const [year, setYear] = useState("all");
  const [accumulated, setAccumulated] = useState(false);
  const rows = useMemo(() => portfolioEvolution(lots, positions, today, ticker === "all" ? "" : ticker), [lots, positions, today, ticker]);
  const years = [...new Set(rows.map(r => r.key.slice(0, 4)))];
  const visibleYears = year === "all" ? years : years.filter(y => y === year);
  const tickers = [...new Set(lots.map(l => l.ticker).concat(positions.map(p => p.ticker)))].sort();
  return <section aria-label="Gráfico evolutivo" className="space-y-4">
    <div className="flex flex-wrap gap-2">
      <Select value={ticker} onValueChange={value => { setTicker(value); setYear("all"); }}>
        <SelectTrigger aria-label="Ativo do gráfico" className="w-40"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="all">Toda a carteira</SelectItem>{tickers.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
      </Select>
      <Select value={year} onValueChange={setYear}>
        <SelectTrigger aria-label="Ano do gráfico" className="w-36"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="all">Todos os anos</SelectItem>{years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
      </Select>
      <div className="flex gap-1" role="group" aria-label="Período do gráfico">
        <Button size="sm" variant={!accumulated ? "secondary" : "ghost"} aria-pressed={!accumulated} onClick={() => setAccumulated(false)}>Mensal</Button>
        <Button size="sm" variant={accumulated ? "secondary" : "ghost"} aria-pressed={accumulated} onClick={() => setAccumulated(true)}>Acumulado</Button>
      </div>
    </div>
    {unavailable ? <p className="text-sm text-muted-foreground">O gráfico ficará disponível após carregar o histórico completo.</p> : <>
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
        <span className="text-contribution">● {accumulated ? "Aportes acumulados" : "Novos aportes"}</span>
        <span className={accumulated ? "text-warning" : "text-success"}>● {accumulated ? "Resultados acumulados" : "Lucro nas vendas"}</span>
        {!accumulated && <><span className="text-destructive">● Prejuízo nas vendas</span><span className="text-dividend">● Dividendos + JCP</span></>}
      </div>
      {visibleYears.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma movimentação neste período.</p>}
      {visibleYears.map(y => {
        const data = rows.filter(r => r.key.startsWith(y));
        return <div key={y} className="border-t border-border pt-4" role="region" aria-label={`Evolução ${y}`}>
          <h4 className="mb-2 text-sm font-semibold">{y}</h4>
          <div className="overflow-x-auto">
            <ChartContainer config={config} className="h-64 min-w-0 w-full aspect-auto sm:h-72">
              <ComposedChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }} accessibilityLayer>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="key" tickFormatter={(key: string) => MONTHS[Number(key.slice(5)) - 1] ?? key} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={(value: number) => value.toLocaleString("pt-BR", { notation: "compact" })} tickLine={false} axisLine={false} />
                <ReferenceLine y={0} stroke="var(--border)" />
                <ChartTooltip content={<ChartTooltipContent formatter={(value, name) => <span>{config[String(name) as keyof typeof config]?.label ?? String(name)}: <strong>{brl(Number(value))}</strong></span>} />} />
                {accumulated && <Line dataKey="cumulativeContributed" stroke="var(--contribution)" strokeWidth={2} dot={false} isAnimationActive={false} />}
                {accumulated && <Line dataKey="cumulativeResult" stroke="var(--warning)" strokeWidth={2} dot={false} isAnimationActive={false} />}
                {!accumulated && <Bar dataKey="contributed" fill="var(--contribution)" radius={[3, 3, 0, 0]} isAnimationActive={false} />}
                {!accumulated && <Bar dataKey="realized" fill="var(--success)" radius={[3, 3, 0, 0]} isAnimationActive={false}>{data.map(row => <Cell key={row.key} fill={row.realized < 0 ? "var(--destructive)" : "var(--success)"} />)}</Bar>}
                {!accumulated && <Bar dataKey="payouts" fill="var(--dividend)" radius={[3, 3, 0, 0]} isAnimationActive={false} />}
              </ComposedChart>
            </ChartContainer>
          </div>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums"><span className="text-contribution">Aportes no ano: {brl(data.reduce((s, r) => s + r.contributed, 0))}</span><span>Resultado no ano: {brl(data.reduce((s, r) => s + r.result, 0))}</span></p>
        </div>;
      })}
      <p className="text-xs text-muted-foreground">Resultados = diferença entre venda e custo médio das ações vendidas + proventos no mês do pagamento, contados uma única vez. Aportes são compras brutas; não é possível distinguir dinheiro novo de reinvestimento sem registrar entradas de caixa. Acumulados continuam entre anos. Valores brutos, sem impostos e taxas; não inclui valorização de posições abertas.</p>
    </>}
  </section>;
}