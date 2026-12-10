using InkPulse.Booking.Models;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Booking.Data;

public class BookingDbContext(DbContextOptions<BookingDbContext> options) : DbContext(options)
{
    public DbSet<Models.Booking> Bookings => Set<Models.Booking>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Models.Booking>(entity =>
        {
            entity.ToTable("bookings");
            entity.HasKey(bookingRecord => bookingRecord.BookingId);
            entity.Property(bookingRecord => bookingRecord.BookingDescription).HasMaxLength(1000).IsRequired();
            entity.HasIndex(bookingRecord => new { bookingRecord.MasterId, bookingRecord.BookingDate });
            entity.HasIndex(bookingRecord => bookingRecord.ClientId);
        });
    }
}
