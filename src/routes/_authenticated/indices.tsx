import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarketIndicesList } from "@/components/MarketIndicesList";
import { InternationalMarketThermometer } from "@/components/InternationalMarketThermometer";

export const Route = createFileRoute("/_authenticated/indices")({
  head: () => ({
    meta: [
      { title: "Índices de Mercado e Termômetro Internacional — B3 Radar" },
      { name: "description", content: "Índices B3, ETFs brasileiros no exterior, ADRs, Ibovespa em dólar e termômetro indicativo com câmbio, VIX e risco-país datado." },
      { property: "og:title", content: "Índices de Mercado e Termômetro Internacional — B3 Radar" },
      { property: "og:description", content: "Acompanhe os sinais internacionais sobre a bolsa brasileira com fontes, cobertura e limites transparentes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: IndicesPage,
});

function IndicesPage() {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 px-3 py-6 sm:px-6">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm"><Link to="/"><ArrowLeft className="h-4 w-4" /></Link></Button>
        <Gauge className="h-5 w-5 text-primary" />
        <h1 className="text-xl font-semibold">Índices de Mercado</h1>
      </div>
      <InternationalMarketThermometer />
      <MarketIndicesList />
    </main>
  );
}
