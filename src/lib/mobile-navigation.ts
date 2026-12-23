export const MOBILE_FUNCTIONS = [
  { path: "/", label: "Ativos" },
  { path: "/busca-avancada", label: "Busca" },
  { path: "/indices", label: "Índices" },
  { path: "/carteira", label: "Carteira" },
  { path: "/dividendos", label: "Proventos" },
  { path: "/simulador", label: "Simulador" },
  { path: "/ranking", label: "Ranking" },
  { path: "/macro", label: "Macro" },
  { path: "/configuracoes", label: "Ajustes" },
] as const;

export function mobileFunctionIndex(pathname: string): number {
  const index = MOBILE_FUNCTIONS.findIndex(item => item.path === pathname);
  return index < 0 ? 0 : index;
}