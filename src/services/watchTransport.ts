import type { NotificationScenario } from '../types/notifications';
import { isCoordinate, type Coordinate } from '../types/route';

export type WatchFrame = {
  direction: 'left' | 'right' | 'straight' | 'uturn' | 'arrive';
  turnMeters?: number;
  street?: string;
  speedKmh?: number;
  remainingMeters?: number;
  eta?: number;
  gps: 'ready' | 'waiting' | 'lost';
  rerouting: boolean;
  route: Coordinate[][];
};

export type WatchPayload =
  | { kind: 'notification'; scenario: NotificationScenario }
  | { kind: 'navigation'; frame: WatchFrame };

export type WatchReceipt = { status: 'submitted'; requestId: string } | { status: 'preview' } | { status: 'unsupported' };

export interface WatchTransport {
  send(payload: WatchPayload): Promise<WatchReceipt>;
}

type Evidence = 'device-verified' | 'vendor-documented' | 'unverified' | 'no-public-path';
export type WatchCapabilities = Record<
  'notificationRelay' | 'bleRadio' | 'pairedAdvertising' | 'watchfaceCustomization' | 'nativeApps' | 'dynamicNavigation' | 'routeDrawing',
  Evidence
>;

export const redmiWatch5Active: WatchCapabilities = {
  notificationRelay: 'device-verified',
  bleRadio: 'vendor-documented',
  pairedAdvertising: 'unverified',
  watchfaceCustomization: 'vendor-documented',
  nativeApps: 'no-public-path',
  dynamicNavigation: 'unverified',
  routeDrawing: 'unverified',
};

export function createNotificationTransport(schedule: (scenario: NotificationScenario) => Promise<string>) {
  return {
    async send(payload: WatchPayload) {
      if (payload.kind !== 'notification') return { status: 'unsupported' } as const;
      return { status: 'submitted', requestId: await schedule(payload.scenario) } as const;
    },
  } satisfies WatchTransport;
}

export function simplifyWatchRoute(paths: Coordinate[][]) {
  const maxPointsPerLeg = 48;
  return paths.flatMap((path) => {
    if (path.length < 2 || !path.every(isCoordinate)) return [];
    const count = Math.min(maxPointsPerLeg, path.length);
    return [Array.from({ length: count }, (_, index) => path[Math.round(index * (path.length - 1) / (count - 1))])];
  });
}
