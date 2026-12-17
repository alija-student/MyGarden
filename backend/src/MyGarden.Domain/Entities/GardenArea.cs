namespace MyGarden.Domain.Entities;

public enum AreaShape
{
    Rectangle,
    Circle,
    Polygon,
}

public enum AreaKind
{
    Lawn,
    Bed,
    Pool,
    Pond,
    Terrace,
    Path,
}

/// <summary>An area drawn on a garden plan, e.g. a lawn or a pool. All sizes are in centimetres.</summary>
public class GardenArea
{
    public Guid Id { get; set; }
    public Guid GardenId { get; set; }
    public AreaShape Shape { get; set; }
    public AreaKind Kind { get; set; }

    /// <summary>Drawing order: areas with a higher number lie on top.</summary>
    public int SortOrder { get; set; }

    /// <summary>Rectangle: top-left corner. Circle: centre. Polygon: 0, its position is in <see cref="Points"/>.</summary>
    public double XCm { get; set; }
    public double YCm { get; set; }

    /// <summary>Only for rectangles.</summary>
    public double? WidthCm { get; set; }
    public double? LengthCm { get; set; }

    /// <summary>Only for circles.</summary>
    public double? RadiusCm { get; set; }

    /// <summary>Only for polygons: the corners in drawing order, stored as JSON.</summary>
    public List<AreaPoint> Points { get; set; } = [];
}

public class AreaPoint
{
    public double XCm { get; set; }
    public double YCm { get; set; }
}
