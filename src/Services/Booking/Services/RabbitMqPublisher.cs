using System.Text;
using System.Text.Json;
using InkPulse.Booking.DTOs;
using RabbitMQ.Client;

namespace InkPulse.Booking.Services;

public class RabbitMqPublisher(IConfiguration config)
{
    private const string CompletedExchange = "inkpulse.events";
    private const string CanceledExchange = "inkpulse.booking.canceled";

    public Task PublishBookingCompletedAsync(BookingCompletedEvent evt, CancellationToken ct = default) =>
        PublishAsync(CompletedExchange, evt, ct);

    public Task PublishBookingCanceledAsync(BookingCanceledEvent evt, CancellationToken ct = default) =>
        PublishAsync(CanceledExchange, evt, ct);

    private async Task PublishAsync<T>(string exchange, T payload, CancellationToken ct)
    {
        var factory = new ConnectionFactory
        {
            HostName = config["RabbitMq:Host"] ?? "localhost",
            Port = config.GetValue("RabbitMq:Port", 5672),
            UserName = config["RABBITMQ_USER"] ?? "inkpulse",
            Password = config["RABBITMQ_PASSWORD"] ?? "inkpulse_dev_password"
        };

        await using var connection = await factory.CreateConnectionAsync(ct);
        await using var channel = await connection.CreateChannelAsync(cancellationToken: ct);

        await channel.ExchangeDeclareAsync(
            exchange: exchange,
            type: ExchangeType.Fanout,
            durable: true,
            cancellationToken: ct);

        var body = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(payload));
        var props = new BasicProperties { Persistent = true };

        await channel.BasicPublishAsync(
            exchange: exchange,
            routingKey: string.Empty,
            mandatory: false,
            basicProperties: props,
            body: body,
            cancellationToken: ct);
    }
}
