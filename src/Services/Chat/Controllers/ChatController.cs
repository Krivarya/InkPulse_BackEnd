using System.Security.Claims;
using InkPulse.Chat.DTOs;
using InkPulse.Chat.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace InkPulse.Chat.Controllers;

[ApiController]
[Route("chat")]
public class ChatController(ChatService service) : ControllerBase
{
    [Authorize]
    [HttpPost]
    public async Task<ActionResult<ChatResponse>> CreateOrGet([FromBody] CreateChatRequest request)
    {
        var userId = GetUserId();
        if (userId is null)
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.CreateOrGetAsync(userId.Value, request.MasterId);
        if (!result.Ok)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return Ok(result.Data);
    }

    [Authorize]
    [HttpGet("my")]
    public async Task<ActionResult<IReadOnlyList<ChatResponse>>> GetMy()
    {
        var userId = GetUserId();
        if (userId is null)
            return Unauthorized(new { message = "Некорректный токен" });

        return Ok(await service.GetMyChatsAsync(userId.Value));
    }

    [Authorize]
    [HttpGet("{chatId:int}/messages")]
    public async Task<ActionResult<IReadOnlyList<MessageResponse>>> GetMessages(int chatId)
    {
        var userId = GetUserId();
        if (userId is null)
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.GetMessagesAsync(chatId, userId.Value);
        if (!result.Ok)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return Ok(result.Data);
    }

    [Authorize]
    [HttpPost("{chatId:int}/messages")]
    public async Task<ActionResult<MessageResponse>> SendMessage(int chatId, [FromBody] SendMessageRequest request)
    {
        var userId = GetUserId();
        if (userId is null)
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.SendMessageAsync(chatId, userId.Value, request.Text);
        if (!result.Ok)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return StatusCode(result.StatusCode, result.Data);
    }

    private int? GetUserId()
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(userIdClaim, out var userId) ? userId : null;
    }
}
