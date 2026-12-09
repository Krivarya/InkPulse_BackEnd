using System.Security.Claims;
using InkPulse.Booking.DTOs;
using InkPulse.Booking.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace InkPulse.Booking.Controllers;

[ApiController]
[Route("booking")]
public class BookingController(BookingService service) : ControllerBase
{
    [Authorize]
    [HttpPost]
    public async Task<ActionResult<BookingResponse>> Create([FromBody] CreateBookingRequest request)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var role = User.FindFirstValue(ClaimTypes.Role);
        if (role == "User")
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Создавать запись может только мастер или дизайнер" });

        var result = await service.CreateAsync(userId, request);
        if (!result.Success)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return StatusCode(result.StatusCode, result.Data);
    }

    [Authorize]
    [HttpGet("my")]
    public async Task<ActionResult<IReadOnlyList<BookingResponse>>> GetMy()
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        return Ok(await service.GetMyAsync(userId));
    }

    [HttpGet("master/{masterId:int}/busy")]
    public async Task<ActionResult<IReadOnlyList<BusySlotResponse>>> GetBusySlots(int masterId)
    {
        return Ok(await service.GetBusySlotsAsync(masterId));
    }

    [Authorize]
    [HttpPost("{id:int}/complete")]
    public async Task<ActionResult<BookingResponse>> Complete(int id, CancellationToken ct)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.CompleteAsync(id, userId, ct);
        if (!result.Success)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return Ok(result.Data);
    }

    [Authorize]
    [HttpPost("{id:int}/cancel")]
    public async Task<ActionResult<BookingResponse>> Cancel(int id, CancellationToken ct)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.CancelAsync(id, userId, ct);
        if (!result.Success)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return Ok(result.Data);
    }

    private bool TryGetUserId(out int userId)
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(sub, out userId);
    }
}
