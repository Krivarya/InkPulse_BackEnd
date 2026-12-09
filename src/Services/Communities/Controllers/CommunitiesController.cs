using System.Security.Claims;
using InkPulse.Communities.DTOs;
using InkPulse.Communities.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace InkPulse.Communities.Controllers;

[ApiController]
[Route("reviews")]
public class CommunitiesController(CommunitiesService service) : ControllerBase
{
    [HttpGet("master/{masterId:int}")]
    public async Task<ActionResult<IReadOnlyList<ReviewResponse>>> GetMasterReviews(int masterId)
    {
        return Ok(await service.GetMasterReviewsAsync(masterId));
    }

    [HttpGet("master/{masterId:int}/rating")]
    public async Task<ActionResult<MasterRatingResponse>> GetMasterRating(int masterId)
    {
        return Ok(await service.GetMasterRatingAsync(masterId));
    }

    [Authorize]
    [HttpPost]
    public async Task<ActionResult<ReviewResponse>> Create([FromBody] CreateReviewRequest request)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.CreateReviewAsync(userId, request);
        if (!result.Success)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return StatusCode(result.StatusCode, result.Data);
    }

    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<ReviewResponse>> Update(int id, [FromBody] UpdateReviewRequest request)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.UpdateReviewAsync(id, userId, request);
        if (!result.Success)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return Ok(result.Data);
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.DeleteReviewAsync(id, userId);
        if (!result.Success)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return NoContent();
    }

    private bool TryGetUserId(out int userId)
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(sub, out userId);
    }
}
