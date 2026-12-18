import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import type { WatchFrame } from '../../services/watchTransport';
import { ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUp, Flag } from '../icons';
import { formatDistance } from '../routeInstructions';
import { radius, spacing, type Palette } from '../theme';

const directions = { left: ArrowLeft, right: ArrowRight, straight: ArrowUp, uturn: ArrowDownLeft, arrive: Flag };
const gpsLabels = { ready: 'GPS sẵn sàng', waiting: 'Đang chờ GPS', lost: 'Mất GPS' };

export function WatchPreview({ frame, colors }: { frame: WatchFrame; colors: Palette }) {
  const Icon = directions[frame.direction];
  const eta = frame.eta === undefined ? '—' : new Date(frame.eta).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const points = frame.route.flat();
  const coordinates = points.map(({ latitude, longitude }) => [longitude, latitude]);
  const xs = coordinates.map(([x]) => x);
  const ys = coordinates.map(([, y]) => y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const scale = Math.max((maxX - minX) / 150, (maxY - minY) / 66) || 1;
  const project = ({ latitude, longitude }: (typeof points)[number]) =>
    [90 + (longitude - (minX + maxX) / 2) / scale, 42 - (latitude - (minY + maxY) / 2) / scale] as const;
  const endpoint = points.at(-1);

  return (
    <View style={[styles.frame, { backgroundColor: colors.raised, borderColor: colors.line }]}>
      <Icon size={52} color={colors.accent} />
      <Text style={[styles.distance, { color: colors.text }]}>{frame.turnMeters === undefined ? '—' : formatDistance(frame.turnMeters)}</Text>
      <Text style={[styles.street, { color: colors.text }]}>{frame.street ?? '—'}</Text>
      <Text style={[styles.copy, { color: colors.muted }]}>{frame.speedKmh ?? '—'} km/h · ETA {eta}</Text>
      {frame.remainingMeters !== undefined && <Text style={{ color: colors.muted }}>Còn {formatDistance(frame.remainingMeters)}</Text>}
      <Text style={{ color: colors.muted }}>{frame.rerouting ? 'Đang tính lại tuyến' : gpsLabels[frame.gps]}</Text>
      {endpoint && (
        <View accessible accessibilityLabel="Sơ đồ tuyến đường minh họa" style={styles.diagram}>
          <Svg width="100%" height={84} viewBox="0 0 180 84">
            {frame.route.map((path, index) => <Polyline key={index}
              points={path.map((point) => project(point).join(',')).join(' ')}
              stroke={colors.route} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" fill="none" />)}
            <Circle cx={project(endpoint)[0]} cy={project(endpoint)[1]} r={4} fill={colors.pin} />
          </Svg>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignItems: 'center', borderRadius: radius.xl, padding: spacing.md, gap: spacing.xs, borderWidth: 1 },
  distance: { fontSize: 34, fontWeight: '800' },
  street: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  copy: { textAlign: 'center' },
  diagram: { width: '100%', maxWidth: 240 },
});
