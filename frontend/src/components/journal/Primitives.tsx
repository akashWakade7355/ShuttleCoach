import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from 'expo-font';
import { useState, type ReactNode } from 'react';
import {
  Platform, Pressable, ScrollView, StyleSheet, Text, View,
  type PressableProps, type ScrollViewProps, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useColors, createThemeStyles, layout, type } from './tokens';
import { useNavigationInset } from './navigationInset';
import { Icon, type IconName } from './Icon';

export function Copy({ children, variant = 'body', color, style, heading = false }: {
  children: ReactNode;
  variant?: keyof typeof type;
  color?: string;
  style?: StyleProp<TextStyle>;
  heading?: boolean;
}) {
  const colors = useColors();
  if (heading && (variant === 'hero' || variant === 'title')) {
    return <DisplayHeading variant={variant} color={color ?? colors.ink} style={style}>{children}</DisplayHeading>;
  }
  return <Text accessibilityRole={heading ? 'header' : undefined} style={[type[variant], { color: color ?? colors.ink }, style]}>{children}</Text>;
}

function DisplayHeading({ children, variant, color, style }: {
  children: ReactNode; variant: 'hero' | 'title'; color: string; style?: StyleProp<TextStyle>;
}) {
  const [ready] = useFonts({ Anton: require('@/assets/fonts/Anton.ttf') });
  return (
    <Text accessibilityRole="header" style={[
      type[variant], style, { color, textTransform: 'uppercase', letterSpacing: -0.5 },
      ready && { fontFamily: 'Anton', fontWeight: '400', lineHeight: variant === 'hero' ? 55 : 42 },
    ]}>{children}</Text>
  );
}

export function CourtBackground() {
  const colors = useColors();
  return (
    <LinearGradient pointerEvents="none" colors={[colors.sky, colors.canvas, colors.floor]}
      locations={[0, 0.58, 1]} style={StyleSheet.absoluteFill} />
  );
}

export function Tap({
  children, style, selected, disabled, ...props
}: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; selected?: boolean }) {
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  const role = props.accessibilityRole ?? 'button';
  const webToggle = Platform.OS === 'web' && role === 'button' && selected !== undefined;
  const webState = webToggle ? { 'aria-pressed': selected } : {};
  return (
    <Pressable {...props} {...webState} disabled={disabled} accessibilityRole={role}
      accessibilityState={{ ...props.accessibilityState, selected: webToggle ? undefined : selected, disabled }}
      onFocus={(event) => { setFocused(true); props.onFocus?.(event); }}
      onBlur={(event) => { setFocused(false); props.onBlur?.(event); }}
      style={({ pressed }) => [
        styles.tap, style, focused && styles.focus, pressed && styles.pressed, disabled && styles.disabled,
      ]}>
      {children}
    </Pressable>
  );
}

export function Button({ label, onPress, icon, secondary = false, dark = false, disabled = false, style }: {
  label: string; onPress: () => void; icon?: IconName; secondary?: boolean; dark?: boolean;
  disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const styles = useStyles();
  const bright = dark || colors.isDark;
  const foreground = secondary ? (dark ? colors.onDark : colors.ink) : bright ? colors.onAccent : colors.accent;
  return (
    <Tap onPress={onPress} disabled={disabled} style={[styles.button, secondary && (dark ? styles.darkSecondary : styles.secondary), style]}>
      {!secondary && (
        <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill}
          colors={bright ? ['#E8FF5E', colors.accent, colors.pressed] : ['#35391F', colors.live]} />
      )}
      <Copy variant="button" color={foreground} style={styles.buttonLabel}>{label}</Copy>
      {icon && <Icon name={icon} color={foreground} size={19} />}
    </Tap>
  );
}

export function IconButton({ label, icon, onPress, dark = false, disabled = false }: {
  label: string; icon: IconName; onPress: () => void; dark?: boolean; disabled?: boolean;
}) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <Tap accessibilityLabel={label} onPress={onPress} disabled={disabled} style={[styles.icon, dark && styles.darkSecondary]}>
      <Icon name={icon} color={dark ? colors.onDark : colors.ink} />
    </Tap>
  );
}

