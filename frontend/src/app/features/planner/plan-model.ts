import {
  BulkMaterial,
  Color,
  GardenObject,
  Hardscape,
  Plant,
  PlantType,
  Unit,
} from '../../shared/models/catalog';

// Everything the garden planner needs apart from drawing: catalogue entries, placed objects,
// German labels, sorting and grouping, and the cost calculation. Pure functions, easy to test.

export type CatalogKind = 'plant' | 'object' | 'hardscape' | 'bulk';

/** How an object can be resized on the plan. */
export type Resize = 'none' | 'both' | 'length';

/** One thing from the catalogue that can be placed, whatever table it comes from. */
export interface CatalogEntry {
  /** Unique across all tables, for example "plant:3f2a…". Saved with each placed object. */
  key: string;
  kind: CatalogKind;
  name: string;
  /** German type used for grouping, for example "Laubgehölz" or "Hochbeet". */
  group: string;
  /** Short info line for the catalogue list. */
  detail: string;
  shape: 'circle' | 'rect';
  /** Fill colour on the plan (CSS colour). */
  fill: string;
  /** Plants only: colour of the blossom, drawn as a dot in the middle. */
  accent?: string;
  /** Starting size on the plan: widthCm runs left–right, lengthCm top–bottom. */
  widthCm: number;
  lengthCm: number;
  resize: Resize;
  rotatable: boolean;
  unit: Unit;
  price: number;
  /** Where a picture for this entry would be. See public/images/catalog/README.md. */
  imageUrl: string;
}

/** A placed object as it is saved. Name, price and colour are looked up in the catalogue. */
export interface PlacedObject {
  id: string;
  key: string;
  /** Centre of the object, measured from the top-left corner of the garden. */
  xCm: number;
  yCm: number;
  widthCm: number;
  lengthCm: number;
  /** Degrees, clockwise. */
  rotation: number;
  /** Layer thickness for bulk materials (sold per m³). */
  depthCm?: number;
}

export const KIND_LABELS: Record<CatalogKind, string> = {
  plant: 'Pflanzen',
  object: 'Objekte',
  hardscape: 'Mauern & Flächen',
  bulk: 'Schüttgut',
};

export const PLANT_TYPE_LABELS: Record<PlantType, string> = {
  DeciduousTree: 'Laubgehölz',
  Conifer: 'Nadelgehölz',
  Shrub: 'Strauch',
  HedgePlant: 'Heckenpflanze',
  Rose: 'Rose',
  FloweringPlant: 'Blumenpflanze',
  Grass: 'Gras',
  Fern: 'Farn',
  GroundCover: 'Bodendecker',
  Climber: 'Kletterpflanze',
  Herb: 'Kraut',
  BogPlant: 'Moorbeetpflanze',
};

/** Plants are coloured by type, so trees, shrubs and ground cover are easy to tell apart. */
const PLANT_TYPE_FILLS: Record<PlantType, string> = {
  DeciduousTree: '#6f9a52',
  Conifer: '#3f6f4a',
  Shrub: '#8fae63',
  HedgePlant: '#56804a',
  Rose: '#b5c98a',
  FloweringPlant: '#a9c47c',
  Grass: '#c2cf86',
  Fern: '#7fa66b',
  GroundCover: '#b8cf95',
  Climber: '#90b276',
  Herb: '#a6bf86',
  BogPlant: '#7d9c78',
};

export const COLOR_VALUES: Record<Color, string> = {
  White: '#f4f1e8',
  Pink: '#e6a6bd',
  Blue: '#7d9ad0',
  Yellow: '#e8cf5a',
  Red: '#c9564b',
  Purple: '#9a78b8',
  Orange: '#e39a4c',
  Multicolored: '#c8b48a',
  Grey: '#a3a6a0',
  Anthracite: '#4d5352',
  Brown: '#8a6a4a',
  ReddishBrown: '#8e5340',
  Rust: '#a5573a',
  Silver: '#c9ced0',
  Black: '#2f3433',
  Beige: '#d9c8a6',
};

export const UNIT_LABELS: Record<Unit, string> = {
  Piece: 'Stk.',
  SquareMetre: 'm²',
  CubicMetre: 'm³',
  RunningMetre: 'lfm',
};

/** Starting size for things sold per m², m³ or running metre: 1 m. */
const AREA_DEFAULT_CM = 100;
/** Thin things (lawn edging) are drawn at least this wide, so they can still be clicked. */
const MIN_DRAWN_CM = 5;
export const DEFAULT_DEPTH_CM = 10;

