import {
  Component,
  ElementRef,
  OnDestroy,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CatalogApi } from '../../core/api/catalog-api';
import { GardenApi } from '../../core/api/garden-api';
import { Garden } from '../../shared/models/garden';
import { PlanCanvas } from './plan-canvas';
import {
  CatalogEntry,
  CatalogKind,
  DEFAULT_DEPTH_CM,
  KIND_LABELS,
  PlacedObject,
  UNIT_LABELS,
  bulkMaterialEntry,
  costSummary,
  filterCatalog,
  findFreeSpot,
  formatEuro,
  formatNumber,
  gardenObjectEntry,
  hardscapeEntry,
  placedGroups,
  plantEntry,
  quantity,
} from './plan-model';
import { PlanStorage } from './plan-storage';

type Tab = 'catalog' | 'placed' | 'cost';
const HISTORY_LIMIT = 50;

/**
 * The garden planner: catalogue on the right, plan in the middle, toolbar on top.
 * State lives in signals here; drawing is done by PlanCanvas, calculations by plan-model.ts.
 */
@Component({
  selector: 'app-garden-planner',
  imports: [RouterLink],
  templateUrl: './garden-planner.html',
  styleUrl: './garden-planner.css',
  host: { '(window:keydown)': 'onKey($event)' },
})
export class GardenPlanner implements OnDestroy {
  /** Bound from the :id route parameter (withComponentInputBinding). */
  readonly id = input.required<string>();

  private readonly gardenApi = inject(GardenApi);
  private readonly catalogApi = inject(CatalogApi);
  private readonly http = inject(HttpClient);
  private readonly storage = inject(PlanStorage);
  private readonly container = viewChild<ElementRef<HTMLDivElement>>('canvas');
  private canvas?: PlanCanvas;
  private resizeObserver?: ResizeObserver;

  protected readonly garden = signal<Garden | null>(null);
  protected readonly entries = signal<CatalogEntry[]>([]);
  protected readonly loadError = signal<string | null>(null);

  protected readonly objects = signal<PlacedObject[]>([]);
  protected readonly selectedId = signal<string | null>(null);
  private readonly history = signal<PlacedObject[][]>([]);
  private readonly savedJson = signal('[]');
  protected readonly status = signal('');

  protected readonly tab = signal<Tab>('catalog');
  protected readonly kind = signal<CatalogKind>('plant');
  protected readonly search = signal('');

  protected readonly kinds = Object.entries(KIND_LABELS) as [CatalogKind, string][];
  protected readonly unitLabels = UNIT_LABELS;
  protected readonly euro = formatEuro;
  protected readonly number = formatNumber;

  protected readonly catalog = computed(() => new Map(this.entries().map((e) => [e.key, e])));
  protected readonly visibleEntries = computed(() =>
    filterCatalog(this.entries(), this.kind(), this.search()),
  );
  protected readonly placed = computed(() => placedGroups(this.objects(), this.catalog()));
  protected readonly cost = computed(() => costSummary(this.objects(), this.catalog()));
  protected readonly canUndo = computed(() => this.history().length > 0);
  protected readonly unsaved = computed(() => JSON.stringify(this.objects()) !== this.savedJson());

  protected readonly selected = computed(() => {
    const obj = this.objects().find((o) => o.id === this.selectedId());
    const entry = obj && this.catalog().get(obj.key);
    return obj && entry ? { obj, entry, cost: entry.price * quantity(entry, obj) } : null;
  });

  constructor() {
    forkJoin({
      plants: this.catalogApi.getPlants(),
      objects: this.catalogApi.getGardenObjects(),
      hardscapes: this.catalogApi.getHardscapes(),
      bulk: this.catalogApi.getBulkMaterials(),
    }).subscribe({
      next: (c) =>
        this.entries.set([
          ...c.plants.map(plantEntry),
          ...c.objects.map(gardenObjectEntry),
          ...c.hardscapes.map(hardscapeEntry),
          ...c.bulk.map(bulkMaterialEntry),
        ]),
      error: () =>
        this.loadError.set('Der Katalog konnte nicht geladen werden. Läuft das Backend?'),
    });

    effect((onCleanup) => {
      const id = this.id();
      const sub = this.gardenApi.get(id).subscribe({
        next: (g) => {
          this.garden.set(g);
          const saved = this.storage.load(id);
          this.objects.set(saved);
          this.savedJson.set(JSON.stringify(saved));
          this.history.set([]);
        },
        error: () => this.loadError.set('Dieser Garten wurde nicht gefunden.'),
      });
      onCleanup(() => sub.unsubscribe());
    });

    // Create the canvas once the garden and its container exist.
    afterRenderEffect(() => {
      const garden = this.garden();
      const el = this.container()?.nativeElement;
      if (!garden || !el) return;
      if (!this.canvas) {
        this.canvas = new PlanCanvas(el, {
          select: (id) => this.selectedId.set(id),
          change: (obj) => this.replace(obj),
          drop: (key, x, y) => {
            const entry = this.catalog().get(key);
            if (entry) this.place(entry, x, y);
          },
        });
        // Redraw only when the width changes: the canvas sets its own height, which would
        // otherwise trigger the observer again.
        let lastWidth = el.clientWidth;
        this.resizeObserver = new ResizeObserver(([e]) => {
          if (e.contentRect.width === lastWidth) return;
          lastWidth = e.contentRect.width;
          requestAnimationFrame(() => this.canvas?.resize());
        });
        this.resizeObserver.observe(el);
        this.http.get<string[]>('/images/catalog/manifest.json').subscribe({
          next: (urls) => this.canvas?.setAvailableImages(urls),
          error: () => {}, // no pictures yet: placeholders are drawn
        });
      }
      this.canvas.setGarden(garden.widthCm, garden.lengthCm);
    });

    afterRenderEffect(() => {
      const objects = this.objects();
      const catalog = this.catalog();
      this.canvas?.render(objects, catalog);
    });

    afterRenderEffect(() => {
      const id = this.selectedId();
      this.canvas?.setSelection(id);
    });
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.canvas?.destroy();
  }

