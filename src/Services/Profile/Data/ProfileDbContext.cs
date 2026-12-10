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
            entity.HasKey(userRecord => userRecord.Id);
            entity.Property(userRecord => userRecord.Name).HasMaxLength(100).IsRequired();
            entity.Property(userRecord => userRecord.Email).HasMaxLength(255).IsRequired();
            entity.HasIndex(userRecord => userRecord.Email).IsUnique();
            entity.Property(userRecord => userRecord.PasswordHash).HasMaxLength(255).IsRequired();
        });

        modelBuilder.Entity<UserProfile>(entity =>
        {
            entity.ToTable("profiles");
            entity.HasKey(profileRecord => profileRecord.Id);
            entity.Property(profileRecord => profileRecord.Description).HasMaxLength(2000);
            entity.Property(profileRecord => profileRecord.Contacts).HasMaxLength(500);
            entity.Property(profileRecord => profileRecord.AvatarKey).HasMaxLength(255);
            entity.Property(profileRecord => profileRecord.AvatarMimeType).HasMaxLength(100);

            entity.HasOne(profileRecord => profileRecord.User)
                .WithOne(userRecord => userRecord.Profile)
                .HasForeignKey<UserProfile>(profileRecord => profileRecord.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<PortfolioWork>(entity =>
        {
            entity.ToTable("portfolio_works");
            entity.HasKey(workRecord => workRecord.Id);
            entity.Property(workRecord => workRecord.ImageKey).HasMaxLength(255).IsRequired();
            entity.Property(workRecord => workRecord.MimeType).HasMaxLength(100);

            entity.HasOne(workRecord => workRecord.UserProfile)
                .WithMany(profileRecord => profileRecord.Works)
                .HasForeignKey(workRecord => workRecord.UserProfileId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
