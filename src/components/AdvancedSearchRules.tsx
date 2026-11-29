import { X, TrendingDown, TrendingUp, Repeat2, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { InfoTip } from '@/components/InfoTip';
import { INDICATORS } from '@/lib/indicators';
import { METRIC_OPTIONS, PERIOD_LABELS, ruleError, ruleLabel, type SearchRule, type MetricKey, type Comparison, type PeriodUnit, type RuleKind } from '@/lib/advanced-search';

function makeRule(kind: RuleKind, metric: MetricKey = 'preco'): SearchRule {
  return { id: crypto.randomUUID(), kind, metric, comparison: 'gte', value: '', upper: '', period: '', unit: 'days', direction: kind === 'change' ? 'down' : 'up', occurrences: '' };
}
export function AdvancedSearchRules({ rules, onChange, disabled }: { rules: SearchRule[]; onChange: (rules: SearchRule[]) => void; disabled?: boolean }) {
  const update = (id: string, patch: Partial<SearchRule>) => onChange(rules.map(r => r.id === id ? { ...r, ...patch } : r));
  return <section className="border-y border-border py-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-sm font-semibold">Critérios <span className="ml-2 font-mono text-muted-foreground">{rules.length.toString().padStart(2, '0')}</span></h2>
      <div className="flex flex-wrap gap-2">
        <Popover><PopoverTrigger asChild><Button variant="outline" size="sm" disabled={disabled}><SlidersHorizontal />Indicadores e preço</Button></PopoverTrigger>
          <PopoverContent align="end" className="w-80 max-w-[calc(100vw-24px)]">
            <p className="mb-3 text-sm font-semibold">Indicadores e preço</p>
            <div className="max-h-80 space-y-3 overflow-y-auto">
              {METRIC_OPTIONS.map(m => { const selected = rules.some(r => r.kind === 'metric' && r.metric === m.key); return <label key={m.key} className="flex cursor-pointer items-center gap-2 text-xs">
                <Checkbox checked={selected} onCheckedChange={on => onChange(on ? [...rules, makeRule('metric', m.key)] : rules.filter(r => !(r.kind === 'metric' && r.metric === m.key)))} />
                <span>{m.label}</span>
              </label>; })}
            </div>
          </PopoverContent></Popover>
        <Button variant="outline" size="sm" disabled={disabled} onClick={() => onChange([...rules, makeRule('change')])}><TrendingDown />Variação por período</Button>
        <Button variant="outline" size="sm" disabled={disabled} onClick={() => onChange([...rules, makeRule('streak')])}><TrendingUp />Sequência de pregões</Button>
        <Button variant="outline" size="sm" disabled={disabled} onClick={() => onChange([...rules, makeRule('recurrence')])}><Repeat2 />Recorrência</Button>
      </div>
    </div>
    {rules.length > 0 && <div className="mt-4 space-y-3">{rules.map((r, index) => {
      const indicator = r.kind === 'metric' ? INDICATORS[r.metric] : undefined;
      const error = ruleError(r);
      return <div key={r.id} className="rounded-md border border-border bg-card px-3 py-3">
        <div className="mb-3 flex items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">{(index + 1).toString().padStart(2, '0')}</span>
          <h3 className="min-w-0 flex-1 text-sm font-medium">{r.kind === 'metric' ? ruleLabel(r) : r.kind === 'change' ? 'Variação por período' : r.kind === 'streak' ? 'Sequência de pregões' : 'Recorrência de movimentos'}</h3>
          {indicator && <InfoTip title={indicator.short} fundamentalista={indicator.fundamentalista} tecnica={indicator.tecnica} />}
          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" title="Remover critério" aria-label={`Remover critério ${index + 1}`} onClick={() => onChange(rules.filter(x => x.id !== r.id))}><X /></Button>
        </div>
        <div className="grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap">
          {r.kind !== 'metric' && <div className="min-w-0 sm:w-40"><p className="mb-1 text-xs text-muted-foreground">Movimento</p><Select value={r.direction} onValueChange={v => update(r.id, { direction: v === 'down' ? 'down' : 'up' })}><SelectTrigger aria-label={`Movimento ${index + 1}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="down">Queda</SelectItem><SelectItem value="up">Alta</SelectItem></SelectContent></Select></div>}
          {(r.kind === 'metric' || r.kind === 'change') && <>
            <div className="min-w-0 sm:w-44"><p className="mb-1 text-xs text-muted-foreground">Condição</p><Select value={r.comparison} onValueChange={v => update(r.id, { comparison: v as Comparison })}><SelectTrigger aria-label={`Condição ${index + 1}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="gte">Maior ou igual a</SelectItem><SelectItem value="lte">Menor ou igual a</SelectItem><SelectItem value="between">Entre</SelectItem><SelectItem value="eq">Igual a</SelectItem></SelectContent></Select></div>
            <div className="min-w-0 sm:w-32"><p className="mb-1 text-xs text-muted-foreground">{r.kind === 'change' ? 'Percentual (%)' : r.metric === 'valorMercado' ? 'Valor (R$ bi)' : r.metric === 'liquidezDiaria' ? 'Valor (R$ mi)' : r.comparison === 'between' ? 'Mínimo' : 'Valor'}</p><Input aria-label={`Valor ${index + 1}`} inputMode="decimal" value={r.value} placeholder="—" onChange={e => update(r.id, { value: e.target.value })} /></div>
            {r.comparison === 'between' && <div className="min-w-0 sm:w-32"><p className="mb-1 text-xs text-muted-foreground">Máximo</p><Input aria-label={`Máximo ${index + 1}`} inputMode="decimal" value={r.upper} placeholder="—" onChange={e => update(r.id, { upper: e.target.value })} /></div>}
          </>}
          {r.kind !== 'metric' && <div className="min-w-0 sm:w-32"><p className="mb-1 text-xs text-muted-foreground">{r.kind === 'change' ? 'Período' : 'Últimos pregões'}</p><Input aria-label={`Período ${index + 1}`} inputMode="numeric" value={r.period} placeholder="—" onChange={e => update(r.id, { period: e.target.value })} /></div>}
          {r.kind === 'change' && <div className="min-w-0 sm:w-32"><p className="mb-1 text-xs text-muted-foreground">Unidade</p><Select value={r.unit} onValueChange={v => update(r.id, { unit: v as PeriodUnit })}><SelectTrigger aria-label={`Unidade ${index + 1}`}><SelectValue /></SelectTrigger><SelectContent>{Object.entries(PERIOD_LABELS).map(([v, label]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}</SelectContent></Select></div>}
          {r.kind === 'recurrence' && <div className="min-w-0 sm:w-40"><p className="mb-1 text-xs text-muted-foreground">Mínimo de {r.direction === 'up' ? 'altas' : 'quedas'}</p><Input aria-label={`Recorrência ${index + 1}`} inputMode="numeric" value={r.occurrences} placeholder="—" onChange={e => update(r.id, { occurrences: e.target.value })} /></div>}
        </div>
        {error && <p className="mt-2 text-xs text-muted-foreground">{error}</p>}
        {r.kind === 'metric' && r.metric === 'freeFloat' && <p className="mt-2 text-xs text-warning">O catálogo atual contém estimativas de free float; sem dado observado, o ativo não atende a este critério.</p>}
      </div>;
    })}</div>}
  </section>;
}
