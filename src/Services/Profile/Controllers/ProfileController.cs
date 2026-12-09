using System.Security.Claims;
using InkPulse.Profile.DTOs;
using InkPulse.Profile.Models;
using InkPulse.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace InkPulse.Controllers;

[ApiController]
[Route("profiles")]
public class ProfileController(ProfileService service) : ControllerBase
{
    [HttpGet("masters")]
    public async Task<ActionResult<PagedResponse<MasterCardResponse>>> GetMasters(
        [FromQuery] AccountType? accountType = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        return Ok(await service.GetMastersAsync(accountType, page, pageSize));
    }

    [HttpGet("{userId:int}")]
    public async Task<ActionResult<MasterProfileResponse>> GetProfile(int userId)
    {
        var profile = await service.GetProfileAsync(userId);
        if (profile is null)
            return NotFound(new { message = "Профиль не найден" });

        return Ok(profile);
    }

    [Authorize]
    [HttpPut("me")]
    public async Task<ActionResult<MasterProfileResponse>> UpdateMyProfile([FromBody] UpdateProfileRequest request)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.UpdateMyProfileAsync(userId, request);
        if (!result.Success)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return Ok(result.Data);
    }

    [Authorize]
    [HttpPut("me/avatar")]
    public async Task<IActionResult> UploadAvatar(IFormFile file, CancellationToken ct)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.UploadAvatarAsync(userId, file, ct);
        if (!result.Success)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return Ok(new { avatarUrl = result.Data });
    }

    [Authorize]
    [HttpPost("me/images")]
    public async Task<ActionResult<PortfolioWorkResponse>> AddPortfolioWork(
        IFormFile file,
        [FromQuery] int sortOrder = 0,
        CancellationToken ct = default)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.AddPortfolioWorkAsync(userId, file, sortOrder, ct);
        if (!result.Success)
            return StatusCode(result.StatusCode, new { message = result.Error });

        return StatusCode(result.StatusCode, result.Data);
    }

    [Authorize]
    [HttpDelete("me/images/{imageId:int}")]
    public async Task<IActionResult> DeletePortfolioWork(int imageId, CancellationToken ct)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Некорректный токен" });

        var result = await service.DeletePortfolioWorkAsync(userId, imageId, ct);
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
