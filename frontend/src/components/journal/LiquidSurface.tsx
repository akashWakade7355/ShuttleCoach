import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import { Platform, StyleSheet, View } from 'react-native';
import { NavigationBlur } from './NavigationBlur';
import { useColors } from './tokens';

export function LiquidSurface({ lens = false }: { lens?: boolean }) {
  const colors = useColors();
  const native = Platform.OS === 'ios' && isLiquidGlassAvailable();
  const highlights = colors.isDark
    ? ['#FFFFFF48', '#FFFFFF12', '#FFFFFF08', '#FFFFFF24'] as const
    : ['#FFFFFFCC', '#FFFFFF50', '#FFFFFF22', '#FFFFFF8C'] as const;

  return (
    <View aria-hidden pointerEvents="none" style={[styles.surface, { borderColor: colors.navDivider }]}>
      {native ? (
        <GlassView glassEffectStyle={lens ? 'clear' : 'regular'} isInteractive
          colorScheme={colors.isDark ? 'dark' : 'light'} style={styles.surface} />
      ) : (
        <>
          {!lens && <NavigationBlur />}
          <LinearGradient colors={lens ? highlights : [colors.navHighlight, colors.navSurface]}
            locations={lens ? [0, 0.17, 0.78, 1] : [0, 1]} style={StyleSheet.absoluteFill} />
          <LinearGradient start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            colors={['#FFFFFF9C', '#FFFFFF00', '#FFFFFF00', '#FFFFFF59']}
            locations={[0, 0.24, 0.78, 1]} style={StyleSheet.absoluteFill} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    ...StyleSheet.absoluteFill, borderRadius: 60, overflow: 'hidden',
    borderWidth: 1, borderColor: 'transparent', borderTopColor: '#FFFFFF85',
  },
});
