import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
const ticker = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{4}\d{1,2}$/);
export const getPublicDataPreference = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { publicMode } = await import("./public-market.server");
    return { enabled: await publicMode(context.supabase, context.userId) };
  });
export const setPublicDataPreference = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ enabled: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("user_settings")
      .upsert(
        { user_id: context.userId, public_data_enabled: data.enabled },
        { onConflict: "user_id" },
      );
    if (error) throw new Error("Não foi possível salvar preferência.");
    return { enabled: data.enabled };
  });
export const getPublicMarketData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ ticker }).parse(d))
  .handler(async ({ data, context }) => {
    const { issuerPeriods, quoteHistory, publicMode } = await import("./public-market.server");
    const start = `${new Date().getUTCFullYear() - 11}-01-01`,
      end = new Date().toISOString().slice(0, 10);
    const [financial, quotes, enabled] = await Promise.all([
      issuerPeriods(context.supabase, data.ticker),
      quoteHistory(context.supabase, data.ticker, start, end),
      publicMode(context.supabase, context.userId),
    ]);
    return { ...financial, quotes, enabled };
  });
export const importPublicMarketData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        ticker,
        year: z.number().int().min(1986).max(new Date().getUTCFullYear()),
        report: z.enum(["DFP", "ITR", "B3", "B3_MONTH"]),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    if ((data.report === "DFP" || data.report === "ITR") && data.year < 2010)
      throw new Error("DFP/ITR disponíveis a partir de 2010.");
    if (
      data.report === "B3" &&
      (!Number.isFinite(Date.parse(data.date)) ||
        data.date > new Date().toISOString().slice(0, 10) ||
        data.date < "1986-01-01")
    )
      throw new Error("Data de negociação inválida.");
    if (
      data.report === "B3_MONTH" &&
      (!data.date.endsWith("-01") || data.date.slice(0, 4) !== String(data.year))
    )
      throw new Error("Mês de importação inválido.");
    const { importOfficial } = await import("./public-market.server");
    return importOfficial(context.supabase, data.ticker, data.year, data.report, data.date);
  });
export const getCvmStatementAccounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        ticker,
        report: z.enum(["DFP", "ITR"]),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        offset: z.number().int().min(0).max(20000).default(0),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: issuer } = await context.supabase
      .from("cvm_issuers")
      .select("cnpj")
      .eq("ticker", data.ticker)
      .maybeSingle();
    if (!issuer) return { rows: [], count: 0 };
    const { data: latest } = await context.supabase
      .from("cvm_accounts")
      .select("version")
      .eq("cnpj", issuer.cnpj)
      .eq("report", data.report)
      .eq("period_end", data.date)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!latest) return { rows: [], count: 0 };
    const {
      data: rows,
      count,
      error,
    } = await context.supabase
      .from("cvm_accounts")
      .select("statement,account,description,value,period_start,period_end,version", {
        count: "exact",
      })
      .eq("cnpj", issuer.cnpj)
      .eq("report", data.report)
      .eq("period_end", data.date)
      .eq("version", latest.version)
      .order("statement")
      .order("account")
      .order("period_start")
      .range(data.offset, data.offset + 199);
    if (error) throw new Error("Demonstrativo indisponível.");
    return { rows: rows ?? [], count: count ?? 0 };
  });
