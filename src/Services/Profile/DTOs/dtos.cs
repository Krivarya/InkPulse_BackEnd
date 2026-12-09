using System.ComponentModel.DataAnnotations;
using InkPulse.Profile.Models;

namespace InkPulse.Profile.DTOs;

public record RegisterRequest(
    [Required(ErrorMessage = "Введите имя")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "Имя должно быть от 2 до 100 символов")]
    string Name,

    [Required(ErrorMessage = "Введите email")]
    [EmailAddress(ErrorMessage = "Некорректный формат email")]
    [StringLength(255)]
    string Email,

    [Required(ErrorMessage = "Введите пароль")]
    [StringLength(100, MinimumLength = 6, ErrorMessage = "Пароль должен быть не короче 6 символов")]
    string Password,

    AccountType AccountType
);

public record LoginRequest(
    [Required(ErrorMessage = "Введите email")]
    string Email,

    [Required(ErrorMessage = "Введите пароль")]
    string Password
);

public record AuthResponse(
    string AccessToken,
    string RefreshToken,
    UserDto User
);

public record UserDto(
    long Id,
    string Name,
    string Email,
    AccountType AccountType,
    DateTime CreatedAt
);

public record RefreshRequest(
    [Required(ErrorMessage = "RefreshToken обязателен")]
    string RefreshToken
);
