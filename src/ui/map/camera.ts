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

export function mapInsets(height: number, searchHeight: number, sheetHeight = 0) {
  const bottom = Math.min(sheetHeight + 24, Math.max(0, height - 80));
  const top = Math.min(searchHeight + 20, Math.max(0, height - bottom - 64));
  return { top, right: 34, bottom, left: 34 };
}

const delta = 0.012;

export function detailRegion(coordinate: Coordinate, height: number, searchHeight: number, sheetHeight = 0) {
  const { top, bottom } = mapInsets(height, searchHeight, sheetHeight);
  const latitudeOffset = delta * (top - bottom) / (2 * Math.max(1, height));
  return { ...coordinate, latitude: Math.min(89.99, Math.max(-89.99, coordinate.latitude + latitudeOffset)),
    latitudeDelta: delta, longitudeDelta: delta };
}
