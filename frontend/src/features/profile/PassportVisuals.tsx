import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { Copy, Tap } from '@/components/journal/Primitives';
import { colors, layout } from '@/components/journal/tokens';
import { useJourneyMotion } from '@/features/learning/useJourneyMotion';
import { avatarInitials, type Identity } from './identity';
import type { Achievement, AchievementMark, Category } from './achievements';

const marks = {
  shoe: 'M3 15v-4l5 1 3-4 4 5 5 2 1 4H4zM4 16h16m-11-3 2 1m2-3 2 1',
  book: 'M12 6v15M3 4c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2z',
  court: 'M5 3h14v18H5zM5 12h14M5 8h14m-14 8h14M12 3v5m0 8v5M8 3v18m8-18v18',
  burst: 'm13 2-8 12h7l-1 8 8-12h-7z',
  flag: 'M5 22V4m0 1 6-2 6 2 3-1v10l-3 1-6-2-6 2',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v6m8-6v6m-8 6 3 2 5-4',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 1v6m-4 0h8',
  shuttle: 'm8 16 8-12 4 3-6 11m-5-2-2-8 4-3 1 6m2 7 6-3 2-4-5 2M7 16l-3 3a2 2 0 0 0 3 3l4-4z',
  racket: 'm3 21 4-4m0 0 4-4m0 0c-3-3-1-7 1-9 2-2 6-3 8-1 2 2 1 6-1 8-2 2-5 4-8 2zm1-7 5 5m-2-7 5 5m-9 2 7-7',
  gear: 'm10 3-.7 2.4-2 .9-2.2-.9-1.8 3.1 1.6 1.6v2.6l-1.6 1.6 1.8 3.1 2.2-.9 2 .9L10 20h4l.7-2.6 2-.9 2.2.9 1.8-3.1-1.6-1.6v-2.6l1.6-1.6-1.8-3.1-2.2.9-2-.9L14 3z',
  clock: 'M12 7v5l3 2',
  close: 'm6 6 12 12M18 6 6 18',
} as const;

export function PassportIcon({ mark, color = colors.spruce, size = 21 }: {
  mark: keyof typeof marks; color?: string; size?: number;
}) {
  return <Svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
    strokeWidth={1.65} strokeLinecap="round" strokeLinejoin="round">
    <Path d={marks[mark]} />
    {mark === 'clock' && <Circle cx={12} cy={12} r={9} />}
    {mark === 'gear' && <Circle cx={12} cy={11.5} r={3} />}
  </Svg>;
}

export function ProfileAvatar({ identity, compact = false }: { identity: Identity; compact?: boolean }) {
  const initials = identity.avatar === 'Initials' ? avatarInitials(identity.name) : '';
  const mark = identity.avatar === 'Court' ? 'court' : identity.avatar === 'Racket' ? 'racket' : 'shuttle';
  return <View aria-hidden style={[styles.avatar, compact && styles.avatarSmall, identity.avatar === 'Court' && styles.avatarMint]}>
    {initials ? <Copy variant={compact ? 'small' : 'section'} style={styles.initials}>{initials}</Copy>
      : <PassportIcon mark={mark} color={colors.live} size={compact ? 23 : 38} />}
  </View>;
}

const palettes: Record<Category, { outer: string; inset: string; rim: string; shape: string }> = {
  Practice: { outer: '#006653', inset: '#B7ECD3', rim: '#77C2A2', shape: 'M32 3 56 14v18c0 11-10 21-24 29C18 53 8 43 8 32V14z' },
  Learning: { outer: '#214F52', inset: '#CAF3E7', rim: '#8FCFC0', shape: 'M32 3 52 10l9 20-7 21-22 10-22-10-7-21 9-20z' },
  Consistency: { outer: '#6A4E22', inset: '#F5E8BD', rim: '#D9BD74', shape: 'M32 3a23 23 0 0 1 23 23c0 13-10 23-23 23S9 39 9 26 19 3 32 3zM22 43l-4 17 14-6 14 6-4-17' },
  Milestone: { outer: '#184844', inset: '#DDF3A8', rim: '#A9CA6B', shape: 'M32 3 43 10l13 2 1 13 5 7-6 9-2 12-13 2-9 6-9-6-13-2-2-12-6-9 5-7 1-13 13-2z' },
};

