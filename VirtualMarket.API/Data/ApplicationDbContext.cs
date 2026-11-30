
using Microsoft.EntityFrameworkCore;
using VirtualMarket.API.Models;

namespace VirtualMarket.API.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();

    public DbSet<Asset> Assets => Set<Asset>();

    public DbSet<Portfolio> Portfolios => Set<Portfolio>();

    public DbSet<Holding> Holdings => Set<Holding>();

    public DbSet<Transaction> Transactions => Set<Transaction>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>()
            .HasOne(u => u.Portfolio)
            .WithOne(p => p.User)
            .HasForeignKey<Portfolio>(p => p.UserId);

        modelBuilder.Entity<Portfolio>()
            .HasIndex(p => p.UserId)
            .IsUnique();

        modelBuilder.Entity<Holding>()
            .HasIndex(h => new { h.PortfolioId, h.AssetId })
            .IsUnique();

        modelBuilder.Entity<Holding>()
            .HasOne(h => h.Portfolio)
            .WithMany(p => p.Holdings)
            .HasForeignKey(h => h.PortfolioId);

        modelBuilder.Entity<Holding>()
            .HasOne(h => h.Asset)
            .WithMany(a => a.Holdings)
            .HasForeignKey(h => h.AssetId);

        modelBuilder.Entity<Transaction>()
            .HasOne(t => t.Portfolio)
            .WithMany(p => p.Transactions)
            .HasForeignKey(t => t.PortfolioId);

        modelBuilder.Entity<Transaction>()
            .HasOne(t => t.Asset)
            .WithMany(a => a.Transactions)
            .HasForeignKey(t => t.AssetId);
    }
}
