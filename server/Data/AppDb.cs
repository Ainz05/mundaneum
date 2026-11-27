using Microsoft.EntityFrameworkCore;

namespace ApresRideau.Api.Data;

public class AppDb(DbContextOptions<AppDb> options) : DbContext(options)
{
    public DbSet<Museum> Museums => Set<Museum>();
    public DbSet<Session> Sessions => Set<Session>();
    public DbSet<Exhibition> Exhibitions => Set<Exhibition>();
    public DbSet<Material> Materials => Set<Material>();
    public DbSet<ClaimRequest> ClaimRequests => Set<ClaimRequest>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<PointEntry> PointEntries => Set<PointEntry>();
    public DbSet<ErpDocument> ErpDocuments => Set<ErpDocument>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Museum>().HasIndex(m => m.Email).IsUnique();
        b.Entity<Session>().HasKey(s => s.Token);
        b.Entity<ErpDocument>().HasKey(e => e.MuseumId);
        b.Entity<Exhibition>()
            .HasMany(e => e.Materials)
            .WithOne(m => m.Exhibition!)
            .HasForeignKey(m => m.ExhibitionId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
