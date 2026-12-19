const light = {
  background: '#F2F4F5',
  surface: '#FFFFFF',
  raised: '#EDF0F1',
  text: '#131B1D',
  muted: '#465759',
  line: '#DCE3E4',
  accent: '#087653',
  accentSoft: '#DDF5E9',
  primary: '#087653',
  onPrimary: '#FFFFFF',
  danger: '#A42F29',
  dangerSoft: '#FCEAE8',
  route: '#087B55',
  routeOutline: '#FFFFFF',
  routeAlternate: '#889398',
  routeTraveled: '#ADBAC0',
  gps: '#246EDA',
  pin: '#D62626',
  scrim: '#00000066',
};

const dark: typeof light = {
  background: '#101314',
  surface: '#1B2022',
  raised: '#252C2E',
  text: '#F3F6F6',
  muted: '#ACBBBD',
  line: '#394446',
  accent: '#8FECC2',
  accentSoft: '#203D34',
  primary: '#8FECC2',
  onPrimary: '#142A22',
  danger: '#FFB4AB',
  dangerSoft: '#482C2A',
  route: '#72E9AF',
  routeOutline: '#12211D',
  routeAlternate: '#687579',
  routeTraveled: '#8C999F',
  gps: '#4993FA',
  pin: '#F35450',
  scrim: '#00000099',
};

export const palettes = { light, dark };
export type Palette = typeof light;
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 10, md: 16, lg: 22, xl: 28, pill: 99 };
export const type = { caption: 12, body: 15, label: 17, heading: 22, title: 34 };
export const targetSize = 44;
export const elevation = '0 4px 16px rgba(0,0,0,0.16)';

export type ThemePreference = 'dark' | 'light' | 'system';
export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'dark' || value === 'light' || value === 'system';
}
export function resolveTheme(preference: ThemePreference, system: string | null | undefined) {
  if (preference !== 'system') return preference;
  return system === 'light' ? 'light' : 'dark';
}
