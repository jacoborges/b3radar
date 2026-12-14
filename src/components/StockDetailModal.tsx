import { PublicMarketDataPanel } from "@/components/PublicMarketDataPanel";
import { cmaTopChartUrl, tradingViewChartUrl } from "@/lib/chart-urls";
import { useChartMobile } from "@/hooks/use-chart-mobile";
import { ChartHoldingSummary } from "@/components/ChartHoldingSummary";
import { useMemo, useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { fetchAltDividends, fetchAltFundamentals } from "@/lib/alt-data.functions";
import { fillMissingDividendYears } from "@/lib/providers/merge";
import { recordUsage } from "@/lib/provider-usage";
import { RefreshCw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import type { Stock } from "@/lib/stocks-data";
import { sectorLabel } from "@/lib/sector-label";
import { computeDividendStats, SELIC } from "@/lib/stocks-data";
import { INDICATORS, FUNDAMENTAL_KEYS } from "@/lib/indicators";
import { pvpFairCell, PVP_FAIR_TIP, PVP_FAIR_SHORT, PVP_FAIR_TECNICA } from "@/lib/pvp-fair";
import { DetailPayoutTimeline } from "@/components/DetailPayoutTimeline";
import { useTickerData } from "@/hooks/use-ticker-data";
import { usePriceHistory } from "@/hooks/use-price-history";
import { useTickerFundamentals } from "@/hooks/use-ticker-fundamentals";
import { useAnalystConsensus } from "@/hooks/use-consensus";
import { useTradingViewTechnical } from "@/hooks/use-tradingview";
import {
  RATING_META,
  formatScore,
  isConsensusAvailable,
} from "@/lib/consensus-rating";
import {
  TV_TIMEFRAMES,
  isTvAvailable,
  type TvTimeframe,
} from "@/lib/tradingview-rating";
import { InfoTip } from "./InfoTip";
import { HistoryChartButton } from "./IndicatorHistoryDialog";
import { DebtSemaphore } from "./DebtSemaphore";
import { PrecoTetoPanel } from "./PrecoTetoPanel";
import { GrahamPanel } from "./GrahamPanel";
import { PrecoTetoProjetivoPanel } from "./PrecoTetoProjetivoPanel";
import { ValuationPanel } from "./ValuationPanel";
import { ValuationDdmPanel } from "./ValuationDdmPanel";
import { isSetorFinanceiroNome } from "@/lib/valuation-ddm";
import { MarketAnalysisDialog } from "./MarketAnalysisDialog";



import {
  DividendStackedChart,
  DividendVsSelicChart,
  PriceVsSelicChart,
} from "./DividendChart";
import { DividendIntelligencePanel } from "./DividendIntelligencePanel";
import { MacroSensitivityPanel } from "./MacroSensitivityPanel";
import { TrendingDown, TrendingUp } from "lucide-react";

interface Props {
  stock: Stock | null;
  onClose: () => void;
}

export function StockDetailModal({ stock: baseStock, onClose }: Props) {
  const ticker = baseStock?.ticker ?? null;
  const [chartLoaded, setChartLoaded] = useState(false);
  const mobile = useChartMobile();
  const headerRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [chartElement, setChartElement] = useState<HTMLDivElement | null>(null);
  const queryClient = useQueryClient();
  const { proventos, isLoading, isFetching } = useTickerData(ticker);
  const {
    data: liveFund,
    isLoading: fundLoading,
    isFetching: fundFetching,
  } = useTickerFundamentals(ticker);
  const { data: priceHistory } = usePriceHistory(ticker, !!ticker);
  const altFundFn = useServerFn(fetchAltFundamentals);
  const { data: altFund } = useQuery({
    queryKey: ["alt-fundamentals", ticker],
    queryFn: async () => {
      const res = await altFundFn({ data: { ticker: ticker! } });
      recordUsage({ bolsai: res.requests }, res.bolsaiRemaining != null ? { bolsai: res.bolsaiRemaining } : {});
      return res;
    },
    enabled: !!ticker,
    staleTime: 6 * 60 * 60 * 1000,
    retry: false,
  });


  const altDivFn = useServerFn(fetchAltDividends);
  const { data: altDiv } = useQuery({
    queryKey: ["alt-dividends", ticker],
    queryFn: async () => {
      const res = await altDivFn({ data: { ticker: ticker! } });
      recordUsage({ bolsai: res.requests }, res.bolsaiRemaining != null ? { bolsai: res.bolsaiRemaining } : {});
      return res;
    },
    enabled: !!ticker && !!proventos,
    staleTime: 24 * 60 * 60 * 1000,
    retry: false,
  });
  // Modo híbrido: anos sem proventos na B3 são completados pela Bolsai (sem duplicar anos oficiais).
  const { historicoFinal, anosCompletados } = useMemo(() => {
    const oficial = proventos?.historico ?? null;
    if (!altDiv?.years?.length) return { historicoFinal: oficial, anosCompletados: [] as number[] };
    const anoAtual = new Date().getUTCFullYear();
    const janela = Array.from({ length: 6 }, (_, i) => anoAtual - 5 + i);
    const { rows, filledYears } = fillMissingDividendYears(
      oficial,
      altDiv.years,
      (a) => ({ year: a.year, dividendo: a.dividendo, jcp: a.jcp, selicMediaPonderada: SELIC[a.year] ?? 12, precoMedio: 0 }),
      janela,
    );
    return { historicoFinal: filledYears.length ? rows : oficial, anosCompletados: filledYears.sort() };
  }, [proventos, altDiv]);

  useEffect(() => {
    setChartLoaded(false);
  }, [ticker]);

  const mergedStock: Stock | null = useMemo(() => {
    if (!baseStock) return null;
    const stock = baseStock;
    const historico = historicoFinal;

    const provisionados = proventos?.provisionados ?? null;

    // Merge fundamentalistas: sempre priorizar Fundamentus (baseStock já vem do snapshot).
    // brapi não sobrescreve mais nenhum campo fundamentalista nem preço/valor de mercado/liquidez.
    const merged: Stock = { ...stock, precosAnuais: [], anosPrecoAcimaSelic: 0 };

    // Sobrescreve campos numéricos com os dados ao vivo do detalhes.php quando disponíveis.
    const f = liveFund?.fields;
    if (f) {
      if (f.preco != null) merged.preco = f.preco;
      if (f.pl != null) merged.pl = f.pl;
      if (f.pvp != null) merged.pvp = f.pvp;
      if (f.dy != null) merged.dy = f.dy;
      if (f.roe != null) merged.roe = f.roe;
      if (f.roic != null) merged.roic = f.roic;
      if (f.margemLiquida != null) merged.margemLiquida = f.margemLiquida;
      if (f.margemEbit != null) merged.margemEbit = f.margemEbit;
      if (f.divBrutaPatrimonio != null)
        merged.divBrutaPatrimonio = f.divBrutaPatrimonio;
      if (f.liquidezCorrente != null) merged.liquidezCorrente = f.liquidezCorrente;
      if (f.cagrLucros5a != null) merged.cagrLucros5a = f.cagrLucros5a;
      if (f.valorMercado != null) merged.valorMercado = f.valorMercado;
      if (f.liquidezDiaria != null) merged.liquidezDiaria = f.liquidezDiaria;
    }

    // Modo híbrido: Bolsai preenche apenas indicadores que ficaram vazios.
    const a = altFund?.fields;
    if (a) {
      const keys = ["pl", "pvp", "dy", "roe", "roic", "margemLiquida", "margemEbit", "divBrutaPatrimonio", "liquidezCorrente", "valorMercado"] as const;
      const target = merged as unknown as Record<string, unknown>;
      for (const k of keys) {
        const cur = target[k];
        if ((cur == null || (typeof cur === "number" && !Number.isFinite(cur))) && a[k] != null) target[k] = a[k];
      }
    }

    if (historico && historico.length > 0) {
      const stats = computeDividendStats(historico, merged.preco);
      merged.dividendos = stats.dividendos;
      merged.anosComProventos = stats.anosComProventos;
      merged.dividendosRecorrentes = stats.dividendosRecorrentes;
      merged.anosYieldAcimaSelic = stats.anosYieldAcimaSelic;
    }
    if (provisionados) {
      merged.proventosProvisionados = provisionados;
    }

    // Série real de preços (Yahoo Finance) substitui a série sintética.
    const reais = priceHistory?.anos ?? [];
    if (priceHistory?.fonte === "b3" || priceHistory?.error) { merged.precosAnuais = []; merged.anosPrecoAcimaSelic = 0; }
    if (reais.length > 0) {
      merged.precosAnuais = reais.map((p) => {
        const selic = SELIC[p.year] ?? 12;
        return {
          year: p.year,
          precoInicio: p.precoInicio,
          precoFim: p.precoFim,
          valorizacao: p.valorizacao,
          selicMediaPonderada: selic,
          bateuSelic: p.valorizacao > selic,
        };
      });
      const anoAtual = new Date().getUTCFullYear();
      merged.anosPrecoAcimaSelic = merged.precosAnuais.filter(
        (p) => p.year < anoAtual && p.bateuSelic,
      ).length;
    }
    return merged;
  }, [baseStock, proventos, historicoFinal, liveFund, altFund, priceHistory]);
  const stock = mergedStock;

  const proventosOk = !!historicoFinal;
  const altFilledCount = altFund?.fields
    ? (["pl", "pvp", "dy", "roe", "margemLiquida", "margemEbit", "divBrutaPatrimonio"] as const).filter(
        (k) => altFund.fields?.[k] != null && liveFund?.fields?.[k] == null,
      ).length
    : 0;
  const hybridNote = [
    altFilledCount > 0 ? `${altFilledCount} indicador(es) completado(s) pela Bolsai` : null,
    anosCompletados.length ? `proventos de ${anosCompletados.join(", ")} completados pela Bolsai` : null,
  ].filter(Boolean).join(" · ");
  const liveOk = !!liveFund?.fields;
  const liveTime = liveFund?.updatedAt
    ? new Date(liveFund.updatedAt).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;
  const sourceLabel = fundLoading
    ? "Atualizando fundamentos…"
    : liveOk
      ? liveFund?.fonte === "cvm" ? `Fundamentos CVM anuais · ${liveFund.updatedAt.slice(0,10)} (campos complementares: Fundamentus) · Proventos: B3` : `Fundamentos: Fundamentus (ao vivo${liveTime ? ` · ${liveTime}` : ""}) · Proventos: ${proventosOk ? "B3" : "—"}`
      : isLoading
        ? "Carregando dados reais…"
        : proventosOk
          ? "Fundamentos + Preço: Fundamentus · Proventos: B3"
          : "Fundamentos + Preço: Fundamentus (offline)";
  const sourceLabelFull = hybridNote ? `${sourceLabel} · Híbrido: ${hybridNote}` : sourceLabel;

  // Carimbo do cache: momento em que os dados guardados deste ativo foram atualizados.
  const cachedAtLabel = useMemo(() => {
    if (!ticker) return null;
    const keys = [
      ["fundamentus-ticker", ticker],
      ["proventos", ticker],
      ["price-history", ticker],
    ];
    const times = keys
      .map((k) => queryClient.getQueryState(k)?.dataUpdatedAt ?? 0)
      .filter((t) => t > 0);
    if (times.length === 0) return null;
    return new Date(Math.max(...times)).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticker, queryClient, liveFund, proventos, priceHistory, isFetching, fundFetching]);

  const refreshTicker = () => {
    if (!ticker) return;
    void queryClient.invalidateQueries({
      predicate: (q) => q.queryKey.some((part) => part === ticker),
      refetchType: "active",
    });
  };



  const [chartSource, setChartSource] = useState<"tv" | "cma">("tv");
  useEffect(() => setChartSource("tv"), [ticker]);
  useEffect(() => {
    if (!mobile || !ticker) return;
    const chart = chartElement;
    const dialog = chart?.closest<HTMLElement>('[role="dialog"]');
    if (!chart || !dialog) return;
    const update = () => {
      const top = chart.getBoundingClientRect().top - dialog.getBoundingClientRect().top + dialog.scrollTop;
      const bottomPadding = parseFloat(getComputedStyle(dialog).paddingBottom) + 12;
      const height = (window.visualViewport?.height ?? window.innerHeight) - top - bottomPadding;
      chart.style.setProperty("--detail-chart-height", `${Math.max(80, height)}px`);
    };
    const observer = new ResizeObserver(update);
    if (headerRef.current) observer.observe(headerRef.current);
    if (toolbarRef.current) observer.observe(toolbarRef.current);
    window.visualViewport?.addEventListener("resize", update);
    window.addEventListener("resize", update);
    update();
    return () => {
      observer.disconnect();
      window.visualViewport?.removeEventListener("resize", update);
      window.removeEventListener("resize", update);
    };
  }, [mobile, ticker, chartElement]);
  const chartUrl = useMemo(() => {
    if (!ticker) return "";
    return tradingViewChartUrl(ticker, { mobile, allowSymbolChange: true });
  }, [ticker, mobile]);

  return (
    <Dialog open={!!stock} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="stock-detail-screen max-w-6xl border-border/60">
        {stock && (
          <>
            <DialogHeader ref={headerRef}>
              <DialogTitle className="flex min-w-0 flex-wrap items-center gap-2 pr-8 text-base sm:gap-3 sm:text-2xl">
                {!mobile && ticker && <ChartHoldingSummary ticker={ticker} balanceamento={false} />}
                <span className="font-mono text-primary">{stock.ticker}</span>
                <MarketAnalysisDialog
                  ticker={stock.ticker}
                  nome={stock.nome}
                  setor={stock.setor}
                />
                <Badge variant="outline" className="border-border/60">
                  {stock.tipo}
                </Badge>
                <Badge
                  variant="outline"
                  className="border-border/60 text-muted-foreground"
                >
                  {sectorLabel(stock.setor)}
                </Badge>
                <Badge
                  variant="outline"
                  className="ml-auto border-border/60 text-xs font-normal text-muted-foreground"
                  title={
                    isFetching || fundFetching
                      ? "Atualizando dados oficiais…"
                      : "Dados oficiais consultados sob demanda"
                  }
                >
                  {(isFetching && !isLoading) || (fundFetching && !fundLoading) ? "↻ " : ""}
                  {sourceLabelFull}
                </Badge>
              </DialogTitle>
              <DialogDescription className="mt-1 flex min-w-0 flex-wrap items-center gap-2 text-xs sm:gap-3 sm:text-base">
                <span>{stock.nome}</span>
                <span className="flex items-center gap-2 text-xs">
                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent(`${stock.nome} relações com investidores proventos`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    RI da empresa ↗
                  </a>
                  <a
                    href={`https://www.rad.cvm.gov.br/ENET/frmConsultaExternaCVM.aspx`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    Comunicados CVM ↗
                  </a>
                </span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  {cachedAtLabel && <span>Atualizado em {cachedAtLabel}</span>}
                  <button
                    type="button"
                    onClick={refreshTicker}
                    disabled={isFetching || fundFetching}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border/60 px-2 py-1 text-xs font-medium hover:bg-muted/50 disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isFetching || fundFetching ? "animate-spin" : ""}`}
                    />
                    Atualizar
                  </button>
                </span>
              </DialogDescription>
            </DialogHeader>

            <section className="stock-detail-chart-section mt-4 min-w-0 rounded-xl border border-border/60 bg-card p-2 sm:p-4">
              <div ref={toolbarRef} className="mb-3 grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:flex sm:flex-wrap sm:justify-between">
                <h2 className="col-span-2 flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Gráfico — {chartSource === "cma" ? "CMA TopChart (tempo real)" : "TradingView"}
                  {ticker && <ChartHoldingSummary ticker={ticker} />}
                </h2>
                <span className="col-span-2 flex shrink-0 gap-1">
                  <Button type="button" size="sm" variant={chartSource === "tv" ? "default" : "outline"} onClick={() => { setChartLoaded(false); setChartSource("tv"); }}>TradingView</Button>
                  <Button type="button" size="sm" variant={chartSource === "cma" ? "default" : "outline"} onClick={() => { setChartLoaded(false); setChartSource("cma"); }}>Tempo real</Button>
                </span>
              </div>
              <div ref={setChartElement} className="stock-detail-chart relative mx-auto aspect-video max-h-[70dvh] w-full min-w-0 overflow-hidden rounded-lg border border-border/40 bg-background landscape:max-h-[80dvh]">
                {!chartLoaded && (
                  <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
                    Carregando gráfico…
                  </div>
                )}
                {chartUrl && (
                  <iframe
                    key={chartSource + chartUrl}
                    title={`Gráfico ${chartSource === "cma" ? "CMA" : "TradingView"} ${ticker}`}
                    src={chartSource === "cma" && ticker ? cmaTopChartUrl(ticker) : chartUrl}
                    className="h-full w-full border-0"
                    allow="clipboard-write; fullscreen"
                    referrerPolicy="origin-when-cross-origin"
                    onLoad={() => setChartLoaded(true)}
                  />
                )}
              </div>
            </section>

            {ticker && <PublicMarketDataPanel ticker={ticker} />}
            <section className="mt-8 rounded-xl border border-border/60 bg-card p-4">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Dados e Indicadores Fundamentalistas
              </h2>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <PriceCard label="Preço" value={`R$ ${stock.preco.toFixed(2)}`} />
                <PriceCard
                  label="Variação Dia"
                  value={`${stock.variacaoDia >= 0 ? "+" : ""}${stock.variacaoDia.toFixed(2)}%`}
                  positive={stock.variacaoDia >= 0}
                />
                <PriceCard
                  label="Valor de Mercado"
                  value={`R$ ${stock.valorMercado.toFixed(1)} bi`}
                />
                <PriceCard
                  label="Liq. Diária"
                  value={`R$ ${stock.liquidezDiaria.toFixed(0)} mi`}
                />
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <HistoryCard
                  label="Fech. D-1 (ontem)"
                  preco={stock.precoD1}
                  variacao={stock.varD1}
                />
                <HistoryCard
                  label="D-7 (semana)"
                  preco={stock.precoD7}
                  variacao={stock.varD7}
                />
                <HistoryCard
                  label="D-30 (mês)"
                  preco={stock.precoD30}
                  variacao={stock.varD30}
                />
              </div>

              <div className="mt-6 rounded-lg border border-border/60 bg-background p-4">
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Indicadores Fundamentais
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {FUNDAMENTAL_KEYS.map((k) => {
                    const ind = INDICATORS[k];
                    const val = stock[k as keyof Stock] as number;
                    return (
                      <div
                        key={k}
                        className="rounded-md border border-border/40 bg-card p-3"
                      >
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          {ind.label}
                          <InfoTip
                            title={ind.short}
                            fundamentalista={ind.fundamentalista}
                            tecnica={ind.tecnica}
                          />
                          {ind.history && (
                            <HistoryChartButton
                              ticker={stock.ticker}
                              kind={ind.history}
                              historico={historicoFinal}
                              label={ind.label}
                            />
                          )}
                        </div>
                        <div className="mt-1 font-mono text-base font-semibold">
                          {ind.format(val)}
                        </div>
                        {k === "pvp" && (() => {
                          const c = pvpFairCell(stock.preco, stock.pvp);
                          return (
                            <div className="mt-1 flex items-center gap-1 text-xs">
                              <span className="text-muted-foreground">Preço justo (P/VP=1):</span>
                              <span className={`font-mono font-semibold ${c.cls}`}>{c.text === "—" ? "—" : `R$ ${c.text}`}</span>
                              <InfoTip title={PVP_FAIR_SHORT} fundamentalista={PVP_FAIR_TIP} tecnica={PVP_FAIR_TECNICA} />
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })}
                </div>
              </div>

              <DebtSemaphore divPL={stock.divBrutaPatrimonio} />

              <GrahamPanel preco={stock.preco} pl={stock.pl} pvp={stock.pvp} />

              <PrecoTetoPanel
                ticker={stock.ticker}
                nome={stock.nome}
                precoAtual={stock.preco}
                historico={historicoFinal}
              />

              <PrecoTetoProjetivoPanel
                ticker={stock.ticker}
                nome={stock.nome}
                precoAtual={stock.preco}
                historico={historicoFinal}
              />

              {isSetorFinanceiroNome(stock.setor) && (
                <ValuationDdmPanel
                  ticker={stock.ticker}
                  nome={stock.nome}
                  precoAtual={stock.preco}
                  roe={stock.roe}
                  historico={historicoFinal}
                />
              )}

              <ValuationPanel ticker={stock.ticker} precoAtual={stock.preco} />






              <div className="mt-4 rounded-lg border border-border/60 bg-background p-4">
                <div className="mb-2 flex items-center gap-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                    Dividendos + JCP — ano atual e últimos dez anos
                  </h3>
                  <InfoTip
                    title="Dividendos e JCP"
                    fundamentalista="Dividendo é lucro distribuído após impostos (isento para o investidor PF). JCP é remunerado como despesa financeira e sofre IR de 15% na fonte. Ambos compõem o retorno em proventos."
                    tecnica="Séries consistentes e crescentes de proventos costumam sustentar tendências de alta de longo prazo — 'ações de renda'."
                  />
                  <HistoryChartButton
                    ticker={stock.ticker}
                    kind="proventos"
                    historico={historicoFinal}
                    label="Dividendos + JCP"
                  />
                  <span className="ml-auto text-[11px] text-muted-foreground">
                    ano corrente parcial
                  </span>
                </div>
                <DividendStackedChart data={stock.dividendos} />
              </div>

              <div className="mt-4 rounded-lg border border-border/60 bg-background p-4">
                <div className="mb-2 flex items-center gap-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                    Yield da ação vs. Selic média ponderada
                  </h3>
                  <InfoTip
                    title="Yield vs. Selic"
                    fundamentalista="Compara o yield de proventos do ano (proventos ÷ preço médio) com a Selic média ponderada. Barras verdes: proventos superaram a Selic; vermelhas: ficaram abaixo."
                    tecnica="Yield persistentemente abaixo da Selic tende a pressionar o preço da ação — juro básico é o principal 'concorrente' da renda variável."
                  />
                  <HistoryChartButton
                    ticker={stock.ticker}
                    kind="dy"
                    historico={historicoFinal}
                    label="Yield vs. Selic"
                  />
                </div>
                <DividendVsSelicChart data={stock.dividendos} />
              </div>

              <div className="mt-4 rounded-lg border border-border/60 bg-background p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                    Valorização anual do ativo vs. Selic ponderada
                  </h3>
                  <InfoTip
                    title="Preço 01/jan → 31/dez vs. Selic"
                    fundamentalista="Compara a variação percentual do preço da ação (01/jan → 31/dez) com a Selic média ponderada do mesmo ano. Barras verdes: o ativo bateu a Selic no ano; vermelhas: rendeu menos que o CDI/Selic."
                    tecnica="Mostra se, ano a ano, apenas a variação de preço (sem contar dividendos) foi suficiente para superar o custo de oportunidade da renda fixa atrelada à Selic."
                  />
                  <HistoryChartButton
                    ticker={stock.ticker}
                    kind="valorizacao"
                    historico={historicoFinal}
                    label="Valorização vs. Selic"
                  />
                  <span className="ml-auto text-xs text-muted-foreground">
                    Bateu a Selic em{" "}
                    <span className="font-semibold text-foreground">
                      {stock.anosPrecoAcimaSelic}
                    </span>{" "}
                    de {stock.precosAnuais.length} anos
                  </span>
                </div>
                <PriceVsSelicChart data={stock.precosAnuais} />
              </div>

              <div className="mt-4">
                <div className="mb-2 rounded-lg border border-border/60 bg-background p-3">
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Meses de pagamento de proventos</div>
                  <DetailPayoutTimeline stock={stock} />
                </div>
                <DividendIntelligencePanel stock={stock} />
              </div>

              <div className="mt-4">
                <MacroSensitivityPanel
                  ticker={stock.ticker}
                  nome={stock.nome}
                  setor={stock.setor}
                />
              </div>

              <div className="mt-4">
                <MarketConsensusPanel ticker={stock.ticker} />
              </div>

            </section>


          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function PriceCard({
  label,
  value,
  positive,
}: {
  label: string;
  value: string;
  positive?: boolean;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-card p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div
        className="mt-1 font-mono text-lg font-semibold"
        style={{
          color:
            positive === undefined
              ? undefined
              : positive
                ? "var(--color-success)"
                : "var(--color-danger)",
        }}
      >
        {value}
      </div>
    </div>
  );
}

function HistoryCard({
  label,
  preco,
  variacao,
}: {
  label: string;
  preco: number;
  variacao: number;
}) {
  const positive = variacao >= 0;
  const color = positive ? "var(--color-success)" : "var(--color-danger)";
  return (
    <div className="rounded-lg border border-border/60 bg-card p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className="font-mono text-base font-semibold">
          R$ {preco.toFixed(2)}
        </span>
        <span className="font-mono text-sm" style={{ color }}>
          {positive ? "+" : ""}
          {variacao.toFixed(2)}%
        </span>
      </div>
    </div>
  );
}



function MarketConsensusPanel({ ticker }: { ticker: string }) {
  return (
    <div className="rounded-lg border border-border/60 bg-card p-4">
      <div className="mb-3 flex items-center gap-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Consenso do mercado
        </h3>
        <InfoTip
          title="Dois semáforos independentes"
          fundamentalista="À esquerda, o consenso dos analistas sell-side (BTG, XP, Itaú BBA, JPM, Morgan Stanley, Goldman etc.) via Yahoo/Refinitiv. À direita, o resumo técnico do TradingView (médias móveis + osciladores) em vários timeframes."
          tecnica="Use os dois em conjunto: quando analistas e técnico apontam na mesma direção, o sinal é mais confiável. Divergências pedem cautela e leitura contextual (resultados, fluxo, macro)."
        />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AnalystConsensusCard ticker={ticker} />
        <TradingViewCard ticker={ticker} />
      </div>
    </div>
  );
}

function AnalystConsensusCard({ ticker }: { ticker: string }) {
  const { data, isLoading, isError } = useAnalystConsensus(ticker);

  return (
    <div className="rounded-md border border-border/40 bg-background/40 p-3">
      <div className="mb-2 flex items-center justify-between">
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Analistas
        </div>
        <span className="text-[10px] text-muted-foreground">Yahoo/Refinitiv</span>
      </div>

      {isLoading ? (
        <div className="h-24 animate-pulse rounded-md bg-border/30" />
      ) : isError || !data ? (
        <p className="text-sm text-muted-foreground">Não foi possível carregar.</p>
      ) : !isConsensusAvailable(data) ? (
        <p className="text-sm text-muted-foreground">
          Sem cobertura de analistas ({data.reason}).
        </p>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div
              className="rounded-lg border px-3 py-1.5 text-center"
              style={{
                borderColor: RATING_META[data.rating].border,
                background: RATING_META[data.rating].bg,
                color: RATING_META[data.rating].color,
              }}
            >
              <div className="text-[10px] font-semibold uppercase tracking-wide">
                {RATING_META[data.rating].label}
              </div>
              <div className="font-mono text-xl font-bold leading-tight">
                {formatScore(data.score)}
              </div>
              <div className="text-[9px] text-muted-foreground">score 1–5</div>
            </div>
            <div className="text-[11px] text-muted-foreground">
              <div>
                <span className="font-semibold text-foreground">
                  {data.totalAnalysts}
                </span>{" "}
                casas · último mês
              </div>
              <div className="mt-0.5 flex items-center gap-1">
                {data.trend > 0.05 ? (
                  <>
                    <TrendingUp
                      className="h-3 w-3"
                      style={{ color: "var(--color-success)" }}
                    />
                    <span style={{ color: "var(--color-success)" }}>
                      melhorando (+{data.trend.toFixed(2)})
                    </span>
                  </>
                ) : data.trend < -0.05 ? (
                  <>
                    <TrendingDown
                      className="h-3 w-3"
                      style={{ color: "var(--color-danger)" }}
                    />
                    <span style={{ color: "var(--color-danger)" }}>
                      piorando ({data.trend.toFixed(2)})
                    </span>
                  </>
                ) : (
                  <span>estável</span>
                )}
              </div>
            </div>
          </div>

          <RatingDistributionBar
            segments={[
              { pct: data.distribution.strongBuy, color: "var(--color-success)", opacity: 1 },
              { pct: data.distribution.buy, color: "var(--color-success)", opacity: 0.65 },
              { pct: data.distribution.hold, color: "var(--color-warning)", opacity: 0.9 },
              { pct: data.distribution.sell, color: "var(--color-danger)", opacity: 0.65 },
              { pct: data.distribution.strongSell, color: "var(--color-danger)", opacity: 1 },
            ]}
          />
        </div>
      )}
    </div>
  );
}

function TradingViewCard({ ticker }: { ticker: string }) {
  const { data, isLoading, isError } = useTradingViewTechnical(ticker);
  const [tf, setTf] = useState<TvTimeframe>("1D");

  return (
    <div className="rounded-md border border-border/40 bg-background/40 p-3">
      <div className="mb-2 flex items-center justify-between">
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Técnico
        </div>
        <span className="text-[10px] text-muted-foreground">
          TradingView · tempo real
        </span>
      </div>

      {isLoading ? (
        <div className="h-24 animate-pulse rounded-md bg-border/30" />
      ) : isError || !data ? (
        <p className="text-sm text-muted-foreground">Não foi possível carregar.</p>
      ) : !isTvAvailable(data) ? (
        <p className="text-sm text-muted-foreground">
          Sem sinal técnico ({data.reason}).
        </p>
      ) : (() => {
        const current = data.signals.find((s) => s.timeframe === tf) ?? data.signals[0];
        if (!current) {
          return (
            <p className="text-sm text-muted-foreground">Sem sinal para este timeframe.</p>
          );
        }
        const meta = RATING_META[current.rating];
        const metaMA = RATING_META[current.ratingMA];
        const metaOsc = RATING_META[current.ratingOsc];
        return (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {TV_TIMEFRAMES.map((t) => {
                const sig = data.signals.find((s) => s.timeframe === t.key);
                const active = t.key === tf;
                const dotColor = sig ? RATING_META[sig.rating].color : "var(--color-border)";
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTf(t.key)}
                    className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] transition"
                    style={{
                      borderColor: active ? meta.color : "var(--color-border)",
                      background: active ? meta.bg : "transparent",
                      color: active
                        ? meta.color
                        : "var(--color-muted-foreground)",
                    }}
                    title={sig ? RATING_META[sig.rating].label : "sem dado"}
                  >
                    <span
                      className="inline-block h-1.5 w-1.5 rounded-full"
                      style={{ background: dotColor }}
                    />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <div
                className="rounded-lg border px-3 py-1.5 text-center"
                style={{
                  borderColor: meta.border,
                  background: meta.bg,
                  color: meta.color,
                }}
              >
                <div className="text-[10px] font-semibold uppercase tracking-wide">
                  {meta.label}
                </div>
                <div className="font-mono text-xl font-bold leading-tight">
                  {(current.overall >= 0 ? "+" : "") + current.overall.toFixed(2)}
                </div>
                <div className="text-[9px] text-muted-foreground">-1 a +1</div>
              </div>
              <div className="grid gap-1 text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Médias:</span>
                  <span style={{ color: metaMA.color }}>{metaMA.label}</span>
                  <span className="font-mono text-muted-foreground">
                    ({(current.ma >= 0 ? "+" : "") + current.ma.toFixed(2)})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Oscilad.:</span>
                  <span style={{ color: metaOsc.color }}>{metaOsc.label}</span>
                  <span className="font-mono text-muted-foreground">
                    ({(current.oscillators >= 0 ? "+" : "") + current.oscillators.toFixed(2)})
                  </span>
                </div>
              </div>
            </div>

            <p className="text-[10px] text-muted-foreground">
              Réplica do resumo técnico exibido em{" "}
              <span className="font-mono">tradingview.com/.../technicals/</span>.
            </p>
          </div>
        );
      })()}
    </div>
  );
}

function RatingDistributionBar({
  segments,
}: {
  segments: { pct: number; color: string; opacity: number }[];
}) {
  return (
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-border/40">
      {segments.map((s, i) =>
        s.pct > 0 ? (
          <div
            key={i}
            title={`${s.pct.toFixed(0)}%`}
            style={{ width: `${s.pct}%`, background: s.color, opacity: s.opacity }}
          />
        ) : null,
      )}
    </div>
  );
}



