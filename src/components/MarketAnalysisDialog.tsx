import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import ReactMarkdown from "react-markdown";
import { HelpCircle, Loader2, RefreshCw, Minus, Plus, Volume2, Pause, Play, Square } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAssistedReading } from "@/hooks/use-assisted-reading";
import {
  analyzeMarketView,
  type MarketAnalysisResult,
  type Recomendacao,
} from "@/lib/market-analysis.functions";

interface Props {
  ticker: string;
  nome?: string;
  setor?: string;
}

const FAIXAS: { key: Exclude<Recomendacao, null>; label: string; cls: string }[] = [
  { key: "VENDA", label: "Venda", cls: "bg-destructive/70" },
  { key: "NEUTRO", label: "Neutro", cls: "bg-muted-foreground/50" },
  { key: "COMPRA", label: "Compra", cls: "bg-primary/80" },
];
const TEXT_SIZES = ["text-sm", "text-base", "text-lg", "text-xl", "text-2xl"];

function Termometro({ rec }: { rec: Recomendacao }) {
  return (
    <div className="rounded-xl border border-border/60 bg-card p-4">
      <div className="flex gap-1.5">
        {FAIXAS.map((f) => {
          const on = rec === f.key;
          return (
            <div key={f.key} className="flex-1 space-y-1.5 text-center">
              <div
                className={`h-2.5 rounded-full ${f.cls} ${on ? "opacity-100" : "opacity-25"}`}
              />
              <span
                className={`text-xs ${on ? "font-semibold text-foreground" : "text-muted-foreground"}`}
              >
                {f.label}
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-center text-sm">
        {rec ? (
          <>
            Termômetro do mercado:{" "}
            <span className="font-semibold text-foreground">
              {FAIXAS.find((f) => f.key === rec)?.label}
            </span>
          </>
        ) : (
          <span className="text-muted-foreground">Recomendação indefinida pela IA.</span>
        )}
      </p>
    </div>
  );
}

export function MarketAnalysisDialog({ ticker, nome, setor }: Props) {
  const call = useServerFn(analyzeMarketView);
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<MarketAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [fontSize, setFontSize] = useState(0);
  const textRef = useRef<HTMLDivElement>(null);
  const reading = useAssistedReading(open && !loading, result?.content);

  useEffect(() => {
    setResult(null);
  }, [ticker]);

  const run = async (force = false) => {
    setLoading(true);
    try {
      const r = await call({ data: { ticker, nome, setor, force } });
      setResult(r);
    } catch {
      setResult({
        content: null,
        recomendacao: null,
        cached: false,
        updatedAt: new Date().toISOString(),
        error: "Falha ao contatar o servidor.",
      });
    } finally {
      setLoading(false);
    }
  };

  const openDialog = () => {
    setOpen(true);
    if (!result && !loading) void run(false);
  };

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        type="button"
        onClick={openDialog}
        title="Análise do mercado (IA)"
        aria-label={`Análise do mercado para ${ticker}`}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-border/60 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-w-2xl flex-col overflow-hidden border-border/60">
          <DialogHeader className="shrink-0 pr-6">
            <DialogTitle className="text-lg">
              Análise do mercado — <span className="font-mono text-primary">{ticker}</span>
            </DialogTitle>
            <DialogDescription>
              Modelo de negócio, perenidade, lucro e efetividade da operação, com termômetro
              de recomendação.
            </DialogDescription>
            <div className="flex flex-wrap items-center gap-2 pt-2 text-left">
              <div className="flex items-center gap-1" role="group" aria-label="Tamanho do texto">
                <Button variant="outline" size="icon" title="Reduzir fonte" aria-label="Reduzir fonte" disabled={fontSize === 0} onClick={() => setFontSize(size => Math.max(0, size - 1))}><Minus /></Button>
                <span className="w-10 text-center text-xs tabular-nums text-muted-foreground">{[100, 114, 129, 143, 171][fontSize]}%</span>
                <Button variant="outline" size="icon" title="Aumentar fonte" aria-label="Aumentar fonte" disabled={fontSize === TEXT_SIZES.length - 1} onClick={() => setFontSize(size => Math.min(TEXT_SIZES.length - 1, size + 1))}><Plus /></Button>
              </div>
              <Button variant="outline" size="icon" title={reading.state === "reading" ? "Pausar leitura" : reading.state === "paused" ? "Retomar leitura" : "Ouvir análise"} aria-label={reading.state === "reading" ? "Pausar leitura" : reading.state === "paused" ? "Retomar leitura" : "Ouvir análise"} disabled={!reading.supported || loading || !result?.content} onClick={() => reading.state === "reading" ? reading.pause() : reading.play(textRef.current?.innerText ?? "")}>
                {reading.state === "reading" ? <Pause /> : reading.state === "paused" ? <Play /> : <Volume2 />}
              </Button>
              <Button variant="ghost" size="icon" title="Parar leitura" aria-label="Parar leitura" disabled={reading.state === "idle"} onClick={reading.stop}><Square /></Button>
              <Select value={String(reading.rate)} onValueChange={value => reading.changeRate(Number(value))} disabled={!reading.supported}>
                <SelectTrigger className="w-24" aria-label="Velocidade da fala" title="Velocidade da fala"><SelectValue /></SelectTrigger>
                <SelectContent>{[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(speed => <SelectItem key={speed} value={String(speed)}>{String(speed).replace(".", ",")}×</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {!reading.supported && <p className="text-xs text-muted-foreground">Leitura por voz indisponível neste navegador.</p>}
            {reading.error && <p role="status" className="text-xs text-destructive">{reading.error}</p>}
          </DialogHeader>

          <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain">
            <Termometro rec={result?.recomendacao ?? null} />

            {loading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Analisando…
              </div>
            )}

            {!loading && result?.error && (
              <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                {result.error}
              </p>
            )}

            {!loading && result?.content && (
              <div ref={textRef} className={`prose prose-invert max-w-none break-words leading-relaxed ${TEXT_SIZES[fontSize]} [&_p]:mb-3 [&_li]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_h1]:font-semibold [&_h2]:font-semibold [&_h3]:font-semibold [&_table]:block [&_table]:overflow-x-auto`}>
                <ReactMarkdown>{result.content}</ReactMarkdown>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
              <span>
                {result
                  ? `Análise de ${new Date(result.updatedAt).toLocaleString("pt-BR", {
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}${result.cached ? " · em cache" : ""}`
                  : "Conteúdo informativo gerado por IA."}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() => void run(true)}
              >
                <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                Atualizar
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Conteúdo gerado por IA com base em informações públicas. Não é recomendação de
              investimento.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
