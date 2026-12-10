using System.ComponentModel.DataAnnotations;
using InkPulse.Chat.Models;

namespace InkPulse.Chat.DTOs;

public record CreateChatRequest(
    [Range(1, int.MaxValue, ErrorMessage = "Некорректный MasterId")]
    int MasterId
);

public record SendMessageRequest(
    [Required(ErrorMessage = "Введите текст сообщения")]
    [StringLength(4000, MinimumLength = 1, ErrorMessage = "Сообщение должно быть от 1 до 4000 символов")]
    string Text
);

public record MessageResponse(
    int Id,
    int ChatId,
    int? SenderId,
    MessageType Type,
    string Text,
    int? BookingId,
    DateTime CreatedAt
);

public record ChatResponse(
    int Id,
    int MasterId,
    int ClientId,
    MessageResponse? LastMessage,
    DateTime CreatedAt
);

public record BookingCompletedEvent(
    Guid EventId,
    int BookingId,
    int ChatId,
    int MasterId,
    int ClientId,
    DateTime CompletedAt
);

public record BookingCanceledEvent(
    Guid EventId,
    int BookingId,
    int ChatId,
    int MasterId,
    int ClientId,
    int CanceledByUserId,
    bool CanceledByMaster,
    DateTime BookingDate,
    DateTime CanceledAt
);
