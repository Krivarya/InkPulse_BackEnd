using InkPulse.Booking.Data;
using InkPulse.Booking.DTOs;
using InkPulse.Booking.Models;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Booking.Services;

public record BookingResult(bool Ok, int StatusCode, string? Error, BookingResponse? Data);

public class BookingService(BookingDbContext db, RabbitMqPublisher rabbitMq)
{
    public async Task<BookingResult> CreateAsync(int masterId, CreateBookingRequest request)
    {
        if (request.ClientId == masterId)
            return new BookingResult(false, StatusCodes.Status400BadRequest, "Нельзя создать запись самому себе", null);

        var requestedDate = DateTime.SpecifyKind(request.BookingDate, DateTimeKind.Utc);
        var bookingDate = new DateTime(requestedDate.Year, requestedDate.Month, requestedDate.Day, requestedDate.Hour, 0, 0, DateTimeKind.Utc);
        if (bookingDate <= DateTime.UtcNow)
            return new BookingResult(false, StatusCodes.Status400BadRequest, "Дата записи должна быть в будущем", null);

        var isSlotBusy = await db.Bookings.AnyAsync(bookingRecord =>
            bookingRecord.MasterId == masterId &&
            bookingRecord.BookingDate == bookingDate &&
            bookingRecord.BookingStatus == BookingStatus.Scheduled);

        if (isSlotBusy)
            return new BookingResult(false, StatusCodes.Status409Conflict, "Это время уже занято", null);

        var booking = new Models.Booking
        {
            MasterId = masterId,
            ClientId = request.ClientId,
            ChatId = request.ChatId,
            BookingStatus = BookingStatus.Scheduled,
            BookingDate = bookingDate,
            BookingDescription = request.BookingDescription.Trim(),
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        db.Bookings.Add(booking);
        await db.SaveChangesAsync();

        return new BookingResult(true, StatusCodes.Status201Created, null, ToDto(booking));
    }

    public async Task<IReadOnlyList<BookingResponse>> GetMyAsync(int userId)
    {
        var bookings = await db.Bookings
            .AsNoTracking()
            .Where(bookingRecord => bookingRecord.MasterId == userId || bookingRecord.ClientId == userId)
            .OrderByDescending(bookingRecord => bookingRecord.BookingDate)
            .ToListAsync();

        return bookings.Select(ToDto).ToList();
    }

    public async Task<IReadOnlyList<BusySlotResponse>> GetBusySlotsAsync(int masterId)
    {
        var today = DateTime.UtcNow.Date;
        return await db.Bookings
            .AsNoTracking()
            .Where(bookingRecord =>
                bookingRecord.MasterId == masterId &&
                bookingRecord.BookingStatus == BookingStatus.Scheduled &&
                bookingRecord.BookingDate >= today)
            .OrderBy(bookingRecord => bookingRecord.BookingDate)
            .Select(bookingRecord => new BusySlotResponse(bookingRecord.BookingDate))
            .ToListAsync();
    }

    public async Task<BookingResult> CompleteAsync(int bookingId, int masterId, CancellationToken cancellationToken)
    {
        var booking = await db.Bookings.FirstOrDefaultAsync(bookingRecord => bookingRecord.BookingId == bookingId, cancellationToken);
        if (booking is null)
            return new BookingResult(false, StatusCodes.Status404NotFound, "Запись не найдена", null);

        if (booking.MasterId != masterId)
            return new BookingResult(false, StatusCodes.Status403Forbidden, "Завершить запись может только мастер", null);

        if (booking.BookingStatus != BookingStatus.Scheduled)
            return new BookingResult(false, StatusCodes.Status400BadRequest, "Завершить можно только запланированную запись", null);

        booking.BookingStatus = BookingStatus.Completed;
        booking.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        var completedEvent = new BookingCompletedEvent(
            Guid.NewGuid(),
            booking.BookingId,
            booking.ChatId,
            booking.MasterId,
            booking.ClientId,
            booking.UpdatedAt);

        await rabbitMq.PublishBookingCompletedAsync(completedEvent, cancellationToken);

        return new BookingResult(true, StatusCodes.Status200OK, null, ToDto(booking));
    }

    public async Task<BookingResult> CancelAsync(int bookingId, int userId, CancellationToken cancellationToken)
    {
        var booking = await db.Bookings.FirstOrDefaultAsync(bookingRecord => bookingRecord.BookingId == bookingId, cancellationToken);
        if (booking is null)
            return new BookingResult(false, StatusCodes.Status404NotFound, "Запись не найдена", null);

        if (booking.MasterId != userId && booking.ClientId != userId)
            return new BookingResult(false, StatusCodes.Status403Forbidden, "Отменить запись может только её участник", null);

        if (booking.BookingStatus != BookingStatus.Scheduled)
            return new BookingResult(false, StatusCodes.Status400BadRequest, "Отменить можно только запланированную запись", null);

        booking.BookingStatus = BookingStatus.Canceled;
        booking.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        var canceledEvent = new BookingCanceledEvent(
            Guid.NewGuid(),
            booking.BookingId,
            booking.ChatId,
            booking.MasterId,
            booking.ClientId,
            userId,
            booking.MasterId == userId,
            booking.BookingDate,
            booking.UpdatedAt);

        await rabbitMq.PublishBookingCanceledAsync(canceledEvent, cancellationToken);

        return new BookingResult(true, StatusCodes.Status200OK, null, ToDto(booking));
    }

    private static BookingResponse ToDto(Models.Booking bookingRecord) =>
        new(
            bookingRecord.BookingId,
            bookingRecord.MasterId,
            bookingRecord.ClientId,
            bookingRecord.ChatId,
            bookingRecord.BookingStatus,
            bookingRecord.BookingDate,
            bookingRecord.BookingDescription,
            bookingRecord.CreatedAt,
            bookingRecord.UpdatedAt);
}
