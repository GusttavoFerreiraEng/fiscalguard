import type { ReactNode } from "react";
import Link from "next/link";
import { AlertCircle, FileSearch, Plus } from "lucide-react";
import type { Status } from "@/lib/api";
import { statusLabels } from "@/lib/presentation";

export function NewAnalysisLink() {
  return <Link className="button primary" href="/analises/nova"><Plus size={17} aria-hidden /> Nova análise</Link>;
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="page-header">
    <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
    {action}
  </div>;
}

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge ${status}`}><span aria-hidden />{statusLabels[status]}</span>;
}

export function LoadingState({ children = "Carregando…" }: { children?: ReactNode }) {
  return <div className="result-state" role="status">{children}</div>;
}

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return <div className="result-state" role="alert">
    <AlertCircle size={22} aria-hidden />
    <p>{message}</p>
    {retry && <button className="button secondary" onClick={retry} type="button">Tentar novamente</button>}
  </div>;
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="result-state">
    <FileSearch size={23} aria-hidden />
    <strong>{title}</strong>
    <p>{children}</p>
    {action}
  </div>;
}
