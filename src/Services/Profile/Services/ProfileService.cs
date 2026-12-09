using InkPulse.Profile.Data;
using InkPulse.Profile.DTOs;
using InkPulse.Profile.Models;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Services;

public record ServiceResult<T>(bool Success, int StatusCode, string? Error, T? Data);

public class ProfileService(ProfileDbContext db, SiloStorageService silo)
{
    private const long MaxAvatarBytes = 5 * 1024 * 1024;
    private const long MaxWorkBytes = 10 * 1024 * 1024;

    public async Task<PagedResponse<MasterCardResponse>> GetMastersAsync(
        AccountType? accountType,
        int page,
        int pageSize)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var query = db.Users
            .AsNoTracking()
            .Include(u => u.Profile)
            .Where(u => accountType.HasValue
                ? u.AccountType == accountType.Value
                : u.AccountType == AccountType.TattooMaster || u.AccountType == AccountType.Designer);

        var total = await query.CountAsync();

        var users = await query
            .OrderBy(u => u.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new
            {
                u.Id,
                u.Name,
                u.AccountType,
                AvatarKey = u.Profile != null ? u.Profile.AvatarKey : null
            })
            .ToListAsync();

        var items = users
            .Select(u => new MasterCardResponse(u.Id, u.Name, u.AccountType, silo.GetPublicUrl(u.AvatarKey)))
            .ToList();

