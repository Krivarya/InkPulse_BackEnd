var builder = WebApplication.CreateBuilder(args);

builder.Services.AddHealthChecks();

var app = builder.Build();

app.MapHealthChecks("/health");

app.MapGet("/", () => Results.Ok(new
{
    Service = "InkPulse.Communities.Api",
    Status = "Running"
}));

app.MapGet("/api/communities/ping", () => Results.Ok(new { Service = "Communities", Status = "OK" }));

app.Run();
