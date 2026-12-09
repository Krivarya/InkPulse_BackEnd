using InkPulse.Chat.Models;
using Microsoft.EntityFrameworkCore;

namespace InkPulse.Chat.Data;

public class ChatDbContext(DbContextOptions<ChatDbContext> options) : DbContext(options)
{
    public DbSet<Models.Chat> Chats => Set<Models.Chat>();
    public DbSet<Message> Messages => Set<Message>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Models.Chat>(entity =>
        {
            entity.ToTable("chats");
            entity.HasKey(c => c.Id);
            entity.HasIndex(c => new { c.MasterId, c.ClientId }).IsUnique();
        });

        modelBuilder.Entity<Message>(entity =>
        {
            entity.ToTable("messages");
            entity.HasKey(m => m.Id);
            entity.Property(m => m.Text).HasMaxLength(4000).IsRequired();
            entity.HasIndex(m => new { m.ChatId, m.CreatedAt });

            entity.HasOne(m => m.Chat)
                .WithMany(c => c.Messages)
                .HasForeignKey(m => m.ChatId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
