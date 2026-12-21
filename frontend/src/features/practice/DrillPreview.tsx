import { useEffect } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { lime } from '@/components/journal/tokens';

const Marker = Animated.createAnimatedComponent(Circle);
const base = { x: 80, y: 53 };
const zones = [
  base,
  { x: 40, y: 22 },
  { x: 120, y: 22 },
  { x: 31, y: 53 },
  { x: 129, y: 53 },
  { x: 22, y: 84 },
  { x: 138, y: 84 },
];

export function DrillPreview({ players, animate }: { players: number[]; animate: boolean }) {
  const time = useSharedValue(0);
  useEffect(() => {
    time.set(0);
    if (animate)
      time.set(
        withRepeat(
          withTiming(players.length, {
            duration: players.length * 1340,
            easing: Easing.linear,
          }),
          -1,
        ),
      );
    return () => cancelAnimation(time);
  }, [animate, players, time]);
  const marker = useAnimatedProps(() => {
    const target = zones[players[Math.floor(time.value) % players.length]];
    const t = Math.min(1, Math.sin(Math.PI * (time.value % 1)) * 1.15);
    return { cx: base.x + (target.x - base.x) * t, cy: base.y + (target.y - base.y) * t };
  });
  return (
    <Svg width="100%" height="100%" viewBox="0 0 160 100" aria-hidden>
      <Path d="M30 9H130L157 96H3Z" fill="#05382F" />
      <Path d="M30 7H130L157 92H3Z" fill="#087763" stroke="white" strokeWidth={2} />
      <Path
        d="M40 7L16 92M120 7L144 92M23 29H137M6 81H154M80 29V92"
        stroke="#BEFFE9"
        strokeWidth={1.2}
        fill="none"
      />
      <Path d="M24 5H136" stroke="white" strokeWidth={3} />
      {players.map((id) => (
        <Path
          key={id}
          d={`M80 53L${zones[id].x} ${zones[id].y}`}
          stroke={lime}
          strokeDasharray="3 3"
          strokeWidth={1.6}
        />
      ))}
      {zones.slice(1).map(({ x, y }, i) => (
        <Circle
          key={i}
          cx={x}
          cy={y}
          r={players.includes(i + 1) ? 4.2 : 2.6}
          fill={players.includes(i + 1) ? lime : '#65BCA8'}
        />
      ))}
      <Circle cx={80} cy={53} r={4} fill="white" />
      <Marker animatedProps={marker} r={7} fill="#FF712C" stroke="white" strokeWidth={2} />
    </Svg>
  );
}
