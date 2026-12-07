using MyGarden.Domain.Entities;

namespace MyGarden.Application.Catalog;

/// <summary>Read access to the catalogue tables, implemented in MyGarden.Infrastructure.</summary>
public interface ICatalogRepository
{
    Task<IReadOnlyList<Plant>> GetPlantsAsync(CancellationToken ct = default);
    Task<IReadOnlyList<BulkMaterial>> GetBulkMaterialsAsync(CancellationToken ct = default);
    Task<IReadOnlyList<GardenObject>> GetGardenObjectsAsync(CancellationToken ct = default);
    Task<IReadOnlyList<Hardscape>> GetHardscapesAsync(CancellationToken ct = default);
}
