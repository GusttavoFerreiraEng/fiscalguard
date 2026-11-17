"use client";

import Link from "next/link";
import { ArrowRight, Database } from "lucide-react";
import { AnalysisTable } from "@/components/analysis-table";
import { EmptyState, ErrorState, LoadingState, NewAnalysisLink, PageHeader } from "@/components/common";
import { MetricCards, StatusDistribution } from "@/components/summary";
import { analysisEndpoint, summaryEndpoint, type AnalysisPage, type DashboardSummary } from "@/lib/api";
import { useQuery } from "@/lib/use-query";

export function Dashboard() {
  const summary = useQuery<DashboardSummary>(summaryEndpoint);
  const recent = useQuery<AnalysisPage>(`${analysisEndpoint}?pageSize=6`);

  return <>
    <PageHeader title="Painel de análises" description="Acompanhe as análises de XML fiscal e os documentos que exigem revisão." action={<NewAnalysisLink />} />
    <section aria-label="Resumo do histórico">
      {summary.data ? <MetricCards summary={summary.data} /> : (
        <div className="panel metric-state">
          {summary.error ? <ErrorState message={summary.error.message} retry={summary.retry} /> : <LoadingState>Carregando indicadores…</LoadingState>}
        </div>
      )}
    </section>
    {summary.data && <StatusDistribution summary={summary.data} />}
    <section className="panel table-panel" aria-labelledby="recent-title">
      <div className="panel-heading">
        <div><h2 id="recent-title">Análises recentes</h2><p>Últimos documentos processados.</p></div>
        <Link href="/analises" className="button secondary">Ver histórico <ArrowRight size={15} aria-hidden /></Link>
      </div>
      {recent.error ? <ErrorState message={recent.error.message} retry={recent.retry} /> : !recent.data ? <LoadingState /> :
        recent.data.items.length ? <AnalysisTable items={recent.data.items} /> :
          <EmptyState title="Nenhuma análise registrada" action={<NewAnalysisLink />}>Envie um XML de NF-e para começar.</EmptyState>}
    </section>
    <p className="storage-note"><Database size={15} aria-hidden /> Histórico temporário da API. Os registros são descartados ao reiniciar o serviço.</p>
  </>;
}
