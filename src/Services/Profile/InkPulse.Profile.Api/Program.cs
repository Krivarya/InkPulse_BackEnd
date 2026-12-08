var builder = WebApplication.CreateBuilder(args);

builder.Services.AddHealthChecks();

var app = builder.Build();

app.MapHealthChecks("/health");

app.MapGet("/", () => Results.Ok(new
{
    Service = "InkPulse.Profile.Api",
    Modules = new[] { "Auth", "Profile" },
    Status = "Running"
}));

app.MapGet("/api/auth/ping", () => Results.Ok(new { Service = "Auth", Status = "OK" }));
app.MapGet("/api/profile/ping", () => Results.Ok(new { Service = "Profile", Status = "OK" }));

app.Run();
