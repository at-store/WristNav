import { useState } from 'react';
import { MapPin, Search, X } from '../icons';
import { ActivityIndicator, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { useAddressSearch } from '../../hooks/useAddressSearch';
import { getRoutingVehicle, setRoutingVehicle, type VehicleCosting } from '../../services/routing/valhalla';
import type { Coordinate, Destination } from '../../types/route';
import { distanceBetween } from '../../types/distance';
import { formatDistance } from '../routeInstructions';
import { IconButton } from '../components';
import { elevation, radius, spacing, type Palette } from '../theme';

const quickPois = ['Cây xăng', 'Cà phê', 'ATM', 'Bãi đỗ xe', 'Nhà thuốc', 'Bệnh viện'] as const;

export function AddressSearch({ colors, search, onChoose, origin, top, available, darkMode, onHeight }: {
  colors: Palette;
  search: ReturnType<typeof useAddressSearch>;
  onChoose: (destination: Destination) => void;
  origin?: Coordinate;
  top: number;
  available: number;
  darkMode: boolean;
  onHeight: (height: number) => void;
}) {
  const [vehicle, setVehicle] = useState<VehicleCosting>(getRoutingVehicle);

  function submit() {
    Keyboard.dismiss();
    void search.search();
  }

  function toggleVehicle() {
    const next: VehicleCosting = vehicle === 'motorcycle' ? 'auto' : 'motorcycle';
    setRoutingVehicle(next);
    setVehicle(next);
  }

  const loading = search.state.status === 'loading';
  const note = search.state.status === 'error' ? search.state.message :
    search.state.status === 'empty' ? 'Không tìm thấy địa chỉ tại Việt Nam.' : undefined;
  return (
    <View pointerEvents="box-none" style={[styles.overlay, { top }]}
      onLayout={({ nativeEvent }) => onHeight(top + nativeEvent.layout.height)}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <TextInput
          accessibilityLabel="Địa chỉ điểm đến"
          placeholder="Tìm điểm đến"
          placeholderTextColor={colors.muted}
          style={[styles.input, { color: colors.text }]}
          keyboardAppearance={darkMode ? 'dark' : 'light'}
          value={search.query}
          onChangeText={search.edit}
          onSubmitEditing={submit}
          maxLength={180}
          returnKeyType="search"
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
        <IconButton label="Tìm địa chỉ" icon={Search} onPress={submit} disabled={loading} colors={colors} />
      </View>
      {search.state.status === 'idle' && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Pressable accessibilityRole="button" onPress={toggleVehicle}
            style={[styles.chip, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}>
            <Text style={[styles.chipText, { color: colors.accent }]}>
              {vehicle === 'motorcycle' ? 'Xe máy' : 'Ô tô'}
            </Text>
          </Pressable>
          {quickPois.map((poi) => (
            <Pressable key={poi} accessibilityRole="button"
              onPress={() => { Keyboard.dismiss(); search.searchFor(poi); }}
              style={[styles.chip, { backgroundColor: colors.surface, borderColor: colors.line }]}>
              <Text style={[styles.chipText, { color: colors.text }]}>{poi}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
      {loading && <View accessibilityLiveRegion="polite" style={[styles.notice, { backgroundColor: colors.surface }]}>
        <ActivityIndicator color={colors.accent} /><Text style={[styles.grow, { color: colors.text }]}>Đang tìm địa chỉ…</Text>
      </View>}
      {note && <View accessibilityLiveRegion="polite" style={[styles.notice, { backgroundColor: colors.surface }]}>
        <Text style={[styles.grow, { color: search.state.status === 'error' ? colors.danger : colors.muted }]}>{note}</Text>
        <IconButton label="Đóng kết quả" icon={X} onPress={search.dismiss} colors={colors} />
      </View>}
      {search.state.status === 'results' && (
        <ScrollView keyboardShouldPersistTaps="handled"
          style={[styles.results, { backgroundColor: colors.surface, borderColor: colors.line, maxHeight: Math.max(68, Math.min(290, available)) }]}>
          {search.state.results.map((destination) => (
            <Pressable accessibilityRole="button" key={destination.id} onPress={() => onChoose(destination)}
              accessibilityLabel={`${destination.label}, ${destination.address}`}
              style={[styles.result, { borderColor: colors.line }]}>
              <MapPin size={17} color={colors.accent} />
              <View style={styles.grow}>
                <Text numberOfLines={1} style={[styles.resultTitle, { color: colors.text }]}>{destination.label}</Text>
                <Text numberOfLines={2} style={{ color: colors.muted }}>{destination.address}</Text>
              </View>
              {origin && <Text style={[styles.distance, { color: colors.muted }]}>
                {formatDistance(distanceBetween(origin, destination.coordinate))}
              </Text>}
            </Pressable>
          ))}
          {search.autocomplete && <Text style={[styles.attribution, { color: colors.muted }]}>© Geoapify · OpenStreetMap</Text>}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', left: spacing.lg, right: spacing.lg, gap: spacing.xs },
  card: {
    flexDirection: 'row', alignItems: 'center', padding: spacing.xs, paddingLeft: spacing.lg, gap: spacing.xs,
    borderWidth: 1, borderRadius: radius.lg, boxShadow: elevation,
  },
  chips: { gap: spacing.xs, paddingVertical: 2 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1 },
  chipText: { fontSize: 13, fontWeight: '700' },
  input: { flex: 1, fontSize: 16, minHeight: 44 },
  notice: { borderRadius: radius.md, padding: spacing.sm, gap: spacing.sm, flexDirection: 'row', alignItems: 'center' },
  results: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  result: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, minHeight: 52, borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  resultTitle: { fontWeight: '700' },
  grow: { flex: 1 },
  distance: { fontSize: 12 },
  attribution: { fontSize: 11, padding: spacing.sm, textAlign: 'center' },
});
