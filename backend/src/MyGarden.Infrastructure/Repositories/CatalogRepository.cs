using Microsoft.EntityFrameworkCore;
using MyGarden.Application.Catalog;
using MyGarden.Domain.Entities;
using MyGarden.Infrastructure.Persistence;

namespace MyGarden.Infrastructure.Repositories;

/// <summary>Reads the catalogue tables. Sorted so the frontend gets a stable, readable order.</summary>
public class CatalogRepository(MyGardenDbContext db) : ICatalogRepository
{
    public async Task<IReadOnlyList<Plant>> GetPlantsAsync(CancellationToken ct = default) =>
        await db.Plants.AsNoTracking().OrderBy(p => p.CommonName).ThenBy(p => p.Type).ToListAsync(ct);

    public async Task<IReadOnlyList<BulkMaterial>> GetBulkMaterialsAsync(CancellationToken ct = default) =>
        await db.BulkMaterials.AsNoTracking().OrderBy(m => m.Category).ThenBy(m => m.Name).ToListAsync(ct);

    public async Task<IReadOnlyList<GardenObject>> GetGardenObjectsAsync(CancellationToken ct = default) =>
        await db.GardenObjects.AsNoTracking().OrderBy(o => o.Category).ThenBy(o => o.Name).ToListAsync(ct);

    public async Task<IReadOnlyList<Hardscape>> GetHardscapesAsync(CancellationToken ct = default) =>
        await db.Hardscapes.AsNoTracking().OrderBy(h => h.Category).ThenBy(h => h.Name).ToListAsync(ct);
}
