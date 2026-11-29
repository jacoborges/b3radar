import { describe, expect, it } from 'vitest';
import { buildStocks } from './stocks-data';
import { FUNDAMENTAL_KEYS } from './indicators';
import { METRIC_OPTIONS, evaluateRule, evaluateStock, historyStart, metricValue, normalizeHistory, parseNumber, periodChange, periodStart, rankResults, ruleError, sequenceCount, type SearchRule, type DailyClose, type SearchContext } from './advanced-search';
const base = buildStocks([{ t: 'TEST4', n: 'Teste', s: 'Teste', tp: 'PN', p: 10, pl: 5, pvp: 1, dy: 8, roe: 15, roic: 12, ml: 20, me: 25, dp: 0.5, lc: 2, cr: 10, vm: 1, lq: 1 }])[0];
if (!base) throw new Error('Missing fixture');
const stock = base;
const rule = (patch: Partial<SearchRule> = {}): SearchRule => ({ id: 'a', kind: 'metric', metric: 'preco', comparison: 'gte', value: '10', upper: '', period: '7', unit: 'days', direction: 'down', occurrences: '3', ...patch });
const points: DailyClose[] = [{ date: '2026-11-20', close: 100 }, { date: '2026-11-23', close: 95 }, { date: '2026-11-24', close: 90 }, { date: '2026-11-25', close: 85 }, { date: '2026-11-26', close: 80 }, { date: '2026-11-27', close: 75 }];
const ctx: SearchContext = { today: '2026-11-28', history: points, divisor: 0.07 };
describe('advanced search', () => {
  it('offers all app fundamental indicators and price exactly once', () => {
    for (const key of FUNDAMENTAL_KEYS) expect(METRIC_OPTIONS.filter(m => m.key === key)).toHaveLength(1);
    expect(new Set(METRIC_OPTIONS.map(m => m.key)).size).toBe(METRIC_OPTIONS.length);
  });
  it('starts without criteria and returns no results', () => expect(evaluateStock(stock, [], 'all', ctx)).toBeNull());
  it('accepts comma decimals but not empty or malformed numeric values', () => {
    expect(parseNumber('0,07')).toBe(0.07); expect(parseNumber('')).toBeNull(); expect(parseNumber('10x')).toBeNull();
  });
  it('combines price and fundamentals using all or any rules', () => {
    const filters = [rule(), rule({ id: 'b', metric: 'pl', comparison: 'lte', value: '4' })];
    expect(evaluateStock(stock, filters, 'all', ctx)).toBeNull();
    expect(evaluateStock(stock, filters, 'any', ctx)?.matched).toBe(1);
    expect(evaluateStock(stock, filters.slice(0, 1), 'all', ctx)?.matched).toBe(1);
  });
  it('allows inclusive between bounds and rejects reversed bounds', () => {
    expect(evaluateRule(stock, rule({ comparison: 'between', value: '5', upper: '10' }), ctx).matches).toBe(true);
    expect(ruleError(rule({ comparison: 'between', value: '10', upper: '5' }))).not.toBeNull();
  });
  it('calculates a 25% fall over one calendar week, not using generated app variations', () => {
    expect(periodChange(points, '2026-11-21', ctx.today)).toBe(-25);
    expect(evaluateRule(stock, rule({ kind: 'change', period: '1', unit: 'weeks', value: '25' }), ctx)).toEqual({ value: 25, matches: true });
    expect(evaluateRule(stock, rule({ kind: 'change', period: '1', unit: 'weeks', direction: 'up', value: '1' }), ctx).matches).toBe(false);
  });
  it('never accepts a rise as a small fall', () => {
    const history = points.map(p => ({ ...p, close: 200 - p.close }));
    expect(evaluateRule(stock, rule({ kind: 'change', comparison: 'lte', period: '1', unit: 'weeks', value: '10' }), { ...ctx, history }).matches).toBe(false);
  });
  it('supports calendar days, weeks, months and years with month-end clamping', () => {
    expect(periodStart('2026-11-28', 2, 'days')).toBe('2026-11-26');
    expect(periodStart('2026-11-28', 2, 'weeks')).toBe('2026-11-14');
    expect(periodStart('2026-03-31', 1, 'months')).toBe('2026-02-28');
    expect(periodStart('2024-02-29', 1, 'years')).toBe('2023-02-28');
  });
  it('requires x successive falls over x completed trading sessions', () => {
    expect(sequenceCount(points, 5, 'down', true)).toBe(5);
    expect(sequenceCount(points, 5, 'up', true)).toBe(0);
    expect(evaluateRule(stock, rule({ kind: 'streak', period: '5' }), ctx).matches).toBe(true);
    expect(sequenceCount(points, 6, 'down', true)).toBeNull();
  });
  it('an unchanged closing price breaks a successive sequence', () => {
    const flat = [...points.slice(0, -1), { date: '2026-11-27', close: 80 }];
    expect(sequenceCount(flat, 3, 'down', true)).toBe(0);
  });
  it('counts recurring rises even when they are not consecutive', () => {
    const history = points.map((p, i) => ({ ...p, close: [10, 11, 10, 12, 11, 13][i] ?? 10 }));
    expect(sequenceCount(history, 5, 'up', false)).toBe(3);
    expect(sequenceCount(history, 5, 'up', true)).toBe(1);
    expect(evaluateRule(stock, rule({ kind: 'recurrence', direction: 'up', period: '5', occurrences: '3' }), { ...ctx, history }).matches).toBe(true);
    expect(ruleError(rule({ kind: 'recurrence', period: '5', occurrences: '6' }))).not.toBeNull();
  });
  it('sorts and deduplicates historical dates without accepting invalid closes', () => {
    expect(normalizeHistory([...points].reverse().concat([{ date: '2026-11-27', close: 74 }, { date: '2026-11-28', close: 0 }])).at(-1)?.close).toBe(74);
  });
  it('rejects insufficient, stale and missing history instead of fabricating zeros', () => {
    expect(periodChange(points, '2026-11-01', ctx.today)).toBeNull();
    expect(periodChange(points, '2026-11-21', '2026-12-10')).toBeNull();
    expect(evaluateStock(stock, [rule({ kind: 'streak' })], 'all', { ...ctx, history: [] })).toBeNull();
    expect(evaluateRule(stock, rule({ kind: 'streak', period: '5' }), { ...ctx, today: '2026-12-10' }).value).toBeNull();
  });
  it('never uses estimated free float or generated daily variation as an observation', () => {
    expect(metricValue(stock, 'freeFloat', ctx)).toBeNull();
    expect(metricValue(stock, 'variacaoDia', { ...ctx, history: [] })).toBeNull();
    expect(metricValue(stock, 'variacaoDia', { ...ctx, dailyChange: 2.5 })).toBe(2.5);
  });
  it('uses shared P/VP and valuation math, and needs official data for Bazin', () => {
    expect(metricValue(stock, 'pvpFair', ctx)).toBe(10);
    expect(metricValue(stock, 'graham', ctx)).toBeCloseTo(Math.sqrt(22.5 * 2 * 10));
    expect(metricValue(stock, 'bazin', ctx)).toBeNull();
  });
  it('ranks matching rules first and lets the chosen criterion order ties', () => {
    const a = { stock, values: { a: 10 }, matched: 1, unavailable: 0 };
    const b = { ...a, stock: { ...stock, ticker: 'BETA4' }, values: { a: 20 } };
    const c = { ...a, stock: { ...stock, ticker: 'ALFA4' }, matched: 2, values: { a: 1 } };
    expect(rankResults([a, b, c], 'a', 'desc').map(x => x.stock.ticker)).toEqual(['ALFA4', 'BETA4', 'TEST4']);
    expect(rankResults([a, b], 'a', 'asc')[0]?.stock.ticker).toBe('TEST4');
  });
  it('rejects invalid and excessively long periods and requests a boundary buffer', () => {
    expect(ruleError(rule({ kind: 'change', period: '11', unit: 'years' }))).not.toBeNull();
    expect(ruleError(rule({ kind: 'streak', period: '0' }))).not.toBeNull();
    expect(historyStart([rule({ kind: 'change', period: '1', unit: 'years' })], ctx.today)).toBe('2025-11-18');
  });
});
