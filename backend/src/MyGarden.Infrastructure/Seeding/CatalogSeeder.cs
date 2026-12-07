using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using MyGarden.Infrastructure.Persistence;

namespace MyGarden.Infrastructure.Seeding;

/// <summary>
/// Loads the catalogue CSV files (backend/tables/csv) into the database:
/// adds new rows and updates changed ones. It never deletes, because a plant may already be placed in a garden.
/// Everything is saved in one transaction, so a bad file changes nothing.
/// </summary>
internal sealed class CatalogSeeder(MyGardenDbContext db, ILogger logger)
{
    /// <summary>Folder next to the API's dll; the build copies the CSV files there (see MyGarden.Infrastructure.csproj).</summary>
    public static string DefaultDirectory => Path.Combine(AppContext.BaseDirectory, "SeedData");

    public async Task SeedAsync(string directory, CancellationToken ct = default)
    {
        await UpsertAsync(db.Plants, CatalogCsv.ReadPlants(Read(directory, CatalogCsv.PlantsFile)),
            p => (p.ScientificName, p.Type), ct);
        await UpsertAsync(db.BulkMaterials, CatalogCsv.ReadBulkMaterials(Read(directory, CatalogCsv.BulkMaterialsFile)),
            m => m.Name, ct);
        await UpsertAsync(db.GardenObjects, CatalogCsv.ReadGardenObjects(Read(directory, CatalogCsv.GardenObjectsFile)),
            o => o.Name, ct);
        await UpsertAsync(db.Hardscapes, CatalogCsv.ReadHardscapes(Read(directory, CatalogCsv.HardscapesFile)),
            h => h.Name, ct);

        await db.SaveChangesAsync(ct);
    }

    private static string Read(string directory, string fileName)
    {
        var path = Path.Combine(directory, fileName);
        return File.Exists(path)
            ? File.ReadAllText(path)
            : throw new FileNotFoundException($"Catalogue file '{fileName}' not found in '{directory}'.", path);
    }

    private async Task UpsertAsync<T, TKey>(DbSet<T> table, List<T> rows, Func<T, TKey> key, CancellationToken ct)
        where T : class
        where TKey : notnull
    {
        var duplicate = rows.GroupBy(key).FirstOrDefault(g => g.Count() > 1);
        if (duplicate is not null)
        {
            throw new InvalidOperationException(
                $"{typeof(T).Name} '{duplicate.Key}' appears more than once in its CSV file.");
        }

        var existing = (await table.ToListAsync(ct)).ToDictionary(key);
        int added = 0, updated = 0;

        foreach (var row in rows)
        {
            if (!existing.TryGetValue(key(row), out var current))
            {
                table.Add(row);
                added++;
                continue;
            }

            // Copy the CSV values onto the stored row, but keep its id so garden placements stay linked
            var entry = db.Entry(current);
            var values = db.Entry(row).CurrentValues.Clone();
            values["Id"] = entry.Property("Id").CurrentValue;
            entry.CurrentValues.SetValues(values);

            if (entry.State == EntityState.Modified)
            {
                updated++;
            }
        }

        logger.LogInformation("Catalogue {Table}: {Added} added, {Updated} updated, {Total} rows in the CSV file",
            typeof(T).Name, added, updated, rows.Count);
    }
}
