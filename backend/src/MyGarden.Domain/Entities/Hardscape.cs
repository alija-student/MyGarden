namespace MyGarden.Domain.Entities;

/// <summary>Walls, paving, steps, lawn edging … (backend/tables/csv/Mauern&amp;Flächen.csv).</summary>
public class Hardscape
{
    public Guid Id { get; set; }
    public required string Name { get; set; }

    /// <summary>For example "terrassenplatte", "mauerstein", "rasenkante".</summary>
    public required string Category { get; set; }

    public required string Material { get; set; }

    public decimal LengthCm { get; set; }
    public decimal WidthCm { get; set; }

    /// <summary>Height of a wall or thickness of a slab.</summary>
    public decimal HeightOrThicknessCm { get; set; }

    public Color Color { get; set; }
    public Unit Unit { get; set; }

    /// <summary>Price per <see cref="Unit"/> in EUR.</summary>
    public decimal Price { get; set; }
}
