using System.ComponentModel.DataAnnotations;
using InkPulse.Booking.Models;

namespace InkPulse.Booking.DTOs;

public record CreateBookingRequest(
    [Range(1, int.MaxValue, ErrorMessage = "Некорректный ChatId")]
    int ChatId,

    [Range(1, int.MaxValue, ErrorMessage = "Некорректный ClientId")]
    int ClientId,

    DateTime BookingDate,

    [Required(ErrorMessage = "Описание обязательно")]
    [StringLength(1000, MinimumLength = 2, ErrorMessage = "Описание должно быть от 2 до 1000 символов")]
    string BookingDescription
);

public record BookingResponse(
    int BookingId,
    int MasterId,
    int ClientId,
    int ChatId,
    BookingStatus BookingStatus,
    DateTime BookingDate,
    string BookingDescription,
    DateTime CreatedAt,
    DateTime UpdatedAt
);

public record BusySlotResponse(DateTime At);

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
