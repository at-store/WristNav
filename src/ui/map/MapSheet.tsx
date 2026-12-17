import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Animated, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useReduceMotion } from '../../hooks/useAppearance';
import { radius, spacing, type Palette } from '../theme';
import { compactHandleHeight, nextSheetSnap, sheetLabels, type SheetSnap } from './sheetLayout';

export function MapSheet({ colors, snap, setSnap, heights, onFooterHeight, footer, children, compact,
  summary, onSummaryHeight, onDetailsHeight }: {
  colors: Palette;
  snap: SheetSnap;
  setSnap: (snap: SheetSnap) => void;
  heights: [number, number, number];
  onFooterHeight: (height: number) => void;
  footer: ReactNode;
  children: ReactNode;
  compact?: boolean;
  summary?: ReactNode;
  onSummaryHeight?: (height: number) => void;
  onDetailsHeight?: (height: number) => void;
}) {
  const reduced = useReduceMotion();
  const [animated] = useState(() => new Animated.Value(0));
  const height = heights[snap];
  useEffect(() => {
    if (reduced) {
      animated.setValue(height);
      return;
    }
    const transition = Animated.timing(animated, { toValue: height, duration: 180, useNativeDriver: false });
    transition.start();
    return () => transition.stop();
  }, [animated, height, reduced]);

  const [minimum, , maximum] = heights;
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dy) > 6,
    onPanResponderGrant: () => animated.stopAnimation(),
    onPanResponderMove: (_event, gesture) => animated.setValue(Math.max(minimum, Math.min(maximum, height - gesture.dy))),
    onPanResponderRelease: (_event, gesture) => {
      const next = nextSheetSnap(snap, gesture.dy, gesture.vy);
      if (next === snap) animated.setValue(height);
      else setSnap(next);
    },
    onPanResponderTerminate: () => animated.setValue(height),
  }), [animated, height, minimum, maximum, snap, setSnap]);

  return (
    <Animated.View style={[styles.sheet, { height: animated, backgroundColor: colors.surface, borderColor: colors.line }]}>
      <View {...pan.panHandlers}>
        <Pressable
          accessibilityRole="adjustable"
          accessibilityLabel="Bảng lộ trình"
          accessibilityValue={{ text: sheetLabels[snap] }}
          accessibilityActions={[{ name: 'increment', label: 'Mở rộng' }, { name: 'decrement', label: 'Thu gọn' }]}
          onAccessibilityAction={({ nativeEvent }) => setSnap(nextSheetSnap(snap, nativeEvent.actionName === 'increment' ? -40 : 40))}
          onPress={() => setSnap(snap === 2 ? 0 : snap === 0 ? 1 : 2)}
          style={[styles.handleTarget, compact && styles.compactHandle]}
        >
          <View style={[styles.handle, { backgroundColor: colors.muted }]} />
        </Pressable>
      </View>
      {summary && <View onLayout={({ nativeEvent }) => onSummaryHeight?.(nativeEvent.layout.height)}>{summary}</View>}
      <ScrollView keyboardShouldPersistTaps="handled" style={styles.body}
        accessibilityElementsHidden={compact && snap === 0}
        importantForAccessibility={compact && snap === 0 ? 'no-hide-descendants' : 'auto'}
        onContentSizeChange={onDetailsHeight ? (_, measured) => onDetailsHeight(measured) : undefined}
        contentContainerStyle={[styles.content, compact && styles.compactContent]}>
        {children}
      </ScrollView>
      <View onLayout={({ nativeEvent }) => onFooterHeight(nativeEvent.layout.height)} style={footer ? [styles.footer, { borderColor: colors.line }] : undefined}>
        {footer}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    borderWidth: 1, borderBottomWidth: 0, overflow: 'hidden' },
  handleTarget: { height: 44, alignItems: 'center', justifyContent: 'center' },
  compactHandle: { height: compactHandleHeight },
  handle: { width: 34, height: 4, borderRadius: radius.pill, opacity: 0.55 },
  body: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.md },
  compactContent: { paddingBottom: 0, gap: spacing.xs },
  footer: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
});
