using System.Text.Json.Serialization;
using FiscalGuard.Domain.Findings;

namespace FiscalGuard.Application;

public interface IFiscalXmlReader
{
    NfeProducts Read(ReadOnlyMemory<byte> xml);
}

public sealed record NfeProducts(decimal DeclaredTotal, decimal IncludedItemsTotal, bool IsProcessedEnvelope);

public sealed class FiscalXmlException(string message, bool unsupported = false) : Exception(message)
{
    public bool Unsupported { get; } = unsupported;
}

public sealed record FindingEvidence(
    [property: JsonNumberHandling(JsonNumberHandling.WriteAsString)] decimal DeclaredValue,
    [property: JsonNumberHandling(JsonNumberHandling.WriteAsString)] decimal ExpectedValue);
public sealed record AnalysisFinding(
    FiscalFinding Finding, string Title, string Rule, string Field, FindingEvidence Evidence, DateTimeOffset DetectedAt);

public sealed record FiscalAnalysis(Guid Id, DateTimeOffset CreatedAt, IReadOnlyList<AnalysisFinding> Findings)
{
    public string DocumentType => "NF-e";
    public string DocumentVersion => "4.00";
    public string Status => Findings.Count == 0 ? "clear" : "review";
    public int FindingCount => Findings.Count;
    public int? RiskScore => null;
    public RtcValidationStatus RtcValidation { get; init; } = RtcValidationStatus.Disabled;
}

public sealed class AnalyzeFiscalXml(IFiscalXmlReader reader, TimeProvider clock, IRtcXmlValidator? rtc = null)
{
    public async Task<FiscalAnalysis> RunAsync(ReadOnlyMemory<byte> xml, CancellationToken cancellationToken)
    {
        var products = reader.Read(xml);
        var now = clock.GetUtcNow();
        IReadOnlyList<AnalysisFinding> findings = products.DeclaredTotal == products.IncludedItemsTotal ? [] :
            [new(
                new FiscalFinding("FG-NFE-001", "O total de produtos declarado difere da soma dos itens incluídos.", FindingSeverity.Warning),
                "Divergência no total de produtos",
                "Somar o vProd dos itens cujo indTot é 1 e comparar com o vProd declarado.",
                "infNFe/total/ICMSTot/vProd",
                new FindingEvidence(products.DeclaredTotal, products.IncludedItemsTotal),
                now)];

        var rtcValidation = rtc is null ? RtcValidationStatus.Disabled :
            products.IsProcessedEnvelope ? RtcValidationStatus.NotApplicable :
            await rtc.ValidateAsync(xml, cancellationToken);

        return new FiscalAnalysis(Guid.NewGuid(), now, findings) { RtcValidation = rtcValidation };
    }
}
