import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  getTickerFundamentus,
  type TickerFundamentusPayload,
} from "@/lib/stocks.functions";

const TWELVE_HOURS = 12 * 60 * 60 * 1000;

export interface UseTickerFundamentalsResult {
  data: TickerFundamentusPayload | null;
  isLoading: boolean;
  isFetching: boolean;
  error: string | null;
}

export function useTickerFundamentals(
  ticker: string | null,
): UseTickerFundamentalsResult {
  const queryClient = useQueryClient();
  const call = useServerFn(getTickerFundamentus);
  const t = ticker ?? "";

  const q = useQuery({
    queryKey: ["fundamentus-ticker", t],
    queryFn: () => call({ data: { ticker: t } }),
    enabled: !!ticker,
    staleTime: TWELVE_HOURS,
    gcTime: TWELVE_HOURS * 4,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });

  useEffect(() => {
    if (q.data?.fonte === "cvm") {
      void queryClient.invalidateQueries({ queryKey: ["public-market", t] });
      void queryClient.invalidateQueries({ queryKey: ["stocks-all"] });
    }
  }, [q.data?.fonte, q.data?.updatedAt, queryClient, t]);

  return {
    data: q.data ?? null,
    isLoading: q.isLoading,
    isFetching: q.isFetching,
    error: q.error ? String(q.error) : null,
  };
}
