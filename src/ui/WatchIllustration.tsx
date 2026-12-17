import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export function WatchIllustration() {
  return (
    <Svg accessibilityRole="image" accessibilityLabel="Hình minh họa Redmi Watch 5 Active"
      width={108} height={136} viewBox="0 0 144 178">
      <Defs>
        <LinearGradient id="rim" x1="0" x2="1" y1="0" y2="1">
          <Stop offset="0" stopColor="#535B5D" /><Stop offset="0.52" stopColor="#292F32" /><Stop offset="1" stopColor="#66716E" />
        </LinearGradient>
        <LinearGradient id="glass" x1="0" x2="1" y1="0" y2="1">
          <Stop offset="0" stopColor="#183934" /><Stop offset="1" stopColor="#0C1517" />
        </LinearGradient>
      </Defs>
      <Rect x="43" y="2" width="58" height="174" rx="16" fill="#2E3638" />
      <Path d="M48 15H96 M48 22H96 M48 155H96 M48 163H96" stroke="#465156" strokeWidth="2" />
      <Rect x="122" y="68" width="10" height="24" rx="4" fill="#454E50" />
      <Rect x="15" y="36" width="112" height="109" rx="24" fill="url(#rim)" />
      <Rect x="21" y="42" width="100" height="97" rx="20" fill="#0D1011" />
      <Rect x="26" y="47" width="90" height="87" rx="15" fill="url(#glass)" />
      <G fill="none" strokeLinecap="round">
        <Path d="M35 113L60 83L104 73 M49 52L101 125 M31 91L111 106" stroke="#31534F" strokeWidth="2" />
        <Path d="M49 112L64 95H90V72 M81 81L90 72L99 81" stroke="#9CF2CE" strokeWidth="5" strokeLinejoin="round" />
      </G>
      <Circle cx="49" cy="112" r="4" fill="#C6F8E2" />
    </Svg>
  );
}
