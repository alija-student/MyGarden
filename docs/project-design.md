# Project Design – MyGarden

## Overview

MyGarden is a single-page web application. An Angular frontend talks to a REST API
(ASP.NET Core Minimal API), which stores its data in PostgreSQL through Entity Framework Core.
All parts run in containers: locally with Docker Compose, in production on Leocloud (Kubernetes).

```mermaid
flowchart LR
    browser["Browser<br/>Angular SPA"] -- "HTTPS" --> web["web<br/>nginx"]
    web -- "/api/*" --> api["api<br/>ASP.NET Core 10"]
    api -- "EF Core / Npgsql" --> db[("db<br/>PostgreSQL 17")]
```

## Technology decisions

| Area | Choice | Reason |
|---|---|---|
| Backend | ASP.NET Core 10 Minimal API | Required/preferred technology from POSE classes; little boilerplate for a REST API |
| Data access | Entity Framework Core 10 + Npgsql | Preferred technology; migrations keep the schema in the repository |
| Database | PostgreSQL 17 | Preferred technology; free, runs well in containers |
| Frontend | Angular 22 (standalone components, signals) | Required |
| Canvas | Konva | Canvas library with drag and drop, layers and hit detection |
| Unit tests | xUnit (backend), Vitest (frontend) | |
| Integration tests | xUnit + Testcontainers | Tests run against a real PostgreSQL, including all migrations |
| E2E tests | Playwright | Tests the full stack in a real browser |
| System tests | Markdown list ([system-tests.md](system-tests.md)) | Simple, versioned with the code |
| CI/CD | GitHub Actions | Required |
| Hosting | Leocloud (Kubernetes), images in GitHub Container Registry | Required/offered by the school |

## Backend architecture

The backend uses a layered ("clean") architecture. Dependencies only point inwards:

```mermaid
flowchart TB
    Api["MyGarden.Api<br/>endpoints, configuration"] --> Application
    Api --> Infrastructure
    Infrastructure["MyGarden.Infrastructure<br/>DbContext, migrations, repositories"] --> Application
    Application["MyGarden.Application<br/>services, DTOs, repository interfaces"] --> Domain["MyGarden.Domain<br/>entities"]
```

- **Domain** – entities (`Garden`, `PlantPlacement`, `GardenArea` and the catalogue: `Plant`,
  `BulkMaterial`, `GardenObject`, `Hardscape`), no dependencies.
- **Application** – use-case logic and validation (`GardenService`, `GardenPlanService`, `CatalogService`), DTOs, and interfaces
  such as `IGardenRepository`. Unit-tested without a database.
- **Infrastructure** – implements the interfaces with EF Core.
- **Api** – maps HTTP endpoints to services, configures dependency injection.

## REST API

Base path: `/api`. Errors use RFC 9457 problem details.

| Method | Path | Description | Responses |
|---|---|---|---|
| GET | `/api/health` | Health check (used by Kubernetes probes and CI) | 200 |
| GET | `/api/gardens` | All gardens, sorted by name | 200 |
| GET | `/api/gardens/{id}` | One garden | 200, 404 |
| POST | `/api/gardens` | Create a garden `{ name, widthCm, lengthCm }` | 201, 400 |
| GET | `/api/gardens/{id}/plan` | Everything placed in a garden `{ plants, areas }` | 200, 404 |
| PUT | `/api/gardens/{id}/plan` | Replace the whole plan of a garden | 204, 400, 404 |
| GET | `/api/plants` | Plant catalogue | 200 |
| GET | `/api/bulk-materials` | Gravel, sand, mulch, soil | 200 |
| GET | `/api/garden-objects` | Raised beds, ponds, planters | 200 |
| GET | `/api/hardscapes` | Walls, paving, edging | 200 |

The catalogue endpoints are read-only, see [catalogue-api.md](catalogue-api.md).
Planned: `PUT`/`DELETE` for gardens. There are no user accounts yet, so every visitor can read and
change all gardens.
The OpenAPI document is available at `/openapi/v1.json` in development.

## Frontend structure

| Folder | Content |
|---|---|
| `core/` | API clients, HTTP interceptors |
| `features/home/` | Home page with an introduction to MyGarden and links to the garden list |
| `features/gardens/` | Garden list and creation form |
| `features/canvas/` | First canvas prototype. No page links to it any more; replaced by `planner/` |
| `katalog/` | Plant catalogue with search and filters |
| `planner/` | Garden planner (Konva): place plants, draw areas, save the plan |
| `shared/models/` | TypeScript interfaces matching the API DTOs |

Routes:

| Route | Page |
|---|---|
| `/` | Home page |
| `/gardens` | Garden list |
| `/katalog` | Plant catalogue |
| `/planner/:id` | Planner with a saved garden, opened from the garden list |
| `/planner` | Planner without a garden (10 × 10 m, cannot be saved) |
| `/gardens/:id` | First canvas prototype, not linked |

The planner reads its plants from `/api/plants`. The catalogue page still reads its own copy of the
CSV file, see [catalogue-data.md](catalogue-data.md#zweite-kopie-im-frontend).

In development, `ng serve` proxies `/api`
to the backend; in containers, nginx does the same.

## Data model

See [er-diagram.md](er-diagram.md). Sizes and positions are stored in centimetres; the planner
draws 1 m as 100 px at 100 % zoom. A plan is only stored when the user clicks "Speichern".

## Deployment

```mermaid
flowchart LR
    dev["Developer"] -- "git push" --> gh["GitHub"]
    gh --> ci["CI workflow<br/>lint, build, unit, integration, E2E tests"]
    ci -- "success on main" --> cd["Deploy workflow"]
    cd -- "docker push" --> ghcr[("GitHub Container<br/>Registry")]
    cd -- "kubectl apply" --> leo["Leocloud<br/>Kubernetes namespace"]
    ghcr -- "image pull" --> leo
```

- The API applies pending EF Core migrations on startup (`Database:MigrateOnStartup`).
- Kubernetes manifests: [`k8s/`](../k8s). Setup steps: see the main [README](../README.md#deployment-leocloud).

## Quality measures

- Code style enforced by `.editorconfig` and `dotnet format` in CI.
- Every push runs all automated tests (unit, integration, E2E).
- System tests are run manually before every sprint review.
