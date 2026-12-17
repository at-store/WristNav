import { coordinateAt, prepareGeometry } from './navigationGeometry';
import type { LocationFix } from './location';
import { distanceBetween } from '../types/distance';
import type { PlannedRoute, RoutingProvider } from '../types/route';

export type Simulation = { enabled: boolean; kmh: number; mode: 'normal' | 'offRoute' | 'noise' | 'lost' };
export const defaultSimulation: Simulation = { enabled: false, kmh: 36, mode: 'normal' };

export function createSimulationSource() {
  let previousRoute: PlannedRoute | undefined;
  let simulator: ReturnType<typeof createGpsSimulator> | undefined;
  return {
    sample(route: PlannedRoute, settings: Simulation, timestamp: number) {
      if (!simulator || previousRoute !== route) {
        previousRoute = route;
        simulator = createGpsSimulator(route);
      }
      return simulator.sample(settings, timestamp);
    },
    async reroute(...[origin, , , via]: Parameters<RoutingProvider['getRoute']>) {
      if (!simulator) throw new Error('Chưa có tuyến mô phỏng.');
      return simulator.reroute(origin, Boolean(via));
    },
    reset() { simulator = undefined; previousRoute = undefined; },
  };
}

export function createGpsSimulator(route: PlannedRoute) {
  const geometry = prepareGeometry(route);
  let cursor = 0;
  let ticks = 0;
  return {
    sample(settings: Simulation, timestamp: number): LocationFix | undefined {
      if (settings.mode === 'lost') return;
      const segment = geometry.segments.find((item) => cursor < item.offset + item.length) ?? geometry.segments.at(-1);
      const point = coordinateAt(geometry, cursor);
      if (!point || !segment) return;
      const speed = settings.kmh / 3.6;
      const angle = Math.atan2(
        (segment.end.longitude - segment.start.longitude) * Math.cos(point.latitude * Math.PI / 180),
        segment.end.latitude - segment.start.latitude,
      );
      const noisy = settings.mode === 'noise' && ++ticks % 2 === 0;
      const offset = settings.mode === 'offRoute' ? 100 : noisy ? 75 : 0;
      if (settings.mode !== 'offRoute') cursor = Math.min(geometry.length, cursor + speed);
      return {
        coordinate: {
          latitude: point.latitude - Math.sin(angle) * offset / 111_195,
          longitude: point.longitude + Math.cos(angle) * offset / (111_195 * Math.cos(point.latitude * Math.PI / 180)),
        },
        timestamp, accuracy: noisy ? 85 : 5, speed,
        heading: (angle * 180 / Math.PI + 360) % 360,
      };
    },
    reroute(origin: LocationFix['coordinate'], keepVia = false): PlannedRoute {
      const position = coordinateAt(geometry, cursor);
      const tail = geometry.segments.filter((segment) => segment.offset + segment.length > cursor);
      if (!position || !tail.length) return route;
      const first = geometry.maneuvers.findIndex(({ offset }) => offset > cursor);
      const upcoming = first < 0 ? [] : geometry.maneuvers.slice(first);
      const connector = distanceBetween(origin, position);
      const paths = keepVia ? [
        [origin, position, ...tail.filter((segment) => segment.leg === 0).map((segment) => segment.end)],
        route.paths[1],
      ] : [[origin, position, ...tail.map((segment) => segment.end)]];
      return {
        paths,
        distanceMeters: connector + geometry.length - cursor,
        durationSeconds: route.durationSeconds * (geometry.length - cursor + connector) / geometry.length,
        steps: [
          { id: 'simulation-start', type: 1, instruction: 'Tiếp tục mô phỏng', distanceBeforeMeters: 0 },
          ...upcoming.map(({ step, offset }, index) => ({
            ...step, shape: undefined,
            distanceBeforeMeters: index === 0 ? connector + offset - cursor : offset - upcoming[index - 1].offset,
          })),
        ],
      };
    },
  };
}
