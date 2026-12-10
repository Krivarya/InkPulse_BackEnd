using System.Text;
using System.Text.Json;
using InkPulse.Booking.DTOs;
using RabbitMQ.Client;

namespace InkPulse.Booking.Services;

public class RabbitMqPublisher(IConfiguration config)
{
    public Task PublishBookingCompletedAsync(BookingCompletedEvent completedEvent) =>
        PublishAsync("inkpulse.events", completedEvent);

    public Task PublishBookingCanceledAsync(BookingCanceledEvent canceledEvent) =>
        PublishAsync("inkpulse.booking.canceled", canceledEvent);

    private async Task PublishAsync<T>(string exchange, T payload)
    {
        var factory = new ConnectionFactory
        {
            HostName = config["RabbitMq:Host"] ?? "localhost",
            Port = config.GetValue("RabbitMq:Port", 5672),
            UserName = config["RABBITMQ_USER"] ?? "inkpulse",
            Password = config["RABBITMQ_PASSWORD"] ?? "inkpulse_dev_password"
        };

        await using var connection = await factory.CreateConnectionAsync();
        await using var channel = await connection.CreateChannelAsync();

        await channel.ExchangeDeclareAsync(
            exchange: exchange,
            type: ExchangeType.Fanout,
            durable: true);

        var body = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(payload));
        var properties = new BasicProperties { Persistent = true };

        await channel.BasicPublishAsync(
            exchange: exchange,
            routingKey: string.Empty,
            mandatory: false,
            basicProperties: properties,
            body: body);
    }
}
