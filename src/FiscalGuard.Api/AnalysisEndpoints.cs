using System.Buffers;
using FiscalGuard.Application;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.Net.Http.Headers;

namespace FiscalGuard.Api;

public sealed record UploadLimits(int MaxXmlBytes);

public static class AnalysisEndpoints
{
    public static void MapAnalysisEndpoints(this WebApplication app)
    {
        app.MapPost("/api/v1/analyses", AnalyzeAsync)
            .Accepts<string>("application/xml", "text/xml")
            .Produces<FiscalAnalysis>(201)
            .ProducesProblem(400)
            .ProducesProblem(413)
            .ProducesProblem(415)
            .ProducesProblem(422);

        app.MapGet("/api/v1/analyses", List)
            .Produces<AnalysisPage>()
            .ProducesProblem(400);
        app.MapGet("/api/v1/analyses/upload-limits", (UploadLimits limits) => limits);
        app.MapGet("/api/v1/analyses/{id:guid}", (Guid id, IAnalysisHistory history) =>
                history.Find(id) is { } analysis ? Results.Ok(analysis) : Missing())
            .Produces<FiscalAnalysis>()
            .ProducesProblem(404);
        app.MapGet("/api/v1/analyses/{id:guid}/findings", (Guid id, IAnalysisHistory history) =>
                history.Find(id) is { } analysis ? Results.Ok(analysis.Findings) : Missing())
            .Produces<IReadOnlyList<AnalysisFinding>>()
            .ProducesProblem(404);
        app.MapGet("/api/v1/dashboard/summary", Summary)
            .Produces<DashboardSummary>()
            .ProducesProblem(400);
    }

    private static async Task<IResult> AnalyzeAsync(
        HttpContext context, AnalyzeFiscalXml analyze, UploadLimits limits, IAnalysisHistory history,
        CancellationToken cancellationToken)
    {
        var request = context.Request;
        if (!MediaTypeHeaderValue.TryParse(request.ContentType, out var contentType) ||
            !(contentType.MediaType.Equals("application/xml", StringComparison.OrdinalIgnoreCase) ||
              contentType.MediaType.Equals("text/xml", StringComparison.OrdinalIgnoreCase)))
            return Results.Problem(statusCode: 415, title: "Envie o arquivo com Content-Type application/xml ou text/xml.");

        if (request.ContentLength > limits.MaxXmlBytes)
            return TooLarge();

        if (context.Features.Get<IHttpMaxRequestBodySizeFeature>() is { IsReadOnly: false } bodyLimit)
            bodyLimit.MaxRequestBodySize = limits.MaxXmlBytes;

        var buffer = ArrayPool<byte>.Shared.Rent(16 * 1024);
        try
        {
            using var xml = new MemoryStream();
            int read;
            while ((read = await request.Body.ReadAsync(buffer.AsMemory(), cancellationToken)) > 0)
            {
                if (xml.Length + read > limits.MaxXmlBytes)
                    return TooLarge();

                xml.Write(buffer, 0, read);
            }

            if (xml.Length == 0)
                return Results.Problem(statusCode: 400, title: "O arquivo XML está vazio.");

            var analysis = await analyze.RunAsync(xml.GetBuffer().AsMemory(0, (int)xml.Length), cancellationToken);
            cancellationToken.ThrowIfCancellationRequested();
            history.Add(analysis);
            return Results.Created($"/api/v1/analyses/{analysis.Id}", analysis);
        }
        catch (FiscalXmlException error)
        {
            return Results.Problem(statusCode: error.Unsupported ? 422 : 400, title: error.Message);
        }
        catch (BadHttpRequestException error) when (error.StatusCode == 413)
        {
            return TooLarge();
        }
        finally
        {
            ArrayPool<byte>.Shared.Return(buffer, clearArray: true);
        }
    }

    private static IResult List(
        IAnalysisHistory history, string? search, string? status, string? sort, int page = 1, int pageSize = 10)
    {
        search = search?.Trim();
        if (search?.Length > 64 || status is not (null or "clear" or "review") ||
            sort is not (null or "asc" or "desc") || page < 1 || pageSize is < 1 or > 100)
            return Results.Problem(statusCode: 400, title: "Os parâmetros do histórico são inválidos.");

        return Results.Ok(history.List(new AnalysisQuery(search, status, sort == "asc", page, pageSize)));
    }

    private static IResult Summary(IAnalysisHistory history, TimeProvider clock, int? days)
    {
        if (days is < 1 or > 365)
            return Results.Problem(statusCode: 400, title: "Informe um período entre 1 e 365 dias.");

        return Results.Ok(history.Summarize(days.HasValue ? clock.GetUtcNow().AddDays(-days.Value) : null));
    }

    private static IResult Missing() =>
        Results.Problem(statusCode: 404, title: "Análise não encontrada.");

    private static IResult TooLarge() =>
        Results.Problem(statusCode: 413, title: "O XML excede o tamanho máximo configurado.");
}