/** CSV categories with ae/ue spelling, shown with umlauts. */
const CATEGORY_LABELS: Record<string, string> = {
  pflanzgefaess: 'Pflanzgefäß',
  winkelstuetze: 'Winkelstütze',
};

const euro = new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' });
export const formatEuro = (value: number) => euro.format(value);

const decimal = new Intl.NumberFormat('de-AT', { maximumFractionDigits: 2 });
export const formatNumber = (value: number) => decimal.format(value);

const byGerman = new Intl.Collator('de').compare;

/** "Acer palmatum" → "acer-palmatum"; umlauts become ae/oe/ue, ß becomes ss. */
export function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category.charAt(0).toUpperCase() + category.slice(1);
}

// ---------- Catalogue → entries ----------

export function plantEntry(p: Plant): CatalogEntry {
  return {
    key: `plant:${p.id}`,
    kind: 'plant',
    name: p.commonName,
    group: PLANT_TYPE_LABELS[p.type],
    detail: `${p.scientificName} · Ø ${formatNumber(p.matureWidthCm / 100)} m`,
    shape: 'circle',
    fill: PLANT_TYPE_FILLS[p.type],
    accent: COLOR_VALUES[p.bloomColor],
    widthCm: p.matureWidthCm,
    lengthCm: p.matureWidthCm,
    resize: 'none',
    rotatable: false,
    unit: 'Piece',
    price: p.price,
    imageUrl: `/images/catalog/plants/${slug(p.scientificName)}.png`,
  };
}

interface RectSource {
  id: string;
  name: string;
  category: string;
  color: Color;
  unit: Unit;
  price: number;
}

function rectEntry(
  kind: Exclude<CatalogKind, 'plant'>,
  item: RectSource,
  sizeCm: { length: number; width: number } | null,
  detail: string,
): CatalogEntry {
  const folder = { object: 'objects', hardscape: 'hardscapes', bulk: 'bulk' }[kind];
  const base = {
    key: `${kind}:${item.id}`,
    kind,
    name: item.name,
    group: categoryLabel(item.category),
    detail,
    shape: 'rect' as const,
    fill: COLOR_VALUES[item.color],
    rotatable: true,
    unit: item.unit,
    price: item.price,
    imageUrl: `/images/catalog/${folder}/${slug(item.name)}.png`,
  };

  switch (item.unit) {
    case 'Piece':
      // Sold per piece: real size, only rotating makes sense.
      return { ...base, widthCm: sizeCm!.length, lengthCm: sizeCm!.width, resize: 'none' };
    case 'RunningMetre':
      // Edging: 1 m long to start with, only the length can change.
      return {
        ...base,
        widthCm: AREA_DEFAULT_CM,
        lengthCm: Math.max(sizeCm?.width ?? 0, MIN_DRAWN_CM),
        resize: 'length',
      };
    default:
      // Paving, pond liner, gravel …: an area of 1 m × 1 m that can be resized.
      return { ...base, widthCm: AREA_DEFAULT_CM, lengthCm: AREA_DEFAULT_CM, resize: 'both' };
  }
}

export function gardenObjectEntry(o: GardenObject): CatalogEntry {
  const size = `${formatNumber(o.lengthCm)} × ${formatNumber(o.widthCm)} cm`;
  return rectEntry(
    'object',
    o,
    { length: o.lengthCm, width: o.widthCm },
    `${o.material} · ${size}`,
  );
}

export function hardscapeEntry(h: Hardscape): CatalogEntry {
  const size = `${formatNumber(h.lengthCm)} × ${formatNumber(h.widthCm)} cm`;
  return rectEntry(
    'hardscape',
    h,
    { length: h.lengthCm, width: h.widthCm },
    `${h.material} · ${size}`,
  );
}

export function bulkMaterialEntry(m: BulkMaterial): CatalogEntry {
  return rectEntry('bulk', m, null, `Körnung ${m.grainSizeMm} mm`);
}

// ---------- Cost ----------

/** How much of the unit an object uses: 1 piece, its area in m², its length in m or its volume in m³. */
export function quantity(entry: CatalogEntry, obj: PlacedObject): number {
  switch (entry.unit) {
    case 'Piece':
      return 1;
    case 'SquareMetre':
      return (obj.widthCm * obj.lengthCm) / 10_000;
    case 'RunningMetre':
      return obj.widthCm / 100;
    case 'CubicMetre':
      return (obj.widthCm * obj.lengthCm * (obj.depthCm ?? DEFAULT_DEPTH_CM)) / 1_000_000;
  }
}

