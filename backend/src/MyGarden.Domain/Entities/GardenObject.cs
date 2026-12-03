namespace MyGarden.Domain.Entities;

/// <summary>Raised beds, ponds, planters, statues … (backend/tables/csv/Zier&amp;Nutzobjekte.csv).</summary>
public class GardenObject
{
    public Guid Id { get; set; }
    public required string Name { get; set; }

    /// <summary>For example "hochbeet", "teichbecken", "statue".</summary>
    public required string Category { get; set; }

    public required string Material { get; set; }

    public decimal LengthCm { get; set; }
    public decimal WidthCm { get; set; }
    public decimal HeightCm { get; set; }

    public Color Color { get; set; }
    public Unit Unit { get; set; }

    /// <summary>Price per <see cref="Unit"/> in EUR.</summary>
    public decimal Price { get; set; }
}
