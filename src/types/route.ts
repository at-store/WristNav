export type Coordinate = { latitude: number; longitude: number };

export type Destination = {
  id: string;
  coordinate: Coordinate;
  label: string;
  address: string;
  countryCode?: 'vn';
  source: 'geoapify' | 'apple' | 'pin';
};

export type RouteStep = {
  id: string;
  type: number;
  instruction: string;
  street?: string;
  exitNumber?: number;
  distanceBeforeMeters: number;
  shape?: { leg: number; index: number };
};

export type PlannedRoute = {
  paths: Coordinate[][];
  steps: RouteStep[];
  distanceMeters: number;
  durationSeconds: number;
};

export interface RoutingProvider {
  getRoute(origin: Coordinate, destination: Coordinate, signal: AbortSignal, via?: Coordinate): Promise<PlannedRoute>;
  getRoutes?(origin: Coordinate, destination: Coordinate, signal: AbortSignal, via?: Coordinate): Promise<PlannedRoute[]>;
}

export function isCoordinate({ latitude, longitude }: Coordinate): boolean {
  return Number.isFinite(latitude) && Math.abs(latitude) <= 90 &&
    Number.isFinite(longitude) && Math.abs(longitude) <= 180;
}
