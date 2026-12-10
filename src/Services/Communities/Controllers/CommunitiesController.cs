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
        if (!result.Ok)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return StatusCode(result.StatusCode, result.Data);
    }

    [Authorize]
    [HttpPut("{reviewId:int}")]
    public async Task<ActionResult<ReviewResponse>> Update(int reviewId, [FromBody] UpdateReviewRequest request)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.UpdateReviewAsync(reviewId, userId, request);
        if (!result.Ok)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return Ok(result.Data);
    }

    [Authorize]
    [HttpDelete("{reviewId:int}")]
    public async Task<IActionResult> Delete(int reviewId)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.DeleteReviewAsync(reviewId, userId);
        if (!result.Ok)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return NoContent();
    }

    private bool TryGetUserId(out int userId)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(userIdClaim, out userId);
    }
}
