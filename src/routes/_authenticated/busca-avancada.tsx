import { useEffect, useMemo, useRef, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft, Search, Loader2, X, SlidersHorizontal, ArrowUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { AdvancedSearchRules } from '@/components/AdvancedSearchRules';
import { StockDetailModal } from '@/components/StockDetailModal';
import { PortfolioChartButton } from '@/components/PortfolioChartButton';
import { StockGroupMarker } from '@/components/StockGroupMarker';
import { stocksQueryOptions } from '@/hooks/use-all-stocks';
import { useStockGroups } from '@/hooks/use-stock-groups';
import { useBazinDivisor } from '@/hooks/use-bazin-divisor';
import { quoteCacheKey } from '@/hooks/use-live-quotes';
import type { LiveQuote } from '@/lib/quotes.functions';
import { buildStocks, collectSectors, type Stock } from '@/lib/stocks-data';
import { sectorLabel } from '@/lib/sector-label';
import { getSearchHistories } from '@/lib/advanced-search.functions';
import { getProventosCached } from '@/lib/proventos.functions';
import { formatValuation } from '@/lib/valuation-columns';
import { INDICATORS } from '@/lib/indicators';
import type { HistoryResponse } from '@/lib/advanced-search.server';
import { evaluateStock, evaluateRule, historyStart, needsHistory, rankResults, ruleError, ruleLabel, type SearchResult, type SearchRule, type DailyClose } from '@/lib/advanced-search';
import type { EventoSocietario } from '@/lib/dividend-intelligence';

export const Route = createFileRoute('/_authenticated/busca-avancada')({
  loader: ({ context }) => context.queryClient.ensureQueryData(stocksQueryOptions),
  head: () => ({ meta: [
    { title: 'Busca Avançada — Filtros e tendências | B3 Radar' },
    { name: 'description', content: 'Combine indicadores fundamentalistas, preço, grupos e movimentos históricos para encontrar e ranquear ações da B3.' },
    { property: 'og:title', content: 'Busca Avançada | B3 Radar' },
    { property: 'og:description', content: 'Filtros personalizáveis de fundamentos, variação de preço e sequências de pregões para ações ON, PN e Units.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: AdvancedSearchPage,
});
interface Report { rows: SearchResult[]; checked: number; unavailable: number; failures: string[]; finished: boolean; date: string }
function formatValue(r: SearchRule, value: number | null | undefined): string {
  if (value == null) return '—';
  if (r.kind === 'streak' || r.kind === 'recurrence') return `${value} pregões`;
  if (r.kind === 'change') return `${value.toFixed(2)}%`;
  if (r.metric === 'pvpFair') return `R$ ${value.toFixed(2)}`;
  if (['graham', 'grahamMargem', 'bazin', 'bazinMargem', 'ddmMargem'].includes(r.metric)) return formatValuation(r.metric as 'graham' | 'grahamMargem' | 'bazin' | 'bazinMargem' | 'ddmMargem', value);
  return INDICATORS[r.metric]?.format(value) ?? value.toFixed(2);
}
function AdvancedSearchPage() {
  const { data } = useSuspenseQuery(stocksQueryOptions);
  const stocks = useMemo(() => buildStocks(data.rows), [data.rows]);
  const sectors = useMemo(() => collectSectors(stocks), [stocks]);
  const { groups } = useStockGroups();
  const [rules, setRules] = useState<SearchRule[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [sector, setSector] = useState('all');
  const [shareType, setShareType] = useState('all');
  const [mode, setMode] = useState<'all' | 'any'>('all');
  const [automatic, setAutomatic] = useState(true);
  const [request, setRequest] = useState(0);
  const [sortId, setSortId] = useState('');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null);
  const [divisor] = useBazinDivisor();
  const qc = useQueryClient();
  const fetchHistories = useServerFn(getSearchHistories);
  const fetchDividends = useServerFn(getProventosCached);
  const generation = useRef(0);
  const lastRequest = useRef(0);
  const valid = rules.length > 0 && rules.every(r => !ruleError(r));
  const scopedStocks = useMemo(() => {
    const tickers = new Set(groups.filter(g => selectedGroups.includes(g.id)).flatMap(g => g.tickers));
    return stocks.filter(s => (sector === 'all' || s.setor === sector) && (shareType === 'all' || s.tipo === shareType) && (!selectedGroups.length || tickers.has(s.ticker)));
  }, [stocks, groups, selectedGroups, sector, shareType]);
  // Only form edits trigger scans; sorting never consumes provider requests.
  const signature = JSON.stringify({ rules, selectedGroups, sector, shareType, mode, divisor, tickers: scopedStocks.map(s => s.ticker) });
  useEffect(() => {
    const id = ++generation.current;
    const manual = lastRequest.current !== request;
    lastRequest.current = request;
    setRunning(false); setReport(null); setFailure(null);
    if (!valid || (!automatic && !manual)) return;
    const timer = setTimeout(() => {
      const execute = async () => {
        const alive = () => generation.current === id;
        setRunning(true);
        const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
        const events = new Map<string, EventoSocietario[]>();
        const histories = new Map<string, DailyClose[]>();
        const failures: string[] = [];
        let missing = 0;
        const rows: SearchResult[] = [];
        let checked = 0;
        setReport({ rows: [], checked: 0, unavailable: 0, failures: [], finished: false, date: today });
        try {
          if (rules.some(r => r.kind === 'metric' && ['bazin', 'bazinMargem'].includes(r.metric))) {
            const cache = await qc.fetchQuery({ queryKey: ['proventos-cache'], queryFn: () => fetchDividends(), staleTime: 60000 });
            for (const item of cache.items) if (item.fonte === 'B3' && !item.error) events.set(item.ticker, item.historicoCompleto);
          }
          if (!alive()) return;
          const historical = rules.some(needsHistory);
          const start = historyStart(rules, today);
          // Keep the complete selected universe; bounded requests, not bounded results.
          const staticRules = rules.filter(r => !needsHistory(r));
          const candidates = scopedStocks.filter(base => {
            if (mode !== 'all' || !staticRules.length) return true;
            const quote = qc.getQueryData<LiveQuote>(quoteCacheKey(base.ticker));
            const stock = quote ? { ...base, preco: quote.price } : base;
            const ctx = { today, history: [], divisor, ...(events.has(stock.ticker) ? { events: events.get(stock.ticker) ?? [] } : {}) };
            const evaluations = staticRules.map(r => evaluateRule(stock, r, ctx));
            if (evaluations.every(r => r.matches)) return true;
            checked++;
            if (evaluations.some(r => r.value === null)) missing++;
            return false;
          }).sort((a, b) => b.liquidezDiaria - a.liquidezDiaria);
          for (let offset = 0; offset < candidates.length; offset += 12) {
            if (!alive()) return;
            const batch = candidates.slice(offset, offset + 12);
            if (historical) {
              const missingTickers: string[] = [];
              for (const s of batch) {
                const cached = qc.getQueryData<HistoryResponse>(['advanced-history', today, start, s.ticker]);
                if (cached?.points.length && !cached.error) histories.set(s.ticker, cached.points);
                else missingTickers.push(s.ticker);
              }
              if (missingTickers.length) {
                const response = await fetchHistories({ data: { tickers: missingTickers, start } });
                if (!alive()) return;
                for (const item of response) {
                  histories.set(item.ticker, item.points);
                  if (item.error) failures.push(`${item.ticker}: ${item.error}`);
                  else qc.setQueryData(['advanced-history', today, start, item.ticker], item);
                }
              }
            }
            for (const base of batch) {
              const q = qc.getQueryData<LiveQuote>(quoteCacheKey(base.ticker));
              const stock: Stock = q ? { ...base, preco: q.price, fonteCotacao: q.source ?? 'brapi' } : base;
              const ctx = { today, history: histories.get(stock.ticker) ?? [], divisor, ...(events.has(stock.ticker) ? { events: events.get(stock.ticker) ?? [] } : {}), ...(q ? { dailyChange: q.changePercent } : {}) };
              if (rules.some(r => evaluateRule(stock, r, ctx).value === null)) missing++;
              const result = evaluateStock(stock, rules, mode, ctx);
              if (result) rows.push(result);
              checked++;
            }
            if (alive()) setReport({ rows: [...rows], checked, unavailable: missing, failures: [...failures], finished: false, date: today });
          }
          if (alive()) setReport({ rows, checked, unavailable: missing, failures, finished: true, date: today });
        } catch (e) {
          if (alive()) { setFailure(e instanceof Error ? e.message : 'Não foi possível concluir a busca.'); setReport({ rows, checked, unavailable: missing, failures, finished: false, date: today }); }
        } finally { if (alive()) setRunning(false); }
      };
      void execute();
    }, manual ? 0 : 1000);
    return () => { clearTimeout(timer); if (generation.current === id) generation.current++; };
    // Inputs are represented by signature. Provider wrappers need not restart scans.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, automatic, request, valid, qc]);
  const effectiveSort = rules.some(r => r.id === sortId) ? sortId : rules[0]?.id ?? '';
  const ranked = useMemo(() => rankResults(report?.rows ?? [], effectiveSort, sortDirection), [report, effectiveSort, sortDirection]);
  const clear = () => { generation.current++; setRules([]); setSelectedGroups([]); setSector('all'); setShareType('all'); setReport(null); setRunning(false); setFailure(null); };
  const cancel = () => { generation.current++; setRunning(false); setReport(current => current ? { ...current, finished: false } : null); };
  return <div className="mx-auto max-w-[1600px] px-3 py-6 sm:px-6 md:px-8">
    <header className="mb-6 flex flex-wrap items-center gap-3">
      <Button asChild variant="outline" size="icon"><Link to="/" aria-label="Voltar à tela inicial"><ArrowLeft /></Link></Button>
      <Search className="h-6 w-6 text-primary" />
      <div className="min-w-0"><h1 className="text-xl font-semibold">Busca Avançada</h1><p className="mt-1 text-xs text-muted-foreground">B3 Radar · {stocks.length} ativos ON, PN e Units</p></div>
      <Button variant="ghost" size="sm" className="ml-auto" onClick={clear} disabled={!rules.length && !selectedGroups.length && sector === 'all' && shareType === 'all'}><X />Limpar</Button>
    </header>
    <div className="mb-5 flex flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1 basis-64"><p className="mb-1 text-xs text-muted-foreground">Setor</p><Select value={sector} onValueChange={setSector}><SelectTrigger aria-label="Setor da busca"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Todos os setores</SelectItem>{sectors.map(s => <SelectItem key={s} value={s}>{sectorLabel(s)}</SelectItem>)}</SelectContent></Select></div>
      <div className="w-40"><p className="mb-1 text-xs text-muted-foreground">Classe</p><Select value={shareType} onValueChange={setShareType}><SelectTrigger aria-label="Classe da busca"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Todas as classes</SelectItem><SelectItem value="ON">ON</SelectItem><SelectItem value="PN">PN</SelectItem><SelectItem value="UNIT">UNIT</SelectItem></SelectContent></Select></div>
      <Popover><PopoverTrigger asChild><Button variant="outline"><SlidersHorizontal />Grupos{selectedGroups.length > 0 && ` (${selectedGroups.length})`}</Button></PopoverTrigger><PopoverContent align="end" className="w-72 max-w-[calc(100vw-24px)]"><p className="mb-3 text-sm font-semibold">Grupos de ativos</p>{!groups.length ? <p className="text-xs text-muted-foreground">Nenhum grupo cadastrado.</p> : <div className="max-h-64 space-y-3 overflow-y-auto">{groups.map(g => <label key={g.id} className="flex cursor-pointer items-center gap-2 text-sm"><Checkbox checked={selectedGroups.includes(g.id)} onCheckedChange={on => setSelectedGroups(on ? [...selectedGroups, g.id] : selectedGroups.filter(id => id !== g.id))} /><span className="min-w-0 flex-1 break-words">{g.name}</span><span className="text-xs text-muted-foreground">{g.tickers.length}</span></label>)}</div>}</PopoverContent></Popover>
    </div>
    <AdvancedSearchRules rules={rules} onChange={setRules} />
    {rules.length > 0 && <div className="flex flex-wrap items-center gap-3 border-b border-border py-4">
      <div className="w-full sm:w-64"><Select value={mode} onValueChange={v => setMode(v === 'any' ? 'any' : 'all')}><SelectTrigger aria-label="Combinação dos critérios"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Atender a todos os critérios</SelectItem><SelectItem value="any">Atender a pelo menos um</SelectItem></SelectContent></Select></div>
      <label className="flex items-center gap-2 text-xs text-muted-foreground"><Switch checked={automatic} onCheckedChange={setAutomatic} />Busca automática</label>
      <div className="ml-auto flex gap-2">{running && <Button variant="outline" onClick={cancel}><X />Cancelar</Button>}<Button disabled={!valid || running} onClick={() => setRequest(n => n + 1)}>{running ? <Loader2 className="animate-spin motion-reduce:animate-none" /> : <Search />}{running ? 'Buscando…' : 'Buscar'}</Button></div>
    </div>}
    {failure && <p role="alert" className="mt-4 text-sm text-destructive">{failure}</p>}
    {report && <section className="mt-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div aria-live="polite"><h2 className="text-base font-semibold">{ranked.length} {ranked.length === 1 ? 'ativo encontrado' : 'ativos encontrados'}</h2><p className="mt-1 text-xs text-muted-foreground">{report.finished ? 'Busca concluída' : running ? 'Varredura em andamento' : 'Resultado parcial'} · {report.checked} de {scopedStocks.length} analisados</p></div>
        {ranked.length > 0 && <div className="flex max-w-full items-center gap-2"><Select value={effectiveSort} onValueChange={setSortId}><SelectTrigger className="w-52 sm:w-72" aria-label="Ranquear por"><SelectValue /></SelectTrigger><SelectContent>{rules.map(r => <SelectItem key={r.id} value={r.id}>{ruleLabel(r)}</SelectItem>)}</SelectContent></Select><Button variant="outline" size="icon" title={sortDirection === 'desc' ? 'Maior para menor' : 'Menor para maior'} aria-label="Inverter ordem do ranking" onClick={() => setSortDirection(d => d === 'asc' ? 'desc' : 'asc')}><ArrowUpDown /></Button></div>}
      </div>
      {report.unavailable > 0 && <p className="mb-3 text-xs text-warning">{report.unavailable} ativos sem dados suficientes para um ou mais critérios. Dados ausentes não são considerados como zero.</p>}
      {!!report.failures.length && <details className="mb-3 text-xs text-muted-foreground"><summary className="cursor-pointer">Histórico indisponível para {report.failures.length} ativos</summary><ul className="mt-2 space-y-1">{report.failures.map(f => <li key={f}>{f}</li>)}</ul></details>}
      {running && <div role="progressbar" aria-valuenow={report.checked} aria-valuemin={0} aria-valuemax={scopedStocks.length} className="mb-4 text-xs font-mono text-primary">{Math.round(report.checked / Math.max(1, scopedStocks.length) * 100)}% · {report.checked}/{scopedStocks.length}</div>}
      {ranked.length > 0 ? <div className="overflow-x-auto border-y border-border">
        <table className="w-full text-sm"><thead><tr className="border-b border-border bg-secondary/40 text-xs text-muted-foreground"><th className="px-3 py-3 text-left">#</th><th className="sticky left-0 z-10 min-w-44 bg-background px-3 py-3 text-left">Ativo</th><th className="whitespace-nowrap px-3 py-3 text-right">Preço</th><th className="px-3 py-3 text-left">Setor</th><th className="whitespace-nowrap px-3 py-3 text-center">Critérios</th>{rules.map(r => <th key={r.id} className="min-w-36 px-3 py-3 text-right">{ruleLabel(r)}</th>)}<th className="px-3 py-3" /></tr></thead>
          <tbody>{ranked.map((row, i) => <tr key={row.stock.ticker} className="border-b border-border/50 hover:bg-secondary/30"><td className="px-3 py-3 font-mono text-xs text-muted-foreground">{i + 1}</td><td className="sticky left-0 z-10 bg-background px-3 py-3"><div className="flex items-center gap-1"><StockGroupMarker ticker={row.stock.ticker} /><Button variant="link" className="h-auto p-0 font-semibold" onClick={() => setSelectedStock(row.stock)}>{row.stock.ticker}</Button><span className="ml-1 text-[10px] text-muted-foreground">{row.stock.tipo}</span></div><p className="mt-1 max-w-44 truncate text-xs text-muted-foreground" title={row.stock.nome}>{row.stock.nome}</p></td><td className="whitespace-nowrap px-3 py-3 text-right font-mono text-xs">R$ {row.stock.preco.toFixed(2)}</td><td className="min-w-40 px-3 py-3 text-xs text-muted-foreground">{sectorLabel(row.stock.setor)}</td><td className="px-3 py-3 text-center font-mono text-xs text-primary">{row.matched}/{rules.length}</td>{rules.map(r => <td key={r.id} className="whitespace-nowrap px-3 py-3 text-right font-mono text-xs">{formatValue(r, row.values[r.id])}</td>)}<td className="px-3 py-3"><PortfolioChartButton ticker={row.stock.ticker} /></td></tr>)}</tbody></table>
      </div> : report.finished && <p className="py-10 text-center text-sm text-muted-foreground">Nenhum ativo atende aos critérios selecionados.</p>}
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Fundamentos: {data.fonte === 'snapshot' ? 'catálogo de referência' : 'Fundamentus'} · atualizado em {new Date(data.updatedAt).toLocaleString('pt-BR')}. Preços usam a cotação já disponível no app ou o catálogo. Variações e sequências usam fechamentos Yahoo Finance, sem somar proventos; eventos societários podem afetar a comparação. Períodos em dias/semanas/meses/anos são corridos; sequências e recorrências contam pregões encerrados. Em combinações alternativas, mais critérios atendidos vêm primeiro.</p>
    </section>}
    {selectedStock && <StockDetailModal stock={selectedStock} onClose={() => setSelectedStock(null)} />}
  </div>;
}
