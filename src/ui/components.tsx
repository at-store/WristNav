import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { ChevronRight } from './icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, targetSize, type, type Palette } from './theme';

type ActionProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  colors: Palette;
  icon?: LucideIcon;
  variant?: 'secondary' | 'primary' | 'danger';
};

export function Action({ label, onPress, disabled, colors, icon: Icon, variant = 'secondary' }: ActionProps) {
  const backgroundColor = variant === 'primary' ? colors.primary : variant === 'danger' ? colors.dangerSoft : colors.raised;
  const color = variant === 'primary' ? colors.onPrimary : variant === 'danger' ? colors.danger : colors.text;
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.action, { backgroundColor, opacity: disabled ? 0.55 : pressed ? 0.75 : 1 }]}>
      {Icon && <Icon size={18} color={color} />}
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ label, onPress, disabled, colors, icon: Icon }: ActionProps & { icon: LucideIcon }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.iconButton, { backgroundColor: colors.surface, borderColor: colors.line,
        opacity: disabled ? 0.65 : pressed ? 0.78 : 1 }]}>
      <Icon size={21} color={colors.accent} />
    </Pressable>
  );
}

export function SectionTitle({ children, colors }: { children: ReactNode; colors: Palette }) {
  return <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{children}</Text>;
}

export function ScreenScroll({ title, children, colors, keepBelowStatusBar = false }: {
  title: string; children: ReactNode; colors: Palette; keepBelowStatusBar?: boolean;
}) {
  const { top } = useSafeAreaInsets();
  const scroll = (
    <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive"
      style={{ backgroundColor: colors.background }} contentInsetAdjustmentBehavior="never"
      contentContainerStyle={[styles.page, { paddingTop: (keepBelowStatusBar ? 0 : top) + spacing.md }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{title}</Text>
      {children}
    </ScrollView>
  );
  return keepBelowStatusBar ? <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: top }}>{scroll}</View> : scroll;
}

export function Panel({ children, colors, title }: { children: ReactNode; colors: Palette; title?: string }) {
  return (
    <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      {title && <SectionTitle colors={colors}>{title}</SectionTitle>}
      {children}
    </View>
  );
}

export function SettingRow({ icon: Icon, label, detail, colors, control }: {
  icon: LucideIcon; label: string; detail?: string; colors: Palette; control?: ReactNode;
}) {
  return <View style={styles.row}>
    <Icon size={19} color={colors.accent} />
    <View style={styles.rowText}>
      <Text style={[styles.rowTitle, { color: colors.text }]}>{label}</Text>
      {detail && <Text style={[styles.detail, { color: colors.muted }]}>{detail}</Text>}
    </View>
    {control}
  </View>;
}

export function ChoiceGroup<T extends string | number>({ label, choices, value, onSelect, colors }: {
  label: string; choices: readonly { value: T; label: string }[]; value: T; onSelect: (value: T) => void; colors: Palette;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.choices, { backgroundColor: colors.raised }]}>
      {choices.map((choice) => {
        const selected = choice.value === value;
        return (
          <Pressable key={choice.value} accessibilityRole="radio" accessibilityState={{ checked: selected }}
            onPress={() => onSelect(choice.value)}
            style={[styles.choice, { backgroundColor: selected ? colors.accentSoft : 'transparent' }]}>
            <Text style={[styles.actionText, { color: selected ? colors.accent : colors.muted, textAlign: 'center' }]}>
              {choice.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function TestRow({ label, icon: Icon, detail, onPress, disabled, colors }: ActionProps & { detail: string }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: disabled ? 0.55 : pressed ? 0.75 : 1 }]}>
      {Icon && <Icon size={21} color={colors.accent} />}
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: colors.text }]}>{label}</Text>
        <Text style={[styles.detail, { color: colors.muted }]}>{detail}</Text>
      </View>
      <ChevronRight size={17} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  action: { borderRadius: radius.md, minHeight: targetSize, justifyContent: 'center', alignItems: 'center',
    flexDirection: 'row', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm },
  actionText: { fontSize: type.body, fontWeight: '700', flexShrink: 1 },
  iconButton: { width: targetSize, height: targetSize, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: type.title, fontWeight: '800', letterSpacing: -1.2 },
  sectionTitle: { fontSize: type.heading, fontWeight: '700', letterSpacing: -0.45 },
  page: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg, width: '100%', maxWidth: 640, alignSelf: 'center' },
  panel: { borderRadius: radius.lg, borderWidth: 1, gap: spacing.md, padding: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: targetSize },
  rowText: { flex: 1, gap: spacing.xs },
  rowTitle: { fontSize: type.body, fontWeight: '700' },
  detail: { fontSize: type.caption },
  choices: { flexDirection: 'row', flexWrap: 'wrap', borderRadius: radius.md, padding: 4, gap: 4 },
  choice: { flexGrow: 1, borderRadius: radius.sm, minHeight: targetSize, justifyContent: 'center', padding: spacing.sm },
});
