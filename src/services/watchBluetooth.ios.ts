import { requireOptionalNativeModule } from 'expo';

import { createBluetoothTransport, unavailableDiagnostic, type BluetoothDiagnosticBridge } from './watchDiagnostic';

const native = requireOptionalNativeModule<BluetoothDiagnosticBridge>('WristNavBluetooth');
export const bluetoothAvailable = Boolean(native);
export const watchBluetooth = createBluetoothTransport(native ?? unavailableDiagnostic);
