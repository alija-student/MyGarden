using System.Text.Json.Serialization;
using MyGarden.Application;
using MyGarden.Application.Catalog;
using MyGarden.Application.Gardens;
using MyGarden.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();
builder.Services.AddProblemDetails();
// Send enums as text ("FullSun" instead of 0), so the frontend does not depend on their order.
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

var app = builder.Build();

// Containers (docker compose, Leocloud) have nobody to run `dotnet ef database update`.
// Afterwards the catalogue (plants, materials) is loaded from backend/tables/csv.
if (app.Configuration.GetValue<bool>("Database:MigrateOnStartup"))
{
    await app.Services.MigrateDatabaseAsync();
    await app.Services.SeedCatalogAsync();
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi(); // /openapi/v1.json
}

app.UseExceptionHandler();

var api = app.MapGroup("/api");

api.MapGet("/health", () => Results.Ok(new { status = "ok" }));

var gardens = api.MapGroup("/gardens");

gardens.MapGet("/", (IGardenService service, CancellationToken ct) => service.GetAllAsync(ct));

gardens.MapGet("/{id:guid}", async (Guid id, IGardenService service, CancellationToken ct) =>
    await service.GetByIdAsync(id, ct) is { } garden ? Results.Ok(garden) : Results.NotFound());

gardens.MapPost("/", async (CreateGardenRequest request, IGardenService service, CancellationToken ct) =>
{
    try
    {
        var garden = await service.CreateAsync(request, ct);
        return Results.Created($"/api/gardens/{garden.Id}", garden);
    }
    catch (ArgumentException ex)
    {
        return Results.ValidationProblem(new Dictionary<string, string[]> { ["request"] = [ex.Message] });
    }
});

// Everything placed in a garden. PUT replaces the whole plan.
gardens.MapGet("/{id:guid}/plan", async (Guid id, IGardenPlanService service, CancellationToken ct) =>
    await service.GetAsync(id, ct) is { } plan ? Results.Ok(plan) : Results.NotFound());

gardens.MapPut("/{id:guid}/plan", async (Guid id, GardenPlanDto plan, IGardenPlanService service, CancellationToken ct) =>
{
    try
    {
        return await service.SaveAsync(id, plan, ct) ? Results.NoContent() : Results.NotFound();
    }
    catch (ArgumentException ex)
    {
        return Results.ValidationProblem(new Dictionary<string, string[]> { ["plan"] = [ex.Message] });
    }
});

// Catalogue (read-only, filled from backend/tables/csv on startup)
api.MapGet("/plants", (ICatalogService service, CancellationToken ct) => service.GetPlantsAsync(ct));
api.MapGet("/bulk-materials", (ICatalogService service, CancellationToken ct) => service.GetBulkMaterialsAsync(ct));
api.MapGet("/garden-objects", (ICatalogService service, CancellationToken ct) => service.GetGardenObjectsAsync(ct));
api.MapGet("/hardscapes", (ICatalogService service, CancellationToken ct) => service.GetHardscapesAsync(ct));

app.Run();

// Exposes Program to WebApplicationFactory in the integration tests
public partial class Program;
