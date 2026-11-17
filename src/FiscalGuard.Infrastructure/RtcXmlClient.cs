using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using FiscalGuard.Application;

namespace FiscalGuard.Infrastructure;

public sealed class RtcXmlClient(HttpClient http, TimeSpan timeout) : IRtcXmlValidator
{
    public async Task<RtcValidationStatus> ValidateAsync(ReadOnlyMemory<byte> xml, CancellationToken cancellationToken)
    {
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        deadline.CancelAfter(timeout);
        try
        {
            using var request = new HttpRequestMessage(
                HttpMethod.Post, "api/calculadora/xml/validate?tipo=nfe&subtipo=nota")
            {
                Content = new ReadOnlyMemoryContent(xml)
                {
                    Headers = { ContentType = new MediaTypeHeaderValue("application/xml") }
                }
            };
            using var response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, deadline.Token);
            if (response.StatusCode == HttpStatusCode.UnprocessableEntity)
                return RtcValidationStatus.Invalid;

            if (response.StatusCode != HttpStatusCode.OK)
                return RtcValidationStatus.Unavailable;

            await using var body = await response.Content.ReadAsStreamAsync(deadline.Token);
            var buffer = new byte[65];
            var length = await body.ReadAtLeastAsync(buffer, buffer.Length, false, deadline.Token);
            return length < buffer.Length && JsonSerializer.Deserialize<bool>(buffer.AsSpan(0, length))
                ? RtcValidationStatus.Valid
                : RtcValidationStatus.Unavailable;
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            return RtcValidationStatus.Unavailable;
        }
        catch (Exception error) when (error is HttpRequestException or IOException or JsonException)
        {
            return RtcValidationStatus.Unavailable;
        }
    }
}
