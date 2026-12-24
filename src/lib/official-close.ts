export interface OfficialClose {
  ticker: string;
  date: string;
  price: number;
}

export type CloseImportStatus = "complete" | "running";

/** Bounded exact-date lookup; imports never substitute a neighbouring session. */
export async function resolveOfficialClose(
  ticker: string,
  date: string,
  read: () => Promise<OfficialClose | null>,
  importPeriod: (period: "B3" | "B3_MONTH") => Promise<CloseImportStatus>,
): Promise<OfficialClose> {
  const exact = async () => {
    const quote = await read();
    if (!quote) return null;
    if (quote.ticker !== ticker || quote.date !== date || !Number.isFinite(quote.price) || quote.price <= 0)
      throw new Error("Fechamento oficial inválido para o ativo e a data solicitados.");
    return quote;
  };
  const cached = await exact();
  if (cached) return cached;
  let completed = false;
  let running = false;
  for (const period of ["B3", "B3_MONTH"] as const) {
    try {
      const status = await importPeriod(period);
      running ||= status === "running";
      completed ||= status === "complete";
    } catch {
      // A failed daily archive can still have a valid monthly alternative.
    }
    const quote = await exact();
    if (quote) return quote;
  }
  if (running)
    throw new Error("A importação do fechamento está em andamento. Aguarde e tente registrar novamente; seus dados foram mantidos.");
  if (completed)
    throw new Error(`Não foi encontrada cotação de ${ticker} em ${date} nos arquivos oficiais consultados. Informe o preço manualmente ou escolha um dia com negociação; nenhum outro dia será usado.`);
  throw new Error("Não foi possível consultar o fechamento na B3 agora. Tente novamente ou informe o preço manualmente; nenhum outro dia será usado.");
}