using InkPulse.Profile.Data;
using InkPulse.Profile.DTOs;
using InkPulse.Profile.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Services;

public record AuthResult(bool Ok, int StatusCode, string? Error, AuthResponse? Data);

public class AuthService(ProfileDbContext db, JwtService jwt)
{
    private readonly PasswordHasher<User> _passwordHasher = new();

    public async Task<AuthResult> RegisterAsync(RegisterRequest request)
    {
        if (!Enum.IsDefined(request.AccountType))
            return new AuthResult(false, StatusCodes.Status400BadRequest, "Некорректный тип аккаунта", null);

        var email = request.Email.Trim().ToLowerInvariant();
        var name = request.Name.Trim();

        var emailTaken = await db.Users.AnyAsync(userRecord => userRecord.Email == email);
        if (emailTaken)
            return new AuthResult(false, StatusCodes.Status409Conflict, "Пользователь с таким email уже существует", null);

        var nameTaken = await db.Users.AnyAsync(userRecord => userRecord.Name == name);
        if (nameTaken)
            return new AuthResult(false, StatusCodes.Status409Conflict, "Пользователь с таким именем уже существует", null);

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
        return new AuthResult(true, StatusCodes.Status200OK, null, new AuthResponse(accessToken, user.RefreshToken!, ToUserDto(user)));
    }

    public async Task<AuthResult> LoginAsync(LoginRequest request)
    {
        var login = request.Email.Trim();
        var loginLower = login.ToLowerInvariant();

        var user = await db.Users.FirstOrDefaultAsync(userRecord => userRecord.Email == loginLower || userRecord.Name == login);
        if (user is null)
            return new AuthResult(false, StatusCodes.Status401Unauthorized, "Неверный логин или пароль", null);

        var verificationResult = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
        if (verificationResult == PasswordVerificationResult.Failed)
            return new AuthResult(false, StatusCodes.Status401Unauthorized, "Неверный логин или пароль", null);

        user.RefreshToken = jwt.GenerateRefreshToken();
        user.RefreshTokenExpiresAt = DateTime.UtcNow.AddDays(7);
        await db.SaveChangesAsync();

        var accessToken = jwt.GenerateAccessToken(user);
        return new AuthResult(true, StatusCodes.Status200OK, null, new AuthResponse(accessToken, user.RefreshToken, ToUserDto(user)));
    }

    public async Task<AuthResult> RefreshAsync(RefreshRequest request)
    {
        var user = await db.Users.FirstOrDefaultAsync(userRecord =>
            userRecord.RefreshToken == request.RefreshToken &&
            userRecord.RefreshTokenExpiresAt > DateTime.UtcNow);

        if (user is null)
            return new AuthResult(false, StatusCodes.Status401Unauthorized, "Недействительный или истёкший refresh token", null);

        user.RefreshToken = jwt.GenerateRefreshToken();
        user.RefreshTokenExpiresAt = DateTime.UtcNow.AddDays(7);
        await db.SaveChangesAsync();

        var accessToken = jwt.GenerateAccessToken(user);
        return new AuthResult(true, StatusCodes.Status200OK, null, new AuthResponse(accessToken, user.RefreshToken, ToUserDto(user)));
    }

    public async Task<UserDto?> GetByIdAsync(int userId)
    {
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(userRecord => userRecord.Id == userId);
        return user is null ? null : ToUserDto(user);
    }

    private static UserDto ToUserDto(User userRecord) =>
        new(userRecord.Id, userRecord.Name, userRecord.Email, userRecord.AccountType, userRecord.CreatedAt);
}
