"use client";

import { Download } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { summaryEndpoint, type DashboardSummary } from "@/lib/api";
import { summaryCsv } from "@/lib/report";
import { useQuery } from "@/lib/use-query";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "./common";
import { MetricCards, StatusDistribution } from "./summary";

export function Reports() {
  const param = useSearchParams().get("days");
  const days = param === "7" || param === "30" ? Number(param) : null;
  const { data, error, retry } = useQuery<DashboardSummary>(days === null ? summaryEndpoint : `${summaryEndpoint}?days=${days}`);

  function download() {
    if (!data) return;
    const url = URL.createObjectURL(new Blob(["\uFEFF", summaryCsv(data, days)], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "fiscalguard-resumo.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <>
    <PageHeader title="Relatórios" description="Consulte e exporte os indicadores do histórico temporário." />
    <div className="panel toolbar report-toolbar">
      <label className="filter"><span>Período</span>
        <select value={days ?? ""} onChange={event => {
          const value = event.currentTarget.value;
          window.history.pushState(null, "", value ? `/relatorios?days=${value}` : "/relatorios");
        }}>
          <option value="">Todo o histórico disponível</option><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option>
        </select>
      </label>
      <button className="button secondary" type="button" disabled={!data?.total} onClick={download}>
        <Download size={17} aria-hidden /> Exportar CSV
      </button>
    </div>
    {error ? <div className="panel"><ErrorState message={error.message} retry={retry} /></div> :
      !data ? <div className="panel"><LoadingState /></div> : <>
        <MetricCards summary={data} />
        {data.total ? <StatusDistribution summary={data} /> :
          <div className="panel"><EmptyState title="Sem análises no período">Altere o período ou crie uma análise para gerar indicadores.</EmptyState></div>}
      </>}
  </>;
}
