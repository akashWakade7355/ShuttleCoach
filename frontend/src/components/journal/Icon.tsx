import { Image } from 'expo-image';
import Svg, { Path, Circle } from 'react-native-svg';
import { useColors } from './tokens';

const paths = {
  moon: 'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',
  practice: 'M4 4h16v16H4zM4 12h16M12 4v16M8 4v16m8-16v16',
  training: 'M12 6v15M3 4c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2z',
  profile: 'M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  back: 'M20 12H5m6-6-6 6 6 6',
  chevron: 'm9 5 7 7-7 7',
  check: 'm5 12 4 4L19 6',
  clock: 'M12 7v5l3 2',
  sound: 'M11 5 6 9H3v6h3l5 4zM15 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12',
  muted: 'M11 5 6 9H3v6h3l5 4zM15 9l6 6m0-6-6 6',
  play: 'm8 4 12 8-12 8z',
  pause: 'M9 5v14m6-14v14',
  stop: 'M6 6h12v12H6z',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
} as const;

export type IconName = keyof typeof paths | 'shuttle';

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const colors = useColors();
  if (name === 'shuttle') {
    return <Image aria-hidden source={require('@/assets/images/feather-shuttle.png')}
      style={{ width: size, height: size }} contentFit="contain" />;
  }
  return (
    <Svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color ?? colors.ink} strokeWidth={1.65} strokeLinecap="round" strokeLinejoin="round">
      {name === 'sun' && <Circle cx="12" cy="12" r="4.5" />}
      {name === 'profile' && <Circle cx="12" cy="7" r="4" />}
      {name === 'clock' && <Circle cx="12" cy="12" r="9" />}
      <Path d={paths[name]} />
    </Svg>
  );
}
