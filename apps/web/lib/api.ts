export type Status = "clear" | "review";
export type RtcValidation = "Disabled" | "NotApplicable" | "Valid" | "Invalid" | "Unavailable";
export type Severity = "Info" | "Warning" | "Critical";

export interface AnalysisRow {
  id: string;
  createdAt: string;
  documentType: string;
  documentVersion: string;
  status: Status;
  findingCount: number;
  riskScore: number | null;
}

export interface Finding {
  finding: { code: string; description: string; severity: Severity };
  title: string;
  rule: string;
  field: string;
  evidence: { declaredValue: string; expectedValue: string };
  detectedAt: string;
}

export interface Analysis extends AnalysisRow {
  findings: Finding[];
  rtcValidation: RtcValidation;
}

export interface AnalysisPage {
  items: AnalysisRow[];
  page: number;
  pageSize: number;
  total: number;
}

export interface DashboardSummary {
  total: number;
  needsReview: number;
  clear: number;
  pendingOrFailed: number | null;
}

export const analysisEndpoint = "/api/v1/analyses";
export const summaryEndpoint = "/api/v1/dashboard/summary";

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function requestJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const deadline = AbortSignal.timeout(30_000);
  const signal = options.signal ? AbortSignal.any([options.signal, deadline]) : deadline;
  try {
    const response = await fetch(path, { ...options, signal, cache: "no-store" });
    if (response.ok) {
      if (!response.headers.get("content-type")?.includes("application/json"))
        throw new ApiError("A API retornou uma resposta inválida.", 502);
      try {
        return await response.json() as T;
      } catch (error) {
        if (signal.aborted) throw error;
        throw new ApiError("A API retornou uma resposta inválida.", 502);
      }
    }

    const problem = response.headers.get("content-type")?.includes("application/problem+json")
      ? await response.json().catch(() => null) as { title?: string } | null
      : null;
    const fallback = response.status >= 500
      ? "A API está indisponível. Tente novamente em instantes."
      : "A API não pôde processar a solicitação.";
    throw new ApiError(response.status < 500 && problem?.title ? problem.title : fallback, response.status);
  } catch (error) {
    if (options.signal?.aborted || error instanceof ApiError) throw error;
    if (deadline.aborted) throw new ApiError("A solicitação demorou demais. Tente novamente.", 408);
    throw new ApiError("Não foi possível comunicar com a API. Verifique a conexão e tente novamente.", 0);
  }
}
