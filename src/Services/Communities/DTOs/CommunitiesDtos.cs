using System.ComponentModel.DataAnnotations;

namespace InkPulse.Communities.DTOs;

public record CreateReviewRequest(
    [Range(1, int.MaxValue, ErrorMessage = "Некорректный BookingId")]
    int BookingId,

    [Range(1, 5, ErrorMessage = "Оценка должна быть от 1 до 5")]
    short Rating,

    [Required(ErrorMessage = "Комментарий обязателен")]
    [StringLength(2000, MinimumLength = 2, ErrorMessage = "Комментарий должен быть от 2 до 2000 символов")]
    string Comment
);

public record UpdateReviewRequest(
    [Range(1, 5, ErrorMessage = "Оценка должна быть от 1 до 5")]
    short Rating,

    [Required(ErrorMessage = "Комментарий обязателен")]
    [StringLength(2000, MinimumLength = 2, ErrorMessage = "Комментарий должен быть от 2 до 2000 символов")]
    string Comment
);

public record ReviewResponse(
    int Id,
    int BookingId,
    int MasterId,
    int AuthorId,
    short Rating,
    string Comment,
    DateTime CreatedAt,
    DateTime UpdatedAt
);

public record MasterRatingResponse(
    int MasterId,
    double AverageRating,
    int ReviewsCount
);

public record BookingCompletedEvent(
    Guid EventId,
    int BookingId,
    int ChatId,
    int MasterId,
    int ClientId,
    DateTime CompletedAt
);
