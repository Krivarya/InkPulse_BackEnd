var builder = WebApplication.CreateBuilder(args);

builder.Services.AddHealthChecks();

var app = builder.Build();

app.MapHealthChecks("/health");

app.MapGet("/", () => Results.Ok(new
{
    Service = "InkPulse.Chat.Api",
    Status = "Running"
}));

app.MapGet("/api/chat/ping", () => Results.Ok(new { Service = "Chat", Status = "OK" }));

app.Run();
