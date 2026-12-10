using InkPulse.Chat.Data;
using InkPulse.Chat.DTOs;
using InkPulse.Chat.Hubs;
using InkPulse.Chat.Models;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Chat.Services;

public record ChatResult<T>(bool Ok, int StatusCode, string? Error, T? Data);

public class ChatService(ChatDbContext db, IHubContext<ChatHub> hub)
{
    public static string GroupName(int chatId) => $"chat-{chatId}";

    public async Task<ChatResult<ChatResponse>> CreateOrGetAsync(int clientId, int masterId)
    {
        if (clientId == masterId)
            return new ChatResult<ChatResponse>(false, StatusCodes.Status400BadRequest, "Нельзя создать чат с самим собой", null);

        var chat = await db.Chats
            .Include(chatRecord => chatRecord.Messages.OrderByDescending(messageRecord => messageRecord.CreatedAt).Take(1))
            .FirstOrDefaultAsync(chatRecord => chatRecord.MasterId == masterId && chatRecord.ClientId == clientId);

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

        return new ChatResult<ChatResponse>(true, StatusCodes.Status200OK, null, ToChatResponse(chat));
    }

    public async Task<IReadOnlyList<ChatResponse>> GetMyChatsAsync(int userId)
    {
        var chats = await db.Chats
            .AsNoTracking()
            .Include(chatRecord => chatRecord.Messages.OrderByDescending(messageRecord => messageRecord.CreatedAt).Take(1))
            .Where(chatRecord => chatRecord.MasterId == userId || chatRecord.ClientId == userId)
            .OrderByDescending(chatRecord => chatRecord.CreatedAt)
            .ToListAsync();

        return chats.Select(ToChatResponse).ToList();
    }

    public async Task<ChatResult<IReadOnlyList<MessageResponse>>> GetMessagesAsync(int chatId, int userId)
    {
        var chat = await db.Chats.AsNoTracking().FirstOrDefaultAsync(chatRecord => chatRecord.Id == chatId);
        if (chat is null)
            return new ChatResult<IReadOnlyList<MessageResponse>>(false, StatusCodes.Status404NotFound, "Чат не найден", null);

        if (chat.MasterId != userId && chat.ClientId != userId)
            return new ChatResult<IReadOnlyList<MessageResponse>>(false, StatusCodes.Status403Forbidden, "Нет доступа к этому чату", null);

        var messages = await db.Messages
            .AsNoTracking()
            .Where(messageRecord => messageRecord.ChatId == chatId)
            .OrderBy(messageRecord => messageRecord.CreatedAt)
            .ToListAsync();

        return new ChatResult<IReadOnlyList<MessageResponse>>(
            true,
            StatusCodes.Status200OK,
            null,
            messages.Select(ToMessageResponse).ToList());
    }

    public async Task<ChatResult<MessageResponse>> SendMessageAsync(int chatId, int senderId, string text)
    {
        var trimmedText = text.Trim();
        if (string.IsNullOrEmpty(trimmedText))
            return new ChatResult<MessageResponse>(false, StatusCodes.Status400BadRequest, "Сообщение не может быть пустым", null);

        var chat = await db.Chats.FirstOrDefaultAsync(chatRecord => chatRecord.Id == chatId);
        if (chat is null)
            return new ChatResult<MessageResponse>(false, StatusCodes.Status404NotFound, "Чат не найден", null);

        if (chat.MasterId != senderId && chat.ClientId != senderId)
            return new ChatResult<MessageResponse>(false, StatusCodes.Status403Forbidden, "Нет доступа к этому чату", null);

        var message = new Message
        {
            ChatId = chatId,
            SenderId = senderId,
            Type = MessageType.Text,
            Text = trimmedText,
            CreatedAt = DateTime.UtcNow
        };

        db.Messages.Add(message);
        await db.SaveChangesAsync();

        var messageResponse = ToMessageResponse(message);
        await hub.Clients.Group(GroupName(chatId)).SendAsync("NewMessage", messageResponse);

        return new ChatResult<MessageResponse>(true, StatusCodes.Status201Created, null, messageResponse);
    }

    public async Task AddReviewAvailableMessageAsync(BookingCompletedEvent completedEvent, CancellationToken cancellationToken)
    {
        var chatExists = await db.Chats.AnyAsync(chatRecord => chatRecord.Id == completedEvent.ChatId, cancellationToken);
        if (!chatExists)
            return;

        var message = new Message
        {
            ChatId = completedEvent.ChatId,
            SenderId = null,
            Type = MessageType.ReviewAvailable,
            Text = "Сеанс завершён. Теперь вы можете оставить отзыв!",
            BookingId = completedEvent.BookingId,
            CreatedAt = DateTime.UtcNow
        };

        db.Messages.Add(message);
        await db.SaveChangesAsync(cancellationToken);

        await hub.Clients.Group(GroupName(completedEvent.ChatId)).SendAsync("NewMessage", ToMessageResponse(message), cancellationToken);
    }

    public async Task AddBookingCanceledMessageAsync(BookingCanceledEvent canceledEvent, CancellationToken cancellationToken)
    {
        var chatExists = await db.Chats.AnyAsync(chatRecord => chatRecord.Id == canceledEvent.ChatId, cancellationToken);
        if (!chatExists)
            return;

        var canceledByText = canceledEvent.CanceledByMaster ? "мастером" : "клиентом";
        var formattedDate = canceledEvent.BookingDate.ToLocalTime().ToString("dd.MM.yyyy HH:mm");

        var message = new Message
        {
            ChatId = canceledEvent.ChatId,
            SenderId = null,
            Type = MessageType.Text,
            Text = $"Запись на {formattedDate} отменена {canceledByText}.",
            BookingId = canceledEvent.BookingId,
            CreatedAt = DateTime.UtcNow
        };

        db.Messages.Add(message);
        await db.SaveChangesAsync(cancellationToken);

        await hub.Clients.Group(GroupName(canceledEvent.ChatId)).SendAsync("NewMessage", ToMessageResponse(message), cancellationToken);
    }

    private static ChatResponse ToChatResponse(Models.Chat chatRecord)
    {
        var lastMessage = chatRecord.Messages.FirstOrDefault();
        return new ChatResponse(
            chatRecord.Id,
            chatRecord.MasterId,
            chatRecord.ClientId,
            lastMessage is null ? null : ToMessageResponse(lastMessage),
            chatRecord.CreatedAt);
    }

    private static MessageResponse ToMessageResponse(Message messageRecord) =>
        new(
            messageRecord.Id,
            messageRecord.ChatId,
            messageRecord.SenderId,
            messageRecord.Type,
            messageRecord.Text,
            messageRecord.BookingId,
            messageRecord.CreatedAt);
}
