import { useState } from 'react';
import { Alert, Keyboard, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAddressSearch } from '../hooks/useAddressSearch';
import { useForegroundLocation } from '../hooks/useForegroundLocation';
import type { useNotificationTest } from '../hooks/useNotificationTest';
import { useRoutePlanner } from '../hooks/useRoutePlanner';
import { isCoordinate, type Coordinate, type Destination } from '../types/route';
import { Action } from '../ui/components';
import { AddressSearch } from '../ui/map/AddressSearch';
import { MapCanvas } from '../ui/map/MapCanvas';
import { RouteStepsSheet } from '../ui/map/RouteStepsSheet';
import { formatDistance, formatDuration } from '../ui/routeInstructions';
import type { Palette } from '../ui/theme';

const gpsLabels = {
  checking: 'Đang kiểm tra GPS',
  paused: 'GPS tạm dừng',
  needsPermission: 'Cần quyền vị trí',
  disabled: 'Dịch vụ định vị đang tắt',
  locating: 'Đang chờ vị trí GPS',
  unavailable: 'Chưa lấy được vị trí GPS',
  ready: 'GPS đang cập nhật',
} as const;

export function MapScreen({ active, colors, darkMode, notifications }: {
  active: boolean;
  colors: Palette;
  darkMode: boolean;
  notifications: ReturnType<typeof useNotificationTest>;
}) {
  const location = useForegroundLocation(active);
  const planner = useRoutePlanner(active);
  const search = useAddressSearch(active);
  const [showSteps, setShowSteps] = useState(false);
  const fix = location.state.status === 'ready' ? location.state.fix : undefined;
  const route = planner.state.status === 'ready' ? planner.state.route : undefined;
  const routing = planner.state.status === 'loading';

  function choose(destination: Destination) {
    if (!isCoordinate(destination.coordinate)) return;
    Keyboard.dismiss();
    search.dismiss();
    setShowSteps(false);
    planner.chooseDestination(destination);
  }

  function pin(coordinate: Coordinate) {
    search.edit('');
    choose({ coordinate, label: 'Điểm ghim trên bản đồ' });
  }

  function openSettings() {
    void Linking.openSettings().catch(() => {
      Alert.alert('Không mở được Cài đặt', 'Hãy mở Cài đặt iOS để kiểm tra quyền vị trí của Expo Go.');
    });
  }

  return (
    <View style={styles.screen}>
      <View style={styles.mapArea}>
        <MapCanvas active={active} colors={colors} darkMode={darkMode} fix={fix}
          destination={planner.destination} route={route} onPin={pin} />
        <AddressSearch colors={colors} search={search} onChoose={choose} />
      </View>

      <ScrollView
        style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.line }]}
        contentContainerStyle={styles.panelContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.line}>
          <View style={[styles.pill, { backgroundColor: colors.accentSoft }]}>
            <View style={[styles.dot, { backgroundColor: fix ? colors.accent : colors.muted }]} />
            <Text style={[styles.pillLabel, { color: colors.accent }]}>{gpsLabels[location.state.status]}</Text>
          </View>
          {fix?.accuracy != null && fix.accuracy >= 0 && (
            <Text style={{ color: colors.muted }}>Sai số khoảng {Math.round(fix.accuracy)} m</Text>
          )}
          {location.state.status === 'needsPermission' && (
            <Action
              label={location.state.canAskAgain ? 'Cho phép vị trí' : 'Mở Cài đặt'}
              onPress={location.state.canAskAgain ? location.requestPermission : openSettings}
              disabled={location.requesting}
              colors={colors}
            />
          )}
          {location.state.status === 'disabled' && (
            <Action label="Mở Cài đặt" onPress={openSettings} disabled={false} colors={colors} />
          )}
          {location.state.status === 'unavailable' && (
            <Action label="Thử lại GPS" onPress={location.refresh} disabled={false} colors={colors} />
          )}
        </View>

        {location.state.status === 'disabled' && (
          <Text style={{ color: colors.muted }}>Bật Dịch vụ định vị trong Cài đặt iOS &gt; Quyền riêng tư &amp; Bảo mật.</Text>
        )}
        {location.permissionError && location.state.status === 'needsPermission' && (
          <Text accessibilityLiveRegion="polite" style={{ color: colors.danger }}>Không xin được quyền vị trí. Hãy thử lại hoặc kiểm tra trong Cài đặt iOS.</Text>
        )}
        <View style={styles.plan}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
            {planner.destination?.label ?? 'Lộ trình xe máy'}
          </Text>
          {!planner.destination && (
            <Text style={{ color: colors.muted }}>Tìm địa chỉ hoặc nhấn giữ trên bản đồ để đặt điểm đến.</Text>
          )}
          {planner.destination && !fix && !route && (
            <Text style={{ color: colors.muted }}>Cần vị trí iPhone để tính lộ trình từ điểm xuất phát.</Text>
          )}
          {planner.state.status === 'error' && (
            <Text accessibilityLiveRegion="polite" style={{ color: colors.danger }}>{planner.state.message}</Text>
          )}
          {routing && <Text accessibilityLiveRegion="polite" style={{ color: colors.muted }}>Đang tính tuyến xe máy…</Text>}
        </View>

        {route && (
          <>
            <View style={styles.metrics}>
              <Text style={[styles.distance, { color: colors.accent }]}>{formatDistance(route.distanceMeters)}</Text>
              <Text style={[styles.eta, { color: colors.text }]}>{formatDuration(route.durationSeconds)} dự kiến</Text>
            </View>
            <Text style={{ color: colors.muted }}>Dựa trên dữ liệu bản đồ. Hãy theo biển báo và điều kiện thực tế.</Text>
            <Pressable accessibilityRole="link" onPress={() => void Linking.openURL('https://www.openstreetmap.org/copyright').catch(() => {
              Alert.alert('Không mở được thông tin bản quyền');
            })}>
              <Text style={[styles.attribution, { color: colors.muted }]}>© OpenStreetMap contributors · Valhalla</Text>
            </Pressable>
          </>
        )}

        {planner.destination && (
          <View style={styles.line}>
            {route && (
              <Action label={`Xem ${route.steps.length} bước`} onPress={() => setShowSteps(true)} disabled={false} colors={colors} />
            )}
            {routing ? (
              <Action label="Hủy tính tuyến" onPress={planner.cancel} disabled={false} colors={colors} />
            ) : (
              <Action
                label={route || planner.state.status === 'error' ? 'Tính lại tuyến' : 'Tính lộ trình'}
                onPress={() => fix && void planner.calculate(fix.coordinate)}
                disabled={!fix}
                colors={colors}
              />
            )}
            <Action label="Xóa điểm đến" onPress={() => planner.chooseDestination(undefined)} disabled={false} colors={colors} />
          </View>
        )}
      </ScrollView>

      {showSteps && route && (
        <RouteStepsSheet colors={colors} route={route} notifications={notifications} onClose={() => setShowSteps(false)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  mapArea: { flex: 1 },
  panel: { flexGrow: 0, maxHeight: '44%', borderTopWidth: 1 },
  panelContent: { paddingHorizontal: 15, paddingVertical: 12, gap: 8 },
  line: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 },
  pill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 16 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  pillLabel: { fontWeight: '700', fontSize: 12 },
  plan: { gap: 3 },
  title: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  metrics: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 10 },
  distance: { fontSize: 26, fontWeight: '800' },
  eta: { fontSize: 15, fontWeight: '700' },
  attribution: { fontSize: 11, textDecorationLine: 'underline' },
});
