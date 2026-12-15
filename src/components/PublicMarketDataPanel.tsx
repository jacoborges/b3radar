import { useState, useRef, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getCvmStatementAccounts,
  getPublicMarketData,
  importPublicMarketData,
  getPublicDataPreference,
  setPublicDataPreference,
} from "@/lib/public-market.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
const money = (v: number | null) =>
  v === null
    ? "—"
    : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 });
export function PublicMarketDataPanel({ ticker: fixedTicker }: { ticker?: string }) {
  const qc = useQueryClient();
  const pref = useServerFn(getPublicDataPreference),
    setPref = useServerFn(setPublicDataPreference),
    load = useServerFn(getPublicMarketData),
    ingest = useServerFn(importPublicMarketData);
  const [draft, setDraft] = useState("TAEE4"),
    [selected, setSelected] = useState(""),
    [year, setYear] = useState(new Date().getUTCFullYear() - 1),
    [report, setReport] = useState<"DFP" | "ITR" | "B3" | "B3_YEAR">("DFP"),
    [date, setDate] = useState(new Date(Date.now() - 86400000).toISOString().slice(0, 10)),
    [end, setEnd] = useState(""),
    [message, setMessage] = useState("");
  const t = fixedTicker ?? selected;
  const [priceYear, setPriceYear] = useState(""),
    [priceOffset, setPriceOffset] = useState(0);
  const accountsFn = useServerFn(getCvmStatementAccounts);
  const [statement, setStatement] = useState<{ report: "DFP" | "ITR"; date: string } | null>(null),
    [offset, setOffset] = useState(0);
  const accounts = useQuery({
    queryKey: ["cvm-accounts", t, statement, offset],
    queryFn: () =>
      accountsFn({ data: { ticker: t, report: statement!.report, date: statement!.date, offset } }),
    enabled: !!t && !!statement,
  });
  const preference = useQuery({
    queryKey: ["public-data-preference"],
    queryFn: () => pref(),
    staleTime: 60000,
  });
  const data = useQuery({
    queryKey: ["public-market", t],
    queryFn: () => load({ data: { ticker: t } }),
    enabled: !!t,
    staleTime: 60000,
  });
  const priceYears = [...new Set((data.data?.quotes ?? []).map((q) => q.date.slice(0, 4)))]
    .sort()
    .reverse();
  const selectedPriceYear = priceYears.includes(priceYear) ? priceYear : (priceYears[0] ?? "");
  const priceRows = (data.data?.quotes ?? []).filter((q) => q.date.startsWith(selectedPriceYear));
  const invalidate = async () => {
    await qc.invalidateQueries({
      predicate: (q) =>
        [
          "public-market",
          "cvm-accounts",
          "public-data-preference",
          "fundamentus-ticker",
          "stocks-all",
          "price-history",
          "valuation-inputs",
          "advanced-search",
          "advanced-history",
          "ranking",
          "sector-ranking",
          "live-quotes-priority",
          "live-quotes-bg",
        ].includes(String(q.queryKey[0])),
    });
  };
  const toggle = useMutation({
    mutationFn: (enabled: boolean) => setPref({ data: { enabled } }),
    onSuccess: async () => {
      qc.removeQueries({ queryKey: ["quote"] });
      await invalidate();
    },
  });
  const interrupted = useRef(false);
  useEffect(
    () => () => {
      interrupted.current = true;
    },
    [],
  );
  const mutation = useMutation({
    mutationFn: async () => {
      interrupted.current = false;
      const dates: string[] = [];
      if (report === "B3") {
        const last = end || date;
        const startMs = Date.parse(date),
          endMs = Date.parse(last);
        if (
          !Number.isFinite(startMs) ||
          !Number.isFinite(endMs) ||
          endMs < startMs ||
          endMs - startMs > 30 * 86400000
        )
          throw new Error("Escolha um intervalo de até 31 dias.");
        for (let ms = startMs; ms <= endMs; ms += 86400000) {
          const d = new Date(ms);
          if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) dates.push(d.toISOString().slice(0, 10));
        }
      } else if (report === "B3_YEAR") {
        for (let m = 1; m <= 12; m++) {
          const d = `${year}-${String(m).padStart(2, "0")}-01`;
          if (d <= new Date().toISOString().slice(0, 10)) dates.push(d);
        }
      } else dates.push(date);
      let count = 0,
        failed = 0;
      for (const day of dates) {
        if (interrupted.current) break;
        setMessage(`Consultando ${report === "B3" || report === "B3_YEAR" ? day : year}…`);
        try {
          const r = await ingest({
            data: {
              ticker: t,
              year,
              report: report === "B3_YEAR" ? "B3_MONTH" : report,
              date: day,
            },
          });
          count += r.rows;
        } catch (e) {
          failed++;
          if (report !== "B3" && report !== "B3_YEAR") throw e;
        }
        await invalidate();
      }
      if (!count)
        throw new Error(
          "Nenhum dado foi importado. A fonte pode estar indisponível ou não haver pregão/registros no período.",
        );
      return `${count} registros consultados/importados${failed ? `; ${failed} parte(s) sem arquivo disponível, cobertura parcial` : ""}${interrupted.current ? "; interrompido, dados já importados preservados" : ""}.`;
    },
    onSuccess: (r) => setMessage(r),
    onError: (e) => setMessage(e.message),
  });
  return (
    <section className="mt-6 space-y-4 rounded-xl border border-border/60 bg-card p-4 sm:p-5">
      <h2 className="text-base font-semibold">Fontes públicas · CVM e B3</h2>
      <p className="text-sm text-muted-foreground">
        Demonstrações oficiais desde 2010 e preços diários não ajustados (arquivos B3 desde 1986,
        conforme a existência do ticker). A importação é feita por período, sem enviar sua carteira
        às fontes.
      </p>
      {!fixedTicker && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={preference.data?.enabled ? "default" : "outline"}
              disabled={toggle.isPending || !preference.data}
              onClick={() => toggle.mutate(true)}
            >
              CVM/B3 · BRAPI adormecida
            </Button>
            <Button
              variant={preference.data?.enabled ? "outline" : "default"}
              disabled={toggle.isPending || !preference.data}
              onClick={() => toggle.mutate(false)}
            >
              Retomar provedores anteriores
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            No modo público, não há chamadas à BRAPI, inclusive quando faltam dados. Sua chave
            permanece salva. Fontes e proventos já existentes são preservados e identificados.
          </p>
          <div className="flex gap-2">
            <Input
              aria-label="Ticker para histórico oficial"
              value={draft}
              onChange={(e) => setDraft(e.target.value.toUpperCase())}
            />
            <Button disabled={!/^[A-Z]{4}\d{1,2}$/.test(draft)} onClick={() => setSelected(draft)}>
              Consultar histórico
            </Button>
          </div>
        </>
      )}
      {toggle.error && <p role="alert">{toggle.error.message}</p>}
      {!!t && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label htmlFor={`official-report-${t}`}>Fonte / demonstrativo</Label>
              <select
                id={`official-report-${t}`}
                className="mt-1 w-full rounded-md border border-border bg-background p-2 text-sm"
                value={report}
                onChange={(e) => setReport(e.target.value as typeof report)}
              >
                <option value="DFP">CVM · Anual (DFP)</option>
                <option value="ITR">CVM · Acumulado trimestral (ITR)</option>
                <option value="B3">B3 · Preços diários</option>
                <option value="B3_YEAR">B3 · Histórico anual (lotes mensais)</option>
              </select>
            </div>
            {report === "B3" ? (
              <>
                <div>
                  <Label htmlFor={`official-date-${t}`}>Primeiro dia</Label>
                  <Input
                    id={`official-date-${t}`}
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor={`official-end-${t}`}>Último dia (até 31 dias)</Label>
                  <Input
                    id={`official-end-${t}`}
                    type="date"
                    value={end}
                    onChange={(e) => setEnd(e.target.value)}
                  />
                </div>
              </>
            ) : (
              <div>
                <Label htmlFor={`official-year-${t}`}>Ano do arquivo</Label>
                <Input
                  id={`official-year-${t}`}
                  type="number"
                  min={report === "B3_YEAR" ? 1986 : 2010}
                  max={new Date().getUTCFullYear()}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                />
              </div>
            )}
          </div>
          <Button disabled={mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? "Importando…" : "Importar período oficial"}
          </Button>
          {mutation.isPending && (
            <Button
              variant="outline"
              onClick={() => {
                interrupted.current = true;
              }}
            >
              Interromper após esta parte
            </Button>
          )}
          <p role="status" className="text-sm text-muted-foreground">
            {message}
          </p>
          {data.error && <p role="alert">{data.error.message}</p>}
          {data.data && (
            <>
              <p className="text-xs text-muted-foreground">
                {data.data.issuer
                  ? `${data.data.issuer.name} · CNPJ ${data.data.issuer.cnpj} · Vínculo confirmado pela B3`
                  : "Emissor ainda não confirmado; importar DFP/ITR verifica o ticker na B3."}
              </p>
              <p className="text-sm">
                {data.data.quotes.length} pregões importados · {data.data.periods.length} períodos
                contábeis disponíveis
              </p>
              {!!data.data.quotes.length && (
                <div className="text-sm">
                  Último fechamento B3:{" "}
                  {money(data.data.quotes[data.data.quotes.length - 1]!.close)} em{" "}
                  {data.data.quotes[data.data.quotes.length - 1]!.date}.{" "}
                  <span className="text-muted-foreground">Histórico, não tempo real.</span>
                </div>
              )}
              {!!data.data.quotes.length && (
                <details className="rounded-lg border border-border/60 p-3">
                  <summary className="cursor-pointer text-sm font-medium">
                    Ver preços históricos
                  </summary>
                  <div className="mt-3 space-y-3">
                    <Label htmlFor={`quote-year-${t}`}>Ano dos preços históricos</Label>
                    <select
                      id={`quote-year-${t}`}
                      className="w-full rounded-md border border-border bg-background p-2 text-sm"
                      value={selectedPriceYear}
                      onChange={(e) => {
                        setPriceYear(e.target.value);
                        setPriceOffset(0);
                      }}
                    >
                      {priceYears.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                    <div className="max-h-80 overflow-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr>
                            <th className="p-2 text-left">Data do pregão</th>
                            <th className="p-2 text-right">Fechamento B3 não ajustado</th>
                          </tr>
                        </thead>
                        <tbody>
                          {priceRows.slice(priceOffset, priceOffset + 50).map((q) => (
                            <tr key={q.date} className="border-t border-border/40">
                              <td className="p-2">{q.date}</td>
                              <td className="p-2 text-right">{money(q.close)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!priceOffset}
                        onClick={() => setPriceOffset(Math.max(0, priceOffset - 50))}
                      >
                        Preços anteriores
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={priceOffset + 50 >= priceRows.length}
                        onClick={() => setPriceOffset(priceOffset + 50)}
                      >
                        Próximos preços
                      </Button>
                      <span className="text-xs text-muted-foreground">
                        {priceRows.length} pregões importados em {selectedPriceYear}
                      </span>
                    </div>
                  </div>
                </details>
              )}
              {!!data.data.periods.length && (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr>
                        {[
                          "Período",
                          "Fonte / versão",
                          "Receita",
                          "EBIT",
                          "Lucro líquido",
                          "Patrimônio",
                          "Caixa",
                          "Dívida financeira",
                          "Fluxo operacional",
                          "CAPEX",
                          "Depreciação",
                          "Despesa financeira",
                          "Margem líquida",
                          "ROE anual",
                          "Contas oficiais",
                        ].map((h) => (
                          <th key={h} className="whitespace-nowrap p-2 text-left">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[...data.data.periods].reverse().map((p) => (
                        <tr key={p.report + p.date} className="border-t border-border/40">
                          <td className="whitespace-nowrap p-2">
                            {p.start} a {p.date}
                          </td>
                          <td className="whitespace-nowrap p-2">
                            <a
                              href={p.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-primary"
                            >
                              {p.report} · v{p.version}
                            </a>
                          </td>
                          {[
                            p.receita,
                            p.ebit,
                            p.lucro,
                            p.patrimonio,
                            p.caixa,
                            p.divida,
                            p.fluxoOperacional,
                            p.capex,
                            p.depreciacao,
                            p.despesaFinanceira,
                          ].map((v, i) => (
                            <td key={i} className="whitespace-nowrap p-2">
                              {money(v)}
                            </td>
                          ))}
                          <td className="p-2">{p.margemLiquida?.toFixed(2) ?? "—"}%</td>
                          <td className="p-2">
                            {p.roe?.toFixed(2) ?? "—"}
                            {p.roe !== null ? "%" : ""}
                          </td>
                          <td className="p-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setStatement({ report: p.report as "DFP" | "ITR", date: p.date });
                                setOffset(0);
                              }}
                            >
                              Ver demonstrativo {p.report} {p.date}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {statement && (
                <div className="space-y-2 rounded-lg border border-border/60 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-medium">
                      Demonstrativo completo · {statement.report} {statement.date}
                    </h3>
                    <Button size="sm" variant="ghost" onClick={() => setStatement(null)}>
                      Fechar demonstrativo
                    </Button>
                  </div>
                  {accounts.isFetching && <p>Carregando contas…</p>}
                  {accounts.error && <p role="alert">{accounts.error.message}</p>}
                  <div className="max-h-96 overflow-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr>
                          {["Quadro", "Conta", "Descrição", "Valor em reais", "Versão"].map((h) => (
                            <th key={h} className="p-2 text-left">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {accounts.data?.rows.map((r) => (
                          <tr
                            key={r.statement + r.account + r.period_start}
                            className="border-t border-border/40"
                          >
                            <td className="p-2">{r.statement}</td>
                            <td className="p-2">{r.account}</td>
                            <td className="min-w-60 p-2">{r.description}</td>
                            <td className="whitespace-nowrap p-2">{money(r.value)}</td>
                            <td className="p-2">{r.version}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!offset || accounts.isFetching}
                      onClick={() => setOffset(Math.max(0, offset - 200))}
                    >
                      Contas anteriores
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={
                        accounts.isFetching ||
                        offset + (accounts.data?.rows.length ?? 0) >= (accounts.data?.count ?? 0)
                      }
                      onClick={() => setOffset(offset + (accounts.data?.rows.length ?? 0))}
                    >
                      Próximas contas
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      {accounts.data?.count ?? 0} contas oficiais · versão mais recente
                    </span>
                  </div>
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                ITR mostra valores acumulados do exercício, não lucros isolados do trimestre.
                DFP/ITR são consolidados e em reais. P/L, P/VP e valor de mercado não são calculados
                sem capital e composição ON/PN/UNIT confirmados. Campos indisponíveis permanecem
                vazios; os fundamentos das outras fontes continuam identificados.
              </p>
            </>
          )}
        </>
      )}
    </section>
  );
}
