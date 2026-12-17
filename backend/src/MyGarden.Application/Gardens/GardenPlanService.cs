using MyGarden.Domain.Entities;

namespace MyGarden.Application.Gardens;

public interface IGardenPlanService
{
    /// <summary>Returns null if the garden does not exist.</summary>
    Task<GardenPlanDto?> GetAsync(Guid gardenId, CancellationToken ct = default);

    /// <summary>Replaces the saved plan. Returns false if the garden does not exist.</summary>
    Task<bool> SaveAsync(Guid gardenId, GardenPlanDto plan, CancellationToken ct = default);
}

public class GardenPlanService(IGardenPlanRepository repository) : IGardenPlanService
{
    public async Task<GardenPlanDto?> GetAsync(Guid gardenId, CancellationToken ct = default)
    {
        var garden = await repository.GetWithPlanAsync(gardenId, ct);
        if (garden is null)
            return null;

        return new GardenPlanDto(
            garden.Placements.Select(p => new PlacedPlantDto(p.PlantId, p.XCm, p.YCm)).ToList(),
            garden.Areas.OrderBy(a => a.SortOrder).Select(ToDto).ToList());
    }

    public async Task<bool> SaveAsync(Guid gardenId, GardenPlanDto plan, CancellationToken ct = default)
    {
        if (plan.Plants is null || plan.Areas is null)
            throw new ArgumentException("Plants and areas are required.", nameof(plan));
        foreach (var area in plan.Areas)
            Validate(area);

        var plantIds = plan.Plants.Select(p => p.PlantId).Distinct().ToList();
        if (!await repository.AllPlantsExistAsync(plantIds, ct))
            throw new ArgumentException("The plan contains a plant that is not in the catalogue.", nameof(plan));

        var placements = plan.Plants
            .Select(p => new PlantPlacement
            {
                Id = Guid.NewGuid(),
                GardenId = gardenId,
                PlantId = p.PlantId,
                XCm = p.XCm,
                YCm = p.YCm,
            })
            .ToList();
        var areas = plan.Areas.Select((a, index) => ToEntity(gardenId, a, index)).ToList();

        return await repository.ReplacePlanAsync(gardenId, placements, areas, ct);
    }

    private static void Validate(GardenAreaDto area)
    {
        var valid = area.Shape switch
        {
            AreaShape.Rectangle => area.WidthCm > 0 && area.LengthCm > 0,
            AreaShape.Circle => area.RadiusCm > 0,
            AreaShape.Polygon => area.Points?.Count >= 3,
            _ => false,
        };

        if (!valid || !Enum.IsDefined(area.Kind))
            throw new ArgumentException($"Invalid area: {area.Shape}, {area.Kind}.", nameof(area));
    }

    private static GardenArea ToEntity(Guid gardenId, GardenAreaDto a, int sortOrder) => new()
    {
        Id = Guid.NewGuid(),
        GardenId = gardenId,
        Shape = a.Shape,
        Kind = a.Kind,
        SortOrder = sortOrder,
        XCm = a.XCm,
        YCm = a.YCm,
        WidthCm = a.Shape == AreaShape.Rectangle ? a.WidthCm : null,
        LengthCm = a.Shape == AreaShape.Rectangle ? a.LengthCm : null,
        RadiusCm = a.Shape == AreaShape.Circle ? a.RadiusCm : null,
        Points = a.Shape == AreaShape.Polygon
            ? a.Points!.Select(p => new AreaPoint { XCm = p.XCm, YCm = p.YCm }).ToList()
            : [],
    };

    private static GardenAreaDto ToDto(GardenArea a) => new(
        a.Shape, a.Kind, a.XCm, a.YCm, a.WidthCm, a.LengthCm, a.RadiusCm,
        a.Points.Select(p => new AreaPointDto(p.XCm, p.YCm)).ToList());
}
