export type AreaShape = 'Rectangle' | 'Circle' | 'Polygon';
export type AreaKind = 'Lawn' | 'Bed' | 'Pool' | 'Pond' | 'Terrace' | 'Path';

export interface PlacedPlant {
  plantId: string;
  xCm: number;
  yCm: number;
}

export interface GardenArea {
  shape: AreaShape;
  kind: AreaKind;
  xCm: number;
  yCm: number;
  widthCm: number | null;
  lengthCm: number | null;
  radiusCm: number | null;
  points: { xCm: number; yCm: number }[] | null;
}

/** Everything placed in a garden. Saving replaces the whole plan. */
export interface GardenPlan {
  plants: PlacedPlant[];
  areas: GardenArea[];
}
