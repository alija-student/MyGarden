using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MyGarden.Domain.Entities;

namespace MyGarden.Infrastructure.Persistence.Configurations;

public class PlantConfiguration : IEntityTypeConfiguration<Plant>
{
    public void Configure(EntityTypeBuilder<Plant> builder)
    {
        builder.Property(p => p.ScientificName).HasMaxLength(150).IsRequired();
        builder.Property(p => p.CommonName).HasMaxLength(150).IsRequired();
        builder.Property(p => p.Type).HasConversion<string>().HasMaxLength(30);
        builder.Property(p => p.BloomColor).HasConversion<string>().HasMaxLength(30);
        builder.Property(p => p.Sun).HasConversion<string>().HasMaxLength(30);
        builder.Property(p => p.Soil).HasConversion<string>().HasMaxLength(30);
        builder.Property(p => p.Origin).HasConversion<string>().HasMaxLength(30);
        builder.Property(p => p.Price).HasPrecision(10, 2);

        // Key the catalogue import uses to find an existing plant
        builder.HasIndex(p => new { p.ScientificName, p.Type }).IsUnique();
    }
}
