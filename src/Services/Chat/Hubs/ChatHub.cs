using System.Security.Claims;
using InkPulse.Chat.Data;
using InkPulse.Chat.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Chat.Hubs;

[Authorize]
public class ChatHub(ChatDbContext db, ChatService chatService) : Hub
{
    public async Task JoinChat(int chatId)
    {
        if (!TryGetUserId(out var userId))
            throw new HubException("Некорректный токен");

        var hasAccess = await db.Chats.AnyAsync(chatRecord =>
            chatRecord.Id == chatId && (chatRecord.MasterId == userId || chatRecord.ClientId == userId));

        if (!hasAccess)
            throw new HubException("Нет доступа к этому чату");

        await Groups.AddToGroupAsync(Context.ConnectionId, ChatService.GroupName(chatId));
    }

    public async Task SendMessage(int chatId, string text)
    {
        if (!TryGetUserId(out var userId))
            throw new HubException("Некорректный токен");

        var result = await chatService.SendMessageAsync(chatId, userId, text);
        if (!result.Ok)
            throw new HubException(result.Error ?? "Ошибка отправки сообщения");
    }

    private bool TryGetUserId(out int userId)
    {
        var userIdClaim = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(userIdClaim, out userId);
    }
}