export function Page({ children, dark = false, footer, scrollProps, backgroundColor }: {
  children: ReactNode;
  dark?: boolean;
  footer?: ReactNode;
  backgroundColor?: string;
  scrollProps?: Pick<ScrollViewProps, 'onLayout' | 'onScroll' | 'scrollEventThrottle'>;
}) {
  const styles = useStyles();
  const navInset = useNavigationInset();
  const colors = useColors();
  return (
    <SafeAreaView edges={footer && !navInset ? ['top', 'bottom'] : ['top']} style={[styles.page, dark && styles.live, backgroundColor && { backgroundColor }]}>
      <StatusBar style={dark || colors.isDark ? 'light' : 'dark'} />
      {!dark && !backgroundColor && <CourtBackground />}
      <ScrollView {...scrollProps} style={styles.scroll} contentContainerStyle={[styles.content, !!navInset && !footer && { paddingBottom: navInset + 24 }]}
        keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer && <View style={[styles.footer, dark && styles.darkFooter, !!navInset && { marginBottom: navInset }]}>{footer}</View>}
    </SafeAreaView>
  );
}

export function Intro({ title, subtitle, eyebrow }: { title: string; subtitle?: string; eyebrow?: string }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.intro}>
      {eyebrow && <Copy variant="label" color={colors.muted}>{eyebrow}</Copy>}
      <Copy variant="title" heading>{title}</Copy>
      {subtitle && <Copy color={colors.muted}>{subtitle}</Copy>}
    </View>
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return <View style={[styles.panel, style]}>{children}</View>;
}

export function Chips<T extends string | number>({ options, value, label, format, onChange }: {
  options: readonly T[]; value: T; label: string; format: (value: T) => string; onChange: (value: T) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.chips} accessibilityLabel={label}>
      {options.map((option) => (
        <Tap key={option} selected={option === value} onPress={() => onChange(option)}
          accessibilityLabel={`${label}: ${format(option)}`}
          style={[styles.chip, option === value && styles.selected]}>
          <Copy variant="button">{format(option)}{option === value ? ' ✓' : ''}</Copy>
        </Tap>
      ))}
    </View>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  tap: { borderWidth: 2, borderColor: 'transparent', minHeight: layout.touch, justifyContent: 'center' },
  focus: { borderColor: colors.focus },
  pressed: { opacity: 0.76 },
  disabled: { opacity: 0.5 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 54, overflow: 'hidden', backgroundColor: colors.live, borderColor: '#FFFFFF66', borderWidth: 1, borderRadius: 32, paddingHorizontal: 16, paddingVertical: 9 },
  buttonLabel: { textTransform: 'uppercase', fontWeight: '800', flexShrink: 1, textAlign: 'center' },
  secondary: { backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1 },
  darkSecondary: { backgroundColor: colors.liveSurface, borderColor: colors.liveLine, borderWidth: 1 },
  icon: { width: layout.touch, alignItems: 'center', borderRadius: 24, backgroundColor: colors.glass },
  page: { flex: 1, backgroundColor: colors.canvas },
  live: { backgroundColor: colors.live },
  scroll: { flex: 1 },
  content: { width: '100%', maxWidth: layout.max, alignSelf: 'center', paddingHorizontal: layout.gutter, paddingTop: 18, paddingBottom: 24, gap: 18 },
  footer: { width: '100%', maxWidth: layout.max, alignSelf: 'center', paddingHorizontal: layout.gutter, paddingVertical: 10, borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.glass },
  darkFooter: { backgroundColor: colors.live, borderColor: colors.liveLine },
  intro: { gap: 6 },
  panel: { backgroundColor: colors.glass, borderRadius: layout.radius, padding: 16, borderWidth: 1, borderColor: colors.line, gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minWidth: layout.touch, flexGrow: 1, alignItems: 'center', borderRadius: 24, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 8, paddingVertical: 4 },
  selected: { borderColor: colors.focus, backgroundColor: colors.selected },
}));
