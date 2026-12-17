using MyGarden.Domain.Entities;

namespace MyGarden.Application.Gardens;

/// <summary>Stores what is placed in a garden, implemented in MyGarden.Infrastructure.</summary>
public interface IGardenPlanRepository
{
    Task<Garden?> GetWithPlanAsync(Guid gardenId, CancellationToken ct = default);
    Task<bool> AllPlantsExistAsync(IReadOnlyCollection<Guid> plantIds, CancellationToken ct = default);

    /// <summary>Swaps the old plan for the new one in one transaction. Returns false if the garden does not exist.</summary>
    Task<bool> ReplacePlanAsync(
        Guid gardenId,
        IReadOnlyList<PlantPlacement> placements,
        IReadOnlyList<GardenArea> areas,
        CancellationToken ct = default);
}
