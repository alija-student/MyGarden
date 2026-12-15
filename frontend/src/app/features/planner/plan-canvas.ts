import Konva from 'konva';
import { CatalogEntry, PlacedObject } from './plan-model';

const GRID_CM = 50;
const MAX_HEIGHT_PX = 640;
const LABEL_MIN_PX = 34;

export interface PlanCanvasEvents {
  select(id: string | null): void;
  /** Called after an object was moved, rotated or resized on the plan. */
  change(object: PlacedObject): void;
  /** Called when a catalogue entry is dragged from the list and dropped on the plan. */
  drop(key: string, xCm: number, yCm: number): void;
}

/**
 * Draws the garden plan with Konva. Knows nothing about Angular: the planner component passes in
 * the current objects, and gets told about clicks, moves and drops through `events`.
 *
 * Layers: ground (lawn + grid) → objects (draggable shapes) → labels → transformer (selection).
 * Positions are stored in cm; `scale` converts them to pixels.
 */
export class PlanCanvas {
  private readonly stage: Konva.Stage;
  private readonly ground = new Konva.Layer({ listening: false });
  private readonly objectLayer = new Konva.Layer();
  private readonly labelLayer = new Konva.Layer({ listening: false });
  private readonly selection = new Konva.Layer();
  private readonly transformer = new Konva.Transformer({
    rotationSnaps: [0, 45, 90, 135, 180, 225, 270, 315],
    keepRatio: false,
    ignoreStroke: true,
    borderStroke: '#244b3b',
    anchorStroke: '#244b3b',
    anchorSize: 9,
    anchorCornerRadius: 5,
  });

  private scale = 1;
  private gardenWidthCm = 100;
  private gardenLengthCm = 100;
  private objects: PlacedObject[] = [];
  private catalog = new Map<string, CatalogEntry>();
  private selectedId: string | null = null;
  private readonly nodes = new Map<string, Konva.Group>();
  private readonly labels = new Map<string, Konva.Text>();

  /** Pictures listed in public/images/catalog/manifest.json, and the ones already loaded. */
  private availableImages = new Set<string>();
  private readonly images = new Map<string, HTMLImageElement | 'loading'>();

  constructor(
    private readonly container: HTMLDivElement,
    private readonly events: PlanCanvasEvents,
  ) {
    this.stage = new Konva.Stage({ container, width: 1, height: 1 });
    this.stage.content.style.margin = '0 auto'; // centre the plan when it is narrower than the page
    this.selection.add(this.transformer);
    this.stage.add(this.ground, this.objectLayer, this.labelLayer, this.selection);

    // A click on empty lawn clears the selection.
    this.stage.on('mousedown touchstart', (e) => {
      if (e.target === this.stage) this.events.select(null);
    });

    // Drag and drop from the catalogue list (HTML) onto the canvas.
    container.addEventListener('dragover', (e) => e.preventDefault());
    container.addEventListener('drop', (e) => {
      e.preventDefault();
      const key = e.dataTransfer?.getData('text/plain');
      this.stage.setPointersPositions(e);
      const pos = this.stage.getPointerPosition();
      if (key && pos) this.events.drop(key, pos.x / this.scale, pos.y / this.scale);
    });
  }

  setGarden(widthCm: number, lengthCm: number): void {
    this.gardenWidthCm = widthCm;
    this.gardenLengthCm = lengthCm;
    this.resize();
  }

  setAvailableImages(urls: string[]): void {
    this.availableImages = new Set(urls);
    this.redraw();
  }

  /** Fits the garden into the container width (and a maximum height). */
  resize(): void {
    const width = this.container.clientWidth || 800;
    this.scale = Math.min(width / this.gardenWidthCm, MAX_HEIGHT_PX / this.gardenLengthCm);
    this.stage.size({
      width: this.gardenWidthCm * this.scale,
      height: this.gardenLengthCm * this.scale,
    });
    this.drawGround();
    this.redraw();
  }

  /** Redraws all objects. Called when objects are added, moved, changed or removed. */
  render(objects: PlacedObject[], catalog: Map<string, CatalogEntry>): void {
    this.objects = objects;
    this.catalog = catalog;
    this.objectLayer.destroyChildren();
    this.nodes.clear();
    for (const obj of objects) {
      const entry = catalog.get(obj.key);
      if (entry) this.nodes.set(obj.id, this.drawObject(obj, entry));
    }
    this.setSelection(this.selectedId);
  }

  /**
   * Shows the selection frame. Doesn't redraw the objects: a click starts a drag on the same
   * node, so the node must still exist after the click.
   */
  setSelection(id: string | null): void {
    this.selectedId = id && this.nodes.has(id) ? id : null;
    this.drawLabels();
    const node = this.selectedId ? this.nodes.get(this.selectedId) : undefined;
    const entry = node
      ? this.catalog.get(this.objects.find((o) => o.id === this.selectedId)!.key)
      : undefined;
    if (node && entry) this.select(node, entry);
    else this.transformer.nodes([]);
    this.stage.batchDraw();
  }

  destroy(): void {
    this.stage.destroy();
  }

  private redraw(): void {
    this.render(this.objects, this.catalog);
  }

