import { useEffect, useRef, useState, type RefObject } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import type { LocationFix } from '../../services/location';
import type { Coordinate, Destination } from '../../types/route';
import type { RoutePreview } from '../../services/routePlanning';
import { automaticFrame, detailRegion, framePoints, mapInsets, type CameraHistory } from './camera';
import type { Palette } from '../theme';

// Overview of Vietnam before obtaining a real device location.
const initialRegion = { latitude: 16.1, longitude: 106.1, latitudeDelta: 15, longitudeDelta: 12 };
const detailDelta = { latitudeDelta: 0.014, longitudeDelta: 0.014 };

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
};

export function MapCanvas({ active, colors, darkMode, fix, destination, route, routes, via, onSelectRoute, onPin, onPan, onLocate, mapRef: map }: Props) {
  const framed = useRef<CameraHistory>({ framed: false });
  const [height, setHeight] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!active || !height || !ready || !map.current) return;
    const target = automaticFrame(framed.current, destination, route, fix?.coordinate);
    if (target === 'route' && route) {
      map.current.fitToCoordinates(routes?.length ? routes.flatMap(framePoints) : framePoints(route), {
        edgePadding: mapInsets(height, 65),
        animated: true,
      });
      framed.current = { route, destination, framed: true };
    } else if (target === 'destination' && destination) {
      map.current.animateToRegion(detailRegion(destination.coordinate, height, 65));
      framed.current.destination = destination;
      framed.current.framed = true;
    } else if (target === 'gps' && fix) {
      map.current.animateToRegion({ ...fix.coordinate, ...detailDelta });
      framed.current.framed = true;
    }
  }, [active, destination, fix, height, ready, route, routes, map]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        onMapReady={() => setReady(true)}
        initialRegion={initialRegion}
        userInterfaceStyle={darkMode ? 'dark' : 'light'}
        showsMyLocationButton={false}
        onPanDrag={onPan}
        onLongPress={onPin ? (event) => onPin(event.nativeEvent.coordinate) : undefined}
      >
        {ready && routes?.flatMap((candidate, index) => candidate === route ? [] : candidate.paths.map((path, leg) => (
          <Polyline key={`alternate-${index}-${leg}`} coordinates={path}
            strokeColor={darkMode ? '#90999E' : '#68747A'} strokeWidth={6}
            tappable onPress={() => onSelectRoute?.(index)} />
        )))}
        {ready && route?.paths.map((path, index) => (
          <Polyline key={`selected-${index}`} coordinates={path} strokeColor={darkMode ? '#71E6AF' : '#087653'} strokeWidth={7}
            tappable={Boolean(onSelectRoute)} onPress={onSelectRoute && routes ? () => onSelectRoute(routes.indexOf(route)) : undefined} />
        ))}
        {ready && via && <Marker key="via" coordinate={via} title="Điểm trung gian" pinColor="#BE790D" />}
        {ready && fix && (
          <Marker key="gps" identifier="gps" coordinate={fix.coordinate} title="Vị trí của bạn" anchor={{ x: 0.5, y: 0.5 }} centerOffset={{ x: 0, y: 0 }}>
            <View style={styles.locationDot} />
          </Marker>
        )}
        {ready && destination && <Marker key={destination.id} identifier={destination.id}
          coordinate={destination.coordinate} title={destination.label} description={destination.address}
          pinColor="#D62626" useLegacyPinView displayPriority="required" zIndex={1000} />}
      </MapView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Về vị trí của tôi"
        disabled={!fix}
        onPress={() => {
          if (fix) map.current?.animateToRegion({ ...fix.coordinate, ...detailDelta });
          onLocate();
        }}
        style={({ pressed }) => [
          styles.locate,
          { backgroundColor: colors.surface, borderColor: colors.line, opacity: !fix || pressed ? 0.7 : 1 },
        ]}
      >
        <Text style={{ color: colors.accent, fontSize: 12 }}>Vị trí của tôi</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  locationDot: { width: 19, height: 19, borderRadius: 10, borderWidth: 3, borderColor: '#FFF', backgroundColor: '#246EDA' },
  locate: {
    position: 'absolute', bottom: 30, right: 14, width: 90, height: 44,
    borderWidth: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 3px 12px rgba(16, 37, 27, 0.18)',
  },
  locateIcon: { fontSize: 28, fontWeight: '700', lineHeight: 32 },
});
