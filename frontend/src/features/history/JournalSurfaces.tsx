import { type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Copy, Tap } from '@/components/journal/Primitives';
import { Icon } from '@/components/journal/Icon';
import { colors } from '@/components/journal/tokens';
import { clockText, practiceName, type SessionRecord } from '../practice/model';
import { knownCount } from './calendar';

export function JournalCanvas({ children, withTabs = false }: { children: ReactNode; withTabs?: boolean }) {
  return (
    <SafeAreaView edges={withTabs ? ['top'] : ['top', 'bottom']} style={styles.canvas}>
      <StatusBar style="dark" />
      <LinearGradient pointerEvents="none" colors={['#D4F0E3', '#EEF9F6', '#F5FAF7']}
        start={{ x: 1, y: 0 }} end={{ x: 0.28, y: 0.78 }} style={StyleSheet.absoluteFill} />
      {children}
    </SafeAreaView>
  );
}

export function GlassSurface({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.glass, style]}>{children}</View>;
}

export function JourneyHeader() {
  return (
    <View style={styles.header}>
      <Copy variant="label" color={colors.spruce} style={styles.eyebrow}>YOUR COURT JOURNAL</Copy>
      <Copy variant="hero" heading>Your Journey.</Copy>
      <Copy color={colors.muted}>Every session. Every step. Every day.</Copy>
    </View>
  );
}

export function CourtThumbnail() {
  return (
    <View style={styles.thumbnail} aria-hidden>
      <Svg width={27} height={36} viewBox="0 0 28 38" aria-hidden>
        <Rect x={1} y={1} width={26} height={36} rx={3} fill={colors.liveSurface} />
        <Rect x={4} y={4} width={20} height={30} rx={1} fill={colors.courtFar} />
        <Path d="M4 4h20v30H4zM7 4v30M21 4v30M4 14h20M4 24h20M14 4v10M14 24v10"
          stroke={colors.courtLine} strokeWidth={0.8} fill="none" />
        <Path d="M2 19h24" stroke={colors.paper} strokeWidth={1.25} />
        <Circle cx="14" cy="27" r="1.8" fill={colors.accent} />
      </Svg>
    </View>
  );
}

export function JournalSession({ record, onPress }: { record: SessionRecord; onPress: () => void }) {
  const name = practiceName(record.plan);
  const reps = knownCount(record.timedReps);
  const seconds = knownCount(record.seconds);
  const repLabel = reps === undefined ? 'Rep count unavailable' : `${reps} timed ${reps === 1 ? 'rep' : 'reps'}`;
  const status = record.status === 'complete' ? 'Completed' : record.status === 'stopped' ? 'Stopped early' : 'Status unavailable';
  const statusColor = record.status === 'complete' ? colors.spruce : record.status === 'stopped' ? colors.warning : colors.muted;
  const time = seconds === undefined ? '—' : clockText(seconds);
  return (
    <Tap onPress={onPress} accessibilityLabel={`${name}, ${repLabel}, ${status}, ${seconds === undefined ? 'duration unavailable' : time}`}
      style={styles.session}>
      <CourtThumbnail />
      <View style={styles.sessionText}>
        <Copy variant="card">{name}</Copy>
        <Copy variant="small" color={colors.muted}>{repLabel}</Copy>
        <Copy variant="small" color={statusColor}>{status}</Copy>
      </View>
      <Copy variant="card" style={styles.number}>{time}</Copy>
      <Icon name="chevron" size={15} color={colors.spruce} />
    </Tap>
  );
}

export const journalLayout = StyleSheet.create({
  content: { width: '100%', maxWidth: 580, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 20, paddingBottom: 24, gap: 14 },
  stack: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  group: { marginTop: 8, marginBottom: 2 },
});

const styles = StyleSheet.create({
  canvas: { flex: 1, backgroundColor: colors.canvas },
  header: { gap: 8, paddingTop: 6, paddingBottom: 6 },
  eyebrow: { letterSpacing: 2.6 },
  glass: { borderRadius: 22, borderColor: 'rgba(255,255,255,0.95)', borderWidth: 1, backgroundColor: 'rgba(255,255,255,0.72)', padding: 14 },
  thumbnail: { backgroundColor: '#DCF0E6', borderRadius: 11, width: 44, height: 50, alignItems: 'center', justifyContent: 'center' },
  session: { flexDirection: 'row', alignItems: 'center', borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.78)',
    paddingHorizontal: 10, paddingVertical: 9, gap: 9 },
  sessionText: { flex: 1, gap: 1 },
  number: { fontVariant: ['tabular-nums'] },
});
