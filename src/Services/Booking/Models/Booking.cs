namespace InkPulse.Booking.Models;

public enum BookingStatus
{
    Scheduled = 0,
    Completed = 1,
    Canceled = 2
}

public class Booking
{
    public int BookingId { get; set; }
    public int MasterId { get; set; }
    public int ClientId { get; set; }
    public int ChatId { get; set; }
    public BookingStatus BookingStatus { get; set; } = BookingStatus.Scheduled;
    public DateTime BookingDate { get; set; }
    public string BookingDescription { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
