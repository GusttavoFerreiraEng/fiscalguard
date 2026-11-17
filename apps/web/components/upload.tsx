"use client";

import { FileCode2, FileUp, UploadCloud, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { analysisEndpoint, ApiError, requestJson, type Analysis } from "@/lib/api";
import { formatNumber } from "@/lib/presentation";
import { useQuery } from "@/lib/use-query";
import { ErrorState, LoadingState, PageHeader } from "./common";

function size(bytes: number) {
  return bytes % 1_048_576 === 0 ? `${formatNumber(bytes / 1_048_576)} MiB` : `${formatNumber(bytes)} bytes`;
}

export function Upload() {
  const router = useRouter();
  const limits = useQuery<{ maxXmlBytes: number }>(`${analysisEndpoint}/upload-limits`);
  const [file, setFile] = useState<File>();
  const [error, setError] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const choose = useRef<HTMLButtonElement>(null);
  const current = useRef<AbortController | null>(null);

  useEffect(() => () => {
    current.current?.abort();
    current.current = null;
  }, []);

  function select(files: FileList | null) {
    const chosen = files?.item(0);
    const max = limits.data?.maxXmlBytes;
    if (!files || !chosen || !max || current.current) return;
    const problem = files.length !== 1 ? "Selecione somente um arquivo por análise." :
      !chosen.name.toLowerCase().endsWith(".xml") ? "Escolha um arquivo com extensão .xml." :
      !chosen.size ? "O arquivo está vazio. Selecione um XML com conteúdo." :
      chosen.size > max ? `O arquivo ultrapassa o limite de ${size(max)}.` : "";
    setError(problem);
    setUncertain(false);
    if (problem) choose.current?.focus();
    else setFile(chosen);
  }

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    select(event.dataTransfer.files);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (current.current) return;
    if (!file) {
      setError("Selecione um arquivo XML para analisar.");
      choose.current?.focus();
      return;
    }

    const controller = new AbortController();
    current.current = controller;
    setBusy(true);
    setError("");
    setUncertain(false);

    try {
      const result = await requestJson<Analysis>(analysisEndpoint, {
        method: "POST", headers: { "Content-Type": "application/xml" }, body: file, signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        setFile(undefined);
        router.push(`/analises/${result.id}`);
      }
    } catch (failure) {
      if (controller.signal.aborted) return;
      const problem = failure instanceof ApiError ? failure : undefined;
      setUncertain(!problem || problem.status === 0 || problem.status === 408 || problem.status >= 500);
      setError(problem?.message ?? "A análise falhou. Tente novamente.");
    } finally {
      if (current.current === controller) {
        current.current = null;
        setBusy(false);
      }
    }
  }

  function cancel() {
    current.current?.abort();
    current.current = null;
    setBusy(false);
    setUncertain(true);
    setError("Envio cancelado neste navegador.");
  }

  return <>
    <PageHeader title="Nova análise" description="Envie um XML fiscal para verificar inconsistências nos campos suportados." />
    <section className="panel upload-panel" aria-labelledby="upload-title">
      <div className="panel-heading"><div><h2 id="upload-title">Arquivo XML</h2><p>NF-e 4.00, modelo 55. Leiautes NFe e nfeProc.</p></div></div>
      {limits.error ? <ErrorState message={limits.error.message} retry={limits.retry} /> : !limits.data ?
        <LoadingState>Carregando limite de envio…</LoadingState> : <>
        <form className="upload-form" noValidate onSubmit={submit} aria-busy={busy}>
          <div className={`dropzone ${dragging ? "dragging" : ""}`}
            onDragOver={event => { event.preventDefault(); if (!busy) setDragging(true); }}
            onDragLeave={event => {
              if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget))
                setDragging(false);
            }}
            onDrop={drop}>
            <span className="upload-icon"><UploadCloud size={24} aria-hidden /></span>
            <strong>Arraste o arquivo XML até aqui</strong>
            <p id="file-help">Um arquivo .xml de até {size(limits.data.maxXmlBytes)}.</p>
            <input hidden type="file" accept=".xml,application/xml,text/xml" ref={picker}
              aria-label="Arquivo XML" onChange={event => { select(event.currentTarget.files); event.currentTarget.value = ""; }} />
            <button ref={choose} className="button secondary" type="button" onClick={() => picker.current?.click()}
              disabled={busy} aria-describedby={error ? "file-help upload-error" : "file-help"}>Selecionar arquivo</button>
          </div>
          <div className="file-slot" aria-live="polite">
            {file && <div className="selected-file">
              <FileCode2 size={19} aria-hidden />
              <div><strong>{file.name}</strong><small>{size(file.size)}</small></div>
              <button className="button icon" type="button" aria-label="Remover arquivo" disabled={busy}
                onClick={() => { setFile(undefined); setError(""); setUncertain(false); choose.current?.focus(); }}>
                <X size={17} aria-hidden />
              </button>
            </div>}
          </div>
          <div className="upload-feedback">
            {busy && <p role="status">Enviando e analisando o documento…</p>}
            {error && <p id="upload-error" className="error-text" role="alert">{error}</p>}
            {uncertain && <p>Consulte o <Link href="/analises">histórico</Link> antes de reenviar para evitar uma análise duplicada.</p>}
          </div>
          <div className="form-actions">
            {busy && <button className="button secondary" type="button" onClick={cancel}>Cancelar envio</button>}
            <button className="button primary run-button" type="submit" disabled={busy}>
              <FileUp size={17} aria-hidden />{busy ? "Analisando…" : "Analisar XML"}
            </button>
          </div>
        </form>
      </>}
    </section>
  </>;
}
