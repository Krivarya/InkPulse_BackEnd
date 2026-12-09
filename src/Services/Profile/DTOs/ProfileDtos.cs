using System.ComponentModel.DataAnnotations;
using InkPulse.Profile.Models;

namespace InkPulse.Profile.DTOs;

public record PagedResponse<T>(
    IReadOnlyList<T> Items,
    int Page,
    int PageSize,
    int Total
);

public record MasterCardResponse(
    int Id,
    string Name,
    AccountType AccountType,
    string? AvatarUrl
);

public record PortfolioWorkResponse(
    int Id,
    string ImageUrl,
    int SortOrder,
    DateTime CreatedAt
);

public record MasterProfileResponse(
    int Id,
    string Name,
    AccountType AccountType,
    string? AvatarUrl,
    string Description,
    string Contacts,
    DateTime UpdatedAt,
    IReadOnlyList<PortfolioWorkResponse> Portfolio
);

public record UpdateProfileRequest(
    [StringLength(100, MinimumLength = 2, ErrorMessage = "Имя должно быть от 2 до 100 символов")]
    string? Name,

    [StringLength(2000, ErrorMessage = "Описание не должно превышать 2000 символов")]
    string? Description,

    [StringLength(500, ErrorMessage = "Контакты не должны превышать 500 символов")]
    string? Contacts
);
