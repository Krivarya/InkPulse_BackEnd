using InkPulse.Profile.Data;
using InkPulse.Profile.DTOs;
using InkPulse.Profile.Models;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Services;

public record ProfileResult<T>(bool Ok, int StatusCode, string? Error, T? Data);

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
            .Include(userRecord => userRecord.Profile)
            .Where(userRecord => accountType.HasValue
                ? userRecord.AccountType == accountType.Value
                : userRecord.AccountType == AccountType.TattooMaster || userRecord.AccountType == AccountType.Designer);

        var total = await query.CountAsync();

        var users = await query
            .OrderBy(userRecord => userRecord.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(userRecord => new
            {
                userRecord.Id,
                userRecord.Name,
                userRecord.AccountType,
                AvatarKey = userRecord.Profile != null ? userRecord.Profile.AvatarKey : null
            })
            .ToListAsync();

        var items = users
            .Select(userRecord => new MasterCardResponse(
                userRecord.Id,
                userRecord.Name,
                userRecord.AccountType,
                silo.GetPublicUrl(userRecord.AvatarKey)))
            .ToList();

        return new PagedResponse<MasterCardResponse>(items, page, pageSize, total);
    }

    public async Task<MasterProfileResponse?> GetProfileAsync(int userId)
    {
        var user = await db.Users
            .AsNoTracking()
            .Include(userRecord => userRecord.Profile)
            .ThenInclude(profileRecord => profileRecord!.Works)
            .FirstOrDefaultAsync(userRecord => userRecord.Id == userId);

        if (user is null)
            return null;

        return ToProfileResponse(user);
    }

    public async Task<ProfileResult<MasterProfileResponse>> UpdateMyProfileAsync(
        int userId,
        UpdateProfileRequest request)
    {
        var user = await db.Users
            .Include(userRecord => userRecord.Profile)
            .ThenInclude(profileRecord => profileRecord!.Works)
            .FirstOrDefaultAsync(userRecord => userRecord.Id == userId);

        if (user is null)
            return new ProfileResult<MasterProfileResponse>(false, StatusCodes.Status404NotFound, "Пользователь не найден", null);

        if (!string.IsNullOrWhiteSpace(request.Name))
        {
            var newName = request.Name.Trim();
            if (!string.Equals(user.Name, newName, StringComparison.Ordinal))
            {
                var isNameTaken = await db.Users.AnyAsync(userRecord => userRecord.Name == newName && userRecord.Id != userId);
                if (isNameTaken)
                    return new ProfileResult<MasterProfileResponse>(false, StatusCodes.Status409Conflict, "Это имя уже занято", null);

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

        return new ProfileResult<MasterProfileResponse>(true, StatusCodes.Status200OK, null, ToProfileResponse(user));
    }

    public async Task<ProfileResult<string>> UploadAvatarAsync(
        int userId,
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (file.Length == 0 || file.Length > MaxAvatarBytes)
            return new ProfileResult<string>(false, StatusCodes.Status400BadRequest, "Размер файла должен быть от 1 байта до 5 МБ", null);

        if (!SiloStorageService.IsAllowedImage(file.ContentType))
            return new ProfileResult<string>(false, StatusCodes.Status400BadRequest, "Допустимы только изображения (jpeg, png, webp, gif)", null);

        var user = await db.Users
            .Include(userRecord => userRecord.Profile)
            .FirstOrDefaultAsync(userRecord => userRecord.Id == userId, cancellationToken);

        if (user is null)
            return new ProfileResult<string>(false, StatusCodes.Status404NotFound, "Пользователь не найден", null);

        if (user.Profile is null)
        {
            user.Profile = new UserProfile { UserId = user.Id };
            db.Profiles.Add(user.Profile);
        }

        var oldAvatarKey = user.Profile.AvatarKey;

        await using var stream = file.OpenReadStream();
        var newAvatarKey = await silo.UploadAsync(stream, file.ContentType, $"avatars/{userId}", file.FileName, cancellationToken);

        user.Profile.AvatarKey = newAvatarKey;
        user.Profile.AvatarMimeType = file.ContentType;
        user.Profile.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        await silo.DeleteAsync(oldAvatarKey, cancellationToken);

        return new ProfileResult<string>(true, StatusCodes.Status200OK, null, silo.GetPublicUrl(newAvatarKey)!);
    }

    public async Task<ProfileResult<PortfolioWorkResponse>> AddPortfolioWorkAsync(
        int userId,
        IFormFile file,
        int sortOrder,
        CancellationToken cancellationToken)
    {
        if (file.Length == 0 || file.Length > MaxWorkBytes)
            return new ProfileResult<PortfolioWorkResponse>(false, StatusCodes.Status400BadRequest, "Размер файла должен быть от 1 байта до 10 МБ", null);

        if (!SiloStorageService.IsAllowedImage(file.ContentType))
            return new ProfileResult<PortfolioWorkResponse>(false, StatusCodes.Status400BadRequest, "Допустимы только изображения (jpeg, png, webp, gif)", null);

        var profile = await db.Profiles.FirstOrDefaultAsync(profileRecord => profileRecord.UserId == userId, cancellationToken);
        if (profile is null)
        {
            profile = new UserProfile { UserId = userId };
            db.Profiles.Add(profile);
            await db.SaveChangesAsync(cancellationToken);
        }

        await using var stream = file.OpenReadStream();
        var imageKey = await silo.UploadAsync(stream, file.ContentType, $"portfolio/{userId}", file.FileName, cancellationToken);

        var work = new PortfolioWork
        {
            UserProfileId = profile.Id,
            ImageKey = imageKey,
            MimeType = file.ContentType,
            SortOrder = sortOrder,
            CreatedAt = DateTime.UtcNow
        };

        db.PortfolioWorks.Add(work);
        profile.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        var workResponse = new PortfolioWorkResponse(work.Id, silo.GetPublicUrl(work.ImageKey)!, work.SortOrder, work.CreatedAt);
        return new ProfileResult<PortfolioWorkResponse>(true, StatusCodes.Status201Created, null, workResponse);
    }

    public async Task<ProfileResult<bool>> DeletePortfolioWorkAsync(
        int userId,
        int workId,
        CancellationToken cancellationToken)
    {
        var work = await db.PortfolioWorks
            .Include(workRecord => workRecord.UserProfile)
            .FirstOrDefaultAsync(workRecord => workRecord.Id == workId && workRecord.UserProfile.UserId == userId, cancellationToken);

        if (work is null)
            return new ProfileResult<bool>(false, StatusCodes.Status404NotFound, "Работа не найдена", false);

        db.PortfolioWorks.Remove(work);
        work.UserProfile.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        await silo.DeleteAsync(work.ImageKey, cancellationToken);
        return new ProfileResult<bool>(true, StatusCodes.Status204NoContent, null, true);
    }

    private MasterProfileResponse ToProfileResponse(User userRecord)
    {
        var profile = userRecord.Profile;
        var works = profile?.Works
            .OrderBy(workRecord => workRecord.SortOrder)
            .ThenBy(workRecord => workRecord.Id)
            .Select(workRecord => new PortfolioWorkResponse(
                workRecord.Id,
                silo.GetPublicUrl(workRecord.ImageKey)!,
                workRecord.SortOrder,
                workRecord.CreatedAt))
            .ToList() ?? [];

        return new MasterProfileResponse(
            userRecord.Id,
            userRecord.Name,
            userRecord.AccountType,
            silo.GetPublicUrl(profile?.AvatarKey),
            profile?.Description ?? string.Empty,
            profile?.Contacts ?? string.Empty,
            profile?.UpdatedAt ?? userRecord.CreatedAt,
            works
        );
    }
}
