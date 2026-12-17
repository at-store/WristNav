import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { useAddressSearch } from '../../hooks/useAddressSearch';
import type { Coordinate, Destination } from '../../types/route';
import { distanceBetween } from '../../types/distance';
import { formatDistance } from '../routeInstructions';
import { Action } from '../components';
import type { Palette } from '../theme';

export function AddressSearch({ colors, search, onChoose, origin }: {
  colors: Palette;
  search: ReturnType<typeof useAddressSearch>;
  onChoose: (destination: Destination) => void;
  origin?: Coordinate;
}) {
  function submit() {
    Keyboard.dismiss();
    void search.search();
  }

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <TextInput
          accessibilityLabel="Địa chỉ điểm đến"
          placeholder="Tìm địa chỉ điểm đến"
          placeholderTextColor={colors.muted}
          style={[styles.input, { color: colors.text }]}
          value={search.query}
          onChangeText={search.edit}
          onSubmitEditing={submit}
          maxLength={180}
          returnKeyType="search"
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
        <Action label="Tìm" onPress={submit} disabled={search.state.status === 'loading'} colors={colors} />
      </View>
      {search.state.status === 'loading' && (
        <Text accessibilityLiveRegion="polite" style={[styles.notice, { color: colors.text, backgroundColor: colors.surface }]}>
          Đang tìm địa chỉ…
        </Text>
      )}
      {search.state.status === 'empty' && <Text style={[styles.notice, { color: colors.text, backgroundColor: colors.surface }]}>
        Không tìm thấy địa điểm tại Việt Nam. Hãy thêm địa chỉ hoặc chọn trên bản đồ.
      </Text>}
      {search.state.status === 'error' && (
        <View style={[styles.notice, { backgroundColor: colors.surface }]}>
          <Text accessibilityLiveRegion="polite" style={{ color: colors.danger }}>{search.state.message}</Text>
          <Action label="Đóng" onPress={search.dismiss} disabled={false} colors={colors} />
        </View>
      )}
      {search.state.status === 'results' && (
        <ScrollView keyboardShouldPersistTaps="handled" style={[styles.results, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          {search.state.results.map((destination, index) => {
            const { latitude, longitude } = destination.coordinate;
            return (
              <Pressable
                accessibilityRole="button"
                key={`${latitude},${longitude},${index}`}
                onPress={() => onChoose(destination)}
                style={[styles.result, { borderColor: colors.line }]}
              >
                <Text numberOfLines={1} style={[styles.resultTitle, { color: colors.text }]}>{destination.label}</Text>
                <Text style={{ color: colors.muted }}>{destination.address}</Text>
                {origin && <Text style={{ color: colors.muted }}>Khoảng {formatDistance(distanceBetween(origin, destination.coordinate))}</Text>}
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      {!search.autocomplete && search.query.length > 0 && <Text style={[styles.notice, { color: colors.text, backgroundColor: colors.surface }]}>
        Tìm địa chỉ bằng iOS. Bấm Tìm để xác minh địa chỉ tại Việt Nam.
      </Text>}
      {search.autocomplete && <Text style={{ fontSize: 10, color: colors.text }}>© Geoapify · OpenStreetMap</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 14, left: 14, right: 14, gap: 6 },
  card: {
    flexDirection: 'row', alignItems: 'center', padding: 5, paddingLeft: 13, gap: 5,
    borderWidth: 1, borderRadius: 16, boxShadow: '0 3px 12px rgba(16, 37, 27, 0.14)',
  },
  input: { flex: 1, fontSize: 16, minHeight: 44 },
  notice: { borderRadius: 12, padding: 10, gap: 6, alignItems: 'flex-start' },
  results: { borderRadius: 14, borderWidth: 1, overflow: 'hidden', maxHeight: 177 },
  result: { paddingHorizontal: 12, paddingVertical: 7, minHeight: 44, borderBottomWidth: StyleSheet.hairlineWidth },
  resultTitle: { fontWeight: '600', marginBottom: 2 },
});
