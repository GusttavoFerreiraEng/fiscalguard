"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { analysisEndpoint, type Analysis, type Severity } from "@/lib/api";
import { formatDate, formatMoney, formatNumber, rtcLabels } from "@/lib/presentation";
import { useQuery } from "@/lib/use-query";
import { EmptyState, ErrorState, LoadingState, PageHeader, StatusBadge } from "./common";

const severityLabels: Record<Severity, string> = { Info: "Informativa", Warning: "Alerta", Critical: "Crítica" };

export function AnalysisDetails({ id }: { id: string }) {
  const { data, error, retry } = useQuery<Analysis>(`${analysisEndpoint}/${id}`);
  return <>
    <Link className="back-link" href="/analises"><ArrowLeft size={16} aria-hidden /> Histórico</Link>
    <PageHeader title="Detalhe da análise" />
    {error ? <div className="panel"><ErrorState message={error.status === 404
      ? "Análise indisponível no histórico temporário." : error.message} retry={error.status === 404 ? undefined : retry} /></div> :
      !data ? <div className="panel"><LoadingState /></div> : <>
      <section className="panel detail-panel" aria-labelledby="document-title">
        <div className="panel-heading"><div><h2 id="document-title">Documento e resultado</h2></div><StatusBadge status={data.status} /></div>
        <dl className="detail-grid">
          <div className="wide"><dt>Identificador da análise</dt><dd className="technical">{data.id}</dd></div>
          <div><dt>Documento</dt><dd>{data.documentType} {data.documentVersion}</dd></div>
          <div><dt>Data da análise</dt><dd><time dateTime={data.createdAt}>{formatDate(data.createdAt)}</time></dd></div>
          <div><dt>Risco estimado</dt><dd>{data.riskScore === null ? "Não estimado" : formatNumber(data.riskScore)}</dd></div>
          <div><dt>Validação XSD pela Calculadora RTC</dt><dd>{rtcLabels[data.rtcValidation]}</dd></div>
        </dl>
      </section>
      <section className="panel table-panel" aria-labelledby="findings-title">
        <div className="panel-heading"><div><h2 id="findings-title">Achados do FiscalGuard</h2>
          <p>Evidências geradas pela regra local de consistência de produtos.</p></div></div>
        {data.findings.length ? <div className="table-scroll" tabIndex={0} role="region" aria-label="Tabela de achados">
          <table className="findings-table">
            <thead><tr><th scope="col">Achado</th><th scope="col">Gravidade</th><th scope="col">Regra e campo</th><th scope="col">Evidência</th></tr></thead>
            <tbody>{data.findings.map(finding => <tr key={finding.finding.code}>
              <td><small className="technical">{finding.finding.code}</small><strong>{finding.title}</strong>
                <p>{finding.finding.description}</p><time dateTime={finding.detectedAt}>{formatDate(finding.detectedAt)}</time></td>
              <td><span className={`badge severity-${finding.finding.severity.toLowerCase()}`}>{severityLabels[finding.finding.severity]}</span></td>
              <td>{finding.rule}<code>{finding.field}</code></td>
              <td><dl className="evidence"><dt>Declarado</dt><dd>{formatMoney(finding.evidence.declaredValue)}</dd>
                <dt>Esperado</dt><dd>{formatMoney(finding.evidence.expectedValue)}</dd></dl></td>
            </tr>)}</tbody>
          </table>
        </div> : <EmptyState title="Nenhuma inconsistência detectada">Os campos analisados pela regra local são consistentes.</EmptyState>}
      </section>
    </>}
  </>;
}
