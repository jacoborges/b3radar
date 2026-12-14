import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { ValuationInputs } from "@/lib/valuation";

const inputSchema = z.object({
  ticker: z.string().trim().min(4).max(8).toUpperCase(),
  token: z.string().trim().min(1).max(120).optional(),
});

export const getValuationInputs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => inputSchema.parse(data))
  .handler(async ({ data, context }): Promise<ValuationInputs> => {
    const { publicMode, publicValuation } = await import("./public-market.server");
    setResponseHeader("cache-control", "no-store");
    if (await publicMode(context.supabase, context.userId)) return publicValuation(context.supabase, data.ticker);
    const { collectValuationInputs } = await import("@/lib/valuation.server");
    const result = await collectValuationInputs(data.ticker, data.token);
    setResponseHeader(
      "cache-control",
      "no-store",
    );
    return result;
  });
