import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Palette } from './theme';

type ActionProps = {
  label: string;
  onPress: () => void;
  disabled: boolean;
  colors: Palette;
};

export function Action({ label, onPress, disabled, colors }: ActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action, { backgroundColor: colors.accentSoft },
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      <Text style={[styles.actionText, { color: colors.accent }]}>{label}</Text>
    </Pressable>
  );
}

export function SectionTitle({ children, colors }: { children: ReactNode; colors: Palette }) {
  return (
    <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>
      {children}
    </Text>
  );
}

type TestRowProps = ActionProps & {
  icon: string;
  detail: string;
};

export function TestRow({ label, icon, detail, onPress, disabled, colors }: TestRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}. ${detail}`}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row, { backgroundColor: colors.surface, borderColor: colors.line },
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: colors.accentSoft }]} accessible={false}>
        <Text allowFontScaling={false} style={[styles.icon, { color: colors.accent }]}>{icon}</Text>
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: colors.text }]}>{label}</Text>
        <Text style={[styles.detail, { color: colors.muted }]}>{detail}</Text>
      </View>
      <Text accessible={false} style={{ color: colors.accent, fontSize: 23 }}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  action: { borderRadius: 12, minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8 },
  actionText: { fontSize: 14, fontWeight: '700' },
  sectionTitle: { fontSize: 21, fontWeight: '700', letterSpacing: -0.35 },
  dimmed: { opacity: 0.65 },
  row: {
    minHeight: 68,
    padding: 12,
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowText: { flex: 1, gap: 2 },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 23, fontWeight: '600' },
  rowTitle: { fontSize: 16, fontWeight: '700' },
  detail: { fontSize: 13, lineHeight: 18 },
});
