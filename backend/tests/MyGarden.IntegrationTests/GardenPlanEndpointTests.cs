using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using MyGarden.Application.Catalog;
using MyGarden.Application.Gardens;
using MyGarden.Domain.Entities;
using MyGarden.Infrastructure;

namespace MyGarden.IntegrationTests;

public class GardenPlanEndpointTests(MyGardenApiFactory factory) : IClassFixture<MyGardenApiFactory>, IAsyncLifetime
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
    };

    private readonly HttpClient _client = factory.CreateClient();

    public Task InitializeAsync() => factory.Services.SeedCatalogAsync();

    public Task DisposeAsync() => Task.CompletedTask;

    private static GardenAreaDto Rectangle(AreaKind kind, double width = 200) =>
        new(AreaShape.Rectangle, kind, 10, 20, width, 150, null, null);

    private async Task<string> CreateGardenAsync()
    {
        var response = await _client.PostAsJsonAsync("/api/gardens", new CreateGardenRequest("Plan", 1000, 800));
        var garden = await response.Content.ReadFromJsonAsync<GardenDto>(Json);
        return $"/api/gardens/{garden!.Id}/plan";
    }

    private async Task<Guid> AnyPlantIdAsync() =>
        (await _client.GetFromJsonAsync<PlantDto[]>("/api/plants", Json))![0].Id;

    [Fact]
    public async Task NewGarden_HasAnEmptyPlan()
    {
        var plan = await _client.GetFromJsonAsync<GardenPlanDto>(await CreateGardenAsync(), Json);

        Assert.Empty(plan!.Plants);
        Assert.Empty(plan.Areas);
    }

    [Fact]
    public async Task SavedPlan_IsReturnedUnchanged()
    {
        var url = await CreateGardenAsync();
        var plantId = await AnyPlantIdAsync();
        var circle = new GardenAreaDto(AreaShape.Circle, AreaKind.Pond, 300, 300, null, null, 75.5, null);
        var polygon = new GardenAreaDto(
            AreaShape.Polygon, AreaKind.Bed, 0, 0, null, null, null, [new(0, 0), new(100, 0), new(50, 80.5)]);

        var save = await _client.PutAsJsonAsync(
            url, new GardenPlanDto([new(plantId, 150.5, 250)], [Rectangle(AreaKind.Pool), circle, polygon]), Json);
        var plan = await _client.GetFromJsonAsync<GardenPlanDto>(url, Json);

        Assert.Equal(HttpStatusCode.NoContent, save.StatusCode);
        Assert.Equal(new PlacedPlantDto(plantId, 150.5, 250), Assert.Single(plan!.Plants));
        Assert.Equal([AreaKind.Pool, AreaKind.Pond, AreaKind.Bed], plan.Areas.Select(a => a.Kind));
        Assert.Equal(200, plan.Areas[0].WidthCm);
        Assert.Equal(75.5, plan.Areas[1].RadiusCm);
        Assert.Equal(polygon.Points, plan.Areas[2].Points);
    }

    [Fact]
    public async Task SavingAgain_ReplacesTheOldPlan()
    {
        var url = await CreateGardenAsync();
        var plantId = await AnyPlantIdAsync();
        await _client.PutAsJsonAsync(
            url, new GardenPlanDto([new(plantId, 1, 1), new(plantId, 2, 2)], [Rectangle(AreaKind.Lawn)]), Json);

        await _client.PutAsJsonAsync(url, new GardenPlanDto([new(plantId, 3, 3)], []), Json);
        var plan = await _client.GetFromJsonAsync<GardenPlanDto>(url, Json);

        Assert.Equal(3, Assert.Single(plan!.Plants).XCm);
        Assert.Empty(plan.Areas);
    }

    [Fact]
    public async Task InvalidPlan_IsRejected_AndTheOldPlanStays()
    {
        var url = await CreateGardenAsync();
        await _client.PutAsJsonAsync(url, new GardenPlanDto([], [Rectangle(AreaKind.Lawn)]), Json);

        var badArea = await _client.PutAsJsonAsync(url, new GardenPlanDto([], [Rectangle(AreaKind.Bed, 0)]), Json);
        var badPlant = await _client.PutAsJsonAsync(url, new GardenPlanDto([new(Guid.NewGuid(), 1, 1)], []), Json);
        var plan = await _client.GetFromJsonAsync<GardenPlanDto>(url, Json);

        Assert.Equal(HttpStatusCode.BadRequest, badArea.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, badPlant.StatusCode);
        Assert.Equal(AreaKind.Lawn, Assert.Single(plan!.Areas).Kind);
    }

    [Fact]
    public async Task UnknownGarden_ReturnsNotFound()
    {
        var url = $"/api/gardens/{Guid.NewGuid()}/plan";

        var get = await _client.GetAsync(url);
        var put = await _client.PutAsJsonAsync(url, new GardenPlanDto([], [Rectangle(AreaKind.Lawn)]), Json);

        Assert.Equal(HttpStatusCode.NotFound, get.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, put.StatusCode);
    }
}
