import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

const native = Platform.OS !== 'web';
const ink = '#161425';
const blue = '#4552FF';
const gold = '#FFB62E';
const coral = '#FF5845';
const mint = '#24BB87';
const white = '#FFFDF3';
const outline = { stroke: ink, strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

function Shuttle() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 64 64">
      <G transform="rotate(32 32 32)" {...outline}>
        <Path fill={white} d="M23 46 6 11Q9 1 18 9Q24 0 32 9Q39 0 46 9Q54 1 58 11L41 46Z" />
        <Path d="M18 9 27 43M32 9V43M46 9 37 43M16 30H48" fill="none" strokeWidth={2} />
        <Path fill={gold} d="M22 43H42V50A10 10 0 0 1 22 50Z" />
        <Path d="M22 44H42" strokeWidth={6} />
      </G>
    </Svg>
  );
}

function Sticker({ kind }: { kind: string }) {
  if (kind === 'shuttle') return <Shuttle />;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 64 64">
      {kind === 'bolt' && <Path fill={coral} d="M32 2H58L38 26H55L14 62 24 36H7Z" />}
      {kind === 'star' && <Path fill={gold} d="M32 0Q36 28 64 32Q36 36 32 64Q28 36 0 32Q28 28 32 0" />}
      {kind === 'court' && <G>
        <Rect x={9} y={2} width={46} height={60} rx={7} fill={mint} />
        <Path d="M16 9H48V55H16ZM16 23H48M16 41H48M32 9V23M32 41V55M6 32H58" stroke={white} strokeWidth={2} fill="none" />
      </G>}
      {kind === 'racket' && <G transform="rotate(34 32 32)">
        <Ellipse cx={32} cy={21} rx={15} ry={18} fill={white} stroke={blue} strokeWidth={5} />
        <Path d="M25 9V33M32 5V37M39 9V33M19 14H45M18 21H46M19 28H45" stroke={blue} strokeWidth={1.6} />
        <Path d="M32 39V61" stroke={blue} strokeWidth={5} />
        <Path d="M32 49V63" stroke={ink} strokeWidth={7} />
      </G>}
      {kind === 'heart' && <Path fill={coral} d="M32 58C-26 21 14-11 32 15C50-11 90 21 32 58" />}
      {kind === 'ball' && <G>
        <Circle cx={32} cy={32} r={30} fill={blue} />
        <Path d="M16 34Q32 52 48 34" stroke={white} strokeWidth={4} fill="none" />
        <Circle cx={24} cy={24} r={3} fill={white} /><Circle cx={40} cy={24} r={3} fill={white} />
      </G>}
    </Svg>
  );
}

// Positions are percentages of the illustration area, independent of the form height.
const stickers = [
  ['racket', 15, 21, 55], ['heart', 83, 20, 41], ['star', 32, 8, 29],
  ['court', 94, 50, 64], ['ball', 6, 57, 50], ['bolt', 58, 8, 34],
  ['shuttle', 24, 45, 37], ['star', 81, 64, 32], ['star', 12, 86, 26],
  ['racket', 86, 87, 50], ['bolt', 23, 74, 29], ['star', 91, 8, 24],
] as const;

function Buddy({ blink, wave, looking }: {
  blink: Animated.Value; wave: Animated.Value; looking: boolean;
}) {
  return (
    <View style={styles.buddy}>
      <Svg width="100%" height="100%" viewBox="0 0 180 180">
        <Ellipse cx={89} cy={170} rx={47} ry={5} fill={ink} opacity={0.15} />
        <G {...outline}>
          <Path d="M76 125Q78 142 58 149M104 125Q102 139 119 148M52 101Q32 124 22 98" strokeWidth={6} fill="none" />
          <Path fill={blue} d="M65 144Q40 135 38 152Q37 161 69 156Z M112 144Q138 133 142 151Q144 159 111 157Z" />
          <Path d="M39 154 68 151M113 152 141 152" stroke={white} />
          <Path fill={white} d="M56 80 29 36Q24 21 42 23Q45 9 62 17Q74 4 88 16Q102 4 116 17Q133 8 137 23Q157 18 152 36L123 81Z" />
          <Path d="M42 23 65 77M62 17 77 77M88 16 89 76M116 17 102 75M137 23 115 77M40 52Q90 41 142 52" fill="none" />
          <Path fill={white} d="M51 75Q90 63 128 75L128 99C128 148 51 148 51 99Z" />
          <Path fill={blue} d="M48 68Q90 54 131 68L130 82Q90 70 49 82Z" />
          <Path d="M84 68H94" stroke={white} />
          <Path fill={coral} d="M78 112Q91 117 102 111Q92 135 78 112Z" />
          <Circle cx={21} cy={96} r={9} fill={white} />
        </G>
        <Ellipse cx={64} cy={108} rx={6} ry={3} fill="#FF9881" />
        <Ellipse cx={116} cy={108} rx={6} ry={3} fill="#FF9881" />
      </Svg>
      <Animated.View style={[styles.eyes, { transform: [{ translateY: looking ? 4 : 0 }, { scaleY: blink }] }]}>
        <View style={styles.eye} /><View style={styles.eye} />
      </Animated.View>
      <Animated.View style={[styles.arm, { transform: [{ rotate: wave.interpolate({
        inputRange: [0, 1], outputRange: ['-12deg', '24deg'],
      }) }] }]}>
        <Svg width="100%" height="100%" viewBox="0 0 82 82">
          <Path d="M41 41Q63 42 62 18" stroke={ink} strokeWidth={6} fill="none" />
          <Path {...outline} fill={white} d="M55 24Q45 12 51 11L56 13Q51-1 58 2L62 10Q68-2 72 4L68 15Q75 24 65 27Z" />
        </Svg>
      </Animated.View>
    </View>
  );
}

