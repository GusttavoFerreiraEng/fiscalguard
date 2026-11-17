
namespace FiscalGuard.Domain.Findings;

public enum FindingSeverity
{
    Info,
    Warning,
    Critical
}

public sealed record FiscalFinding(
    string Code,
    string Description,
    FindingSeverity Severity
);
