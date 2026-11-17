"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { analysisEndpoint, type AnalysisPage } from "@/lib/api";
import { formatNumber } from "@/lib/presentation";
import { useQuery } from "@/lib/use-query";
import { AnalysisTable } from "./analysis-table";
import { EmptyState, ErrorState, LoadingState, NewAnalysisLink, PageHeader } from "./common";

function SearchField({ value, onSearch }: { value: string; onSearch: (value: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const composing = useRef(false);
  useEffect(() => {
    if (ref.current && ref.current.value !== value) ref.current.value = value;
    return () => clearTimeout(timer.current);
  }, [value]);

  function schedule(text: string) {
    clearTimeout(timer.current);
    if (!composing.current) timer.current = setTimeout(() => onSearch(text.trim()), 300);
  }

  return (
    <form role="search" className="search-field" noValidate onSubmit={event => {
      event.preventDefault();
      if (composing.current) return;
      clearTimeout(timer.current);
      onSearch(ref.current?.value.trim() ?? "");
    }}>
      <Search size={17} aria-hidden />
      <input ref={ref} type="search" aria-label="Buscar por ID ou documento" placeholder="Buscar por ID ou documento"
        defaultValue={value} maxLength={64}
        onChange={event => schedule(event.currentTarget.value)}
        onCompositionStart={() => { composing.current = true; clearTimeout(timer.current); }}
        onCompositionEnd={event => { composing.current = false; schedule(event.currentTarget.value); }} />
      <button type="button" className="clear-search" aria-label="Limpar busca" onClick={() => {
        clearTimeout(timer.current);
        if (ref.current) {
          ref.current.value = "";
          ref.current.focus();
        }
        onSearch("");
      }}><X size={16} aria-hidden /></button>
    </form>
  );
}

export function History() {
  const params = useSearchParams();
  const search = params.get("search")?.slice(0, 64) ?? "";
  const statusParam = params.get("status");
  const status = statusParam === "review" || statusParam === "clear" ? statusParam : "";
  const sort = params.get("sort") === "asc" ? "asc" : "desc";
  const page = Math.max(1, Math.min(500, Number.parseInt(params.get("page") ?? "1", 10) || 1));
  const pageSize = 10;
  const queryParams = new URLSearchParams({ page: String(page), pageSize: String(pageSize), sort });
  if (search) queryParams.set("search", search);
  if (status) queryParams.set("status", status);
  const { data, error, retry } = useQuery<AnalysisPage>(`${analysisEndpoint}?${queryParams}`);

  function update(key: string, value: string, replace = false) {
    const next = new URLSearchParams(window.location.search);
    if (key !== "page") next.delete("page");
    if (value && (key !== "page" || value !== "1")) next.set(key, value);
    else next.delete(key);
    const url = next.size ? `/analises?${next}` : "/analises";
    window.history[replace ? "replaceState" : "pushState"](null, "", url);
  }

  const lastPage = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const first = data?.items.length && (data.page - 1) * data.pageSize + 1;

  return <>
    <PageHeader title="Histórico de análises" description="Busque documentos analisados e consulte seus resultados." action={<NewAnalysisLink />} />
    <section className="panel table-panel" aria-label="Histórico de documentos">
      <div className="toolbar">
        <SearchField value={search} onSearch={value => update("search", value, true)} />
        <label className="filter"><span>Status</span>
          <select value={status} onChange={event => update("status", event.currentTarget.value)}>
            <option value="">Todos</option>
            <option value="review">Necessita revisão</option>
            <option value="clear">Sem inconsistências</option>
          </select>
        </label>
      </div>
      {error ? <ErrorState message={error.message} retry={retry} /> : !data ? <LoadingState /> : data.items.length ?
        <AnalysisTable items={data.items} sort={sort} onSort={() => update("sort", sort === "asc" ? "desc" : "asc")} /> :
        search || status
          ? <EmptyState title="Nenhum resultado para os filtros" action={
              <button className="button secondary" type="button" onClick={() => window.history.pushState(null, "", "/analises")}>Limpar filtros</button>
            }>Altere a busca ou o status selecionado.</EmptyState>
          : <EmptyState title="Nenhuma análise registrada" action={<NewAnalysisLink />}>Envie um XML de NF-e para criar a primeira análise.</EmptyState>}
      {data && <div className="pagination">
        <span role="status">{first ? `${formatNumber(first)} a ${formatNumber(first + data.items.length - 1)} de ${formatNumber(data.total)}` : "0 análises"}</span>
        {data.total > 0 && <nav aria-label="Paginação do histórico">
          <button className="button icon" type="button" aria-label="Página anterior" disabled={data.page <= 1}
            onClick={() => update("page", String(data.page - 1))}><ChevronLeft size={17} aria-hidden /></button>
          <span>Página {formatNumber(data.page)} de {formatNumber(lastPage)}</span>
          <button className="button icon" type="button" aria-label="Próxima página" disabled={data.page >= lastPage}
            onClick={() => update("page", String(data.page + 1))}><ChevronRight size={17} aria-hidden /></button>
        </nav>}
      </div>}
    </section>
  </>;
}
