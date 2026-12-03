namespace MyGarden.Domain.Entities;

/// <summary>Gravel, sand, mulch, soil … (backend/tables/csv/Schüttgut&amp;Substrate.csv).</summary>
public class BulkMaterial
{
    public Guid Id { get; set; }
    public required string Name { get; set; }

    /// <summary>For example "kies", "sand", "mulch".</summary>
    public required string Category { get; set; }

    /// <summary>Grain size range, for example "0-2" or "16-32".</summary>
    public required string GrainSizeMm { get; set; }

    public Color Color { get; set; }
    public decimal DensityTonnesPerCubicMetre { get; set; }
    public Unit Unit { get; set; }

    /// <summary>Price per <see cref="Unit"/> in EUR.</summary>
    public decimal Price { get; set; }
}
