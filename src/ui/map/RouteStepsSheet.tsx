import { useState } from 'react';
import { FlatList, Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { useNotificationTest } from '../../hooks/useNotificationTest';
import type { NotificationLogEntry } from '../../types/notifications';
import type { PlannedRoute, RouteStep } from '../../types/route';
import { Action, SectionTitle } from '../components';
import { formatDistance, formatDuration, stepAction, stepDetail, stepNotification } from '../routeInstructions';
import type { Palette } from '../theme';
import { useReduceMotion } from '../../hooks/useAppearance';

export function RouteStepsSheet({ colors, route, notifications, onClose }: {
  colors: Palette;
  route: PlannedRoute;
  notifications: ReturnType<typeof useNotificationTest>;
  onClose: () => void;
}) {
  const [feedback, setFeedback] = useState<NotificationLogEntry>();
  const reduced = useReduceMotion();

  async function sendStep(step: RouteStep, index: number) {
    const result = await notifications.send(stepNotification(step, index));
    if (result) setFeedback(result);
  }

  return (
    <Modal animationType={reduced ? 'none' : 'slide'} presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.sheet, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderColor: colors.line }]}>
          <View style={styles.headerText}>
            <SectionTitle colors={colors}>Các bước chỉ đường</SectionTitle>
            <Text style={{ color: colors.muted }}>
              {formatDistance(route.distanceMeters)} · {formatDuration(route.durationSeconds)} dự kiến
            </Text>
          </View>
          <Action label="Đóng" onPress={onClose} disabled={false} colors={colors} />
        </View>
        <FlatList
          data={route.steps}
          keyExtractor={(step) => step.id}
          contentContainerStyle={styles.list}
          renderItem={({ item, index }) => (
            <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.line }]}>
              <Text style={[styles.stepNumber, { color: colors.accent }]}>Bước {index + 1}</Text>
              <Text style={[styles.stepTitle, { color: colors.text }]}>{stepAction(item)}</Text>
              {stepDetail(item) && <Text style={{ color: colors.muted }}>{stepDetail(item)}</Text>}
              {item.distanceBeforeMeters > 0 && (
                <Text style={{ color: colors.muted }}>Sau {formatDistance(item.distanceBeforeMeters)} tính từ bước trước</Text>
              )}
              <View style={styles.action}>
                <Action label="Gửi thử bước này" onPress={() => void sendStep(item, index)} disabled={notifications.busy} colors={colors} />
              </View>
            </View>
          )}
        />
        <View style={[styles.feedback, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          {feedback?.result === 'error' ? (
            <Text accessibilityLiveRegion="polite" style={{ color: colors.danger }}>{feedback.message}</Text>
          ) : (
            <Text accessibilityLiveRegion="polite" style={{ color: colors.muted }}>
              {feedback
                ? `${feedback.label}. iOS đã chấp nhận yêu cầu. Hãy kiểm tra trên đồng hồ.`
                : 'Gửi thử một bước rồi kiểm tra thông báo trên đồng hồ.'}
            </Text>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, borderBottomWidth: 1 },
  headerText: { flex: 1, gap: 3 },
  list: { padding: 14, gap: 8 },
  row: { borderWidth: 1, borderRadius: 16, padding: 12, gap: 4 },
  stepNumber: { fontSize: 12, fontWeight: '700' },
  stepTitle: { fontSize: 17, fontWeight: '700' },
  action: { alignSelf: 'flex-start', marginTop: 4 },
  feedback: { padding: 12, borderTopWidth: 1 },
});
