import { useEffect, useState } from 'react';
import { PassPortrait } from './CharacterPicker';
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedProps, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as Metal, Path, Pattern, Rect, Stop } from 'react-native-svg';
import { Copy, Tap } from '@/components/journal/Primitives';
import { Icon } from '@/components/journal/Icon';
import { black, lime, useColors } from '@/components/journal/tokens';
import { passMetrics, type Lifetime } from './passMetrics';
import type { Identity } from './identity';
import { CardFoil } from './CardFoil';
import { PassMotion } from './PassMotion';
import { ProfileAvatar } from './PassportVisuals';

const cream = '#FFFBE9';
const burst = 'M50 0 57 32 83 9 69 39 100 33 74 51 99 68 66 63 79 97 54 73 43 100 39 70 10 92 27 61 0 66 23 48 0 31 33 37 21 4 45 27Z';

const Ribbon = Animated.createAnimatedComponent(Path);
const strapLength = 62;
const radians = Math.PI / 180;

function Clip() {
  return (
    <Svg aria-hidden width={60} height={85} viewBox="0 0 60 85" style={styles.clip}>
      <Defs>
        <Metal id="steel" x1="0%" x2="100%" y1="0%" y2="0%">
          <Stop offset="0" stopColor="#626074" /><Stop offset=".27" stopColor="white" />
          <Stop offset=".52" stopColor="#88889A" /><Stop offset=".8" stopColor="white" /><Stop offset="1" stopColor="#686579" />
        </Metal>
      </Defs>
      {[7, 4].map(width => <Path key={width} d="M13 8H47Q56 8 50 16L39 29H21L10 16Q4 8 13 8ZM30 34L21 64C15 83 48 83 41 60L36 45"
        stroke={width === 7 ? black : 'url(#steel)'} strokeWidth={width} fill="none" strokeLinecap="round" />)}
      <Path d="M21 26H39V34H34L39 51H22L26 34H21Z" stroke={black} strokeWidth={2} fill="url(#steel)" />

    </Svg>
  );
}

type Props = {
  training: Lifetime | null | undefined;
  identity: Identity;
  learning?: string;
  editable: boolean;
  openEdit: () => void;
  reduced: boolean;
};

