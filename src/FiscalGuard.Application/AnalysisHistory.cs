namespace FiscalGuard.Application;

public sealed record AnalysisQuery(string? Search, string? Status, bool OldestFirst, int Page, int PageSize);
public sealed record AnalysisRow(
    Guid Id, DateTimeOffset CreatedAt, string DocumentType, string DocumentVersion, string Status, int FindingCount, int? RiskScore)
{
    public static AnalysisRow From(FiscalAnalysis analysis) =>
        new(analysis.Id, analysis.CreatedAt, analysis.DocumentType, analysis.DocumentVersion,
            analysis.Status, analysis.FindingCount, analysis.RiskScore);
}
public sealed record AnalysisPage(IReadOnlyList<AnalysisRow> Items, int Page, int PageSize, int Total);
public sealed record DashboardSummary(int Total, int NeedsReview, int Clear, int? PendingOrFailed);

public interface IAnalysisHistory
{
    void Add(FiscalAnalysis analysis);
    FiscalAnalysis? Find(Guid id);
    AnalysisPage List(AnalysisQuery query);
    DashboardSummary Summarize(DateTimeOffset? since);
}
