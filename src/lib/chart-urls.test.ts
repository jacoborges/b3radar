import { describe, expect, it } from "vitest";
import { cmaTopChartUrl, tradingViewChartUrl } from "./chart-urls";

describe("Shared chart provider settings", () => {
  it("keeps custom index symbols and detail symbol switching", () => {
    const index = new URL(tradingViewChartUrl("Ibovespa", { symbol: "BMFBOVESPA:IBOV" }));
    expect(index.searchParams.get("symbol")).toBe("BMFBOVESPA:IBOV");
    const detail = new URL(tradingViewChartUrl("TAEE4", { allowSymbolChange: true }));
    expect(detail.searchParams.get("allow_symbol_change")).toBe("1");
    expect(detail.searchParams.getAll("studies")).toHaveLength(2);
    const grid = new URL(tradingViewChartUrl("TAEE4", { compact: true }));
    expect(grid.searchParams.get("allow_symbol_change")).toBe("0");
    expect(grid.searchParams.getAll("studies")).toEqual(["Volume@tv-basicstudies"]);
  });
  it("preserves the CMA ticker mapping", () => {
    expect(new URL(cmaTopChartUrl("brsr6")).searchParams.get("stock")).toBe("12BRSR6");
    expect(new URL(cmaTopChartUrl("sanb4")).searchParams.get("stock")).toBe("12SANB4");
  });
});