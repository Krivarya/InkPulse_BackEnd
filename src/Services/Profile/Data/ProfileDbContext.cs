using InkPulse.Profile.Models;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Profile.Data;

public class ProfileDbContext(DbContextOptions<ProfileDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<UserProfile> Profiles => Set<UserProfile>();
    public DbSet<PortfolioWork> PortfolioWorks => Set<PortfolioWork>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("users");
            entity.HasKey(u => u.Id);
            entity.Property(u => u.Name).HasMaxLength(100).IsRequired();
            entity.Property(u => u.Email).HasMaxLength(255).IsRequired();
            entity.HasIndex(u => u.Email).IsUnique();
            entity.Property(u => u.PasswordHash).HasMaxLength(255).IsRequired();
        });

        modelBuilder.Entity<UserProfile>(entity =>
        {
            entity.ToTable("profiles");
            entity.HasKey(p => p.Id);
            entity.Property(p => p.Description).HasMaxLength(2000);
            entity.Property(p => p.Contacts).HasMaxLength(500);
            entity.Property(p => p.AvatarKey).HasMaxLength(255);
            entity.Property(p => p.AvatarMimeType).HasMaxLength(100);

            entity.HasOne(p => p.User)
                .WithOne(u => u.Profile)
                .HasForeignKey<UserProfile>(p => p.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<PortfolioWork>(entity =>
        {
            entity.ToTable("portfolio_works");
            entity.HasKey(w => w.Id);
            entity.Property(w => w.ImageKey).HasMaxLength(255).IsRequired();
            entity.Property(w => w.MimeType).HasMaxLength(100);

            entity.HasOne(w => w.UserProfile)
                .WithMany(p => p.Works)
                .HasForeignKey(w => w.UserProfileId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
