import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { CatalogApi } from './catalog-api';

describe('CatalogApi', () => {
  let api: CatalogApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(CatalogApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const cases: [string, (api: CatalogApi) => Observable<unknown[]>][] = [
    ['/api/plants', (a) => a.getPlants()],
    ['/api/bulk-materials', (a) => a.getBulkMaterials()],
    ['/api/garden-objects', (a) => a.getGardenObjects()],
    ['/api/hardscapes', (a) => a.getHardscapes()],
  ];

  it.each(cases)('loads %s', (url, call) => {
    let result: unknown;
    call(api).subscribe((items) => (result = items));

    const req = http.expectOne(url);
    expect(req.request.method).toBe('GET');
    req.flush([]);

    expect(result).toEqual([]);
  });
});
