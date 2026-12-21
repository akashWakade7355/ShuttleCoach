import { useLayoutEffect, useRef, useState } from 'react';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname } from 'expo-router';
import { Animated, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { Navigation, hasBottomNavigation } from '@/components/journal/Navigation';
import { NavigationInsetContext } from '@/components/journal/navigationInset';
import { PaletteContext, paletteFor } from '@/components/journal/tokens';
import { LearningProvider } from '@/features/learning/LearningContext';
import { PassportProvider } from '@/features/profile/usePassport';
import { JournalProvider, useJournal } from '@/features/practice/JournalContext';

function ThemeTransition() {
  const { loaded, preferences } = useJournal();
  const systemReducedMotion = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(0));
  const dark = preferences.darkTheme;
  const previous = useRef<boolean | undefined>(undefined);

  useLayoutEffect(() => {
    const changed = previous.current !== undefined && previous.current !== dark;
    previous.current = loaded ? dark : undefined;
    if (!loaded || !changed || preferences.reduceMotion || systemReducedMotion) {
      opacity.setValue(0);
      return;
    }

    opacity.setValue(0.85);
    const fade = Animated.timing(opacity, { toValue: 0, duration: 280, useNativeDriver: true });
    fade.start();
    return () => fade.stop();
  }, [dark, loaded, opacity, preferences.reduceMotion, systemReducedMotion]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: paletteFor(!dark).canvas, opacity }]}
    />
  );
}

function ThemedApp() {
  const path = usePathname();
  const [barHeight, setBarHeight] = useState(72);
  const { preferences } = useJournal();
  const colors = paletteFor(preferences.darkTheme);
  const base = colors.isDark ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, background: colors.canvas, card: colors.paper, text: colors.ink, primary: colors.spruce, border: colors.line },
  };

  return (
    <PaletteContext.Provider value={colors}>
      <ThemeProvider value={theme}>
        <LearningProvider>
          <PassportProvider>
            <View style={{ flex: 1, backgroundColor: colors.canvas }}>
              <NavigationInsetContext.Provider value={hasBottomNavigation(path) ? barHeight : 0}>
                <Stack screenOptions={{ headerShown: false, animation: 'none' }} />
              </NavigationInsetContext.Provider>
              <Navigation path={path} onHeight={setBarHeight} />
              <ThemeTransition />
            </View>
          </PassportProvider>
        </LearningProvider>
      </ThemeProvider>
    </PaletteContext.Provider>
  );
}

export default function RootLayout() {
  return <JournalProvider><ThemedApp /></JournalProvider>;
}
