import { ArrowDownLeft, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUp, ArrowUpLeft, ArrowUpRight,
  CircleDashed, Flag, Navigation, RefreshCw } from '../icons';
import { StyleSheet, Text, View } from 'react-native';

import type { NavigationState } from '../../services/navigation';
import type { RouteStep } from '../../types/route';
import { formatDistance, stepAction } from '../routeInstructions';
import { elevation, radius, spacing, type Palette } from '../theme';

const arrows = {
  9: ArrowUpRight, 10: ArrowRight, 11: ArrowRight, 12: ArrowDownRight, 13: ArrowDownLeft,
  14: ArrowLeft, 15: ArrowLeft, 16: ArrowUpLeft, 18: ArrowUpRight, 19: ArrowUpLeft,
  20: ArrowUpRight, 21: ArrowUpLeft, 23: ArrowUpRight, 24: ArrowUpLeft, 26: CircleDashed, 27: CircleDashed,
  37: ArrowUpRight, 38: ArrowUpLeft,
} as const;

const labels = {
  idle: '',
  navigating: 'Đang chờ GPS đáng tin cậy',
  rerouting: 'Đang tính lại đường',
  paused: 'Đã tạm dừng',
  arrived: 'Đã đến điểm đích',
  error: 'Tạm mất chỉ dẫn',
};

export function LiveGuidance({ state, colors, followingStep, simulated, top, onHeight }: {
  state: NavigationState; colors: Palette; followingStep?: RouteStep; simulated: boolean;
  top: number; onHeight: (height: number) => void;
}) {
  const next = state.reliable && state.status === 'navigating' ? state.next : undefined;
  const Icon = next ? arrows[next.step.type as keyof typeof arrows] ?? ArrowUp :
    state.status === 'arrived' ? Flag : state.status === 'rerouting' ? RefreshCw : Navigation;
  return (
    <View pointerEvents="none" style={[styles.banner, { top, backgroundColor: colors.surface, borderColor: colors.line }]}
      onLayout={({ nativeEvent }) => onHeight(top + nativeEvent.layout.height)}>
      <View style={[styles.iconBox, { backgroundColor: colors.accentSoft }]}>
        <Icon color={colors.accent} size={35} strokeWidth={2.3} />
      </View>
      <View style={styles.copy} accessibilityLiveRegion="polite">
        {simulated && <Text style={[styles.sim, { color: colors.accent }]}>MÔ PHỎNG GPS</Text>}
        {next ? <>
          <Text style={[styles.distance, { color: colors.text }]}>{formatDistance(next.meters)}</Text>
          <Text style={[styles.action, { color: colors.text }]} numberOfLines={2}>{stepAction(next.step)}</Text>
          {next.step.street && <Text style={[styles.street, { color: colors.text }]} numberOfLines={2}>{next.step.street}</Text>}
          {followingStep && <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={1}>Sau đó · {stepAction(followingStep)}</Text>}
        </> : <Text style={[styles.action, { color: colors.text }]}>{labels[state.status]}</Text>}
        {state.status === 'error' && <Text style={{ color: colors.danger }}>Đang chờ GPS để thử lại.</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { position: 'absolute', left: spacing.lg, right: spacing.lg, flexDirection: 'row', alignItems: 'center',
    gap: spacing.md, borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, boxShadow: elevation },
  copy: { flex: 1, gap: 3 },
  iconBox: { width: 62, height: 62, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
  sim: { fontSize: 11, fontWeight: '800' },
  distance: { fontSize: 37, fontWeight: '800', letterSpacing: -1, fontVariant: ['tabular-nums'] },
  action: { fontSize: 17, fontWeight: '700' },
  street: { fontSize: 16, fontWeight: '600' },
});
