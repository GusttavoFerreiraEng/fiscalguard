import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUp, FileCode2 } from "lucide-react";
import type { AnalysisRow } from "@/lib/api";
import { formatDate, formatNumber } from "@/lib/presentation";
import { StatusBadge } from "./common";

export function AnalysisTable({ items, sort, onSort }: {
  items: AnalysisRow[];
  sort?: "asc" | "desc";
  onSort?: () => void;
}) {
  const SortIcon = sort === "asc" ? ArrowUp : ArrowDown;
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label="Tabela de análises fiscais">
      <table>
        <thead><tr>
          <th scope="col">Análise</th>
          <th scope="col">Documento</th>
          <th scope="col" aria-sort={sort ? (sort === "asc" ? "ascending" : "descending") : undefined}>
            {onSort
              ? <button className="sort-button" type="button" onClick={onSort}>Data da análise <SortIcon size={14} aria-hidden /></button>
              : "Data da análise"}
          </th>
          <th scope="col">Status</th>
          <th scope="col" className="numeric">Achados</th>
          <th scope="col">Risco</th>
          <th scope="col">Ação</th>
        </tr></thead>
        <tbody>{items.map(row => (
          <tr key={row.id}>
            <td><span className="record-id" title={row.id}><FileCode2 size={16} aria-hidden />{row.id.slice(0, 8)}</span></td>
            <td>{row.documentType}</td>
            <td><time dateTime={row.createdAt}>{formatDate(row.createdAt)}</time></td>
            <td><StatusBadge status={row.status} /></td>
            <td className="numeric">{formatNumber(row.findingCount)}</td>
            <td>{row.riskScore === null ? <span className="muted">Não estimado</span> : formatNumber(row.riskScore)}</td>
            <td><Link className="table-link" href={`/analises/${row.id}`} aria-label={`Ver detalhe da análise ${row.id.slice(0, 8)}`}>
              Detalhes <ArrowRight size={14} aria-hidden />
            </Link></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
