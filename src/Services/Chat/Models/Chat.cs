namespace InkPulse.Chat.Models;

public enum MessageType
{
    Text = 0,
    ReviewAvailable = 1
}

public class Chat
{
    public int Id { get; set; }
    public int MasterId { get; set; }
    public int ClientId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Message> Messages { get; set; } = [];
}

public class Message
{
    public int Id { get; set; }
    public int ChatId { get; set; }
    public int? SenderId { get; set; } // null = системное сообщение
    public MessageType Type { get; set; } = MessageType.Text;
    public string Text { get; set; } = string.Empty;
    public int? BookingId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Chat Chat { get; set; } = null!;
}
