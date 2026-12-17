import type { RoutePreview } from '../../services/routePlanning';
import type { Coordinate, Destination } from '../../types/route';

export type CameraHistory = { destination?: Destination; route?: RoutePreview; framed: boolean };

export function automaticFrame(history: CameraHistory, destination?: Destination, route?: RoutePreview, gps?: Coordinate) {
  if (route && route !== history.route) return 'route';
  if (destination && destination !== history.destination) return 'destination';
  if (!destination && !history.framed && gps) return 'gps';
}

export function framePoints(route: RoutePreview): Coordinate[] {
  return [route.origin, ...route.paths.flat(), route.target];
}

export function mapInsets(height: number, searchHeight: number) {
  // The map's layout already excludes safe areas, the bottom panel and tabs.
  // Limit padding so MapKit still has a viewport on small/landscape screens.
  return { top: Math.min(searchHeight + 28, height * 0.42), right: 34, bottom: Math.min(36, height * 0.18), left: 34 };
}

const delta = 0.012;

export function detailRegion(coordinate: Coordinate, height: number, searchHeight: number) {
  const { top, bottom } = mapInsets(height, searchHeight);
  const latitudeOffset = delta * (top - bottom) / (2 * height);
  return { ...coordinate, latitude: Math.min(89.99, Math.max(-89.99, coordinate.latitude + latitudeOffset)),
    latitudeDelta: delta, longitudeDelta: delta };
}
