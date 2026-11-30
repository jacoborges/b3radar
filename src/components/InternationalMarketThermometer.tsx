import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Globe2, HelpCircle, RefreshCw, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMarketIndices } from "@/components/MarketIndicesList";
import { useMacroSeries } from "@/hooks/use-macro";
import { internationalSentiment, isRecentQuote } from "@/lib/international-sentiment";

const pending = [
  { name: "CDS Brasil · 5 anos", detail: "Seguro soberano em pontos-base; alta significa proteção mais cara. Sem cotação licenciada confirmada.", url: "https://www.spglobal.com/marketintelligence/" },
  { name: "S&P Brazil BMI / Brazil 40", detail: "Benchmarks internacionais; não substituídos pelo S&P Brazil ADR existente.", url: "https://www.spglobal.com/spdji/" },
  { name: "Dow Jones Brazil Titans 20 ADR", detail: "Índice oficial distinto da cesta de quatro empresas usada acima.", url: "https://www.spglobal.com/spdji/" },
  { name: "Cupom cambial · DDI", detail: "Juro em dólar no Brasil. Sem série diária confirmada integrada.", url: "https://www.b3.com.br/pt_br/market-data-e-indices/" },
  { name: "Inclinação da curva · DI Futuro", detail: "Diferença entre juros longos e curtos; não é a Selic. Sem vértices simultâneos confirmados.", url: "https://www.b3.com.br/pt_br/market-data-e-indices/" },
  { name: "Volatilidade implícita · USD/BRL", detail: "Risco das opções de câmbio; não é o VIX. Sem cotação confirmada integrada.", url: "https://www.b3.com.br/pt_br/market-data-e-indices/" },
];

