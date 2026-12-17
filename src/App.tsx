import { ScrollView, StatusBar, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { directionScenarios, lockScreenScenario } from './data/scenarios';
import { useNotificationTest } from './hooks/useNotificationTest';
import type { NotificationLogEntry, PermissionState } from './types/notifications';
import { Action, SectionTitle, TestRow } from './ui/components';
import { palettes, type Palette } from './ui/theme';

const permissionLabels: Record<PermissionState, string> = {
  undetermined: 'Chưa cấp quyền',
  denied: 'Quyền đã bị từ chối',
  limited: 'Quyền tạm thời, thông báo gửi im lặng',
  temporary: 'Quyền có thời hạn',
  alertsDisabled: 'Đã cấp quyền, biểu ngữ đang tắt',
  authorized: 'Đã cấp quyền',
};

const timeFormat = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function JournalRow({ entry, colors }: { entry: NotificationLogEntry; colors: Palette }) {
  const failed = entry.result === 'error';
  return (
    <View style={[styles.journalRow, { borderColor: colors.line }]}>
      <View style={styles.journalHeading}>
        <Text style={[styles.journalLabel, { color: colors.text }]}>{entry.label}</Text>
        <Text style={{ color: colors.muted }}>{timeFormat.format(entry.time)}</Text>
      </View>
      <Text style={[styles.body, { color: failed ? colors.danger : colors.accent }]}>
        {failed
          ? `Lỗi · ${entry.message}`
          : entry.delaySeconds
            ? `iOS đã hẹn gửi sau ${entry.delaySeconds} giây.`
            : 'iOS đã chấp nhận yêu cầu gửi ngay.'}
      </Text>
      {!failed && (
        <Text selectable style={[styles.requestId, { color: colors.muted }]}>{entry.requestId}</Text>
      )}
    </View>
  );
}

function NotificationTestScreen() {
  const darkMode = useColorScheme() === 'dark';
  const colors = darkMode ? palettes.dark : palettes.light;
  const { permission, busy, journal, checkPermission, requestPermission, openSettings, send } = useNotificationTest();
  const canRequest = permission?.canAskAgain &&
    (permission.state === 'undetermined' || permission.state === 'denied' || permission.state === 'limited');
  const canSend = Boolean(permission?.canSchedule);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <View style={[styles.hero, { backgroundColor: colors.hero }]}>
            <View style={[styles.brandIcon, { borderColor: colors.heroMuted }]}>
              <Text accessible={false} allowFontScaling={false} style={[styles.brandArrow, { color: colors.onHero }]}>↗</Text>
            </View>
            <View style={styles.heroCopy}>
              <Text accessibilityRole="header" style={[styles.title, { color: colors.onHero }]}>WristNav</Text>
              <Text style={[styles.heroSub, { color: colors.heroMuted }]}>Thử thông báo dẫn đường trên Redmi Watch 5 Active</Text>
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <SectionTitle colors={colors}>Quyền thông báo</SectionTitle>
            <Text accessibilityLiveRegion="polite" style={[styles.permissionStatus, { color: canSend ? colors.accent : colors.text }]}>
              {permission ? permissionLabels[permission.state] : busy ? 'Đang kiểm tra…' : 'Chưa đọc được trạng thái quyền'}
            </Text>
            <Text style={[styles.body, { color: colors.muted }]}>
              {permission?.lockScreenEnabled === false && canSend
                ? 'Hãy bật Màn hình khóa trong cài đặt thông báo của Expo Go để thực hiện bài thử.'
                : 'iOS quản lý quyền thông báo trong cài đặt của Expo Go.'}
            </Text>
            <View style={styles.actions}>
              <Action label="Kiểm tra lại" onPress={checkPermission} disabled={busy} colors={colors} />
              {canRequest ? (
                <Action label="Xin quyền" onPress={requestPermission} disabled={busy} colors={colors} />
              ) : (
                <Action label="Mở Cài đặt" onPress={openSettings} disabled={busy} colors={colors} />
              )}
            </View>
          </View>

          <View style={styles.section}>
            <SectionTitle colors={colors}>Thử màn hình khóa</SectionTitle>
            <TestRow
              label={lockScreenScenario.title}
              icon={lockScreenScenario.icon}
              detail={lockScreenScenario.detail}
              disabled={busy || !canSend}
              onPress={() => void send(lockScreenScenario)}
              colors={colors}
            />
          </View>

          <View style={styles.section}>
            <SectionTitle colors={colors}>Chỉ dẫn gửi ngay</SectionTitle>
            {directionScenarios.map((scenario) => (
              <TestRow
                key={scenario.id}
                label={scenario.title}
                icon={scenario.icon}
                detail={scenario.detail}
                disabled={busy || !canSend}
                onPress={() => void send(scenario)}
                colors={colors}
              />
            ))}
          </View>

          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <SectionTitle colors={colors}>Nhật ký thông báo</SectionTitle>
            <Text style={[styles.body, { color: colors.muted }]}>
              Nhật ký ghi kết quả yêu cầu gửi trên iPhone. Kiểm tra thông báo trên mặt đồng hồ để xác nhận chuyển tiếp.
            </Text>
            {journal.length === 0 ? (
              <Text style={[styles.empty, { color: colors.muted }]}>Chưa có yêu cầu gửi.</Text>
            ) : (
              journal.map((entry) => <JournalRow key={entry.id} entry={entry} colors={colors} />)
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <NotificationTestScreen />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 32 },
  content: { width: '100%', maxWidth: 540, alignSelf: 'center', gap: 22 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 24, padding: 20 },
  heroCopy: { flex: 1, gap: 3 },
  heroSub: { fontSize: 14, lineHeight: 20 },
  brandIcon: {
    width: 48,
    height: 48,
    borderWidth: 1,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandArrow: { fontSize: 27, fontWeight: '600' },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -1 },
  card: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 8 },
  permissionStatus: { fontSize: 15, fontWeight: '700' },
  body: { fontSize: 14, lineHeight: 20 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  section: { gap: 8 },
  empty: { fontSize: 14, paddingVertical: 8 },
  journalRow: { gap: 4, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, paddingBottom: 4 },
  journalHeading: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  journalLabel: { fontSize: 14, fontWeight: '700', flexShrink: 1 },
  requestId: { fontSize: 11 },
});