        return new PagedResponse<MasterCardResponse>(items, page, pageSize, total);
    }

    public async Task<MasterProfileResponse?> GetProfileAsync(int userId)
    {
        var user = await db.Users
            .AsNoTracking()
            .Include(u => u.Profile)
            .ThenInclude(p => p!.Works)
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user is null)
            return null;

        return MapProfile(user);
    }

    public async Task<ServiceResult<MasterProfileResponse>> UpdateMyProfileAsync(
        int userId,
        UpdateProfileRequest request)
    {
        var user = await db.Users
            .Include(u => u.Profile)
            .ThenInclude(p => p!.Works)
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user is null)
            return new ServiceResult<MasterProfileResponse>(false, StatusCodes.Status404NotFound, "Пользователь не найден", null);

        if (!string.IsNullOrWhiteSpace(request.Name))
        {
            var newName = request.Name.Trim();
            if (!string.Equals(user.Name, newName, StringComparison.Ordinal))
            {
                var nameTaken = await db.Users.AnyAsync(u => u.Name == newName && u.Id != userId);
                if (nameTaken)
                    return new ServiceResult<MasterProfileResponse>(false, StatusCodes.Status409Conflict, "Это имя уже занято", null);

                user.Name = newName;
            }
        }

        if (user.Profile is null)
        {
            user.Profile = new UserProfile { UserId = user.Id };
            db.Profiles.Add(user.Profile);
        }

        if (request.Description is not null)
            user.Profile.Description = request.Description.Trim();

        if (request.Contacts is not null)
            user.Profile.Contacts = request.Contacts.Trim();

        user.Profile.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();

        return new ServiceResult<MasterProfileResponse>(true, StatusCodes.Status200OK, null, MapProfile(user));
    }

    public async Task<ServiceResult<string>> UploadAvatarAsync(
        int userId,
        IFormFile file,
        CancellationToken ct)
    {
        if (file.Length == 0 || file.Length > MaxAvatarBytes)
            return new ServiceResult<string>(false, StatusCodes.Status400BadRequest, "Размер файла должен быть от 1 байта до 5 МБ", null);

        if (!SiloStorageService.IsAllowedImage(file.ContentType))
            return new ServiceResult<string>(false, StatusCodes.Status400BadRequest, "Допустимы только изображения (jpeg, png, webp, gif)", null);

        var user = await db.Users
            .Include(u => u.Profile)
            .FirstOrDefaultAsync(u => u.Id == userId, ct);

        if (user is null)
            return new ServiceResult<string>(false, StatusCodes.Status404NotFound, "Пользователь не найден", null);

        if (user.Profile is null)
        {
            user.Profile = new UserProfile { UserId = user.Id };
            db.Profiles.Add(user.Profile);
        }

        var oldKey = user.Profile.AvatarKey;

        await using var stream = file.OpenReadStream();
        var newKey = await silo.UploadAsync(stream, file.ContentType, $"avatars/{userId}", file.FileName, ct);

        user.Profile.AvatarKey = newKey;
        user.Profile.AvatarMimeType = file.ContentType;
        user.Profile.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);

        await silo.DeleteAsync(oldKey, ct);

        return new ServiceResult<string>(true, StatusCodes.Status200OK, null, silo.GetPublicUrl(newKey)!);
    }

    public async Task<ServiceResult<PortfolioWorkResponse>> AddPortfolioWorkAsync(
        int userId,
        IFormFile file,
        int sortOrder,
        CancellationToken ct)
    {
        if (file.Length == 0 || file.Length > MaxWorkBytes)
            return new ServiceResult<PortfolioWorkResponse>(false, StatusCodes.Status400BadRequest, "Размер файла должен быть от 1 байта до 10 МБ", null);

        if (!SiloStorageService.IsAllowedImage(file.ContentType))
            return new ServiceResult<PortfolioWorkResponse>(false, StatusCodes.Status400BadRequest, "Допустимы только изображения (jpeg, png, webp, gif)", null);

        var profile = await db.Profiles.FirstOrDefaultAsync(p => p.UserId == userId, ct);
        if (profile is null)
        {
            profile = new UserProfile { UserId = userId };
            db.Profiles.Add(profile);
            await db.SaveChangesAsync(ct);
        }

        await using var stream = file.OpenReadStream();
        var key = await silo.UploadAsync(stream, file.ContentType, $"portfolio/{userId}", file.FileName, ct);

        var work = new PortfolioWork
        {
            UserProfileId = profile.Id,
            ImageKey = key,
            MimeType = file.ContentType,
            SortOrder = sortOrder,
            CreatedAt = DateTime.UtcNow
        };

        db.PortfolioWorks.Add(work);
        profile.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);

        var dto = new PortfolioWorkResponse(work.Id, silo.GetPublicUrl(work.ImageKey)!, work.SortOrder, work.CreatedAt);
        return new ServiceResult<PortfolioWorkResponse>(true, StatusCodes.Status201Created, null, dto);
    }

    public async Task<ServiceResult<bool>> DeletePortfolioWorkAsync(
        int userId,
        int workId,
        CancellationToken ct)
    {
        var work = await db.PortfolioWorks
            .Include(w => w.UserProfile)
            .FirstOrDefaultAsync(w => w.Id == workId && w.UserProfile.UserId == userId, ct);

        if (work is null)
            return new ServiceResult<bool>(false, StatusCodes.Status404NotFound, "Работа не найдена", false);

        db.PortfolioWorks.Remove(work);
        work.UserProfile.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);

        await silo.DeleteAsync(work.ImageKey, ct);
        return new ServiceResult<bool>(true, StatusCodes.Status204NoContent, null, true);
    }

    private MasterProfileResponse MapProfile(User user)
    {
        var profile = user.Profile;
        var works = profile?.Works
            .OrderBy(w => w.SortOrder)
            .ThenBy(w => w.Id)
            .Select(w => new PortfolioWorkResponse(w.Id, silo.GetPublicUrl(w.ImageKey)!, w.SortOrder, w.CreatedAt))
            .ToList() ?? [];

        return new MasterProfileResponse(
            user.Id,
            user.Name,
            user.AccountType,
            silo.GetPublicUrl(profile?.AvatarKey),
            profile?.Description ?? string.Empty,
            profile?.Contacts ?? string.Empty,
            profile?.UpdatedAt ?? user.CreatedAt,
            works
        );
    }
}
