import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { BulkMaterial, GardenObject, Hardscape, Plant } from '../../shared/models/catalog';

/** Typed client for the read-only catalogue endpoints (filled from backend/tables/csv). */
@Injectable({ providedIn: 'root' })
export class CatalogApi {
  private readonly http = inject(HttpClient);

  getPlants(): Observable<Plant[]> {
    return this.http.get<Plant[]>('/api/plants');
  }

  getBulkMaterials(): Observable<BulkMaterial[]> {
    return this.http.get<BulkMaterial[]>('/api/bulk-materials');
  }

  getGardenObjects(): Observable<GardenObject[]> {
    return this.http.get<GardenObject[]>('/api/garden-objects');
  }

  getHardscapes(): Observable<Hardscape[]> {
    return this.http.get<Hardscape[]>('/api/hardscapes');
  }
}
