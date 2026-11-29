import { FUNDAMENTAL_KEYS, INDICATORS, type IndicatorKey } from './indicators';
import { fairPriceAtPvp1 } from './pvp-fair';
import { valuationValue, VALUATION_COLUMNS, type ValuationColumn } from './valuation-columns';
import type { Stock } from './stocks-data';
import type { EventoSocietario } from './dividend-intelligence';

export type MetricKey = IndicatorKey | 'pvpFair' | ValuationColumn;
export type PeriodUnit = 'days' | 'weeks' | 'months' | 'years';
export type Comparison = 'gte' | 'lte' | 'between' | 'eq';
export type RuleKind = 'metric' | 'change' | 'streak' | 'recurrence';
export interface SearchRule {
  id: string; kind: RuleKind; metric: MetricKey; comparison: Comparison;
  value: string; upper: string; period: string; unit: PeriodUnit;
  direction: 'up' | 'down'; occurrences: string;
}
export interface DailyClose { date: string; close: number }
export interface SearchContext {
  today: string; history: DailyClose[]; divisor: number; events?: EventoSocietario[];
  dailyChange?: number;
}
export const METRIC_OPTIONS: { key: MetricKey; label: string }[] = [
  ...FUNDAMENTAL_KEYS.map(key => ({ key, label: INDICATORS[key]?.short ?? key })),
  { key: 'pvpFair', label: 'Preço justo P/VP = 1' },
  ...VALUATION_COLUMNS.map(c => ({ key: c.key, label: c.label })),
];
export const PERIOD_LABELS: Record<PeriodUnit, string> = { days: 'dias', weeks: 'semanas', months: 'meses', years: 'anos' };
export function parseNumber(value: string): number | null {
  if (!value.trim()) return null;
  const n = Number(value.trim().replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
export function periodStart(today: string, count: number, unit: PeriodUnit): string {
  const date = new Date(`${today}T12:00:00Z`);
  if (unit === 'days' || unit === 'weeks') date.setUTCDate(date.getUTCDate() - count * (unit === 'weeks' ? 7 : 1));
  else {
    const day = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() - count * (unit === 'years' ? 12 : 1));
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    date.setUTCDate(Math.min(day, last));
  }
  return date.toISOString().slice(0, 10);
}
export function normalizeHistory(history: DailyClose[]): DailyClose[] {
  return [...new Map(history.filter(p => /^\d{4}-\d{2}-\d{2}$/.test(p.date) && Number.isFinite(p.close) && p.close > 0).map(p => [p.date, p])).values()].sort((a, b) => a.date.localeCompare(b.date));
}
export function periodChange(history: DailyClose[], start: string, today: string): number | null {
  const points = normalizeHistory(history).filter(p => p.date <= today);
  const end = points.at(-1);
  const first = points.filter(p => p.date <= start).at(-1);
  if (!end || !first || first.date === end.date) return null;
  const gap = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86400000;
  if (gap(first.date, start) > 7 || gap(end.date, today) > 7) return null;
  return (end.close / first.close - 1) * 100;
}
export function sequenceCount(history: DailyClose[], days: number, direction: 'up' | 'down', consecutive: boolean): number | null {
  const points = normalizeHistory(history).slice(-(days + 1));
  if (points.length < days + 1) return null;
  let count = 0;
  for (let i = points.length - 1; i > 0; i--) {
    const a = points[i - 1]; const b = points[i];
    if (!a || !b) return null;
    const match = direction === 'up' ? b.close > a.close : b.close < a.close;
    if (match) count++;
    else if (consecutive) break;
  }
  return count;
}
export function needsHistory(r: SearchRule): boolean {
  return r.kind !== 'metric' || ['variacaoDia', 'varD7', 'varD30'].includes(r.metric);
}
export function historyStart(rules: SearchRule[], today: string): string {
  let earliest = periodStart(today, 14, 'days');
  for (const r of rules) {
    let start = earliest;
    if (r.kind === 'change') start = periodStart(today, Number(r.period), r.unit);
    else if (r.kind === 'streak' || r.kind === 'recurrence') start = periodStart(today, Number(r.period) * 3 + 14, 'days');
    else if (r.metric === 'varD7' || r.metric === 'varD30') start = periodStart(today, r.metric === 'varD7' ? 7 : 30, 'days');
    if (start < earliest) earliest = start;
  }
  return periodStart(earliest, 10, 'days');
}
export function ruleError(r: SearchRule): string | null {
  if (r.kind === 'metric' || r.kind === 'change') {
    const value = parseNumber(r.value);
    if (value === null) return 'Preencha o valor do filtro.';
    if (r.kind === 'change' && value < 0) return 'Informe um percentual positivo.';
    if (r.comparison === 'between') {
      const upper = parseNumber(r.upper);
      if (upper === null || upper < value) return 'O máximo deve ser maior ou igual ao mínimo.';
    }
  }
  if (r.kind !== 'metric') {
    const period = parseNumber(r.period);
    if (period === null || period < 1 || !Number.isInteger(period)) return 'Informe um período inteiro positivo.';
    if (r.kind === 'change' && period * ({ days: 1, weeks: 7, months: 31, years: 366 }[r.unit]) > 3660) return 'O histórico disponível cobre até 10 anos.';
    if (r.kind !== 'change' && period > 1000) return 'Informe até 1.000 pregões.';
    if (r.kind === 'recurrence') {
      const n = parseNumber(r.occurrences);
      if (n === null || !Number.isInteger(n) || n < 1 || n > period) return 'A recorrência deve ficar entre 1 e o número de pregões.';
    }
  }
  return null;
}
export function metricValue(stock: Stock, key: MetricKey, ctx: SearchContext): number | null {
  if (key === 'pvpFair') return fairPriceAtPvp1(stock.preco, stock.pvp);
  if (VALUATION_COLUMNS.some(c => c.key === key)) return valuationValue(stock, key as ValuationColumn, ctx.divisor, ctx.events);
  // Free float in the base snapshot is estimated, never treat it as observed data.
  if (key === 'freeFloat') return null;
  if (key === 'variacaoDia') {
    if (ctx.dailyChange !== undefined) return ctx.dailyChange;
    const p = normalizeHistory(ctx.history).slice(-2);
    return p[0] && p[1] ? (p[1].close / p[0].close - 1) * 100 : null;
  }
  if (key === 'varD7' || key === 'varD30') return periodChange(ctx.history, periodStart(ctx.today, key === 'varD7' ? 7 : 30, 'days'), ctx.today);
  const value = stock[key as IndicatorKey];
  return Number.isFinite(value) ? value : null;
}
export function evaluateRule(stock: Stock, r: SearchRule, ctx: SearchContext): { value: number | null; matches: boolean } {
  let value: number | null;
  if (r.kind === 'metric') value = metricValue(stock, r.metric, ctx);
  else if (r.kind === 'change') {
    const change = periodChange(ctx.history, periodStart(ctx.today, Number(r.period), r.unit), ctx.today);
    value = change === null ? null : change * (r.direction === 'down' ? -1 : 1);
  } else {
    const end = normalizeHistory(ctx.history).at(-1);
    value = !end || (Date.parse(ctx.today) - Date.parse(end.date)) / 86400000 > 7 ? null : sequenceCount(ctx.history, Number(r.period), r.direction, r.kind === 'streak');
    return { value, matches: value !== null && value >= Number(r.kind === 'streak' ? r.period : r.occurrences) };
  }
  const target = parseNumber(r.value);
  if (value === null || target === null) return { value, matches: false };
  // A fall filter cannot accept a rise, even with "at most".
  if (r.kind === 'change' && value <= 0) return { value, matches: false };
  const matches = r.comparison === 'gte' ? value >= target : r.comparison === 'lte' ? value <= target : r.comparison === 'eq' ? Math.abs(value - target) < 1e-8 : value >= target && value <= (parseNumber(r.upper) ?? -Infinity);
  return { value, matches };
}
export interface SearchResult { stock: Stock; values: Record<string, number | null>; matched: number; unavailable: number }
export function evaluateStock(stock: Stock, rules: SearchRule[], mode: 'all' | 'any', ctx: SearchContext): SearchResult | null {
  const evaluations = rules.map(r => ({ id: r.id, ...evaluateRule(stock, r, ctx) }));
  const matched = evaluations.filter(e => e.matches).length;
  if (!rules.length || (mode === 'all' ? matched !== rules.length : matched === 0)) return null;
  return { stock, matched, unavailable: evaluations.filter(e => e.value === null).length, values: Object.fromEntries(evaluations.map(e => [e.id, e.value])) };
}
export function rankResults(rows: SearchResult[], ruleId: string, direction: 'asc' | 'desc'): SearchResult[] {
  return [...rows].sort((a, b) => {
    if (a.matched !== b.matched) return b.matched - a.matched;
    const av = a.values[ruleId]; const bv = b.values[ruleId];
    if (av == null && bv != null) return 1;
    if (av != null && bv == null) return -1;
    if (av != null && bv != null && av !== bv) return (av - bv) * (direction === 'asc' ? 1 : -1);
    return a.stock.ticker.localeCompare(b.stock.ticker);
  });
}
export function ruleLabel(r: SearchRule): string {
  if (r.kind === 'metric') return METRIC_OPTIONS.find(m => m.key === r.metric)?.label ?? r.metric;
  if (r.kind === 'change') return `${r.direction === 'down' ? 'Queda' : 'Alta'} · ${r.period} ${PERIOD_LABELS[r.unit]}`;
  return `${r.direction === 'down' ? 'Quedas' : 'Altas'} ${r.kind === 'streak' ? 'consecutivas' : 'recorrentes'} · ${r.period} pregões`;
}
