import { Alert, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import { routingEndpoint } from '../services/routing/valhalla';
import { Action, SectionTitle } from '../ui/components';
import type { Palette } from '../ui/theme';

export function SettingsScreen({ colors }: { colors: Palette }) {
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Cài đặt</Text>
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
      <Text style={[styles.body, { color: colors.muted }]}>WristNav 0.2.1</Text>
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
});
