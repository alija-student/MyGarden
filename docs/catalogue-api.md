# Katalog-API – Spickzettel fürs Frontend

Die Daten aus euren CSV-Dateien (`backend/tables/csv/`) stehen in der Datenbank und sind
über die API abrufbar. Ihr müsst im Frontend **nichts selbst laden oder parsen**: Es gibt
einen fertigen Service, der die Objekte liefert.

## Was es gibt

| Endpoint | Service-Methode | Typ | Anzahl | Sortiert nach |
|---|---|---|---|---|
| `GET /api/plants` | `getPlants()` | `Plant[]` | 187 | Name |
| `GET /api/bulk-materials` | `getBulkMaterials()` | `BulkMaterial[]` | 18 | Kategorie, Name |
| `GET /api/garden-objects` | `getGardenObjects()` | `GardenObject[]` | 15 | Kategorie, Name |
| `GET /api/hardscapes` | `getHardscapes()` | `Hardscape[]` | 16 | Kategorie, Name |

- Service: `frontend/src/app/core/api/catalog-api.ts` (`CatalogApi`)
- Typen: `frontend/src/app/shared/models/catalog.ts` (alle Felder mit Kommentaren)
- Nur lesen: Ändern geht über die CSV-Dateien (siehe [catalogue-data.md](catalogue-data.md)).

## So sieht eine Pflanze aus

```json
{
  "id": "01a23d97-966a-7d08-a49b-fde7cbf654dd",
  "scientificName": "Thuja occidentalis",
  "commonName": "Abendländischer Lebensbaum",
  "type": "Conifer",
  "matureHeightCm": 1000,
  "matureWidthCm": 300,
  "bloomColor": "Yellow",
  "bloomMonth": 4,
  "evergreen": true,
  "sun": "FullSun",
  "soil": "Fresh",
  "origin": "NorthAmerica",
  "insectFriendly": false,
  "price": 14.9
}
```

Wichtig:

- **Feste Werte kommen als englischer Text** (`"Conifer"`, `"FullSun"`, `"Yellow"`). Für die
  Anzeige auf Deutsch braucht ihr eine Übersetzungstabelle (Beispiel unten).
- **Maße in cm**, **Preise in EUR** (Zahl, z. B. `14.9` → mit `| currency:'EUR'` anzeigen).
- `bloomMonth`: 1 = Jänner … 12 = Dezember.
- Bei Materialien und Objekten sagt `unit`, worauf sich der Preis bezieht:
  `Piece` (Stück), `SquareMetre` (m²), `CubicMetre` (m³), `RunningMetre` (lfm).
- `category` und `material` sind freier Text aus der CSV (z. B. `"hochbeet"`, `"naturstein"`).

## Beispiel: Pflanzenliste als Komponente

```ts
import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { CatalogApi } from '../../core/api/catalog-api';
import { Plant, SunExposure } from '../../shared/models/catalog';

const SUN_LABELS: Record<SunExposure, string> = {
  FullSun: 'Sonne',
  PartialShade: 'Halbschatten',
  FullShade: 'Schatten',
};

@Component({
  selector: 'app-plant-list',
  imports: [CurrencyPipe],
  template: `
    @if (error()) {
      <p>Katalog konnte nicht geladen werden. Läuft das Backend?</p>
    }
    <ul>
      @for (plant of plants(); track plant.id) {
        <li>
          <strong>{{ plant.commonName }}</strong> <em>{{ plant.scientificName }}</em>
          – {{ sunLabels[plant.sun] }}, {{ plant.price | currency: 'EUR' }}
        </li>
      }
    </ul>
  `,
})
export class PlantList {
  private readonly api = inject(CatalogApi);

  protected readonly plants = signal<Plant[]>([]);
  protected readonly error = signal(false);
  protected readonly sunLabels = SUN_LABELS;

  constructor() {
    this.api.getPlants().subscribe({
      next: (plants) => this.plants.set(plants),
      error: () => this.error.set(true),
    });
  }
}
```

Das ist dasselbe Muster wie in `features/gardens/garden-list.ts`. Für eine neue Seite noch
eine Route in `app.routes.ts` eintragen.

**Filtern** (z. B. nur insektenfreundliche Pflanzen) geht direkt im Frontend mit `computed`:

```ts
protected readonly insectFriendly = computed(() => this.plants().filter((p) => p.insectFriendly));
```

## Lokal ausprobieren

1. `docker compose up -d` (Datenbank)
2. `dotnet run --project backend/src/MyGarden.Api` (API, füllt den Katalog beim Start)
3. `cd frontend && npm start` → http://localhost:4200
4. Rohdaten im Browser ansehen: http://localhost:5080/api/plants
