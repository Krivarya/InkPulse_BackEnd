using InkPulse.Profile.Data;
using InkPulse.Profile.DTOs;
using InkPulse.Profile.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Services;

public record AuthResult(bool Success, int StatusCode, string? Error, AuthResponse? Data);

public class AuthService(ProfileDbContext db, JwtService jwt)
{
    private readonly PasswordHasher<User> _passwordHasher = new();

    public async Task<AuthResult> RegisterAsync(RegisterRequest request)
    {
        if (!Enum.IsDefined(request.AccountType))
            return new AuthResult(false, StatusCodes.Status400BadRequest, "Некорректный тип аккаунта", null);

        var email = request.Email.Trim().ToLowerInvariant();
        var name = request.Name.Trim();

        if (await db.Users.AnyAsync(u => u.Email == email))
            return new AuthResult(false, StatusCodes.Status409Conflict, "Пользователь с таким email уже существует", null);

        var user = new User
        {
            Name = name,
            Email = email,
            AccountType = request.AccountType,
            CreatedAt = DateTime.UtcNow,
            RefreshToken = jwt.GenerateRefreshToken(),
            RefreshTokenExpiresAt = DateTime.UtcNow.AddDays(7)
        };
        user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);

        var profile = new UserProfile
        {
            User = user,
            UpdatedAt = DateTime.UtcNow
        };

        db.Users.Add(user);
        db.Profiles.Add(profile);
        await db.SaveChangesAsync();

        var accessToken = jwt.GenerateAccessToken(user);
        return new AuthResult(true, StatusCodes.Status200OK, null, new AuthResponse(accessToken, user.RefreshToken!, ToDto(user)));
    }

    public async Task<AuthResult> LoginAsync(LoginRequest request)
    {
        var login = request.Email.Trim();
        var loginLower = login.ToLowerInvariant();

        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == loginLower);
        if (user is null)
            return new AuthResult(false, StatusCodes.Status401Unauthorized, "Неверный логин или пароль", null);

        var verification = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
        if (verification == PasswordVerificationResult.Failed)
            return new AuthResult(false, StatusCodes.Status401Unauthorized, "Неверный логин или пароль", null);

        user.RefreshToken = jwt.GenerateRefreshToken();
        user.RefreshTokenExpiresAt = DateTime.UtcNow.AddDays(7);
        await db.SaveChangesAsync();

        var accessToken = jwt.GenerateAccessToken(user);
        return new AuthResult(true, StatusCodes.Status200OK, null, new AuthResponse(accessToken, user.RefreshToken, ToDto(user)));
    }

    public async Task<AuthResult> RefreshAsync(RefreshRequest request)
    {
        var user = await db.Users.FirstOrDefaultAsync(u =>
            u.RefreshToken == request.RefreshToken &&
            u.RefreshTokenExpiresAt > DateTime.UtcNow);

        if (user is null)
            return new AuthResult(false, StatusCodes.Status401Unauthorized, "Недействительный или истёкший refresh token", null);

        user.RefreshToken = jwt.GenerateRefreshToken();
        user.RefreshTokenExpiresAt = DateTime.UtcNow.AddDays(7);
        await db.SaveChangesAsync();

        var accessToken = jwt.GenerateAccessToken(user);
        return new AuthResult(true, StatusCodes.Status200OK, null, new AuthResponse(accessToken, user.RefreshToken, ToDto(user)));
    }

    public async Task<UserDto?> GetByIdAsync(int userId)
    {
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId);
        return user is null ? null : ToDto(user);
    }

    private static UserDto ToDto(User user) =>
        new(user.Id, user.Name, user.Email, user.AccountType, user.CreatedAt);
}
