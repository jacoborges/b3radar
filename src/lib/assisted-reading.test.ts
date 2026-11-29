import { describe, expect, it } from "vitest";
import { speechChunks } from "./assisted-reading";

describe("assisted reading", () => {
  it("keeps every word of a long analysis in order", () => {
    const text = Array.from({ length: 200 }, (_, i) => `análise${i}`).join(" ");
    const chunks = speechChunks(text);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.join(" ")).toBe(text);
    expect(chunks.every(chunk => chunk.length <= 240)).toBe(true);
  });
  it("does not read empty content", () => {
    expect(speechChunks(" \n ")).toEqual([]);
  });
});