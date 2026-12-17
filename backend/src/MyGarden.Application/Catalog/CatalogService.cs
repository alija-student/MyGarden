using MyGarden.Domain.Entities;

namespace MyGarden.Application.Catalog;

/// <summary>The catalogue is read-only: its rows come from the CSV files in backend/tables/csv.</summary>
public interface ICatalogService
{
    Task<IReadOnlyList<PlantDto>> GetPlantsAsync(CancellationToken ct = default);
    Task<IReadOnlyList<BulkMaterialDto>> GetBulkMaterialsAsync(CancellationToken ct = default);
    Task<IReadOnlyList<GardenObjectDto>> GetGardenObjectsAsync(CancellationToken ct = default);
    Task<IReadOnlyList<HardscapeDto>> GetHardscapesAsync(CancellationToken ct = default);
}

public class CatalogService(ICatalogRepository repository) : ICatalogService
{
    public async Task<IReadOnlyList<PlantDto>> GetPlantsAsync(CancellationToken ct = default) =>
        (await repository.GetPlantsAsync(ct)).Select(ToDto).ToList();

    public async Task<IReadOnlyList<BulkMaterialDto>> GetBulkMaterialsAsync(CancellationToken ct = default) =>
        (await repository.GetBulkMaterialsAsync(ct)).Select(ToDto).ToList();

    public async Task<IReadOnlyList<GardenObjectDto>> GetGardenObjectsAsync(CancellationToken ct = default) =>
        (await repository.GetGardenObjectsAsync(ct)).Select(ToDto).ToList();

    public async Task<IReadOnlyList<HardscapeDto>> GetHardscapesAsync(CancellationToken ct = default) =>
        (await repository.GetHardscapesAsync(ct)).Select(ToDto).ToList();

    private static PlantDto ToDto(Plant p) => new(
        p.Id, p.ScientificName, p.CommonName, p.Type, p.MatureHeightCm, p.MatureWidthCm, p.BloomColor,
        p.BloomMonth, p.Evergreen, p.Sun, p.Soil, p.Origin, p.InsectFriendly, p.Price);

    private static BulkMaterialDto ToDto(BulkMaterial m) => new(
        m.Id, m.Name, m.Category, m.GrainSizeMm, m.Color, m.DensityTonnesPerCubicMetre, m.Unit, m.Price);

    private static GardenObjectDto ToDto(GardenObject o) => new(
        o.Id, o.Name, o.Category, o.Material, o.LengthCm, o.WidthCm, o.HeightCm, o.Color, o.Unit, o.Price);

    private static HardscapeDto ToDto(Hardscape h) => new(
        h.Id, h.Name, h.Category, h.Material, h.LengthCm, h.WidthCm, h.HeightOrThicknessCm, h.Color, h.Unit, h.Price);
}
