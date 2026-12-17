using Microsoft.EntityFrameworkCore;
using MyGarden.Application.Gardens;
using MyGarden.Domain.Entities;
using MyGarden.Infrastructure.Persistence;

namespace MyGarden.Infrastructure.Repositories;

public class GardenPlanRepository(MyGardenDbContext db) : IGardenPlanRepository
{
    public Task<Garden?> GetWithPlanAsync(Guid gardenId, CancellationToken ct = default) =>
        db.Gardens.AsNoTracking()
            .Include(g => g.Placements)
            .Include(g => g.Areas)
            .AsSplitQuery()
            .FirstOrDefaultAsync(g => g.Id == gardenId, ct);

    public async Task<bool> AllPlantsExistAsync(IReadOnlyCollection<Guid> plantIds, CancellationToken ct = default) =>
        await db.Plants.CountAsync(p => plantIds.Contains(p.Id), ct) == plantIds.Count;

    public async Task<bool> ReplacePlanAsync(
        Guid gardenId,
        IReadOnlyList<PlantPlacement> placements,
        IReadOnlyList<GardenArea> areas,
        CancellationToken ct = default)
    {
        if (!await db.Gardens.AnyAsync(g => g.Id == gardenId, ct))
            return false;

        db.PlantPlacements.RemoveRange(await db.PlantPlacements.Where(p => p.GardenId == gardenId).ToListAsync(ct));
        db.GardenAreas.RemoveRange(await db.GardenAreas.Where(a => a.GardenId == gardenId).ToListAsync(ct));
        db.PlantPlacements.AddRange(placements);
        db.GardenAreas.AddRange(areas);

        // One SaveChanges is one transaction: if it fails, the old plan is still there.
        await db.SaveChangesAsync(ct);
        return true;
    }
}
