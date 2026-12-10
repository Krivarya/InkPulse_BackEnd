using InkPulse.Communities.Models;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Communities.Data;

public class CommunitiesDbContext(DbContextOptions<CommunitiesDbContext> options) : DbContext(options)
{
    public DbSet<Review> Reviews => Set<Review>();
    public DbSet<CompletedBooking> CompletedBookings => Set<CompletedBooking>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Review>(entity =>
        {
            entity.ToTable("reviews");
            entity.HasKey(reviewRecord => reviewRecord.Id);
            entity.Property(reviewRecord => reviewRecord.Comment).HasMaxLength(2000).IsRequired();
            entity.HasIndex(reviewRecord => reviewRecord.BookingId).IsUnique();
            entity.HasIndex(reviewRecord => reviewRecord.MasterId);
        });

        modelBuilder.Entity<CompletedBooking>(entity =>
        {
            entity.ToTable("completed_bookings");
            entity.HasKey(bookingRecord => bookingRecord.BookingId);
            entity.Property(bookingRecord => bookingRecord.BookingId).ValueGeneratedNever();
        });
    }
}
