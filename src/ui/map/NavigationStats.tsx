import { StyleSheet, Text, View } from 'react-native';

import { radius, spacing, type Palette } from '../theme';
import type { navigationReadouts } from './navigationReadouts';

export function NavigationStats({ colors, readings }: {
  colors: Palette;
  readings: ReturnType<typeof navigationReadouts>;
}) {
  const arrival = readings.eta === undefined ? undefined : new Date(readings.eta).toLocaleTimeString('vi-VN', {
    hour: '2-digit', minute: '2-digit',
  });
  return (
    <View style={styles.summary}>
      <View style={styles.row}>
        <Stat colors={colors} label="Còn lại" reading={readings.remaining} />
        <Stat colors={colors} label="Thời gian còn lại (dự kiến)" reading={readings.duration} />
        <Stat colors={colors} label="Tốc độ" reading={readings.speed === undefined ? undefined : `${readings.speed} km/h`} />
      </View>
      {readings.paused ? (
        <Text style={[styles.note, { color: colors.muted }]}>Quãng đường và thời gian tại lúc tạm dừng</Text>
      ) : arrival && (
        <Text style={[styles.note, { color: colors.muted }]}>Dự kiến đến lúc <Text style={{ color: colors.text, fontWeight: '700' }}>{arrival}</Text></Text>
      )}
    </View>
  );
}

function Stat({ label, reading, colors }: { label: string; reading?: string; colors: Palette }) {
  const [value, ...units] = reading?.split(' ') ?? ['—'];
  return (
    <View accessible accessibilityLabel={`${label}: ${reading ?? 'chưa có dữ liệu'}`}
      style={[styles.stat, { backgroundColor: colors.raised }]}>
      <Text style={[styles.value, { color: colors.text }]}>{value}
        {units.length > 0 && <Text style={[styles.unit, { color: colors.muted }]}> {units.join(' ')}</Text>}
      </Text>
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { paddingHorizontal: spacing.md, paddingBottom: spacing.xs, gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' },
  stat: { flexGrow: 1, flexBasis: 92, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.sm },
  value: { fontSize: 26, fontWeight: '800', fontVariant: ['tabular-nums'] },
  unit: { fontSize: 13, fontWeight: '600' },
  label: { fontSize: 11, fontWeight: '600' },
  note: { fontSize: 12, fontWeight: '500', textAlign: 'center' },
});
