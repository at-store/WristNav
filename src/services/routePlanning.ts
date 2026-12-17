import { distanceBetween } from '../types/distance';
import { isCoordinate, type Coordinate, type Destination, type PlannedRoute, type RoutingProvider } from '../types/route';

export const longTripMeters = 50_000;
export const endpointWarningMeters = 150;

export type RoutePreview = PlannedRoute & {
  origin: Coordinate;
  target: Coordinate;
  offsets: { start: number; end: number };
};

export type PlanState = {
  destination?: Destination;
  route?: RoutePreview;
  status: 'idle' | 'loading' | 'ready' | 'error';
  message?: string;
};

export function previewRoute(route: PlannedRoute, origin: Coordinate, target: Coordinate): RoutePreview {
  const start = route.paths[0]?.[0];
  const end = route.paths.at(-1)?.at(-1);
  if (!start || !end || !isCoordinate(start) || !isCoordinate(end)) {
    throw new Error('Tuyến đường thiếu điểm đầu hoặc điểm cuối hợp lệ.');
  }
  return { ...route, origin, target, offsets: { start: distanceBetween(origin, start), end: distanceBetween(target, end) } };
}

export function createRoutePlanner(provider: RoutingProvider, update: (state: PlanState) => void) {
  let state: PlanState = { status: 'idle' };
  let pending: AbortController | undefined;

  function set(next: PlanState) {
    state = next;
    update(state);
  }

  function cancel() {
    if (!pending) return;
    pending.abort();
    pending = undefined;
    if (state.status === 'loading') set({ status: 'idle', destination: state.destination });
  }

  function chooseDestination(value?: Destination) {
    if (value && (!isCoordinate(value.coordinate) || (value.source !== 'pin' && value.countryCode !== 'vn'))) return;
    cancel();
    set({ status: 'idle', destination: value });
  }

  async function calculate(origin: Coordinate, confirmLongTrip: (meters: number) => Promise<boolean>) {
    const { destination } = state;
    if (!destination || !isCoordinate(origin) || pending) return;
    const operation = new AbortController();
    pending = operation;
    try {
      const meters = distanceBetween(origin, destination.coordinate);
      if (meters > longTripMeters && !await confirmLongTrip(meters)) return;
      if (operation.signal.aborted) return;
      set({ status: 'loading', destination });
      const route = await provider.getRoute(origin, destination.coordinate, operation.signal);
      if (!operation.signal.aborted) {
        set({ status: 'ready', destination, route: previewRoute(route, origin, destination.coordinate) });
      }
    } catch (error) {
      if (!operation.signal.aborted) {
        set({ status: 'error', destination, message: error instanceof Error ? error.message : 'Không tính được lộ trình.' });
      }
    } finally {
      if (pending === operation) pending = undefined;
    }
  }

  return { chooseDestination, calculate, cancel };
}
