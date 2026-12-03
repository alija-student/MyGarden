namespace MyGarden.Domain.Entities;

// Fixed value lists of the catalogue (plants and materials).
// The German values used in the CSV files are mapped in Infrastructure/Seeding/CatalogCsv.cs.

public enum PlantType
{
    DeciduousTree,
    Conifer,
    Shrub,
    HedgePlant,
    Rose,
    FloweringPlant,
    Grass,
    Fern,
    GroundCover,
    Climber,
    Herb,
    BogPlant,
}

public enum Color
{
    White,
    Pink,
    Blue,
    Yellow,
    Red,
    Purple,
    Orange,
    Multicolored,
    Grey,
    Anthracite,
    Brown,
    ReddishBrown,
    Rust,
    Silver,
    Black,
    Beige,
}

public enum SunExposure { FullSun, PartialShade, FullShade }

public enum Soil { Fresh, Dry, Moist, Swampy, Water }

public enum Origin
{
    SouthernEurope,
    CentralEurope,
    EasternEurope,
    NorthernEurope,
    Asia,
    NorthAmerica,
    SouthAmerica,
    Africa,
    Australia,
}

/// <summary>What a catalogue price refers to.</summary>
public enum Unit { Piece, SquareMetre, CubicMetre, RunningMetre }
