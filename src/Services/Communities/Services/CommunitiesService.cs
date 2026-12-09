using InkPulse.Communities.Data;
using InkPulse.Communities.DTOs;
using InkPulse.Communities.Models;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Communities.Services;

public record ServiceResult<T>(bool Success, int StatusCode, string? Error, T? Data);

public class CommunitiesService(CommunitiesDbContext db)
{
    public async Task<IReadOnlyList<ReviewResponse>> GetMasterReviewsAsync(int masterId)
    {
        var reviews = await db.Reviews
            .AsNoTracking()
            .Where(r => r.MasterId == masterId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        return reviews.Select(ToDto).ToList();
    }

    public async Task<MasterRatingResponse> GetMasterRatingAsync(int masterId)
    {
        var stats = await db.Reviews
            .AsNoTracking()
            .Where(r => r.MasterId == masterId)
            .GroupBy(_ => 1)
            .Select(g => new
            {
                Count = g.Count(),
                Avg = g.Average(r => (double)r.Rating)
            })
            .FirstOrDefaultAsync();

        if (stats is null)
            return new MasterRatingResponse(masterId, 0, 0);

        return new MasterRatingResponse(masterId, Math.Round(stats.Avg, 2), stats.Count);
    }

    public async Task<ServiceResult<ReviewResponse>> CreateReviewAsync(int authorId, CreateReviewRequest request)
    {
        var completed = await db.CompletedBookings
            .AsNoTracking()
            .FirstOrDefaultAsync(b => b.BookingId == request.BookingId);

        if (completed is null)
            return new ServiceResult<ReviewResponse>(false, StatusCodes.Status400BadRequest, "Отзыв можно оставить только после завершения записи", null);

        if (completed.ClientId != authorId)
            return new ServiceResult<ReviewResponse>(false, StatusCodes.Status403Forbidden, "Отзыв может оставить только клиент этой записи", null);

        var alreadyExists = await db.Reviews.AnyAsync(r => r.BookingId == request.BookingId);
        if (alreadyExists)
            return new ServiceResult<ReviewResponse>(false, StatusCodes.Status409Conflict, "Отзыв на эту запись уже оставлен", null);

        var now = DateTime.UtcNow;
        var review = new Review
        {
            BookingId = request.BookingId,
            MasterId = completed.MasterId,
            AuthorId = authorId,
            Rating = request.Rating,
            Comment = request.Comment.Trim(),
            CreatedAt = now,
            UpdatedAt = now
        };

        db.Reviews.Add(review);
        await db.SaveChangesAsync();

        return new ServiceResult<ReviewResponse>(true, StatusCodes.Status201Created, null, ToDto(review));
    }

    public async Task<ServiceResult<ReviewResponse>> UpdateReviewAsync(int reviewId, int authorId, UpdateReviewRequest request)
    {
        var review = await db.Reviews.FirstOrDefaultAsync(r => r.Id == reviewId);
        if (review is null)
            return new ServiceResult<ReviewResponse>(false, StatusCodes.Status404NotFound, "Отзыв не найден", null);

        if (review.AuthorId != authorId)
            return new ServiceResult<ReviewResponse>(false, StatusCodes.Status403Forbidden, "Редактировать можно только свой отзыв", null);

        review.Rating = request.Rating;
        review.Comment = request.Comment.Trim();
        review.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();

        return new ServiceResult<ReviewResponse>(true, StatusCodes.Status200OK, null, ToDto(review));
    }

    public async Task<ServiceResult<bool>> DeleteReviewAsync(int reviewId, int authorId)
    {
        var review = await db.Reviews.FirstOrDefaultAsync(r => r.Id == reviewId);
        if (review is null)
            return new ServiceResult<bool>(false, StatusCodes.Status404NotFound, "Отзыв не найден", false);

        if (review.AuthorId != authorId)
            return new ServiceResult<bool>(false, StatusCodes.Status403Forbidden, "Удалить можно только свой отзыв", false);

        db.Reviews.Remove(review);
        await db.SaveChangesAsync();

        return new ServiceResult<bool>(true, StatusCodes.Status204NoContent, null, true);
    }

    public async Task SaveCompletedBookingAsync(BookingCompletedEvent evt, CancellationToken ct)
    {
        var exists = await db.CompletedBookings.AnyAsync(b => b.BookingId == evt.BookingId, ct);
        if (exists)
            return;

        db.CompletedBookings.Add(new CompletedBooking
        {
            BookingId = evt.BookingId,
            MasterId = evt.MasterId,
            ClientId = evt.ClientId,
            CompletedAt = evt.CompletedAt
        });

        await db.SaveChangesAsync(ct);
    }

    private static ReviewResponse ToDto(Review r) =>
        new(r.Id, r.BookingId, r.MasterId, r.AuthorId, r.Rating, r.Comment, r.CreatedAt, r.UpdatedAt);
}
