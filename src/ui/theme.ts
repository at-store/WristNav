const light = {
  background: '#F3F5F1',
  surface: '#FFFFFF',
  text: '#182620',
  muted: '#4D6158',
  line: '#D7E1D9',
  accent: '#176044',
  accentSoft: '#E2F1E7',
  hero: '#163D30',
  onHero: '#F4FFF7',
  heroMuted: '#C3E1D0',
  danger: '#9A332D',
};

const dark: typeof light = {
  background: '#101A16',
  surface: '#1A2822',
  text: '#EFF7F1',
  muted: '#B4C8BC',
  line: '#374B40',
  accent: '#A3E5BD',
  accentSoft: '#283E33',
  hero: '#204735',
  onHero: '#F4FFF7',
  heroMuted: '#C3E1D0',
  danger: '#FFB4AA',
};

export const palettes = { light, dark };
export type Palette = typeof light;
