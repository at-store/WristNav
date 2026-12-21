import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import { ArrowUpRight, Check, CircleAlert, Ellipsis, LocateFixed, Navigation, Pause, Play, Square, X } from '../ui/icons';
import { ActivityIndicator, Keyboard, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAddressSearch } from '../hooks/useAddressSearch';
import { useForegroundLocation } from '../hooks/useForegroundLocation';
import type { useNotificationTest } from '../hooks/useNotificationTest';
import { useRoutePlanner } from '../hooks/useRoutePlanner';
import { isCoordinate, type Coordinate, type Destination } from '../types/route';
import { Action, IconButton } from '../ui/components';
import { Dialog } from '../ui/Dialog';
import { AddressSearch } from '../ui/map/AddressSearch';
import { MapCanvas } from '../ui/map/MapCanvas';
import { RouteStepsSheet } from '../ui/map/RouteStepsSheet';
import { formatDistance, formatDuration } from '../ui/routeInstructions';
import { LiveGuidance } from '../ui/map/LiveGuidance';
import { MapSheet } from '../ui/map/MapSheet';
import { liveSheetHeights, sheetHeights, type SheetSnap } from '../ui/map/sheetLayout';
import { NavigationStats } from '../ui/map/NavigationStats';
import { freshMapFix, movementBearing, navigationReadouts } from '../ui/map/navigationReadouts';
import { useReduceMotion } from '../hooks/useAppearance';
import { useLiveNavigation } from '../hooks/useLiveNavigation';
import type { Simulation } from '../services/gpsSimulator';
import { maxFixAgeMs, type NotificationMode } from '../services/navigation';
import { endpointWarningMeters, type RoutePreview } from '../services/routePlanning';
import { backgroundSession, canUseBackgroundLocation } from '../services/backgroundLocation';
import { navigationActivity } from '../services/navigationActivity';
import MapView from 'react-native-maps';
import { detailRegion, framePoints, mapInsets } from '../ui/map/camera';
import { radius, spacing, type, type Palette } from '../ui/theme';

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

