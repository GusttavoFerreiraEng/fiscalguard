import type { DashboardSummary } from "./api";

export function summaryCsv(summary: DashboardSummary, days: number | null) {
  return [
    "Indicador;Quantidade;Período",
    ["Total de análises", summary.total],
    ["Com inconsistências", summary.needsReview],
    ["Sem inconsistências", summary.clear],
    ["Pendentes ou com erro", summary.pendingOrFailed ?? "Indisponível"],
  ].map(row => typeof row === "string" ? row :
    `${row.join(";")};${days === null ? "Todo o histórico disponível" : `Últimos ${days} dias`}`
  ).join("\r\n");
}
