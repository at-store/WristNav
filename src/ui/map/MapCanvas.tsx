import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { LocateFixed } from '../icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import type { LocationFix } from '../../services/location';
import type { Coordinate, Destination } from '../../types/route';
import type { RoutePreview } from '../../services/routePlanning';
import { automaticFrame, detailRegion, framePoints, mapInsets, type CameraHistory } from './camera';
import type { Palette } from '../theme';
import { IconButton } from '../components';
import { PlaceArtwork, PositionArtwork } from './MapMarkerArtwork';
import { liveRouteOverlays, routeOverlays } from './routeOverlays';

// Overview of Vietnam before obtaining a real device location.
const initialRegion = { latitude: 16.1, longitude: 106.1, latitudeDelta: 15, longitudeDelta: 12 };

const mapModes = [
  { type: 'standard', label: 'Mặc định' },
  { type: 'hybrid', label: 'Vệ tinh' },
  { type: 'mutedStandard', label: 'Dịu mắt' },
] as const;

type Props = {
  active: boolean;
  colors: Palette;
  darkMode: boolean;
  fix?: LocationFix;
  freshFix: boolean;
  bearing?: number;
  destination?: Destination;
  route?: RoutePreview;
  routes?: RoutePreview[];
  via?: Coordinate;
  onSelectRoute?: (index: number) => void;
  mapRef: RefObject<MapView | null>;
  onPin?: (coordinate: Coordinate) => void;
  onPan: () => void;
  onLocate: () => void;
  sheetHeight: number;
  overlayHeight: number;
  reducedMotion: boolean;
  live: boolean;
  progressMeters?: number;
};

