using System.Security.Claims;
using InkPulse.Chat.Data;
using InkPulse.Chat.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Chat.Hubs;

public class ChatHub(ChatDbContext db, ChatService chatService) : Hub
{
    [Authorize]
    public async Task JoinChat(int chatId)
    {
        var userId = GetUserId();
        if (userId is null)
            throw new HubException("Некорректный токен");

        var hasAccess = await db.Chats.AnyAsync(chatRecord =>
            chatRecord.Id == chatId && (chatRecord.MasterId == userId.Value || chatRecord.ClientId == userId.Value));

        if (!hasAccess)
            throw new HubException("Нет доступа к этому чату");

        await Groups.AddToGroupAsync(Context.ConnectionId, ChatService.GroupName(chatId));
    }

    [Authorize]
    public async Task SendMessage(int chatId, string text)
    {
        var userId = GetUserId();
        if (userId is null)
            throw new HubException("Некорректный токен");

        var result = await chatService.SendMessageAsync(chatId, userId.Value, text);
        if (!result.Ok)
            throw new HubException(result.Error ?? "Ошибка отправки сообщения");
    }

    private int? GetUserId()
    {
        var userIdClaim = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(userIdClaim, out var userId) ? userId : null;
    }
}
