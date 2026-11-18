using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

var server = new InProcessServer();
await using var app = FiscalGuardHost.Build(["--Analysis:MaxXmlBytes=4096", "--environment=Development"], builder =>
{
    builder.Services.AddSingleton<IServer>(server);
    builder.Logging.ClearProviders();
});
await app.StartAsync();

var xml = await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "fixtures/nfe-minimal.xml"));
var synthetic = await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "fixtures/nfe-rtc-synthetic.xml"));
var total = "<ICMSTot><vProd>10.00";
var mismatch = xml.Replace(total, "<ICMSTot><vProd>11.00");
const string route = "/api/v1/analyses";

async Task Problem(int status, string body, string mediaType = "application/xml", bool unknownLength = false)
{
    var response = await server.SendAsync("POST", route, body, mediaType, unknownLength);
    Equal(status, response.Status);
    Equal(status, response.Body["status"]!.GetValue<int>());
    Equal(true, !string.IsNullOrWhiteSpace(response.Body["title"]?.GetValue<string>()));
}

var tests = new (string Name, Func<Task> Run)[]
{
    ("Health original", async () =>
    {
        var response = await server.SendAsync("GET", "/health");
        Equal(200, response.Status);
        Equal("healthy", response.Body["status"]!.GetValue<string>());
        Equal("1.0.0", response.Body["version"]!.GetValue<string>());
    }),
    ("NF-e 4.00 válida para a regra local", async () =>
    {
        var response = await server.SendAsync("POST", route, xml, "application/xml; charset=utf-8");
        Equal(201, response.Status);
        Equal("clear", response.Body["status"]!.GetValue<string>());
        Equal("NF-e", response.Body["documentType"]!.GetValue<string>());
        Equal("Disabled", response.Body["rtcValidation"]!.GetValue<string>());
    }),
    ("nfeProc com divergência e evidência", async () =>
    {
        var wrapped = "<nfeProc xmlns=\"http://www.portalfiscal.inf.br/nfe\" versao=\"4.00\">" +
            mismatch[(mismatch.IndexOf('\n') + 1)..] + "</nfeProc>";
        var response = await server.SendAsync("POST", route, wrapped, "text/xml");
        Equal(201, response.Status);
        Equal("review", response.Body["status"]!.GetValue<string>());
        var finding = response.Body["findings"]![0]!;
        Equal("FG-NFE-001", finding["finding"]!["code"]!.GetValue<string>());
        Equal("11.00", finding["evidence"]!["declaredValue"]!.GetValue<string>());
        Equal("10.00", finding["evidence"]!["expectedValue"]!.GetValue<string>());
    }),
    ("XML vazio", () => Problem(400, "")),
    ("XML malformado", () => Problem(400, "<unclosed>")),
    ("Valor de produto inválido", () => Problem(400, xml.Replace("10.00", "-1.00"))),
    ("Campo duplicado", () => Problem(400, xml.Replace("</mod>", "</mod><mod>55</mod>"))),
    ("Campo com nó aninhado", () => Problem(400, xml.Replace("<mod>", "<mod><fake/>"))),
    ("Tipo não suportado", () => Problem(422, "<NFe/>")),
    ("Modelo não suportado", () => Problem(422, xml.Replace(">55<", ">65<"))),
    ("Versão não suportada", () => Problem(422, xml.Replace("4.00", "3.10"))),
    ("DTD com entidade externa", () => Problem(400,
        "<!DOCTYPE NFe [<!ENTITY external SYSTEM \"file:///nonexistent\">]><NFe>&external;</NFe>")),
    ("DTD com entidade interna", () => Problem(400, "<!DOCTYPE NFe [<!ENTITY example \"x\">]><NFe>&example;</NFe>")),
    ("Profundidade excessiva", () => Problem(400,
        string.Concat(Enumerable.Repeat("<x>", 100)) + string.Concat(Enumerable.Repeat("</x>", 100)))),
    ("Tipo de mídia inválido", () => Problem(415, xml, "application/json")),
    ("Tamanho declarado excessivo", () => Problem(413, new string(' ', 4097))),
    ("Tamanho real excessivo sem Content-Length", () => Problem(413, new string(' ', 4097), unknownLength: true)),
    ("Contrato OpenAPI de upload", async () =>
    {
        var response = await server.SendAsync("GET", "/openapi/v1.json");
        Equal(200, response.Status);
        Equal(true, response.Body["paths"]![route]!["post"]!["requestBody"]!["content"]!["application/xml"] is not null);
    })
};

