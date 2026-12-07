using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using MyGarden.Infrastructure.Persistence;
using MyGarden.Infrastructure.Seeding;

namespace MyGarden.IntegrationTests;

public class CatalogSeedingTests(MyGardenApiFactory factory) : IClassFixture<MyGardenApiFactory>
{
    private static string RealFile(string name) => File.ReadAllText(Path.Combine(CatalogSeeder.DefaultDirectory, name));

    private async Task SeedAsync(string directory)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<MyGardenDbContext>();
        await new CatalogSeeder(db, NullLogger.Instance).SeedAsync(directory);
    }

    private MyGardenDbContext NewDb() =>
        factory.Services.CreateScope().ServiceProvider.GetRequiredService<MyGardenDbContext>();

    [Fact]
    public async Task Seeding_LoadsEveryRowOfEveryFile_AndRunningItAgainAddsNothing()
    {
        await SeedAsync(CatalogSeeder.DefaultDirectory);
        await SeedAsync(CatalogSeeder.DefaultDirectory);

        await using var db = NewDb();
        Assert.Equal(CatalogCsv.ReadPlants(RealFile(CatalogCsv.PlantsFile)).Count, await db.Plants.CountAsync());
        Assert.Equal(CatalogCsv.ReadBulkMaterials(RealFile(CatalogCsv.BulkMaterialsFile)).Count, await db.BulkMaterials.CountAsync());
        Assert.Equal(CatalogCsv.ReadGardenObjects(RealFile(CatalogCsv.GardenObjectsFile)).Count, await db.GardenObjects.CountAsync());
        Assert.Equal(CatalogCsv.ReadHardscapes(RealFile(CatalogCsv.HardscapesFile)).Count, await db.Hardscapes.CountAsync());
    }

    [Fact]
    public async Task ChangedCsvValue_UpdatesTheRow_AndKeepsItsId()
    {
        await SeedAsync(CatalogSeeder.DefaultDirectory);
        Guid idBefore;
        await using (var db = NewDb())
        {
            idBefore = (await db.Plants.SingleAsync(p => p.CommonName == "Fächer-Ahorn")).Id;
        }

        // Same files, but the maple's price changed from 39.90 to 45.00
        var changed = Directory.CreateTempSubdirectory("mygarden-seed-");
        try
        {
            foreach (var file in Directory.GetFiles(CatalogSeeder.DefaultDirectory))
            {
                File.Copy(file, Path.Combine(changed.FullName, Path.GetFileName(file)));
            }
            var plantsPath = Path.Combine(changed.FullName, CatalogCsv.PlantsFile);
            File.WriteAllText(plantsPath, File.ReadAllText(plantsPath).Replace(
                "Acer palmatum;laubgehölz;Fächer-Ahorn;4.0;3.5;rot;mai;nein;halbschatten;frisch;39.90;",
                "Acer palmatum;laubgehölz;Fächer-Ahorn;4.0;3.5;rot;mai;nein;halbschatten;frisch;45.00;"));

            await SeedAsync(changed.FullName);
        }
        finally
        {
            changed.Delete(recursive: true);
        }

        await using var after = NewDb();
        var maple = await after.Plants.SingleAsync(p => p.CommonName == "Fächer-Ahorn");
        Assert.Equal(45.00m, maple.Price);
        Assert.Equal(idBefore, maple.Id);
    }
}
