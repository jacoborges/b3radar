import { Gauge, ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { listPortfolios } from "@/lib/portfolio.functions";
import { ProviderUsageLine, PROVIDER_LABEL } from "@/components/ProviderUsageLine";
import {
  RefreshCw,
  Search,
  Settings,
  TrendingUp,
  TrendingDown,
  Coins,
  Wallet,
  LineChart,
  Trophy,
  Landmark,
  X,
} from "lucide-react";


import { StockSearchInput } from "@/components/StockSearchInput";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { StockFilterSheet } from "@/components/StockFilterSheet";
import { VisibleSectorsSheet } from "@/components/VisibleSectorsSheet";
import { StockGroupsSheet } from "@/components/StockGroupsSheet";
import { StockGroupMarker } from "@/components/StockGroupMarker";
import { useStockGroups } from "@/hooks/use-stock-groups";
import { filterByGroups } from "@/lib/stock-groups";
import { useBazinDivisor } from "@/hooks/use-bazin-divisor";
import { useDividendBatch } from "@/hooks/use-dividend-batch";
import { calcPrecoTetoFromEventos, descontoTetoPct } from "@/lib/preco-teto";
import {
  initialFilters,
  type DebtColor,
  type FilterRange,
  type RecOpt,
} from "@/lib/stock-filters";
import { type Stock } from "@/lib/stocks-data";
import { sectorLabel } from "@/lib/sector-label";
import { INDICATORS, FUNDAMENTAL_KEYS, debtLevel } from "@/lib/indicators";
import { InfoTip } from "@/components/InfoTip";
import { DebtSemaphore } from "@/components/DebtSemaphore";
import { StockDetailModal } from "@/components/StockDetailModal";
import { stocksQueryOptions, useAllStocks } from "@/hooks/use-all-stocks";
import { AccountControls } from "@/components/AccountControls";
import { MobileFunctionCarousel, type MobileFunctionItem } from "@/components/MobileFunctionCarousel";


import { useLiveQuotes } from "@/hooks/use-live-quotes";
import { StockSortSelect } from "@/components/StockSortSelect";
import { StockColumnsSelect } from "@/components/StockColumnsSelect";
import { StockListViewport } from "@/components/StockListViewport";
import { useValuationColumns } from "@/hooks/use-valuation-columns";
import { VALUATION_COLUMNS } from "@/lib/valuation-columns";
import { StockMetricHeaders, StockMetricCells, StockMetricsStrip } from "@/components/StockMetricColumns";
import { useStockColumns } from "@/hooks/use-stock-columns";
import { useStockSort } from "@/hooks/use-stock-sort";
import { compareStocks } from "@/lib/stock-sort";
import { margemDdmRapida } from "@/lib/valuation-ddm";
import { grahamFromMultiples } from "@/lib/graham";


export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "B3 Radar — Ações da Bovespa com fundamentos, dividendos e gráfico" },
      {
        name: "description",
        content:
          "Painel escuro para acompanhar todas as ações ON, PN e Units da B3: fundamentos, dividendos vs. Selic, semáforo de endividamento, filtros técnicos e gráficos TradingView.",
      },
      { property: "og:title", content: "B3 Radar — Ações da Bovespa com fundamentos, dividendos e gráfico" },
      {
        property: "og:description",
        content:
          "Painel escuro para acompanhar todas as ações ON, PN e Units da B3: fundamentos, dividendos vs. Selic, semáforo de endividamento, filtros técnicos e gráficos TradingView.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(stocksQueryOptions),
  errorComponent: ({ error }) => (
    <div className="min-h-screen bg-background p-8 text-sm text-muted-foreground">
      Falha ao carregar dados: {error instanceof Error ? error.message : String(error)}
    </div>
  ),
  notFoundComponent: () => (
    <div className="min-h-screen bg-background p-8 text-sm text-muted-foreground">
      Página não encontrada.
    </div>
  ),
  component: HomePage,
});


type Tipo = "ALL" | "ON" | "PN" | "UNIT";

