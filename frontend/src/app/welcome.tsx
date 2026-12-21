import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, PanResponder, Platform, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Court } from '@/components/journal/Court';
import { Icon } from '@/components/journal/Icon';
import { Button, Copy, Page } from '@/components/journal/Primitives';
import { useColors, createThemeStyles } from '@/components/journal/tokens';
import { useJournal } from '@/features/practice/JournalContext';

export default function WelcomeRoute() {
  const colors = useColors();
  const styles = useStyles();
  const { preferences } = useJournal();
  const [systemReduced, setSystemReduced] = useState(true);
  const [position] = useState(() => new Animated.ValueXY());
  const reduced = systemReduced || preferences.reduceMotion;

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setSystemReduced(value);
    }).catch(() => undefined);
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduced);
    return () => { mounted = false; listener.remove(); };
  }, []);

  const pan = useMemo(() => {
    const reset = () => {
      if (reduced) position.setValue({ x: 0, y: 0 });
      else Animated.spring(position, { toValue: { x: 0, y: 0 }, speed: 18, bounciness: 6, useNativeDriver: Platform.OS !== 'web' }).start();
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => position.stopAnimation(),
      onPanResponderMove: (_, { dx, dy }) => {
        position.setValue({ x: Math.max(-90, Math.min(90, dx)), y: Math.max(-110, Math.min(110, dy)) });
      },
      onPanResponderRelease: reset,
      onPanResponderTerminate: reset,
    });
  }, [position, reduced]);

  useEffect(() => () => position.stopAnimation(), [position]);

  return (
    <Page dark footer={<Button dark label="Get started" icon="arrow" onPress={() => {
      if (router.canGoBack()) router.dismissTo('/');
      else router.replace('/');
    }} />}>
      <View style={styles.header}>
        <Copy variant="label" color={colors.accent}>REPPOP</Copy>
        <Copy variant="hero" color={colors.onDark} heading>Every rally starts here.</Copy>
        <Copy color={colors.liveMuted}>Warm up with the shuttle or head straight to practice.</Copy>
      </View>
      <View style={styles.play}>
        <Court />
        <Animated.View style={[styles.shuttle, { transform: position.getTranslateTransform() }]} {...pan.panHandlers}>
          <Icon name="shuttle" size={42} color={colors.accent} />
        </Animated.View>
      </View>
      <Copy variant="small" color={colors.liveMuted} style={styles.hint}>Drag the shuttle to move it around the court.</Copy>
    </Page>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  header: { gap: 10, paddingTop: 10 },
  play: { position: 'relative', overflow: 'hidden', borderRadius: 16 },
  shuttle: { position: 'absolute', top: '50%', left: '50%', marginLeft: -32, marginTop: -32, width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.live, borderColor: colors.accent, borderWidth: 1 },
  hint: { textAlign: 'center' },
}));
