import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useReduceMotion } from '../hooks/useAppearance';
import { SectionTitle } from './components';
import { radius, spacing, type Palette } from './theme';

export function Dialog({ colors, title, onClose, children }: {
  colors: Palette; title: string; onClose: () => void; children: ReactNode;
}) {
  const reduced = useReduceMotion();
  return (
    <Modal transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={onClose}>
      <SafeAreaView style={[styles.overlay, { backgroundColor: colors.scrim }]}>
        <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={onClose} />
        <View accessibilityViewIsModal style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <SectionTitle colors={colors}>{title}</SectionTitle>
            {children}
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', padding: spacing.lg },
  card: { width: '100%', maxWidth: 440, maxHeight: '85%', flexShrink: 1, borderRadius: radius.lg, borderWidth: 1 },
  content: { gap: spacing.md, padding: spacing.lg },
});
