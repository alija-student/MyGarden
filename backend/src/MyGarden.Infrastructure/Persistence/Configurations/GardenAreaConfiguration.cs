using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MyGarden.Domain.Entities;

namespace MyGarden.Infrastructure.Persistence.Configurations;

public class GardenAreaConfiguration : IEntityTypeConfiguration<GardenArea>
{
    public void Configure(EntityTypeBuilder<GardenArea> builder)
    {
        builder.Property(a => a.Shape).HasConversion<string>().HasMaxLength(30);
        builder.Property(a => a.Kind).HasConversion<string>().HasMaxLength(30);
        builder.OwnsMany(a => a.Points, points => points.ToJson());
    }
}
