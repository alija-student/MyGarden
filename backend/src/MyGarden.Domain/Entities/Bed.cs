namespace MyGarden.Domain.Entities;

/// <summary>A rectangular bed within a garden.</summary>
public class Bed
{
    public Guid Id { get; set; }

    public required string Name { get; set; }

    // Position relative to the top-left corner of the garden (cm).
    public int PositionXcm { get; set; }
    public int PositionYcm { get; set; }

    // Dimensions (cm).
    public int WidthCm { get; set; }
    public int LengthCm { get; set; }

    // Relationship to the owning garden.
    public Guid GardenId { get; set; }
    public Garden Garden { get; set; } = null!;
}
