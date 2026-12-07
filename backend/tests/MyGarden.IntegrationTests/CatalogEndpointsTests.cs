using System.Net.Http.Json;
using System.Text.Json;
using MyGarden.Infrastructure;
using MyGarden.Infrastructure.Seeding;

namespace MyGarden.IntegrationTests;

public class CatalogEndpointsTests(MyGardenApiFactory factory) : IClassFixture<MyGardenApiFactory>, IAsyncLifetime
{
    private readonly HttpClient _client = factory.CreateClient();

    // The test database starts empty, so load the real CSV files first (running it twice changes nothing).
    public Task InitializeAsync() => factory.Services.SeedCatalogAsync();

    public Task DisposeAsync() => Task.CompletedTask;

    private static int CsvRows(string file, Func<string, int> count) =>
        count(File.ReadAllText(Path.Combine(CatalogSeeder.DefaultDirectory, file)));

    [Theory]
    [InlineData("/api/plants", CatalogCsv.PlantsFile)]
    [InlineData("/api/bulk-materials", CatalogCsv.BulkMaterialsFile)]
    [InlineData("/api/garden-objects", CatalogCsv.GardenObjectsFile)]
    [InlineData("/api/hardscapes", CatalogCsv.HardscapesFile)]
    public async Task Endpoint_ReturnsEveryRowOfItsCsvFile(string url, string file)
    {
        var expected = file switch
        {
            CatalogCsv.PlantsFile => CsvRows(file, c => CatalogCsv.ReadPlants(c).Count),
            CatalogCsv.BulkMaterialsFile => CsvRows(file, c => CatalogCsv.ReadBulkMaterials(c).Count),
            CatalogCsv.GardenObjectsFile => CsvRows(file, c => CatalogCsv.ReadGardenObjects(c).Count),
            _ => CsvRows(file, c => CatalogCsv.ReadHardscapes(c).Count),
        };

        var items = await _client.GetFromJsonAsync<JsonElement[]>(url);

        Assert.Equal(expected, items!.Length);
    }

    [Fact]
    public async Task Plants_UseCamelCaseNames_AndSendEnumsAsText()
    {
        var plants = await _client.GetFromJsonAsync<JsonElement[]>("/api/plants");

        var first = plants![0];
        Assert.Equal(JsonValueKind.String, first.GetProperty("sun").ValueKind);
        Assert.Equal(JsonValueKind.String, first.GetProperty("type").ValueKind);
        Assert.Equal(JsonValueKind.Number, first.GetProperty("price").ValueKind);
    }
}
