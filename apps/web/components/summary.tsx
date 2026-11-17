import { CircleCheck, ClipboardList, Clock3, TriangleAlert } from "lucide-react";
import type { DashboardSummary } from "@/lib/api";
import { formatNumber } from "@/lib/presentation";

const metrics = [
  { label: "Total de análises", key: "total", Icon: ClipboardList, tone: "neutral" },
  { label: "Com inconsistências", key: "needsReview", Icon: TriangleAlert, tone: "warning" },
  { label: "Sem inconsistências", key: "clear", Icon: CircleCheck, tone: "success" },
  { label: "Pendentes ou com erro", key: "pendingOrFailed", Icon: Clock3, tone: "neutral" },
] as const;

export function MetricCards({ summary }: { summary: DashboardSummary }) {
  return <dl className="metrics" aria-label="Indicadores das análises">
    {metrics.map(({ label, key, Icon, tone }) => {
      const value = summary[key];
      return <div className="metric panel" key={key}>
        <dt><span className={`metric-icon ${tone}`}><Icon size={17} aria-hidden /></span>{label}</dt>
        <dd>{value === null ? <span className="metric-unavailable">Indisponível</span> : formatNumber(value)}</dd>
      </div>;
    })}
  </dl>;
}

export function StatusDistribution({ summary }: { summary: DashboardSummary }) {
  if (!summary.total) return null;
  const share = summary.needsReview / summary.total * 100;
  return <section className="panel distribution" aria-labelledby="distribution-title">
    <h2 id="distribution-title">Distribuição por resultado</h2>
    <div className="distribution-track" aria-hidden>
      <div className="distribution-review" style={{ inlineSize: `${share}%` }} />
    </div>
    <ul className="distribution-labels">
      <li><span className="distribution-dot review" />Com inconsistências <strong>{formatNumber(summary.needsReview)}</strong></li>
      <li><span className="distribution-dot clear" />Sem inconsistências <strong>{formatNumber(summary.clear)}</strong></li>
    </ul>
  </section>;
}
