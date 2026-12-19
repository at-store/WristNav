import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, StyleSheet, Switch, Text, View } from 'react-native';

import { bluetoothAvailable, watchBluetooth } from '../../services/watchBluetooth';
import { MockWatchTransport, scanSeconds, watchPreview, type Advertisement, type BluetoothState, type ConnectedReport, type GattReport } from '../../services/watchDiagnostic';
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
  unavailable: 'Không thể đọc Bluetooth trong trạng thái hiện tại',
};
const clock = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const gattLabels: Record<GattReport['reason'], string> = {
  completed: 'Đã lấy metadata',
  cancelled: 'Đã dừng discovery',
  timeout: 'Discovery hết thời gian chờ',
  failed: 'Kết nối hoặc discovery không hoàn tất',
  expired: 'Lựa chọn đã hết hạn hoặc không còn khớp. Hãy tra cứu FDAB lại.',
  unavailable: 'Discovery chưa sẵn sàng',
};

export function WatchLab({ colors }: { colors: Palette }) {
  const [mock] = useState(() => new MockWatchTransport());
  const [simulated, setSimulated] = useState(!bluetoothAvailable);
  const [paired, setPaired] = useState(false);
  const [state, setState] = useState<BluetoothState>('unknown');
  const [busy, setBusy] = useState<'status' | 'scan' | 'connected' | 'gatt'>();
  const [devices, setDevices] = useState<Advertisement[]>([]);
  const [connected, setConnected] = useState<ConnectedReport>();
  const [gattReport, setGattReport] = useState<GattReport>();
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
      if (status === 'background') {
        setConnected(undefined);
        void diagnostic.stop().catch(() => {});
      }
    });
    return () => {
      subscription.remove();
      operationRef.current = undefined;
      void diagnostic.stop().catch(() => {});
    };
  }, [diagnostic]);

  async function run(operation: 'status' | 'scan' | 'connected' | 'gatt', selection?: string) {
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
      } else if (operation === 'connected') {
        setConnected(undefined);
        log(paired && !simulated ? 'Tra cứu FDAB · người dùng xác nhận Mi Fitness đang kết nối' : 'Tra cứu FDAB');
        const report = await diagnostic.retrieveConnected();
        if (token !== operationRef.current) return;
        setState(report.state);
        setConnected(report);
        log(report.state === 'poweredOn' ? `Tra cứu FDAB · ${report.devices.length} mục khớp` : labels[report.state]);
      } else if (operation === 'gatt') {
        if (!selection || !connected?.devices.some(({ id, canDiscover }) => id === selection && canDiscover)) return;
        setConnected(undefined);
        setGattReport(undefined);
        const report = await diagnostic.discoverGatt(selection);
        if (token !== operationRef.current) return;
        setGattReport(report);
        log(`${gattLabels[report.reason]} · ${report.services.length} dịch vụ`);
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

  function confirmDiscovery(id: string, name: string) {
    Alert.alert('GATT Discovery', simulated ? 'Chạy discovery với dữ liệu mô phỏng?' :
      `Tạo kết nối cục bộ tới ${name} để liệt kê metadata? Mi Fitness có thể bị gián đoạn tạm thời. Nếu iOS hỏi ghép nối, hãy chọn Hủy rồi dừng discovery. WristNav không đọc, ghi hay đăng ký nhận dữ liệu characteristic.`, [
        { text: 'Hủy', style: 'cancel' },
        { text: simulated ? 'Chạy mô phỏng' : 'Xác nhận discovery', onPress: () => {
          if (AppState.currentState === 'active') void run('gatt', id);
        } },
      ]);
  }

  return (
    <>
      <Panel title="Bluetooth Diagnostic" colors={colors}>
        <Text style={{ color: colors.text }}>{simulated ? 'Nguồn: mô phỏng' : 'Nguồn: CoreBluetooth trên iPhone'}</Text>
        {!bluetoothAvailable && <Text style={{ color: colors.muted }}>Cần bản iOS standalone có module Bluetooth. Expo Go dùng dữ liệu mẫu.</Text>}
        {bluetoothAvailable && <View style={styles.switchRow}>
          <Text style={[styles.fill, { color: colors.muted }]}>Dùng dữ liệu mô phỏng</Text>
          <Switch value={simulated} disabled={!!busy} trackColor={{ true: colors.primary }}
            accessibilityLabel="Dùng dữ liệu mô phỏng" onValueChange={(enabled) => {
              setSimulated(enabled); setDevices([]); setConnected(undefined); setGattReport(undefined); setState('unknown');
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
            disabled={busy !== undefined && busy !== 'scan'} onPress={() => {
              if (busy === 'scan') {
                setConnected(undefined);
                void diagnostic.stop().catch(() => log('Không dừng được ngay, lượt quét sẽ tự hết hạn.'));
              }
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
        <Text style={{ color: colors.text, fontWeight: '700' }}>Tra cứu GATT hệ thống</Text>
        <Text style={{ color: colors.muted }}>Lọc thiết bị đang kết nối theo UUID FDAB. Kết quả khớp chỉ cho biết iOS trả về dịch vụ này.</Text>
        <Action label={busy === 'connected' ? 'Đang tra cứu…' : 'Tra cứu FDAB'} onPress={() => void run('connected')}
          disabled={!!busy} colors={colors} />
        {connected && <View accessibilityLiveRegion="polite" style={styles.lookup}>
          <Text style={{ color: colors.muted }}>{connected.state !== 'poweredOn' ? labels[connected.state] :
            connected.devices.length ? `${connected.devices.length} mục khớp bộ lọc` :
              'iOS không trả về mục khớp FDAB. Chưa thể kết luận đồng hồ đã ngắt kết nối.'}</Text>
          {connected.devices.map(({ id, name, canDiscover }) => (
            <View key={id} style={styles.deviceChoice}>
              <Text style={{ color: colors.text }}>{name ?? 'Thiết bị không tên'}</Text>
              {canDiscover && name && <Action label="GATT Discovery" disabled={!!busy} colors={colors}
                onPress={() => confirmDiscovery(id, name)} />}
            </View>
          ))}
        </View>}
        {busy === 'gatt' && <Action label="Dừng GATT Discovery" variant="danger" colors={colors}
          onPress={() => void diagnostic.stop().catch(() => log('Không dừng được ngay, discovery sẽ tự hết hạn.'))} />}
        {gattReport && <View accessibilityLiveRegion="polite" style={styles.lookup}>
          <Text style={{ color: colors.text }}>{gattLabels[gattReport.reason]} · {gattReport.services.length} dịch vụ</Text>
          <Text style={{ color: colors.muted }}>Properties chỉ mô tả khả năng do đồng hồ công bố.</Text>
          {gattReport.services.map(({ uuid, characteristics }, serviceIndex) => (
            <View key={`${uuid}-${serviceIndex}`} style={[styles.device, { borderColor: colors.line }]}>
              <Text selectable style={{ color: colors.text, fontWeight: '700' }}>Service UUID · {uuid}</Text>
              {characteristics.map(({ uuid: characteristic, properties }, index) =>
                <Text selectable key={`${characteristic}-${index}`} style={{ color: colors.muted }}>
                  {characteristic} · {properties.join(', ') || '—'}
                </Text>)}
            </View>
          ))}
        </View>}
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
  lookup: { gap: spacing.xs },
  deviceChoice: { alignItems: 'flex-start', gap: spacing.xs },
  device: { paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, gap: spacing.xs },
});