  private drawGround(): void {
    const s = this.scale;
    const width = this.gardenWidthCm * s;
    const height = this.gardenLengthCm * s;
    this.ground.destroyChildren();
    this.ground.add(new Konva.Rect({ width, height, fill: '#e3ebd3' }));
    for (let x = GRID_CM; x < this.gardenWidthCm; x += GRID_CM) {
      const strong = x % 100 === 0;
      this.ground.add(
        new Konva.Line({
          points: [x * s, 0, x * s, height],
          stroke: strong ? '#a9bb93' : '#c9d6b6',
          strokeWidth: 1,
        }),
      );
    }
    for (let y = GRID_CM; y < this.gardenLengthCm; y += GRID_CM) {
      const strong = y % 100 === 0;
      this.ground.add(
        new Konva.Line({
          points: [0, y * s, width, y * s],
          stroke: strong ? '#a9bb93' : '#c9d6b6',
          strokeWidth: 1,
        }),
      );
    }
    this.ground.add(new Konva.Rect({ width, height, stroke: '#8f9e76', strokeWidth: 2 }));
    this.ground.batchDraw();
  }

  /** A group at the object's centre, so rotating turns it around its middle. */
  private drawObject(obj: PlacedObject, entry: CatalogEntry): Konva.Group {
    const s = this.scale;
    const w = obj.widthCm * s;
    const h = obj.lengthCm * s;
    const group = new Konva.Group({
      id: obj.id,
      x: obj.xCm * s,
      y: obj.yCm * s,
      rotation: obj.rotation,
      draggable: true,
      dragBoundFunc: (pos) => ({
        x: Math.min(Math.max(pos.x, 0), this.stage.width()),
        y: Math.min(Math.max(pos.y, 0), this.stage.height()),
      }),
    });

    const image = this.imageFor(entry);
    if (entry.shape === 'circle') {
      group.add(
        new Konva.Circle({
          radius: w / 2,
          fill: entry.fill,
          opacity: 0.88,
          stroke: '#2f4b2a55',
          strokeWidth: 1,
        }),
      );
      if (image) {
        const clip = new Konva.Group({ clipFunc: (ctx) => ctx.arc(0, 0, w / 2, 0, Math.PI * 2) });
        clip.add(new Konva.Image({ image, width: w, height: w, offsetX: w / 2, offsetY: w / 2 }));
        group.add(clip);
      } else if (entry.accent) {
        group.add(
          new Konva.Circle({
            radius: Math.max(2.5, w * 0.12),
            fill: entry.accent,
            stroke: '#ffffffaa',
            strokeWidth: 1,
          }),
        );
      }
    } else {
      group.add(
        new Konva.Rect({
          width: w,
          height: h,
          offsetX: w / 2,
          offsetY: h / 2,
          fill: entry.fill,
          opacity: entry.kind === 'bulk' ? 0.8 : 1,
          stroke: '#00000040',
          strokeWidth: 1,
          cornerRadius: Math.min(3, w / 4, h / 4),
        }),
      );
      if (image)
        group.add(new Konva.Image({ image, width: w, height: h, offsetX: w / 2, offsetY: h / 2 }));
    }

    group.on('mousedown touchstart', () => {
      this.setSelection(obj.id);
      this.events.select(obj.id);
    });
    group.on('dragmove', () =>
      this.labels.get(obj.id)?.position(this.labelPosition(group.x(), group.y(), obj)),
    );
    group.on('dragend', () =>
      this.events.change({ ...obj, xCm: group.x() / s, yCm: group.y() / s }),
    );
    group.on('transformend', () => {
      this.events.change({
        ...obj,
        xCm: group.x() / s,
        yCm: group.y() / s,
        widthCm: Math.round(obj.widthCm * group.scaleX()),
        lengthCm: Math.round(obj.lengthCm * group.scaleY()),
        rotation: Math.round(group.rotation()),
      });
    });

    this.objectLayer.add(group);
    return group;
  }

  /**
   * Names are drawn in their own layer, so they stay upright and don't count as part of the shape.
   * Small objects only get a name while they are selected.
   */
  private drawLabels(): void {
    this.labelLayer.destroyChildren();
    this.labels.clear();
    for (const obj of this.objects) {
      const entry = this.catalog.get(obj.key);
      const size = Math.min(obj.widthCm, obj.lengthCm) * this.scale;
      if (!entry || (obj.id !== this.selectedId && size < LABEL_MIN_PX)) continue;
      const label = new Konva.Text({
        text: entry.name,
        fontSize: 11,
        fontStyle: obj.id === this.selectedId ? 'bold' : 'normal',
        fontFamily: 'Segoe UI, sans-serif',
        fill: '#223b30',
        width: 120,
        align: 'center',
        offsetX: 60,
        ...this.labelPosition(obj.xCm * this.scale, obj.yCm * this.scale, obj),
      });
      this.labelLayer.add(label);
      this.labels.set(obj.id, label);
    }
  }

  private labelPosition(x: number, y: number, obj: PlacedObject): { x: number; y: number } {
    const radius = (Math.max(obj.widthCm, obj.lengthCm) / 2) * this.scale;
    return { x, y: y + Math.min(radius, 40) + 4 };
  }

  private select(node: Konva.Group, entry: CatalogEntry): void {
    const anchors = {
      none: [],
      length: ['middle-left', 'middle-right'],
      both: [
        'top-left',
        'top-right',
        'bottom-left',
        'bottom-right',
        'middle-left',
        'middle-right',
        'top-center',
        'bottom-center',
      ],
    }[entry.resize];
    this.transformer.setAttrs({ rotateEnabled: entry.rotatable, enabledAnchors: anchors });
    this.transformer.nodes([node]);
    node.moveToTop();
  }

  private imageFor(entry: CatalogEntry): HTMLImageElement | null {
    if (!this.availableImages.has(entry.imageUrl)) return null;
    const cached = this.images.get(entry.imageUrl);
    if (cached instanceof HTMLImageElement) return cached;
    if (!cached) {
      const img = new Image();
      img.onload = () => {
        this.images.set(entry.imageUrl, img);
        this.redraw();
      };
      img.src = entry.imageUrl;
      this.images.set(entry.imageUrl, 'loading');
    }
    return null;
  }
}
