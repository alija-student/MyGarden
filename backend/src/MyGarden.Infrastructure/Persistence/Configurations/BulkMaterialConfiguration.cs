using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MyGarden.Domain.Entities;

namespace MyGarden.Infrastructure.Persistence.Configurations;

public class BulkMaterialConfiguration : IEntityTypeConfiguration<BulkMaterial>
{
    public void Configure(EntityTypeBuilder<BulkMaterial> builder)
    {
        builder.Property(m => m.Name).HasMaxLength(150).IsRequired();
        builder.Property(m => m.Category).HasMaxLength(50).IsRequired();
        builder.Property(m => m.GrainSizeMm).HasMaxLength(20).IsRequired();
        builder.Property(m => m.Color).HasConversion<string>().HasMaxLength(30);
        builder.Property(m => m.Unit).HasConversion<string>().HasMaxLength(30);
        builder.Property(m => m.DensityTonnesPerCubicMetre).HasPrecision(4, 2);
        builder.Property(m => m.Price).HasPrecision(10, 2);

        builder.HasIndex(m => m.Name).IsUnique();
    }
}
