namespace InkPulse.Booking.Models;

public enum BookingStatus
{
    Scheduled = 0,
    Completed = 1,
    Canceled = 2
}

public class Booking
{
    public int Id { get; set; }
    public int MasterId { get; set; }
    public int ClientId { get; set; }
    public int ChatId { get; set; }
    public BookingStatus Status { get; set; } = BookingStatus.Scheduled;
    public DateTime At { get; set; }
    public string Description { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
