import { useEffect, useRef, useState } from 'react';

import { valhalla } from '../services/routing/valhalla';
import type { Coordinate, Destination, PlannedRoute } from '../types/route';

type RouteState =
  | { status: 'idle' | 'loading' }
  | { status: 'ready'; route: PlannedRoute }
  | { status: 'error'; message: string };

export function useRoutePlanner(active: boolean) {
  const [destination, setDestination] = useState<Destination>();
  const [state, setState] = useState<RouteState>({ status: 'idle' });
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    if (active) return () => request.current?.abort();
  }, [active]);

  function cancel() {
    request.current?.abort();
    request.current = null;
    setState({ status: 'idle' });
  }

  function chooseDestination(value: Destination | undefined) {
    cancel();
    setDestination(value);
  }

  async function calculate(origin: Coordinate) {
    if (!active || !destination || request.current) return;
    const operation = new AbortController();
    request.current = operation;
    setState({ status: 'loading' });
    try {
      const route = await valhalla.getRoute(origin, destination.coordinate, operation.signal);
      if (!operation.signal.aborted) setState({ status: 'ready', route });
    } catch (error) {
      if (!operation.signal.aborted) {
        setState({ status: 'error', message: error instanceof Error ? error.message : 'Không tính được lộ trình.' });
      }
    } finally {
      if (request.current === operation) {
        request.current = null;
        if (operation.signal.aborted) setState({ status: 'idle' });
      }
    }
  }

  return { destination, state, chooseDestination, calculate, cancel };
}
