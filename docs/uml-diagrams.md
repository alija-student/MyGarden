# UML Diagrams

## Class diagram – entities

```mermaid
classDiagram
    direction LR

    class Garden {
        +Guid Id
        +string Name
        +int WidthCm
        +int LengthCm
        +DateTimeOffset CreatedAt
        +List~PlantPlacement~ Placements
        +List~GardenArea~ Areas
    }
    class PlantPlacement {
        +Guid Id
        +Guid GardenId
        +Guid PlantId
        +Plant? Plant
        +double XCm
        +double YCm
    }
    class GardenArea {
        +Guid Id
        +Guid GardenId
        +AreaShape Shape
        +AreaKind Kind
        +int SortOrder
        +double XCm
        +double YCm
        +double? WidthCm
        +double? LengthCm
        +double? RadiusCm
        +List~AreaPoint~ Points
    }
    class AreaPoint {
        +double XCm
        +double YCm
    }
    class Plant {
        +Guid Id
        +string ScientificName
        +string CommonName
        +PlantType Type
        +int MatureHeightCm
        +int MatureWidthCm
        +Color BloomColor
        +int BloomMonth
        +bool Evergreen
        +SunExposure Sun
        +Soil Soil
        +Origin Origin
        +bool InsectFriendly
        +decimal Price
    }
    class AreaShape {
        <<enumeration>>
        Rectangle
        Circle
        Polygon
    }
    class AreaKind {
        <<enumeration>>
        Lawn
        Bed
        Pool
        Pond
        Terrace
        Path
    }

    Garden "1" *-- "0..*" PlantPlacement
    Garden "1" *-- "0..*" GardenArea
    GardenArea "1" *-- "0..*" AreaPoint
    PlantPlacement "0..*" --> "1" Plant
    GardenArea --> AreaShape
    GardenArea --> AreaKind
```

The other catalogue entities are not connected to a garden yet:

```mermaid
classDiagram
    class BulkMaterial {
        +Guid Id
        +string Name
        +string Category
        +string GrainSizeMm
        +Color Color
        +decimal DensityTonnesPerCubicMetre
        +Unit Unit
        +decimal Price
    }
    class GardenObject {
        +Guid Id
        +string Name
        +string Category
        +string Material
        +decimal LengthCm
        +decimal WidthCm
        +decimal HeightCm
        +Color Color
        +Unit Unit
        +decimal Price
    }
    class Hardscape {
        +Guid Id
        +string Name
        +string Category
        +string Material
        +decimal LengthCm
        +decimal WidthCm
        +decimal HeightOrThicknessCm
        +Color Color
        +Unit Unit
        +decimal Price
    }
```

The values of all catalogue enums (`PlantType`, `Color`, `Soil`, `Unit`, ...) are in
`backend/src/MyGarden.Domain/Entities/CatalogEnums.cs`.

## Class diagram – services and repositories

```mermaid
classDiagram
    direction LR

    class IGardenService {
        <<interface>>
        +GetAllAsync() IReadOnlyList~GardenDto~
        +GetByIdAsync(Guid id) GardenDto?
        +CreateAsync(CreateGardenRequest request) GardenDto
    }
    class IGardenPlanService {
        <<interface>>
        +GetAsync(Guid gardenId) GardenPlanDto?
        +SaveAsync(Guid gardenId, GardenPlanDto plan) bool
    }
    class ICatalogService {
        <<interface>>
        +GetPlantsAsync() IReadOnlyList~PlantDto~
        +GetBulkMaterialsAsync() IReadOnlyList~BulkMaterialDto~
        +GetGardenObjectsAsync() IReadOnlyList~GardenObjectDto~
        +GetHardscapesAsync() IReadOnlyList~HardscapeDto~
    }
    class IGardenRepository {
        <<interface>>
        +GetAllAsync() IReadOnlyList~Garden~
        +GetByIdAsync(Guid id) Garden?
        +AddAsync(Garden garden)
    }
    class IGardenPlanRepository {
        <<interface>>
        +GetWithPlanAsync(Guid gardenId) Garden?
        +AllPlantsExistAsync(plantIds) bool
        +ReplacePlanAsync(Guid gardenId, placements, areas) bool
    }
    class ICatalogRepository {
        <<interface>>
        +GetPlantsAsync() IReadOnlyList~Plant~
        +GetBulkMaterialsAsync() IReadOnlyList~BulkMaterial~
        +GetGardenObjectsAsync() IReadOnlyList~GardenObject~
        +GetHardscapesAsync() IReadOnlyList~Hardscape~
    }

    IGardenService <|.. GardenService
    IGardenPlanService <|.. GardenPlanService
    ICatalogService <|.. CatalogService
    GardenService --> IGardenRepository
    GardenPlanService --> IGardenPlanRepository
    CatalogService --> ICatalogRepository
    IGardenRepository <|.. GardenRepository
    IGardenPlanRepository <|.. GardenPlanRepository
    ICatalogRepository <|.. CatalogRepository
    GardenRepository --> MyGardenDbContext
    GardenPlanRepository --> MyGardenDbContext
    CatalogRepository --> MyGardenDbContext
```

