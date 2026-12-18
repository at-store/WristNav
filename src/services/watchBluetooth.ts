import { createBluetoothTransport, unavailableDiagnostic } from './watchDiagnostic';

export const bluetoothAvailable = false;
export const watchBluetooth = createBluetoothTransport(unavailableDiagnostic);
