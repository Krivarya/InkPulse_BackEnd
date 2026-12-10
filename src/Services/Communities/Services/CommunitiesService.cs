using InkPulse.Communities.Data;
using InkPulse.Communities.DTOs;
using InkPulse.Communities.Models;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Communities.Services;

public record CommunitiesResult<T>(bool Ok, int StatusCode, string? Error, T? Data);

public class CommunitiesService(CommunitiesDbContext db)
{
    public async Task<IReadOnlyList<ReviewResponse>> GetMasterReviewsAsync(int masterId)
    {
        var reviews = await db.Reviews
            .AsNoTracking()
            .Where(reviewRecord => reviewRecord.MasterId == masterId)
            .OrderByDescending(reviewRecord => reviewRecord.CreatedAt)
            .ToListAsync();

        return reviews.Select(ToReviewResponse).ToList();
    }

    public async Task<MasterRatingResponse> GetMasterRatingAsync(int masterId)
    {
        var ratingStats = await db.Reviews
            .AsNoTracking()
            .Where(reviewRecord => reviewRecord.MasterId == masterId)
            .GroupBy(_ => 1)
            .Select(group => new
            {
                Count = group.Count(),
                Average = group.Average(reviewRecord => (double)reviewRecord.Rating)
            })
            .FirstOrDefaultAsync();

        if (ratingStats is null)
            return new MasterRatingResponse(masterId, 0, 0);

        return new MasterRatingResponse(masterId, Math.Round(ratingStats.Average, 2), ratingStats.Count);
    }

    public async Task<CommunitiesResult<ReviewResponse>> CreateReviewAsync(int authorId, CreateReviewRequest request)
    {
        var completedBooking = await db.CompletedBookings
            .AsNoTracking()
            .FirstOrDefaultAsync(bookingRecord => bookingRecord.BookingId == request.BookingId);

        if (completedBooking is null)
            return new CommunitiesResult<ReviewResponse>(false, StatusCodes.Status400BadRequest, "Отзыв можно оставить только после завершения записи", null);

        if (completedBooking.ClientId != authorId)
            return new CommunitiesResult<ReviewResponse>(false, StatusCodes.Status403Forbidden, "Отзыв может оставить только клиент этой записи", null);

        var alreadyExists = await db.Reviews.AnyAsync(reviewRecord => reviewRecord.BookingId == request.BookingId);
        if (alreadyExists)
            return new CommunitiesResult<ReviewResponse>(false, StatusCodes.Status409Conflict, "Отзыв на эту запись уже оставлен", null);

        var now = DateTime.UtcNow;
        var review = new Review
        {
            BookingId = request.BookingId,
            MasterId = completedBooking.MasterId,
            AuthorId = authorId,
            Rating = request.Rating,
            Comment = request.Comment.Trim(),
            CreatedAt = now,
            UpdatedAt = now
        };

        db.Reviews.Add(review);
        await db.SaveChangesAsync();

        return new CommunitiesResult<ReviewResponse>(true, StatusCodes.Status201Created, null, ToReviewResponse(review));
    }

    public async Task<CommunitiesResult<ReviewResponse>> UpdateReviewAsync(int reviewId, int authorId, UpdateReviewRequest request)
    {
        var review = await db.Reviews.FirstOrDefaultAsync(reviewRecord => reviewRecord.Id == reviewId);
        if (review is null)
            return new CommunitiesResult<ReviewResponse>(false, StatusCodes.Status404NotFound, "Отзыв не найден", null);

        if (review.AuthorId != authorId)
            return new CommunitiesResult<ReviewResponse>(false, StatusCodes.Status403Forbidden, "Редактировать можно только свой отзыв", null);

        review.Rating = request.Rating;
        review.Comment = request.Comment.Trim();
        review.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();

        return new CommunitiesResult<ReviewResponse>(true, StatusCodes.Status200OK, null, ToReviewResponse(review));
    }

    public async Task<CommunitiesResult<bool>> DeleteReviewAsync(int reviewId, int authorId)
    {
        var review = await db.Reviews.FirstOrDefaultAsync(reviewRecord => reviewRecord.Id == reviewId);
        if (review is null)
            return new CommunitiesResult<bool>(false, StatusCodes.Status404NotFound, "Отзыв не найден", false);

        if (review.AuthorId != authorId)
            return new CommunitiesResult<bool>(false, StatusCodes.Status403Forbidden, "Удалить можно только свой отзыв", false);

        db.Reviews.Remove(review);
        await db.SaveChangesAsync();

        return new CommunitiesResult<bool>(true, StatusCodes.Status204NoContent, null, true);
    }

    public async Task SaveCompletedBookingAsync(BookingCompletedEvent completedEvent, CancellationToken cancellationToken)
    {
        var alreadySaved = await db.CompletedBookings.AnyAsync(
            bookingRecord => bookingRecord.BookingId == completedEvent.BookingId,
            cancellationToken);

        if (alreadySaved)
            return;

        db.CompletedBookings.Add(new CompletedBooking
        {
            BookingId = completedEvent.BookingId,
            MasterId = completedEvent.MasterId,
            ClientId = completedEvent.ClientId,
            CompletedAt = completedEvent.CompletedAt
        });

        await db.SaveChangesAsync(cancellationToken);
    }

    private static ReviewResponse ToReviewResponse(Review reviewRecord) =>
        new(
            reviewRecord.Id,
            reviewRecord.BookingId,
            reviewRecord.MasterId,
            reviewRecord.AuthorId,
            reviewRecord.Rating,
            reviewRecord.Comment,
            reviewRecord.CreatedAt,
            reviewRecord.UpdatedAt);
}
