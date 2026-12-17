import { Alert, Linking, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import type { Simulation } from '../services/gpsSimulator';
import type { NotificationMode } from '../services/navigation';
import { notificationModes } from '../services/navigationNotifications';

import { routingEndpoint } from '../services/routing/valhalla';
import { Action, SectionTitle } from '../ui/components';
import type { Palette } from '../ui/theme';

export function SettingsScreen({ colors, simulation, setSimulation, keepAwake, setKeepAwake, notificationMode, setNotificationMode }: {
  colors: Palette;
  simulation: Simulation;
  setSimulation: (value: Simulation) => void;
  keepAwake: boolean;
  setKeepAwake: (value: boolean) => void;
  notificationMode: NotificationMode;
  setNotificationMode: (value: NotificationMode) => void;
}) {
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Cài đặt</Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <SectionTitle colors={colors}>Dẫn đường</SectionTitle>
        <Text style={{ color: colors.text }}>Giữ màn hình sáng trong phiên dẫn đường</Text>
        <Switch accessibilityLabel="Giữ màn hình sáng" value={keepAwake} onValueChange={setKeepAwake} />
        <Text style={{ color: colors.muted }}>Expo Go chỉ dẫn đường khi ứng dụng ở tiền cảnh.</Text>
        <Text style={{ color: colors.text }}>Mức thông báo chỉ đường</Text>
        <View style={styles.buttons}>
          {notificationModes.map(({ value, label }) => <Action key={value} label={label} colors={colors}
            disabled={value === notificationMode} onPress={() => setNotificationMode(value)} />)}
        </View>
      </View>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <SectionTitle colors={colors}>Mô phỏng GPS</SectionTitle>
        <Switch accessibilityLabel="Mô phỏng GPS" value={simulation.enabled}
          onValueChange={(enabled) => setSimulation({ ...simulation, enabled })} />
        {simulation.enabled && <>
          <Text style={{ color: colors.text }}>{simulation.kmh} km/h</Text>
          <View style={styles.buttons}>
            {[12, 36, 60].map((kmh) => <Action key={kmh} label={`${kmh} km/h`} colors={colors}
              disabled={kmh === simulation.kmh} onPress={() => setSimulation({ ...simulation, kmh })} />)}
          </View>
          <View style={styles.buttons}>
            {([['normal', 'Dọc tuyến'], ['offRoute', 'Lệch tuyến'], ['noise', 'GPS nhiễu'], ['lost', 'Mất GPS']] as const)
              .map(([mode, label]) => <Action key={mode} label={label} colors={colors}
                disabled={mode === simulation.mode} onPress={() => setSimulation({ ...simulation, mode })} />)}
          </View>
          <Text style={{ color: colors.muted }}>Quay lại Bản đồ và bấm Tiếp tục sau khi chỉnh mô phỏng.</Text>
        </>}
      </View>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <SectionTitle colors={colors}>Quyền iPhone</SectionTitle>
        <Text style={[styles.body, { color: colors.muted }]}>
          Expo Go quản lý quyền vị trí khi dùng ứng dụng và quyền thông báo trong Cài đặt iOS.
        </Text>
        <View style={styles.action}>
          <Action label="Mở Cài đặt iOS" disabled={false} colors={colors} onPress={() => {
            void Linking.openSettings().catch(() => Alert.alert('Không mở được Cài đặt iOS'));
          }} />
        </View>
      </View>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <SectionTitle colors={colors}>Định tuyến Valhalla</SectionTitle>
        <Text style={[styles.body, { color: colors.muted }]}>Profile xe máy · Dữ liệu OpenStreetMap</Text>
        <Text selectable style={[styles.endpoint, { color: colors.accent }]}>{routingEndpoint}</Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          Khi bạn tính tuyến, điểm đi và điểm đến được gửi đến máy chủ trên. Máy chủ demo chỉ dành cho thử nghiệm cá nhân.
        </Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          Thời gian dự kiến và hạn chế xe máy phụ thuộc dữ liệu bản đồ. Hãy tuân theo biển báo, hạn chế và giao thông thực tế.
        </Text>
      </View>
      <Text style={[styles.body, { color: colors.muted }]}>WristNav 0.3.0.1</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 18, gap: 14 },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  card: { padding: 15, borderRadius: 18, borderWidth: 1, gap: 8 },
  body: { fontSize: 14, lineHeight: 20 },
  endpoint: { fontSize: 13, fontWeight: '600' },
  action: { alignSelf: 'flex-start' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
