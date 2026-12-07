using MyGarden.Domain.Entities;

namespace MyGarden.Application.Catalog;

// What the frontend receives from the catalogue endpoints. Enums are sent as text, for example "FullSun".

public record PlantDto(
    Guid Id,
    string ScientificName,
    string CommonName,
    PlantType Type,
    int MatureHeightCm,
    int MatureWidthCm,
    Color BloomColor,
    int BloomMonth,
    bool Evergreen,
    SunExposure Sun,
    Soil Soil,
    Origin Origin,
    bool InsectFriendly,
    decimal Price);

public record BulkMaterialDto(
    Guid Id,
    string Name,
    string Category,
    string GrainSizeMm,
    Color Color,
    decimal DensityTonnesPerCubicMetre,
    Unit Unit,
    decimal Price);

public record GardenObjectDto(
    Guid Id,
    string Name,
    string Category,
    string Material,
    decimal LengthCm,
    decimal WidthCm,
    decimal HeightCm,
    Color Color,
    Unit Unit,
    decimal Price);

public record HardscapeDto(
    Guid Id,
    string Name,
    string Category,
    string Material,
    decimal LengthCm,
    decimal WidthCm,
    decimal HeightOrThicknessCm,
    Color Color,
    Unit Unit,
    decimal Price);