export function AthletePass({ training, identity, learning, editable, openEdit, reduced }: Props) {
  const { isDark } = useColors();
  const focused = useIsFocused();
  const motion = focused && !reduced;
  const [back, setBack] = useState(false);
  const turn = useDerivedValue(() => {
    const target = back ? 180 : 0;
    return motion ? withSpring(target, { stiffness: 145, damping: 17, mass: 1 }) : target;
  });
  const frontFace = useAnimatedStyle(() => ({
    opacity: turn.value < 90 ? 1 : 0,
    transform: [{ perspective: 950 }, { rotateY: `${turn.value}deg` }],
  }));
  const backFace = useAnimatedStyle(() => ({
    opacity: turn.value >= 90 ? 1 : 0,
    transform: [{ perspective: 950 }, { rotateY: `${turn.value - 180}deg` }],
  }));
  const angle = useSharedValue(0);
  const pitch = useSharedValue(0);
  const limit = useSharedValue(9);
  // Spring the unsaturated tilt so a quick reversal keeps its momentum.
  const pendulum = useDerivedValue(() => motion
    ? withSpring(angle.value, { stiffness: 62, damping: 5.5, mass: 1 })
    : 0);
  const tilt = useDerivedValue(() => limit.value * Math.tanh(pendulum.value / 16));
  const offset = useSharedValue(0);
  const heldTilt = useSharedValue<number | null>(null);
  const grabbed = useSharedValue(0);
  const radius = useSharedValue(250);
  const drag = Gesture.Pan()
    .enabled(motion)
    .activeOffsetX([-6, 6])
    .failOffsetY([-12, 12])
    .maxPointers(1)
    .onStart(event => {
      cancelAnimation(offset);
      heldTilt.set(tilt.value);
      grabbed.set(tilt.value + offset.value);
      radius.set(Math.max(120, event.y + strapLength * 0.8));
    })
    .onUpdate(event => {
      // Convert horizontal travel at the grab point into rotation about the clip.
      const degrees = grabbed.value - Math.atan2(event.translationX, radius.value) * 180 / Math.PI;
      offset.set(Math.max(-26, Math.min(26, degrees)) - (heldTilt.value ?? tilt.value));
    })
    .onEnd((event, success) => {
      // Rebase on the current gravity angle without jumping when the grip ends.
      offset.set(offset.value + (heldTilt.value ?? tilt.value) - tilt.value);
      heldTilt.set(null);
      const speed = success ? -event.velocityX * 180 / (Math.PI * radius.value) : 0;
      offset.set(withSpring(0, {
        velocity: Math.max(-150, Math.min(150, speed)),
        stiffness: 62, damping: 5.5, mass: 1,
      }));
    });
  const rotation = useDerivedValue(() => motion ? (heldTilt.value ?? tilt.value) + offset.value : 0);
  // Reflections follow the device more quickly than the hanging card.
  const light = useDerivedValue(() => motion ? withSpring(
    Math.tanh(angle.value / 21 + rotation.value / 40) + 0.75 * Math.sin(turn.value * 2 * radians),
    { stiffness: 360, damping: 34, mass: 1 },
  ) : 0);
  const incline = useDerivedValue(() => motion
    ? withSpring(pitch.value, { stiffness: 300, damping: 32, mass: 1 }) : 0);
  // The webbing follows the load with a little lag. Its top stays pinned.
  const bend = useDerivedValue(() => motion
    ? withSpring(rotation.value * 0.8, { stiffness: 240, damping: 19 })
    : 0);
  const joint = useDerivedValue(() => ({
    x: -strapLength * Math.sin(bend.value * radians),
    y: strapLength * Math.cos(bend.value * radians),
  }));
  const swing = useAnimatedStyle(() => ({
    transform: [
      { translateX: joint.value.x },
      { translateY: joint.value.y - strapLength },
      { rotateZ: `${rotation.value}deg` },
    ],
  }));
  const strapPath = useDerivedValue(() => {
    const sin = Math.sin(rotation.value * radians);
    const cos = Math.cos(rotation.value * radians);
    function outline(half: number, end: number) {
      const x = 64 + joint.value.x - end * sin;
      const y = joint.value.y + end * cos;
      const left = x - half * cos;
      const right = x + half * cos;
      const ly = y - half * sin;
      const ry = y + half * sin;
      return `M${64-half} -2 C${64-half} 24 ${left + 26*sin} ${ly - 26*cos} ${left} ${ly}
        L${right} ${ry} C${right + 26*sin} ${ry - 26*cos} ${64+half} 24 ${64+half} -2 Z`;
    }
    return { edge: outline(17, 13), seam: outline(13, 9) };
  });
  const ribbon = useAnimatedProps(() => ({ d: strapPath.value.edge }));
  const seam = useAnimatedProps(() => ({ d: strapPath.value.seam }));
  const rivet = useAnimatedStyle(() => ({
    transform: [
      { translateX: joint.value.x + 5 * Math.sin(rotation.value * radians) },
      { translateY: joint.value.y - 5 * Math.cos(rotation.value * radians) },
    ],
  }));
  useEffect(() => {
    if (!motion) {
      angle.set(0);
      heldTilt.set(null);
      offset.set(0);
    }
  }, [motion, angle, heldTilt, offset]);

  return (
    <GestureHandlerRootView style={styles.poster}>
      {motion && <PassMotion angle={angle} pitch={pitch} />}
      <View style={styles.backdrop} pointerEvents="none">
        <LinearGradient colors={isDark ? ['#342251', '#151020'] : ['#7945E6', '#4A20AC']} style={StyleSheet.absoluteFill} />
        <Svg width="100%" height="100%" viewBox="0 0 360 470" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill} aria-hidden>
          <Defs><Pattern id="dots" width={9} height={9} patternUnits="userSpaceOnUse"><Circle cx={4} cy={4} r={1.6} fill="#FFFFFF55" /></Pattern></Defs>
          <Rect width={115} height={90} fill="url(#dots)" /><Rect x={265} y={370} width={100} height={110} fill="url(#dots)" />
          <Path d={burst} transform="translate(-48 110) scale(2.4)" fill={lime} />
          <Path d={burst} transform="translate(265 42) scale(.85)" fill="#FFAD37" />
          <Path d="M-10 416Q88 330 37 339T54 384T253 359Q329 409 380 281" fill="none" stroke={lime} strokeWidth={2} />
        </Svg>
      </View>
      <View style={styles.strap} pointerEvents="none">
        <Svg width={128} height={90} aria-hidden>
          <Ribbon animatedProps={ribbon} fill="#FFD62E" stroke={black} strokeWidth={2.5} />
          <Ribbon animatedProps={seam} fill="none" stroke="#835300" strokeWidth={1}
            strokeDasharray="4 3" />
        </Svg>
        <Animated.View style={[styles.rivet, rivet]} />
      </View>
      <GestureDetector gesture={drag} touchAction="pan-y" userSelect="none">
        <Animated.View style={[styles.hanger, swing]}
          onLayout={({ nativeEvent: { layout } }) => {
            // Rounded corners can sweep into the page gutter while the button stays visible.
            limit.set(Math.min(14, Math.atan((layout.x + 19) / (layout.height + strapLength * 0.8)) * 180 / Math.PI));
          }}>
          <Clip />
          <View style={{ width: '100%' }}>
            <Animated.View style={[styles.card, frontFace]} pointerEvents={back ? 'none' : 'auto'} aria-hidden={back}>
              <Pressable accessibilityRole="button" accessibilityHint="Show lifetime training stats" onPress={() => setBack(true)}>
                <View style={styles.slot} />
                <View style={styles.row}>
                  <Text style={styles.wordmark}>reppop.</Text>
                  <Copy variant="label" color={black}>FLIP FOR STATS ↻</Copy>
                </View>
                <Copy heading variant="title" color={black} style={styles.title}>Athlete pass</Copy>
                <View style={styles.photo}>
                  <PassPortrait character={identity.character} />
                  <View style={styles.avatar}><ProfileAvatar compact identity={identity} /></View>
                </View>
                <Text style={styles.name}>{identity.name || 'Your athlete profile'}</Text>
                <Copy variant="small" color={black}>{[identity.experience || 'Badminton learner', identity.hand].filter(Boolean).join(' · ')}</Copy>
                {learning && <View style={styles.lesson}>
                  <Icon name="training" size={15} color={black} />
                  <Copy variant="small" style={styles.lessonName} color={black}>{learning}</Copy>
                </View>}
              </Pressable>
              <Tap disabled={!editable} onPress={openEdit} style={styles.edit}>
                <Copy variant="button" color={lime}>{identity.name || identity.character ? 'Edit profile' : 'Set up profile'}</Copy>
                <Icon name="arrow" color={lime} size={18} />
              </Tap>
              <CardFoil light={light} pitch={incline} />
            </Animated.View>
            <Animated.View style={[styles.card, styles.reverse, backFace]} pointerEvents={back ? 'auto' : 'none'} aria-hidden={!back}>
              <Pressable accessibilityRole="button" accessibilityHint="Show athlete pass" style={styles.record} onPress={() => setBack(false)}>
                <View style={styles.slot} />
                <View style={styles.row}>
                  <Text style={styles.wordmark}>reppop.</Text>
                  <Copy variant="label" color={black}>LIFETIME</Copy>
                </View>
                <Copy heading variant="title" color={black} style={styles.title}>Training stats</Copy>
                <View style={styles.totals}>
                  {training?.sessions ? passMetrics(training).map(({ label, value }) => (
                    <View key={label} style={styles.stat}>
                      <Text style={styles.statValue}>{value}</Text>
                      <Text style={[styles.statLabel, { color: cream, flex: 1, textAlign: 'right' }]}>{label}</Text>
                    </View>
                  )) : <Text style={styles.notice}>{training === undefined ? 'Loading training record…'
                    : training === null ? 'Training record unavailable.'
                    : 'No sessions yet. Your first recorded practice will appear here.'}</Text>}
                </View>
                {training && (training.undated || training.missingSeconds || training.missingReps) ?
                  <Text style={styles.statLabel}>Some records are incomplete.</Text> : null}
                <Text style={styles.flipHint}>↻  Flip back</Text>
              </Pressable>
              <CardFoil light={light} pitch={incline} reverse />
            </Animated.View>
          </View>
        </Animated.View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, borderRadius: 26, overflow: 'hidden' },
  poster: { alignItems: 'center', paddingBottom: 26 },
  strap: { width: 128, height: 90, marginBottom: strapLength - 90, zIndex: 3 },
  rivet: { position: 'absolute', top: -5, left: 59, width: 10, height: 10, borderRadius: 5, backgroundColor: cream, borderWidth: 2 },
  hanger: { width: '72%', maxWidth: 290, alignItems: 'center', transformOrigin: '50% 0%', paddingTop: 52 },
  clip: { position: 'absolute', top: 0, zIndex: 2 },
  reverse: { ...StyleSheet.absoluteFill, backgroundColor: lime },
  record: { flex: 1 },
  totals: { flex: 1, justifyContent: 'space-evenly', backgroundColor: '#412093', borderRadius: 12, paddingHorizontal: 12, borderWidth: 2, borderColor: black },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statValue: { fontSize: 20, fontWeight: '900', color: lime, letterSpacing: -0.6, flexShrink: 1 },
  statLabel: { fontSize: 12, fontWeight: '700', color: black },
  notice: { color: cream, fontSize: 16, lineHeight: 22, fontWeight: '700' },
  flipHint: { color: black, fontWeight: '900', textAlign: 'center', marginTop: 12, fontSize: 15 },
  card: { width: '100%', padding: 13, paddingTop: 12, borderRadius: 19, backgroundColor: cream, borderWidth: 2, borderColor: black, boxShadow: '4px 6px 0px #100920AA' },
  slot: { width: 58, height: 9, borderRadius: 6, backgroundColor: '#17131C', alignSelf: 'center', marginBottom: 13 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  wordmark: { fontWeight: '900', fontSize: 21, color: black, letterSpacing: -1 },
  title: { fontSize: 30, marginBottom: 6 },
  photo: { width: '100%', aspectRatio: 1.72, overflow: 'hidden', backgroundColor: lime, borderRadius: 12, borderWidth: 1.5, borderColor: black },
  avatar: { position: 'absolute', bottom: 5, right: 5, borderWidth: 2, borderRadius: 17, borderColor: black, overflow: 'hidden' },
  name: { fontWeight: '900', fontSize: 19, letterSpacing: -0.6, marginTop: 9, color: black },
  lesson: { flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 7, borderTopWidth: 1, borderStyle: 'dashed', borderColor: '#959683', paddingTop: 7 },
  lessonName: { flex: 1 },
  edit: { backgroundColor: black, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 25, marginTop: 10 },
});
