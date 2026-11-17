using System.Text.Json.Serialization;
using FiscalGuard.Api;
using FiscalGuard.Application;
using FiscalGuard.Infrastructure;

FiscalGuardHost.Build(args).Run();

public static class FiscalGuardHost
{
    public static WebApplication Build(string[] args, Action<WebApplicationBuilder>? configure = null)
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions
        {
            Args = args,
            ApplicationName = typeof(FiscalGuardHost).Assembly.GetName().Name
        });

        var maxXmlBytes = builder.Configuration.GetValue("Analysis:MaxXmlBytes", 2 * 1024 * 1024);
        if (maxXmlBytes is < 1 or > 10 * 1024 * 1024)
            throw new InvalidOperationException("Analysis:MaxXmlBytes deve estar entre 1 e 10485760.");

        builder.Services.AddSingleton(new UploadLimits(maxXmlBytes));
        builder.Services.AddSingleton(TimeProvider.System);
        builder.Services.AddSingleton<IFiscalXmlReader, NfeXmlReader>();
        builder.Services.AddSingleton<AnalyzeFiscalXml>();
        builder.Services.AddSingleton<IAnalysisHistory, VolatileAnalysisHistory>();
        builder.Services.ConfigureHttpJsonOptions(options =>
            options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));
        builder.Services.AddRtcValidation(builder.Configuration);
        builder.Services.AddProblemDetails();
        builder.Services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = false);
        builder.Services.AddOpenApi();

        configure?.Invoke(builder);
        var app = builder.Build();
        app.UseExceptionHandler();
        app.UseStatusCodePages();
        app.Use(async (context, next) =>
        {
            if (context.Request.Path.StartsWithSegments("/api"))
                context.Response.Headers.CacheControl = "no-store";

            await next(context);
        });
        if (app.Environment.IsDevelopment())
            app.MapOpenApi();

        app.MapAnalysisEndpoints();

        app.MapGet("/health", () =>
        {
            return Results.Ok(new
            {
                status = "healthy",
                service = "FiscalGuard.Api",
                version = "1.0.0"
            });
        });

        return app;
    }
}
