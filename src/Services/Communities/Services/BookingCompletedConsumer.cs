using System.Text;
using System.Text.Json;
using InkPulse.Communities.DTOs;
using RabbitMQ.Client;
using RabbitMQ.Client.Events;

namespace InkPulse.Communities.Services;

public class BookingCompletedConsumer(
    IServiceScopeFactory scopeFactory,
    IConfiguration config,
    ILogger<BookingCompletedConsumer> logger) : BackgroundService
{
    private const string ExchangeName = "inkpulse.events";
    private const string QueueName = "communities.booking_completed";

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

                await channel.ExchangeDeclareAsync(ExchangeName, ExchangeType.Fanout, durable: true, cancellationToken: stoppingToken);
                await channel.QueueDeclareAsync(QueueName, durable: true, exclusive: false, autoDelete: false, cancellationToken: stoppingToken);
                await channel.QueueBindAsync(QueueName, ExchangeName, string.Empty, cancellationToken: stoppingToken);

                var consumer = new AsyncEventingBasicConsumer(channel);
                consumer.ReceivedAsync += async (_, deliveryArgs) =>
                {
                    try
                    {
                        var json = Encoding.UTF8.GetString(deliveryArgs.Body.ToArray());
                        var completedEvent = JsonSerializer.Deserialize<BookingCompletedEvent>(json);
                        if (completedEvent is not null)
                        {
                            using var scope = scopeFactory.CreateScope();
                            var communitiesService = scope.ServiceProvider.GetRequiredService<CommunitiesService>();
                            await communitiesService.SaveCompletedBookingAsync(completedEvent, stoppingToken);
                        }

                        await channel.BasicAckAsync(deliveryArgs.DeliveryTag, multiple: false, stoppingToken);
                    }
                    catch (Exception ex)
                    {
                        logger.LogError(ex, "Ошибка обработки BookingCompletedEvent в Communities");
                        await channel.BasicNackAsync(deliveryArgs.DeliveryTag, multiple: false, requeue: true, stoppingToken);
                    }
                };

                await channel.BasicConsumeAsync(QueueName, autoAck: false, consumer: consumer, cancellationToken: stoppingToken);
                await Task.Delay(Timeout.Infinite, stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "RabbitMQ недоступен для Communities consumer, повтор через 5 секунд...");
                await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
            }
        }
    }
}
