import { describe, expect, it } from "vitest";
import { normalizeMovementFont, readMovementFont, saveMovementFont } from "./movement-font";

describe("Preferência de fonte da movimentação", () => {
  it("recupera automaticamente o tamanho salvo para a mesma conta", () => {
    const values = new Map<string, string>();
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
    saveMovementFont(storage, "account-a", 3);
    expect(readMovementFont(storage, "account-a")).toBe(3);
    expect(readMovementFont(storage, "account-b")).toBe(0);
  });
  it("ignora valores inválidos sem impedir a abertura da janela", () => {
    for (const value of [null, "", "wrong", -1, 5, 1.5]) expect(normalizeMovementFont(value)).toBe(0);
    expect(normalizeMovementFont("4")).toBe(4);
    expect(readMovementFont({ getItem: () => { throw new Error("blocked"); } }, "account-a")).toBe(0);
  });
});