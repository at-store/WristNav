import { useState, useSyncExternalStore } from 'react';
import { ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUp, Bell, ChevronDown, Flag, Timer } from '../ui/icons';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { directionScenarios, lockScreenScenario } from '../data/scenarios';
import type { useNotificationTest } from '../hooks/useNotificationTest';
import { backgroundSession, isExpoGo } from '../services/backgroundLocation';
import type { NotificationLogEntry, PermissionState } from '../types/notifications';
import { Action, Panel, ScreenScroll, SettingRow, TestRow } from '../ui/components';
import { WatchIllustration } from '../ui/WatchIllustration';
import { radius, spacing, type, type Palette } from '../ui/theme';
import { WatchLab } from '../ui/watch/WatchLab';

const permissionLabels: Record<PermissionState, string> = {
  undetermined: 'Chưa cấp quyền',
  denied: 'Quyền đã bị từ chối',
  limited: 'Thông báo được phép gửi im lặng',
  temporary: 'Quyền có thời hạn',
  alertsDisabled: 'Đã cấp quyền, biểu ngữ đang tắt',
  authorized: 'Đã cấp quyền',
};
const icons = [ArrowLeft, ArrowRight, ArrowUp, ArrowDownLeft, Flag];
const timeFormat = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });

function JournalRow({ entry, colors, expanded }: { entry: NotificationLogEntry; colors: Palette; expanded: boolean }) {
  return <View style={[styles.journalRow, { borderColor: colors.line }]}>
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: colors.text, flex: 1 }]}>{entry.label}</Text>
      <Text style={{ color: colors.muted }}>{timeFormat.format(entry.time)}</Text>
    </View>
    <Text style={{ color: entry.result === 'error' ? colors.danger : colors.accent }}>
      {entry.result === 'error' ? entry.message : entry.delaySeconds ?
        `iOS đã hẹn gửi sau ${entry.delaySeconds} giây` : 'iOS đã chấp nhận yêu cầu'}
    </Text>
    {expanded && entry.result === 'scheduled' && <Text selectable style={[styles.caption, { color: colors.muted }]}>{entry.requestId}</Text>}
  </View>;
}

export function NotificationTestScreen({ notifications, colors, active }: {
  notifications: ReturnType<typeof useNotificationTest>; colors: Palette; active: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [labEnabled, setLabEnabled] = useState(false);
  const background = useSyncExternalStore(backgroundSession.subscribe, backgroundSession.snapshot);
  const { permission, busy, journal, checkPermission, requestPermission, openSettings, send } = notifications;
  const canRequest = permission?.canAskAgain &&
    (permission.state === 'undetermined' || permission.state === 'denied' || permission.state === 'limited');
  const canSend = Boolean(permission?.canSchedule);

  return (
    <ScreenScroll title="Đồng hồ" colors={colors} keepBelowStatusBar>
      <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <View style={styles.heroCopy}>
          <Text style={[styles.name, { color: colors.text }]}>Redmi Watch 5 Active</Text>
          <Text style={[styles.caption, { color: colors.accent }]}>M2351W1</Text>
          <Text style={{ color: colors.muted }}>Kiểm tra kết nối trong Mi Fitness hoặc Bluetooth của iPhone.</Text>
        </View>
        <WatchIllustration />
      </View>

      <Panel colors={colors}>
        <SettingRow icon={Bell} label="Quyền thông báo iOS" colors={colors}
          detail={permission ? permissionLabels[permission.state] : busy ? 'Đang kiểm tra…' : 'Chưa đọc được trạng thái quyền'} />
        {permission?.lockScreenEnabled === false && canSend &&
          <Text style={{ color: colors.muted }}>Bật Màn hình khóa trong phần thông báo của {isExpoGo ? 'Expo Go' : 'WristNav'} để thử khi khóa máy.</Text>}
        <View style={styles.wrap}>
          <Action label="Kiểm tra lại" onPress={checkPermission} disabled={busy} colors={colors} />
          <Action label={canRequest ? 'Xin quyền' : 'Mở Cài đặt'} variant="primary"
            onPress={canRequest ? requestPermission : openSettings} disabled={busy} colors={colors} />
        </View>
      </Panel>

      <Panel title="Gửi thử chỉ dẫn" colors={colors}>
        <View style={[styles.preview, { backgroundColor: colors.raised }]}>
          <Bell size={17} color={colors.accent} />
          <View style={styles.heroCopy}>
            <Text style={[styles.caption, { color: colors.muted }]}>Xem trước · WristNav</Text>
            <Text style={[styles.label, { color: colors.text }]}>{directionScenarios[1].body}</Text>
          </View>
        </View>
        {directionScenarios.map((scenario, index) => (
          <TestRow key={scenario.id} label={scenario.title} icon={icons[index]} detail={scenario.detail}
            disabled={busy || !canSend} onPress={() => void send(scenario)} colors={colors} />
        ))}
        <TestRow label={lockScreenScenario.title} icon={Timer} detail={lockScreenScenario.detail}
          disabled={busy || !canSend} onPress={() => void send(lockScreenScenario)} colors={colors} />
      </Panel>

      <Panel colors={colors}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} style={styles.journalControl}>
          <Text style={[styles.name, { color: colors.text, flex: 1 }]}>Nhật ký thông báo</Text>
          <ChevronDown size={20} color={colors.muted} style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }} />
        </Pressable>
        {background.outcome && <Text style={{ color: colors.muted }}>
          GPS nền · {timeFormat.format(background.outcome.at)} · {background.outcome.label} · {background.outcome.accepted ? 'iOS đã chấp nhận' : 'Gửi thất bại'}
        </Text>}
        {journal.length ? (expanded ? journal : journal.slice(0, 1)).map((entry) => (
          <JournalRow key={entry.id} entry={entry} colors={colors} expanded={expanded} />
        )) : <Text style={{ color: colors.muted }}>Chưa có yêu cầu gửi thử.</Text>}
        <Text style={[styles.caption, { color: colors.muted }]}>Kiểm tra màn hình đồng hồ để xác nhận thông báo đã đến.</Text>
      </Panel>
      <Panel title="Watch Lab" colors={colors}>
        <View style={styles.wrap}>
          <Text style={{ color: colors.muted, flex: 1 }}>Công cụ nghiên cứu và xem trước trên iPhone.</Text>
          <Switch accessibilityLabel="Bật Watch Lab" value={labEnabled} onValueChange={setLabEnabled}
            trackColor={{ true: colors.primary }} />
        </View>
      </Panel>
      {labEnabled && active && <WatchLab colors={colors} />}
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.lg, borderWidth: 1,
    padding: spacing.lg },
  heroCopy: { flex: 1, gap: spacing.xs },
  name: { fontSize: type.heading, fontWeight: '800', letterSpacing: -0.35 },
  label: { fontSize: type.body, fontWeight: '700' },
  caption: { fontSize: type.caption },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  preview: { borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.sm },
  journalControl: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: spacing.sm },
  journalRow: { gap: spacing.xs, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
});