export interface CostLine {
  key: string;
  name: string;
  count: number;
  quantity: number;
  unit: Unit;
  unitPrice: number;
  total: number;
}

export interface Group<T> {
  name: string;
  items: T[];
  total: number;
}

export interface CostSummary {
  groups: Group<CostLine>[];
  total: number;
}

/** One line per catalogue entry (three maples become one line), grouped by type and sorted A–Z. */
export function costSummary(
  objects: PlacedObject[],
  catalog: Map<string, CatalogEntry>,
): CostSummary {
  const lines = new Map<string, CostLine & { group: string }>();
  for (const obj of objects) {
    const entry = catalog.get(obj.key);
    if (!entry) continue;
    const line = lines.get(entry.key) ?? {
      key: entry.key,
      group: entry.group,
      name: entry.name,
      count: 0,
      quantity: 0,
      unit: entry.unit,
      unitPrice: entry.price,
      total: 0,
    };
    line.count += 1;
    line.quantity += quantity(entry, obj);
    line.total = line.quantity * line.unitPrice;
    lines.set(entry.key, line);
  }

  const groups = groupBy(
    [...lines.values()],
    (l) => l.group,
    (l) => l.name,
    (l) => l.total,
  );
  return { groups, total: groups.reduce((sum, g) => sum + g.total, 0) };
}

// ---------- Placed objects list ----------

export interface PlacedItem {
  object: PlacedObject;
  entry: CatalogEntry;
}

/** Placed objects grouped by type; groups and the objects inside them in alphabetical order. */
export function placedGroups(
  objects: PlacedObject[],
  catalog: Map<string, CatalogEntry>,
): Group<PlacedItem>[] {
  const items = objects.flatMap((object) => {
    const entry = catalog.get(object.key);
    return entry ? [{ object, entry }] : [];
  });
  return groupBy(
    items,
    (i) => i.entry.group,
    (i) => i.entry.name,
    (i) => i.entry.price * quantity(i.entry, i.object),
  );
}

function groupBy<T>(
  items: T[],
  groupOf: (item: T) => string,
  nameOf: (item: T) => string,
  totalOf: (item: T) => number,
): Group<T>[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const name = groupOf(item);
    groups.set(name, [...(groups.get(name) ?? []), item]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => byGerman(a, b))
    .map(([name, list]) => ({
      name,
      items: list.sort((a, b) => byGerman(nameOf(a), nameOf(b))),
      total: list.reduce((sum, item) => sum + totalOf(item), 0),
    }));
}

/** Catalogue entries filtered by kind and search text, sorted A–Z. */
export function filterCatalog(
  entries: CatalogEntry[],
  kind: CatalogKind,
  search: string,
): CatalogEntry[] {
  const text = search.trim().toLowerCase();
  return entries
    .filter((e) => e.kind === kind)
    .filter((e) => !text || `${e.name} ${e.group} ${e.detail}`.toLowerCase().includes(text))
    .sort((a, b) => byGerman(a.group, b.group) || byGerman(a.name, b.name));
}

// ---------- Placing ----------

/**
 * Finds a spot for a new object that doesn't overlap the ones already placed: starts in the middle
 * of the garden and searches outwards in 50 cm steps. Falls back to the middle if nothing is free.
 */
export function findFreeSpot(
  objects: PlacedObject[],
  size: { widthCm: number; lengthCm: number },
  garden: { widthCm: number; lengthCm: number },
): { xCm: number; yCm: number } {
  const step = 50;
  const radius = Math.max(size.widthCm, size.lengthCm) / 2;
  const middle = { xCm: Math.round(garden.widthCm / 2), yCm: Math.round(garden.lengthCm / 2) };
  const isFree = (x: number, y: number) =>
    x >= 0 &&
    y >= 0 &&
    x <= garden.widthCm &&
    y <= garden.lengthCm &&
    objects.every(
      (o) => Math.hypot(o.xCm - x, o.yCm - y) >= radius + Math.max(o.widthCm, o.lengthCm) / 2,
    );

  const rings = Math.ceil(Math.max(garden.widthCm, garden.lengthCm) / step);
  for (let ring = 0; ring <= rings; ring++) {
    for (let dy = -ring; dy <= ring; dy++) {
      for (let dx = -ring; dx <= ring; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue; // only the outer edge of this ring
        const x = middle.xCm + dx * step;
        const y = middle.yCm + dy * step;
        if (isFree(x, y)) return { xCm: x, yCm: y };
      }
    }
  }
  return middle;
}
