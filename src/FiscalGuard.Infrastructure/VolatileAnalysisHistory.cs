using FiscalGuard.Application;

namespace FiscalGuard.Infrastructure;

public sealed class VolatileAnalysisHistory : IAnalysisHistory
{
    private const int Capacity = 500;
    private readonly object gate = new();
    private readonly Dictionary<Guid, FiscalAnalysis> results = [];
    private readonly Queue<Guid> insertionOrder = new();

    public void Add(FiscalAnalysis analysis)
    {
        lock (gate)
        {
            results.Add(analysis.Id, analysis);
            insertionOrder.Enqueue(analysis.Id);
            if (results.Count > Capacity)
                results.Remove(insertionOrder.Dequeue());
        }
    }

    public FiscalAnalysis? Find(Guid id)
    {
        lock (gate)
            return results.GetValueOrDefault(id);
    }

    public AnalysisPage List(AnalysisQuery query)
    {
        IEnumerable<FiscalAnalysis> rows = Snapshot();
        if (query.Search is { } search)
            rows = rows.Where(row => row.Id.ToString().Contains(search, StringComparison.OrdinalIgnoreCase) ||
                                     row.DocumentType.Contains(search, StringComparison.OrdinalIgnoreCase));
        if (query.Status is { } status)
            rows = rows.Where(row => row.Status == status);

        var ordered = query.OldestFirst
            ? rows.OrderBy(row => row.CreatedAt).ThenBy(row => row.Id)
            : rows.OrderByDescending(row => row.CreatedAt).ThenByDescending(row => row.Id);
        var filtered = ordered.ToArray();
        var page = Math.Min(query.Page, Math.Max(1, (filtered.Length + query.PageSize - 1) / query.PageSize));
        return new AnalysisPage(
            filtered.Skip((page - 1) * query.PageSize).Take(query.PageSize).Select(AnalysisRow.From).ToArray(),
            page, query.PageSize, filtered.Length);
    }

    public DashboardSummary Summarize(DateTimeOffset? since)
    {
        var rows = Snapshot().Where(row => since is null || row.CreatedAt >= since.Value).ToArray();
        var review = rows.Count(row => row.FindingCount > 0);
        return new DashboardSummary(rows.Length, review, rows.Length - review, null);
    }

    private FiscalAnalysis[] Snapshot()
    {
        lock (gate)
            return results.Values.ToArray();
    }
}
