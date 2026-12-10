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
            entity.HasKey(chatRecord => chatRecord.Id);
            entity.HasIndex(chatRecord => new { chatRecord.MasterId, chatRecord.ClientId }).IsUnique();
        });

        modelBuilder.Entity<Message>(entity =>
        {
            entity.ToTable("messages");
            entity.HasKey(messageRecord => messageRecord.Id);
            entity.Property(messageRecord => messageRecord.Text).HasMaxLength(4000).IsRequired();
            entity.HasIndex(messageRecord => new { messageRecord.ChatId, messageRecord.CreatedAt });

            entity.HasOne(messageRecord => messageRecord.Chat)
                .WithMany(chatRecord => chatRecord.Messages)
                .HasForeignKey(messageRecord => messageRecord.ChatId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