export function MapScreen({ appState, mapVisible, colors, darkMode, notifications, simulation, keepAwake, notificationMode,
  geoapifyKey, biasAllowed, preferBackground, speedLimit = 0 }: {
  appState: string | null;
  mapVisible: boolean;
  colors: Palette;
  darkMode: boolean;
  notifications: ReturnType<typeof useNotificationTest>;
  simulation: Simulation;
  keepAwake: boolean;
  notificationMode: NotificationMode;
  geoapifyKey?: string;
  biasAllowed: boolean;
  preferBackground: boolean;
  speedLimit?: number;
}) {
  const [liveSession, setLiveSession] = useState(false);
  const [startingBackground, setStartingBackground] = useState<RoutePreview>();
  const background = useSyncExternalStore(backgroundSession.subscribe, backgroundSession.snapshot);
  const { mapActive, foregroundAvailable, watchForeground } = navigationActivity({
    appState, mapVisible, foregroundSession: liveSession, simulated: simulation.enabled,
    backgroundReady: !canUseBackgroundLocation || background.ready,
    backgroundOwnsLocation: background.ownsLocation, startingBackground: Boolean(startingBackground),
  });
  const location = useForegroundLocation(watchForeground, liveSession);
  const planner = useRoutePlanner(mapActive);
  const [showSteps, setShowSteps] = useState(false);
  const [pickingVia, setPickingVia] = useState(false);
  const fix = location.state.status === 'ready' ? location.state.fix : undefined;
  const foreground = useLiveNavigation(foregroundAvailable, fix, simulation, notifications.sendNavigation, setLiveSession, notificationMode);
  const live = background.ownsLocation ? { state: background.state, pause: backgroundSession.pause,
    resume: backgroundSession.resume, end: backgroundSession.end } : foreground;
  const navigating = live.state.status !== 'idle';
  const [follow, setFollow] = useState(false);
  const mapFix = background.ownsLocation ? background.fix : simulation.enabled && navigating ? foreground.simFix : fix;
  const [now, setClock] = useState(Date.now);
  const lastSpeedAlert = useRef(0);
  const [compassHeading, setCompassHeading] = useState<number>();
  const currentFix = freshMapFix(mapFix, now);
  const readings = navigationReadouts(live.state, currentFix ? mapFix : undefined, now);
  const search = useAddressSearch(mapActive, biasAllowed ? fix?.coordinate : undefined, geoapifyKey);
  const map = useRef<MapView>(null);
  const [mapHeight, setMapHeight] = useState(400);
  const [overlayHeight, setOverlayHeight] = useState(70);
  const [footerHeight, setFooterHeight] = useState(52);
  const [summaryHeight, setSummaryHeight] = useState(98);
  const [detailsHeight, setDetailsHeight] = useState(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [preferredSnap, setSnap] = useState<SheetSnap>();
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [dialog, setDialog] = useState<{
    title: string; message?: string; actions?: { label: string; run: () => void }[]; cancel?: () => void;
  }>();
  const { top } = useSafeAreaInsets();
  const reduced = useReduceMotion();
  const route = live.state.route ?? (planner.state.status === 'ready' ? planner.state.route : undefined);
  const routing = planner.state.status === 'loading';
  const tracking = live.state.status === 'navigating' && live.state.reliable;
  const nextIndex = route?.steps.findIndex((step) => step.id === live.state.next?.step.id) ?? -1;
  const followingStep = nextIndex >= 0 ? route?.steps[nextIndex + 1] : undefined;
  const heights = navigating ? liveSheetHeights(mapHeight, footerHeight + summaryHeight, detailsHeight, overlayHeight)
    : sheetHeights(mapHeight, footerHeight, overlayHeight);
  const snap = preferredSnap ?? (navigating || fix ? 0 : 1);
  const visibleSheet = keyboardHeight === 0 ? heights[snap] : 0;
  const restoredTarget = background.state.route?.target;
  const restoredDestination = useMemo<Destination | undefined>(() => restoredTarget && ({
    id: 'restored-destination', coordinate: restoredTarget, label: 'Điểm đến', address: '', source: 'pin',
  }), [restoredTarget]);

  useEffect(() => {
    if (!mapActive) return;
    let active = true;
    let sub: Location.LocationSubscription | undefined;
    void Location.watchHeadingAsync((data) => {
      if (!active) return;
      const deg = data.trueHeading >= 0 ? data.trueHeading : data.magHeading;
      if (Number.isFinite(deg)) setCompassHeading(deg);
    }).then((subscription) => {
      if (active) sub = subscription;
      else subscription.remove();
    }).catch(() => {});
    return () => {
      active = false;
      sub?.remove();
    };
  }, [mapActive]);

  useEffect(() => {
    if (canUseBackgroundLocation && appState === 'active') void backgroundSession.checkPermission();
  }, [appState]);

  useEffect(() => {
    if (!mapActive) return;
    const syncClock = () => setClock(Date.now());
    const refresh = setTimeout(syncClock, 0);
    const expiry = mapFix && Number.isFinite(mapFix.timestamp)
      ? setTimeout(syncClock, Math.max(0, mapFix.timestamp + maxFixAgeMs - Date.now()) + 5) : undefined;
    return () => { clearTimeout(refresh); clearTimeout(expiry); };
  }, [mapFix, mapActive]);

  useEffect(() => {
    if (startingBackground) {
      void backgroundSession.start(startingBackground, notificationMode).finally(() => setStartingBackground(undefined));
    }
  }, [startingBackground, notificationMode]);

  useEffect(() => {
    if (mapActive && follow && tracking && mapFix) {
      const center = detailRegion(mapFix.coordinate, mapHeight, overlayHeight, visibleSheet);
      map.current?.animateCamera({ center }, { duration: reduced ? 0 : 350 });
    }
  }, [mapActive, follow, tracking, mapFix, mapHeight, overlayHeight, visibleSheet, reduced]);

  useEffect(() => {
    if (!mapActive) return;
    const show = Keyboard.addListener('keyboardWillShow', ({ endCoordinates }) => setKeyboardHeight(endCoordinates.height));
    const hide = Keyboard.addListener('keyboardWillHide', () => setKeyboardHeight(0));
    return () => { show.remove(); hide.remove(); setKeyboardHeight(0); };
  }, [mapActive]);

  useEffect(() => {
    const currentSpeed = readings.speed;
    if (!navigating || speedLimit <= 0 || currentSpeed === undefined || currentSpeed <= speedLimit) return;
    const t = Date.now();
    if (t - lastSpeedAlert.current < 20_000) return;
    lastSpeedAlert.current = t;
    void notifications.send({
      id: `speed-${t}`,
      icon: '',
      title: `CẢNH BÁO TỐC ĐỘ · ${currentSpeed} km/h`,
      detail: '',
      body: `Vượt ngưỡng ${speedLimit} km/h. Hãy giảm tốc độ!`,
    });
  }, [navigating, speedLimit, readings.speed, notifications]);

  function choose(destination: Destination) {
    if (!isCoordinate(destination.coordinate)) return;
    Keyboard.dismiss();
    search.dismiss();
    setShowSteps(false);
    setPickingVia(false);
    setSnap(1);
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
      setDialog({
        title: 'Xác nhận điểm đến xa',
        message: `Điểm đến cách vị trí hiện tại khoảng ${formatDistance(meters)} theo đường chim bay.`,
        actions: [{ label: 'Đúng điểm đến', run: () => resolve(true) }],
        cancel: () => resolve(false),
      });
    }));
  }

  function openSettings() {
    void Linking.openSettings().catch(() => {
      setDialog({ title: 'Không mở được Cài đặt', message: 'Hãy mở Cài đặt iOS để kiểm tra quyền vị trí của ứng dụng.' });
    });
  }

  function fitRoute() {
    if (!route) return;
    setFollow(false);
    const routes = navigating ? [route] : planner.state.routes ?? [route];
    map.current?.fitToCoordinates(routes.flatMap(framePoints), {
      edgePadding: mapInsets(mapHeight, overlayHeight, visibleSheet), animated: !reduced,
    });
  }

  function start(backgroundEnabled: boolean) {
    if (!route) return;
    if (route.offsets.end > endpointWarningMeters && !simulation.enabled) {
      setDialog({ title: 'Điểm cuối lệch khỏi điểm đến', message: 'Hãy chọn lại điểm đến gần đường có thể đi.' });
      return;
    }
    search.dismiss();
    setPickingVia(false);
    setShowSteps(false);
    setSnap(0);
    setFollow(true);
    if (backgroundEnabled) setStartingBackground(route);
    else {
      setLiveSession(true);
      foreground.start(route);
    }
  }

  function offerStart() {
    if (canUseBackgroundLocation && !simulation.enabled) {
      const modes = [
        { label: 'Dẫn đường tiền cảnh', run: () => start(false) },
        { label: 'Bắt đầu với GPS nền', run: () => start(true) },
      ];
      setDialog({ title: 'Bắt đầu dẫn đường', actions: preferBackground ? [...modes].reverse() : modes });
    } else start(false);
  }

  const footer = navigating ? (
    <View style={styles.controls}>
      {live.state.status !== 'arrived' && <View style={styles.grow}>
        <Action colors={colors} icon={live.state.status === 'paused' ? Play : Pause}
          label={live.state.status === 'paused' ? 'Tiếp tục' : 'Tạm dừng'}
          onPress={() => void (live.state.status === 'paused' ? live.resume() : live.pause())} />
      </View>}
      <View style={styles.grow}>
        <Action label="Kết thúc" icon={Square} variant="danger" colors={colors} onPress={() => {
          void live.end(); setLiveSession(false); setFollow(false);
        }} />
      </View>
      <IconButton label="Xem toàn tuyến" icon={LocateFixed} colors={colors} onPress={fitRoute} />
    </View>
  ) : planner.destination ? (
    <View style={styles.controls}>
      <View style={styles.grow}>
        {route ? <Action label="Bắt đầu dẫn đường" variant="primary" icon={Navigation}
          disabled={Boolean(startingBackground) || (!simulation.enabled && !fix)} colors={colors} onPress={offerStart} />
          : routing ? <Action label="Hủy tính tuyến" onPress={planner.cancel} colors={colors} />
            : <Action label="Tính lộ trình" variant="primary" icon={Navigation} onPress={calculate} disabled={!fix} colors={colors} />}
      </View>
      <IconButton label="Tùy chọn tuyến" icon={Ellipsis} colors={colors} onPress={() => setOptionsOpen(true)} />
    </View>
  ) : undefined;

  function closeDialog() {
    dialog?.cancel?.();
    setDialog(undefined);
  }

  return (
    <View style={styles.screen} onLayout={({ nativeEvent }) => {
      if (nativeEvent.layout.height > 0) setMapHeight(nativeEvent.layout.height);
    }}>
      {appState === 'active' && keepAwake && ['navigating', 'rerouting', 'error'].includes(live.state.status) && <KeepScreenAwake />}
      <MapCanvas active={mapActive} colors={colors} darkMode={darkMode} fix={mapFix} freshFix={currentFix}
        bearing={(currentFix ? movementBearing(mapFix, now) : undefined) ?? compassHeading}
        mapRef={map} destination={planner.destination ?? restoredDestination} route={route} onPin={navigating ? undefined : pin}
        routes={navigating ? undefined : planner.state.routes} via={navigating ? route?.via : planner.state.via}
        onSelectRoute={navigating ? undefined : planner.selectRoute} onPan={() => setFollow(false)}
        onLocate={() => setFollow(navigating)} sheetHeight={visibleSheet} overlayHeight={overlayHeight}
        reducedMotion={reduced} live={navigating} progressMeters={live.state.progressMeters} />
      {!navigating ? (
        <AddressSearch colors={colors} darkMode={darkMode} search={search} onChoose={choose} origin={fix?.coordinate}
          top={top + 8} available={mapHeight - keyboardHeight - top - 70} onHeight={setOverlayHeight} />
      ) : (
        <LiveGuidance colors={colors} state={live.state} followingStep={followingStep} simulated={!background.ownsLocation && simulation.enabled}
          top={top + 8} onHeight={setOverlayHeight} />
      )}

      {(route || planner.destination?.source === 'geoapify') && keyboardHeight === 0 && (
        <Pressable accessibilityRole="link" accessibilityLabel="Bản quyền dữ liệu OpenStreetMap"
          style={[styles.attribution, { bottom: visibleSheet + 25, backgroundColor: colors.surface }]}
          onPress={() => void Linking.openURL('https://www.openstreetmap.org/copyright').catch(() => {
            setDialog({ title: 'Không mở được thông tin bản quyền' });
          })}>
          <Text style={{ color: colors.muted, fontSize: 10 }}>{planner.destination?.source === 'geoapify' ? '© Geoapify · OpenStreetMap' : '© OpenStreetMap'}</Text>
        </Pressable>
      )}
      {navigating && keyboardHeight === 0 && (
        <View style={[styles.speedHud, {
          bottom: visibleSheet + 14,
          backgroundColor: speedLimit > 0 && (readings.speed ?? 0) > speedLimit ? colors.danger : colors.surface,
          borderColor: colors.line,
        }]}>
          <Text style={[styles.speedValue, {
            color: speedLimit > 0 && (readings.speed ?? 0) > speedLimit ? '#FFFFFF' : colors.text,
          }]}>
            {readings.speed ?? 0}
          </Text>
          <Text style={[styles.speedUnit, {
            color: speedLimit > 0 && (readings.speed ?? 0) > speedLimit ? '#FFFFFF' : colors.muted,
          }]}>
            km/h
          </Text>
        </View>
      )}
      {keyboardHeight === 0 && (
        <MapSheet colors={colors} snap={snap} setSnap={setSnap} heights={heights} footer={footer}
          compact={navigating} summary={navigating ? <NavigationStats colors={colors} readings={readings} /> : undefined}
          onSummaryHeight={navigating ? setSummaryHeight : undefined} onDetailsHeight={navigating ? setDetailsHeight : undefined}
          onFooterHeight={setFooterHeight}>
          {navigating ? (
            <>
              <Text style={{ color: colors.muted }}>{background.ownsLocation ? 'GPS nền' : simulation.enabled ? 'Mô phỏng GPS' : 'GPS tiền cảnh'}</Text>
              {live.state.current?.street && <Text style={{ color: colors.muted }}>Đường hiện tại · {live.state.current.street}</Text>}
              {background.ownsLocation && background.outcome && (
                <Text style={{ color: colors.muted }}>{background.outcome.label} · {background.outcome.accepted ? 'iOS đã chấp nhận' : 'Gửi thông báo thất bại'}</Text>
              )}
            </>
          ) : (
            <>
              <View style={styles.destination}>
                <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
                  {planner.destination?.label ?? 'Bạn muốn đi đâu?'}
                </Text>
                {!route && planner.destination?.address && (
                  <Text numberOfLines={2} style={{ color: colors.muted }}>{planner.destination.address}</Text>
                )}
                {!planner.destination && <Text style={{ color: colors.muted }}>Tìm địa chỉ hoặc nhấn giữ trên bản đồ.</Text>}
              </View>
              {location.state.status !== 'ready' && (
                <View style={styles.destination}>
                  <Text style={{ color: colors.muted }}>{gpsLabels[location.state.status]}</Text>
                  {location.state.status === 'needsPermission' && <Action
                    label={location.state.canAskAgain ? 'Cho phép vị trí' : 'Mở Cài đặt iOS'}
                    onPress={location.state.canAskAgain ? location.requestPermission : openSettings}
                    disabled={location.requesting} colors={colors} />}
                  {location.state.status === 'disabled' && <Action label="Mở Cài đặt iOS" onPress={openSettings} colors={colors} />}
                  {location.state.status === 'unavailable' && <Action label="Thử lại GPS" onPress={location.refresh} colors={colors} />}
                  {location.permissionError && <Text style={{ color: colors.danger }}>Không xin được quyền vị trí.</Text>}
                </View>
              )}
              {routing && <View style={styles.inline}><ActivityIndicator color={colors.accent} />
                <Text accessibilityLiveRegion="polite" style={{ color: colors.muted }}>Đang tính tuyến xe máy…</Text></View>}
              {planner.state.message && <Text accessibilityLiveRegion="polite" style={{ color: colors.danger }}>{planner.state.message}</Text>}
              {planner.state.routes?.map((candidate, index) => {
                const selected = candidate === route;
                return (
                  <Pressable key={index} accessibilityRole="button" accessibilityState={{ selected }}
                    onPress={() => planner.selectRoute(index)}
                    style={[styles.routeCard, { backgroundColor: selected ? colors.accentSoft : colors.raised,
                      borderColor: selected ? colors.accent : colors.line }]}>
                    <View style={styles.grow}>
                      <Text style={[styles.routeTime, { color: colors.text }]}>{formatDuration(candidate.durationSeconds)}</Text>
                      <Text style={{ color: colors.muted }}>{index === 0 ? 'Tuyến chính' : 'Tuyến thay thế ' + index}</Text>
                    </View>
                    <Text style={[styles.routeDistance, { color: colors.muted }]}>{formatDistance(candidate.distanceMeters)}</Text>
                    {selected && <Check size={19} color={colors.accent} />}
                  </Pressable>
                );
              })}
              {route && (route.offsets.start > endpointWarningMeters || route.offsets.end > endpointWarningMeters) &&
                <View style={[styles.warning, { backgroundColor: colors.dangerSoft }]}>
                  <CircleAlert color={colors.danger} size={18} />
                  <Text style={[styles.grow, { color: colors.danger }]}>Tuyến lệch điểm yêu cầu. Đầu tuyến {formatDistance(route.offsets.start)}, cuối tuyến {formatDistance(route.offsets.end)}.</Text>
                </View>}
              {pickingVia && <Text accessibilityLiveRegion="polite" style={{ color: colors.accent }}>Nhấn giữ bản đồ để đặt điểm trung gian.</Text>}
            </>
          )}
          {background.message && <Text style={{ color: colors.danger }}>{background.message}</Text>}
          {startingBackground && <Text style={{ color: colors.muted }}>Đang xin quyền GPS nền…</Text>}
        </MapSheet>
      )}

      {optionsOpen && (
        <Dialog title="Tùy chọn tuyến" colors={colors} onClose={() => setOptionsOpen(false)}>
          {route && <>
            <Action label="Xem toàn tuyến" colors={colors} onPress={() => { fitRoute(); setOptionsOpen(false); }} />
            <Action label="Các bước chỉ đường" colors={colors} onPress={() => { setShowSteps(true); setOptionsOpen(false); }} />
            <Action label="Tính lại tuyến" colors={colors} disabled={!fix} onPress={() => { setOptionsOpen(false); calculate(); }} />
          </>}
          <Action label={pickingVia ? 'Hủy chọn điểm trung gian' : 'Chọn điểm trung gian'} colors={colors}
            onPress={() => { setPickingVia(!pickingVia); setSnap(0); setOptionsOpen(false); }} />
          <Action label="Xem điểm đến" colors={colors} onPress={() => {
            const destination = planner.destination;
            if (destination) map.current?.animateToRegion(
              detailRegion(destination.coordinate, mapHeight, overlayHeight, visibleSheet), reduced ? 0 : 250,
            );
            setOptionsOpen(false);
          }} />
          {planner.state.via && <Action label="Bỏ điểm trung gian" colors={colors}
            onPress={() => { planner.chooseVia(); setPickingVia(false); setOptionsOpen(false); }} />}
          <Action label="Xóa điểm đến" icon={X} variant="danger" colors={colors} onPress={() => {
            planner.chooseDestination(undefined); setPickingVia(false); setSnap(0); setOptionsOpen(false);
          }} />
          <Action label="Đóng" colors={colors} onPress={() => setOptionsOpen(false)} />
        </Dialog>
      )}
      {dialog && <Dialog colors={colors} title={dialog.title} onClose={closeDialog}>
        {dialog.message && <Text style={{ color: colors.muted }}>{dialog.message}</Text>}
        {dialog.actions?.map(({ label, run }, index) => (
          <Action key={label} icon={ArrowUpRight} label={label} variant={index === 0 ? 'primary' : 'secondary'}
            onPress={() => { setDialog(undefined); run(); }} colors={colors} />
        ))}
        <Action label={dialog.actions ? 'Hủy' : 'Đóng'} onPress={closeDialog} colors={colors} />
      </Dialog>}
      {showSteps && route && (
        <RouteStepsSheet colors={colors} route={route} notifications={notifications} onClose={() => setShowSteps(false)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm },
  grow: { flex: 1 },
  destination: { gap: spacing.xs },
  inline: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { fontSize: type.heading, fontWeight: '800', letterSpacing: -0.4 },
  attribution: { position: 'absolute', left: spacing.md, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.sm },
  speedHud: {
    position: 'absolute', left: 14, minWidth: 68, paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 16, borderWidth: 1, alignItems: 'center',
  },
  speedValue: { fontSize: 24, fontWeight: '800', fontVariant: ['tabular-nums'], lineHeight: 28 },
  speedUnit: { fontSize: 11, fontWeight: '700' },
  routeCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 60, borderWidth: 1,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md },
  routeTime: { fontSize: 19, fontWeight: '800', fontVariant: ['tabular-nums'] },
  routeDistance: { fontSize: type.body, fontWeight: '600' },
  warning: { flexDirection: 'row', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.sm },
});
