using MyGarden.Domain.Entities;

namespace MyGarden.Application.Gardens;

/// <summary>Everything placed in a garden. Saving replaces the whole plan.</summary>
public record GardenPlanDto(IReadOnlyList<PlacedPlantDto> Plants, IReadOnlyList<GardenAreaDto> Areas);

public record PlacedPlantDto(Guid PlantId, double XCm, double YCm);

public record GardenAreaDto(
    AreaShape Shape,
    AreaKind Kind,
    double XCm,
    double YCm,
    double? WidthCm,
    double? LengthCm,
    double? RadiusCm,
    IReadOnlyList<AreaPointDto>? Points);

public record AreaPointDto(double XCm, double YCm);
