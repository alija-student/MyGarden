using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MyGarden.Domain.Entities;

namespace MyGarden.Infrastructure.Persistence.Configurations;

public class GardenObjectConfiguration : IEntityTypeConfiguration<GardenObject>
{
    public void Configure(EntityTypeBuilder<GardenObject> builder)
    {
        builder.Property(o => o.Name).HasMaxLength(150).IsRequired();
        builder.Property(o => o.Category).HasMaxLength(50).IsRequired();
        builder.Property(o => o.Material).HasMaxLength(50).IsRequired();
        builder.Property(o => o.Color).HasConversion<string>().HasMaxLength(30);
        builder.Property(o => o.Unit).HasConversion<string>().HasMaxLength(30);
        // Three decimals: pond liners are about 0.1 cm thick
        builder.Property(o => o.LengthCm).HasPrecision(10, 3);
        builder.Property(o => o.WidthCm).HasPrecision(10, 3);
        builder.Property(o => o.HeightCm).HasPrecision(10, 3);
        builder.Property(o => o.Price).HasPrecision(10, 2);

        builder.HasIndex(o => o.Name).IsUnique();
    }
}
