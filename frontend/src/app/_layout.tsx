import { DefaultTheme, Stack, ThemeProvider, usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Navigation } from '@/components/journal/Navigation';
import { colors } from '@/components/journal/tokens';
import { LearningProvider } from '@/features/learning/LearningContext';
import { PassportProvider } from '@/features/profile/usePassport';
import { JournalProvider } from '@/features/practice/JournalContext';

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.canvas, card: colors.paper, text: colors.ink, primary: colors.spruce, border: colors.line },
};

export default function RootLayout() {
  const path = usePathname();
  return (
    <ThemeProvider value={theme}>
      <JournalProvider>
        <LearningProvider>
          <PassportProvider>
            <View style={styles.container}>
              <Stack screenOptions={{ headerShown: false, animation: 'none' }} />
              <Navigation path={path === '/footwork-guides' ? '/training-hub' : path} />
            </View>
          </PassportProvider>
        </LearningProvider>
      </JournalProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: colors.canvas } });
