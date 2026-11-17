using FiscalGuard.Application;
using FiscalGuard.Infrastructure;

namespace FiscalGuard.Api;

internal static class RtcRegistration
{
    internal static void AddRtcValidation(this IServiceCollection services, IConfiguration configuration)
    {
        var baseUrl = configuration["Rtc:BaseUrl"];
        if (string.IsNullOrWhiteSpace(baseUrl))
            return;

        if (!Uri.TryCreate(baseUrl, UriKind.Absolute, out var origin) ||
            origin.Scheme is not ("http" or "https") ||
            !origin.IsLoopback || origin.AbsolutePath != "/" ||
            origin.UserInfo.Length != 0 || origin.Query.Length != 0 || origin.Fragment.Length != 0)
            throw new InvalidOperationException("Rtc:BaseUrl deve ser uma origem HTTP local, como http://127.0.0.1:8080.");

        var timeoutSeconds = configuration.GetValue("Rtc:TimeoutSeconds", 5);
        if (timeoutSeconds is < 1 or > 30)
            throw new InvalidOperationException("Rtc:TimeoutSeconds deve estar entre 1 e 30.");

        services.AddHttpClient("rtc", client =>
        {
            client.BaseAddress = origin;
            client.Timeout = Timeout.InfiniteTimeSpan;
        }).AddTypedClient<IRtcXmlValidator>((client, _) => new RtcXmlClient(client, TimeSpan.FromSeconds(timeoutSeconds)))
          .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler
          {
              AllowAutoRedirect = false,
              UseProxy = false,
              UseCookies = false
          });
    }
}
