import { describe, expect, it } from "vitest";
import { dollarReturn, internationalSentiment, isRecentQuote } from "./international-sentiment";

const now = "2026-11-30T13:21:00Z";
const quote = (key: string, day: number) => ({ key, day, value: 10, quotedAt: "2026-11-27T21:00:00Z" });

describe("international market thermometer", () => {
  it("converts returns by compounding currency, not subtracting percentages", () => {
    expect(dollarReturn(10, 5)).toBeCloseTo(4.76190476);
    expect(dollarReturn(null, 5)).toBeNull();
    expect(dollarReturn(10, -100)).toBeNull();
  });
  it("rejects undated and obsolete prices", () => {
    expect(isRecentQuote(null, now)).toBe(false);
    expect(isRecentQuote("2024-07-01", now)).toBe(false);
    expect(internationalSentiment([{ ...quote("MSCI", 2), quotedAt: null }], now).score).toBeNull();
  });
  it("does not score leveraged BRZU or duplicate Petrobras share classes", () => {
    const base = [quote("MSCI", 1), quote("VALE", 0), quote("PBR", 2), quote("ITUB", 0), quote("BBD", 0)];
    const result = internationalSentiment(base, now);
    expect(result.coverage).toBe(75);
    expect(result.score).toBe(70);
    expect(internationalSentiment([...base, quote("BRZU", -50), quote("PBR_A", 2)], now).score).toBe(result.score);
  });
  it("inverts rising USD/BRL and VIX and requires multiple blocks", () => {
    expect(internationalSentiment([quote("USDBRL", 2), quote("VIX", 5)], now).score).toBeNull();
    expect(internationalSentiment([quote("MSCI", 2), quote("USDBRL", 2)], now).score).toBe(75);
    expect(internationalSentiment([quote("MSCI", 2)], now).score).toBeNull();
  });
});