import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { getPracticeActivity } from '@/features/practice/activity';
import { NavigationBlur } from './NavigationBlur';
import { Copy, Panel } from './Primitives';
import { useColors, createThemeStyles } from './tokens';

type Props = Pick<ReturnType<typeof getPracticeActivity>, 'week' | 'streak'> & {
  reduceMotion: boolean;
};

const shortDay = new Intl.DateTimeFormat('en', { weekday: 'short' });
const fullDate = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' });

function Flame() {
  const colors = useColors();
  return (
    <Svg width={21} height={23} viewBox="0 0 24 26" aria-hidden>
      <Path fill={colors.streakFlame} d="M12.1 1.1c1.5 4.3-3.9 6.7-3.9 11.2-1.1-.7-1.7-1.9-1.6-3.5C3.5 12 2.4 14.6 2.8 18a9.2 9.2 0 0 0 18.4-1c0-4.8-3.2-8.4-5.8-10.5.9 4.9-2 5.2-2 5.2 1.3-4.5-.3-8.8-1.3-10.6Z" />
      <Path fill={colors.streakCore} d="M12.6 13.3c.4 2.2-3.3 3.2-3.3 6.6a3.4 3.4 0 0 0 6.8 0c0-2.1-1.7-4.7-3.5-6.6Z" />
    </Svg>
  );
}

export function PracticeStreak({ week, streak, reduceMotion }: Props) {
  const colors = useColors();
  const styles = useStyles();
  const [systemReduced, setSystemReduced] = useState(true);
  const [flicker] = useState(() => new Animated.Value(0));
  const hasPractice = week.some((day) => day.practiced);
  const animate = hasPractice && !systemReduced && !reduceMotion;

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setSystemReduced(value);
    }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduced);
    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, []);

  useFocusEffect(useCallback(() => {
    flicker.setValue(0);
    if (!animate) return;
    const settings = { easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web', isInteraction: false };
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(flicker, { ...settings, toValue: 1, duration: 380 }),
      Animated.timing(flicker, { ...settings, toValue: 0, duration: 550 }),
    ]), { iterations: 4 });
    animation.start();
    return () => animation.stop();
  }, [animate, flicker]));

  const flameStyle = animate ? {
    transform: [
      { translateY: flicker.interpolate({ inputRange: [0, 1], outputRange: [0, -1.5] }) },
      { scaleY: flicker.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) },
    ],
  } : undefined;

  return (
    <Panel style={styles.card}>
      <NavigationBlur />
      <View style={styles.row}>
        <View style={styles.week}>
          {week.map((day) => (
            <View key={day.key} style={styles.day} accessible accessibilityRole="text"
              accessibilityLabel={`${fullDate.format(day.date)}: ${day.practiced ? 'Practised' : 'No practice'}${day.today ? ', today' : ''}`}>
              <Copy variant="label" color={day.today ? colors.spruce : colors.muted} style={styles.weekday}>
                {shortDay.format(day.date)}
              </Copy>
              <View style={[styles.marker, day.practiced && styles.lit, day.today && styles.today]}>
                {day.practiced
                  ? <Animated.View style={flameStyle}><Flame /></Animated.View>
                  : <View style={styles.dot} />}
              </View>
            </View>
          ))}
        </View>
        <View style={styles.total} accessible accessibilityRole="text"
          accessibilityLabel={`${streak} ${streak === 1 ? 'day' : 'days'} in a row`}>
          <Copy variant="title" color={streak > 0 ? colors.streakInk : colors.ink} style={styles.count}>{streak}</Copy>
          <Copy variant="small" color={colors.muted} style={styles.totalLabel}>{streak === 1 ? 'day' : 'days'} in a row</Copy>
        </View>
      </View>
    </Panel>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  card: { backgroundColor: colors.streakCard, borderColor: '#FFFFFFAA',
    paddingHorizontal: 10, paddingVertical: 10, overflow: 'hidden', borderRadius: 22 },
  row: { flexDirection: 'row', alignItems: 'stretch', gap: 8 },
  week: { flex: 1, flexDirection: 'row', gap: 2 },
  day: { flex: 1, alignItems: 'center', gap: 4 },
  weekday: { fontSize: 11, lineHeight: 15, letterSpacing: 0, textAlign: 'center' },
  marker: { width: '100%', maxWidth: 38, height: 31, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: '#FFFFFF40', borderWidth: 1, borderColor: 'transparent' },
  lit: { backgroundColor: colors.streakSurface, borderColor: colors.streakLine },
  today: { borderColor: colors.focus },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.quiet },
  total: { minWidth: 58, maxWidth: '25%', paddingLeft: 8, borderLeftWidth: 1, borderColor: colors.streakLine, justifyContent: 'center', alignItems: 'center' },
  count: { fontSize: 28, lineHeight: 32, fontVariant: ['tabular-nums'], textAlign: 'center' },
  totalLabel: { fontSize: 11, lineHeight: 14, textAlign: 'center' },
}));
