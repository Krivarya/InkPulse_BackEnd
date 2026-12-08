var builder = WebApplication.CreateBuilder(args);

builder.Services.AddHealthChecks();

var app = builder.Build();

app.MapHealthChecks("/health");

app.MapGet("/", () => Results.Ok(new
{
    Service = "InkPulse.Booking.Api",
    Status = "Running"
}));

app.MapGet("/api/booking/ping", () => Results.Ok(new { Service = "Booking", Status = "OK" }));

app.Run();
