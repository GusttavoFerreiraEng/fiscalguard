namespace FiscalGuard.Application;

public enum RtcValidationStatus
{
    Disabled,
    NotApplicable,
    Valid,
    Invalid,
    Unavailable
}

public interface IRtcXmlValidator
{
    Task<RtcValidationStatus> ValidateAsync(ReadOnlyMemory<byte> xml, CancellationToken cancellationToken);
}
