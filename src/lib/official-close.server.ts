import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { resolveOfficialClose } from "./official-close";
import { importOfficial } from "./public-market.server";

export async function fetchOfficialClose(client: SupabaseClient<Database>, ticker: string, date: string) {
  const timestamp = Date.parse(`${date}T00:00:00Z`);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== date || date > new Date().toISOString().slice(0, 10))
    throw new Error("Informe uma data válida, não futura, para consultar o fechamento.");
  return resolveOfficialClose(ticker, date, async () => {
    const { data, error } = await client.from("b3_daily_quotes").select("ticker,date,close")
      .eq("ticker", ticker).eq("date", date).maybeSingle();
    if (error) throw new Error("Não foi possível ler o histórico B3. Tente novamente.");
    return data ? { ticker: data.ticker, date: data.date, price: Number(data.close) } : null;
  }, async (period) => {
    const result = await importOfficial(client, ticker, Number(date.slice(0, 4)), period, date);
    return result.status;
  });
}