import { useEffect, useMemo, useReducer, useRef, useState } from 'react';

import {
  areLocationServicesEnabled,
  getLocationPermission,
  requestLocationPermission,
  watchLocation,
  type LocationFix,
} from '../services/location';

type LocationState =
  | { status: 'checking' | 'paused' | 'disabled' | 'locating' | 'unavailable' }
  | { status: 'needsPermission'; canAskAgain: boolean }
  | { status: 'ready'; fix: LocationFix };

type LocationReading = { session: object; revision: number; state: LocationState };

export function useForegroundLocation(active: boolean, navigation = false) {
  const [reading, setReading] = useState<LocationReading>();
  const [requesting, setRequesting] = useState(false);
  const [permissionError, setPermissionError] = useState(false);
  const [revision, refresh] = useReducer((value: number) => value + 1, 0);
  const requestingRef = useRef(false);
  const session = useMemo(() => active ? { navigation } : undefined, [active, navigation]);

  useEffect(() => {
    if (!session) return;
    const { navigation } = session;

    let cancelled = false;
    let subscription: Awaited<ReturnType<typeof watchLocation>> | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const update = (state: LocationState) => {
      if (!cancelled) setReading({ session, revision, state });
    };

    async function start() {
      try {
        const enabled = await areLocationServicesEnabled();
        if (cancelled) return;
        if (!enabled) {
          update({ status: 'disabled' });
          return;
        }

        const permission = await getLocationPermission();
        if (cancelled) return;
        if (!permission.granted) {
          update({ status: 'needsPermission', canAskAgain: permission.canAskAgain });
          return;
        }

        update({ status: 'locating' });
        const unavailable = () => {
          clearTimeout(timeout);
          update({ status: 'unavailable' });
        };
        timeout = setTimeout(unavailable, 15_000);
        const watcher = await watchLocation((fix) => {
          clearTimeout(timeout);
          update({ status: 'ready', fix });
        }, unavailable, navigation);
        if (cancelled) watcher.remove();
        else subscription = watcher;
      } catch {
        clearTimeout(timeout);
        update({ status: 'unavailable' });
      }
    }

    void start();
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      subscription?.remove();
    };
  }, [session, revision]);

  async function requestPermission() {
    if (!session || requestingRef.current) return;
    requestingRef.current = true;
    setRequesting(true);
    setPermissionError(false);
    try {
      await requestLocationPermission();
      refresh();
    } catch {
      setPermissionError(true);
      refresh();
    } finally {
      requestingRef.current = false;
      setRequesting(false);
    }
  }

  const currentReading = reading?.session === session && reading?.revision === revision ? reading : undefined;
  const state: LocationState = session ? currentReading?.state ?? { status: 'checking' } : { status: 'paused' };
  return { state, requesting, permissionError, requestPermission, refresh };
}
