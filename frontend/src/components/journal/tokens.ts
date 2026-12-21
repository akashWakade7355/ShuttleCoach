import { createContext, useContext } from 'react';
import { Platform, type TextStyle } from 'react-native';

export const lime = '#DDFA28';
export const black = '#090B09';
export const gold = '#FFD514';

const lightColors = {
  canvas: '#F8FAEA',
  sky: lime,
  floor: '#FFE767',
  glass: 'rgba(255,255,245,0.82)',
  onDark: '#FAFBF2',
  onAccent: black,
  isDark: false,
  paper: '#FFFFFA',
  navSurface: '#FFFFFF68',
  navHighlight: '#FFFFFF96',
  navDivider: '#FFFFFF9E',
  ink: black,
  muted: '#41452E',
  quiet: '#585D46',
  line: '#D2D6B9',
  spruce: '#354710',
  brand: '#486110',
  live: black,
  liveSurface: '#22261B',
  liveLine: '#707958',
  liveMuted: '#D9DFC7',
  accent: lime,
  pressed: '#C6E514',
  selected: '#EEFAAB',
  focus: '#48590A',
  target: '#74EAFF',
  recovery: gold,
  warning: '#873F0A',
  error: '#A63135',
  court: '#347339',
  courtFar: '#214F2B',
  courtLine: '#EBFFC5',
  streakCard: '#FFFCA9DD',
  streakSurface: '#FFDBBD',
  streakLine: '#D6AD45',
  streakFlame: '#C33E0F',
  streakCore: gold,
  streakInk: '#922B08',
  heroShade: 'rgba(9,11,9,0.75)',
  heroClear: 'rgba(9,11,9,0.04)',
  scrim: 'rgba(9,11,9,0.74)',
} as const;

type Palette = { [K in keyof typeof lightColors]: K extends 'isDark' ? boolean : string };

const darkColors: Palette = {
  ...lightColors,
  isDark: true,
  canvas: black,
  sky: '#222A16',
  floor: '#19221A',
  glass: 'rgba(31,34,26,0.91)',
  paper: '#1B1E17',
  navSurface: '#101114C9',
  navHighlight: '#292B30BC',
  navDivider: '#FFFFFF36',
  ink: '#F9FAF0',
  muted: '#C7CEB8',
  quiet: '#AFB69F',
  line: '#474E39',
  spruce: lime,
  brand: lime,
  selected: '#333F19',
  focus: lime,
  warning: '#FFCC75',
  error: '#FFAAAF',
  streakCard: '#10160FE6',
  streakSurface: '#51392A',
  streakLine: '#77533D',
  streakFlame: '#FFAA79',
  streakInk: '#FFC59F',
};

export const PaletteContext = createContext<Palette>(lightColors);
export const paletteFor = (dark: boolean) => dark ? darkColors : lightColors;
export const useColors = () => useContext(PaletteContext);

export function createThemeStyles<T>(create: (colors: Palette) => T) {
  const light = create(lightColors);
  const dark = create(darkColors);
  return function useThemeStyles() {
    return useColors().isDark ? dark : light;
  };
}

const sans = Platform.select({ android: 'sans-serif', web: 'system-ui', default: 'System' });
export const type = {
  hero: { fontFamily: sans, fontSize: 46, lineHeight: 47, fontWeight: '800', letterSpacing: -2.6 },
  title: { fontFamily: sans, fontSize: 34, lineHeight: 37, fontWeight: '800', letterSpacing: -1.5 },
  section: { fontFamily: sans, fontSize: 23, lineHeight: 28, fontWeight: '700', letterSpacing: -0.6 },
  card: { fontFamily: sans, fontSize: 17, lineHeight: 22, fontWeight: '700' },
  body: { fontFamily: sans, fontSize: 15, lineHeight: 22, fontWeight: '400' },
  small: { fontFamily: sans, fontSize: 13, lineHeight: 18, fontWeight: '500' },
  label: { fontFamily: sans, fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.8 },
  button: { fontFamily: sans, fontSize: 15, lineHeight: 20, fontWeight: '700' },
  timer: { fontFamily: sans, fontSize: 76, lineHeight: 84, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -4 },
} satisfies Record<string, TextStyle>;

export const layout = { gutter: 20, max: 540, touch: 48, radius: 18, stepMotion: 150 };
