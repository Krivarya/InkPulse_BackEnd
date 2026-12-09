using InkPulse.Chat.Data;
using InkPulse.Chat.DTOs;
using InkPulse.Chat.Hubs;
using InkPulse.Chat.Models;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Chat.Services;

public record ServiceResult<T>(bool Success, int StatusCode, string? Error, T? Data);

public class ChatService(ChatDbContext db, IHubContext<ChatHub> hub)
{
    public static string GroupName(int chatId) => $"chat-{chatId}";

    public async Task<ServiceResult<ChatResponse>> CreateOrGetAsync(int clientId, int masterId)
    {
        if (clientId == masterId)
            return new ServiceResult<ChatResponse>(false, StatusCodes.Status400BadRequest, "Нельзя создать чат с самим собой", null);

        var chat = await db.Chats
            .Include(c => c.Messages.OrderByDescending(m => m.CreatedAt).Take(1))
            .FirstOrDefaultAsync(c => c.MasterId == masterId && c.ClientId == clientId);

        if (chat is null)
        {
            chat = new Models.Chat
            {
                MasterId = masterId,
                ClientId = clientId,
                CreatedAt = DateTime.UtcNow
            };
            db.Chats.Add(chat);
            await db.SaveChangesAsync();
        }

        return new ServiceResult<ChatResponse>(true, StatusCodes.Status200OK, null, ToChatDto(chat));
    }

    public async Task<IReadOnlyList<ChatResponse>> GetMyChatsAsync(int userId)
    {
        var chats = await db.Chats
            .AsNoTracking()
            .Include(c => c.Messages.OrderByDescending(m => m.CreatedAt).Take(1))
            .Where(c => c.MasterId == userId || c.ClientId == userId)
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();

        return chats.Select(ToChatDto).ToList();
    }

    public async Task<ServiceResult<IReadOnlyList<MessageResponse>>> GetMessagesAsync(int chatId, int userId)
    {
        var chat = await db.Chats.AsNoTracking().FirstOrDefaultAsync(c => c.Id == chatId);
        if (chat is null)
            return new ServiceResult<IReadOnlyList<MessageResponse>>(false, StatusCodes.Status404NotFound, "Чат не найден", null);

        if (chat.MasterId != userId && chat.ClientId != userId)
            return new ServiceResult<IReadOnlyList<MessageResponse>>(false, StatusCodes.Status403Forbidden, "Нет доступа к этому чату", null);

        var messages = await db.Messages
            .AsNoTracking()
            .Where(m => m.ChatId == chatId)
            .OrderBy(m => m.CreatedAt)
            .ToListAsync();

        return new ServiceResult<IReadOnlyList<MessageResponse>>(
            true,
            StatusCodes.Status200OK,
            null,
            messages.Select(ToMessageDto).ToList());
    }

    public async Task<ServiceResult<MessageResponse>> SendMessageAsync(int chatId, int senderId, string text)
    {
        var trimmed = text.Trim();
        if (string.IsNullOrEmpty(trimmed))
            return new ServiceResult<MessageResponse>(false, StatusCodes.Status400BadRequest, "Сообщение не может быть пустым", null);

        var chat = await db.Chats.FirstOrDefaultAsync(c => c.Id == chatId);
        if (chat is null)
            return new ServiceResult<MessageResponse>(false, StatusCodes.Status404NotFound, "Чат не найден", null);

        if (chat.MasterId != senderId && chat.ClientId != senderId)
            return new ServiceResult<MessageResponse>(false, StatusCodes.Status403Forbidden, "Нет доступа к этому чату", null);

        var message = new Message
        {
            ChatId = chatId,
            SenderId = senderId,
            Type = MessageType.Text,
            Text = trimmed,
            CreatedAt = DateTime.UtcNow
        };

        db.Messages.Add(message);
        await db.SaveChangesAsync();

        var dto = ToMessageDto(message);
        await hub.Clients.Group(GroupName(chatId)).SendAsync("NewMessage", dto);

        return new ServiceResult<MessageResponse>(true, StatusCodes.Status201Created, null, dto);
    }

    public async Task AddReviewAvailableMessageAsync(BookingCompletedEvent evt, CancellationToken ct)
    {
        var chatExists = await db.Chats.AnyAsync(c => c.Id == evt.ChatId, ct);
        if (!chatExists)
            return;

        var message = new Message
        {
            ChatId = evt.ChatId,
            SenderId = null,
            Type = MessageType.ReviewAvailable,
            Text = "Сеанс завершён. Теперь вы можете оставить отзыв!",
            BookingId = evt.BookingId,
            CreatedAt = DateTime.UtcNow
        };

        db.Messages.Add(message);
        await db.SaveChangesAsync(ct);

        await hub.Clients.Group(GroupName(evt.ChatId)).SendAsync("NewMessage", ToMessageDto(message), ct);
    }

    public async Task AddBookingCanceledMessageAsync(BookingCanceledEvent evt, CancellationToken ct)
    {
        var chatExists = await db.Chats.AnyAsync(c => c.Id == evt.ChatId, ct);
        if (!chatExists)
            return;

        var actor = evt.CanceledByMaster ? "мастером" : "клиентом";
        var atFormatted = evt.At.ToLocalTime().ToString("dd.MM.yyyy HH:mm");

        var message = new Message
        {
            ChatId = evt.ChatId,
            SenderId = null,
            Type = MessageType.Text,
            Text = $"Запись на {atFormatted} отменена {actor}.",
            BookingId = evt.BookingId,
            CreatedAt = DateTime.UtcNow
        };

        db.Messages.Add(message);
        await db.SaveChangesAsync(ct);

        await hub.Clients.Group(GroupName(evt.ChatId)).SendAsync("NewMessage", ToMessageDto(message), ct);
    }

    private static ChatResponse ToChatDto(Models.Chat c)
    {
        var last = c.Messages.FirstOrDefault();
        return new ChatResponse(c.Id, c.MasterId, c.ClientId, last is null ? null : ToMessageDto(last), c.CreatedAt);
    }

    private static MessageResponse ToMessageDto(Message m) =>
        new(m.Id, m.ChatId, m.SenderId, m.Type, m.Text, m.BookingId, m.CreatedAt);
}