  // ---------- Actions ----------

  /** Places an entry where it was dropped, or else on a free spot near the middle of the garden. */
  protected place(entry: CatalogEntry, xCm?: number, yCm?: number): void {
    const garden = this.garden();
    if (!garden) return;
    const spot =
      xCm !== undefined && yCm !== undefined
        ? { xCm, yCm }
        : findFreeSpot(this.objects(), entry, garden);
    const obj: PlacedObject = {
      id: crypto.randomUUID(),
      key: entry.key,
      xCm: Math.round(spot.xCm),
      yCm: Math.round(spot.yCm),
      widthCm: entry.widthCm,
      lengthCm: entry.lengthCm,
      rotation: 0,
      ...(entry.unit === 'CubicMetre' ? { depthCm: DEFAULT_DEPTH_CM } : {}),
    };
    this.commit([...this.objects(), obj]);
    this.selectedId.set(obj.id);
    this.status.set(`${entry.name} platziert.`);
  }

  protected replace(obj: PlacedObject): void {
    this.commit(this.objects().map((o) => (o.id === obj.id ? obj : o)));
  }

  protected remove(id: string | null = this.selectedId()): void {
    if (!id) return;
    const name = this.catalog().get(this.objects().find((o) => o.id === id)?.key ?? '')?.name;
    this.commit(this.objects().filter((o) => o.id !== id));
    if (this.selectedId() === id) this.selectedId.set(null);
    this.status.set(`${name ?? 'Objekt'} gelöscht.`);
  }

  protected rotate(degrees: number): void {
    const sel = this.selected();
    if (sel?.entry.rotatable)
      this.replace({ ...sel.obj, rotation: (sel.obj.rotation + degrees + 360) % 360 });
  }

  protected setDepth(value: string): void {
    const sel = this.selected();
    const depthCm = Number(value);
    if (sel && depthCm > 0) this.replace({ ...sel.obj, depthCm });
  }

  protected undo(): void {
    const history = this.history();
    if (!history.length) return;
    this.objects.set(history[history.length - 1]);
    this.history.set(history.slice(0, -1));
    if (!this.objects().some((o) => o.id === this.selectedId())) this.selectedId.set(null);
    this.status.set('Letzte Änderung rückgängig gemacht.');
  }

  protected save(): void {
    const garden = this.garden();
    if (!garden) return;
    this.storage.save(garden.id, this.objects());
    this.savedJson.set(JSON.stringify(this.objects()));
    this.status.set('Plan gespeichert.');
  }

  protected calculate(): void {
    this.tab.set('cost');
    this.status.set(`Gesamtkosten: ${formatEuro(this.cost().total)}`);
  }

  protected select(id: string): void {
    this.selectedId.set(id);
  }

  protected onDragStart(event: DragEvent, entry: CatalogEntry): void {
    event.dataTransfer?.setData('text/plain', entry.key);
  }

  protected onKey(event: KeyboardEvent): void {
    const typing = (event.target as HTMLElement | null)?.closest('input, textarea, select');
    if (typing) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      this.undo();
    } else if ((event.key === 'Delete' || event.key === 'Backspace') && this.selectedId()) {
      event.preventDefault();
      this.remove();
    } else if (event.key === 'Escape') {
      this.selectedId.set(null);
    }
  }

  /** Every change goes through here, so it can be undone. */
  private commit(next: PlacedObject[]): void {
    this.history.set([...this.history(), this.objects()].slice(-HISTORY_LIMIT));
    this.objects.set(next);
  }
}
