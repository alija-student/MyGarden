using MyGarden.Domain.Entities;
using MyGarden.Infrastructure.Seeding;

namespace MyGarden.UnitTests.Seeding;

public class CatalogCsvTests
{
    private const string PlantHeader =
        "lateinischername;pflanzentyp;deutschername;wuchshöhe;wuchsbreite;blütenfarbe;blütezeit;immergrün;standort;boden;preis;heimat;insektenfreundlich";

    private const string MapleRow =
        "Acer palmatum;laubgehölz;Fächer-Ahorn;4.0;3.5;rot;mai;nein;halbschatten;frisch;39.90;asien;ja";

    [Fact]
    public void ReadPlants_ConvertsValuesToEntity()
    {
        var plant = Assert.Single(CatalogCsv.ReadPlants($"{PlantHeader}\n{MapleRow}"));

        Assert.Equal("Acer palmatum", plant.ScientificName);
        Assert.Equal("Fächer-Ahorn", plant.CommonName);
        Assert.Equal(PlantType.DeciduousTree, plant.Type);
        Assert.Equal(400, plant.MatureHeightCm);
        Assert.Equal(350, plant.MatureWidthCm);
        Assert.Equal(Color.Red, plant.BloomColor);
        Assert.Equal(5, plant.BloomMonth);
        Assert.False(plant.Evergreen);
        Assert.Equal(SunExposure.PartialShade, plant.Sun);
        Assert.Equal(Soil.Fresh, plant.Soil);
        Assert.Equal(Origin.Asia, plant.Origin);
        Assert.True(plant.InsectFriendly);
        Assert.Equal(39.90m, plant.Price);
    }

    [Fact]
    public void Parse_SkipsEmptyLinesAndHandlesWindowsLineEndingsAndBom()
    {
        var content = $"﻿\r\n{PlantHeader}\r\n\r\n{MapleRow}\r\n\r\n";

        Assert.Single(CatalogCsv.ReadPlants(content));
    }

    [Fact]
    public void Parse_IgnoresCaseOfValues()
    {
        var plant = Assert.Single(CatalogCsv.ReadPlants($"{PlantHeader}\n{MapleRow.Replace(";rot;", ";Rot;")}"));

        Assert.Equal(Color.Red, plant.BloomColor);
    }

    [Fact]
    public void UnknownValue_FailsWithFileLineAndColumn()
    {
        var content = $"{PlantHeader}\n{MapleRow.Replace(";rot;", ";türkis;")}";

        var error = Assert.Throws<FormatException>(() => CatalogCsv.ReadPlants(content));

        Assert.StartsWith("pflanzen.csv, line 2: column 'blütenfarbe': unknown value 'türkis'", error.Message);
    }

    [Fact]
    public void DecimalComma_IsRejectedInsteadOfMisread()
    {
        var content = $"{PlantHeader}\n{MapleRow.Replace(";4.0;", ";4,0;")}";

        var error = Assert.Throws<FormatException>(() => CatalogCsv.ReadPlants(content));

        Assert.Contains("column 'wuchshöhe': '4,0' is not a number", error.Message);
    }

    [Fact]
    public void MissingColumn_FailsWithLineNumber()
    {
        var content = $"{PlantHeader}\n{MapleRow[..MapleRow.LastIndexOf(';')]}";

        var error = Assert.Throws<FormatException>(() => CatalogCsv.ReadPlants(content));

        Assert.StartsWith("pflanzen.csv, line 2: expected 13 columns", error.Message);
    }

    [Fact]
    public void ReadGardenObjects_KeepsMillimetrePrecision()
    {
        var content =
            "bezeichnung;typ;material;laenge_m;breite_m;hoehe_m;farbe;einheit;preis\n" +
            "Teichfolie EPDM 1.15mm;teichfolie;kautschuk;1.00;1.00;0.00115;schwarz;m2;6.50";

        var liner = Assert.Single(CatalogCsv.ReadGardenObjects(content));

        Assert.Equal(0.115m, liner.HeightCm);
        Assert.Equal(Unit.SquareMetre, liner.Unit);
    }

    // The real files from backend/tables/csv, copied next to the tests by the build.
    // If one of these fails, the API would not start with that file either.

    private static string SeedFile(string name) => File.ReadAllText(Path.Combine(CatalogSeeder.DefaultDirectory, name));

    [Fact]
    public void RealPlantsFile_CanBeRead() =>
        Assert.NotEmpty(CatalogCsv.ReadPlants(SeedFile(CatalogCsv.PlantsFile)));

    [Fact]
    public void RealBulkMaterialsFile_CanBeRead() =>
        Assert.NotEmpty(CatalogCsv.ReadBulkMaterials(SeedFile(CatalogCsv.BulkMaterialsFile)));

    [Fact]
    public void RealGardenObjectsFile_CanBeRead() =>
        Assert.NotEmpty(CatalogCsv.ReadGardenObjects(SeedFile(CatalogCsv.GardenObjectsFile)));

    [Fact]
    public void RealHardscapesFile_CanBeRead() =>
        Assert.NotEmpty(CatalogCsv.ReadHardscapes(SeedFile(CatalogCsv.HardscapesFile)));
}
