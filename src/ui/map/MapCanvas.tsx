import { useEffect, useRef, useState, type RefObject } from 'react';
import { LocateFixed } from '../icons';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import type { LocationFix } from '../../services/location';
import type { Coordinate, Destination } from '../../types/route';
import type { RoutePreview } from '../../services/routePlanning';
import { automaticFrame, detailRegion, framePoints, mapInsets, type CameraHistory } from './camera';
import type { Palette } from '../theme';
import { IconButton } from '../components';

// Overview of Vietnam before obtaining a real device location.
const initialRegion = { latitude: 16.1, longitude: 106.1, latitudeDelta: 15, longitudeDelta: 12 };

type Props = {
  active: boolean;
  colors: Palette;
  darkMode: boolean;
  fix?: LocationFix;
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
};

export function MapCanvas({ active, colors, darkMode, fix, destination, route, routes, via, onSelectRoute, onPin,
  onPan, onLocate, mapRef: map, sheetHeight, overlayHeight, reducedMotion, live }: Props) {
  const framed = useRef<CameraHistory>({ framed: false });
  const [height, setHeight] = useState(0);
  const [ready, setReady] = useState(false);
  const lastSheet = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!active || !height || !ready || !map.current) return;
    const target = automaticFrame(framed.current, destination, route, fix?.coordinate);
    const reposition = lastSheet.current !== sheetHeight;
    lastSheet.current = sheetHeight;
    if (route && (target === 'route' || (reposition && !live))) {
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

  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        onMapReady={() => setReady(true)}
        initialRegion={initialRegion}
        userInterfaceStyle={darkMode ? 'dark' : 'light'}
        legalLabelInsets={{ bottom: sheetHeight + 5, top: 0, left: 6, right: 0 }}
        compassOffset={{ x: -10, y: overlayHeight + 4 }}
        showsMyLocationButton={false}
        onPanDrag={onPan}
        onLongPress={onPin ? (event) => onPin(event.nativeEvent.coordinate) : undefined}
      >
        {ready && routes?.flatMap((candidate, index) => candidate === route ? [] : candidate.paths.map((path, leg) => (
          <Polyline key={`alternate-${index}-${leg}`} coordinates={path}
            strokeColor={colors.routeAlternate} strokeWidth={6}
            tappable onPress={() => onSelectRoute?.(index)} />
        )))}
        {ready && route?.paths.map((path, index) => (
          <Polyline key={`selected-${index}`} coordinates={path} strokeColor={colors.route} strokeWidth={7}
            tappable={Boolean(onSelectRoute)} onPress={onSelectRoute && routes ? () => onSelectRoute(routes.indexOf(route)) : undefined} />
        ))}
        {ready && via && <Marker key="via" coordinate={via} title="Điểm trung gian" pinColor="#BE790D" />}
        {ready && fix && (
          <Marker key="gps" identifier="gps" coordinate={fix.coordinate} title="Vị trí của bạn" anchor={{ x: 0.5, y: 0.5 }} centerOffset={{ x: 0, y: 0 }}>
            <View style={[styles.locationDot, { backgroundColor: colors.gps }]} />
          </Marker>
        )}
        {ready && destination && <Marker key={destination.id} identifier={destination.id}
          coordinate={destination.coordinate} title={destination.label} description={destination.address}
          pinColor={colors.pin} useLegacyPinView displayPriority="required" zIndex={1000} />}
      </MapView>

      <View style={[styles.locate, { bottom: sheetHeight + 14 }]}>
        <IconButton label="Vị trí của tôi" icon={LocateFixed} disabled={!fix} colors={colors} onPress={() => {
          if (fix) map.current?.animateToRegion(detailRegion(fix.coordinate, height, overlayHeight, sheetHeight), reducedMotion ? 0 : 250);
          onLocate();
        }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  locationDot: { width: 19, height: 19, borderRadius: 10, borderWidth: 3, borderColor: '#FFF' },
  locate: {
    position: 'absolute', right: 14, borderRadius: 16,
    boxShadow: '0 3px 12px rgba(16, 37, 27, 0.18)',
  },
});
