import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { LiquidSurface } from './LiquidSurface';
import { useJourneyMotion } from '@/features/learning/useJourneyMotion';
import { Animated, PanResponder, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, type IconName } from './Icon';
import { Copy, Tap } from './Primitives';
import { useColors, createThemeStyles, layout } from './tokens';

const tabs = [
  { path: '/', label: 'Home', icon: 'home' },
  { path: '/training-hub', label: 'Training', icon: 'training' },
  { path: '/history', label: 'History', icon: 'clock' },
  { path: '/profile', label: 'Profile', icon: 'profile' },
] as const satisfies readonly { path: string; label: string; icon: IconName }[];

export const tabPath = (path: string) => path === '/footwork-guides' || path === '/quick-drills' ? '/training-hub' : path;
export const hasBottomNavigation = (path: string) => tabs.some((tab) => tab.path === tabPath(path));

export function Navigation({ path, onHeight }: { path: string; onHeight: (height: number) => void }) {
  const index = tabs.findIndex((tab) => tab.path === tabPath(path));
  if (index < 0) return null;
  return <FloatingTabs index={index} onHeight={onHeight} />;
}

function FloatingTabs({ index, onHeight }: { index: number; onHeight: (height: number) => void }) {
  const colors = useColors();
  const styles = useStyles();
  const tint = colors.isDark ? colors.liveMuted : colors.ink;
  const reduced = useJourneyMotion();
  const [width, setWidth] = useState(0);
  const [position] = useState(() => new Animated.Value(index));
  const cell = Math.max(0, (width - 16) / tabs.length);
  const [lift] = useState(() => new Animated.Value(0));
  const [pressed, setPressed] = useState<number | null>(null);
  const [dragStart, setDragStart] = useState(index);
  const [dragging, setDragging] = useState(false);
  const target = pressed ?? index;
  const lifted = dragging || pressed !== null;
  const dragPosition = (dx: number) => Math.min(tabs.length - 1,
    Math.max(0, dragStart + dx / Math.max(cell, 1)));
  const pan = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, gesture) =>
      cell > 0 && Math.abs(gesture.dx) > 6 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
    onPanResponderGrant: () => {
      setDragging(true);
      position.stopAnimation();
    },
    onPanResponderMove: (_, gesture) => {
      const next = dragPosition(gesture.dx);
      position.setValue(reduced ? Math.round(next) : next);
    },
    onPanResponderRelease: (_, gesture) => {
      const next = Math.round(dragPosition(gesture.dx));
      setDragging(false);
      setPressed(null);
      if (next !== index) router.navigate(tabs[next].path);
    },
    onPanResponderTerminate: () => {
      setDragging(false);
      setPressed(null);
    },
  });
  useEffect(() => {
    if (reduced) { lift.setValue(0); return; }
    const animation = Animated.spring(lift, {
      toValue: lifted ? 1 : 0, stiffness: 310, damping: 23, mass: 0.7,
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [lift, lifted, reduced]);
  useEffect(() => {
    if (dragging) return;
    if (reduced) { position.setValue(target); return; }
    const motion = Animated.spring(position, {
      toValue: target, stiffness: 360, damping: 27, mass: 0.72, useNativeDriver: Platform.OS !== 'web',
    });
    motion.start();
    return () => motion.stop();
  }, [target, position, reduced, dragging]);
  return (
    <SafeAreaView edges={['bottom']} pointerEvents="box-none" style={styles.bar}
      onLayout={(event) => onHeight(event.nativeEvent.layout.height)}>
      <View {...pan.panHandlers} style={styles.row} accessibilityRole="tablist" onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <LiquidSurface />
        {cell > 0 && (
          <Animated.View pointerEvents="none" style={[styles.indicator, {
            width: cell,
            transform: [
              { translateX: Animated.multiply(position, cell) },
              { scaleX: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
              { scaleY: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.16] }) },
            ],
          }]}>
            <LiquidSurface lens />
          </Animated.View>
        )}
        {tabs.map((tab, tabIndex) => {
          const active = tabIndex === index;
          return (
            <Tap key={tab.path} accessibilityRole="tab" selected={active} accessibilityLabel={tab.label}
              onPressIn={() => { setDragStart(tabIndex); setPressed(tabIndex); }} onPressOut={() => setPressed(null)}
              onPress={() => { if (!active) router.navigate(tab.path); }} style={styles.tab}>
              <Animated.View style={[styles.glyph, { transform: [{ scale: position.interpolate({
                inputRange: [tabIndex - 1, tabIndex, tabIndex + 1], outputRange: [1, 1.13, 1], extrapolate: 'clamp',
              }) }] }]}><Icon name={tab.icon} size={19} color={active ? colors.ink : tint} /></Animated.View>
              <Copy variant="small" color={active ? colors.ink : tint} style={active ? styles.label : undefined}>{tab.label}</Copy>
            </Tap>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 10, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 8 },
  row: {
    maxWidth: layout.max, width: '100%', alignSelf: 'center', flexDirection: 'row',
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 36,
    boxShadow: colors.isDark ? '0px 4px 12px rgba(0, 0, 0, 0.32)' : '0px 4px 12px rgba(13, 52, 48, 0.18)',
  },
  indicator: {
    position: 'absolute', left: 8, top: 4, bottom: 4, borderRadius: 40,
    backgroundColor: colors.isDark ? '#FFFFFF19' : '#FFFFFF66',
    boxShadow: '0px 2px 6px #0000001F',
  },
  tab: { flex: 1, alignItems: 'center', borderRadius: 27, minHeight: 54, gap: 1, justifyContent: 'flex-start', paddingTop: 4 },
  glyph: { width: 40, height: 27, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  label: { fontWeight: '700' },
}));
