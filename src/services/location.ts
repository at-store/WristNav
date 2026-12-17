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

const foregroundWatches = new Set<Promise<void>>();

export async function waitForForegroundWatch() {
  await Promise.all(foregroundWatches);
}

export async function watchLocation(onFix: (fix: LocationFix) => void, onError: () => void, navigation = false) {
  let release!: () => void;
  const released = new Promise<void>((resolve) => { release = resolve; });
  foregroundWatches.add(released);
  function forget() {
    foregroundWatches.delete(released);
    release();
  }
  try {
    const watch = await Location.watchPositionAsync(
    navigation
      ? { accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 0 }
      : { accuracy: Location.Accuracy.High, distanceInterval: 8 },
    (location) => {
      const fix = toLocationFix(location);
      if (fix) onFix(fix);
    },
    onError,
    );
    return {
      remove() {
        try { watch.remove(); } finally { forget(); }
      },
    };
  } catch (error) {
    forget();
    throw error;
  }
}

export function toLocationFix({ coords, timestamp, mocked }: Location.LocationObject): LocationFix | undefined {
  const coordinate = { latitude: coords.latitude, longitude: coords.longitude };
  if (mocked || !isCoordinate(coordinate) || !Number.isFinite(timestamp) ||
      Date.now() - timestamp > 30_000 || (coords.accuracy !== null && coords.accuracy < 0)) return;
  return { coordinate, accuracy: coords.accuracy, timestamp, speed: coords.speed, heading: coords.heading };
}
