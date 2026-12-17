import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useKeepAwake } from 'expo-keep-awake';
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
import { formatDistance, formatDuration, stepAction } from '../ui/routeInstructions';
import { useLiveNavigation } from '../hooks/useLiveNavigation';
import type { Simulation } from '../services/gpsSimulator';
import type { NotificationMode } from '../services/navigation';
import { distanceBetween } from '../types/distance';
import { endpointWarningMeters, type RoutePreview } from '../services/routePlanning';
import { backgroundSession, canUseBackgroundLocation, isExpoGo } from '../services/backgroundLocation';
import MapView from 'react-native-maps';
import { detailRegion, framePoints, mapInsets } from '../ui/map/camera';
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

function KeepScreenAwake() {
  useKeepAwake('wristnav-navigation');
  return null;
}

const navigationLabels = {
  idle: '', navigating: 'Đang dẫn đường', rerouting: 'Đang tính lại đường',
  paused: 'Đã tạm dừng', arrived: 'Đã đến điểm đích',
  error: 'Tạm mất chỉ dẫn. Đang chờ vị trí và lần thử lại.',
};

export function MapScreen({ active, colors, darkMode, notifications, simulation, keepAwake, notificationMode, geoapifyKey }: {
  active: boolean;
  colors: Palette;
  darkMode: boolean;
  notifications: ReturnType<typeof useNotificationTest>;
  simulation: Simulation;
  keepAwake: boolean;
  notificationMode: NotificationMode;
  geoapifyKey?: string;
}) {
  const [liveSession, setLiveSession] = useState(false);
  const [startingBackground, setStartingBackground] = useState<RoutePreview>();
  const background = useSyncExternalStore(backgroundSession.subscribe, backgroundSession.snapshot);
  const location = useForegroundLocation(active && (!canUseBackgroundLocation || background.ready) &&
    !background.ownsLocation && !startingBackground && !(simulation.enabled && liveSession), liveSession);
  const planner = useRoutePlanner(active);
  const [showSteps, setShowSteps] = useState(false);
  const [pickingVia, setPickingVia] = useState(false);
  const fix = location.state.status === 'ready' ? location.state.fix : undefined;
  const foreground = useLiveNavigation(active && !background.ownsLocation, fix, simulation, notifications.sendNavigation, setLiveSession, notificationMode);
  const live = background.ownsLocation ? { state: background.state, pause: backgroundSession.pause,
    resume: backgroundSession.resume, end: backgroundSession.end } : foreground;
  const navigating = live.state.status !== 'idle';
  const [follow, setFollow] = useState(false);
  const mapFix = background.ownsLocation ? background.fix : simulation.enabled && navigating ? foreground.simFix : fix;
  const [biasAllowed, setBiasAllowed] = useState(false);
  const search = useAddressSearch(active, biasAllowed ? fix?.coordinate : undefined, geoapifyKey);
  const map = useRef<MapView>(null);
  const [mapHeight, setMapHeight] = useState(400);
  const route = live.state.route ?? (planner.state.status === 'ready' ? planner.state.route : undefined);
  const routing = planner.state.status === 'loading';
  const tracking = live.state.status === 'navigating' && live.state.reliable;
  const restoredTarget = background.state.route?.target;
  const restoredDestination = useMemo<Destination | undefined>(() => restoredTarget && ({
    id: 'restored-destination', coordinate: restoredTarget, label: 'Điểm đến', address: '', source: 'pin',
  }), [restoredTarget]);

  useEffect(() => {
    if (canUseBackgroundLocation && active) void backgroundSession.checkPermission();
  }, [active]);

  useEffect(() => {
    if (startingBackground) {
      void backgroundSession.start(startingBackground, notificationMode).finally(() => setStartingBackground(undefined));
    }
  }, [startingBackground, notificationMode]);

  useEffect(() => {
    if (active && follow && tracking && mapFix) {
      map.current?.animateCamera({ center: mapFix.coordinate }, { duration: 350 });
    }
  }, [active, follow, tracking, mapFix]);

  function choose(destination: Destination) {
    if (!isCoordinate(destination.coordinate)) return;
    Keyboard.dismiss();
    search.dismiss();
    setShowSteps(false);
    setPickingVia(false);
    planner.chooseDestination(destination);
  }

  function pin(coordinate: Coordinate) {
    if (pickingVia) {
      planner.chooseVia(coordinate);
      setPickingVia(false);
      return;
    }
    search.edit('');
    choose({ id: `pin:${coordinate.latitude},${coordinate.longitude}`, coordinate, label: 'Điểm ghim trên bản đồ',
      address: `${coordinate.latitude.toFixed(6)}, ${coordinate.longitude.toFixed(6)}`, source: 'pin' });
  }

  function calculate() {
    if (!fix) return;
    void planner.calculate(fix.coordinate, (meters) => new Promise<boolean>((resolve) => {
      Alert.alert('Xác nhận điểm đến xa', `Điểm đến cách vị trí hiện tại khoảng ${formatDistance(meters)} theo đường chim bay. Bạn đã kiểm tra địa điểm này?`, [
        { text: 'Hủy', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Đúng điểm đến', onPress: () => resolve(true) },
      ], { cancelable: false });
    }));
  }

  function openSettings() {
    void Linking.openSettings().catch(() => {
      Alert.alert('Không mở được Cài đặt', 'Hãy mở Cài đặt iOS để kiểm tra quyền vị trí của ứng dụng.');
    });
  }

  return (
    <View style={styles.screen}>
      {active && keepAwake && ['navigating', 'rerouting', 'error'].includes(live.state.status) && <KeepScreenAwake />}
      <View style={styles.mapArea} onLayout={(event) => {
        if (event.nativeEvent.layout.height > 0) setMapHeight(event.nativeEvent.layout.height);
      }}>
        <MapCanvas active={active} colors={colors} darkMode={darkMode} fix={mapFix}
          mapRef={map} destination={planner.destination ?? restoredDestination} route={route} onPin={navigating ? undefined : pin}
          routes={navigating ? undefined : planner.state.routes}
          via={navigating ? route?.via : planner.state.via} onSelectRoute={navigating ? undefined : planner.selectRoute}
          onPan={() => setFollow(false)} onLocate={() => setFollow(navigating)} />
        {!navigating && <AddressSearch colors={colors} search={search} onChoose={choose} origin={fix?.coordinate} />}
        {navigating && (
          <View pointerEvents="none" style={[styles.guidance, { backgroundColor: colors.hero }]}>
            <Text style={{ color: colors.onHero }}>{!background.ownsLocation && simulation.enabled ? 'MÔ PHỎNG GPS · ' : ''}{navigationLabels[live.state.status]}</Text>
            {live.state.next && live.state.reliable && <>
              <Text style={[styles.maneuver, { color: colors.onHero }]}>
                {[9, 10, 11, 18, 20, 23, 37].includes(live.state.next.step.type) ? '↱' :
                  [14, 15, 16, 19, 21, 24, 38].includes(live.state.next.step.type) ? '↰' :
                    [12, 13].includes(live.state.next.step.type) ? '↶' :
                      [26, 27].includes(live.state.next.step.type) ? '⟳' : '↑'} {formatDistance(live.state.next.meters)}
              </Text>
              <Text style={{ color: colors.onHero }}>{stepAction(live.state.next.step)} {live.state.next.step.street ?? ''}</Text>
            </>}
          </View>
        )}
      </View>

      <ScrollView
        style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.line }]}
        contentContainerStyle={styles.panelContent}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={{ color: colors.muted }}>{isExpoGo ? 'Expo Go · GPS tiền cảnh' : 'WristNav độc lập'}
          {background.ownsLocation && ' · Phiên GPS nền'}</Text>
        {background.message && <Text style={{ color: colors.muted }}>{background.message}</Text>}
        {startingBackground && <Text style={{ color: colors.muted }}>Đang xin quyền GPS nền…</Text>}
        {navigating ? <>
          <Text style={{ color: colors.text }}>{live.state.reliable ? 'GPS đủ tin cậy' : 'Đang chờ vị trí GPS đáng tin cậy'}
            {live.state.speed !== undefined ? ` · ${Math.round(live.state.speed * 3.6)} km/h` : ''}
            {live.state.heading !== undefined ? ` · Hướng ${Math.round(live.state.heading)}°` : ''}</Text>
          {live.state.reliable && live.state.remaining !== undefined && <Text style={{ color: colors.text }}>
            Còn {formatDistance(live.state.remaining)}
            {live.state.seconds !== undefined && live.state.eta !== undefined
              ? ` · ${formatDuration(live.state.seconds)} · đến khoảng ${new Date(live.state.eta).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}` : ''}
          </Text>}
          <Text style={{ color: colors.muted }}>{background.ownsLocation
            ? 'GPS nền có thể dừng nếu bạn buộc đóng WristNav.'
            : 'Phiên này theo dõi GPS khi WristNav ở tiền cảnh.'}</Text>
          {background.ownsLocation && background.outcome && <Text style={{ color: colors.muted }}>
            {background.outcome.label} · {background.outcome.accepted ? 'iOS đã chấp nhận' : 'Gửi thông báo thất bại'}
          </Text>}
          <View style={styles.line}>
            {live.state.status !== 'arrived' && <Action colors={colors} disabled={false}
              label={live.state.status === 'paused' ? 'Tiếp tục' : 'Tạm dừng'}
              onPress={live.state.status === 'paused' ? live.resume : live.pause} />}
            {route && <Action label="Xem toàn tuyến" colors={colors} disabled={false} onPress={() => {
              setFollow(false);
              map.current?.fitToCoordinates(framePoints(route), { edgePadding: mapInsets(mapHeight, 125), animated: true });
            }} />}
            <Action label="Kết thúc dẫn đường" colors={colors} disabled={false} onPress={() => {
              live.end(); setLiveSession(false); setFollow(false);
            }} />
          </View>
        </> : <>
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

        {fix && <Action label={biasAllowed ? 'Tắt ưu tiên tìm gần tôi' : 'Cho phép ưu tiên tìm gần tôi'}
          onPress={() => { search.dismiss(); setBiasAllowed(!biasAllowed); }} disabled={false} colors={colors} />}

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
          {planner.destination && <Text style={{ color: colors.muted }}>{planner.destination.address}</Text>}
          {planner.destination && fix && <Text style={{ color: colors.muted }}>
            Cách khoảng {formatDistance(distanceBetween(fix.coordinate, planner.destination.coordinate))} theo đường chim bay
          </Text>}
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
            {planner.state.routes?.map((candidate, index) => (
              <Pressable key={index} accessibilityRole="button" accessibilityState={{ selected: candidate === route }}
                onPress={() => planner.selectRoute(index)}
                style={[styles.routeOption, { backgroundColor: candidate === route ? colors.accentSoft : colors.background }]}>
                <Text style={{ color: candidate === route ? colors.accent : colors.text, fontWeight: '700' }}>
                  {index === 0 ? 'Tuyến chính' : `Tuyến thay thế ${index}`} · {formatDistance(candidate.distanceMeters)} · {formatDuration(candidate.durationSeconds)}
                </Text>
              </Pressable>
            ))}
            {(route.offsets.start > endpointWarningMeters || route.offsets.end > endpointWarningMeters) &&
              <Text style={{ color: colors.danger }}>Đường tính được lệch điểm yêu cầu. Đầu tuyến {formatDistance(route.offsets.start)}, cuối tuyến {formatDistance(route.offsets.end)}. Hãy kiểm tra đường tiếp cận trên bản đồ.</Text>}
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
            <Action label={pickingVia ? 'Hủy chọn điểm trung gian' : 'Chọn điểm trung gian'} disabled={false} colors={colors}
              onPress={() => setPickingVia(!pickingVia)} />
            {planner.state.via && <Action label="Bỏ điểm trung gian" disabled={false} colors={colors}
              onPress={() => { planner.chooseVia(); setPickingVia(false); }} />}
            {pickingVia && <Text style={{ color: colors.muted }}>Nhấn giữ trên bản đồ để đặt điểm trung gian.</Text>}
            {route && <Action label="Bắt đầu dẫn đường" disabled={Boolean(startingBackground) || (!simulation.enabled && !fix)} colors={colors}
              onPress={() => {
                if (route.offsets.end > endpointWarningMeters && !simulation.enabled) {
                  Alert.alert('Điểm cuối lệch khỏi điểm đến', 'Hãy chọn lại điểm đến gần đường có thể đi trước khi bắt đầu.');
                  return;
                }
                search.dismiss(); setPickingVia(false); setShowSteps(false); setLiveSession(true); setFollow(true); foreground.start(route);
              }} />}
            {route && canUseBackgroundLocation && !simulation.enabled && <Action label="Bắt đầu với GPS nền"
              disabled={!fix || Boolean(startingBackground) || route.offsets.end > endpointWarningMeters} colors={colors}
              onPress={() => {
                search.dismiss(); setShowSteps(false); setPickingVia(false); setFollow(true); setStartingBackground(route);
              }} />}
            {route && (
              <Action label={`Xem ${route.steps.length} bước`} onPress={() => setShowSteps(true)} disabled={false} colors={colors} />
            )}
            {routing ? (
              <Action label="Hủy tính tuyến" onPress={planner.cancel} disabled={false} colors={colors} />
            ) : (
              <Action
                label={route || planner.state.status === 'error' ? 'Tính lại tuyến' : 'Tính lộ trình'}
                onPress={calculate}
                disabled={!fix}
                colors={colors}
              />
            )}
            <Action label="Xem điểm đến" onPress={() => planner.destination && map.current?.animateToRegion(
              detailRegion(planner.destination.coordinate, mapHeight, 65),
            )} disabled={false} colors={colors} />
            {route && <Action label="Xem toàn tuyến" onPress={() => map.current?.fitToCoordinates(framePoints(route), {
              edgePadding: mapInsets(mapHeight, 65), animated: true,
            })} disabled={false} colors={colors} />}
            <Action label="Xóa điểm đến" onPress={() => { planner.chooseDestination(undefined); setPickingVia(false); }} disabled={false} colors={colors} />
          </View>
        )}
        </>}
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
  guidance: { position: 'absolute', top: 12, left: 12, right: 12, padding: 12, borderRadius: 14, gap: 4 },
  maneuver: { fontSize: 38, fontWeight: '800' },
  routeOption: { minHeight: 44, justifyContent: 'center', borderRadius: 8, paddingHorizontal: 10 },
});
