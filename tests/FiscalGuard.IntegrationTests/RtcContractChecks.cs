using System.Net;
using System.Text;
using FiscalGuard.Application;
using FiscalGuard.Infrastructure;

internal static class RtcContractChecks
{
    public static IEnumerable<(string Name, Func<Task> Run)> Cases(string xml)
    {
        yield return ("RTC simulada: POST XML e booleano true", () => CheckAsync(
            xml, (_, _) => Reply(HttpStatusCode.OK, "true"), RtcValidationStatus.Valid));
        yield return ("RTC simulada: esquema rejeitado", () => CheckAsync(
            xml, (_, _) => Reply(HttpStatusCode.UnprocessableEntity, "{}"), RtcValidationStatus.Invalid));
        yield return ("RTC simulada: HTTP 500", () => CheckAsync(
            xml, (_, _) => Reply(HttpStatusCode.InternalServerError, "{}"), RtcValidationStatus.Unavailable));
        yield return ("RTC simulada: resposta fora do contrato", () => CheckAsync(
            xml, (_, _) => Reply(HttpStatusCode.OK, "{\"valid\":true}"), RtcValidationStatus.Unavailable));
        yield return ("RTC simulada: resposta grande", () => CheckAsync(
            xml, (_, _) => Reply(HttpStatusCode.OK, "true" + new string(' ', 65)), RtcValidationStatus.Unavailable));
        yield return ("RTC simulada: falha de transporte", () => CheckAsync(
            xml, (_, _) => throw new HttpRequestException(), RtcValidationStatus.Unavailable));
        yield return ("RTC simulada: timeout", () => CheckAsync(
            xml, async (_, token) =>
            {
                await Task.Delay(Timeout.InfiniteTimeSpan, token);
                return new HttpResponseMessage(HttpStatusCode.OK);
            },
            RtcValidationStatus.Unavailable, TimeSpan.FromMilliseconds(200)));
        yield return ("RTC simulada: cancelamento propagado", async () =>
        {
            using var source = new CancellationTokenSource();
            using var http = new HttpClient(new RtcTestHandler((_, token) =>
            {
                source.Cancel();
                token.ThrowIfCancellationRequested();
                throw new InvalidOperationException();
            })) { BaseAddress = new Uri("http://127.0.0.1:8080") };

            try
            {
                await new RtcXmlClient(http, TimeSpan.FromSeconds(5))
                    .ValidateAsync(Encoding.UTF8.GetBytes(xml), source.Token);
            }
            catch (OperationCanceledException) when (source.IsCancellationRequested)
            {
                return;
            }

            throw new InvalidOperationException("O cancelamento da requisição não foi propagado.");
        });
    }

    private static async Task CheckAsync(
        string xml, Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> respond,
        RtcValidationStatus expected, TimeSpan? timeout = null)
    {
        using var http = new HttpClient(new RtcTestHandler(async (request, token) =>
        {
            if (request.Method != HttpMethod.Post ||
                request.RequestUri?.PathAndQuery != "/api/calculadora/xml/validate?tipo=nfe&subtipo=nota" ||
                request.Content?.Headers.ContentType?.MediaType != "application/xml" ||
                await request.Content.ReadAsStringAsync(token) != xml)
                throw new InvalidOperationException("Requisição fora do contrato de validação de XML da RTC.");

            return await respond(request, token);
        })) { BaseAddress = new Uri("http://127.0.0.1:8080") };
        var client = new RtcXmlClient(http, timeout ?? TimeSpan.FromSeconds(5));

        var actual = await client.ValidateAsync(Encoding.UTF8.GetBytes(xml), CancellationToken.None);
        if (actual != expected)
            throw new InvalidOperationException($"RTC esperada: {expected}. Resultado: {actual}.");
    }

    private static Task<HttpResponseMessage> Reply(HttpStatusCode code, string body) =>
        Task.FromResult(new HttpResponseMessage(code) { Content = new StringContent(body) });
}

internal sealed class RtcTestHandler(
    Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> respond) : HttpMessageHandler
{
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
        respond(request, cancellationToken);
}
