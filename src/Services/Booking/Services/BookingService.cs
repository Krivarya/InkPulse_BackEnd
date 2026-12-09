using InkPulse.Booking.Data;
using InkPulse.Booking.DTOs;
using InkPulse.Booking.Models;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Booking.Services;

public record ServiceResult<T>(bool Success, int StatusCode, string? Error, T? Data);

public class BookingService(BookingDbContext db, RabbitMqPublisher rabbitMq)
{
    public async Task<ServiceResult<BookingResponse>> CreateAsync(int masterId, CreateBookingRequest request)
    {
        if (request.ClientId == masterId)
            return new ServiceResult<BookingResponse>(false, StatusCodes.Status400BadRequest, "Нельзя создать запись самому себе", null);

        var rawUtc = DateTime.SpecifyKind(request.At, DateTimeKind.Utc);
        var atUtc = new DateTime(rawUtc.Year, rawUtc.Month, rawUtc.Day, rawUtc.Hour, 0, 0, DateTimeKind.Utc);
        if (atUtc <= DateTime.UtcNow)
            return new ServiceResult<BookingResponse>(false, StatusCodes.Status400BadRequest, "Дата записи должна быть в будущем", null);

        var slotBusy = await db.Bookings.AnyAsync(b =>
            b.MasterId == masterId &&
            b.At == atUtc &&
            b.Status == BookingStatus.Scheduled);

        if (slotBusy)
            return new ServiceResult<BookingResponse>(false, StatusCodes.Status409Conflict, "Это время уже занято", null);

        var booking = new Models.Booking
        {
            MasterId = masterId,
            ClientId = request.ClientId,
            ChatId = request.ChatId,
            Status = BookingStatus.Scheduled,
            At = atUtc,
            Description = request.Description.Trim(),
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        db.Bookings.Add(booking);
        await db.SaveChangesAsync();

        return new ServiceResult<BookingResponse>(true, StatusCodes.Status201Created, null, ToDto(booking));
    }

    public async Task<IReadOnlyList<BookingResponse>> GetMyAsync(int userId)
    {
        var bookings = await db.Bookings
            .AsNoTracking()
            .Where(b => b.MasterId == userId || b.ClientId == userId)
            .OrderByDescending(b => b.At)
            .ToListAsync();

        return bookings.Select(ToDto).ToList();
    }

    public async Task<IReadOnlyList<BusySlotResponse>> GetBusySlotsAsync(int masterId)
    {
        var from = DateTime.UtcNow.Date;
        return await db.Bookings
            .AsNoTracking()
            .Where(b => b.MasterId == masterId && b.Status == BookingStatus.Scheduled && b.At >= from)
            .OrderBy(b => b.At)
            .Select(b => new BusySlotResponse(b.At))
            .ToListAsync();
    }

    public async Task<ServiceResult<BookingResponse>> CompleteAsync(int bookingId, int masterId, CancellationToken ct)
    {
        var booking = await db.Bookings.FirstOrDefaultAsync(b => b.Id == bookingId, ct);
        if (booking is null)
            return new ServiceResult<BookingResponse>(false, StatusCodes.Status404NotFound, "Запись не найдена", null);

        if (booking.MasterId != masterId)
            return new ServiceResult<BookingResponse>(false, StatusCodes.Status403Forbidden, "Завершить запись может только мастер", null);

        if (booking.Status != BookingStatus.Scheduled)
            return new ServiceResult<BookingResponse>(false, StatusCodes.Status400BadRequest, "Завершить можно только запланированную запись", null);

        booking.Status = BookingStatus.Completed;
        booking.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);

        var evt = new BookingCompletedEvent(
            Guid.NewGuid(),
            booking.Id,
            booking.ChatId,
            booking.MasterId,
            booking.ClientId,
            booking.UpdatedAt);

        await rabbitMq.PublishBookingCompletedAsync(evt, ct);

        return new ServiceResult<BookingResponse>(true, StatusCodes.Status200OK, null, ToDto(booking));
    }

    public async Task<ServiceResult<BookingResponse>> CancelAsync(int bookingId, int userId, CancellationToken ct)
    {
        var booking = await db.Bookings.FirstOrDefaultAsync(b => b.Id == bookingId, ct);
        if (booking is null)
            return new ServiceResult<BookingResponse>(false, StatusCodes.Status404NotFound, "Запись не найдена", null);

        if (booking.MasterId != userId && booking.ClientId != userId)
            return new ServiceResult<BookingResponse>(false, StatusCodes.Status403Forbidden, "Отменить запись может только её участник", null);

        if (booking.Status != BookingStatus.Scheduled)
            return new ServiceResult<BookingResponse>(false, StatusCodes.Status400BadRequest, "Отменить можно только запланированную запись", null);

        booking.Status = BookingStatus.Canceled;
        booking.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);

        var evt = new BookingCanceledEvent(
            Guid.NewGuid(),
            booking.Id,
            booking.ChatId,
            booking.MasterId,
            booking.ClientId,
            userId,
            booking.MasterId == userId,
            booking.At,
            booking.UpdatedAt);

        await rabbitMq.PublishBookingCanceledAsync(evt, ct);

        return new ServiceResult<BookingResponse>(true, StatusCodes.Status200OK, null, ToDto(booking));
    }

    private static BookingResponse ToDto(Models.Booking b) =>
        new(b.Id, b.MasterId, b.ClientId, b.ChatId, b.Status, b.At, b.Description, b.CreatedAt, b.UpdatedAt);
}
