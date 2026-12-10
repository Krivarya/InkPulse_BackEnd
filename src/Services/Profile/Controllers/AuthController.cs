using System.Security.Claims;
using InkPulse.Profile.DTOs;
using InkPulse.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace InkPulse.Controllers;

[ApiController]
[Route("auth")]
public class AuthController(AuthService service) : ControllerBase
{
    private const string RefreshCookieName = "refreshToken";

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register([FromBody] RegisterRequest request)
    {
        var result = await service.RegisterAsync(request);
        if (!result.Ok)
            return StatusCode(result.StatusCode, new { message = result.Error });

        SetRefreshCookie(result.Data!.RefreshToken);
        return Ok(result.Data);
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login([FromBody] LoginRequest request)
    {
        var result = await service.LoginAsync(request);
        if (!result.Ok)
            return StatusCode(result.StatusCode, new { message = result.Error });

        SetRefreshCookie(result.Data!.RefreshToken);
        return Ok(result.Data);
    }

    [HttpPost("refresh")]
    public async Task<ActionResult<AuthResponse>> Refresh([FromBody] RefreshRequest? request)
    {
        var token = Request.Cookies[RefreshCookieName];
        if (string.IsNullOrWhiteSpace(token))
            token = request?.RefreshToken;

        if (string.IsNullOrWhiteSpace(token))
            return Unauthorized(new { message = "Refresh token отсутствует" });

        var result = await service.RefreshAsync(new RefreshRequest(token));
        if (!result.Ok)
        {
            DeleteRefreshCookie();
            return StatusCode(result.StatusCode, new { message = result.Error });
        }

        SetRefreshCookie(result.Data!.RefreshToken);
        return Ok(result.Data);
    }

    [HttpPost("logout")]
    public IActionResult Logout()
    {
        DeleteRefreshCookie();
        return NoContent();
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me()
    {
        var userId = GetUserId();
        if (userId is null)
            return Unauthorized(new { message = "Некорректный токен" });

        var user = await service.GetByIdAsync(userId.Value);
        if (user is null)
            return Unauthorized(new { message = "Пользователь не найден" });

        return Ok(user);
    }

    private int? GetUserId()
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(userIdClaim, out var userId) ? userId : null;
    }

    private void SetRefreshCookie(string refreshToken)
    {
        Response.Cookies.Append(RefreshCookieName, refreshToken, new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Lax,
            Secure = Request.IsHttps,
            Expires = DateTimeOffset.UtcNow.AddDays(7),
            Path = "/"
        });
    }

    private void DeleteRefreshCookie()
    {
        Response.Cookies.Delete(RefreshCookieName, new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Lax,
            Secure = Request.IsHttps,
            Path = "/"
        });
    }
}
