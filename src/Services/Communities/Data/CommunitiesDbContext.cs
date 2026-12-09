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
            entity.HasKey(r => r.Id);
            entity.Property(r => r.Comment).HasMaxLength(2000).IsRequired();
            entity.HasIndex(r => r.BookingId).IsUnique();
            entity.HasIndex(r => r.MasterId);
        });

        modelBuilder.Entity<CompletedBooking>(entity =>
        {
            entity.ToTable("completed_bookings");
            entity.HasKey(b => b.BookingId);
            entity.Property(b => b.BookingId).ValueGeneratedNever();
        });
    }
}