## Component diagram – frontend

```mermaid
flowchart TB
    App["App<br/>(navigation + router outlet)"]
    App --> Home["Home<br/>route /"]
    App --> GardenList["GardenList<br/>route /gardens"]
    App --> Katalog["KatalogComponent<br/>route /katalog"]
    App --> Planner["PlannerComponent<br/>route /planner/:id"]
    GardenList --> GardenApi
    Planner --> GardenApi
    Planner --> CatalogApi
    Planner --> Konva["Konva<br/>Stage → Layers → Shapes"]
    Katalog --> Csv["public/pflanzen.csv"]
    GardenApi["GardenApi<br/>(HttpClient)"] --> Interceptor["apiErrorInterceptor"]
    CatalogApi["CatalogApi<br/>(HttpClient)"] --> Interceptor
    Interceptor --> Backend[("REST API /api")]
```

`GardenCanvas` (route `/gardens/:id`) is the first prototype. No page links to it any more.

## Sequence diagram – create a garden

```mermaid
sequenceDiagram
    actor G as Gardener
    participant L as GardenList (Angular)
    participant N as nginx
    participant E as POST /api/gardens
    participant S as GardenService
    participant R as GardenRepository
    participant D as PostgreSQL

    G->>L: enter name and size, click "Create garden"
    L->>N: POST /api/gardens {name, widthCm, lengthCm}
    N->>E: proxy request
    E->>S: CreateAsync(request)
    alt invalid input
        S-->>E: ArgumentException
        E-->>L: 400 validation problem
    else valid
        S->>R: AddAsync(garden)
        R->>D: INSERT INTO "Gardens"
        D-->>R: ok
        S-->>E: GardenDto
        E-->>L: 201 Created + GardenDto
        L->>N: GET /api/gardens
        N-->>L: updated list
        L-->>G: shows the new garden
    end
```

## Sequence diagram – save a garden plan

```mermaid
sequenceDiagram
    actor G as Gardener
    participant P as PlannerComponent (Angular)
    participant E as PUT /api/gardens/{id}/plan
    participant S as GardenPlanService
    participant R as GardenPlanRepository
    participant D as PostgreSQL

    G->>P: place plants, draw areas, click "Speichern"
    P->>E: all plants and areas (sizes in cm)
    E->>S: SaveAsync(gardenId, plan)
    alt invalid area or unknown plant
        S-->>E: ArgumentException
        E-->>P: 400 validation problem
        P-->>G: "Speichern fehlgeschlagen", the old plan stays
    else valid
        S->>R: ReplacePlanAsync(gardenId, placements, areas)
        R->>D: one transaction: delete old rows, insert new rows
        D-->>R: ok
        S-->>E: true (false if the garden does not exist, then 404)
        E-->>P: 204 No Content
        P-->>G: "Alles gespeichert"
    end
```

## Deployment diagram – Leocloud

```mermaid
flowchart TB
    user["Browser"] -- "HTTPS" --> ingress

    subgraph leocloud["Leocloud – Kubernetes namespace"]
        ingress["Ingress mygarden<br/>host: LEOCLOUD_HOST"]
        ingress --> websvc["Service web :80"]
        websvc --> webpod["Pod web<br/>nginx + Angular build"]
        webpod -- "/api/" --> apisvc["Service api :8080"]
        apisvc --> apipod["Pod api<br/>ASP.NET Core"]
        apipod --> dbsvc["Service db :5432"]
        dbsvc --> dbpod["Pod db<br/>PostgreSQL 17"]
        dbpod --- pvc[("PVC mygarden-db-data<br/>1 Gi")]
        secret["Secret mygarden-db"] -.-> apipod
        secret -.-> dbpod
    end

    ghcr[("ghcr.io<br/>mygarden-api, mygarden-web")] -. "image pull" .-> webpod
    ghcr -. "image pull" .-> apipod
```
