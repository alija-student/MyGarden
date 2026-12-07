using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MyGarden.Domain.Entities;

namespace MyGarden.Infrastructure.Persistence.Configurations;

public class HardscapeConfiguration : IEntityTypeConfiguration<Hardscape>
{
    public void Configure(EntityTypeBuilder<Hardscape> builder)
    {
        builder.Property(h => h.Name).HasMaxLength(150).IsRequired();
        builder.Property(h => h.Category).HasMaxLength(50).IsRequired();
        builder.Property(h => h.Material).HasMaxLength(50).IsRequired();
        builder.Property(h => h.Color).HasConversion<string>().HasMaxLength(30);
        builder.Property(h => h.Unit).HasConversion<string>().HasMaxLength(30);
        // Three decimals: 2 mm steel edging is 0.2 cm
        builder.Property(h => h.LengthCm).HasPrecision(10, 3);
        builder.Property(h => h.WidthCm).HasPrecision(10, 3);
        builder.Property(h => h.HeightOrThicknessCm).HasPrecision(10, 3);
        builder.Property(h => h.Price).HasPrecision(10, 2);

        builder.HasIndex(h => h.Name).IsUnique();
    }
}
