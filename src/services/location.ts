import * as Location from 'expo-location';

import { isCoordinate, type Coordinate } from '../types/route';

export type LocationFix = {
  coordinate: Coordinate;
  accuracy: number | null;
  timestamp: number;
  speed: number | null;
  heading: number | null;
};

export const getLocationPermission = Location.getForegroundPermissionsAsync;
export const requestLocationPermission = Location.requestForegroundPermissionsAsync;
export const areLocationServicesEnabled = Location.hasServicesEnabledAsync;

export function watchLocation(onFix: (fix: LocationFix) => void, onError: () => void, navigation = false) {
  return Location.watchPositionAsync(
    navigation
      ? { accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 0 }
      : { accuracy: Location.Accuracy.High, distanceInterval: 8 },
    ({ coords, timestamp, mocked }) => {
      const coordinate = { latitude: coords.latitude, longitude: coords.longitude };
      if (mocked || !isCoordinate(coordinate) || !Number.isFinite(timestamp) ||
          Date.now() - timestamp > 30_000 || (coords.accuracy !== null && coords.accuracy < 0)) return;
      onFix({ coordinate, accuracy: coords.accuracy, timestamp, speed: coords.speed, heading: coords.heading });
    },
    onError,
  );
}
