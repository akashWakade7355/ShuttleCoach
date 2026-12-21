import { useState } from 'react';
import { useFonts } from 'expo-font';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Icon } from '@/components/journal/Icon';
import { LiquidSurface } from '@/components/journal/LiquidSurface';
import { NavigationBlur } from '@/components/journal/NavigationBlur';
import { useNavigationInset } from '@/components/journal/navigationInset';
import { PracticeStreak } from '@/components/journal/PracticeStreak';
import { Tap } from '@/components/journal/Primitives';
import { black, gold, layout, lime, useColors } from '@/components/journal/tokens';
import { getPracticeActivity } from '@/features/practice/activity';
import { useJournal } from '@/features/practice/JournalContext';
import { usePracticeDay } from '@/hooks/use-practice-day';

const players = require('@/assets/images/reppop-duo.png');

export default function HomeScreen() {
  const { isDark } = useColors();
  const { records, loaded, storageError, preferences, setPreference } = useJournal();
  const { week, streak } = getPracticeActivity(records, usePracticeDay());
  const [fontReady] = useFonts({ Anton: require('@/assets/fonts/Anton.ttf') });
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const bottom = useNavigationInset();
  const available = height - top - bottom;
  const compact = available < 550;
  const short = available < 420;
  const size = Math.min(width, layout.max, available * (short ? 0.52 : 0.64));
  const ink = isDark ? lime : black;
  const [pressedTool, setPressedTool] = useState<'theme' | 'profile' | null>(null);
  const headline = {
    color: ink, fontFamily: fontReady ? 'Anton' : undefined,
    fontSize: size * (fontReady ? 0.278 : 0.17), lineHeight: size * 0.265,
    letterSpacing: -size * 0.005,
  };

  return (
    <View style={[styles.screen, { backgroundColor: isDark ? black : lime }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <LinearGradient colors={isDark ? [black, '#222A16'] : [lime, '#E7FB24']} style={StyleSheet.absoluteFill} />
      <View style={[styles.floor, { backgroundColor: isDark ? '#19221A' : gold }]}>
        <Svg width="100%" height="100%" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden>
          <Path d="M-220 300 60 6H340L620 300M-150 300 82 6M550 300 318 6M200 6V300M0 87H400M0 227H400M0 257H400"
            stroke={isDark ? '#FFFFFF22' : '#FFFFFF88'} strokeWidth="3" fill="none" />
        </Svg>
      </View>
      <View style={[styles.frame, { paddingTop: top + (compact ? 2 : 12), paddingBottom: bottom + 8 }]}>
        <View style={styles.header}>
          <View style={styles.tools}>
            <LiquidSurface />
            <Tap accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              onPressIn={() => setPressedTool('theme')} onPressOut={() => setPressedTool(null)}
              disabled={!loaded} onPress={() => setPreference('darkTheme', !isDark)} style={[styles.icon, pressedTool === 'theme' && styles.glow]}>
              <Icon name={isDark ? 'sun' : 'moon'} color={ink} />
            </Tap>
            <Tap accessibilityLabel="Open profile" onPressIn={() => setPressedTool('profile')} onPressOut={() => setPressedTool(null)}
              onPress={() => router.navigate('/profile')} style={[styles.icon, pressedTool === 'profile' && styles.glow]}>
              <Icon name="profile" color={ink} />
            </Tap>
          </View>
          <Text maxFontSizeMultiplier={1.2} style={[styles.brand, { color: ink }]}>reppop.</Text>
        </View>
        <View accessible accessibilityRole="header" accessibilityLabel="Smash it. Game on."
          style={{ alignItems: 'center', marginTop: compact ? 4 : 12 }}>
          <Text allowFontScaling={false} style={headline}>SMASH IT</Text>
          <Text allowFontScaling={false} style={[headline, { transform: [{ scaleX: 1.05 }] }]}>GAME ON</Text>
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', top: top + (compact ? 43 : 62) + size * 0.19, right: '6%' }}>
          <Svg width={size * 0.17} height={size * 0.19} viewBox="0 0 68 76" aria-hidden>
            <Path d="M14 44 23 4 30 9 37 5 42 13 51 12 52 21 61 23 59 31 65 36 28 56Z" fill="#FFFBEA" stroke="#221A12" strokeWidth="1.4" />
            <Path d="M17 43 30 9M20 45 42 13M23 48 52 21M26 51 59 31M16 35Q29 37 36 51" stroke="#8D806A" fill="none" strokeWidth="1.6" />
            <Path d="M14 42 28 54 22 61Q16 68 9 62Q2 56 8 49Z" fill="white" stroke="#241B12" strokeWidth="1.5" />
            <Path d="M11 46 25 58" stroke="#271E18" strokeWidth="4" />
            <Path d="M1 65Q14 81 37 63" fill="none" stroke="white" strokeWidth="2.5" />
          </Svg>
        </View>
        <Image source={players} contentFit="contain" accessibilityLabel="Two badminton players with rackets over their shoulders"
          style={{ position: 'absolute', width: size * 1.08, height: size * 1.62, top: top + (compact ? 47 : 68) + size * 0.37 }} />
        <View style={[styles.actions, { gap: compact ? 6 : 12 }]}>
          {loaded && (!storageError || records.length > 0) && available > 335 && (
            <PracticeStreak week={week} streak={streak} reduceMotion={preferences.reduceMotion} />
          )}
          <Tap accessibilityLabel="Start practice" onPress={() => router.push('/practice')} style={styles.start}>
            {Platform.OS === 'ios' && isLiquidGlassAvailable() ? (
              <GlassView pointerEvents="none" glassEffectStyle="regular" colorScheme={isDark ? 'light' : 'dark'}
                style={[StyleSheet.absoluteFill, styles.glass]} />
            ) : <NavigationBlur />}
            <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill}
              locations={[0, 0.18, 0.78, 1]}
              colors={isDark
                ? ['#F5FFCFDD', '#DFFF69AC', '#C8F442BF', '#EDFF91A6']
                : ['#FFFFFF45', '#201E0CA8', '#100F04BD', '#37340B91']} />
            <View style={[styles.badge, { backgroundColor: isDark ? black : '#FFDA23' }]}>
              <Image aria-hidden source={require("@/assets/images/feather-shuttle.png")} style={styles.shuttle} contentFit="contain" />
            </View>
            <Text maxFontSizeMultiplier={1.25} style={[styles.startText, { color: isDark ? black : '#FFEA42' }]}>START PRACTICE</Text>
            <Icon name="arrow" color={isDark ? black : '#FFEA42'} size={25} />
          </Tap>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: 'hidden' },
  floor: { position: 'absolute', bottom: 0, width: '100%', height: '36%' },
  frame: { flex: 1, width: '100%', maxWidth: layout.max, alignSelf: 'center', alignItems: 'center', overflow: 'hidden' },
  header: { width: '100%', paddingHorizontal: 16, alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  tools: { flexDirection: 'row', borderRadius: 28, padding: 2, boxShadow: '0px 3px 12px #00000021' },
  glow: { backgroundColor: '#FFFFFF3D' },
  icon: { width: 48, alignItems: 'center', borderRadius: 24 },
  brand: { fontSize: 35, fontWeight: '900', letterSpacing: -2 },
  actions: { position: 'relative', marginTop: 'auto', width: '100%', paddingHorizontal: 14 },
  glass: { borderRadius: 36 },
  start: {
    flexDirection: 'row', gap: 6, alignItems: 'center', borderRadius: 36, padding: 5, paddingRight: 16,
    overflow: 'hidden', borderWidth: 1, borderColor: '#FFFFFFB8', boxShadow: '0px 4px 12px #0C1C0529',
  },
  shuttle: { width: 30, height: 30 },
  badge: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  startText: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '900' },
});