const format = (n: number | null) => n == null ? "Sem dados" : `${n > 0 ? "+" : ""}${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

export function InternationalMarketThermometer() {
  const q = useMarketIndices();
  const macro = useMacroSeries();
  const [refreshing, setRefreshing] = useState(false);
  const reference = q.data?.updatedAt ?? "";
  const result = internationalSentiment(q.data?.rows ?? [], reference);
  const embi = macro.data?.find((s) => s.code === "risco_pais");
  const riskRecent = isRecentQuote(embi?.lastDate, reference);
  const tone = result.score == null ? "text-muted-foreground" : result.score >= 65 ? "text-success" : result.score <= 35 ? "text-destructive" : "text-warning";
  const refresh = async () => {
    setRefreshing(true);
    try { await Promise.all([q.refetch(), macro.refetch()]); } finally { setRefreshing(false); }
  };

  return (
    <section aria-labelledby="international-heading" className="space-y-4 border-y border-border py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2"><Globe2 className="h-5 w-5 text-primary" /><h2 id="international-heading" className="text-lg font-semibold">Termômetro internacional da B3</h2></div>
        <Button variant="outline" size="sm" onClick={refresh} disabled={refreshing || q.isFetching} className="gap-2"><RefreshCw className={`h-4 w-4 ${refreshing || q.isFetching ? "animate-spin" : ""}`} />Atualizar termômetro</Button>
      </div>
      <div className="grid gap-5 md:grid-cols-[1fr_1.3fr]">
        <div className="min-w-0 space-y-3">
          <div className="flex items-baseline gap-3"><strong className={`text-4xl tabular-nums ${tone}`}>{result.score ?? "—"}<span className="text-sm text-muted-foreground"> / 100</span></strong><span className={`text-sm font-medium ${tone}`}>{q.isLoading ? "Carregando…" : result.label}</span></div>
          <div role="meter" aria-label="Percepção internacional indicativa" aria-valuemin={0} aria-valuemax={100} {...(result.score == null ? {} : { "aria-valuenow": result.score })} aria-valuetext={result.label} className="flex h-3 overflow-hidden rounded-sm bg-muted">
            {Array.from({ length: 20 }, (_, i) => <div key={i} className={`flex-1 border-r border-background last:border-0 ${result.score == null || i * 5 >= result.score ? "bg-muted" : i < 7 ? "bg-destructive" : i < 13 ? "bg-warning" : "bg-success"}`} />)}
          </div>
          <div className="flex justify-between text-[11px] text-muted-foreground"><span>Aversão ao risco</span><span>Misto</span><span>Favorável</span></div>
          <p className="text-xs text-muted-foreground">Leitura indicativa de preços, não fluxo estrangeiro, pesquisa de opinião ou recomendação. Cobertura: {result.coverage}% dos pesos.</p>
          <details className="text-xs text-muted-foreground"><summary className="cursor-pointer text-foreground">Critérios e limites da leitura</summary><p className="mt-2 leading-relaxed">Variação diária dos ETFs Brasil (45%), ADRs (30%), dólar/real (15%, sinal invertido) e VIX (10%, sinal invertido). Cada bloco usa a média dos dados disponíveis. Movimento de 2% satura o sinal; no VIX, 5%. Os pesos disponíveis são normalizados. Exige dois blocos e 60% dos pesos. Sem data ou com referência superior a 7 dias, o dado fica fora. BRZU não entra; PBR e PBR.A contam como uma empresa. Sessões dos EUA e Brasil podem diferir. CDS, EMBI e ratings não entram no número. ETFs são aproximações dos benchmarks, não suas pontuações oficiais.</p></details>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          {result.blocks.map((b) => <div key={b.name} className="border-b border-border pb-3"><div className="flex items-center gap-1 text-xs text-muted-foreground">{b.name}<span title={b.inverse ? "Alta reduz o sinal favorável; queda aumenta." : "Alta aumenta o sinal favorável; queda reduz."}><HelpCircle className="h-3 w-3" aria-hidden /></span></div><div className={`mt-1 text-xl font-medium tabular-nums ${b.change == null ? "text-muted-foreground" : (b.inverse ? b.change <= 0 : b.change >= 0) ? "text-success" : "text-destructive"}`}>{format(b.change)}</div><div className="mt-1 text-[11px] text-muted-foreground">Peso {b.weight}% · {b.change == null ? "sem referência recente" : "variação diária"}</div></div>)}
        </div>
      </div>
      {q.isError && <p className="text-sm text-destructive">Não foi possível atualizar as cotações internacionais.</p>}
      <div className="border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">Risco soberano e confiança estrutural</h3><Button asChild variant="ghost" size="sm"><Link to="/macro">Dados macroeconômicos <ExternalLink className="ml-2 h-3 w-3" /></Link></Button></div>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm"><span>EMBI+ Brasil</span><strong className="tabular-nums">{embi?.lastValue == null ? "Sem dados" : `${embi.lastValue.toLocaleString("pt-BR")} pb`}</strong><span className={`text-xs ${riskRecent ? "text-muted-foreground" : "text-warning"}`}>{embi?.lastDate ? `Referência ${new Date(`${embi.lastDate}T12:00:00Z`).toLocaleDateString("pt-BR")} · ${riskRecent ? "recente" : "histórico — não representa o risco atual"}` : "Referência indisponível"}</span></div>
        <p className="mt-1 text-xs text-muted-foreground">Fonte: Ipeadata / J.P. Morgan, catálogo macroeconômico. Prêmio da dívida externa sobre títulos americanos; alta indica maior risco exigido. Reconsultar o catálogo não cria uma nova observação na fonte.</p>
        {macro.isError && <p className="mt-1 text-xs text-destructive">Risco-país indisponível nesta consulta.</p>}
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs"><span className="text-muted-foreground">Ratings · notas atuais não confirmadas:</span>{[{ name: "S&P", url: "https://www.spglobal.com/ratings/" }, { name: "Moody’s", url: "https://www.moodys.com/" }, { name: "Fitch", url: "https://www.fitchratings.com/" }].map((a) => <a key={a.name} href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary underline underline-offset-4">{a.name}<ExternalLink className="h-3 w-3" /></a>)}</div>
      </div>
      <details className="border-t border-border pt-3 text-xs"><summary className="cursor-pointer font-medium">Indicadores do documento ainda sem fonte integrada confirmada</summary><div className="mt-3 grid gap-3 sm:grid-cols-2">{pending.map((p) => <div key={p.name} className="min-w-0 border-b border-border pb-2"><a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary">{p.name}<ExternalLink className="h-3 w-3 shrink-0" /></a><p className="mt-1 leading-relaxed text-muted-foreground">{p.detail}</p></div>)}</div></details>
      <p className="text-[11px] text-muted-foreground">Cotações: TradingView, sujeitas a atraso e sessões diferentes · consulta {q.data ? new Date(reference).toLocaleString("pt-BR") : "pendente"}. A data de cada instrumento aparece na lista abaixo.</p>
    </section>
  );
}