import { simplifyWatchRoute, type WatchFrame, type WatchTransport } from './watchTransport';

export type BluetoothState = 'unknown' | 'resetting' | 'unsupported' | 'unauthorized' | 'poweredOff' | 'poweredOn' | 'unavailable';
export type Advertisement = { id: string; name?: string; rssi?: number; services: string[] };
export type ScanReport = {
  state: BluetoothState;
  reason: 'completed' | 'cancelled' | 'unavailable';
  devices: Advertisement[];
};
export type ConnectedReport = {
  state: BluetoothState;
  devices: { id: string; name?: string; canDiscover: boolean }[];
};
export type GattReport = {
  reason: 'completed' | 'cancelled' | 'timeout' | 'failed' | 'expired' | 'unavailable';
  services: { uuid: string; characteristics: { uuid: string; properties: string[] }[] }[];
};

export const scanSeconds = 8;

export interface BluetoothDiagnosticBridge {
  status(): Promise<BluetoothState>;
  scan(seconds: number): Promise<ScanReport>;
  retrieveConnected(): Promise<ConnectedReport>;
  discoverGatt(selection: string): Promise<GattReport>;
  stop(): Promise<void>;
}

export interface BluetoothTransport extends WatchTransport {
  diagnostic: BluetoothDiagnosticBridge;
}

export function createBluetoothTransport(diagnostic: BluetoothDiagnosticBridge): BluetoothTransport {
  return { diagnostic, async send() { return { status: 'unsupported' }; } };
}

export const unavailableDiagnostic: BluetoothDiagnosticBridge = {
  async status() { return 'unavailable'; },
  async scan() { return { state: 'unavailable', reason: 'unavailable', devices: [] }; },
  async retrieveConnected() { return { state: 'unavailable', devices: [] }; },
  async discoverGatt() { return { reason: 'unavailable', services: [] }; },
  async stop() {},
};

export class MockWatchTransport implements BluetoothTransport {
  private timer?: ReturnType<typeof setTimeout>;
  private finish?: (result: ScanReport) => void;
  private selection?: string;
  private lookupNumber = 0;
  private gattTimer?: ReturnType<typeof setTimeout>;
  private finishGatt?: (result: GattReport) => void;

  send: WatchTransport['send'] = async () => ({ status: 'preview' });

  diagnostic: BluetoothDiagnosticBridge = {
    status: async () => 'poweredOn',
    retrieveConnected: async () => {
      const id = `mock-system-${++this.lookupNumber}`;
      this.selection = id;
      return { state: 'poweredOn', devices: [{ id, name: 'Redmi Watch 5 Active · mô phỏng', canDiscover: true }] };
    },
    discoverGatt: async (selection) => {
      if (this.finishGatt) return { reason: 'unavailable', services: [] };
      if (!this.selection || selection !== this.selection) return { reason: 'expired', services: [] };
      this.selection = undefined;
      return new Promise<GattReport>((resolve) => {
        this.finishGatt = resolve;
        this.gattTimer = setTimeout(() => this.completeGatt({
          reason: 'completed',
          services: [{ uuid: '180F', characteristics: [{ uuid: '2A19', properties: ['Read', 'Notify'] }] }],
        }), 250);
      });
    },
    scan: async () => {
      this.complete({ state: 'poweredOn', reason: 'cancelled', devices: [] });
      return new Promise<ScanReport>((resolve) => {
        this.finish = resolve;
        this.timer = setTimeout(() => this.complete({
          state: 'poweredOn', reason: 'completed',
          devices: [{ id: 'mock-watch', name: 'Đồng hồ mẫu', rssi: -61, services: ['180F'] },
            { id: 'mock-anonymous', services: [] }],
        }), 250);
      });
    },
    stop: async () => {
      this.selection = undefined;
      this.complete({ state: 'poweredOn', reason: 'cancelled', devices: [] });
      this.completeGatt({ reason: 'cancelled', services: [] });
    },
  };

  private completeGatt(result: GattReport) {
    clearTimeout(this.gattTimer);
    const finish = this.finishGatt;
    this.finishGatt = undefined;
    finish?.(result);
  }

  private complete(result: ScanReport) {
    clearTimeout(this.timer);
    const finish = this.finish;
    this.finish = undefined;
    finish?.(result);
  }
}

export function watchPreview(now: number): WatchFrame {
  return {
    direction: 'right', turnMeters: 120, street: 'Đường minh họa', speedKmh: 28, remainingMeters: 2400, eta: now + 360_000,
    gps: 'ready', rerouting: false,
    route: simplifyWatchRoute([[
      { latitude: 0, longitude: 0 }, { latitude: 0.002, longitude: 0.002 },
      { latitude: 0.002, longitude: 0.005 }, { latitude: 0.006, longitude: 0.005 },
      { latitude: 0.006, longitude: 0.008 },
    ]]),
  };
}
