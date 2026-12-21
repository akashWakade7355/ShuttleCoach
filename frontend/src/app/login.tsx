import { ShuttleRain } from '@/features/onboarding/ShuttleRain';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useFonts } from 'expo-font';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { FadeInDown, LinearTransition, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Copy, Tap } from '@/components/journal/Primitives';
import { Icon } from '@/components/journal/Icon';
import { black, lime, useColors } from '@/components/journal/tokens';
import { useJournal } from '@/features/practice/JournalContext';

const pages = [
  {
    title: 'Ready to rally?',
    body: 'Learn the basics and train your footwork, one rally at a time.',
    color: lime,
  },
  {
    title: 'Follow the cue.',
    body: 'Pick your shots and court positions. Listen for each cue as you move.',
    color: '#FFB879',
  },
  {
    title: 'Build your streak.',
    body: 'Revisit your sessions and see how often you made it back on court.',
    color: '#C7BAFF',
  },
];
type Mode = 'welcome' | 'login' | 'signup';

export default function LoginScreen() {
  const colors = useColors();
  const { preferences } = useJournal();
  const reduced = useReducedMotion() || preferences.reduceMotion;
  const [ready] = useFonts({ Anton: require('@/assets/fonts/Anton.ttf') });
  const [showTips, setShowTips] = useState(false);
  const [level, setLevel] = useState(0);
  const [initial, setInitial] = useState(true);
  const { height, width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const [mode, setMode] = useState<Mode>('welcome');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const welcome = mode === 'welcome';
  const login = mode === 'login';
  const slide = pages[page];
  const backgroundColor = welcome ? slide.color : login ? '#C7BAFF' : '#FFBE87';
  const lines = [
    ['READY TO', 'RALLY?'],
    ['FOLLOW', 'THE CUE.'],
    ['BUILD YOUR', 'STREAK.'],
  ][page];
  const fontSize = Math.min(width * (page === 2 ? 0.166 : 0.205), height * 0.108, 106);
  const display = { fontFamily: ready ? 'Anton' : undefined, fontSize, lineHeight: fontSize * 1.12 };
  const changeMode = (next: Mode) => {
    setInitial(false);
    setMessage('');
    setMode(next);
  };
  const back = () => {
    if (!welcome) changeMode('welcome');
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  const preview = () => {
    setMessage(
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ? 'Account access is coming soon. Continue as a guest to practise.'
        : 'Enter a valid email address.',
    );
  };

  return (
    <Animated.View
      style={[
        styles.screen,
        { backgroundColor, transitionProperty: 'backgroundColor', transitionDuration: reduced ? 0 : 320 },
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={['#FFFFFF00', '#FFFFFF00', '#FFCB21BA']}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView edges={['top']} style={styles.screen}>
        <StatusBar style="dark" />
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
            <ShuttleRain haptics={preferences.haptics} reduced={reduced} onFill={setLevel} />
            <View style={styles.header} pointerEvents="box-none">
              <Tap accessibilityLabel="Go back" onPress={back} style={styles.back}>
                <Icon name="back" color={black} />
              </Tap>
              <Text style={styles.brand}>reppop.</Text>
            </View>
            <View style={styles.stage} pointerEvents="box-none">
              {welcome && (
                <Animated.View
                  key={page}
                  pointerEvents="none"
                  style={[
                    styles.poster,
                    level >= 2 && { backgroundColor: slide.color + 'EE' },
                    level === 3 && !showTips && { opacity: 0 },
                  ]}
                  entering={reduced ? undefined : FadeInDown.delay(initial ? 540 : 0).duration(340)}
                >
                  <Text accessibilityRole="header" style={[styles.headline, display]}>
                    {lines[0]}
                  </Text>
                  <View style={styles.slash}>
                    <Svg
                      aria-hidden
                      style={StyleSheet.absoluteFill}
                      width="100%"
                      height="100%"
                      viewBox="0 0 300 106"
                      preserveAspectRatio="none"
                    >
                      <Path
                        fill="#5621CD"
                        d="M6 8L294 2 270 14 299 12 281 86 292 88 244 93 285 94 1 103 24 94 4 94 22 22 0 24 32 14Z"
                      />
                      <Path stroke="#5621CD" strokeWidth="2" d="M14 4L139 2M122 104L279 99" />
                    </Svg>
                    <Text style={[styles.headline, display, { color: '#FFFFEF' }]}>{lines[1]}</Text>
                  </View>
                  <Text style={styles.intro}>{slide.body}</Text>
                </Animated.View>
              )}
              <Animated.View
                style={[styles.sheet, !welcome && { backgroundColor: colors.paper }]}
                entering={reduced ? undefined : FadeInDown.delay(920).duration(320)}
                layout={reduced ? undefined : LinearTransition.duration(280)}
              >
                <View>
                  <Animated.View
                    key={mode}
                    style={styles.content}
                    entering={reduced ? undefined : FadeInDown.delay(initial ? 990 : 0).duration(320)}
                  >
                    {welcome ? (
                      <>
                        <View style={[styles.steps, level >= 2 && styles.raised]}>
                          {pages.map((item, index) => (
                            <Tap
                              key={item.title}
                              selected={index === page}
                              accessibilityLabel={item.title}
                              onPress={() => {
                                setInitial(false);
                                setShowTips(level === 3);
                                setPage(index);
                              }}
                              style={styles.step}
                            >
                              <View
                                style={[
                                  styles.dot,
                                  {
                                    width: index === page ? 24 : 8,
                                    backgroundColor: index === page ? black : '#090B0938',
                                  },
                                ]}
                              />
                            </Tap>
                          ))}
                          {page < pages.length - 1 && (
                            <Tap
                              onPress={() => {
                                setInitial(false);
                                setShowTips(level === 3);
                                setPage(page + 1);
                              }}
                              style={styles.next}
                            >
                              <Copy variant="button" color={black}>
                                Next
                              </Copy>
                              <Icon name="arrow" size={18} color={black} />
                            </Tap>
                          )}
                        </View>
                        <Animated.View
                          style={styles.row}
                          entering={reduced ? undefined : FadeInDown.delay(initial ? 1050 : 50).duration(280)}
                        >
                          <Tap style={styles.login} onPress={() => changeMode('login')}>
                            <Text style={styles.action}>LOG IN</Text>
                          </Tap>
                          <Tap style={styles.signup} onPress={() => changeMode('signup')}>
                            <Text style={[styles.action, { color: lime }]}>SIGN UP</Text>
                          </Tap>
                        </Animated.View>
                      </>
                    ) : (
                      <>
                        <Copy heading variant="title">
                          {login ? 'Welcome back!' : 'Join Reppop'}
                        </Copy>
                        <Copy color={colors.muted}>Preview only. Account access is coming soon.</Copy>
                        <Copy variant="button">Email address</Copy>
                        <TextInput
                          accessibilityLabel="Email address"
                          placeholder="you@example.com"
                          keyboardType="email-address"
                          autoCapitalize="none"
                          autoCorrect={false}
                          autoComplete="off"
                          returnKeyType="done"
                          value={email}
                          onChangeText={(value) => {
                            setEmail(value);
                            setMessage('');
                          }}
                          onSubmitEditing={preview}
                          placeholderTextColor={colors.quiet}
                          style={[
                            styles.input,
                            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.canvas },
                          ]}
                        />
                        {!!message && (
                          <View accessibilityLiveRegion="polite">
                            <Copy color={colors.muted}>{message}</Copy>
                          </View>
                        )}
                        <Button label={login ? 'Log in' : 'Create account'} icon="arrow" onPress={preview} />
                        <Tap onPress={() => changeMode(login ? 'signup' : 'login')}>
                          <Copy style={styles.center}>
                            {login ? 'New here? Sign up' : 'Already a member? Log in'}
                          </Copy>
                        </Tap>
                      </>
                    )}
                    <Tap style={welcome ? styles.guest : undefined} onPress={() => router.dismissTo('/')}>
                      <Copy variant="button" style={styles.center} color={welcome ? black : colors.spruce}>
                        Continue as guest
                      </Copy>
                    </Tap>
                  </Animated.View>
                </View>
              </Animated.View>
            </View>
            <View pointerEvents="none" style={{ height: Math.min(width * 0.42, 188) }}>
              {welcome && level === 0 && (
                <View style={styles.sticker}>
                  <Text style={styles.hint}>TAP A SHUTTLE ↓</Text>
                </View>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
  },
  brand: { color: black, fontWeight: '900', fontSize: 33, letterSpacing: -2 },
  back: { width: 48, borderRadius: 24, alignItems: 'center', backgroundColor: '#FFFFFF72' },
  stage: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 10 },
  poster: { alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 26, maxWidth: '94%' },
  slash: { transform: [{ rotate: '-5deg' }], paddingHorizontal: 32, marginTop: -3, paddingVertical: 5 },
  raised: { backgroundColor: '#FFFFF3F5', borderRadius: 24 },
  headline: { textAlign: 'center', color: black, letterSpacing: -2 },
  intro: {
    marginTop: 19,
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 23,
    color: black,
    maxWidth: 316,
  },
  sheet: { width: '92%', maxWidth: 420, borderRadius: 32, padding: 16 },
  content: { gap: 10 },
  center: { textAlign: 'center' },
  steps: { flexDirection: 'row', alignItems: 'center' },
  step: { width: 44, alignItems: 'center' },
  dot: { height: 8, borderRadius: 5 },
  row: { flexDirection: 'row', gap: 10 },
  login: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 30,
    minHeight: 56,
    backgroundColor: '#FFFFF3',
    borderWidth: 2,
    borderColor: black,
  },
  signup: { flex: 1, alignItems: 'center', borderRadius: 30, minHeight: 56, backgroundColor: black },
  action: { color: black, fontWeight: '900', fontSize: 16 },
  guest: { alignSelf: 'center', backgroundColor: '#FFFFEEF0', paddingHorizontal: 16, borderRadius: 24 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 'auto', paddingHorizontal: 12 },
  sticker: {
    alignSelf: 'center',
    backgroundColor: '#5722CE',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    transform: [{ rotate: '-6deg' }],
  },
  hint: { color: 'white', fontWeight: '900', fontSize: 12, letterSpacing: 0.7 },
  input: { minHeight: 54, borderRadius: 16, borderWidth: 1, paddingHorizontal: 15, fontSize: 16 },
});
