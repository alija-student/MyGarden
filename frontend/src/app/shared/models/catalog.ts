// Catalogue objects as the API sends them (see docs/catalogue-api.md).
// The text values match the enums in backend/src/MyGarden.Domain/Entities/CatalogEnums.cs.

export type PlantType =
  | 'DeciduousTree'
  | 'Conifer'
  | 'Shrub'
  | 'HedgePlant'
  | 'Rose'
  | 'FloweringPlant'
  | 'Grass'
  | 'Fern'
  | 'GroundCover'
  | 'Climber'
  | 'Herb'
  | 'BogPlant';

export type Color =
  | 'White'
  | 'Pink'
  | 'Blue'
  | 'Yellow'
  | 'Red'
  | 'Purple'
  | 'Orange'
  | 'Multicolored'
  | 'Grey'
  | 'Anthracite'
  | 'Brown'
  | 'ReddishBrown'
  | 'Rust'
  | 'Silver'
  | 'Black'
  | 'Beige';

export type SunExposure = 'FullSun' | 'PartialShade' | 'FullShade';

export type Soil = 'Fresh' | 'Dry' | 'Moist' | 'Swampy' | 'Water';

export type Origin =
  | 'SouthernEurope'
  | 'CentralEurope'
  | 'EasternEurope'
  | 'NorthernEurope'
  | 'Asia'
  | 'NorthAmerica'
  | 'SouthAmerica'
  | 'Africa'
  | 'Australia';

/** What a price refers to: per piece, m², m³ or running metre. */
export type Unit = 'Piece' | 'SquareMetre' | 'CubicMetre' | 'RunningMetre';

export interface Plant {
  id: string;
  scientificName: string;
  commonName: string;
  type: PlantType;
  matureHeightCm: number;
  matureWidthCm: number;
  bloomColor: Color;
  /** 1 = January … 12 = December */
  bloomMonth: number;
  evergreen: boolean;
  sun: SunExposure;
  soil: Soil;
  origin: Origin;
  insectFriendly: boolean;
  /** EUR per plant */
  price: number;
}

export interface BulkMaterial {
  id: string;
  name: string;
  category: string;
  /** For example "0-2" or "16-32" */
  grainSizeMm: string;
  color: Color;
  densityTonnesPerCubicMetre: number;
  unit: Unit;
  /** EUR per unit */
  price: number;
}

export interface GardenObject {
  id: string;
  name: string;
  category: string;
  material: string;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  color: Color;
  unit: Unit;
  /** EUR per unit */
  price: number;
}

export interface Hardscape {
  id: string;
  name: string;
  category: string;
  material: string;
  lengthCm: number;
  widthCm: number;
  /** Height of a wall or thickness of a slab */
  heightOrThicknessCm: number;
  color: Color;
  unit: Unit;
  /** EUR per unit */
  price: number;
}
