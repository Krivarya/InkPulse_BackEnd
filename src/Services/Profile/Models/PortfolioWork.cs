namespace InkPulse.Profile.Models;

public class PortfolioWork
{
    public int Id { get; set; }
    public int UserProfileId { get; set; }
    public string ImageKey { get; set; } = string.Empty;
    public string? MimeType { get; set; }
    public int SortOrder { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public UserProfile UserProfile { get; set; } = null!;
}