var rtcServer = new InProcessServer();
var rtcCalls = 0;
await using var rtcApp = FiscalGuardHost.Build(["--Rtc:BaseUrl=http://127.0.0.1:8080"], builder =>
{
    builder.Services.AddSingleton<IServer>(rtcServer);
    builder.Logging.ClearProviders();
    builder.Services.AddHttpClient("rtc").ConfigurePrimaryHttpMessageHandler(() =>
        new RtcTestHandler(async (request, token) =>
        {
            rtcCalls++;
            var sentXml = await request.Content!.ReadAsStringAsync(token);
            return sentXml == synthetic
                ? new HttpResponseMessage(System.Net.HttpStatusCode.OK) { Content = new StringContent("true") }
                : new HttpResponseMessage(System.Net.HttpStatusCode.UnprocessableEntity);
        }));
});
await rtcApp.StartAsync();
var historyChecks = new (string Name, Func<Task> Run)[]
{
    ("Histórico paginado, com ordenação e busca", async () =>
    {
        var earliest = await server.SendAsync("GET", route + "?pageSize=1&sort=asc");
        var latest = await server.SendAsync("GET", route + "?pageSize=1&sort=desc");
        Equal(200, earliest.Status);
        Equal(2, latest.Body["total"]!.GetValue<int>());
        Equal(1, latest.Body["items"]!.AsArray().Count);
        Equal("clear", earliest.Body["items"]![0]!["status"]!.GetValue<string>());
        Equal("review", latest.Body["items"]![0]!["status"]!.GetValue<string>());

        var id = latest.Body["items"]![0]!["id"]!.GetValue<string>();
        var matching = await server.SendAsync("GET", route + $"?search={id[..8]}&status=review&page=20");
        Equal(1, matching.Body["total"]!.GetValue<int>());
        Equal(1, matching.Body["page"]!.GetValue<int>());
        Equal(id, matching.Body["items"]![0]!["id"]!.GetValue<string>());

        var empty = await server.SendAsync("GET", route + "?search=inexistente");
        Equal(0, empty.Body["items"]!.AsArray().Count);
        Equal(400, (await server.SendAsync("GET", route + "?pageSize=101")).Status);
        Equal(400, (await server.SendAsync("GET", route + "?status=unknown")).Status);
        Equal(400, (await server.SendAsync("GET", route + "?page=invalid")).Status);
    }),
    ("Detalhe e achados recuperados pelo ID", async () =>
    {
        var list = await server.SendAsync("GET", route + "?status=review");
        var id = list.Body["items"]![0]!["id"]!.GetValue<string>();
        var detail = await server.SendAsync("GET", route + $"/{id}");
        var findings = await server.SendAsync("GET", route + $"/{id}/findings");
        Equal(200, detail.Status);
        Equal(id, detail.Body["id"]!.GetValue<string>());
        Equal("FG-NFE-001", findings.Body[0]!["finding"]!["code"]!.GetValue<string>());
        Equal(404, (await server.SendAsync("GET", route + $"/{Guid.Empty}")).Status);
    }),
    ("Resumo agregado, período e limite do upload", async () =>
    {
        const string summaryRoute = "/api/v1/dashboard/summary";
        var summary = await server.SendAsync("GET", summaryRoute + "?days=7");
        Equal(2, summary.Body["total"]!.GetValue<int>());
        Equal(1, summary.Body["needsReview"]!.GetValue<int>());
        Equal(1, summary.Body["clear"]!.GetValue<int>());
        Equal(400, (await server.SendAsync("GET", summaryRoute + "?days=0")).Status);
        var limits = await server.SendAsync("GET", route + "/upload-limits");
        Equal(4096, limits.Body["maxXmlBytes"]!.GetValue<int>());
    }),
    ("Histórico limitado a 500 resultados sob concorrência", () =>
    {
        var history = new FiscalGuard.Infrastructure.VolatileAnalysisHistory();
        var oldest = new FiscalGuard.Application.FiscalAnalysis(Guid.NewGuid(), DateTimeOffset.UnixEpoch, []);
        history.Add(oldest);
        Parallel.For(0, 501, _ => history.Add(new FiscalGuard.Application.FiscalAnalysis(Guid.NewGuid(), DateTimeOffset.UnixEpoch, [])));
        Equal<FiscalGuard.Application.FiscalAnalysis?>(null, history.Find(oldest.Id));
        Equal(500, history.Summarize(null).Total);
        return Task.CompletedTask;
    })
};
var allTests = tests.Concat(historyChecks).Concat(RtcContractChecks.Cases(xml)).Append((
    Name: "RTC simulada no fluxo da API e separada da regra própria",
    Run: (Func<Task>)(async () =>
    {
        var result = await rtcServer.SendAsync("POST", route, xml);
        Equal(201, result.Status);
        Equal("clear", result.Body["status"]!.GetValue<string>());
        Equal("Invalid", result.Body["rtcValidation"]!.GetValue<string>());
        var wrapped = "<nfeProc xmlns=\"http://www.portalfiscal.inf.br/nfe\" versao=\"4.00\">" +
            xml[(xml.IndexOf('\n') + 1)..] + "</nfeProc>";
        var envelope = await rtcServer.SendAsync("POST", route, wrapped);
        Equal("NotApplicable", envelope.Body["rtcValidation"]!.GetValue<string>());
        var unsafeXml = await rtcServer.SendAsync("POST", route, "<!DOCTYPE NFe><NFe/>");
        Equal(400, unsafeXml.Status);
        Equal(1, rtcCalls);
    }))).Append((
    Name: "NF-e sintética completa aceita pelo FiscalGuard com RTC simulada",
    Run: (Func<Task>)(async () =>
    {
        var result = await rtcServer.SendAsync("POST", route, synthetic);
        Equal(201, result.Status);
        Equal("clear", result.Body["status"]!.GetValue<string>());
        Equal("Valid", result.Body["rtcValidation"]!.GetValue<string>());
    }))).ToArray();

foreach (var test in allTests)
{
    await test.Run();
    Console.WriteLine($"OK {test.Name}");
}
Console.WriteLine($"{allTests.Length} verificações de integração aprovadas.");

static void Equal<T>(T expected, T actual)
{
    if (!EqualityComparer<T>.Default.Equals(expected, actual))
        throw new InvalidOperationException($"Esperado {expected}, obtido {actual}.");
}
