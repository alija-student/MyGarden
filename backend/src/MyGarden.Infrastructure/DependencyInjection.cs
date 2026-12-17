using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using MyGarden.Application.Catalog;
using MyGarden.Application.Gardens;
using MyGarden.Infrastructure.Persistence;
using MyGarden.Infrastructure.Repositories;
using MyGarden.Infrastructure.Seeding;

namespace MyGarden.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("Default")
            ?? throw new InvalidOperationException("Connection string 'Default' is not configured.");

        services.AddDbContext<MyGardenDbContext>(options => options.UseNpgsql(connectionString));
        services.AddScoped<IGardenRepository, GardenRepository>();
        services.AddScoped<IGardenPlanRepository, GardenPlanRepository>();
        services.AddScoped<ICatalogRepository, CatalogRepository>();
        return services;
    }

    /// <summary>Applies pending EF Core migrations (EF takes a database lock, so parallel replicas are safe).</summary>
    public static async Task MigrateDatabaseAsync(this IServiceProvider services, CancellationToken ct = default)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<MyGardenDbContext>();
        await db.Database.MigrateAsync(ct);
    }

    /// <summary>Loads the catalogue CSV files (backend/tables/csv) into the database; see <see cref="CatalogSeeder"/>.</summary>
    public static async Task SeedCatalogAsync(this IServiceProvider services, CancellationToken ct = default)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<MyGardenDbContext>();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger<CatalogSeeder>();
        await new CatalogSeeder(db, logger).SeedAsync(CatalogSeeder.DefaultDirectory, ct);
    }
}