function HomePage() {
  const navigate = useNavigate();
  const { stocks: STOCKS, sectors: SECTORS, fonte, updatedAt, error: dataError } = useAllStocks();
  const [search, setSearch] = useState("");
  const [baseColumns] = useStockColumns();
  const [valuationOn] = useValuationColumns();
  const columns = { length: baseColumns.length + (baseColumns.includes("preco") ? 0 : 1) + (valuationOn ? VALUATION_COLUMNS.length : 0) };
  const { groups: stockGroups } = useStockGroups();
  const [groupFilter, setGroupFilter] = useState<string[]>([]);
  const [tipo, setTipo] = useState<Tipo>("ALL");
  const [sort] = useStockSort();
  const [filters, setFilters] = useState<Record<string, FilterRange>>(initialFilters);
  const [debtColors, setDebtColors] = useState<DebtColor[]>([]);
  const [recFilter, setRecFilter] = useState<RecOpt>("ALL");
  const [minAnosAcimaSelic, setMinAnosAcimaSelic] = useState<number>(0);
  const [minAnosPrecoAcimaSelic, setMinAnosPrecoAcimaSelic] = useState<number>(0);
  const [precoTetoOnly, setPrecoTetoOnly] = useState(false);
  const [minDescontoTeto, setMinDescontoTeto] = useState(0);
  const [ddmOnly, setDdmOnly] = useState(false);
  const [grahamOnly, setGrahamOnly] = useState(false);
  const [selected, setSelected] = useState<Stock | null>(null);

  const [openSectors, setOpenSectors] = useState<string[]>([]);

  const [divisor] = useBazinDivisor();
  const dividendos = useDividendBatch(STOCKS, { enabled: precoTetoOnly });

  const descontoMap = useMemo(() => {
    const m = new Map<string, number>();
    if (!precoTetoOnly) return m;
    for (const row of dividendos.rows) {
      const { teto } = calcPrecoTetoFromEventos(row.raw?.historicoCompleto, divisor);
      const d = descontoTetoPct(teto, row.stock.preco);
      if (d !== null) m.set(row.stock.ticker, d);
    }
    return m;
  }, [precoTetoOnly, dividendos.rows, divisor]);

  const activeFilters = useMemo(
    () =>
      Object.entries(filters).filter(
        ([, r]) => r.min !== null || r.max !== null,
      ),
    [filters],
  );

  const extraActiveCount =
    (debtColors.length > 0 && debtColors.length < 3 ? 1 : 0) +
    (recFilter !== "ALL" ? 1 : 0) +
    (minAnosAcimaSelic > 0 ? 1 : 0) +
    (minAnosPrecoAcimaSelic > 0 ? 1 : 0) +
    (precoTetoOnly ? 1 : 0) +
    (ddmOnly ? 1 : 0) +
    (grahamOnly ? 1 : 0);

  /** true quando o preço teto é o único filtro ativo → ranqueia por desconto */
  const rankByDesconto =
    precoTetoOnly && activeFilters.length === 0 && extraActiveCount === 1;

  const filtered = useMemo(() => {
    const q = search.trim().toUpperCase();
    const base = STOCKS.filter((s) => {
      if (q && !s.ticker.includes(q) && !s.nome.toUpperCase().includes(q))
        return false;
      if (tipo !== "ALL" && s.tipo !== tipo) return false;
      for (const [k, r] of activeFilters) {
        const val = s[k as keyof Stock] as number;
        if (r.min !== null && val < r.min) return false;
        if (r.max !== null && val > r.max) return false;
      }
      if (debtColors.length > 0 && !debtColors.includes(debtLevel(s.divBrutaPatrimonio).color as DebtColor))
        return false;
      if (recFilter === "YES" && !s.dividendosRecorrentes) return false;
      if (recFilter === "NO" && s.dividendosRecorrentes) return false;
      if (s.anosYieldAcimaSelic < minAnosAcimaSelic) return false;
      if (s.anosPrecoAcimaSelic < minAnosPrecoAcimaSelic) return false;
      if (precoTetoOnly) {
        const d = descontoMap.get(s.ticker);
        if (d === undefined || d < minDescontoTeto) return false;
      }
      if (grahamOnly) {
        const m = grahamFromMultiples(s).margem;
        if (m === null || m <= 0) return false;
      }
      if (ddmOnly) {
        const m = margemDdmRapida(s);
        if (m === null || m <= 0) return false;
      }
      return true;
    });
    return filterByGroups(base, stockGroups, groupFilter);
  }, [STOCKS, search, tipo, activeFilters, debtColors, recFilter, minAnosAcimaSelic, minAnosPrecoAcimaSelic, precoTetoOnly, minDescontoTeto, descontoMap, ddmOnly, grahamOnly, stockGroups, groupFilter]);


  // Live prices via brapi.dev (polled every 30s) for the currently filtered set.
  const requestedTickers = useMemo(() => filtered.map((s) => s.ticker), [filtered]);
  const live = useLiveQuotes(requestedTickers);
  const loadPortfolios = useServerFn(listPortfolios);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const refreshPrices = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setRefreshError(null);
    try {
      const portfolios = await loadPortfolios();
      await live.refresh(portfolios.flatMap(p => p.lots.map(l => l.ticker)));
    } catch {
      setRefreshError("Não foi possível carregar suas carteiras para atualizar as cotações. Tente novamente.");
    } finally {
      setRefreshing(false);
    }
  };

  const mobileFunctions: MobileFunctionItem[] = [
    { id: "busca-avancada", label: "Busca", icon: Search, onSelect: () => { void navigate({ to: "/busca-avancada" }); } },
    { id: "atualizar", label: refreshing ? "Atualizando" : "Atualizar", icon: RefreshCw, onSelect: refreshPrices, disabled: refreshing },
    { id: "indices", label: "Índices", icon: Gauge, onSelect: () => { void navigate({ to: "/indices" }); } },
    { id: "carteira", label: "Carteira", icon: Wallet, onSelect: () => { void navigate({ to: "/carteira" }); } },
    { id: "proventos", label: "Proventos", icon: Coins, onSelect: () => { void navigate({ to: "/dividendos" }); } },
    { id: "simulador", label: "Simulador", icon: LineChart, onSelect: () => { void navigate({ to: "/simulador" }); } },
    { id: "ranking", label: "Ranking", icon: Trophy, onSelect: () => { void navigate({ to: "/ranking" }); } },
    { id: "macro", label: "Macro", icon: Landmark, onSelect: () => { void navigate({ to: "/macro" }); } },
  ];

  const filteredLive = useMemo<Stock[]>(() => {
    if (live.map.size === 0) return filtered;
    return filtered.map((s) => {
      const q = live.map.get(s.ticker);
      if (!q) return s;
      return {
        ...s,
        preco: q.price,
        variacaoDia: q.changePercent,
        precoD1: q.previousClose ?? s.precoD1,
        fonteCotacao: q.source,
      };
    });
  }, [filtered, live.map]);

  const bySector = useMemo(() => {
    const map = new Map<string, Stock[]>();
    for (const sec of SECTORS) map.set(sec, []);
    for (const s of filteredLive) map.get(s.setor)?.push(s);
    for (const [, arr] of map) {
      arr.sort((a, b) => {
        if (rankByDesconto) {
          const ad = descontoMap.get(a.ticker) ?? -Infinity;
          const bd = descontoMap.get(b.ticker) ?? -Infinity;
          if (ad !== bd) return bd - ad;
        }
        return compareStocks(a, b, sort);
      });
    }
    return map;
  }, [SECTORS, filteredLive, sort, rankByDesconto, descontoMap]);

  const total = filtered.length;
  const liveSources = useMemo(() => {
    const c: Record<string, number> = {};
    for (const q of live.map.values()) c[q.source ?? "brapi"] = (c[q.source ?? "brapi"] ?? 0) + 1;
    return c;
  }, [live.map]);

  const headerRef = useRef<HTMLElement>(null);
  const [headerH, setHeaderH] = useState(0);
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const update = () => setHeaderH(el.getBoundingClientRect().height);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      className="min-h-screen bg-background"
      style={{ "--radar-header-h": `${headerH}px` } as import("react").CSSProperties}
    >
      {/* Header */}
      <header ref={headerRef} className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div style={{ zoom: 0.8 }} className="mx-auto w-full max-w-[1750px] px-3 py-4 sm:px-6 md:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="h-8 w-1 shrink-0 rounded-full"
                    style={{ backgroundColor: "var(--color-primary)" }}
                  />
                  <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">
                    B3 <span className="text-primary">Radar</span>
                  </h1>
                </div>
                <LiveBadge
                  updatedAt={live.updatedAt}
                  isFetching={live.isFetching}
                  hasError={!!live.error}
                  count={live.map.size}
                  sources={liveSources}
                />
                <DataSourceBadge fonte={fonte} updatedAt={updatedAt} error={dataError} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {total} ativos · organizados por setor econômico
              </p>
              <ProviderUsageLine />
              {(refreshError || live.error) && (
                <p className="mt-1 text-xs text-destructive">
                  {refreshError || live.error}{" "}
                  <Link to="/configuracoes" className="underline">
                    Ajustar token brapi
                  </Link>
                </p>
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col items-stretch gap-2 md:max-w-lg md:items-end">
              <div className="flex flex-wrap items-center justify-end gap-1.5 [&>*:first-child]:order-1 [&>*:last-child]:order-3">
                <AccountControls />
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="order-2 shrink-0 gap-1.5 border-border/60 bg-input/60 px-2.5"
                  title="Ajustes"
                >
                  <Link to="/configuracoes" aria-label="Ajustes">
                    <Settings className="h-4 w-4" />
                    <span>Ajustes</span>
                  </Link>
                </Button>
              </div>
              <div className="flex min-w-0 items-center gap-1.5">
                <div className="min-w-0 flex-1">
                  <StockSearchInput onSearch={setSearch} />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0 gap-1 border-border/60 bg-input/60 px-2"
                  aria-label="Expandir todos os setores"
                  onClick={() => setOpenSectors(SECTORS.filter(s => (bySector.get(s)?.length ?? 0) > 0))}
                >
                  <ChevronDown className="h-4 w-4" />
                  <span>Expandir</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0 gap-1 border-border/60 bg-input/60 px-2"
                  aria-label="Recolher todos os setores"
                  onClick={() => setOpenSectors([])}
                >
                  <ChevronUp className="h-4 w-4" />
                  <span>Recolher</span>
                </Button>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
              <div className="mr-auto flex flex-wrap items-center gap-2">
                <StockColumnsSelect />
              </div>
              <StockGroupsSheet filter={groupFilter} onFilterChange={setGroupFilter} />
              <VisibleSectorsSheet />
              <StockFilterSheet
                filters={filters}
                setFilters={setFilters}
                activeCount={activeFilters.length + extraActiveCount}
                debtColors={debtColors}
                setDebtColors={setDebtColors}
                recFilter={recFilter}
                setRecFilter={setRecFilter}
                minAnosAcimaSelic={minAnosAcimaSelic}
                setMinAnosAcimaSelic={setMinAnosAcimaSelic}
                minAnosPrecoAcimaSelic={minAnosPrecoAcimaSelic}
                setMinAnosPrecoAcimaSelic={setMinAnosPrecoAcimaSelic}
                precoTetoOnly={precoTetoOnly}
                setPrecoTetoOnly={setPrecoTetoOnly}
                minDescontoTeto={minDescontoTeto}
                setMinDescontoTeto={setMinDescontoTeto}
                ddmOnly={ddmOnly}
                setDdmOnly={setDdmOnly}
                grahamOnly={grahamOnly}
                setGrahamOnly={setGrahamOnly}
              />
              <StockSortSelect />
          </div>

          <div className="mt-3 md:hidden">
            <MobileFunctionCarousel items={mobileFunctions} />
          </div>

          <div className="mt-3 hidden flex-wrap items-center justify-end gap-2 md:flex">
              <Button asChild variant="outline" className="shrink-0 gap-1.5 border-border/60 bg-input/60 px-2.5">
                <Link to="/busca-avancada" aria-label="Busca Avançada">
                  <Search className="h-4 w-4" />
                  <span>Busca Avançada</span>
                </Link>
              </Button>
              <Button
                variant="outline"
                className="shrink-0 border-border/60 bg-input/60"
                onClick={refreshPrices}
                disabled={refreshing}
                aria-busy={refreshing}
                title="Atualizar cotações, priorizando os ativos das carteiras"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin motion-reduce:animate-none" : ""}`} />
                {refreshing ? "Atualizando…" : "Atualizar"}
              </Button>
              <Button
                asChild
                variant="outline"
                className="shrink-0 gap-1.5 border-border/60 bg-input/60 px-2.5"
                title="Índices de mercado"
              >
                <Link to="/indices" aria-label="Índices de mercado">
                  <Gauge className="h-4 w-4" />
                  <span>Índices</span>
                </Link>
              </Button>
              <TooltipProvider delayDuration={150}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      asChild
                      variant="outline"
                      className="shrink-0 gap-1.5 border-border/60 bg-input/60 px-2.5"
                    >
                      <Link to="/carteira" aria-label="Carteira">
                        <Wallet className="h-4 w-4" />
                        <span>Carteira</span>
                      </Link>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent
                    side="bottom"
                    align="start"
                    className="max-w-xs border border-border/60 bg-popover/95 px-3 py-2 text-xs leading-relaxed text-muted-foreground backdrop-blur"
                  >
                    Visualize sua carteira, o valuation de suas ações, sua
                    performance anual, as suas vendas, e simule o balanceamento
                    de seus ativos.
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <Button
                asChild
                variant="outline"
                className="shrink-0 gap-1.5 border-border/60 bg-input/60 px-2.5"
                title="Proventos"
              >
                <Link to="/dividendos" aria-label="Proventos">
                  <Coins className="h-4 w-4" />
                  <span>Proventos</span>
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="shrink-0 gap-1.5 border-border/60 bg-input/60 px-2.5"
                title="Simulador de Carteira"
              >
                <Link to="/simulador" aria-label="Simulador de Carteira">
                  <LineChart className="h-4 w-4" />
                  <span>Simulador</span>
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="shrink-0 gap-1.5 border-border/60 bg-input/60 px-2.5"
                title="Ranking por setor"
              >
                <Link to="/ranking" aria-label="Ranking por setor">
                  <Trophy className="h-4 w-4" />
                  <span>Ranking</span>
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="shrink-0 gap-1.5 border-border/60 bg-input/60 px-2.5"
                title="Dados Macroeconômicos"
              >
                <Link to="/macro" aria-label="Dados Macroeconômicos">
                  <Landmark className="h-4 w-4" />
                  <span>Macro</span>
                </Link>
              </Button>
          </div>



          {activeFilters.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {activeFilters.map(([k, r]) => (
                <button
                  key={k}
                  onClick={() =>
                    setFilters((f) => ({ ...f, [k]: { min: null, max: null } }))
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-secondary/50 px-2.5 py-1 text-xs text-secondary-foreground transition-colors hover:border-primary/60"
                >
                  <span className="text-muted-foreground">
                    {INDICATORS[k].label}:
                  </span>
                  <span className="font-mono">
                    {r.min !== null ? r.min : "…"}
                    {" ↔ "}
                    {r.max !== null ? r.max : "…"}
                  </span>
                  <X className="h-3 w-3" />
                </button>
              ))}
              <button
                onClick={() => setFilters(initialFilters)}
                className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
              >
                Limpar filtros
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto w-full max-w-[1400px] px-3 py-6 sm:px-6 md:px-8">
        {total === 0 ? (
          <div className="rounded-xl border border-border/60 bg-card p-12 text-center text-muted-foreground">
            Nenhum ativo encontrado com esses filtros.
          </div>
        ) : (
          <StockListViewport metricCount={columns.length}>
            <div
              className="sticky z-20 bg-card"
              style={{ top: "var(--radar-header-h, 0px)" }}
            >
              <div data-stock-scroll tabIndex={0} aria-label="Colunas dos ativos"><table className="stock-main-table text-sm"><StockColGroup count={columns.length} /><thead><tr className="border-b border-border text-xs uppercase text-muted-foreground"><th className="px-4 py-3 text-left font-medium">Ticker</th><StockMetricHeaders pinPrice /><th className="px-3 py-3 text-center font-medium">Dívida</th></tr></thead></table></div>
            </div>
          <Accordion
            type="multiple"
            value={
              search.trim() || activeFilters.length > 0 || extraActiveCount > 0
                ? SECTORS.filter((s) => (bySector.get(s)?.length ?? 0) > 0)
                : openSectors
            }

            onValueChange={setOpenSectors}
            className="space-y-3"
          >
            {SECTORS.map((sec) => {
              const items = bySector.get(sec) ?? [];
              if (items.length === 0) return null;
              return (
                <AccordionItem
                  key={sec}
                  value={sec}
                  className="rounded-lg border border-border/60 bg-card"
                >
                  <AccordionTrigger className="px-5 py-4 hover:no-underline">
                    <div className="flex items-center gap-3">
                      <div
                        className="h-6 w-1 rounded-full"
                        style={{ backgroundColor: "var(--color-primary)" }}
                      />
                      <span className="text-base font-semibold">{sectorLabel(sec)}</span>
                      <Badge
                        variant="outline"
                        className="border-border/60 text-muted-foreground"
                      >
                        {items.length}
                      </Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-0">
                    <StockTable
                      stocks={items}
                      onSelect={setSelected}
                    />

                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
          </StockListViewport>
        )}
      </main>

      <StockDetailModal
        stock={selected}
        onClose={() => setSelected(null)}
      />


      <footer className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
        Preços em tempo real via brapi.dev (modo híbrido: HG Brasil e Bolsai) · Fundamentos atualizados do Fundamentus a cada 1 h · Proventos oficiais via B3
      </footer>


    </div>
  );
}

function StockTable({
  stocks,
  onSelect,
}: {
  stocks: Stock[];
  onSelect: (s: Stock) => void;
}) {
  const [baseColumns] = useStockColumns();
  const [valuationOn] = useValuationColumns();
  const columns = { length: baseColumns.length + (baseColumns.includes("preco") ? 0 : 1) + (valuationOn ? VALUATION_COLUMNS.length : 0) };
  return (
    <>
      <div data-stock-scroll tabIndex={0} aria-label="Lista de ativos do setor" className="border-t border-border/60">
        <table className="stock-main-table text-sm">
          <StockColGroup count={columns.length} />
          <tbody>
            {stocks.map((s) => {
              const dl = debtLevel(s.divBrutaPatrimonio);
              return (
                <tr
                  key={s.ticker}
                  onClick={() => onSelect(s)}
                  className="cursor-pointer border-b border-border/20 transition-colors last:border-0 hover:bg-primary/5"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <StockGroupMarker ticker={s.ticker} />
                      <span className="font-mono font-semibold text-primary">
                        {s.ticker}
                      </span>
                      <Badge
                        variant="outline"
                        className="border-border/50 px-1.5 py-0 text-[10px] font-normal text-muted-foreground"
                      >
                        {s.tipo}
                      </Badge>
                      {s.fonteCotacao && s.fonteCotacao !== "brapi" && (
                        <span
                          className="rounded px-1 text-[9px] uppercase tracking-wide text-muted-foreground ring-1 ring-border/50"
                          title={s.fonteCotacao === "b3" ? "Último fechamento B3 importado; não é cotação em tempo real" : `Preço vindo de ${PROVIDER_LABEL[s.fonteCotacao]} (modo híbrido)`}
                        >
                          {PROVIDER_LABEL[s.fonteCotacao]}
                        </span>
                      )}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      {s.nome}
                    </div>
                  </td>
                  <StockMetricCells stock={s} pinPrice />
                  <td className="px-3 py-3 text-center" title={dl.label}>
                    <div className="flex justify-center">
                      <DebtSemaphore divPL={s.divBrutaPatrimonio} compact />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}



function StockColGroup({ count }: { count: number }) {
  return <colgroup><col />{Array.from({ length: count }, (_, index) => <col key={index} />)}<col /></colgroup>;
}

function LiveBadge({
  updatedAt,
  isFetching,
  hasError,
  count,
  sources = {},
}: {
  sources?: Record<string, number>;
  updatedAt: Date | null;
  isFetching: boolean;
  hasError: boolean;
  count: number;
}) {
  const time = updatedAt
    ? updatedAt.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : null;

  const color = hasError
    ? "var(--color-danger)"
    : updatedAt
      ? "var(--color-success)"
      : "var(--color-warning)";

  const official = (sources["b3"] ?? 0) > 0;
  const label = official ? `Fechamentos B3 · ${count} tickers · ${updatedAt?.toLocaleDateString("pt-BR") ?? "—"}${hasError ? " · parcial" : ""}` : hasError
    ? "Cotações indisponíveis"
    : updatedAt
      ? `Ao vivo · ${count} tickers · ${time}`
      : "Conectando…";
  const breakdown = Object.entries(sources)
    .filter(([, n]) => n > 0)
    .map(([p, n]) => `${PROVIDER_LABEL[p as keyof typeof PROVIDER_LABEL] ?? p} ${n}`)
    .join(" · ");

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider"
      style={{
        borderColor: "var(--color-border)",
        color: "var(--color-muted-foreground)",
      }}
      title={breakdown ? `Cotações por fonte: ${breakdown}` : "Preços atualizados via brapi.dev e fontes do modo híbrido"}
    >
      <span
        className="inline-block h-1.5 w-1.5 rounded-full"
        style={{
          backgroundColor: color,
          boxShadow: `0 0 8px ${color}`,
          animation: isFetching ? "pulse 1.2s ease-in-out infinite" : undefined,
        }}
      />
      {label}
      {Object.keys(sources).filter((k) => k !== "brapi" && (sources[k] ?? 0) > 0).length > 0 && (
        <span className="normal-case tracking-normal opacity-80">· {breakdown}</span>
      )}
    </span>
  );
}

function DataSourceBadge({
  fonte,
  updatedAt,
  error,
}: {
  fonte: "fundamentus" | "snapshot" | "cvm";
  updatedAt: Date;
  error: string | null;
}) {
  const diffMin = Math.max(0, Math.round((Date.now() - updatedAt.getTime()) / 60000));
  const ago =
    diffMin < 1 ? "agora" : diffMin < 60 ? `${diffMin} min` : `${Math.round(diffMin / 60)} h`;
  const isLive = fonte !== "snapshot";
  const color = isLive ? "var(--color-success)" : "var(--color-warning)";
  const label = fonte === "cvm" ? "CVM · dados anuais + Fundamentus" : isLive
    ? `Fundamentus · ${ago}`
    : "Snapshot offline";
  const title = fonte === "cvm" ? "Indicadores anuais confirmados pela CVM, demais campos preservados do Fundamentus; datas dos demonstrativos na ficha do ativo." : isLive
    ? `Dados fundamentalistas atualizados do Fundamentus ${ago === "agora" ? "agora" : `há ${ago}`}. Cache de 1 h.`
    : `Não foi possível consultar o Fundamentus (${error ?? "erro desconhecido"}). Usando snapshot local.`;

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider"
      style={{ borderColor: "var(--color-border)", color: "var(--color-muted-foreground)" }}
      title={title}
    >
      <span
        className="inline-block h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
      />
      {label}
    </span>
  );
}


