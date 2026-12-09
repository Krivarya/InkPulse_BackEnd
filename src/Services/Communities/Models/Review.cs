namespace InkPulse.Communities.Models;

public class Review
{
    public int Id { get; set; }
    public int BookingId { get; set; }
    public int MasterId { get; set; }
    public int AuthorId { get; set; }
    public short Rating { get; set; }
    public string Comment { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public class CompletedBooking
{
    public int BookingId { get; set; }
    public int MasterId { get; set; }
    public int ClientId { get; set; }
    public DateTime CompletedAt { get; set; }
}
