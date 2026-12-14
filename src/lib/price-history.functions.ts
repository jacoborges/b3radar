import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { fetchPriceHistory } from "./price-history.server";
import type { PriceHistoryResult, PriceYear } from "./price-history.server";

export type { PriceHistoryResult, PriceYear };

export const getPriceHistory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ ticker: z.string().trim().min(4).max(7).toUpperCase() }).parse(data),
  )
  .handler(async ({ data, context }): Promise<PriceHistoryResult> => {
    const { publicMode, quoteHistory } = await import("./public-market.server");
    if (await publicMode(context.supabase, context.userId)) {
      const { annualPriceSummary } = await import("./public-market");
      const points = await quoteHistory(context.supabase, data.ticker, `${new Date().getUTCFullYear()-11}-01-01`, new Date().toISOString().slice(0,10));
      return { anos: annualPriceSummary(points), fonte: points.length ? "b3" : null, error: points.length ? null : "Importe os pregões B3 para consultar o histórico oficial." };
    }
    setResponseHeader(
      "cache-control",
      "no-store",
    );
    return fetchPriceHistory(data.ticker);
  });
