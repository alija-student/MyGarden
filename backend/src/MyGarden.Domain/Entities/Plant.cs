namespace MyGarden.Domain.Entities;

/// <summary>
/// A plant species from the catalogue (backend/tables/csv/pflanzen.csv).
/// The same species can appear twice with a different <see cref="Type"/>, e.g. as a tree and as a hedge.
/// </summary>
public class Plant
{
    public Guid Id { get; set; }
    public required string ScientificName { get; set; }
    public required string CommonName { get; set; }
    public PlantType Type { get; set; }

    public int MatureHeightCm { get; set; }

    /// <summary>Also the space the plant needs on the garden plan.</summary>
    public int MatureWidthCm { get; set; }

    public Color BloomColor { get; set; }

    /// <summary>Month the plant starts flowering: 1 = January … 12 = December.</summary>
    public int BloomMonth { get; set; }

    public bool Evergreen { get; set; }
    public SunExposure Sun { get; set; }
    public Soil Soil { get; set; }
    public Origin Origin { get; set; }
    public bool InsectFriendly { get; set; }

    /// <summary>Price per plant in EUR.</summary>
    public decimal Price { get; set; }
}
