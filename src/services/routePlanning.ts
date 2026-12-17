import { distanceBetween } from '../types/distance';
import { isCoordinate, type Coordinate, type Destination, type PlannedRoute, type RoutingProvider } from '../types/route';

export const longTripMeters = 50_000;
export const endpointWarningMeters = 150;

export type RoutePreview = PlannedRoute & {
  origin: Coordinate;
  target: Coordinate;
  via?: Coordinate;
  offsets: { start: number; end: number };
};

export type PlanState = {
  destination?: Destination;
  route?: RoutePreview;
  routes?: RoutePreview[];
  via?: Coordinate;
  status: 'idle' | 'loading' | 'ready' | 'error';
  message?: string;
};

export function previewRoute(route: PlannedRoute, origin: Coordinate, target: Coordinate, via?: Coordinate): RoutePreview {
  const start = route.paths[0]?.[0];
  const end = route.paths.at(-1)?.at(-1);
  if (!start || !end || !isCoordinate(start) || !isCoordinate(end)) {
    throw new Error('Tuyến đường thiếu điểm đầu hoặc điểm cuối hợp lệ.');
  }
  if (via) {
    const before = route.paths[0]?.at(-1);
    const after = route.paths[1]?.[0];
    if (route.paths.length !== 2 || !before || !after ||
        distanceBetween(before, via) > endpointWarningMeters || distanceBetween(after, via) > endpointWarningMeters) {
      throw new Error('Tuyến đường không đi đủ gần điểm trung gian.');
    }
  }
  return { ...route, origin, target, via, offsets: { start: distanceBetween(origin, start), end: distanceBetween(target, end) } };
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
    if (state.status === 'loading') set({ status: 'idle', destination: state.destination, via: state.via });
  }

  function chooseVia(via?: Coordinate) {
    if (!state.destination || (via && !isCoordinate(via))) return;
    cancel();
    set({ status: 'idle', destination: state.destination, via });
  }

  function selectRoute(index: number) {
    const route = state.routes?.[index];
    if (state.status === 'ready' && route) set({ ...state, route });
  }

  function chooseDestination(value?: Destination) {
    if (value && (!isCoordinate(value.coordinate) || (value.source !== 'pin' && value.countryCode !== 'vn'))) return;
    cancel();
    set({ status: 'idle', destination: value });
  }

  async function calculate(origin: Coordinate, confirmLongTrip: (meters: number) => Promise<boolean>) {
    const { destination, via } = state;
    if (!destination || !isCoordinate(origin) || pending) return;
    const operation = new AbortController();
    pending = operation;
    try {
      const meters = via ? distanceBetween(origin, via) + distanceBetween(via, destination.coordinate)
        : distanceBetween(origin, destination.coordinate);
      if (meters > longTripMeters && !await confirmLongTrip(meters)) return;
      if (operation.signal.aborted) return;
      set({ status: 'loading', destination, via });
      const candidates = provider.getRoutes
        ? await provider.getRoutes(origin, destination.coordinate, operation.signal, via)
        : [await provider.getRoute(origin, destination.coordinate, operation.signal, via)];
      if (!operation.signal.aborted) {
        const routes = candidates.slice(0, via ? 1 : 3)
          .map((route) => previewRoute(route, origin, destination.coordinate, via))
          .filter(({ offsets }, index) => index === 0 ||
            (offsets.start <= endpointWarningMeters && offsets.end <= endpointWarningMeters));
        if (!routes.length) throw new Error('Không có tuyến đường hợp lệ.');
        set({ status: 'ready', destination, via, routes, route: routes[0] });
      }
    } catch (error) {
      if (!operation.signal.aborted) {
        set({ status: 'error', destination, via, message: error instanceof Error ? error.message : 'Không tính được lộ trình.' });
      }
    } finally {
      if (pending === operation) pending = undefined;
    }
  }

  return { chooseDestination, chooseVia, selectRoute, calculate, cancel };
}
