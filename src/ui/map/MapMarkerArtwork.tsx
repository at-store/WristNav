import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import type { Palette } from '../theme';

export function PositionArtwork({ colors, heading, stale }: { colors: Palette; heading?: number; stale: boolean }) {
  return (
    <View collapsable={false} style={[styles.position, stale && styles.stale]}>
      <Svg width={34} height={34} viewBox="0 0 34 34">
        <Circle cx={17} cy={17} r={16} fill={colors.gps} fillOpacity={0.28} />
        <Circle cx={17} cy={17} r={12} fill={colors.gps} stroke="white" strokeWidth={2.5} />
      </Svg>
      {heading !== undefined && <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${heading}deg` }] }]}>
        <Svg width={34} height={34} viewBox="0 0 34 34">
          <Path d="M17 9l5.7 14-5.7-3.2-5.7 3.2z" fill="white" stroke="white" strokeWidth={0.9} strokeLinejoin="round" />
        </Svg>
      </View>}
    </View>
  );
}

export function PlaceArtwork({ via = false }: { via?: boolean }) {
  const size = via ? 32 : 40;
  return (
    <View collapsable={false} style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 40 40">
        <Path d="M20 39C16 34 6 24 6 16a14 14 0 1 1 28 0c0 8-10 18-14 23Z"
          strokeWidth={1.7} stroke="white" strokeLinejoin="round" fill={via ? '#AD4D08' : '#C91636'} />
        {via
          ? <Circle cx={20} cy={16} r={4.5} fill="white" />
          : <Path d="M16 24V10m0 1c3-3 6 3 10 0v8c-4 3-7-3-10 0"
            stroke="white" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  position: { width: 34, height: 34 },
  stale: { opacity: 0.62 },
});
