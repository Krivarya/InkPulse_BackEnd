namespace InkPulse.Profile.Models;

public enum AccountType
{
    User = 0,
    TattooMaster = 1,
    Designer = 2
}

public class User
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public AccountType AccountType { get; set; } = AccountType.User;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public string? RefreshToken { get; set; }
    public DateTime? RefreshTokenExpiresAt { get; set; }

    public UserProfile? Profile { get; set; }
}
