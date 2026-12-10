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
        var masterId = userId;
        var result = await service.CreateAsync(masterId, request);
        if (!result.Ok)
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
    [HttpPost("{bookingId:int}/complete")]
    public async Task<ActionResult<BookingResponse>> Complete(int bookingId, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.CompleteAsync(bookingId, userId, cancellationToken);
        if (!result.Ok)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return Ok(result.Data);
    }

    [Authorize]
    [HttpPost("{bookingId:int}/cancel")]
    public async Task<ActionResult<BookingResponse>> Cancel(int bookingId, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.CancelAsync(bookingId, userId, cancellationToken);
        if (!result.Ok)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return Ok(result.Data);
    }

    private bool TryGetUserId(out int userId)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(userIdClaim, out userId);
    }
}