export function MapCanvas({ active, colors, darkMode, fix, freshFix, bearing, destination, route, routes, via, onSelectRoute, onPin,
  onPan, onLocate, mapRef: map, sheetHeight, overlayHeight, reducedMotion, live, progressMeters = 0 }: Props) {
  const framed = useRef<CameraHistory>({ framed: false });
  const followLive = useRef(true);
  const [height, setHeight] = useState(0);
  const [ready, setReady] = useState(false);
  const [mapBearing, setMapBearing] = useState(0);
  const [modeIndex, setModeIndex] = useState(0);
  const [showTraffic, setShowTraffic] = useState(false);
  const cameraRead = useRef(0);
  const lastSheet = useRef<number | undefined>(undefined);
  const layers = useMemo(() => live && route ? liveRouteOverlays(route) : undefined, [live, route]);
  const overlays = useMemo(() => layers ? layers(progressMeters) : routeOverlays(route, routes, live), [layers, progressMeters, route, routes, live]);
  const currentMode = mapModes[modeIndex];

  useEffect(() => {
    if (live) followLive.current = true;
  }, [live]);

  useEffect(() => {
    if (!active || !height || !ready || !map.current) return;
    const target = automaticFrame(framed.current, destination, route, fix?.coordinate);
    const reposition = lastSheet.current !== sheetHeight;
    lastSheet.current = sheetHeight;
    if (live) return;
    if (route && (target === 'route' || reposition)) {
      map.current.fitToCoordinates(routes?.length ? routes.flatMap(framePoints) : framePoints(route), {
        edgePadding: mapInsets(height, overlayHeight, sheetHeight),
        animated: !reducedMotion,
      });
      framed.current = { route, destination, framed: true };
    } else if (target === 'destination' && destination) {
      map.current.animateToRegion(detailRegion(destination.coordinate, height, overlayHeight, sheetHeight), reducedMotion ? 0 : 250);
      framed.current.destination = destination;
      framed.current.framed = true;
    } else if (target === 'gps' && fix) {
      map.current.animateToRegion(detailRegion(fix.coordinate, height, overlayHeight, sheetHeight), reducedMotion ? 0 : 250);
      framed.current.framed = true;
    }
  }, [active, destination, fix, height, ready, route, routes, map, overlayHeight, sheetHeight, live, reducedMotion]);

  useEffect(() => {
    if (!live || !followLive.current || !active || !ready || !map.current || !fix) return;
    map.current.animateCamera(
      {
        center: fix.coordinate,
        heading: bearing ?? mapBearing,
        pitch: 60,
        altitude: 750,
      },
      { duration: reducedMotion ? 0 : 400 },
    );
  }, [live, active, ready, map, fix, bearing, mapBearing, reducedMotion]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        mapType={currentMode.type}
        showsBuildings
        showsTraffic={showTraffic}
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        onMapReady={() => setReady(true)}
        initialRegion={initialRegion}
        userInterfaceStyle={darkMode ? 'dark' : 'light'}
        legalLabelInsets={{ bottom: sheetHeight + 5, top: 0, left: 6, right: 0 }}
        compassOffset={{ x: -10, y: overlayHeight + 4 }}
        showsMyLocationButton={false}
        onRegionChangeComplete={active ? () => {
          const read = ++cameraRead.current;
          void map.current?.getCamera().then(({ heading }) => {
            if (read === cameraRead.current && Number.isFinite(heading)) setMapBearing(heading);
          }).catch(() => undefined);
        } : undefined}
        onPanDrag={() => {
          followLive.current = false;
          onPan();
        }}
        onLongPress={onPin ? (event) => onPin(event.nativeEvent.coordinate) : undefined}
      >
        {ready && overlays.map(({ key, coordinates, routeIndex, role }) => {
          const tap = !live && role !== 'outline' && routeIndex >= 0 ? onSelectRoute : undefined;
          // Apple Maps appends overlays on mount and re-adds them on style/coordinate updates.
          // Recreate this stack in order on selection or theme changes, keeping MapView and annotations mounted.
          return <Polyline key={`${darkMode ? 'dark' : 'light'}/${key}`} coordinates={coordinates}
            strokeColor={role === 'alternate' ? colors.routeAlternate : role === 'outline' ? colors.routeOutline :
              role === 'traveled' ? colors.routeTraveled : colors.route}
            strokeWidth={role === 'alternate' ? 5 : role === 'outline' ? 12 : 8}
            lineCap={role === 'alternate' || (live && role === 'selected') ? 'butt' : 'round'}
            tappable={Boolean(tap)} onPress={tap ? () => tap(routeIndex) : undefined} />;
        })}
        {ready && via && <Marker key="via" identifier="via" coordinate={via} title="Điểm trung gian"
          anchor={{ x: 0.5, y: 1 }} centerOffset={{ x: 0, y: -16 }} displayPriority="required" zIndex={20}>
          <PlaceArtwork via />
        </Marker>}
        {ready && fix && (
          <Marker key="gps" identifier="gps" coordinate={fix.coordinate}
            title={freshFix ? 'Vị trí của bạn' : 'Vị trí GPS gần nhất'} anchor={{ x: 0.5, y: 0.5 }}
            centerOffset={{ x: 0, y: 0 }} displayPriority="required" zIndex={30}>
            <PositionArtwork colors={colors} heading={bearing === undefined ? undefined : bearing - mapBearing} stale={!freshFix} />
          </Marker>
        )}
        {ready && destination && <Marker key={`destination:${destination.id}`} identifier={`destination:${destination.id}`}
          coordinate={destination.coordinate} title={destination.label} description={destination.address}
          anchor={{ x: 0.5, y: 1 }} centerOffset={{ x: 0, y: -20 }} displayPriority="required" zIndex={40}>
          <PlaceArtwork />
        </Marker>}
      </MapView>

      <View style={[styles.controls, { bottom: sheetHeight + 14 }]}>
        <Pressable accessibilityRole="button" onPress={() => setShowTraffic((value) => !value)}
          style={[styles.pill, {
            backgroundColor: showTraffic ? colors.accentSoft : colors.surface,
            borderColor: showTraffic ? colors.accent : colors.line,
          }]}>
          <Text style={[styles.pillText, { color: showTraffic ? colors.accent : colors.text }]}>Giao thông</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setModeIndex((index) => (index + 1) % mapModes.length)}
          style={[styles.pill, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[styles.pillText, { color: colors.text }]}>{currentMode.label}</Text>
        </Pressable>
        <View style={styles.locate}>
          <IconButton label="Vị trí của tôi" icon={LocateFixed} disabled={!fix} colors={colors} onPress={() => {
            if (live && fix) {
              followLive.current = true;
              map.current?.animateCamera(
                { center: fix.coordinate, heading: bearing ?? mapBearing, pitch: 60, altitude: 750 },
                { duration: reducedMotion ? 0 : 300 },
              );
            } else if (fix) {
              map.current?.animateToRegion(detailRegion(fix.coordinate, height, overlayHeight, sheetHeight), reducedMotion ? 0 : 250);
            }
            onLocate();
          }} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: {
    position: 'absolute', right: 14, alignItems: 'flex-end', gap: 8,
  },
  pill: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderWidth: 1,
    boxShadow: '0 3px 12px rgba(16, 37, 27, 0.18)',
  },
  pillText: { fontSize: 12, fontWeight: '700' },
  locate: {
    borderRadius: 16,
    boxShadow: '0 3px 12px rgba(16, 37, 27, 0.18)',
  },
});
