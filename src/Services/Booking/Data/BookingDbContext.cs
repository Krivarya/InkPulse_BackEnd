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
            entity.HasKey(b => b.Id);
            entity.Property(b => b.Description).HasMaxLength(1000).IsRequired();
            entity.HasIndex(b => new { b.MasterId, b.At });
            entity.HasIndex(b => b.ClientId);
        });
    }
}
