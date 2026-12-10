using System.Security.Claims;
using InkPulse.Chat.DTOs;
using InkPulse.Chat.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace InkPulse.Chat.Controllers;

[Authorize]
[ApiController]
[Route("chat")]
public class ChatController(ChatService service) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<ChatResponse>> CreateOrGet([FromBody] CreateChatRequest request)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.CreateOrGetAsync(userId, request.MasterId);
        if (!result.Ok)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return Ok(result.Data);
    }

    [HttpGet("my")]
    public async Task<ActionResult<IReadOnlyList<ChatResponse>>> GetMy()
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        return Ok(await service.GetMyChatsAsync(userId));
    }

    [HttpGet("{chatId:int}/messages")]
    public async Task<ActionResult<IReadOnlyList<MessageResponse>>> GetMessages(int chatId)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.GetMessagesAsync(chatId, userId);
        if (!result.Ok)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return Ok(result.Data);
    }

    [HttpPost("{chatId:int}/messages")]
    public async Task<ActionResult<MessageResponse>> SendMessage(int chatId, [FromBody] SendMessageRequest request)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.SendMessageAsync(chatId, userId, request.Text);
        if (!result.Ok)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return StatusCode(result.StatusCode, result.Data);
    }

    private bool TryGetUserId(out int userId)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(userIdClaim, out userId);
    }
}
