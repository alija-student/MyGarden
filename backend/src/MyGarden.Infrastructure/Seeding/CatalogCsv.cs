using MyGarden.Domain.Entities;

namespace MyGarden.Infrastructure.Seeding;

/// <summary>
/// Turns the catalogue CSV files from backend/tables/csv into entities.
/// Column names and German values are the ones used in the files; sizes are converted from m to cm.
/// </summary>
internal static class CatalogCsv
{
    public const string PlantsFile = "pflanzen.csv";
    public const string BulkMaterialsFile = "Schüttgut&Substrate.csv";
    public const string GardenObjectsFile = "Zier&Nutzobjekte.csv";
    public const string HardscapesFile = "Mauern&Flächen.csv";

    public static List<Plant> ReadPlants(string content) =>
        CsvParser.Parse(PlantsFile, content).Select(row => new Plant
        {
            ScientificName = row.Text("lateinischername"),
            CommonName = row.Text("deutschername"),
            Type = row.Choice("pflanzentyp", PlantTypes),
            MatureHeightCm = WholeCm(row.Decimal("wuchshöhe")),
            MatureWidthCm = WholeCm(row.Decimal("wuchsbreite")),
            BloomColor = row.Choice("blütenfarbe", Colors),
            BloomMonth = row.Choice("blütezeit", Months),
            Evergreen = row.Choice("immergrün", YesNo),
            Sun = row.Choice("standort", SunExposures),
            Soil = row.Choice("boden", Soils),
            Origin = row.Choice("heimat", Origins),
            InsectFriendly = row.Choice("insektenfreundlich", YesNo),
            Price = row.Decimal("preis"),
        }).ToList();

    public static List<BulkMaterial> ReadBulkMaterials(string content) =>
        CsvParser.Parse(BulkMaterialsFile, content).Select(row => new BulkMaterial
        {
            Name = row.Text("bezeichnung"),
            Category = row.Text("typ"),
            GrainSizeMm = row.Text("koernung_mm"),
            Color = row.Choice("farbe", Colors),
            DensityTonnesPerCubicMetre = row.Decimal("dichte_t_m3"),
            Unit = row.Choice("einheit", Units),
            Price = row.Decimal("preis"),
        }).ToList();

    public static List<GardenObject> ReadGardenObjects(string content) =>
        CsvParser.Parse(GardenObjectsFile, content).Select(row => new GardenObject
        {
            Name = row.Text("bezeichnung"),
            Category = row.Text("typ"),
            Material = row.Text("material"),
            LengthCm = row.Decimal("laenge_m") * 100,
            WidthCm = row.Decimal("breite_m") * 100,
            HeightCm = row.Decimal("hoehe_m") * 100,
            Color = row.Choice("farbe", Colors),
            Unit = row.Choice("einheit", Units),
            Price = row.Decimal("preis"),
        }).ToList();

    public static List<Hardscape> ReadHardscapes(string content) =>
        CsvParser.Parse(HardscapesFile, content).Select(row => new Hardscape
        {
            Name = row.Text("bezeichnung"),
            Category = row.Text("typ"),
            Material = row.Text("material"),
            LengthCm = row.Decimal("laenge_m") * 100,
            WidthCm = row.Decimal("breite_m") * 100,
            HeightOrThicknessCm = row.Decimal("hoehe_staerke_m") * 100,
            Color = row.Choice("farbe", Colors),
            Unit = row.Choice("einheit", Units),
            Price = row.Decimal("preis"),
        }).ToList();

    private static int WholeCm(decimal metres) => (int)Math.Round(metres * 100, MidpointRounding.AwayFromZero);

    // German values as written in the CSV files (case is ignored)

    private static readonly Dictionary<string, PlantType> PlantTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        ["laubgehölz"] = PlantType.DeciduousTree,
        ["nadelgehölz"] = PlantType.Conifer,
        ["sträucher"] = PlantType.Shrub,
        ["heckenpflanzen"] = PlantType.HedgePlant,
        ["rosen"] = PlantType.Rose,
        ["blumenpflanzen"] = PlantType.FloweringPlant,
        ["gräser"] = PlantType.Grass,
        ["farne"] = PlantType.Fern,
        ["bodendecker"] = PlantType.GroundCover,
        ["kletterpflanzen"] = PlantType.Climber,
        ["kräuter"] = PlantType.Herb,
        ["moorbeetpflanzen"] = PlantType.BogPlant,
    };

    private static readonly Dictionary<string, Color> Colors = new(StringComparer.OrdinalIgnoreCase)
    {
        ["weiß"] = Color.White,
        ["rosa"] = Color.Pink,
        ["blau"] = Color.Blue,
        ["gelb"] = Color.Yellow,
        ["rot"] = Color.Red,
        ["lila"] = Color.Purple,
        ["orange"] = Color.Orange,
        ["mehrfärbig"] = Color.Multicolored,
        ["grau"] = Color.Grey,
        ["anthrazit"] = Color.Anthracite,
        ["braun"] = Color.Brown,
        ["rotbraun"] = Color.ReddishBrown,
        ["rost"] = Color.Rust,
        ["silber"] = Color.Silver,
        ["schwarz"] = Color.Black,
        ["beige"] = Color.Beige,
    };

    private static readonly Dictionary<string, int> Months = new(StringComparer.OrdinalIgnoreCase)
    {
        ["jänner"] = 1,
        ["januar"] = 1,
        ["februar"] = 2,
        ["märz"] = 3,
        ["april"] = 4,
        ["mai"] = 5,
        ["juni"] = 6,
        ["juli"] = 7,
        ["august"] = 8,
        ["september"] = 9,
        ["oktober"] = 10,
        ["november"] = 11,
        ["dezember"] = 12,
    };

    private static readonly Dictionary<string, bool> YesNo = new(StringComparer.OrdinalIgnoreCase)
    {
        ["ja"] = true,
        ["nein"] = false,
    };

    private static readonly Dictionary<string, SunExposure> SunExposures = new(StringComparer.OrdinalIgnoreCase)
    {
        ["sonnig"] = SunExposure.FullSun,
        ["halbschatten"] = SunExposure.PartialShade,
        ["schatten"] = SunExposure.FullShade,
    };

    private static readonly Dictionary<string, Soil> Soils = new(StringComparer.OrdinalIgnoreCase)
    {
        ["frisch"] = Soil.Fresh,
        ["trocken"] = Soil.Dry,
        ["feucht"] = Soil.Moist,
        ["sumpfig"] = Soil.Swampy,
        ["wasser"] = Soil.Water,
    };

    private static readonly Dictionary<string, Origin> Origins = new(StringComparer.OrdinalIgnoreCase)
    {
        ["südeuropa"] = Origin.SouthernEurope,
        ["mitteleuropa"] = Origin.CentralEurope,
        ["osteuropa"] = Origin.EasternEurope,
        ["nordeuropa"] = Origin.NorthernEurope,
        ["asien"] = Origin.Asia,
        ["nordamerika"] = Origin.NorthAmerica,
        ["südamerika"] = Origin.SouthAmerica,
        ["afrika"] = Origin.Africa,
        ["australien"] = Origin.Australia,
    };

    private static readonly Dictionary<string, Unit> Units = new(StringComparer.OrdinalIgnoreCase)
    {
        ["stueck"] = Unit.Piece,
        ["m2"] = Unit.SquareMetre,
        ["m3"] = Unit.CubicMetre,
        ["lfm"] = Unit.RunningMetre,
    };
}