export function BadgeArt({ category, mark, state, size = 64 }: {
  category: Category; mark: AchievementMark; state: Achievement['state']; size?: number;
}) {
  const { shape, outer, inset, rim } = palettes[category];
  const muted = state === 'locked' || state === 'unavailable';
  const underway = state === 'in-progress';
  return <View aria-hidden style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={size} height={size} viewBox="0 0 64 64" style={StyleSheet.absoluteFill}>
      <Path d={shape} fill={muted ? '#E0EBE4' : underway ? inset : outer} stroke={muted ? '#B9D2C7' : rim} strokeWidth={1.6} />
      <Circle cx={32} cy={category === 'Consistency' ? 26 : 31} r={17.4} fill={muted ? '#EDF2ED' : underway ? '#F2FCF7' : inset} />
      {state === 'unlocked' && <Path d="m13 23 4-1m34 1-4-1M27 50l5 2 5-2" stroke={inset} strokeWidth={1.5} fill="none" opacity={0.9} />}
    </Svg>
    <View style={category === 'Consistency' ? { marginTop: -size * 0.17 } : undefined}>
      <PassportIcon mark={mark} size={size * 0.38} color={muted ? colors.muted : outer} />
    </View>
  </View>;
}

export function ProgressMeter({ label, value, max, dark = false }: { label: string; value: number; max: number; dark?: boolean }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max, now: value }}
      style={[styles.track, dark && styles.trackDark]}>
      <View style={[styles.fill, dark && styles.fillDark, { width: `${max ? Math.min(100, value * 100 / max) : 0}%` }]} />
    </View>
  );
}

export function PassportSheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const reduced = useJourneyMotion();
  const [entry] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    if (reduced) { entry.setValue(1); return; }
    entry.setValue(0);
    const motion = Animated.timing(entry, { toValue: 1, duration: 170, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    motion.start();
    return () => motion.stop();
  }, [entry, reduced]);
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <SafeAreaView style={styles.modal}>
        <Pressable accessible={false} onPress={onClose} style={[StyleSheet.absoluteFill, styles.scrim]} />
        <Animated.View accessibilityViewIsModal aria-modal role="dialog" accessibilityLabel={title} style={[styles.sheet, {
          opacity: entry.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1] }),
          transform: [{ translateY: entry.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }],
        }]}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetContent}>
            <View style={styles.sheetHeader}>
              <Copy variant="section" heading style={styles.title}>{title}</Copy>
              <Tap onPress={onClose} accessibilityLabel="Close dialog" style={styles.close}><PassportIcon mark="close" color={colors.ink} /></Tap>
            </View>
            {children}
          </ScrollView>
        </Animated.View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 76, height: 76, borderRadius: 23, backgroundColor: colors.accent,
    borderWidth: 2, borderColor: '#DDF99B', alignItems: 'center', justifyContent: 'center' },
  avatarSmall: { width: 41, height: 41, borderRadius: 13 },
  avatarMint: { backgroundColor: colors.selected, borderColor: '#D3F3E5' },
  initials: { fontWeight: '800' },
  track: { height: 6, borderRadius: 4, backgroundColor: '#DBEAE2', overflow: 'hidden' },
  trackDark: { backgroundColor: '#245760' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: colors.brand },
  fillDark: { backgroundColor: colors.accent },
  modal: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 12, paddingBottom: 10 },
  scrim: { backgroundColor: 'rgba(5,31,36,0.54)' },
  sheet: { maxHeight: '92%', width: '100%', maxWidth: layout.max, alignSelf: 'center', borderRadius: 26, overflow: 'hidden',
    backgroundColor: '#F4FBF7', borderWidth: 1, borderColor: colors.paper },
  sheetContent: { padding: 16, gap: 12 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flexShrink: 1 },
  close: { width: 48, alignItems: 'center', borderRadius: 14, backgroundColor: colors.paper },
});
