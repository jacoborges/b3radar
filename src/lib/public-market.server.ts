import { Unzip, UnzipInflate } from "fflate";
import {
  csvCells,
  parseCotahist,
  parseCvmRow,
  financialPeriods,
  type OfficialAccount,
} from "./public-market";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
type Client = SupabaseClient<Database>;
export async function publicMode(client: Client, userId: string) {
  const { data, error } = await client
    .from("user_settings")
    .select("public_data_enabled")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error("Não foi possível consultar a preferência de fontes.");
  return data?.public_data_enabled !== false;
}
/** Incremental ZIP decoding: selected members only, bounded bytes/time/line size. */
export async function zipLines(
  url: string,
  accepts: (name: string) => boolean,
  line: (name: string, text: string) => void,
  maxCompressed = 45_000_000,
) {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => {
        controller.abort();
        reject(
          new Error("A fonte não concluiu o arquivo no prazo seguro. Tente um período menor."),
        );
      },
      maxCompressed <= 8_000_000 ? 15000 : 45000,
    );
  });
  try {
    const response = await Promise.race([fetch(url, { signal: controller.signal }), deadline]);
    if (!response.ok || !response.body)
      throw new Error(`Arquivo oficial indisponível (${response.status}).`);
    if (Number(response.headers.get("content-length")) > maxCompressed)
      throw new Error("Arquivo excede o limite seguro de importação.");
    let compressed = 0,
      expanded = 0,
      failure: Error | null = null,
      matched = 0;
    const unzip = new Unzip((file) => {
      if (!accepts(file.name)) return;
      matched++;
      const decoder = new TextDecoder("iso-8859-1");
      let pending = "";
      file.ondata = (error, chunk, final) => {
        if (error) {
          failure = error;
          return;
        }
        expanded += chunk.length;
        if (expanded > 650_000_000) {
          failure = new Error("Arquivo expandido excede limite seguro.");
          file.terminate();
          return;
        }
        pending += decoder.decode(chunk, { stream: !final });
        let idx: number;
        while ((idx = pending.indexOf("\n")) >= 0) {
          const text = pending.slice(0, idx).replace(/\r$/, "");
          pending = pending.slice(idx + 1);
          line(file.name, text);
        }
        if (pending.length > 20000) {
          failure = new Error("Linha oficial inválida.");
          file.terminate();
        }
        if (final && pending) line(file.name, pending);
      };
      file.start();
    });
    unzip.register(UnzipInflate);
    const reader = response.body.getReader();
    try {
      for (;;) {
        const { done, value } = await Promise.race([reader.read(), deadline]);
        if (done) {
          unzip.push(new Uint8Array(), true);
          break;
        }
        compressed += value.length;
        if (compressed > maxCompressed) throw new Error("Arquivo excede limite seguro.");
        unzip.push(value);
        if (failure) throw failure;
      }
      if (failure) throw failure;
      if (!matched) throw new Error("Arquivo não contém demonstrativos esperados.");
    } finally {
      void reader.cancel().catch(() => {});
    }
  } finally {
    clearTimeout(timer!);
    controller.abort();
  }
}
function b3Url(method: string, payload: object) {
  return `https://sistemaswebb3-listados.b3.com.br/listedCompaniesProxy/CompanyCall/${method}/${btoa(JSON.stringify(payload))}`;
}
export async function resolveIssuer(client: Client, ticker: string) {
  const { data: cached } = await client
    .from("cvm_issuers")
    .select("*")
    .eq("ticker", ticker)
    .maybeSingle();
  if (cached && Date.now() - Date.parse(cached.verified_at) < 7 * 86400000) return cached;
  const searchUrl = b3Url("GetInitialCompanies", {
    language: "pt-br",
    pageNumber: 1,
    pageSize: 20,
    company: ticker.slice(0, 4),
  });
  const response = await fetch(searchUrl, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error("Cadastro B3 indisponível.");
  const search = (await response.json()) as {
    results?: Array<{ codeCVM: string; issuingCompany: string }>;
  };
  const company = search.results?.find((c) => c.issuingCompany === ticker.slice(0, 4));
  if (!company) throw new Error("Emissor não confirmado pela B3 para este ticker.");
  const source_url = b3Url("GetDetail", { codeCVM: company.codeCVM, language: "pt-br" });
  const detail = await fetch(source_url, { signal: AbortSignal.timeout(12000) });
  const d = (await detail.json()) as {
    cnpj?: string;
    companyName?: string;
    otherCodes?: Array<{ code: string }>;
  };
  if (!detail.ok || !d.otherCodes?.some((c) => c.code === ticker) || !d.cnpj || !d.companyName)
    throw new Error("Classe do ativo não confirmada no cadastro B3.");
  const row = {
    ticker,
    cnpj: d.cnpj.replace(/\D/g, "").padStart(14, "0"),
    cvm_code: company.codeCVM,
    name: d.companyName,
    source_url,
    verified_at: new Date().toISOString(),
  };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const confirmed = d.otherCodes
    .filter((c) => /^[A-Z]{4}\d{1,2}$/.test(c.code))
    .map((c) => ({ ...row, ticker: c.code }));
  const { error } = await supabaseAdmin.from("cvm_issuers").upsert(confirmed);
  if (error) throw new Error("Não foi possível guardar vínculo B3/CVM.");
  return row;
}
export async function quoteHistory(client: Client, ticker: string, start: string, end: string) {
  const out: Array<{ date: string; close: number }> = [];
  let offset = 0;
  for (;;) {
    const { data, error } = await client
      .from("b3_daily_quotes")
      .select("date,close")
      .eq("ticker", ticker)
      .gte("date", start)
      .lte("date", end)
      .order("date")
      .range(offset, offset + 499);
    if (error) throw new Error("Histórico B3 indisponível.");
    if (!data?.length) break;
    out.push(...data);
    offset += data.length;
  }
  return out;
}
export async function issuerPeriods(client: Client, ticker: string) {
  const { data: issuer } = await client
    .from("cvm_issuers")
    .select("*")
    .eq("ticker", ticker)
    .maybeSingle();
  if (!issuer) return { issuer: null, periods: [] };
  const accounts: OfficialAccount[] = [];
  let offset = 0;
  for (;;) {
    const { data, error } = await client
      .from("cvm_accounts")
      .select("*")
      .eq("cnpj", issuer.cnpj)
      .gte("period_end", "2010-01-01")
      .in("account", [
        "1.01",
        "1.01.01",
        "2.01",
        "2.01.04",
        "2.02.01",
        "2.03",
        "3.01",
        "3.05",
        "3.11",
        "6.01",
      ])
      .order("period_end")
      .order("report")
      .order("statement")
      .order("account")
      .order("version")
      .range(offset, offset + 499);
    if (error) throw new Error("Histórico CVM indisponível.");
    if (!data?.length) break;
    accounts.push(...data);
    offset += data.length;
  }
  // Small, issuer-scoped projection for cash-flow inputs whose subaccount codes vary by issuer.
  let extraOffset = 0;
  for (;;) {
    const { data: extra, error } = await client
      .from("cvm_accounts")
      .select("*")
      .eq("cnpj", issuer.cnpj)
      .gte("period_end", "2010-01-01")
      .or(
        "description.ilike.%imobilizado%,description.ilike.%deprecia%,description.ilike.%despesas financeiras%",
      )
      .order("period_end")
      .order("report")
      .order("statement")
      .order("account")
      .order("period_start")
      .order("version")
      .range(extraOffset, extraOffset + 199);
    if (error) throw new Error("Insumos de fluxo de caixa indisponíveis.");
    if (!extra?.length) break;
    accounts.push(...extra);
    extraOffset += extra.length;
  }
  return { issuer, periods: financialPeriods(accounts) };
}
export async function importOfficial(
  client: Client,
  ticker: string,
  year: number,
  report: "DFP" | "ITR" | "B3" | "B3_MONTH",
  date: string,
) {
  const issuer = report === "DFP" || report === "ITR" ? await resolveIssuer(client, ticker) : null;
  const scope =
    report === "B3"
      ? `B3:${date}`
      : report === "B3_MONTH"
        ? `B3_MONTH:${ticker}:${date.slice(0, 7)}`
        : `${report}:${issuer?.cnpj ?? ticker}:${year}`;
  const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
  const { data: prior, error: priorError } = await admin
    .from("market_imports")
    .select("*")
    .eq("scope", scope)
    .maybeSingle();
  if (priorError) throw new Error("Não foi possível consultar o estado da importação oficial.");
  if (
    prior &&
    Date.now() - Date.parse(prior.updated_at) <
      (prior.status === "running" ? 60000 : prior.status === "error" ? 30 * 60000 : 12 * 3600000)
  ) {
    if (prior.status === "error")
      throw new Error(prior.error ?? "A fonte oficial falhou recentemente. Tente novamente mais tarde.");
    return {
      status: prior.status === "running" ? "running" as const : "complete" as const,
      rows: prior.row_count,
      message:
        prior.status === "running"
          ? "Importação já em andamento."
          : "Dados já importados; cache oficial preservado.",
    };
  }
  if (prior) {
    const { data, error } = await admin
      .from("market_imports")
      .update({ status: "running", updated_at: new Date().toISOString(), error: null })
      .eq("scope", scope)
      .eq("updated_at", prior.updated_at)
      .select("scope");
    if (error) throw new Error("Não foi possível iniciar a importação oficial.");
    if (!data?.length) return { status: "running" as const, rows: 0, message: "Importação já em andamento." };
  } else {
    const { error } = await admin.from("market_imports").insert({ scope, source: report });
    if (error) {
      if (error.code === "23505") return { status: "running" as const, rows: 0, message: "Importação já em andamento." };
      throw new Error("Não foi possível iniciar a importação oficial.");
    }
  }
  try {
    let rows: object[] = [];
    let table: "b3_daily_quotes" | "cvm_accounts";
    if (report === "B3_MONTH") {
      table = "b3_daily_quotes";
      const month = date.slice(5, 7);
      const url = `https://bvmf.bmfbovespa.com.br/InstDados/SerHist/COTAHIST_M${month}${year}.ZIP`;
      const quotes: object[] = [];
      await zipLines(
        url,
        (n) => n.toUpperCase().endsWith(".TXT"),
        (_n, l) => {
          if (l.slice(12, 24).trim() !== ticker) return;
          const q = parseCotahist(l, url);
          if (
            q &&
            q.date.startsWith(date.slice(0, 7)) &&
            q.date <= new Date().toISOString().slice(0, 10)
          )
            quotes.push(q);
        },
        20_000_000,
      );
      rows = quotes;
    } else if (report === "B3") {
      table = "b3_daily_quotes";
      const [y, m, d] = date.split("-");
      const url = `https://bvmf.bmfbovespa.com.br/InstDados/SerHist/COTAHIST_D${d}${m}${y}.ZIP`;
      const quotes = new Map<string, ReturnType<typeof parseCotahist>>();
      await zipLines(
        url,
        (n) => n.toUpperCase().endsWith(".TXT"),
        (_n, l) => {
          const q = parseCotahist(l, url);
          if (q && q.date === date) quotes.set(q.ticker, q);
        },
        8_000_000,
      );
      rows = [...quotes.values()].filter(Boolean) as object[];
    } else {
      table = "cvm_accounts";
      if (!issuer) throw new Error("Emissor não confirmado.");
      const url = `https://dados.cvm.gov.br/dados/cia_aberta/doc/${report}/DADOS/${report.toLowerCase()}_cia_aberta_${year}.zip`;
      const headers = new Map<string, string[]>();
      const accounts = new Map<string, OfficialAccount>();
      await zipLines(
        url,
        (n) => /_(BPA|BPP|DRE|DFC_MI|DFC_MD)_con_\d{4}\.csv$/i.test(n),
        (name, l) => {
          if (!headers.has(name)) {
            const h = csvCells(l);
            if (!h.includes("CNPJ_CIA") || !h.includes("VL_CONTA"))
              throw new Error("Formato CVM desconhecido.");
            headers.set(name, h);
            return;
          }
          const statement = name.match(/_(BPA|BPP|DRE|DFC_MI|DFC_MD)_con_/i)?.[1];
          if (!statement) return;
          const row = parseCvmRow(headers.get(name)!, l, issuer.cnpj, report, statement, url);
          if (row)
            accounts.set(
              `${row.period_end}:${row.period_start}:${row.statement}:${row.account}:${row.version}`,
              row,
            );
        },
      );
      rows = [...accounts.values()];
    }
    if (rows.length > 20000) throw new Error("Período excede o limite seguro de registros.");
    if (!rows.length) throw new Error("Nenhum registro oficial disponível para o período/emissor.");
    for (let i = 0; i < rows.length; i += 200) {
      const { error } = await admin.from(table).upsert(rows.slice(i, i + 200) as never);
      if (error) throw new Error("Não foi possível gravar os dados oficiais.");
    }
    const { error: completionError } = await admin
      .from("market_imports")
      .update({
        status: "complete",
        row_count: rows.length,
        error: null,
        updated_at: new Date().toISOString(),
      })
      .eq("scope", scope);
    if (completionError) throw new Error("Os dados foram gravados, mas não foi possível confirmar a conclusão da importação.");
    return { status: "complete" as const, rows: rows.length, message: `${rows.length} registros oficiais importados.` };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Fonte indisponível.";
    await admin
      .from("market_imports")
      .update({ status: "error", error: message, updated_at: new Date().toISOString() })
      .eq("scope", scope);
    throw new Error(message);
  }
}
export async function publicFundamentalFields(client: Client, ticker: string) {
  let { periods } = await issuerPeriods(client, ticker);
  const year = new Date().getUTCFullYear() - 1;
  if (!periods.some((p) => p.report === "DFP" && p.date.startsWith(String(year)))) {
    try {
      await importOfficial(client, ticker, year, "DFP", `${year}-12-31`);
      periods = (await issuerPeriods(client, ticker)).periods;
    } catch {
      /* Keep already imported annual data; never wake BRAPI. */
    }
  }
  const annual = [...periods].reverse().find((p) => p.report === "DFP");
  if (!annual) return null;
  return {
    roe: annual.roe,
    margemLiquida: annual.margemLiquida,
    margemEbit: annual.margemEbit,
    liquidezCorrente: annual.liquidezCorrente,
    divBrutaPatrimonio:
      annual.divida !== null && annual.patrimonio !== null && annual.patrimonio !== 0
        ? annual.divida / annual.patrimonio
        : null,
  };
}
export async function publicValuation(client: Client, ticker: string) {
  await publicFundamentalFields(client, ticker);
  const { periods } = await issuerPeriods(client, ticker);
  const p = [...periods].reverse().find((p) => p.report === "DFP");
  const { data: q } = await client
    .from("b3_daily_quotes")
    .select("close,date")
    .eq("ticker", ticker)
    .order("date", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data: selic } = await client
    .from("macro_series")
    .select("last_value")
    .eq("code", "selic_meta")
    .maybeSingle();
  return {
    ticker,
    precoAtual: q?.close ?? null,
    marketCap: null,
    acoes: null,
    dividaTotal: p?.divida ?? null,
    caixa: p?.caixa ?? null,
    dividaLiquida:
      p?.divida !== null && p?.divida !== undefined && p.caixa !== null ? p.divida - p.caixa : null,
    beta: null,
    receita: p?.receita ?? null,
    ebit: p?.ebit ?? null,
    lucroLiquido: p?.lucro ?? null,
    depreciacao: p?.depreciacao ?? null,
    capex: p?.capex ?? null,
    despesaFinanceira: p?.despesaFinanceira ?? null,
    selic: selic?.last_value ? selic.last_value / 100 : null,
    fonte: p ? "CVM · DFP consolidada + B3" : null,
    atualizadoEm: p?.date ?? null,
    observacao:
      "BRAPI adormecida. Capital, composição de classes e premissas não confirmadas não são estimados. DFP anual; preços B3 não ajustados.",
    derivacoes: [],
    errorCode: p ? null : ("sem-demonstracoes" as const),
    setorFinanceiro: (await import("./valuation-ddm")).isSetorFinanceiroNome(
      (await import("./stocks-fundamentus.json")).default.find((r) => r.t === ticker)?.s,
    ),
    error: p
      ? "Demonstrações CVM disponíveis na ficha. O FCD aguarda capital e quantidade de ações confirmados; não será calculado com valores estimados."
      : "Importe o demonstrativo anual CVM na ficha do ativo ou em Ajustes.",
  };
}
export async function mergePublicList(
  client: Client,
  userId: string,
  rows: import("./stocks.functions").RawStockRow[],
) {
  if (!(await publicMode(client, userId))) return { rows, official: false };
  const { data, error } = await client.rpc("latest_cvm_list_metrics", {
    tickers: rows.map((r) => r.t),
  });
  if (error) throw new Error("Não foi possível consultar indicadores CVM.");
  const byTicker = new Map((data ?? []).map((r) => [r.ticker, r]));
  return {
    official: byTicker.size > 0,
    rows: rows.map((row) => {
      const c = byTicker.get(row.t);
      if (!c) return row;
      return {
        ...row,
        roe: c.roe ?? row.roe,
        ml: c.margem_liquida ?? row.ml,
        me: c.margem_ebit ?? row.me,
        lc: c.liquidez_corrente ?? row.lc,
        dp: c.divida_patrimonio ?? row.dp,
      };
    }),
  };
}
