import { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Switch, Text, View } from 'react-native';

import { bluetoothAvailable, watchBluetooth } from '../../services/watchBluetooth';
import { MockWatchTransport, scanSeconds, watchPreview, type Advertisement, type BluetoothState } from '../../services/watchDiagnostic';
import { Action, Panel } from '../components';
import { spacing, type Palette } from '../theme';
import { WatchPreview } from './WatchPreview';

const labels: Record<BluetoothState, string> = {
  unknown: 'Chưa rõ · kiểm tra lại sau khi cấp quyền',
  resetting: 'Bluetooth đang khởi động lại',
  unsupported: 'iPhone báo không hỗ trợ BLE',
  unauthorized: 'Chưa cấp quyền Bluetooth cho WristNav',
  poweredOff: 'Bluetooth đang tắt',
  poweredOn: 'Bluetooth đang bật',
  unavailable: 'Cần bản iOS standalone có module Bluetooth',
};
const clock = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });

export function WatchLab({ colors }: { colors: Palette }) {
  const [mock] = useState(() => new MockWatchTransport());
  const [simulated, setSimulated] = useState(!bluetoothAvailable);
  const [paired, setPaired] = useState(false);
  const [state, setState] = useState<BluetoothState>('unknown');
  const [busy, setBusy] = useState<'status' | 'scan'>();
  const [devices, setDevices] = useState<Advertisement[]>([]);
  const [journal, setJournal] = useState<{ id: number; text: string }[]>([]);
  const [preview] = useState(() => watchPreview(Date.now()));
  const nextLog = useRef(0);
  const operationRef = useRef<symbol | undefined>(undefined);
  const diagnostic = (simulated ? mock : watchBluetooth).diagnostic;

  function log(message: string, mockSource = simulated) {
    const entry = { id: ++nextLog.current, text: `${clock.format(new Date())} · ${mockSource ? 'Mô phỏng' : 'iOS'} · ${message}` };
    setJournal((previous) => [entry, ...previous].slice(0, 12));
  }

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'background') void diagnostic.stop().catch(() => {});
    });
    return () => {
      subscription.remove();
      operationRef.current = undefined;
      void diagnostic.stop().catch(() => {});
    };
  }, [diagnostic]);

  async function run(operation: 'status' | 'scan') {
    if (operationRef.current) return;
    const token = Symbol();
    operationRef.current = token;
    setBusy(operation);
    try {
      if (operation === 'status') {
        const current = await diagnostic.status();
        if (token !== operationRef.current) return;
        setState(current);
        log(labels[current]);
      } else {
        setDevices([]);
        log(paired && !simulated ? 'Bắt đầu quét · người dùng xác nhận Mi Fitness đang kết nối' : 'Bắt đầu quét');
        const report = await diagnostic.scan(scanSeconds);
        if (token !== operationRef.current) return;
        setState(report.state);
        setDevices(report.devices);
        log(report.reason === 'completed' ? `Quét xong · ${report.devices.length} quảng bá` :
          report.reason === 'cancelled' ? 'Đã dừng quét' : labels[report.state]);
      }
    } catch {
      if (token === operationRef.current) log('Lỗi chẩn đoán Bluetooth. Hãy thử lại.');
    } finally {
      if (token === operationRef.current) {
        operationRef.current = undefined;
        setBusy(undefined);
      }
    }
  }

  return (
    <>
      <Panel title="Bluetooth Diagnostic" colors={colors}>
        <Text style={{ color: colors.text }}>{simulated ? 'Nguồn: mô phỏng' : 'Nguồn: CoreBluetooth trên iPhone'}</Text>
        {!bluetoothAvailable && <Text style={{ color: colors.muted }}>{labels.unavailable}. Expo Go dùng dữ liệu mẫu.</Text>}
        {bluetoothAvailable && <View style={styles.switchRow}>
          <Text style={[styles.fill, { color: colors.muted }]}>Dùng dữ liệu mô phỏng</Text>
          <Switch value={simulated} disabled={!!busy} trackColor={{ true: colors.primary }}
            accessibilityLabel="Dùng dữ liệu mô phỏng" onValueChange={(enabled) => {
              setSimulated(enabled); setDevices([]); setState('unknown');
            }} />
        </View>}
        <Text accessibilityLiveRegion="polite" style={{ color: colors.muted }}>{labels[state]}</Text>
        {!simulated && <View style={styles.switchRow}>
          <Text style={[styles.fill, { color: colors.muted }]}>Tôi đã xác nhận Mi Fitness đang kết nối</Text>
          <Switch value={paired} onValueChange={setPaired} disabled={!!busy}
            accessibilityLabel="Xác nhận Mi Fitness đang kết nối" trackColor={{ true: colors.primary }} />
        </View>}
        <View style={styles.switchRow}>
          <Action label="Kiểm tra trạng thái" onPress={() => void run('status')} disabled={!!busy} colors={colors} />
          <Action label={busy === 'scan' ? 'Dừng quét' : 'Quét BLE'} variant="primary" colors={colors}
            disabled={busy === 'status'} onPress={() => {
              if (busy === 'scan') void diagnostic.stop().catch(() => log('Không dừng được ngay, lượt quét sẽ tự hết hạn.'));
              else void run('scan');
            }} />
        </View>
        <Text style={{ color: colors.muted }}>Quét tối đa {scanSeconds} giây. Thấy quảng bá chỉ xác nhận có tín hiệu BLE. Hãy kiểm tra ghép nối trong Mi Fitness.</Text>
        {devices.map((device) => <View key={device.id} style={[styles.device, { borderColor: colors.line }]}>
          <Text selectable style={{ color: colors.text }}>{device.name ?? 'Thiết bị không tên'} · {device.rssi === undefined ? 'RSSI —' : `${device.rssi} dBm`}</Text>
          <Text selectable style={{ color: colors.muted }}>
            {device.services.length ? `UUID quảng bá: ${device.services.join(', ')}` : 'Quảng bá không kèm UUID dịch vụ'}
          </Text>
        </View>)}
        <Text style={{ color: colors.text, fontWeight: '700' }}>Nhật ký phiên</Text>
        {journal.length ? journal.map(({ id, text }) => <Text key={id} style={{ color: colors.muted }}>{text}</Text>) :
          <Text style={{ color: colors.muted }}>Chưa có thao tác chẩn đoán.</Text>}
      </Panel>
      <Panel title="Xem trước dẫn đường" colors={colors}>
        <Text style={{ color: colors.muted }}>Giao diện mô phỏng trên iPhone · dữ liệu và sơ đồ tuyến mẫu.</Text>
        <WatchPreview colors={colors} frame={preview} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  fill: { flex: 1 },
  device: { paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, gap: spacing.xs },
});
