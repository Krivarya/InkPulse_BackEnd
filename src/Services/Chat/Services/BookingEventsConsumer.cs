using System.Text;
using System.Text.Json;
using InkPulse.Chat.DTOs;
using RabbitMQ.Client;
using RabbitMQ.Client.Events;

namespace InkPulse.Chat.Services;

public class BookingEventsConsumer(
    IServiceScopeFactory scopeFactory,
    IConfiguration config,
    ILogger<BookingEventsConsumer> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var factory = new ConnectionFactory
                {
                    HostName = config["RabbitMq:Host"] ?? "localhost",
                    Port = config.GetValue("RabbitMq:Port", 5672),
                    UserName = config["RABBITMQ_USER"] ?? "inkpulse",
                    Password = config["RABBITMQ_PASSWORD"] ?? "inkpulse_dev_password"
                };

                await using var connection = await factory.CreateConnectionAsync(stoppingToken);
                await using var channel = await connection.CreateChannelAsync(cancellationToken: stoppingToken);

                await channel.ExchangeDeclareAsync("booking.completed", ExchangeType.Fanout, durable: true, cancellationToken: stoppingToken);
                await channel.QueueDeclareAsync("chat.booking.completed", durable: true, exclusive: false, autoDelete: false, cancellationToken: stoppingToken);
                await channel.QueueBindAsync("chat.booking.completed", "booking.completed", string.Empty, cancellationToken: stoppingToken);

                await channel.ExchangeDeclareAsync("booking.canceled", ExchangeType.Fanout, durable: true, cancellationToken: stoppingToken);
                await channel.QueueDeclareAsync("chat.booking.canceled", durable: true, exclusive: false, autoDelete: false, cancellationToken: stoppingToken);
                await channel.QueueBindAsync("chat.booking.canceled", "booking.canceled", string.Empty, cancellationToken: stoppingToken);

                var completedConsumer = new AsyncEventingBasicConsumer(channel);
                completedConsumer.ReceivedAsync += async (_, deliveryArgs) =>
                {
                    try
                    {
                        var json = Encoding.UTF8.GetString(deliveryArgs.Body.ToArray());
                        var completedEvent = JsonSerializer.Deserialize<BookingCompletedEvent>(json);
                        if (completedEvent is not null)
                        {
                            using var scope = scopeFactory.CreateScope();
                            var chatService = scope.ServiceProvider.GetRequiredService<ChatService>();
                            await chatService.AddReviewAvailableMessageAsync(completedEvent);
                        }

                        await channel.BasicAckAsync(deliveryArgs.DeliveryTag, multiple: false, stoppingToken);
                    }
                    catch (Exception ex)
                    {
                        logger.LogError(ex, "Ошибка обработки BookingCompletedEvent в Chat");
                        await channel.BasicNackAsync(deliveryArgs.DeliveryTag, multiple: false, requeue: true, stoppingToken);
                    }
                };
                await channel.BasicConsumeAsync("chat.booking.completed", autoAck: false, consumer: completedConsumer, cancellationToken: stoppingToken);

                var canceledConsumer = new AsyncEventingBasicConsumer(channel);
                canceledConsumer.ReceivedAsync += async (_, deliveryArgs) =>
                {
                    try
                    {
                        var json = Encoding.UTF8.GetString(deliveryArgs.Body.ToArray());
                        var canceledEvent = JsonSerializer.Deserialize<BookingCanceledEvent>(json);
                        if (canceledEvent is not null)
                        {
                            using var scope = scopeFactory.CreateScope();
                            var chatService = scope.ServiceProvider.GetRequiredService<ChatService>();
                            await chatService.AddBookingCanceledMessageAsync(canceledEvent);
                        }

                        await channel.BasicAckAsync(deliveryArgs.DeliveryTag, multiple: false, stoppingToken);
                    }
                    catch (Exception ex)
                    {
                        logger.LogError(ex, "Ошибка обработки BookingCanceledEvent в Chat");
                        await channel.BasicNackAsync(deliveryArgs.DeliveryTag, multiple: false, requeue: true, stoppingToken);
                    }
                };
                await channel.BasicConsumeAsync("chat.booking.canceled", autoAck: false, consumer: canceledConsumer, cancellationToken: stoppingToken);

                await Task.Delay(Timeout.Infinite, stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "RabbitMQ недоступен для Chat consumer, повтор через 5 секунд...");
                await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
            }
        }
    }
}
