import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import type { LocationFix } from '../../services/location';
import type { Coordinate, Destination, PlannedRoute } from '../../types/route';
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
  route?: PlannedRoute;
  onPin: (coordinate: Coordinate) => void;
};

export function MapCanvas({ active, colors, darkMode, fix, destination, route, onPin }: Props) {
  const map = useRef<MapView>(null);
  const framed = useRef<{ route?: PlannedRoute; destination?: Destination; centered: boolean }>({ centered: false });
  const [laidOut, setLaidOut] = useState(false);

  useEffect(() => {
    if (!active || !laidOut || !map.current) return;
    if (route && route !== framed.current.route) {
      map.current.fitToCoordinates(route.paths.flat(), {
        edgePadding: { top: 100, right: 42, bottom: 82, left: 42 },
        animated: true,
      });
      framed.current = { route, destination, centered: true };
    } else if (destination && destination !== framed.current.destination) {
      map.current.animateToRegion({ ...destination.coordinate, ...detailDelta });
      framed.current.destination = destination;
      framed.current.centered = true;
    } else if (fix && !destination && !framed.current.centered) {
      map.current.animateToRegion({ ...fix.coordinate, ...detailDelta });
      framed.current.centered = true;
    }
  }, [active, destination, fix, laidOut, route]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        onLayout={(event) => setLaidOut(event.nativeEvent.layout.height > 0)}
        initialRegion={initialRegion}
        userInterfaceStyle={darkMode ? 'dark' : 'light'}
        showsMyLocationButton={false}
        onLongPress={(event) => onPin(event.nativeEvent.coordinate)}
      >
        {route?.paths.map((path, index) => (
          <Polyline key={index} coordinates={path} strokeColor={darkMode ? '#71E6AF' : '#087653'} strokeWidth={6} />
        ))}
        {fix && (
          <Marker coordinate={fix.coordinate} title="Vị trí của bạn" anchor={{ x: 0.5, y: 0.5 }} centerOffset={{ x: 0, y: 0 }}>
            <View style={styles.locationDot} />
          </Marker>
        )}
        {destination && <Marker coordinate={destination.coordinate} title={destination.label} pinColor="#D64D45" />}
      </MapView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Về vị trí của tôi"
        disabled={!fix}
        onPress={() => fix && map.current?.animateToRegion({ ...fix.coordinate, ...detailDelta })}
        style={({ pressed }) => [
          styles.locate,
          { backgroundColor: colors.surface, borderColor: colors.line, opacity: !fix || pressed ? 0.7 : 1 },
        ]}
      >
        <Text accessible={false} style={[styles.locateIcon, { color: fix ? colors.accent : colors.muted }]}>◎</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  locationDot: { width: 19, height: 19, borderRadius: 10, borderWidth: 3, borderColor: '#FFF', backgroundColor: '#246EDA' },
  locate: {
    position: 'absolute', bottom: 30, right: 14, width: 48, height: 48,
    borderWidth: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 3px 12px rgba(16, 37, 27, 0.18)',
  },
  locateIcon: { fontSize: 28, fontWeight: '700', lineHeight: 32 },
});