export function RallyScene({ reduced, scene, looking }: { reduced: boolean; scene: number; looking: boolean }) {
  const [size, setSize] = useState(128);
  const [intro] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const [blink] = useState(() => new Animated.Value(1));
  const [wave] = useState(() => new Animated.Value(0));
  const [drift] = useState(() => new Animated.Value(0));
  const [turn] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduced) {
      intro.setValue(1);
      blink.setValue(1);
      wave.setValue(0);
      drift.setValue(0);
      return;
    }
    const motion = Animated.parallel([
      Animated.loop(Animated.sequence([
        Animated.timing(drift, { toValue: 1, duration: 1350, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
        Animated.timing(drift, { toValue: 0, duration: 1350, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      ])),
      Animated.timing(intro, { toValue: 1, duration: 1560, easing: Easing.linear, useNativeDriver: native }),
      Animated.sequence([Animated.delay(1380), Animated.loop(Animated.sequence([
        Animated.timing(wave, { toValue: 1, duration: 240, useNativeDriver: native }),
        Animated.timing(wave, { toValue: 0, duration: 280, useNativeDriver: native }),
      ]), { iterations: 3 })]),
      Animated.loop(Animated.sequence([
        Animated.delay(2160),
        Animated.timing(blink, { toValue: 0.12, duration: 80, useNativeDriver: native }),
        Animated.timing(blink, { toValue: 1, duration: 110, useNativeDriver: native }),
        Animated.delay(1100),
      ])),
    ]);
    motion.start();
    return () => motion.stop();
  }, [reduced, intro, blink, wave, drift]);

  useEffect(() => {
    if (reduced) { turn.setValue(0); return; }
    const tilt = Animated.sequence([
      Animated.timing(turn, { toValue: scene % 2 ? 1 : -1, duration: 150, useNativeDriver: native }),
      Animated.spring(turn, { toValue: 0, friction: 6, useNativeDriver: native }),
    ]);
    tilt.start();
    return () => tilt.stop();
  }, [scene, reduced, turn]);

  return (
    <View aria-hidden pointerEvents="none" style={styles.scene}
      onLayout={({ nativeEvent: { layout } }) => setSize(Math.min(275, layout.height * 0.78, layout.width * 0.7))}>
      {!reduced && [20, 74, 47].map((left, index) => {
        const start = index * 0.085;
        return <Animated.View key={left} style={[styles.falling, {
          left: `${left}%`,
          opacity: intro.interpolate({ inputRange: [start, start + 0.05, start + 0.35, start + 0.43], outputRange: [0, 1, 1, 0] }),
          transform: [
            { translateY: intro.interpolate({ inputRange: [start, start + 0.43], outputRange: [-70, 320] }) },
            { rotate: intro.interpolate({ inputRange: [0, 0.55], outputRange: ['0deg', '490deg'] }) },
          ],
        }]}><Shuttle /></Animated.View>;
      })}
      {stickers.map(([kind, x, y, size], i) => {
        const start = 0.32 + (i % 5) * 0.045;
        const rise = intro.interpolate({ inputRange: [start, start + 0.38, start + 0.48], outputRange: [0, 1.06, 1], extrapolate: 'clamp' });
        return (
          <Animated.View key={i} style={{
            position: 'absolute', width: size, height: size, left: `${x}%`, top: `${y}%`,
            marginLeft: -size / 2, marginTop: -size / 2,
            transform: [
              { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [160, 0] }) },
              { rotate: rise.interpolate({ inputRange: [0, 1], outputRange: ['-95deg', i % 2 ? '16deg' : '-18deg'] }) },
              { translateY: Animated.multiply(drift, i % 2 ? 5 : -6) },
              { scale: rise },
            ],
          }}><Sticker kind={kind} /></Animated.View>
        );
      })}
      <Animated.View style={[{ width: size, height: size }, { transform: [
        { translateY: intro.interpolate({ inputRange: [0, 0.59, 0.84, 1], outputRange: [150, 150, -10, 0] }) },
        { scale: intro.interpolate({ inputRange: [0, 0.59, 0.86, 1], outputRange: [0, 0, 1.08, 1] }) },
        { rotate: turn.interpolate({ inputRange: [-1, 1], outputRange: ['-10deg', '10deg'] }) },
      ] }]}>
        <Buddy blink={blink} wave={wave} looking={looking} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { ...StyleSheet.absoluteFill, width: '100%', height: '100%', overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end' },
  falling: { position: 'absolute', top: 0, width: 55, height: 55 },
  character: { height: '68%', aspectRatio: 1, maxWidth: 275, maxHeight: 275 },
  buddy: { flex: 1, aspectRatio: 1 },
  eyes: { position: 'absolute', top: '49%', left: '38%', width: '24%', height: '9%', flexDirection: 'row', justifyContent: 'space-between' },
  eye: { width: '24%', height: '100%', borderRadius: 20, backgroundColor: ink },
  arm: { position: 'absolute', top: '32%', left: '47%', width: '46%', height: '46%' },
});
