import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { HistoryResponse } from './advanced-search.server';
export const getSearchHistories = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ tickers: z.array(z.string().regex(/^[A-Z]{4}\d{1,2}$/)).min(1).max(12), start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(data))
  .handler(async ({ data }): Promise<HistoryResponse[]> => {
    const startMs = Date.parse(data.start);
    if (!Number.isFinite(startMs) || startMs > Date.now() || Date.now() - startMs > 3700 * 86400000) throw new Error('Período fora do histórico disponível.');
    const { fetchSearchHistory } = await import('./advanced-search.server');
    const tickers = [...new Set(data.tickers)];
    const out: HistoryResponse[] = [];
    for (let i = 0; i < tickers.length; i += 3) out.push(...await Promise.all(tickers.slice(i, i + 3).map(t => fetchSearchHistory(t, data.start))));
    return out;
  });
