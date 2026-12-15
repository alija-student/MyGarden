import { BulkMaterial, GardenObject, Hardscape, Plant } from '../../shared/models/catalog';
import {
  CatalogEntry,
  PlacedObject,
  bulkMaterialEntry,
  costSummary,
  findFreeSpot,
  gardenObjectEntry,
  hardscapeEntry,
  placedGroups,
  plantEntry,
  quantity,
  slug,
} from './plan-model';

const plant = (id: string, commonName: string, type: Plant['type'], price = 10): Plant => ({
  id,
  scientificName: `${commonName} botanica`,
  commonName,
  type,
  matureHeightCm: 100,
  matureWidthCm: 80,
  bloomColor: 'Red',
  bloomMonth: 5,
  evergreen: false,
  sun: 'FullSun',
  soil: 'Fresh',
  origin: 'CentralEurope',
  insectFriendly: true,
  price,
});

const planter: GardenObject = {
  id: 'o1',
  name: 'Pflanzkübel Faserzement',
  category: 'pflanzgefaess',
  material: 'faserzement',
  lengthCm: 80,
  widthCm: 40,
  heightCm: 40,
  color: 'Anthracite',
  unit: 'Piece',
  price: 119,
};

const slab: Hardscape = {
  id: 'h1',
  name: 'Granitplatte geflammt',
  category: 'terrassenplatte',
  material: 'naturstein',
  lengthCm: 60,
  widthCm: 40,
  heightOrThicknessCm: 3,
  color: 'Grey',
  unit: 'SquareMetre',
  price: 49,
};

const edging: Hardscape = {
  ...slab,
  id: 'h2',
  name: 'Rasenkante Cortenstahl',
  category: 'rasenkante',
  widthCm: 0.2,
  unit: 'RunningMetre',
  price: 14.5,
};

const mulch: BulkMaterial = {
  id: 'b1',
  name: 'Rindenmulch Pinie',
  category: 'mulch',
  grainSizeMm: '15-25',
  color: 'ReddishBrown',
  densityTonnesPerCubicMetre: 0.45,
  unit: 'CubicMetre',
  price: 54,
};

const place = (entry: CatalogEntry, changes: Partial<PlacedObject> = {}): PlacedObject => ({
  id: crypto.randomUUID(),
  key: entry.key,
  xCm: 100,
  yCm: 100,
  widthCm: entry.widthCm,
  lengthCm: entry.lengthCm,
  rotation: 0,
  ...changes,
});

describe('catalogue entries', () => {
  it('draws plants as circles as wide as the grown plant, grouped by German type', () => {
    const entry = plantEntry(plant('p1', 'Fächer-Ahorn', 'DeciduousTree'));

    expect(entry).toMatchObject({
      shape: 'circle',
      widthCm: 80,
      lengthCm: 80,
      group: 'Laubgehölz',
      rotatable: false,
    });
  });

  it('keeps the real size of things sold per piece, and lets them rotate but not resize', () => {
    expect(gardenObjectEntry(planter)).toMatchObject({
      shape: 'rect',
      widthCm: 80,
      lengthCm: 40,
      rotatable: true,
      resize: 'none',
      group: 'Pflanzgefäß',
    });
  });

  it('starts areas at 1 m × 1 m and edging at 1 m long', () => {
    expect(hardscapeEntry(slab)).toMatchObject({ widthCm: 100, lengthCm: 100, resize: 'both' });
    expect(hardscapeEntry(edging)).toMatchObject({ widthCm: 100, lengthCm: 5, resize: 'length' });
    expect(bulkMaterialEntry(mulch)).toMatchObject({ widthCm: 100, lengthCm: 100, resize: 'both' });
  });

  it('builds picture paths from the name', () => {
    expect(slug('Hochbeet Lärche')).toBe('hochbeet-laerche');
    expect(slug('Mähkante / Rasenkante Beton')).toBe('maehkante-rasenkante-beton');
    expect(gardenObjectEntry(planter).imageUrl).toBe(
      '/images/catalog/objects/pflanzkuebel-faserzement.png',
    );
  });
});

describe('cost', () => {
  it('uses the unit: pieces, square metres, running metres and cubic metres', () => {
    expect(quantity(gardenObjectEntry(planter), place(gardenObjectEntry(planter)))).toBe(1);
    expect(
      quantity(hardscapeEntry(slab), place(hardscapeEntry(slab), { widthCm: 300, lengthCm: 200 })),
    ).toBe(6);
    expect(quantity(hardscapeEntry(edging), place(hardscapeEntry(edging), { widthCm: 250 }))).toBe(
      2.5,
    );
    expect(
      quantity(bulkMaterialEntry(mulch), place(bulkMaterialEntry(mulch), { depthCm: 10 })),
    ).toBeCloseTo(0.1);
  });

  it('adds up one line per catalogue entry, grouped by type and sorted A–Z', () => {
    const maple = plantEntry(plant('p1', 'Fächer-Ahorn', 'DeciduousTree', 39.9));
    const birch = plantEntry(plant('p2', 'Birke', 'DeciduousTree', 25));
    const yew = plantEntry(plant('p3', 'Becher-Eibe', 'Conifer', 22.9));
    const catalog = new Map([maple, birch, yew].map((e) => [e.key, e]));

    const summary = costSummary([place(maple), place(yew), place(maple), place(birch)], catalog);

    expect(summary.groups.map((g) => g.name)).toEqual(['Laubgehölz', 'Nadelgehölz']);
    expect(summary.groups[0].items.map((l) => [l.name, l.count])).toEqual([
      ['Birke', 1],
      ['Fächer-Ahorn', 2],
    ]);
    expect(summary.groups[0].total).toBeCloseTo(25 + 2 * 39.9);
    expect(summary.total).toBeCloseTo(25 + 2 * 39.9 + 22.9);
  });
});

describe('placed objects list', () => {
  it('groups by type and sorts groups and names alphabetically, umlauts included', () => {
    const entries = [
      plantEntry(plant('p1', 'Zwerg-Kiefer', 'Conifer')),
      plantEntry(plant('p2', 'Äpfelbaum', 'DeciduousTree')),
      plantEntry(plant('p3', 'Ahorn', 'DeciduousTree')),
      gardenObjectEntry(planter),
    ];
    const catalog = new Map(entries.map((e) => [e.key, e]));

    const groups = placedGroups(
      entries.map((e) => place(e)),
      catalog,
    );

    expect(groups.map((g) => g.name)).toEqual(['Laubgehölz', 'Nadelgehölz', 'Pflanzgefäß']);
    expect(groups[0].items.map((i) => i.entry.name)).toEqual(['Ahorn', 'Äpfelbaum']);
  });

  it('skips objects whose catalogue entry no longer exists', () => {
    expect(placedGroups([place(gardenObjectEntry(planter))], new Map())).toEqual([]);
  });
});

describe('findFreeSpot', () => {
  const garden = { widthCm: 800, lengthCm: 600 };
  const size = { widthCm: 80, lengthCm: 80 };

  it('uses the middle of an empty garden', () => {
    expect(findFreeSpot([], size, garden)).toEqual({ xCm: 400, yCm: 300 });
  });

  it('moves away from objects that are already there', () => {
    const taken = [
      place(gardenObjectEntry(planter), { xCm: 400, yCm: 300, widthCm: 80, lengthCm: 80 }),
    ];

    const spot = findFreeSpot(taken, size, garden);

    expect(Math.hypot(spot.xCm - 400, spot.yCm - 300)).toBeGreaterThanOrEqual(80);
  });
});
