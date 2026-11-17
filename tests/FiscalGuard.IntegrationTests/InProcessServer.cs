using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.Features;

internal sealed class InProcessServer : IServer
{
    private Func<IFeatureCollection, Task>? process;
    public IFeatureCollection Features { get; } = new FeatureCollection();

    public Task StartAsync<TContext>(IHttpApplication<TContext> application, CancellationToken cancellationToken)
        where TContext : notnull
    {
        process = async features =>
        {
            var context = application.CreateContext(features);
            try
            {
                await application.ProcessRequestAsync(context);
                application.DisposeContext(context, null);
            }
            catch (Exception error)
            {
                application.DisposeContext(context, error);
                throw;
            }
        };
        return Task.CompletedTask;
    }

    public async Task<(int Status, JsonNode Body)> SendAsync(
        string method, string path, string? body = null, string contentType = "application/xml", bool unknownLength = false)
    {
        using var input = new MemoryStream(System.Text.Encoding.UTF8.GetBytes(body ?? ""));
        using var output = new MemoryStream();
        var parts = path.Split('?', 2);
        var request = new HttpRequestFeature
        {
            Method = method, Path = parts[0], QueryString = parts.Length == 2 ? "?" + parts[1] : "",
            Scheme = "http", Protocol = "HTTP/1.1", Body = input,
            Headers = new HeaderDictionary { ["Host"] = "localhost" }
        };
        if (body is not null)
        {
            request.Headers["Content-Type"] = contentType;
            if (!unknownLength)
                request.Headers.ContentLength = input.Length;
        }

        var response = new HttpResponseFeature();
        var features = new FeatureCollection();
        features.Set<IHttpRequestFeature>(request);
        features.Set<IHttpResponseFeature>(response);
        features.Set<IHttpResponseBodyFeature>(new StreamResponseBodyFeature(output));
        await process!(features);
        output.Position = 0;
        var json = await JsonNode.ParseAsync(output);
        return (response.StatusCode, json!);
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
    public void Dispose() { }
}
