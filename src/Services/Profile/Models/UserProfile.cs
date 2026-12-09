namespace InkPulse.Profile.Models;

public class UserProfile
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string Description { get; set; } = string.Empty;
    public string Contacts { get; set; } = string.Empty;
    public string? AvatarKey { get; set; }
    public string? AvatarMimeType { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public User User { get; set; } = null!;
    public ICollection<PortfolioWork> Works { get; set; } = [];
}
